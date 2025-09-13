<template>
  <!-- 智能快捷派工工具栏 -->
  <div v-if="filteredPersonnelList.length > 0" class="batch-tools-panel ultra-compact">
    <!-- 超紧凑单行布局 -->
    <div class="ultra-compact-toolbar">
      <span class="toolbar-label">快捷设置:</span>
      
      <!-- 时间区间 -->
      <div class="compact-time">
        <el-time-picker
          v-model="quickStartTime"
          size="mini"
          placeholder="开始"
          format="HH:mm:ss"
          value-format="HH:mm:ss"
          class="time-mini"
          @change="handleStartTimeChange"
        />
        <span class="time-sep">-</span>
        <el-time-picker
          v-model="quickEndTime"
          size="mini"
          placeholder="结束"
          format="HH:mm:ss"
          value-format="HH:mm:ss"
          class="time-mini"
          @change="handleEndTimeChange"
        />
        <el-button-group size="mini" class="time-quick">
          <el-button @click="setQuickTime('now')" class="btn-xs">现在</el-button>
          <el-button @click="setQuickTime('nextHour')" class="btn-xs">下时</el-button>
        </el-button-group>
      </div>
      
      <!-- 数量设置 -->
      <div class="compact-quantity">
        <span class="control-label">数量</span>
        <el-input-number
          v-model="quickBatchQuantity"
          :min="0"
          size="mini"
          :controls="false"
          class="quantity-mini"
          @change="handleQuantityChange"
        />
        <el-radio-group v-model="quickDistributionMode" size="mini" class="mode-mini">
          <el-radio-button label="each">每人</el-radio-button>
          <el-radio-button label="total">总数</el-radio-button>
        </el-radio-group>
      </div>
      
      <!-- 设备选择 -->
      <div class="compact-equipment">
        <span class="control-label">设备</span>
        <el-select
          v-model="quickEquipmentId"
          placeholder="设备"
          size="mini"
          class="equipment-mini"
        >
          <el-option
            v-for="equipment in equipmentList"
            :key="equipment.machineryId"
            :label="equipment.machineryName"
            :value="equipment.machineryId"
          />
        </el-select>
      </div>
      
      <!-- 范围选择 -->
      <el-radio-group v-model="quickApplyMode" size="mini" class="scope-mini">
        <el-radio-button label="selected">
          选中{{ selectedPersonnelList.length }}
        </el-radio-button>
        <el-radio-button label="all">全部{{ filteredPersonnelList.length }}</el-radio-button>
      </el-radio-group>
      
      <!-- 应用按钮 -->
      <el-button
        type="primary"
        size="mini"
        :disabled="!canApplySettings"
        @click="handleApplySettings"
        class="apply-mini"
      >
        应用
      </el-button>
      
      <!-- 清空设备按钮 -->
      <el-button
        type="warning"
        size="mini"
        @click="handleClearAllEquipment"
        class="clear-equipment-mini"
        title="清空所有人员的设备设置"
      >
        清空设备
      </el-button>
    </div>
  </div>
</template>

<script>
import { 
  generateQuickTimeSettings, 
  calculateEndTime 
} from '@/utils/dispatch/timeUtils'

export default {
  name: 'QuickBatchToolbar',
  
  props: {
    // 基础数据
    filteredPersonnelList: {
      type: Array,
      default: () => []
    },
    selectedPersonnelList: {
      type: Array,
      default: () => []
    },
    equipmentList: {
      type: Array,
      default: () => []
    },
    
    // 初始值
    defaultStartTime: {
      type: String,
      default: ''
    },
    defaultEndTime: {
      type: String,
      default: ''
    },
    defaultQuantity: {
      type: Number,
      default: 0
    },
    defaultEquipmentId: {
      type: [Number, String],
      default: null
    },
    defaultApplyMode: {
      type: String,
      default: 'all'
    },
    defaultDistributionMode: {
      type: String,
      default: 'each'
    }
  },
  
  data() {
    return {
      // 快捷设置状态
      quickStartTime: this.defaultStartTime,
      quickEndTime: this.defaultEndTime,
      quickBatchQuantity: this.defaultQuantity,
      quickEquipmentId: this.defaultEquipmentId,
      quickApplyMode: this.defaultApplyMode,
      quickDistributionMode: this.defaultDistributionMode
    }
  },
  
  computed: {
    // 批量快捷设置是否可以应用
    canApplySettings() {
      // 🔧 修复：调整判断逻辑，支持没有选中人员时自动选中当前筛选的记录
      // 检查是否有可应用的人员
      let hasTargetPersonnel = false
      
      if (this.quickApplyMode === 'all') {
        // 全部模式：检查筛选列表
        hasTargetPersonnel = this.filteredPersonnelList.length > 0
      } else {
        // 选中模式：如果有选中的就用选中的，没有选中的也可以（会自动选中筛选的所有记录）
        hasTargetPersonnel = this.selectedPersonnelList.length > 0 || this.filteredPersonnelList.length > 0
      }
      
      // 需要有目标人员且至少设置了时间、数量或设备
      return hasTargetPersonnel && 
             ((this.quickStartTime && this.quickEndTime) || 
              this.quickBatchQuantity > 0 ||
              this.quickEquipmentId)
    }
  },
  
  watch: {
    // 同步props的变化到内部状态
    defaultStartTime(newVal) {
      this.quickStartTime = newVal
    },
    defaultEndTime(newVal) {
      this.quickEndTime = newVal
    },
    defaultQuantity(newVal) {
      this.quickBatchQuantity = newVal
    },
    defaultEquipmentId(newVal) {
      this.quickEquipmentId = newVal
    },
    defaultApplyMode(newVal) {
      this.quickApplyMode = newVal
    },
    defaultDistributionMode(newVal) {
      this.quickDistributionMode = newVal
    }
  },
  
  methods: {
    /**
     * 设置快速时间
     * @param {String} type - 时间类型
     */
    setQuickTime(type) {
      const timeSettings = generateQuickTimeSettings(type)
      this.quickStartTime = timeSettings.startTime
      this.quickEndTime = timeSettings.endTime
      
      // 触发时间变更事件
      this.handleStartTimeChange(this.quickStartTime)
      
      this.$message.success(`已设置时间：${this.quickStartTime} 至 ${this.quickEndTime}`)
    },
    
    /**
     * 开始时间变化处理
     */
    handleStartTimeChange(value) {
      if (value && !this.quickEndTime) {
        // 如果设置了开始时间但没有结束时间，自动设置结束时间为开始时间后8小时
        this.quickEndTime = calculateEndTime(value, 8)
      }
      
      // 向父组件发送时间变化事件
      this.$emit('time-change', {
        startTime: this.quickStartTime,
        endTime: this.quickEndTime
      })
    },
    
    /**
     * 结束时间变化处理
     */
    handleEndTimeChange() {
      // 向父组件发送时间变化事件
      this.$emit('time-change', {
        startTime: this.quickStartTime,
        endTime: this.quickEndTime
      })
    },
    
    /**
     * 数量变化处理
     */
    handleQuantityChange(value) {
      this.quickBatchQuantity = Number(value) || 0
      
      // 向父组件发送数量变化事件
      this.$emit('quantity-change', this.quickBatchQuantity)
      
      // 强制触发响应式更新
      this.$forceUpdate()
    },
    
    /**
     * 应用快捷设置
     */
    handleApplySettings() {
      if (!this.canApplySettings) {
        this.$message.warning('请至少设置一个参数')
        return
      }
      
      // 构建设置数据
      const settingsData = {
        startTime: this.quickStartTime,
        endTime: this.quickEndTime,
        quantity: this.quickBatchQuantity,
        equipmentId: this.quickEquipmentId,
        applyMode: this.quickApplyMode,
        distributionMode: this.quickDistributionMode,
        
        // 目标人员信息
        targetPersonnelList: this.quickApplyMode === 'all' 
          ? this.filteredPersonnelList 
          : this.selectedPersonnelList
      }
      
      // 向父组件发送应用设置事件
      this.$emit('apply-settings', settingsData)
    },
    
    /**
     * 重置设置
     */
    resetSettings() {
      this.quickStartTime = ''
      this.quickEndTime = ''
      this.quickBatchQuantity = 0
      this.quickEquipmentId = null
      this.quickApplyMode = 'all'
      this.quickDistributionMode = 'each'
      
      this.$emit('settings-reset')
    },
    
    /**
     * 清空所有人员的设备设置
     */
    handleClearAllEquipment() {
      this.$confirm('确认清空所有人员的设备设置吗？', '清空设备确认', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        // 构建清空设备的设置数据
        const settingsData = {
          startTime: null,
          endTime: null,
          quantity: null,
          equipmentId: null, // 设置为null表示清空设备
          applyMode: 'all', // 应用到所有人员
          distributionMode: 'each',
          targetPersonnelList: this.filteredPersonnelList
        }
        
        // 向父组件发送清空设备事件
        this.$emit('apply-settings', settingsData)
        
        // 🔧 取消设备清空成功提示，避免过多的消息干扰
        // this.$message.success('已清空所有人员的设备设置')
      }).catch(() => {
        // 用户取消操作
      })
    }
  }
}
</script>

<style lang="scss">
// 快捷工具栏样式 - 复用现有样式类名，保持样式一致
.batch-tools-panel.ultra-compact {
  margin-bottom: 15px;
  
  .ultra-compact-toolbar {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    
    .toolbar-label {
      font-weight: 500;
      color: #606266;
      white-space: nowrap;
    }
    
    .compact-time {
      display: flex;
      align-items: center;
      gap: 8px;
      
      .time-mini {
        width: 100px;
      }
      
      .time-sep {
        color: #909399;
        font-weight: bold;
      }
      
      .time-quick {
        .btn-xs {
          padding: 5px 8px;
          font-size: 12px;
        }
      }
    }
    
    .compact-quantity {
      display: flex;
      align-items: center;
      gap: 8px;
      
      .control-label {
        font-size: 12px;
        color: #606266;
        white-space: nowrap;
      }
      
      .quantity-mini {
        width: 80px;
      }
      
      .mode-mini {
        .el-radio-button__inner {
          padding: 8px 12px;
          font-size: 12px;
        }
      }
    }
    
    .compact-equipment {
      display: flex;
      align-items: center;
      gap: 8px;
      
      .control-label {
        font-size: 12px;
        color: #606266;
        white-space: nowrap;
      }
      
      .equipment-mini {
        width: 120px;
      }
    }
    
    .scope-mini {
      .el-radio-button__inner {
        padding: 8px 12px;
        font-size: 12px;
      }
    }
    
    .apply-mini {
      padding: 8px 16px;
      font-size: 12px;
    }
    
    .clear-equipment-mini {
      padding: 8px 12px;
      font-size: 12px;
      margin-left: 8px;
    }
  }
}
</style>