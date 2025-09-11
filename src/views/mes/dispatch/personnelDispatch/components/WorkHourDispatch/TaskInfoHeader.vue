<template>
  <div class="task-info-header">
    <el-card shadow="never" class="info-card">
      <!-- 任务基础信息 -->
      <div class="task-basic-info">
        <div class="info-row">
          <div class="info-item">
            <span class="info-label">任务编码</span>
            <span class="info-value">{{ taskInfo.taskCode || '--' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">任务名称</span>
            <span class="info-value task-name">{{ taskInfo.taskName || '--' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">工位</span>
            <span class="info-value">{{ taskInfo.workstationName || '--' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">工单</span>
            <span class="info-value">{{ taskInfo.workorderCode || '--' }}</span>
          </div>
        </div>
        
        <div class="info-row">
          <div class="info-item">
            <span class="info-label">产品编码</span>
            <span class="info-value">{{ taskInfo.itemCode || '--' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">产品名称</span>
            <span class="info-value">{{ taskInfo.itemName || '--' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">任务数量</span>
            <span class="info-value quantity">
              {{ formatQuantity(taskInfo.quantity) }} {{ taskInfo.unitOfMeasure || '个' }}
            </span>
          </div>
          <div class="info-item">
            <span class="info-label">任务状态</span>
            <el-tag 
              :type="getStatusType(taskInfo.status)"
              size="small"
            >
              {{ getStatusText(taskInfo.status) }}
            </el-tag>
          </div>
        </div>
      </div>
      
      <!-- 标准工时信息 -->
      <div class="standard-time-info">
        <div class="time-header">
          <i class="el-icon-time"></i>
          <span class="time-title">标准工时信息</span>
        </div>
        
        <div class="time-details">
          <div class="time-item">
            <span class="time-label">人工工时</span>
            <span class="time-value manual">{{ standardTimeInfo.manualTimeDisplay || '--' }}</span>
          </div>
          <div class="time-operator">+</div>
          <div class="time-item">
            <span class="time-label">设备工时</span>
            <span class="time-value machine">{{ standardTimeInfo.machineTimeDisplay || '--' }}</span>
          </div>
          <div class="time-operator">=</div>
          <div class="time-item total">
            <span class="time-label">总工时</span>
            <span class="time-value total">{{ taskStandardTimeDisplay || '--' }}</span>
          </div>
        </div>
        
        <!-- 工时计算说明 -->
        <div class="time-formula" v-if="standardTimeInfo.calculationFormula">
          <span class="formula-label">计算公式：</span>
          <span class="formula-value">{{ standardTimeInfo.calculationFormula }}</span>
        </div>
      </div>
      
      <!-- 任务进度信息（如果有的话） -->
      <div class="task-progress" v-if="taskInfo.completedQuantity || taskInfo.inProgressQuantity">
        <div class="progress-header">
          <i class="el-icon-data-line"></i>
          <span class="progress-title">任务进度</span>
        </div>
        
        <div class="progress-details">
          <div class="progress-item">
            <span class="progress-label">已完成</span>
            <span class="progress-value completed">
              {{ formatQuantity(taskInfo.completedQuantity || 0) }}
            </span>
          </div>
          <div class="progress-item">
            <span class="progress-label">进行中</span>
            <span class="progress-value in-progress">
              {{ formatQuantity(taskInfo.inProgressQuantity || 0) }}
            </span>
          </div>
          <div class="progress-item">
            <span class="progress-label">剩余</span>
            <span class="progress-value remaining">
              {{ formatQuantity(getRemainingQuantity()) }}
            </span>
          </div>
          
          <!-- 进度条 -->
          <div class="progress-bar-wrapper">
            <el-progress
              :percentage="getProgressPercentage()"
              :show-text="false"
              :stroke-width="6"
              :status="getProgressStatus()"
            />
            <span class="progress-text">
              {{ getProgressPercentage() }}% 完成
            </span>
          </div>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script>
export default {
  name: 'TaskInfoHeader',
  props: {
    taskInfo: {
      type: Object,
      default: () => ({})
    },
    taskStandardTimeDisplay: {
      type: String,
      default: '--'
    }
  },
  
  computed: {
    standardTimeInfo() {
      const manual = (this.taskInfo.standardManualTime) || 0
      const machine = (this.taskInfo.standardMachineTime) || 0
      const total = manual + machine
      
      return {
        manual,
        machine,
        total,
        manualTimeDisplay: this.formatTime(manual),
        machineTimeDisplay: this.formatTime(machine),
        totalTimeDisplay: this.formatTime(total),
        calculationFormula: total > 0 
          ? `${this.formatTime(manual)} + ${this.formatTime(machine)} = ${this.formatTime(total)}`
          : null
      }
    }
  },
  
  methods: {
    /**
     * 格式化数量显示
     */
    formatQuantity(quantity) {
      if (quantity === null || quantity === undefined || quantity === '') {
        return '--'
      }
      
      const num = Number(quantity)
      if (isNaN(num)) {
        return '--'
      }
      
      return Number.isInteger(num) ? num.toString() : num.toFixed(2)
    },
    
    /**
     * 格式化时间显示（分钟转HH:mm:ss）
     */
    formatTime(minutes) {
      if (!minutes || minutes <= 0) {
        return '00:00:00'
      }
      
      const hours = Math.floor(minutes / 60)
      const mins = Math.floor(minutes % 60)
      const seconds = Math.round((minutes % 1) * 60)
      
      return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
    },
    
    /**
     * 获取任务状态对应的标签类型
     */
    getStatusType(status) {
      const statusMap = {
        'PENDING': 'info',
        'READY': 'warning',
        'IN_PROGRESS': 'primary',
        'COMPLETED': 'success',
        'PAUSED': 'warning',
        'CANCELLED': 'danger',
        'FAILED': 'danger'
      }
      
      return statusMap[status] || 'info'
    },
    
    /**
     * 获取任务状态显示文本
     */
    getStatusText(status) {
      const statusMap = {
        'PENDING': '待开始',
        'READY': '准备中',
        'IN_PROGRESS': '进行中',
        'COMPLETED': '已完成',
        'PAUSED': '暂停',
        'CANCELLED': '已取消',
        'FAILED': '失败'
      }
      
      return statusMap[status] || '未知'
    },
    
    /**
     * 计算剩余数量
     */
    getRemainingQuantity() {
      const total = this.taskInfo.quantity || 0
      const completed = this.taskInfo.completedQuantity || 0
      const inProgress = this.taskInfo.inProgressQuantity || 0
      
      return Math.max(0, total - completed - inProgress)
    },
    
    /**
     * 计算进度百分比
     */
    getProgressPercentage() {
      const total = this.taskInfo.quantity || 0
      if (total <= 0) return 0
      
      const completed = this.taskInfo.completedQuantity || 0
      const inProgress = this.taskInfo.inProgressQuantity || 0
      
      const percentage = Math.round(((completed + inProgress * 0.5) / total) * 100)
      return Math.min(100, Math.max(0, percentage))
    },
    
    /**
     * 获取进度条状态
     */
    getProgressStatus() {
      const percentage = this.getProgressPercentage()
      
      if (percentage >= 100) return 'success'
      if (percentage >= 80) return null
      if (percentage >= 50) return 'warning'
      return 'exception'
    }
  }
}
</script>

<style lang="scss" scoped>
.task-info-header {
  margin-bottom: 20px;
  
  .info-card {
    border: 1px solid #e6ebf5;
    border-radius: 6px;
    
    :deep(.el-card__body) {
      padding: 20px;
    }
  }
}

.task-basic-info {
  .info-row {
    display: flex;
    align-items: center;
    margin-bottom: 15px;
    
    &:last-child {
      margin-bottom: 20px;
    }
  }
  
  .info-item {
    flex: 1;
    display: flex;
    align-items: center;
    min-width: 0;
    
    .info-label {
      color: #606266;
      font-size: 13px;
      white-space: nowrap;
      margin-right: 8px;
      width: 70px;
      text-align: right;
    }
    
    .info-value {
      color: #303133;
      font-weight: 500;
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      
      &.task-name {
        color: #409EFF;
        font-weight: 600;
      }
      
      &.quantity {
        color: #E6A23C;
        font-weight: 600;
      }
    }
  }
}

.standard-time-info {
  border-top: 1px solid #f0f2f7;
  padding-top: 15px;
  margin-bottom: 15px;
  
  .time-header {
    display: flex;
    align-items: center;
    margin-bottom: 12px;
    
    i {
      color: #409EFF;
      margin-right: 6px;
      font-size: 16px;
    }
    
    .time-title {
      color: #303133;
      font-weight: 600;
      font-size: 14px;
    }
  }
  
  .time-details {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 15px;
    margin-bottom: 10px;
  }
  
  .time-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    
    .time-label {
      color: #909399;
      font-size: 12px;
      margin-bottom: 4px;
    }
    
    .time-value {
      color: #303133;
      font-weight: 600;
      font-size: 14px;
      padding: 4px 8px;
      border-radius: 4px;
      background-color: #f5f7fa;
      
      &.manual {
        background-color: #e1f3d8;
        color: #67c23a;
      }
      
      &.machine {
        background-color: #fdf6ec;
        color: #e6a23c;
      }
      
      &.total {
        background-color: #ecf5ff;
        color: #409eff;
        font-size: 16px;
        font-weight: 700;
      }
    }
    
    &.total {
      .time-label {
        color: #409EFF;
        font-weight: 600;
      }
    }
  }
  
  .time-operator {
    color: #909399;
    font-size: 16px;
    font-weight: bold;
    margin: 0 5px;
  }
  
  .time-formula {
    padding: 8px 12px;
    background-color: #f8f9fa;
    border-radius: 4px;
    font-size: 12px;
    
    .formula-label {
      color: #606266;
    }
    
    .formula-value {
      color: #303133;
      font-family: monospace;
      margin-left: 8px;
    }
  }
}

.task-progress {
  border-top: 1px solid #f0f2f7;
  padding-top: 15px;
  
  .progress-header {
    display: flex;
    align-items: center;
    margin-bottom: 12px;
    
    i {
      color: #67C23A;
      margin-right: 6px;
      font-size: 16px;
    }
    
    .progress-title {
      color: #303133;
      font-weight: 600;
      font-size: 14px;
    }
  }
  
  .progress-details {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 20px;
  }
  
  .progress-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    
    .progress-label {
      color: #909399;
      font-size: 12px;
      margin-bottom: 4px;
    }
    
    .progress-value {
      font-weight: 600;
      font-size: 14px;
      padding: 2px 6px;
      border-radius: 4px;
      
      &.completed {
        color: #67C23A;
        background-color: #f0f9ff;
      }
      
      &.in-progress {
        color: #E6A23C;
        background-color: #fdf6ec;
      }
      
      &.remaining {
        color: #F56C6C;
        background-color: #fef0f0;
      }
    }
  }
  
  .progress-bar-wrapper {
    flex: 1;
    display: flex;
    align-items: center;
    margin-left: 20px;
    
    :deep(.el-progress) {
      flex: 1;
      margin-right: 10px;
    }
    
    .progress-text {
      color: #606266;
      font-size: 12px;
      white-space: nowrap;
    }
  }
}

// 响应式设计
@media (max-width: 1200px) {
  .time-details {
    justify-content: space-around;
    
    .time-item {
      margin-bottom: 10px;
    }
  }
  
  .progress-details {
    flex-direction: column;
    align-items: stretch;
    
    .progress-bar-wrapper {
      margin-left: 0;
      margin-top: 10px;
    }
  }
}

@media (max-width: 768px) {
  .info-row {
    flex-direction: column;
    align-items: stretch;
    
    .info-item {
      margin-bottom: 8px;
      
      .info-label {
        width: 80px;
        text-align: left;
      }
    }
  }
  
  .time-details {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
    
    .time-item {
      flex-direction: row;
      justify-content: space-between;
    }
    
    .time-operator {
      display: none;
    }
  }
}
</style>