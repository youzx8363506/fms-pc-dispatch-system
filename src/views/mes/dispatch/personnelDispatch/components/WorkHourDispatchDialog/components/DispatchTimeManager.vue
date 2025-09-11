<template>
  <div class="dispatch-time-manager">
    <!-- 时间管理面板 -->
    <div class="time-panel">
      <div class="panel-header">
        <h4 class="panel-title">
          <i class="el-icon-time"></i>
          派工时间管理
        </h4>
        <div class="panel-actions">
          <el-button-group size="mini">
            <el-button @click="useCurrentTime" icon="el-icon-timer">当前时间</el-button>
            <el-button @click="useShiftTemplate" icon="el-icon-document">班次模板</el-button>
            <el-button @click="showTimePresets" icon="el-icon-menu">时间预设</el-button>
          </el-button-group>
        </div>
      </div>
      
      <!-- 主要时间设置区 -->
      <div class="time-settings">
        <div class="time-inputs">
          <div class="time-group">
            <label class="time-label">开始时间</label>
            <el-time-picker
              v-model="startTime"
              placeholder="请选择开始时间"
              format="HH:mm:ss"
              value-format="HH:mm:ss"
              :picker-options="startTimeOptions"
              @change="handleStartTimeChange"
              size="small"
              class="time-input"
            />
          </div>
          
          <div class="time-separator">
            <i class="el-icon-arrow-right"></i>
          </div>
          
          <div class="time-group">
            <label class="time-label">结束时间</label>
            <el-time-picker
              v-model="endTime"
              placeholder="请选择结束时间"
              format="HH:mm:ss"
              value-format="HH:mm:ss"
              :picker-options="endTimeOptions"
              @change="handleEndTimeChange"
              size="small"
              class="time-input"
            />
          </div>
        </div>
        
        <!-- 时间统计信息 -->
        <div class="time-statistics">
          <div class="stat-item">
            <label>工作时长:</label>
            <span class="stat-value duration">{{ workDuration }}</span>
          </div>
          <div class="stat-item">
            <label>预计产量:</label>
            <span class="stat-value output">{{ estimatedOutput }}</span>
          </div>
          <div class="stat-item">
            <label>时间状态:</label>
            <span class="stat-value" :class="getTimeStatusClass()">{{ timeStatus }}</span>
          </div>
        </div>
      </div>
      
      <!-- 快捷时间按钮 -->
      <div class="quick-time-buttons">
        <el-button-group size="mini">
          <el-button @click="setPresetTime('morning')" class="preset-btn morning">
            早班 (08:00-12:00)
          </el-button>
          <el-button @click="setPresetTime('afternoon')" class="preset-btn afternoon">
            午班 (13:00-17:00)
          </el-button>
          <el-button @click="setPresetTime('night')" class="preset-btn night">
            晚班 (18:00-22:00)
          </el-button>
          <el-button @click="setPresetTime('overtime')" class="preset-btn overtime">
            加班 (19:00-23:00)
          </el-button>
        </el-button-group>
      </div>
    </div>
    
    <!-- 批量应用设置 -->
    <div v-if="showBatchControls" class="batch-controls">
      <div class="batch-header">
        <h5>批量时间设置</h5>
        <el-switch
          v-model="batchMode"
          active-text="批量模式"
          inactive-text="单独设置"
          size="mini"
        />
      </div>
      
      <div v-if="batchMode" class="batch-options">
        <el-radio-group v-model="batchApplyMode" size="mini">
          <el-radio-button label="selected">
            仅选中人员 ({{ selectedPersonnelCount }})
          </el-radio-button>
          <el-radio-button label="all">
            全部人员 ({{ totalPersonnelCount }})
          </el-radio-button>
          <el-radio-button label="scheduled">
            有排班人员
          </el-radio-button>
        </el-radio-group>
        
        <el-button
          type="primary"
          size="mini"
          @click="applyBatchTimeSettings"
          :disabled="!canApplyBatchTime"
          :loading="applying"
        >
          批量应用
        </el-button>
      </div>
    </div>
    
    <!-- 时间冲突检查 -->
    <div v-if="timeConflicts.length > 0" class="time-conflicts">
      <el-alert
        title="时间冲突检测"
        type="warning"
        :closable="false"
        show-icon
      >
        <div slot="default">
          <div v-for="conflict in timeConflicts" :key="conflict.id" class="conflict-item">
            <span class="conflict-personnel">{{ conflict.personnelName }}</span>
            <span class="conflict-description">{{ conflict.description }}</span>
            <el-button size="mini" type="text" @click="resolveConflict(conflict)">
              解决冲突
            </el-button>
          </div>
        </div>
      </el-alert>
    </div>
    
    <!-- 智能时间建议 -->
    <div v-if="timeSuggestions.length > 0" class="time-suggestions">
      <div class="suggestions-header">
        <h5>
          <i class="el-icon-lightbulb"></i>
          智能时间建议
        </h5>
        <el-button size="mini" type="text" @click="hideSuggestions">隐藏</el-button>
      </div>
      
      <div class="suggestions-list">
        <div 
          v-for="suggestion in timeSuggestions" 
          :key="suggestion.id" 
          class="suggestion-item"
          @click="applySuggestion(suggestion)"
        >
          <div class="suggestion-icon">
            <i :class="suggestion.icon"></i>
          </div>
          <div class="suggestion-content">
            <div class="suggestion-title">{{ suggestion.title }}</div>
            <div class="suggestion-desc">{{ suggestion.description }}</div>
          </div>
          <div class="suggestion-time">{{ suggestion.timeRange }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
/**
 * 派工时间管理器组件
 * 从WorkHourDispatchDialog.vue优化拆分而来，专门负责派工时间管理
 * @author Claude Code Assistant
 * @date 2025-09-01
 */

// 导入工具函数
import { 
  timeToMinutes, 
  minutesToTimeString, 
  calculateTimeDifference,
  isValidTimeFormat,
  parseTimeString,
  formatTimeOnly 
} from '../utils/timeUtils'

export default {
  name: 'DispatchTimeManager',
  
  props: {
    // 当前开始时间
    modelStartTime: {
      type: String,
      default: ''
    },
    
    // 当前结束时间
    modelEndTime: {
      type: String,
      default: ''
    },
    
    // 人员列表
    personnelList: {
      type: Array,
      default: () => []
    },
    
    // 已选人员数量
    selectedPersonnelCount: {
      type: Number,
      default: 0
    },
    
    // 总人员数量
    totalPersonnelCount: {
      type: Number,
      default: 0
    },
    
    // 任务标准工时信息
    standardTime: {
      type: Object,
      default: () => ({
        manual: 0,
        machine: 0,
        total: 0,
        totalTimeDisplay: '00:00:00'
      })
    },
    
    // 是否显示批量控制
    showBatchControls: {
      type: Boolean,
      default: true
    },
    
    // 班次模板
    shiftTemplates: {
      type: Array,
      default: () => [
        { name: '早班', startTime: '08:00:00', endTime: '12:00:00' },
        { name: '午班', startTime: '13:00:00', endTime: '17:00:00' },
        { name: '晚班', startTime: '18:00:00', endTime: '22:00:00' }
      ]
    }
  },
  
  data() {
    return {
      // 内部时间状态
      startTime: this.modelStartTime,
      endTime: this.modelEndTime,
      
      // 批量模式
      batchMode: false,
      batchApplyMode: 'selected', // selected | all | scheduled
      applying: false,
      
      // 时间选择器选项
      startTimeOptions: {
        start: '00:00:00',
        end: '23:59:59',
        step: '00:15:00'
      },
      endTimeOptions: {
        start: '00:00:00',
        end: '23:59:59',
        step: '00:15:00'
      },
      
      // 时间冲突
      timeConflicts: [],
      
      // 时间建议
      timeSuggestions: [],
      
      // 内部状态
      showPresets: false
    }
  },
  
  computed: {
    /**
     * 工作时长
     */
    workDuration() {
      if (!this.startTime || !this.endTime) return '00:00:00'
      
      const duration = calculateTimeDifference(this.startTime, this.endTime)
      return minutesToTimeString(duration)
    },
    
    /**
     * 预计产量
     */
    estimatedOutput() {
      if (!this.startTime || !this.endTime || !this.standardTime.total) return '0'
      
      const workMinutes = calculateTimeDifference(this.startTime, this.endTime)
      const standardMinutes = this.standardTime.total / 60 // 标准工时是秒数，转为分钟
      
      if (standardMinutes <= 0) return '0'
      
      const output = Math.floor(workMinutes / standardMinutes)
      return output.toLocaleString()
    },
    
    /**
     * 时间状态
     */
    timeStatus() {
      if (!this.startTime || !this.endTime) return '未设置'
      
      const workMinutes = calculateTimeDifference(this.startTime, this.endTime)
      if (workMinutes <= 0) return '时间错误'
      if (workMinutes < 60) return '时间过短'
      if (workMinutes > 12 * 60) return '时间过长'
      return '正常范围'
    },
    
    /**
     * 是否可以应用批量时间设置
     */
    canApplyBatchTime() {
      if (!this.batchMode) return false
      if (!this.startTime || !this.endTime) return false
      
      const targetCount = this.getTargetPersonnelCount()
      return targetCount > 0
    }
  },
  
  watch: {
    modelStartTime(newVal) {
      this.startTime = newVal
    },
    
    modelEndTime(newVal) {
      this.endTime = newVal
    },
    
    startTime(newVal) {
      this.$emit('update:modelStartTime', newVal)
      this.$emit('time-change', { startTime: newVal, endTime: this.endTime })
      this.checkTimeConflicts()
      this.generateTimeSuggestions()
    },
    
    endTime(newVal) {
      this.$emit('update:modelEndTime', newVal)  
      this.$emit('time-change', { startTime: this.startTime, endTime: newVal })
      this.checkTimeConflicts()
      this.generateTimeSuggestions()
    }
  },
  
  methods: {
    /**
     * 获取时间状态样式类
     */
    getTimeStatusClass() {
      const status = this.timeStatus
      if (status === '正常范围') return 'status-normal'
      if (status === '时间错误' || status === '时间过短' || status === '时间过长') return 'status-warning'
      return 'status-info'
    },
    
    /**
     * 处理开始时间变化
     */
    handleStartTimeChange(value) {
      if (!value) return
      
      // 如果结束时间未设置或小于开始时间，自动设置结束时间
      if (!this.endTime || this.endTime <= value) {
        const startMinutes = timeToMinutes(value)
        const endMinutes = startMinutes + 8 * 60 // 默认8小时工作时长
        this.endTime = minutesToTimeString(endMinutes % (24 * 60))
      }
      
      // 触发冲突检测
      this.checkTimeConflictIfNeeded()
    },
    
    /**
     * 处理结束时间变化
     */
    handleEndTimeChange(value) {
      if (!value) return
      
      // 检查时间逻辑
      if (this.startTime && value <= this.startTime) {
        this.$message.warning('结束时间必须晚于开始时间')
        // 自动调整为开始时间+1小时
        const startMinutes = timeToMinutes(this.startTime)
        this.endTime = minutesToTimeString(startMinutes + 60)
      }
      
      // 触发冲突检测
      this.checkTimeConflictIfNeeded()
    },
    
    /**
     * 检查时间冲突（如果需要的话）
     */
    checkTimeConflictIfNeeded() {
      console.log('=== DispatchTimeManager 时间变化 ===')
      console.log('开始时间:', this.startTime)
      console.log('结束时间:', this.endTime)
      
      // 检查是否有完整的时间信息
      if (!this.startTime || !this.endTime) {
        console.log('时间不完整，跳过冲突检测')
        return
      }
      
      // 通知父组件进行冲突检测
      this.$emit('time-conflict-check', {
        startTime: this.startTime,
        endTime: this.endTime,
        personnelId: this.personnelId
      })
    },
    
    /**
     * 使用当前时间
     */
    useCurrentTime() {
      const now = new Date()
      this.startTime = formatTimeOnly(now)
      
      // 结束时间设为8小时后
      const endTime = new Date(now.getTime() + 8 * 60 * 60 * 1000)
      this.endTime = formatTimeOnly(endTime)
      
      this.$message.success('已设置为当前时间')
    },
    
    /**
     * 使用班次模板
     */
    useShiftTemplate() {
      const now = new Date()
      const currentHour = now.getHours()
      
      // 根据当前时间智能选择班次
      let selectedShift
      if (currentHour >= 6 && currentHour < 14) {
        selectedShift = this.shiftTemplates.find(s => s.name === '早班')
      } else if (currentHour >= 14 && currentHour < 20) {
        selectedShift = this.shiftTemplates.find(s => s.name === '午班')
      } else {
        selectedShift = this.shiftTemplates.find(s => s.name === '晚班')
      }
      
      if (selectedShift) {
        this.startTime = selectedShift.startTime
        this.endTime = selectedShift.endTime
        this.$message.success(`已应用${selectedShift.name}时间模板`)
      }
    },
    
    /**
     * 显示时间预设
     */
    showTimePresets() {
      this.showPresets = !this.showPresets
    },
    
    /**
     * 设置预设时间
     */
    setPresetTime(preset) {
      const presets = {
        morning: { start: '08:00:00', end: '12:00:00', name: '早班' },
        afternoon: { start: '13:00:00', end: '17:00:00', name: '午班' },
        night: { start: '18:00:00', end: '22:00:00', name: '晚班' },
        overtime: { start: '19:00:00', end: '23:00:00', name: '加班' }
      }
      
      const selected = presets[preset]
      if (selected) {
        this.startTime = selected.start
        this.endTime = selected.end
        this.$message.success(`已设置为${selected.name}时间`)
      }
    },
    
    /**
     * 获取目标人员数量
     */
    getTargetPersonnelCount() {
      switch (this.batchApplyMode) {
        case 'selected':
          return this.selectedPersonnelCount
        case 'all':
          return this.totalPersonnelCount
        case 'scheduled':
          return this.personnelList.filter(p => p.hasSchedule).length
        default:
          return 0
      }
    },
    
    /**
     * 应用批量时间设置
     */
    async applyBatchTimeSettings() {
      if (!this.canApplyBatchTime) {
        this.$message.warning('请先设置有效的时间范围')
        return
      }
      
      this.applying = true
      
      try {
        const settings = {
          startTime: this.startTime,
          endTime: this.endTime,
          applyMode: this.batchApplyMode
        }
        
        // 发出批量应用事件
        this.$emit('batch-apply-time', settings)
        
        const targetCount = this.getTargetPersonnelCount()
        this.$message.success(`已为 ${targetCount} 名人员应用时间设置`)
        
      } catch (error) {
        console.error('[DispatchTimeManager] 批量应用时间设置失败:', error)
        this.$message.error('批量应用失败，请重试')
      } finally {
        this.applying = false
      }
    },
    
    /**
     * 检查时间冲突
     */
    checkTimeConflicts() {
      this.timeConflicts = []
      
      if (!this.startTime || !this.endTime) return
      
      // 检查时间逻辑冲突
      if (this.startTime >= this.endTime) {
        this.timeConflicts.push({
          id: 'time-logic',
          personnelName: '时间设置',
          description: '结束时间必须晚于开始时间',
          type: 'logic'
        })
      }
      
      // 检查工作时长是否合理
      const workMinutes = calculateTimeDifference(this.startTime, this.endTime)
      if (workMinutes > 12 * 60) {
        this.timeConflicts.push({
          id: 'work-duration',
          personnelName: '工作时长',
          description: '工作时长超过12小时，可能违反劳动法规',
          type: 'duration'
        })
      }
    },
    
    /**
     * 解决时间冲突
     */
    resolveConflict(conflict) {
      switch (conflict.type) {
        case 'logic':
          // 自动调整结束时间
          const startMinutes = timeToMinutes(this.startTime)
          this.endTime = minutesToTimeString(startMinutes + 8 * 60)
          break
          
        case 'duration':
          // 调整为8小时工作时长
          const currentStartMinutes = timeToMinutes(this.startTime)
          this.endTime = minutesToTimeString(currentStartMinutes + 8 * 60)
          break
      }
      
      this.$message.success('已自动解决时间冲突')
    },
    
    /**
     * 生成时间建议
     */
    generateTimeSuggestions() {
      this.timeSuggestions = []
      
      if (!this.startTime || !this.endTime) {
        // 建议设置标准工作时间
        this.timeSuggestions.push({
          id: 'standard-work',
          title: '标准工作时间',
          description: '建议设置8小时标准工作时间',
          timeRange: '08:00:00 - 16:00:00',
          icon: 'el-icon-time'
        })
        return
      }
      
      const workMinutes = calculateTimeDifference(this.startTime, this.endTime)
      const now = new Date()
      const currentHour = now.getHours()
      
      // 根据当前时间和工作时长生成建议
      if (workMinutes < 4 * 60) {
        this.timeSuggestions.push({
          id: 'extend-time',
          title: '延长工作时间',
          description: '当前工作时间较短，建议延长至4-8小时',
          timeRange: `${this.startTime} - ${minutesToTimeString(timeToMinutes(this.startTime) + 6 * 60)}`,
          icon: 'el-icon-circle-plus'
        })
      }
      
      // 班次优化建议
      if (currentHour >= 8 && currentHour < 12) {
        this.timeSuggestions.push({
          id: 'morning-shift',
          title: '早班优化',
          description: '当前时间适合安排早班作业',
          timeRange: '08:00:00 - 12:00:00',
          icon: 'el-icon-sunny'
        })
      }
    },
    
    /**
     * 应用时间建议
     */
    applySuggestion(suggestion) {
      const [start, end] = suggestion.timeRange.split(' - ')
      this.startTime = start
      this.endTime = end
      
      this.$message.success(`已应用建议: ${suggestion.title}`)
      this.hideSuggestions()
    },
    
    /**
     * 隐藏建议
     */
    hideSuggestions() {
      this.timeSuggestions = []
    },
    
    /**
     * 重置时间设置
     */
    resetTime() {
      this.startTime = ''
      this.endTime = ''
      this.batchMode = false
      this.timeConflicts = []
      this.timeSuggestions = []
    },
    
    /**
     * 获取时间设置摘要
     */
    getTimeSummary() {
      return {
        startTime: this.startTime,
        endTime: this.endTime,
        workDuration: this.workDuration,
        estimatedOutput: this.estimatedOutput,
        timeStatus: this.timeStatus,
        hasConflicts: this.timeConflicts.length > 0
      }
    }
  }
}
</script>

<style scoped>
.dispatch-time-manager {
  margin-bottom: 16px;
}

/* 时间面板 */
.time-panel {
  background: #f8f9fa;
  border: 1px solid #e9ecef;
  border-radius: 6px;
  padding: 16px;
  margin-bottom: 16px;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.panel-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: #2c3e50;
  display: flex;
  align-items: center;
  gap: 6px;
}

.panel-title i {
  color: #67c23a;
}

/* 时间设置 */
.time-settings {
  margin-bottom: 16px;
}

.time-inputs {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 12px;
}

.time-group {
  flex: 1;
}

.time-label {
  display: block;
  font-size: 12px;
  color: #606266;
  margin-bottom: 4px;
  font-weight: 500;
}

.time-input {
  width: 100%;
}

.time-separator {
  display: flex;
  align-items: center;
  color: #909399;
  font-size: 16px;
  margin-top: 16px;
}

/* 时间统计 */
.time-statistics {
  display: flex;
  gap: 24px;
  padding: 12px;
  background: white;
  border-radius: 4px;
  border: 1px solid #e9ecef;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.stat-item label {
  font-size: 12px;
  color: #606266;
  white-space: nowrap;
}

.stat-value {
  font-size: 13px;
  font-weight: 600;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
}

.stat-value.duration {
  color: #67c23a;
}

.stat-value.output {
  color: #409eff;
}

.stat-value.status-normal {
  color: #67c23a;
}

.stat-value.status-warning {
  color: #e6a23c;
}

.stat-value.status-info {
  color: #909399;
}

/* 快捷时间按钮 */
.quick-time-buttons {
  display: flex;
  justify-content: center;
}

.preset-btn {
  font-size: 11px;
  padding: 4px 8px;
}

.preset-btn.morning {
  background-color: #fef0e6;
  border-color: #f39800;
  color: #f39800;
}

.preset-btn.afternoon {
  background-color: #e6f7ff;
  border-color: #1890ff;
  color: #1890ff;
}

.preset-btn.night {
  background-color: #f6f0ff;
  border-color: #722ed1;
  color: #722ed1;
}

.preset-btn.overtime {
  background-color: #fff2e8;
  border-color: #fa8c16;
  color: #fa8c16;
}

/* 批量控制 */
.batch-controls {
  background: white;
  border: 1px solid #e9ecef;
  border-radius: 6px;
  padding: 16px;
  margin-bottom: 16px;
}

.batch-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.batch-header h5 {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  color: #2c3e50;
}

.batch-options {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

/* 时间冲突 */
.time-conflicts {
  margin-bottom: 16px;
}

.conflict-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid #f0f0f0;
}

.conflict-item:last-child {
  border-bottom: none;
}

.conflict-personnel {
  font-weight: 600;
  color: #303133;
  font-size: 12px;
}

.conflict-description {
  flex: 1;
  margin: 0 12px;
  font-size: 12px;
  color: #606266;
}

/* 时间建议 */
.time-suggestions {
  background: #f0f9ff;
  border: 1px solid #bfdbfe;
  border-radius: 6px;
  padding: 16px;
}

.suggestions-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.suggestions-header h5 {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  color: #1e40af;
  display: flex;
  align-items: center;
  gap: 6px;
}

.suggestions-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.suggestion-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: white;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.suggestion-item:hover {
  background: #f8fafc;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}

.suggestion-icon {
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #dbeafe;
  border-radius: 50%;
  color: #2563eb;
  font-size: 12px;
}

.suggestion-content {
  flex: 1;
}

.suggestion-title {
  font-size: 12px;
  font-weight: 600;
  color: #1e40af;
  margin-bottom: 2px;
}

.suggestion-desc {
  font-size: 11px;
  color: #64748b;
}

.suggestion-time {
  font-size: 11px;
  font-weight: 600;
  color: #059669;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .time-inputs {
    flex-direction: column;
    gap: 12px;
  }
  
  .time-separator {
    margin: 0;
    transform: rotate(90deg);
  }
  
  .time-statistics {
    flex-direction: column;
    gap: 8px;
  }
  
  .batch-options {
    flex-direction: column;
    align-items: stretch;
  }
  
  .quick-time-buttons .el-button-group {
    flex-wrap: wrap;
  }
}
</style>