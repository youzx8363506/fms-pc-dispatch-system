<template>
  <div class="task-info-header">
    <!-- 任务信息展示区 -->
    <div class="task-info-card">
      <div class="info-header">
        <h4 class="task-title">
          <i class="el-icon-document"></i>
          任务信息
        </h4>
        <div class="task-status">
          <el-tag 
            :type="getTaskStatusType(taskInfo.status)" 
            size="small"
          >
            {{ getTaskStatusText(taskInfo.status) }}
          </el-tag>
        </div>
      </div>
      
      <div class="info-content">
        <div class="info-row">
          <div class="info-item">
            <label>任务编号：</label>
            <span class="info-value">{{ taskInfo.taskCode || '未知' }}</span>
          </div>
          <div class="info-item">
            <label>工序名称：</label>
            <span class="info-value">{{ taskInfo.processName || '未知' }}</span>
          </div>
          <div class="info-item">
            <label>产品名称：</label>
            <span class="info-value">{{ taskInfo.itemName || '未知' }}</span>
          </div>
        </div>
        
        <div class="info-row">
          <div class="info-item">
            <label>计划数量：</label>
            <span class="info-value number">{{ formatQuantity(taskInfo.planQuantity) }}</span>
          </div>
          <div class="info-item">
            <label>工时单价：</label>
            <span class="info-value number">{{ formatPrice(taskInfo.unitPrice) }}</span>
          </div>
          <div class="info-item">
            <label>标准工时：</label>
            <span class="info-value time">{{ taskStandardTimeDisplay }}</span>
            <el-tooltip v-if="showTimeDetails" effect="dark" placement="top">
              <div slot="content">
                人工时间：{{ taskStandardTimeDetails.manualTime }}<br/>
                机器时间：{{ taskStandardTimeDetails.machineTime }}<br/>
                计算公式：{{ taskStandardTimeDetails.calculationFormula }}
              </div>
              <i class="el-icon-info info-icon"></i>
            </el-tooltip>
          </div>
        </div>
        
        <!-- 可选的扩展信息 -->
        <div v-if="showExtendedInfo" class="info-row extended">
          <div class="info-item full-width">
            <label>任务描述：</label>
            <span class="info-value description">{{ taskInfo.remark || '无' }}</span>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 快捷操作按钮 (可选) -->
    <div v-if="showActions" class="task-actions">
      <el-button-group size="mini">
        <el-button 
          icon="el-icon-view" 
          @click="handleViewTask"
          :disabled="!taskInfo.taskId"
        >
          查看详情
        </el-button>
        <el-button 
          icon="el-icon-refresh" 
          @click="handleRefreshTask"
          :loading="refreshing"
        >
          刷新数据
        </el-button>
      </el-button-group>
    </div>
  </div>
</template>

<script>
/**
 * 任务信息头部组件
 * 从WorkHourDispatchDialog.vue优化拆分而来，专门负责任务信息展示
 * @author Claude Code Assistant
 * @date 2025-09-01
 */

export default {
  name: 'TaskInfoHeader',
  
  props: {
    // 任务信息对象
    taskInfo: {
      type: Object,
      default: () => ({}),
      required: true
    },
    
    // 标准工时显示文本 (从父组件的taskStandardTimeInfo.totalTimeDisplay传入)
    taskStandardTimeDisplay: {
      type: String,
      default: '00:00:00'
    },
    
    // 标准工时详细信息 (可选)
    taskStandardTimeDetails: {
      type: Object,
      default: () => ({
        manualTime: '00:00:00',
        machineTime: '00:00:00',
        calculationFormula: '00:00:00 + 00:00:00 = 00:00:00'
      })
    },
    
    // 是否显示时间详情提示
    showTimeDetails: {
      type: Boolean,
      default: true
    },
    
    // 是否显示扩展信息
    showExtendedInfo: {
      type: Boolean,
      default: false
    },
    
    // 是否显示快捷操作按钮
    showActions: {
      type: Boolean,
      default: false
    },
    
    // 刷新状态
    refreshing: {
      type: Boolean,
      default: false
    }
  },
  
  data() {
    return {
      // 组件内部状态
    }
  },
  
  computed: {
    // 任务状态映射
    taskStatusMap() {
      return {
        '0': { text: '待开始', type: 'info' },
        '1': { text: '进行中', type: 'primary' },
        '2': { text: '已完成', type: 'success' },
        '3': { text: '已暂停', type: 'warning' },
        '4': { text: '已取消', type: 'danger' }
      }
    }
  },
  
  methods: {
    /**
     * 格式化数量显示
     * @param {number} quantity 数量
     * @returns {string} 格式化后的数量
     */
    formatQuantity(quantity) {
      if (!quantity && quantity !== 0) return '0'
      return Number(quantity).toLocaleString()
    },
    
    /**
     * 格式化价格显示
     * @param {number} price 价格
     * @returns {string} 格式化后的价格
     */
    formatPrice(price) {
      if (!price && price !== 0) return '0.00'
      return Number(price).toFixed(2)
    },
    
    /**
     * 获取任务状态类型
     * @param {string} status 状态值
     * @returns {string} Element UI tag类型
     */
    getTaskStatusType(status) {
      const statusInfo = this.taskStatusMap[status]
      return statusInfo ? statusInfo.type : 'info'
    },
    
    /**
     * 获取任务状态文本
     * @param {string} status 状态值
     * @returns {string} 状态文本
     */
    getTaskStatusText(status) {
      const statusInfo = this.taskStatusMap[status]
      return statusInfo ? statusInfo.text : '未知状态'
    },
    
    /**
     * 查看任务详情
     */
    handleViewTask() {
      if (!this.taskInfo.taskId) {
        this.$message.warning('任务信息不完整，无法查看详情')
        return
      }
      
      // 发出事件，由父组件处理具体逻辑
      this.$emit('view-task', this.taskInfo)
    },
    
    /**
     * 刷新任务数据
     */
    handleRefreshTask() {
      // 发出事件，由父组件处理具体逻辑
      this.$emit('refresh-task', this.taskInfo)
    },
    
    /**
     * 验证任务信息完整性
     * @returns {boolean} 是否完整
     */
    validateTaskInfo() {
      if (!this.taskInfo) return false
      return !!(this.taskInfo.taskId && this.taskInfo.taskCode)
    }
  },
  
  mounted() {
    // 组件加载完成后验证数据
    if (!this.validateTaskInfo()) {
      console.warn('[TaskInfoHeader] 任务信息不完整:', this.taskInfo)
    }
  }
}
</script>

<style scoped>
.task-info-header {
  margin-bottom: 16px;
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.task-info-card {
  flex: 1;
  background: #f8f9fa;
  border: 1px solid #e9ecef;
  border-radius: 6px;
  padding: 16px;
}

.info-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid #e9ecef;
}

.task-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: #2c3e50;
  display: flex;
  align-items: center;
  gap: 6px;
}

.task-title i {
  color: #409eff;
}

.task-status {
  flex-shrink: 0;
}

.info-content {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.info-row {
  display: flex;
  gap: 24px;
  flex-wrap: wrap;
}

.info-row.extended {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid #e9ecef;
}

.info-item {
  display: flex;
  align-items: center;
  min-width: 0;
  flex: 1;
  min-width: 200px;
}

.info-item.full-width {
  flex: 1 1 100%;
  min-width: 100%;
}

.info-item label {
  font-size: 12px;
  color: #606266;
  margin-right: 8px;
  white-space: nowrap;
  font-weight: 500;
}

.info-value {
  font-size: 13px;
  color: #303133;
  word-break: break-all;
  flex: 1;
}

.info-value.number {
  font-weight: 600;
  color: #409eff;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
}

.info-value.time {
  font-weight: 600;
  color: #67c23a;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  display: flex;
  align-items: center;
  gap: 4px;
}

.info-value.description {
  color: #909399;
  font-style: italic;
}

.info-icon {
  color: #909399;
  font-size: 12px;
  cursor: help;
}

.info-icon:hover {
  color: #409eff;
}

.task-actions {
  flex-shrink: 0;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .task-info-header {
    flex-direction: column;
  }
  
  .info-row {
    flex-direction: column;
    gap: 8px;
  }
  
  .info-item {
    min-width: 100%;
  }
  
  .info-item label {
    min-width: 80px;
  }
}

/* 紧凑模式 */
.task-info-header.compact .task-info-card {
  padding: 12px;
}

.task-info-header.compact .info-row {
  gap: 16px;
}

.task-info-header.compact .info-item {
  min-width: 160px;
}
</style>