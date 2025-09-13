<template>
  <div 
    class="personnel-table-row"
    :class="{ 
      'selected': selected, 
      'has-conflict': showConflictWarning,
      'even-row': index % 2 === 0,
      'odd-row': index % 2 === 1
    }"
  >
    <!-- 选择框 -->
    <div class="row-cell selection-cell">
      <el-checkbox 
        :value="selected" 
        @change="handleSelectionChange"
      />
    </div>
    
    <!-- 基本信息 -->
    <div class="row-cell team-cell">{{ personnel.teamName }}</div>
    <div class="row-cell name-cell">{{ personnel.personnelName }}</div>
    <div class="row-cell gender-cell">{{ personnel.gender === '1' ? '男' : '女' }}</div>
    <div class="row-cell phone-cell">{{ personnel.phoneNumber }}</div>
    
    <!-- 岗位与考勤合并信息 -->
    <div class="row-cell position-attendance-cell">
      <div class="position-attendance-combined">
        <div class="position-row">
          <template v-if="personnel.positionInfo">
            <el-tag 
              v-for="(position, index) in parsePositionInfo(personnel.positionInfo)" 
              :key="index"
              type="info" 
              size="mini"
              :style="{ marginRight: index < parsePositionInfo(personnel.positionInfo).length - 1 ? '2px' : '0' }"
            >
              {{ position.name }}
            </el-tag>
          </template>
          <span v-else class="no-position">未分配</span>
        </div>
        <div class="attendance-row">
          <i class="el-icon-time"></i>
          <span class="attendance-text">{{ personnel.attendanceDuration || '8:00:00' }}</span>
        </div>
      </div>
    </div>
    
    <!-- 排班信息 -->
    <div class="row-cell schedule-cell">
      <ScheduleInfoCell 
        :personnel="personnel"
        @show-detail="handleShowScheduleDetail"
      />
    </div>
    
    <!-- 人员状态 -->
    <div class="row-cell status-cell">
      <el-tag :type="getPersonnelStatusType(personnel.personnelStatus)" size="mini">
        {{ getPersonnelStatusText(personnel.personnelStatus) }}
      </el-tag>
    </div>
    
    <!-- 标准工时 -->
    <div class="row-cell standard-time-cell">
      <div class="standard-time-info">
        <div class="time-value">{{ computedStandardTime.totalTimeDisplay }}</div>
        <div class="time-breakdown">{{ computedStandardTime.calculationFormula }}</div>
        <div class="time-source" v-if="computedStandardTime.dataSource">{{ computedStandardTime.dataSource }}</div>
      </div>
    </div>
    
    <!-- 可用工时 -->
    <div class="row-cell available-hours-cell">
      <div class="available-hours">{{ getAvailableWorkHours(personnel) }}</div>
    </div>
    
    <!-- 工时编辑 -->
    <div class="row-cell edit-cell">
      <WorkHourEditCell
        :personnel="personnel"
        :dispatch-info="personnel.dispatchInfo || {}"
        :max-quantity="getMaxQuantity(personnel)"
        :calculating="calculating"
        :has-time-conflict="showConflictWarning"
        @update:dispatch-info="handleDispatchInfoUpdate"
        @time-change="handleTimeChange"
        @quantity-change="handleQuantityChange"
        @field-change="handleFieldChange"
      />
    </div>
    
    <!-- 工时统计 -->
    <div class="row-cell stats-cell">
      <div class="work-hour-stats">
        <div class="stat-item">
          <span class="stat-label">派工:</span>
          <span class="stat-value">{{ getDispatchedHours(personnel) }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">可用:</span>
          <span class="stat-value">{{ getAvailableWorkHours(personnel) }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">利用率:</span>
          <span class="stat-value" :class="getUtilizationRateClass(personnel)">
            {{ getUtilizationRate(personnel) }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import ScheduleInfoCell from './ScheduleInfoCell'
import WorkHourEditCell from './WorkHourEditCell'

/**
 * Phase 2 Task 2: 组件架构重构 - 人员表格行组件
 * 
 * 功能说明:
 * - 虚拟滚动表格的行组件
 * - 支持选择、编辑和状态显示
 * - 响应式设计和状态管理
 * 
 * 作者: Claude Code Assistant
 * 创建时间: 2025-08-27
 * 版本: v2.0
 */
export default {
  name: 'PersonnelTableRow',
  
  components: {
    ScheduleInfoCell,
    WorkHourEditCell
  },
  
  props: {
    // 人员数据
    personnel: {
      type: Object,
      required: true
    },
    
    // 行索引
    index: {
      type: Number,
      required: true
    },
    
    // 是否选中
    selected: {
      type: Boolean,
      default: false
    },
    
    // 任务标准工时
    taskStandardTime: {
      type: Object,
      default: () => ({})
    },
    
    // 任务信息（用于获取任务默认标准工时）
    taskInfo: {
      type: Object,
      default: () => ({})
    },
    
    // 可用设备列表
    availableEquipment: {
      type: Array,
      default: () => []
    },
    
    // 人员设备映射
    personnelEquipmentMap: {
      type: Object,
      default: () => ({})
    },
    
    // 人员标准工时映射
    personnelStandardTimeMap: {
      type: Object,
      default: () => ({})
    },
    
    // 是否显示冲突警告
    showConflictWarning: {
      type: Boolean,
      default: false
    },
    
    // 是否正在计算
    calculating: {
      type: Boolean,
      default: false
    }
  },
  
  computed: {
    // 获取选中的设备ID
    selectedEquipmentId() {
      const equipmentId = this.personnelEquipmentMap[this.personnel.personnelId];
      console.log(`[PersonnelTableRow] ${this.personnel.personnelName} - personnelEquipmentMap值:`, equipmentId);
      if (equipmentId) {
        console.log(`[PersonnelTableRow] ${this.personnel.personnelName} - 从map获取设备ID:`, Number(equipmentId));
        return Number(equipmentId);
      }
      
      // 从派工信息中获取设备ID
      const fallbackId = this.personnel.selectedEquipmentId || 
                         this.personnel.equipmentId || 
                         this.personnel.machineryId ||
                         (this.personnel.dispatchInfo && this.personnel.dispatchInfo.equipmentId);
      const finalId = fallbackId ? Number(fallbackId) : null;
      console.log(`[PersonnelTableRow] ${this.personnel.personnelName} - 备选设备ID:`, finalId);
      return finalId;
    },
    
    // 计算标准工时显示
    computedStandardTime() {
      // 格式化时间的辅助函数
      const formatTime = (seconds) => {
        if (!seconds || seconds <= 0) return "00:00:00"
        const hours = Math.floor(seconds / 3600)
        const minutes = Math.floor((seconds % 3600) / 60)
        const secs = seconds % 60
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
      }
      
      // 如果有选中的设备，尝试从设备获取标准工时
      if (this.selectedEquipmentId && this.availableEquipment && this.availableEquipment.length > 0) {
        console.log(`[PersonnelTableRow] ${this.personnel.personnelName} - 查找设备`, this.selectedEquipmentId, '在设备列表中:', this.availableEquipment.length);
        const selectedEquipment = this.availableEquipment.find(eq => 
          (eq.machineryId || eq.id) === this.selectedEquipmentId
        );
        
        console.log(`[PersonnelTableRow] ${this.personnel.personnelName} - 找到设备:`, selectedEquipment);
        if (selectedEquipment) {
          // 优先使用设备程序的标准工时
          const manual = Number(selectedEquipment.standardManualTime) || 0
          const machine = Number(selectedEquipment.standardMachineTime) || 0
          const total = manual + machine
          console.log(`[PersonnelTableRow] ${this.personnel.personnelName} - 设备标准工时: manual=${manual}, machine=${machine}, total=${total}`);
          
          if (total > 0) {
            return {
              totalTimeDisplay: formatTime(total),
              calculationFormula: `${formatTime(manual)} + ${formatTime(machine)}`,
              dataSource: selectedEquipment.programName ? `设备程序: ${selectedEquipment.programName}` : '设备程序'
            }
          }
          
          // 如果设备没有标准工时，降级到任务默认标准工时
          if (this.taskInfo && (this.taskInfo.standardManualTime || this.taskInfo.standardMachineTime)) {
            const taskManual = Number(this.taskInfo.standardManualTime) || 0
            const taskMachine = Number(this.taskInfo.standardMachineTime) || 0
            const taskTotal = taskManual + taskMachine
            
            if (taskTotal > 0) {
              return {
                totalTimeDisplay: formatTime(taskTotal),
                calculationFormula: `${formatTime(taskManual)} + ${formatTime(taskMachine)}`,
                dataSource: '任务默认'
              }
            }
          }
        }
      }
      
      // 从props传入的标准工时映射中获取
      const standardTimeData = this.personnelStandardTimeMap[this.personnel.personnelId];
      if (standardTimeData && standardTimeData.totalTimeDisplay) {
        return standardTimeData;
      }
      
      // 使用taskStandardTime作为最后备选
      if (this.taskStandardTime && this.taskStandardTime.totalTimeDisplay) {
        return this.taskStandardTime;
      }
      
      // 默认值
      return {
        totalTimeDisplay: "00:00:00",
        calculationFormula: "",
        dataSource: "无"
      }
    }
  },
  
  methods: {
    /**
     * 解析岗位信息字符串
     * @param {string} positionInfo - 格式: "2:项目经理;4:注塑机操作工"
     * @returns {Array} 解析后的岗位数组
     */
    parsePositionInfo(positionInfo) {
      if (!positionInfo) return []
      
      return positionInfo.split(';').map(item => {
        const [id, name] = item.split(':')
        return { id: parseInt(id), name: name || '未知岗位' }
      }).filter(item => item.name !== '未知岗位')
    },
    
    /**
     * 处理选择变化
     */
    handleSelectionChange(checked) {
      this.$emit('selection-change', {
        personnel: this.personnel,
        selected: checked,
        index: this.index
      })
    },
    
    /**
     * 处理显示排班详情
     */
    handleShowScheduleDetail(personnel) {
      this.$emit('show-schedule-detail', personnel)
    },
    
    /**
     * 处理派工信息更新
     */
    handleDispatchInfoUpdate(dispatchInfo) {
      this.$emit('dispatch-info-update', {
        personnel: this.personnel,
        dispatchInfo
      })
    },
    
    /**
     * 处理时间变化
     */
    handleTimeChange(data) {
      this.$emit('time-change', data)
    },
    
    /**
     * 处理数量变化
     */
    handleQuantityChange(data) {
      this.$emit('quantity-change', data)
    },
    
    /**
     * 处理字段变化
     */
    handleFieldChange(data) {
      this.$emit('field-change', data)
    },
    
    /**
     * 获取人员状态类型
     */
    getPersonnelStatusType(status) {
      const typeMap = {
        'AVAILABLE': 'success',
        'BUSY': 'warning', 
        'LEAVE': 'danger',
        'ABSENT': 'info'
      }
      return typeMap[status] || 'info'
    },
    
    /**
     * 获取人员状态文本
     */
    getPersonnelStatusText(status) {
      const textMap = {
        'AVAILABLE': '可用',
        'BUSY': '忙碌',
        'LEAVE': '请假',
        'ABSENT': '缺勤'
      }
      return textMap[status] || '未知'
    },
    
    /**
     * 获取可用工时
     */
    getAvailableWorkHours(personnel) {
      return personnel.availableWorkHours || '0.0h'
    },
    
    /**
     * 获取派工工时 - 修复显示不正确的问题
     */
    getDispatchedHours(personnel) {
      console.log(`[PersonnelTableRow] getDispatchedHours called for ${personnel.personnelName}:`, personnel.dispatchedHours)
      
      // 🔧 修复：优先从响应式统计中获取正确的派工工时
      if (this.$parent && this.$parent.reactiveStatistics && this.$parent.reactiveStatistics.getRealDispatchedHours) {
        try {
          const realHours = this.$parent.reactiveStatistics.getRealDispatchedHours(
            personnel, 
            this.$parent.personnelEquipmentMap || {},
            this.$parent.personnelStandardTimeMap || {},
            this.$parent.personnelDispatchMap || {}
          )
          console.log(`[PersonnelTableRow] 响应式统计返回:`, realHours)
          if (realHours > 0) {
            const formattedHours = `${realHours.toFixed(1)}h`
            console.log(`[PersonnelTableRow] 格式化后返回:`, formattedHours)
            return formattedHours
          }
        } catch (error) {
          console.warn('[PersonnelTableRow] 获取真实派工工时失败:', error)
        }
      }
      
      // 🔧 修复：如果有API返回的dispatchedHours字符串格式(HH:mm:ss)，直接显示
      if (personnel.dispatchedHours && typeof personnel.dispatchedHours === 'string' && personnel.dispatchedHours.includes(':')) {
        console.log(`[PersonnelTableRow] 直接返回API数据:`, personnel.dispatchedHours)
        return personnel.dispatchedHours
      }
      
      // 降级到原始逻辑
      console.log(`[PersonnelTableRow] 使用原始逻辑:`, personnel.dispatchedHours)
      return personnel.dispatchedHours || '0.0h'
    },
    
    /**
     * 获取最大数量限制
     */
    getMaxQuantity(personnel) {
      return personnel.maxQuantity || 9999
    },
    
    /**
     * 获取利用率 - 修复基于正确派工工时的计算
     */
    getUtilizationRate(personnel) {
      const available = parseFloat(personnel.availableWorkHours) || 0
      
      // 🔧 修复：使用正确的派工工时来计算利用率
      let dispatched = 0
      
      // 优先从响应式统计获取真实派工工时
      if (this.$parent && this.$parent.reactiveStatistics && this.$parent.reactiveStatistics.getRealDispatchedHours) {
        try {
          dispatched = this.$parent.reactiveStatistics.getRealDispatchedHours(
            personnel, 
            this.$parent.personnelEquipmentMap || {},
            this.$parent.personnelStandardTimeMap || {},
            this.$parent.personnelDispatchMap || {}
          )
        } catch (error) {
          console.warn('[PersonnelTableRow] 获取真实派工工时失败，使用备选方案:', error)
        }
      }
      
      // 如果没有获取到，尝试解析HH:mm:ss格式
      if (dispatched === 0 && personnel.dispatchedHours && typeof personnel.dispatchedHours === 'string' && personnel.dispatchedHours.includes(':')) {
        const parts = personnel.dispatchedHours.split(':')
        if (parts.length >= 2) {
          dispatched = parseInt(parts[0]) + parseInt(parts[1]) / 60
        }
      }
      
      // 最后降级到原始方法
      if (dispatched === 0) {
        dispatched = parseFloat(personnel.dispatchedHours) || 0
      }
      
      if (available === 0) return '0%'
      return ((dispatched / available) * 100).toFixed(1) + '%'
    },
    
    /**
     * 获取利用率样式类
     */
    getUtilizationRateClass(personnel) {
      const rate = parseFloat(this.getUtilizationRate(personnel))
      
      if (rate > 100) return 'over-utilized'
      if (rate > 80) return 'high-utilized'
      if (rate > 60) return 'normal-utilized'
      return 'low-utilized'
    }
  }
}
</script>

<style lang="scss" scoped>
.personnel-table-row {
  display: flex;
  border: 1px solid #ebeef5;
  border-bottom: none;
  min-height: 120px;
  align-items: stretch;
  
  &:last-child {
    border-bottom: 1px solid #ebeef5;
  }
  
  &.even-row {
    background-color: #fafafa;
  }
  
  &.selected {
    background-color: #ecf5ff;
    border-color: #409eff;
  }
  
  &.has-conflict {
    background-color: #fef0f0;
    border-color: #f56c6c;
  }
  
  .row-cell {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 8px;
    border-right: 1px solid #ebeef5;
    font-size: 12px;
    
    &:last-child {
      border-right: none;
    }
    
    // 列宽度
    &.selection-cell { width: 45px; }
    &.team-cell { width: 80px; }
    &.name-cell { width: 100px; }
    &.gender-cell { width: 60px; }
    &.phone-cell { width: 120px; }
    &.position-attendance-cell { 
      width: 150px; 
      display: flex;
      align-items: center;
      justify-content: center;
      
      .position-attendance-combined {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        
        .position-row {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 2px;
          max-width: 140px;
          
          .el-tag {
            max-width: 80px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            font-size: 10px;
            padding: 1px 4px;
            line-height: 1.2;
          }
          
          .no-position {
            color: #c0c4cc;
            font-size: 11px;
            font-style: italic;
          }
        }
        
        .attendance-row {
          display: flex;
          align-items: center;
          gap: 2px;
          color: #666;
          font-size: 11px;
          
          .el-icon-time {
            font-size: 10px;
            color: #909399;
          }
          
          .attendance-text {
            font-weight: 500;
          }
        }
      }
    }
    &.schedule-cell { width: 180px; }
    &.status-cell { width: 80px; }
    &.standard-time-cell { width: 120px; }
    &.available-hours-cell { width: 100px; }
    &.edit-cell { width: 240px; }
    &.stats-cell { width: 140px; }
  }
  
  .standard-time-info {
    text-align: center;
    
    .time-value {
      font-weight: 600;
      color: #303133;
    }
    
    .time-breakdown {
      color: #909399;
      font-size: 10px;
      margin-top: 2px;
    }
  }
  
  .available-hours {
    font-weight: 600;
    color: #67c23a;
  }
  
  .work-hour-stats {
    width: 100%;
    
    .stat-item {
      display: flex;
      justify-content: space-between;
      margin: 2px 0;
      
      .stat-label {
        color: #909399;
      }
      
      .stat-value {
        font-weight: 500;
        
        &.over-utilized {
          color: #f56c6c;
        }
        
        &.high-utilized {
          color: #e6a23c;
        }
        
        &.normal-utilized {
          color: #67c23a;
        }
        
        &.low-utilized {
          color: #909399;
        }
      }
    }
  }
}

// 响应式设计
@media (max-width: 768px) {
  .personnel-table-row {
    flex-direction: column;
    height: auto;
    
    .row-cell {
      width: 100% !important;
      justify-content: flex-start;
      border-right: none;
      border-bottom: 1px solid #ebeef5;
      
      &:last-child {
        border-bottom: none;
      }
    }
  }
}
</style>