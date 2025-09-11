<template>
  <el-dialog
    title="工票详情"
    :visible.sync="dialogVisible"
    width="1000px"
    :close-on-click-modal="false"
    @close="handleClose"
    append-to-body
  >
    <div class="ticket-detail-content">
      <!-- 基本信息 -->
      <el-card class="basic-info-card" shadow="never">
        <div slot="header">
          <span>基本信息</span>
          <div class="header-actions">
            <el-tag :type="getStatusType(ticketInfo.ticketStatus)" size="small">
              {{ getStatusText(ticketInfo.ticketStatus) }}
            </el-tag>
          </div>
        </div>
        
        <el-descriptions :column="3" border size="small">
          <el-descriptions-item label="工票编码">
            {{ ticketInfo.ticketCode }}
          </el-descriptions-item>
          <el-descriptions-item label="任务编码">
            {{ ticketInfo.taskCode }}
          </el-descriptions-item>
          <el-descriptions-item label="任务名称">
            {{ ticketInfo.taskName }}
          </el-descriptions-item>
          <el-descriptions-item label="工单编码">
            {{ ticketInfo.workorderCode }}
          </el-descriptions-item>
          <el-descriptions-item label="工单名称">
            {{ ticketInfo.workorderName }}
          </el-descriptions-item>
          <el-descriptions-item label="优先级">
            <el-tag :type="getPriorityType(ticketInfo.priorityLevel)" size="mini">
              {{ getPriorityText(ticketInfo.priorityLevel) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="产品编码">
            {{ ticketInfo.productCode }}
          </el-descriptions-item>
          <el-descriptions-item label="产品名称">
            {{ ticketInfo.productName }}
          </el-descriptions-item>
          <el-descriptions-item label="工序名称">
            {{ ticketInfo.processName }}
          </el-descriptions-item>
          <el-descriptions-item label="计划数量">
            {{ ticketInfo.planQuantity }} {{ ticketInfo.unitOfMeasure }}
          </el-descriptions-item>
          <el-descriptions-item label="工位">
            {{ ticketInfo.workstationName }}
          </el-descriptions-item>
          <el-descriptions-item label="执行人员">
            <el-tag v-if="ticketInfo.personnelName" type="success" size="mini">
              {{ ticketInfo.personnelName }}
            </el-tag>
            <span v-else>-</span>
          </el-descriptions-item>
        </el-descriptions>
      </el-card>

      <!-- 时间信息 -->
      <el-card class="time-info-card" shadow="never" style="margin-top: 20px;">
        <div slot="header">
          <span>时间信息</span>
        </div>
        
        <el-timeline>
          <el-timeline-item
            timestamp="创建时间"
            placement="top"
            type="primary"
            size="large"
          >
            <div class="time-item">
              <span class="time-value">{{ formatDateTime(ticketInfo.createTime) }}</span>
              <span class="time-desc">工票创建</span>
            </div>
          </el-timeline-item>
          
          <el-timeline-item
            timestamp="计划开始"
            placement="top"
            :type="getTimelineType('expectStart')"
            :size="isCurrentStage('expectStart') ? 'large' : 'normal'"
          >
            <div class="time-item">
              <span class="time-value">{{ formatTimeOnly(ticketInfo.expectStartTime) }}</span>
              <span class="time-desc">计划开始时间</span>
            </div>
          </el-timeline-item>
          
          <el-timeline-item
            v-if="ticketInfo.actualStartTime"
            timestamp="实际开始"
            placement="top"
            type="success"
            :size="isCurrentStage('actualStart') ? 'large' : 'normal'"
          >
            <div class="time-item">
              <span class="time-value">{{ formatDateTime(ticketInfo.actualStartTime) }}</span>
              <span class="time-desc">实际开始时间</span>
            </div>
          </el-timeline-item>
          
          <el-timeline-item
            timestamp="计划结束"
            placement="top"
            :type="getTimelineType('expectEnd')"
            :size="isCurrentStage('expectEnd') ? 'large' : 'normal'"
          >
            <div class="time-item">
              <span class="time-value">{{ formatTimeOnly(ticketInfo.expectEndTime) }}</span>
              <span class="time-desc">计划结束时间</span>
            </div>
          </el-timeline-item>
          
          <el-timeline-item
            v-if="ticketInfo.actualEndTime"
            timestamp="实际结束"
            placement="top"
            type="success"
            size="large"
          >
            <div class="time-item">
              <span class="time-value">{{ formatDateTime(ticketInfo.actualEndTime) }}</span>
              <span class="time-desc">实际结束时间</span>
            </div>
          </el-timeline-item>
          
          <el-timeline-item
            timestamp="派工工时"
            placement="top"
            type="info"
            size="normal"
          >
            <div class="time-item">
              <span class="time-value">{{ calculateDispatchWorkHours() }}</span>
              <span class="time-desc">计划派工工时（开始-结束时间差）</span>
            </div>
          </el-timeline-item>
        </el-timeline>
      </el-card>

      <!-- 执行进度 -->
      <el-card class="progress-info-card" shadow="never" style="margin-top: 20px;">
        <div slot="header">
          <span>执行进度</span>
        </div>
        
        <div class="progress-content">
          <div class="progress-overview">
            <div class="progress-circle">
              <el-progress 
                type="circle" 
                :percentage="getProgressPercentage()" 
                :status="getProgressStatus()"
                :width="120"
              >
                <span class="progress-text">
                  {{ getProgressPercentage() }}%
                  <br>
                  <small>{{ getProgressStatusText() }}</small>
                </span>
              </el-progress>
            </div>
            <div class="progress-details">
              <div class="detail-item">
                <span class="detail-label">计划工时:</span>
                <span class="detail-value">{{ ticketInfo.planWorkHours || 0 }}小时</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">实际工时:</span>
                <span class="detail-value">{{ ticketInfo.actualWorkHours || 0 }}小时</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">完成数量:</span>
                <span class="detail-value">{{ ticketInfo.completedQuantity || 0 }} {{ ticketInfo.unitOfMeasure }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">合格数量:</span>
                <span class="detail-value">{{ ticketInfo.qualifiedQuantity || 0 }} {{ ticketInfo.unitOfMeasure }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">次品数量:</span>
                <span class="detail-value">{{ ticketInfo.defectQuantity || 0 }} {{ ticketInfo.unitOfMeasure }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">报废数量:</span>
                <span class="detail-value">{{ ticketInfo.scrapQuantity || 0 }} {{ ticketInfo.unitOfMeasure }}</span>
              </div>
            </div>
          </div>
        </div>
      </el-card>

      <!-- 操作记录 -->
      <el-card class="operation-log-card" shadow="never" style="margin-top: 20px;">
        <div slot="header">
          <span>操作记录</span>
          <div class="header-actions">
            <el-button size="mini" @click="refreshOperationLog" :loading="logLoading">
              <i class="el-icon-refresh"></i> 刷新
            </el-button>
          </div>
        </div>
        
        <div v-if="operationLogs.length === 0" class="empty-log">
          <el-empty description="暂无操作记录" :image-size="60" />
        </div>
        
        <div v-else class="log-list">
          <el-timeline>
            <el-timeline-item
              v-for="log in operationLogs"
              :key="log.logId"
              :timestamp="formatDateTime(log.operationTime)"
              :type="getLogType(log.operationType)"
            >
              <div class="log-item">
                <div class="log-header">
                  <span class="log-operation">{{ log.operationDesc }}</span>
                  <span class="log-operator">{{ log.operatorName }}</span>
                </div>
                <div class="log-content" v-if="log.operationContent">
                  {{ log.operationContent }}
                </div>
              </div>
            </el-timeline-item>
          </el-timeline>
        </div>
      </el-card>

      <!-- 备注信息 -->
      <el-card class="remark-card" shadow="never" style="margin-top: 20px;" v-if="ticketInfo.remark">
        <div slot="header">
          <span>备注信息</span>
        </div>
        <div class="remark-content">
          {{ ticketInfo.remark }}
        </div>
      </el-card>
    </div>
    
    <div slot="footer" class="dialog-footer">
      <el-button @click="handleClose">关闭</el-button>
      <el-button 
        type="primary" 
        @click="handlePrint"
        icon="el-icon-printer"
      >
        打印工票
      </el-button>
    </div>
  </el-dialog>
</template>

<script>
import { parseTime } from '@/utils'
import { getWorkTicketOperationLog } from '@/api/mes/personnelDispatch'
import { calculateWorkHours } from './WorkHourDispatchDialog/utils/timeUtils'

export default {
  name: 'WorkTicketDetailDialog',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    ticketInfo: {
      type: Object,
      default: () => ({})
    }
  },
  
  data() {
    return {
      dialogVisible: false,
      operationLogs: [],
      logLoading: false
    }
  },
  
  watch: {
    visible: {
      handler(val) {
        this.dialogVisible = val
        if (val && this.ticketInfo.ticketId) {
          this.loadOperationLog()
        }
      },
      immediate: true
    },
    
    dialogVisible(val) {
      this.$emit('update:visible', val)
    }
  },
  
  methods: {
    /**
     * 加载操作记录
     */
    async loadOperationLog() {
      if (!this.ticketInfo.ticketId) return
      
      this.logLoading = true
      try {
        const response = await getWorkTicketOperationLog(this.ticketInfo.ticketId)
        this.operationLogs = response.data || []
      } catch (error) {
        console.error('加载操作记录失败:', error)
      } finally {
        this.logLoading = false
      }
    },
    
    /**
     * 格式化日期时间
     */
    formatDateTime(dateTime) {
      return dateTime ? parseTime(dateTime, '{y}-{m}-{d} {h}:{i}:{s}') : '-'
    },
    
    /**
     * 格式化时分秒（只显示时间部分）
     */
    formatTimeOnly(dateTime) {
      return dateTime ? parseTime(dateTime, '{h}:{i}:{s}') : '-'
    },
    
    /**
     * 计算派工工时（开始-结束时间差）
     */
    calculateDispatchWorkHours() {
      // 使用统一的时间工具函数计算工时
      return calculateWorkHours(this.ticketInfo.expectStartTime, this.ticketInfo.expectEndTime)
    },
    
    /**
     * 获取工票状态类型
     */
    getStatusType(status) {
      const statusMap = {
        'CREATED': 'info',
        'ISSUED': 'primary',
        'RECALLED': 'warning',
        'COMPLETED': 'success'
      }
      return statusMap[status] || 'info'
    },
    
    /**
     * 获取工票状态文本
     */
    getStatusText(status) {
      const statusMap = {
        'CREATED': '已创建',
        'ISSUED': '已发放',
        'RECALLED': '已回收',
        'COMPLETED': '已完成'
      }
      return statusMap[status] || status
    },
    
    /**
     * 获取优先级类型
     */
    getPriorityType(priority) {
      const typeMap = {
        1: 'danger',   // 紧急
        2: 'warning',  // 高
        3: 'primary',  // 中
        4: 'info',     // 低
        5: 'success'   // 最低
      }
      return typeMap[priority] || 'info'
    },
    
    /**
     * 获取优先级文本
     */
    getPriorityText(priority) {
      const textMap = {
        1: '紧急',
        2: '高',
        3: '中',
        4: '低',
        5: '最低'
      }
      return textMap[priority] || priority
    },
    
    /**
     * 获取时间轴类型
     */
    getTimelineType(stage) {
      const now = new Date()
      
      switch (stage) {
        case 'expectStart':
          if (this.ticketInfo.actualStartTime) return 'success'
          if (new Date(this.ticketInfo.expectStartTime) <= now) return 'warning'
          return 'primary'
          
        case 'expectEnd':
          if (this.ticketInfo.actualEndTime) return 'success'
          if (new Date(this.ticketInfo.expectEndTime) <= now) return 'danger'
          return 'primary'
          
        default:
          return 'primary'
      }
    },
    
    /**
     * 判断是否是当前阶段
     */
    isCurrentStage(stage) {
      const status = this.ticketInfo.ticketStatus
      const now = new Date()
      
      switch (stage) {
        case 'expectStart':
          return status === 'ISSUED' && !this.ticketInfo.actualStartTime
          
        case 'actualStart':
          return status === 'ISSUED' && this.ticketInfo.actualStartTime && !this.ticketInfo.actualEndTime
          
        case 'expectEnd':
          return status === 'ISSUED' && this.ticketInfo.actualStartTime && !this.ticketInfo.actualEndTime
          
        default:
          return false
      }
    },
    
    /**
     * 获取进度百分比
     */
    getProgressPercentage() {
      if (this.ticketInfo.ticketStatus === 'COMPLETED') return 100
      if (!this.ticketInfo.planQuantity || this.ticketInfo.planQuantity === 0) return 0
      
      const completed = this.ticketInfo.completedQuantity || 0
      return Math.round((completed / this.ticketInfo.planQuantity) * 100)
    },
    
    /**
     * 获取进度状态
     */
    getProgressStatus() {
      const percentage = this.getProgressPercentage()
      if (percentage >= 100) return 'success'
      if (percentage >= 50) return null
      return 'exception'
    },
    
    /**
     * 获取进度状态文本
     */
    getProgressStatusText() {
      const status = this.ticketInfo.ticketStatus
      const statusMap = {
        'CREATED': '待发放',
        'ISSUED': '执行中',
        'RECALLED': '已回收',
        'COMPLETED': '已完成'
      }
      return statusMap[status] || status
    },
    
    /**
     * 获取操作记录类型
     */
    getLogType(operationType) {
      const typeMap = {
        'CREATE': 'primary',
        'ISSUE': 'success',
        'START': 'primary',
        'PAUSE': 'warning',
        'RESUME': 'primary',
        'COMPLETE': 'success',
        'RECALL': 'danger'
      }
      return typeMap[operationType] || 'primary'
    },
    
    /**
     * 刷新操作记录
     */
    async refreshOperationLog() {
      await this.loadOperationLog()
    },
    
    /**
     * 处理打印工票
     */
    handlePrint() {
      this.$modal.msgInfo('打印功能开发中...')
      // TODO: 实现工票打印逻辑
    },
    
    /**
     * 处理关闭
     */
    handleClose() {
      this.dialogVisible = false
      this.$emit('close')
    }
  }
}
</script>

<style lang="scss" scoped>
.ticket-detail-content {
  .basic-info-card {
    :deep(.el-card__header) {
      display: flex;
      justify-content: space-between;
      align-items: center;
      
      .header-actions {
        margin-left: 10px;
      }
    }
  }
  
  .time-info-card {
    .time-item {
      .time-value {
        font-weight: 600;
        color: #303133;
        display: block;
        margin-bottom: 4px;
      }
      
      .time-desc {
        color: #909399;
        font-size: 12px;
      }
    }
  }
  
  .progress-info-card {
    .progress-content {
      .progress-overview {
        display: flex;
        align-items: center;
        
        .progress-circle {
          margin-right: 40px;
          
          .progress-text {
            line-height: 1.2;
            
            small {
              font-size: 10px;
              color: #909399;
            }
          }
        }
        
        .progress-details {
          flex: 1;
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 15px;
          
          .detail-item {
            display: flex;
            align-items: center;
            
            .detail-label {
              color: #909399;
              margin-right: 10px;
              min-width: 80px;
            }
            
            .detail-value {
              color: #303133;
              font-weight: 600;
            }
          }
        }
      }
    }
  }
  
  .operation-log-card {
    :deep(.el-card__header) {
      display: flex;
      justify-content: space-between;
      align-items: center;
      
      .header-actions {
        margin-left: 10px;
      }
    }
    
    .empty-log {
      text-align: center;
      padding: 40px 0;
    }
    
    .log-list {
      .log-item {
        .log-header {
          display: flex;
          align-items: center;
          margin-bottom: 4px;
          
          .log-operation {
            font-weight: 600;
            color: #303133;
            margin-right: 10px;
          }
          
          .log-operator {
            color: #909399;
            font-size: 12px;
          }
        }
        
        .log-content {
          color: #606266;
          font-size: 13px;
          line-height: 1.5;
          padding: 8px;
          background-color: #f5f7fa;
          border-radius: 4px;
          margin-top: 8px;
        }
      }
    }
  }
  
  .remark-card {
    .remark-content {
      color: #606266;
      line-height: 1.6;
      padding: 10px;
      background-color: #f8f9fa;
      border-left: 4px solid #409eff;
      border-radius: 4px;
    }
  }
}

.dialog-footer {
  text-align: right;
  
  .el-button {
    margin-left: 10px;
  }
}
</style>