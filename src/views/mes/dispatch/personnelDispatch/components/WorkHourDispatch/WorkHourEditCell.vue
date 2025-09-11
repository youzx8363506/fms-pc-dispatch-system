<template>
  <div class="work-hour-edit-cell">
    <!-- 非编辑模式显示 -->
    <div
      v-if="!isEditing"
      class="display-mode"
      @click="handleStartEdit"
      @mouseenter="showEditIcon = true"
      @mouseleave="showEditIcon = false"
    >
      <div class="hour-display">
        <span class="hour-value">{{ formatDisplayValue() }}</span>
        <span class="hour-unit">{{ getUnit() }}</span>
        
        <!-- 编辑图标 -->
        <i 
          v-show="showEditIcon && !readonly"
          class="el-icon-edit edit-icon"
        />
      </div>
      
      <!-- 状态指示器 -->
      <div class="status-indicators" v-if="hasIndicators">
        <!-- 必填指示 -->
        <el-tooltip v-if="required && !hasValue" content="必填项" placement="top">
          <i class="el-icon-warning-outline required-icon" />
        </el-tooltip>
        
        <!-- 验证错误指示 -->
        <el-tooltip v-if="validationError" :content="validationError" placement="top">
          <i class="el-icon-circle-close error-icon" />
        </el-tooltip>
        
        <!-- 修改指示 -->
        <el-tooltip v-if="isModified" content="已修改" placement="top">
          <i class="el-icon-edit-outline modified-icon" />
        </el-tooltip>
        
        <!-- 自动计算指示 -->
        <el-tooltip v-if="isAutoCalculated" content="自动计算" placement="top">
          <i class="el-icon-magic-stick auto-icon" />
        </el-tooltip>
      </div>
    </div>

    <!-- 编辑模式 -->
    <div v-else class="edit-mode">
      <!-- 数值输入 -->
      <div class="input-container">
        <el-input
          ref="editInput"
          v-model="editValue"
          :placeholder="placeholder"
          size="mini"
          :disabled="readonly || isAutoCalculated"
          @blur="handleBlur"
          @keydown.enter="handleConfirm"
          @keydown.esc="handleCancel"
          @input="handleInput"
        >
          <!-- 前置内容 -->
          <template slot="prepend" v-if="prefix">
            <span class="input-prefix">{{ prefix }}</span>
          </template>
          
          <!-- 后置内容 -->
          <template slot="append" v-if="suffix">
            <span class="input-suffix">{{ suffix }}</span>
          </template>
        </el-input>
        
        <!-- 单位选择器 -->
        <el-select
          v-if="allowUnitChange && units.length > 1"
          v-model="editUnit"
          size="mini"
          style="width: 70px; margin-left: 4px"
          @change="handleUnitChange"
        >
          <el-option
            v-for="unit in units"
            :key="unit.value"
            :label="unit.label"
            :value="unit.value"
          />
        </el-select>
      </div>

      <!-- 操作按钮 -->
      <div class="action-buttons">
        <el-button
          size="mini"
          type="primary"
          icon="el-icon-check"
          @click="handleConfirm"
        />
        <el-button
          size="mini"
          icon="el-icon-close"
          @click="handleCancel"
        />
        
        <!-- 快速设置按钮 -->
        <el-dropdown
          v-if="quickOptions.length > 0"
          trigger="click"
          placement="bottom-start"
          @command="handleQuickSet"
        >
          <el-button size="mini" type="text" icon="el-icon-more" />
          <el-dropdown-menu slot="dropdown">
            <el-dropdown-item
              v-for="option in quickOptions"
              :key="option.value"
              :command="option.value"
            >
              <i :class="option.icon" style="margin-right: 6px;" />
              {{ option.label }}
            </el-dropdown-item>
            <el-dropdown-item divided command="auto">
              <i class="el-icon-magic-stick" style="margin-right: 6px;" />
              自动计算
            </el-dropdown-item>
          </el-dropdown-menu>
        </el-dropdown>
      </div>

      <!-- 验证提示 -->
      <div v-if="validationError" class="validation-error">
        <el-alert
          :title="validationError"
          type="error"
          size="mini"
          :closable="false"
        />
      </div>

      <!-- 计算提示 -->
      <div v-if="calculationHint" class="calculation-hint">
        <el-alert
          :title="calculationHint"
          type="info"
          size="mini"
          :closable="false"
        />
      </div>
    </div>

    <!-- 历史记录弹窗 -->
    <el-dialog
      v-if="showHistory"
      title="工时历史记录"
      :visible.sync="showHistoryDialog"
      width="400px"
      append-to-body
    >
      <div class="history-list">
        <div
          v-for="(record, index) in historyRecords"
          :key="index"
          class="history-item"
          @click="handleSelectHistory(record)"
        >
          <div class="history-value">
            {{ formatValue(record.value, record.unit) }} {{ record.unit }}
          </div>
          <div class="history-meta">
            <span class="history-time">{{ formatTime(record.timestamp) }}</span>
            <span class="history-operator">{{ record.operator }}</span>
          </div>
        </div>
        
        <div v-if="historyRecords.length === 0" class="no-history">
          暂无历史记录
        </div>
      </div>
      
      <div slot="footer">
        <el-button size="small" @click="showHistoryDialog = false">关闭</el-button>
        <el-button size="small" type="danger" @click="handleClearHistory">清空历史</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { formatWorkHourDisplay } from '@/utils/dispatch/formatUtils'
import { parseTimeString, isValidTimeFormat } from '@/utils/dispatch/timeUtils'

export default {
  name: 'WorkHourEditCell',
  props: {
    // 当前值
    value: {
      type: [Number, String],
      default: null
    },
    
    // 单位
    unit: {
      type: String,
      default: 'hour'
    },
    
    // 可选单位
    units: {
      type: Array,
      default: () => [
        { label: '小时', value: 'hour' },
        { label: '分钟', value: 'minute' },
        { label: '天', value: 'day' }
      ]
    },
    
    // 是否允许修改单位
    allowUnitChange: {
      type: Boolean,
      default: true
    },
    
    // 数值类型
    valueType: {
      type: String,
      default: 'decimal', // decimal, integer, time
      validator: value => ['decimal', 'integer', 'time'].includes(value)
    },
    
    // 精度（小数位数）
    precision: {
      type: Number,
      default: 2
    },
    
    // 最小值
    min: {
      type: Number,
      default: 0
    },
    
    // 最大值
    max: {
      type: Number,
      default: null
    },
    
    // 是否必填
    required: {
      type: Boolean,
      default: false
    },
    
    // 是否只读
    readonly: {
      type: Boolean,
      default: false
    },
    
    // 占位符
    placeholder: {
      type: String,
      default: '请输入工时'
    },
    
    // 前缀
    prefix: {
      type: String,
      default: ''
    },
    
    // 后缀
    suffix: {
      type: String,
      default: ''
    },
    
    // 快速选项
    quickOptions: {
      type: Array,
      default: () => [
        { label: '标准工时', value: 8, icon: 'el-icon-time' },
        { label: '半天', value: 4, icon: 'el-icon-partly-cloudy' },
        { label: '加班', value: 10, icon: 'el-icon-moon-night' }
      ]
    },
    
    // 是否显示历史记录
    showHistory: {
      type: Boolean,
      default: false
    },
    
    // 历史记录
    historyRecords: {
      type: Array,
      default: () => []
    },
    
    // 是否自动计算
    autoCalculated: {
      type: Boolean,
      default: false
    },
    
    // 计算公式或提示
    calculationFormula: {
      type: String,
      default: ''
    },
    
    // 验证规则
    validationRules: {
      type: Array,
      default: () => []
    },
    
    // 人员信息（用于个性化计算）
    personnelInfo: {
      type: Object,
      default: () => ({})
    },
    
    // 任务信息（用于工时计算）
    taskInfo: {
      type: Object,
      default: () => ({})
    }
  },
  
  data() {
    return {
      // 编辑状态
      isEditing: false,
      
      // 编辑中的值
      editValue: '',
      
      // 编辑中的单位
      editUnit: this.unit,
      
      // 原始值（用于取消操作）
      originalValue: null,
      originalUnit: null,
      
      // 显示编辑图标
      showEditIcon: false,
      
      // 验证错误
      validationError: '',
      
      // 历史记录弹窗
      showHistoryDialog: false
    }
  },
  
  computed: {
    /**
     * 是否有值
     */
    hasValue() {
      return this.value !== null && this.value !== undefined && this.value !== ''
    },
    
    /**
     * 是否已修改
     */
    isModified() {
      return this.originalValue !== null && this.originalValue !== this.value
    },
    
    /**
     * 是否自动计算
     */
    isAutoCalculated() {
      return this.autoCalculated
    },
    
    /**
     * 是否有指示器
     */
    hasIndicators() {
      return this.required || this.validationError || this.isModified || this.isAutoCalculated
    },
    
    /**
     * 计算提示
     */
    calculationHint() {
      if (!this.isAutoCalculated || !this.calculationFormula) {
        return ''
      }
      
      return `计算公式: ${this.calculationFormula}`
    }
  },
  
  watch: {
    value: {
      handler(newValue) {
        if (this.originalValue === null) {
          this.originalValue = newValue
        }
      },
      immediate: true
    },
    
    unit: {
      handler(newUnit) {
        this.editUnit = newUnit
        if (this.originalUnit === null) {
          this.originalUnit = newUnit
        }
      },
      immediate: true
    }
  },
  
  methods: {
    /**
     * 格式化显示值
     */
    formatDisplayValue() {
      if (!this.hasValue) {
        return '--'
      }
      
      return this.formatValue(this.value, this.unit)
    },
    
    /**
     * 格式化值
     */
    formatValue(value, unit) {
      if (value === null || value === undefined || value === '') {
        return '--'
      }
      
      const numValue = Number(value)
      if (isNaN(numValue)) {
        return value
      }
      
      if (this.valueType === 'time') {
        return formatWorkHourDisplay(numValue, { showUnit: true })
      } else if (this.valueType === 'integer') {
        return numValue.toString()
      } else {
        return numValue.toFixed(this.precision)
      }
    },
    
    /**
     * 获取单位显示
     */
    getUnit() {
      const unitObj = this.units.find(u => u.value === this.unit)
      return unitObj ? unitObj.label : this.unit
    },
    
    /**
     * 开始编辑
     */
    handleStartEdit() {
      if (this.readonly || this.isAutoCalculated) {
        return
      }
      
      this.isEditing = true
      this.editValue = this.hasValue ? this.value.toString() : ''
      this.editUnit = this.unit
      this.validationError = ''
      
      this.$nextTick(() => {
        if (this.$refs.editInput) {
          this.$refs.editInput.focus()
          this.$refs.editInput.select()
        }
      })
      
      this.$emit('edit-start', {
        value: this.value,
        unit: this.unit
      })
    },
    
    /**
     * 处理输入
     */
    handleInput(value) {
      // 实时验证
      this.validateValue(value)
    },
    
    /**
     * 处理失焦
     */
    handleBlur() {
      // 延迟处理，避免与按钮点击冲突
      setTimeout(() => {
        if (this.isEditing) {
          this.handleConfirm()
        }
      }, 200)
    },
    
    /**
     * 确认编辑
     */
    handleConfirm() {
      const validation = this.validateValue(this.editValue)
      if (!validation.valid) {
        this.validationError = validation.message
        return
      }
      
      const newValue = this.parseValue(this.editValue)
      const hasChanged = newValue !== this.value || this.editUnit !== this.unit
      
      if (hasChanged) {
        this.$emit('change', {
          value: newValue,
          unit: this.editUnit,
          formatted: this.formatValue(newValue, this.editUnit),
          oldValue: this.value,
          oldUnit: this.unit
        })
        
        // 添加到历史记录
        if (this.showHistory) {
          this.addToHistory(newValue, this.editUnit)
        }
      }
      
      this.isEditing = false
      this.validationError = ''
      
      this.$emit('edit-end', {
        value: newValue,
        unit: this.editUnit,
        changed: hasChanged
      })
    },
    
    /**
     * 取消编辑
     */
    handleCancel() {
      this.isEditing = false
      this.editValue = ''
      this.validationError = ''
      
      this.$emit('edit-cancel', {
        value: this.value,
        unit: this.unit
      })
    },
    
    /**
     * 处理单位变化
     */
    handleUnitChange(newUnit) {
      if (this.editValue) {
        // 转换值到新单位
        const convertedValue = this.convertUnit(this.parseValue(this.editValue), this.editUnit, newUnit)
        this.editValue = convertedValue.toString()
      }
      
      this.editUnit = newUnit
    },
    
    /**
     * 快速设置
     */
    handleQuickSet(command) {
      if (command === 'auto') {
        this.handleAutoCalculate()
      } else {
        this.editValue = command.toString()
        this.handleConfirm()
      }
    },
    
    /**
     * 自动计算
     */
    handleAutoCalculate() {
      const calculatedValue = this.calculateAutoValue()
      if (calculatedValue !== null) {
        this.editValue = calculatedValue.toString()
        this.handleConfirm()
        
        this.$emit('auto-calculated', {
          value: calculatedValue,
          formula: this.calculationFormula
        })
      }
    },
    
    /**
     * 计算自动值
     */
    calculateAutoValue() {
      // 基于任务信息和人员信息计算标准工时
      if (this.taskInfo.standardTime && this.personnelInfo.efficiency) {
        const efficiency = this.personnelInfo.efficiency / 100
        return Math.round((this.taskInfo.standardTime / efficiency) * 100) / 100
      }
      
      // 默认标准工时
      return this.taskInfo.standardTime || 8
    },
    
    /**
     * 验证值
     */
    validateValue(value) {
      if (this.valueType === 'time') {
        return isValidTimeFormat(value) ? { isValid: true } : { isValid: false, message: '时间格式不正确' }
      }
      
      // 其他类型的验证逻辑
      if (this.required && !value) {
        return { isValid: false, message: '该字段是必填的' }
      }
      
      return { isValid: true }
    },
    
    /**
     * 解析值
     */
    parseValue(value) {
      if (this.valueType === 'time') {
        return parseTimeString(value)
      }
      
      const numValue = Number(value)
      if (isNaN(numValue)) {
        return null
      }
      
      if (this.valueType === 'integer') {
        return Math.round(numValue)
      }
      
      return Math.round(numValue * Math.pow(10, this.precision)) / Math.pow(10, this.precision)
    },
    
    /**
     * 单位转换
     */
    convertUnit(value, fromUnit, toUnit) {
      if (fromUnit === toUnit) {
        return value
      }
      
      // 转换为标准单位（小时）
      let hoursValue = value
      if (fromUnit === 'minute') {
        hoursValue = value / 60
      } else if (fromUnit === 'day') {
        hoursValue = value * 8
      }
      
      // 转换为目标单位
      if (toUnit === 'minute') {
        return hoursValue * 60
      } else if (toUnit === 'day') {
        return hoursValue / 8
      }
      
      return hoursValue
    },
    
    /**
     * 添加到历史记录
     */
    addToHistory(value, unit) {
      const record = {
        value,
        unit,
        timestamp: new Date(),
        operator: 'current_user' // 实际应从用户信息获取
      }
      
      this.$emit('add-history', record)
    },
    
    /**
     * 选择历史记录
     */
    handleSelectHistory(record) {
      this.editValue = record.value.toString()
      this.editUnit = record.unit
      this.showHistoryDialog = false
      this.handleConfirm()
    },
    
    /**
     * 清空历史记录
     */
    handleClearHistory() {
      this.$emit('clear-history')
      this.showHistoryDialog = false
    },
    
    /**
     * 格式化时间显示
     */
    formatTime(timestamp) {
      const date = new Date(timestamp)
      return `${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}`
    }
  }
}
</script>

<style lang="scss" scoped>
.work-hour-edit-cell {
  position: relative;
  width: 100%;
}

.display-mode {
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 4px;
  transition: all 0.3s;
  min-height: 28px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  
  &:hover {
    background-color: #f5f7fa;
  }
  
  .hour-display {
    display: flex;
    align-items: center;
    flex: 1;
    
    .hour-value {
      font-size: 14px;
      color: #303133;
      font-weight: 500;
    }
    
    .hour-unit {
      font-size: 12px;
      color: #909399;
      margin-left: 4px;
    }
    
    .edit-icon {
      margin-left: 8px;
      color: #409EFF;
      font-size: 12px;
      opacity: 0.7;
      
      &:hover {
        opacity: 1;
      }
    }
  }
  
  .status-indicators {
    display: flex;
    align-items: center;
    gap: 4px;
    
    i {
      font-size: 12px;
    }
    
    .required-icon {
      color: #E6A23C;
    }
    
    .error-icon {
      color: #F56C6C;
    }
    
    .modified-icon {
      color: #409EFF;
    }
    
    .auto-icon {
      color: #67C23A;
    }
  }
}

.edit-mode {
  .input-container {
    display: flex;
    align-items: center;
    margin-bottom: 8px;
    
    .el-input {
      flex: 1;
    }
    
    .input-prefix,
    .input-suffix {
      font-size: 12px;
      color: #909399;
    }
  }
  
  .action-buttons {
    display: flex;
    gap: 4px;
    align-items: center;
    margin-bottom: 8px;
  }
  
  .validation-error,
  .calculation-hint {
    margin-top: 4px;
    
    :deep(.el-alert) {
      padding: 4px 8px;
      
      .el-alert__title {
        font-size: 11px;
      }
    }
  }
}

.history-list {
  max-height: 300px;
  overflow-y: auto;
  
  .history-item {
    padding: 8px 12px;
    border-bottom: 1px solid #f0f2f7;
    cursor: pointer;
    transition: background-color 0.3s;
    
    &:hover {
      background-color: #f5f7fa;
    }
    
    &:last-child {
      border-bottom: none;
    }
    
    .history-value {
      font-size: 14px;
      color: #303133;
      font-weight: 500;
      margin-bottom: 2px;
    }
    
    .history-meta {
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      color: #909399;
      
      .history-time {
        
      }
      
      .history-operator {
        
      }
    }
  }
  
  .no-history {
    text-align: center;
    color: #c0c4cc;
    padding: 20px;
    font-size: 13px;
  }
}

// 不同状态的样式
.work-hour-edit-cell {
  &.required:not(.has-value) {
    .display-mode {
      border-left: 2px solid #E6A23C;
    }
  }
  
  &.error {
    .display-mode {
      border-left: 2px solid #F56C6C;
      background-color: #fef0f0;
    }
  }
  
  &.modified {
    .display-mode {
      border-left: 2px solid #409EFF;
      background-color: #f0f9ff;
    }
  }
  
  &.auto-calculated {
    .display-mode {
      border-left: 2px solid #67C23A;
      background-color: #f0f9ff;
    }
  }
  
  &.readonly {
    .display-mode {
      cursor: default;
      opacity: 0.7;
      
      &:hover {
        background-color: transparent;
      }
    }
  }
}

// 响应式设计
@media (max-width: 768px) {
  .edit-mode {
    .input-container {
      flex-direction: column;
      align-items: stretch;
      gap: 8px;
    }
    
    .action-buttons {
      justify-content: center;
      flex-wrap: wrap;
    }
  }
}
</style>