<template>
  <div class="attendance-calculator">
    <!-- 工时统计概览 -->
    <div class="statistics-overview">
      <div class="overview-header">
        <h4 class="overview-title">
          <i class="el-icon-data-analysis"></i>
          工时统计
        </h4>
        <div class="refresh-button">
          <el-button 
            size="mini" 
            icon="el-icon-refresh" 
            @click="refreshCalculation"
            :loading="calculating"
          >
            刷新
          </el-button>
        </div>
      </div>
      
      <div class="statistics-grid">
        <!-- 可用工时 -->
        <div class="stat-card available">
          <div class="stat-icon">
            <i class="el-icon-time"></i>
          </div>
          <div class="stat-content">
            <div class="stat-label">总可用工时</div>
            <div class="stat-value">{{ totalAvailableHours }}</div>
            <div class="stat-detail">{{ availablePersonnelCount }} 人</div>
          </div>
        </div>
        
        <!-- 已派工时 -->
        <div class="stat-card dispatched">
          <div class="stat-icon">
            <i class="el-icon-check"></i>
          </div>
          <div class="stat-content">
            <div class="stat-label">已派工时</div>
            <div class="stat-value">{{ totalDispatchedHours }}</div>
            <div class="stat-detail">{{ dispatchedPersonnelCount }} 人</div>
          </div>
        </div>
        
        <!-- 利用率 -->
        <div class="stat-card utilization">
          <div class="stat-icon">
            <i class="el-icon-pie-chart"></i>
          </div>
          <div class="stat-content">
            <div class="stat-label">工时利用率</div>
            <div class="stat-value" :class="getUtilizationClass()">{{ utilizationRate }}</div>
            <div class="stat-detail">{{ getUtilizationText() }}</div>
          </div>
        </div>
        
        <!-- 预计产出 -->
        <div class="stat-card output">
          <div class="stat-icon">
            <i class="el-icon-goods"></i>
          </div>
          <div class="stat-content">
            <div class="stat-label">预计产出</div>
            <div class="stat-value">{{ estimatedOutput }}</div>
            <div class="stat-detail">{{ taskInfo.unit || '件' }}</div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 详细计算信息 -->
    <div v-if="showDetails" class="calculation-details">
      <div class="details-header">
        <h4 class="details-title">
          <i class="el-icon-document-checked"></i>
          计算详情
        </h4>
        <el-button 
          size="mini" 
          type="text" 
          @click="toggleDetails"
        >
          {{ showDetails ? '收起' : '展开' }}
        </el-button>
      </div>
      
      <div class="details-content">
        <!-- 标准工时信息 -->
        <div class="detail-section">
          <h5>标准工时信息</h5>
          <div class="detail-grid">
            <div class="detail-item">
              <label>人工工时：</label>
              <span class="value time">{{ standardTime.manualTime }}</span>
            </div>
            <div class="detail-item">
              <label>机器工时：</label>
              <span class="value time">{{ standardTime.machineTime }}</span>
            </div>
            <div class="detail-item">
              <label>总标准工时：</label>
              <span class="value time total">{{ standardTime.totalTimeDisplay }}</span>
            </div>
            <div class="detail-item full-width">
              <label>计算公式：</label>
              <span class="value formula">{{ standardTime.calculationFormula }}</span>
            </div>
          </div>
        </div>
        
        <!-- 人员考勤分析 -->
        <div class="detail-section">
          <h5>人员考勤分析</h5>
          <div class="attendance-analysis">
            <div class="analysis-item">
              <span class="analysis-label">有考勤数据：</span>
              <span class="analysis-value">{{ attendanceStats.withAttendance }} 人</span>
            </div>
            <div class="analysis-item">
              <span class="analysis-label">无考勤数据：</span>
              <span class="analysis-value">{{ attendanceStats.withoutAttendance }} 人</span>
            </div>
            <div class="analysis-item">
              <span class="analysis-label">平均考勤时长：</span>
              <span class="analysis-value">{{ attendanceStats.averageDuration }}</span>
            </div>
          </div>
        </div>
        
        <!-- 设备利用分析 -->
        <div v-if="equipmentStats.length > 0" class="detail-section">
          <h5>设备利用分析</h5>
          <div class="equipment-analysis">
            <div v-for="equipment in equipmentStats" :key="equipment.equipmentId" class="equipment-item">
              <span class="equipment-name">{{ equipment.equipmentName }}</span>
              <span class="equipment-usage">{{ equipment.assignedPersonnel }} 人分配</span>
              <span class="equipment-hours">{{ equipment.totalHours }} 工时</span>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 计算警告和建议 -->
    <div v-if="warnings.length > 0" class="calculation-warnings">
      <el-alert
        v-for="warning in warnings"
        :key="warning.id"
        :title="warning.title"
        :description="warning.description"
        :type="warning.type"
        show-icon
        :closable="false"
        class="warning-item"
      />
    </div>
    
    <!-- 导出功能 -->
    <div v-if="showExport" class="export-section">
      <el-button-group size="small">
        <el-button icon="el-icon-download" @click="exportToExcel">导出Excel</el-button>
        <el-button icon="el-icon-printer" @click="printReport">打印报告</el-button>
        <el-button icon="el-icon-share" @click="shareReport">分享报告</el-button>
      </el-button-group>
    </div>
  </div>
</template>

<script>
/**
 * 考勤工时计算器组件
 * 从WorkHourDispatchDialog.vue优化拆分而来，专门负责工时计算和统计分析
 * @author Claude Code Assistant
 * @date 2025-09-01
 */

// 导入工具函数
import { 
  timeToMinutes, 
  minutesToTimeString, 
  calculateTimeDifference,
  formatTimeFromSeconds 
} from '../utils/timeUtils'
import { calculateUtilizationRate } from '../utils/dispatchUtils'

export default {
  name: 'AttendanceCalculator',
  
  props: {
    // 人员列表
    personnelList: {
      type: Array,
      default: () => []
    },
    
    // 已选人员列表
    selectedPersonnelList: {
      type: Array,
      default: () => []
    },
    
    // 任务信息
    taskInfo: {
      type: Object,
      default: () => ({})
    },
    
    // 标准工时信息
    standardTime: {
      type: Object,
      default: () => ({
        manual: 0,
        machine: 0,
        total: 0,
        manualTime: '00:00:00',
        machineTime: '00:00:00',
        totalTimeDisplay: '00:00:00',
        calculationFormula: '00:00:00 + 00:00:00 = 00:00:00'
      })
    },
    
    // 设备列表
    equipmentList: {
      type: Array,
      default: () => []
    },
    
    // 是否显示详细信息
    showDetails: {
      type: Boolean,
      default: false
    },
    
    // 是否显示导出功能
    showExport: {
      type: Boolean,
      default: false
    },
    
    // 更新触发器
    updateKey: {
      type: [Number, String],
      default: 0
    }
  },
  
  data() {
    return {
      // 计算状态
      calculating: false,
      
      // 计算结果缓存
      calculationCache: {},
      
      // 内部显示控制
      internalShowDetails: this.showDetails
    }
  },
  
  computed: {
    /**
     * 总可用工时
     */
    totalAvailableHours() {
      let totalMinutes = 0
      
      this.personnelList.forEach(person => {
        if (person.attendanceDuration) {
          totalMinutes += timeToMinutes(person.attendanceDuration)
        }
      })
      
      return this.formatHourDisplay(totalMinutes)
    },
    
    /**
     * 总已派工时
     */
    totalDispatchedHours() {
      let totalMinutes = 0
      
      this.personnelList.forEach(person => {
        if (person.planStartTime && person.planEndTime) {
          totalMinutes += calculateTimeDifference(person.planStartTime, person.planEndTime)
        }
      })
      
      return this.formatHourDisplay(totalMinutes)
    },
    
    /**
     * 工时利用率
     */
    utilizationRate() {
      const availableMinutes = this.getTotalAvailableMinutes()
      const dispatchedMinutes = this.getTotalDispatchedMinutes()
      
      return calculateUtilizationRate(availableMinutes, dispatchedMinutes)
    },
    
    /**
     * 可用人员数量
     */
    availablePersonnelCount() {
      return this.personnelList.filter(p => p.attendanceDuration && p.attendanceDuration !== '00:00:00').length
    },
    
    /**
     * 已派工人员数量
     */
    dispatchedPersonnelCount() {
      return this.personnelList.filter(p => p.planStartTime && p.planEndTime).length
    },
    
    /**
     * 预计产出
     */
    estimatedOutput() {
      const totalDispatchedMinutes = this.getTotalDispatchedMinutes()
      const standardMinutes = timeToMinutes(this.standardTime.totalTimeDisplay)
      
      if (standardMinutes <= 0) return '0'
      
      const output = Math.floor((totalDispatchedMinutes / 60) / (standardMinutes / 60))
      return output.toLocaleString()
    },
    
    /**
     * 考勤统计数据
     */
    attendanceStats() {
      let withAttendance = 0
      let withoutAttendance = 0
      let totalMinutes = 0
      
      this.personnelList.forEach(person => {
        if (person.attendanceDuration && person.attendanceDuration !== '00:00:00') {
          withAttendance++
          totalMinutes += timeToMinutes(person.attendanceDuration)
        } else {
          withoutAttendance++
        }
      })
      
      const averageMinutes = withAttendance > 0 ? Math.round(totalMinutes / withAttendance) : 0
      
      return {
        withAttendance,
        withoutAttendance,
        averageDuration: minutesToTimeString(averageMinutes)
      }
    },
    
    /**
     * 设备统计数据
     */
    equipmentStats() {
      const stats = new Map()
      
      this.personnelList.forEach(person => {
        if (person.machineryId) {
          const equipmentId = person.machineryId
          const equipment = this.equipmentList.find(e => e.machineryId === equipmentId)
          
          if (equipment) {
            if (!stats.has(equipmentId)) {
              stats.set(equipmentId, {
                equipmentId,
                equipmentName: equipment.machineryName,
                assignedPersonnel: 0,
                totalMinutes: 0
              })
            }
            
            const stat = stats.get(equipmentId)
            stat.assignedPersonnel++
            
            if (person.planStartTime && person.planEndTime) {
              stat.totalMinutes += calculateTimeDifference(person.planStartTime, person.planEndTime)
            }
          }
        }
      })
      
      return Array.from(stats.values()).map(stat => ({
        ...stat,
        totalHours: this.formatHourDisplay(stat.totalMinutes)
      }))
    },
    
    /**
     * 计算警告和建议
     */
    warnings() {
      const warnings = []
      
      // 检查利用率
      const utilizationValue = parseFloat(this.utilizationRate)
      if (utilizationValue > 100) {
        warnings.push({
          id: 'over-utilization',
          title: '工时利用率超标',
          description: `当前利用率 ${this.utilizationRate}，建议调整派工时间或增加人员`,
          type: 'warning'
        })
      } else if (utilizationValue < 50) {
        warnings.push({
          id: 'under-utilization',
          title: '工时利用率偏低',
          description: `当前利用率 ${this.utilizationRate}，可考虑增加派工任务`,
          type: 'info'
        })
      }
      
      // 检查无考勤数据
      if (this.attendanceStats.withoutAttendance > 0) {
        warnings.push({
          id: 'missing-attendance',
          title: '部分人员缺少考勤数据',
          description: `${this.attendanceStats.withoutAttendance} 人无考勤记录，可能影响工时计算准确性`,
          type: 'warning'
        })
      }
      
      // 检查未分配设备
      const unassignedCount = this.personnelList.filter(p => 
        p.planStartTime && p.planEndTime && !p.machineryId
      ).length
      if (unassignedCount > 0) {
        warnings.push({
          id: 'unassigned-equipment',
          title: '部分人员未分配设备',
          description: `${unassignedCount} 人已派工但未分配设备，建议完善设备分配`,
          type: 'info'
        })
      }
      
      return warnings
    }
  },
  
  watch: {
    updateKey() {
      this.refreshCalculation()
    },
    
    showDetails(newVal) {
      this.internalShowDetails = newVal
    }
  },
  
  methods: {
    /**
     * 获取总可用分钟数
     */
    getTotalAvailableMinutes() {
      let totalMinutes = 0
      this.personnelList.forEach(person => {
        if (person.attendanceDuration) {
          totalMinutes += timeToMinutes(person.attendanceDuration)
        }
      })
      return totalMinutes
    },
    
    /**
     * 获取总已派分钟数
     */
    getTotalDispatchedMinutes() {
      let totalMinutes = 0
      this.personnelList.forEach(person => {
        if (person.planStartTime && person.planEndTime) {
          totalMinutes += calculateTimeDifference(person.planStartTime, person.planEndTime)
        }
      })
      return totalMinutes
    },
    
    /**
     * 格式化工时显示
     */
    formatHourDisplay(minutes) {
      if (minutes <= 0) return '0.00h'
      const hours = (minutes / 60).toFixed(2)
      return `${hours}h`
    },
    
    /**
     * 获取利用率样式类
     */
    getUtilizationClass() {
      const value = parseFloat(this.utilizationRate)
      if (value >= 90) return 'high'
      if (value >= 60) return 'medium'
      return 'low'
    },
    
    /**
     * 获取利用率描述文本
     */
    getUtilizationText() {
      const value = parseFloat(this.utilizationRate)
      if (value >= 90) return '高效利用'
      if (value >= 60) return '正常范围'
      if (value > 0) return '有待提升'
      return '未开始'
    },
    
    /**
     * 刷新计算
     */
    refreshCalculation() {
      this.calculating = true
      
      // 模拟异步计算
      setTimeout(() => {
        this.calculationCache = {}
        this.calculating = false
        this.$emit('calculation-updated', {
          totalAvailableHours: this.totalAvailableHours,
          totalDispatchedHours: this.totalDispatchedHours,
          utilizationRate: this.utilizationRate,
          estimatedOutput: this.estimatedOutput
        })
      }, 500)
    },
    
    /**
     * 切换详情显示
     */
    toggleDetails() {
      this.internalShowDetails = !this.internalShowDetails
      this.$emit('toggle-details', this.internalShowDetails)
    },
    
    /**
     * 导出到Excel
     */
    exportToExcel() {
      const data = {
        statistics: {
          totalAvailableHours: this.totalAvailableHours,
          totalDispatchedHours: this.totalDispatchedHours,
          utilizationRate: this.utilizationRate,
          estimatedOutput: this.estimatedOutput
        },
        attendanceStats: this.attendanceStats,
        equipmentStats: this.equipmentStats,
        warnings: this.warnings
      }
      
      this.$emit('export-excel', data)
    },
    
    /**
     * 打印报告
     */
    printReport() {
      this.$emit('print-report')
    },
    
    /**
     * 分享报告
     */
    shareReport() {
      this.$emit('share-report')
    },
    
    /**
     * 获取计算摘要
     */
    getCalculationSummary() {
      return {
        totalAvailableHours: this.totalAvailableHours,
        totalDispatchedHours: this.totalDispatchedHours,
        utilizationRate: this.utilizationRate,
        estimatedOutput: this.estimatedOutput,
        availablePersonnelCount: this.availablePersonnelCount,
        dispatchedPersonnelCount: this.dispatchedPersonnelCount,
        warnings: this.warnings.length
      }
    }
  }
}
</script>

<style scoped>
.attendance-calculator {
  margin-bottom: 16px;
}

/* 统计概览 */
.statistics-overview {
  background: #f8f9fa;
  border: 1px solid #e9ecef;
  border-radius: 6px;
  padding: 16px;
  margin-bottom: 16px;
}

.overview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.overview-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: #2c3e50;
  display: flex;
  align-items: center;
  gap: 6px;
}

.overview-title i {
  color: #17a2b8;
}

.statistics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}

.stat-card {
  background: white;
  border-radius: 6px;
  padding: 16px;
  display: flex;
  align-items: center;
  gap: 12px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
  transition: transform 0.2s;
}

.stat-card:hover {
  transform: translateY(-2px);
}

.stat-icon {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
}

.stat-card.available .stat-icon {
  background: #e3f2fd;
  color: #1976d2;
}

.stat-card.dispatched .stat-icon {
  background: #e8f5e8;
  color: #388e3c;
}

.stat-card.utilization .stat-icon {
  background: #fff3e0;
  color: #f57c00;
}

.stat-card.output .stat-icon {
  background: #f3e5f5;
  color: #7b1fa2;
}

.stat-content {
  flex: 1;
}

.stat-label {
  font-size: 12px;
  color: #666;
  margin-bottom: 4px;
}

.stat-value {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin-bottom: 2px;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
}

.stat-value.high {
  color: #f56c6c;
}

.stat-value.medium {
  color: #e6a23c;
}

.stat-value.low {
  color: #909399;
}

.stat-detail {
  font-size: 11px;
  color: #999;
}

/* 计算详情 */
.calculation-details {
  background: white;
  border: 1px solid #e9ecef;
  border-radius: 6px;
  margin-bottom: 16px;
}

.details-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #e9ecef;
}

.details-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: #2c3e50;
  display: flex;
  align-items: center;
  gap: 6px;
}

.details-title i {
  color: #67c23a;
}

.details-content {
  padding: 16px;
}

.detail-section {
  margin-bottom: 20px;
}

.detail-section:last-child {
  margin-bottom: 0;
}

.detail-section h5 {
  margin: 0 0 12px 0;
  font-size: 13px;
  font-weight: 600;
  color: #606266;
  border-bottom: 1px solid #f0f0f0;
  padding-bottom: 4px;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
}

.detail-item {
  display: flex;
  align-items: center;
}

.detail-item.full-width {
  grid-column: 1 / -1;
}

.detail-item label {
  font-size: 12px;
  color: #606266;
  margin-right: 8px;
  white-space: nowrap;
}

.value {
  font-size: 13px;
  color: #303133;
}

.value.time {
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-weight: 600;
  color: #67c23a;
}

.value.total {
  color: #409eff;
  font-size: 14px;
}

.value.formula {
  color: #909399;
  font-style: italic;
}

.attendance-analysis, .equipment-analysis {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.analysis-item, .equipment-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px;
  background: #f8f9fa;
  border-radius: 4px;
}

.analysis-label, .equipment-name {
  font-size: 12px;
  color: #606266;
}

.analysis-value, .equipment-usage, .equipment-hours {
  font-size: 12px;
  font-weight: 600;
  color: #303133;
}

/* 警告区域 */
.calculation-warnings {
  margin-bottom: 16px;
}

.warning-item {
  margin-bottom: 8px;
}

.warning-item:last-child {
  margin-bottom: 0;
}

/* 导出区域 */
.export-section {
  text-align: center;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 6px;
  border: 1px dashed #dee2e6;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .statistics-grid {
    grid-template-columns: 1fr;
  }
  
  .detail-grid {
    grid-template-columns: 1fr;
  }
  
  .stat-card {
    flex-direction: column;
    text-align: center;
    gap: 8px;
  }
}

/* 加载动画 */
.calculating {
  opacity: 0.6;
  pointer-events: none;
}
</style>