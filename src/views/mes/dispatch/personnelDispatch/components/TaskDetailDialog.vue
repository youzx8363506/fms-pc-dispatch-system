<template>
  <el-dialog 
    title="任务详情" 
    :visible.sync="visible" 
    width="1000px" 
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <div v-loading="loading" class="task-detail-dialog">
      <!-- 任务基本信息 -->
      <el-card class="basic-info-card" shadow="never">
        <div slot="header">
          <span class="card-title">任务基本信息</span>
          <div class="header-actions">
            <el-tag 
              :type="getTaskStatusTagType(taskInfo.taskStatus)"
              size="medium"
            >
              {{ getTaskStatusText(taskInfo.taskStatus) }}
            </el-tag>
            <el-tag 
              v-if="taskInfo.urgentFlag === 'Y'" 
              type="danger" 
              size="medium"
              style="margin-left: 8px"
            >
              紧急
            </el-tag>
          </div>
        </div>
        <el-row :gutter="20">
          <el-col :span="8">
            <div class="info-item">
              <label>任务ID：</label>
              <span>{{ taskInfo.taskId }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>工单编码：</label>
              <span>{{ taskInfo.workorderCode }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>工单名称：</label>
              <span>{{ taskInfo.workorderName }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>物料编码：</label>
              <span>{{ taskInfo.itemCode }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>物料名称：</label>
              <span>{{ taskInfo.itemName }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>计划数量：</label>
              <span>{{ taskInfo.planQuantity }} {{ taskInfo.unitOfMeasure }}</span>
            </div>
          </el-col>
        </el-row>
      </el-card>

      <!-- 工艺信息 -->
      <el-card class="process-info-card" shadow="never">
        <div slot="header">
          <span class="card-title">工艺信息</span>
        </div>
        <el-row :gutter="20">
          <el-col :span="8">
            <div class="info-item">
              <label>工艺路线ID：</label>
              <span>{{ taskInfo.routeId }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>工序编码：</label>
              <span>{{ taskInfo.processCode }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>工序名称：</label>
              <span>{{ taskInfo.processName }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>工作站编码：</label>
              <span>{{ taskInfo.workstationCode }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>工作站名称：</label>
              <span>{{ taskInfo.workstationName }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>车间：</label>
              <span>{{ taskInfo.workshopName }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>工作中心：</label>
              <span>{{ taskInfo.workcenterName }}</span>
            </div>
          </el-col>
        </el-row>
      </el-card>

      <!-- 时间计划 -->
      <el-card class="time-plan-card" shadow="never">
        <div slot="header">
          <span class="card-title">时间计划</span>
        </div>
        <el-row :gutter="20">
          <el-col :span="12">
            <div class="info-item">
              <label>计划开始时间：</label>
              <span>{{ parseTime(taskInfo.planStartTime, '{y}-{m}-{d} {h}:{i}:{s}') }}</span>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="info-item">
              <label>计划结束时间：</label>
              <span>{{ parseTime(taskInfo.planEndTime, '{y}-{m}-{d} {h}:{i}:{s}') }}</span>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="info-item">
              <label>计划工期：</label>
              <span>{{ calculateDuration(taskInfo.planStartTime, taskInfo.planEndTime) }}</span>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="info-item">
              <label>剩余时间：</label>
              <span :class="getRemainingTimeClass(taskInfo.planEndTime)">
                {{ calculateRemainingTime(taskInfo.planEndTime) }}
              </span>
            </div>
          </el-col>
        </el-row>
      </el-card>

      <!-- 派工信息 -->
      <el-card v-if="taskInfo.dispatchStatus && taskInfo.dispatchStatus !== 'PENDING'" class="dispatch-info-card" shadow="never">
        <div slot="header">
          <span class="card-title">派工信息</span>
          <el-tag 
            :type="getDispatchStatusTagType(taskInfo.dispatchStatus)"
            size="small"
          >
            {{ getDispatchStatusText(taskInfo.dispatchStatus) }}
          </el-tag>
        </div>
        <el-row :gutter="20">
          <el-col :span="8">
            <div class="info-item">
              <label>派工单ID：</label>
              <span>{{ taskInfo.dispatchId }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>指派人员：</label>
              <span>{{ taskInfo.assignedPersonnelName }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>人员编码：</label>
              <span>{{ taskInfo.assignedPersonnelCode }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>优先级：</label>
              <el-tag 
                :type="getPriorityTagType(taskInfo.priorityLevel)"
                size="mini"
              >
                {{ getPriorityText(taskInfo.priorityLevel) }}
              </el-tag>
            </div>
          </el-col>
          <el-col :span="16">
            <div class="info-item">
              <label>特殊要求：</label>
              <span>{{ taskInfo.specialRequirements || '-' }}</span>
            </div>
          </el-col>
        </el-row>
      </el-card>

      <!-- 工票信息 -->
      <el-card v-if="taskInfo.ticketCode" class="ticket-info-card" shadow="never">
        <div slot="header">
          <span class="card-title">工票信息</span>
          <el-tag 
            :type="getTicketStatusTagType(taskInfo.ticketStatus)"
            size="small"
          >
            {{ getTicketStatusText(taskInfo.ticketStatus) }}
          </el-tag>
        </div>
        <el-row :gutter="20">
          <el-col :span="8">
            <div class="info-item">
              <label>工票编码：</label>
              <span>{{ taskInfo.ticketCode }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>工票状态：</label>
              <el-tag 
                :type="getTicketStatusTagType(taskInfo.ticketStatus)"
                size="mini"
              >
                {{ getTicketStatusText(taskInfo.ticketStatus) }}
              </el-tag>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>生成时间：</label>
              <span>{{ parseTime(taskInfo.createTime, '{y}-{m}-{d} {h}:{i}') }}</span>
            </div>
          </el-col>
        </el-row>
      </el-card>

      <!-- 可派工性检查 -->
      <el-card class="dispatchable-check-card" shadow="never">
        <div slot="header">
          <span class="card-title">可派工性检查</span>
          <el-button 
            type="text" 
            size="small" 
            @click="checkDispatchable" 
            :loading="checkLoading"
          >
            重新检查
          </el-button>
        </div>
        <div class="dispatchable-result">
          <div class="result-item">
            <i :class="taskInfo.canDispatch ? 'el-icon-success' : 'el-icon-error'" 
               :style="{ color: taskInfo.canDispatch ? '#67c23a' : '#f56c6c' }">
            </i>
            <span :style="{ color: taskInfo.canDispatch ? '#67c23a' : '#f56c6c' }">
              {{ taskInfo.canDispatch ? '可以派工' : '不可派工' }}
            </span>
          </div>
          <div v-if="!taskInfo.canDispatch" class="not-dispatchable-reasons">
            <div class="reason-title">不可派工原因：</div>
            <ul class="reason-list">
              <li v-if="taskInfo.taskStatus !== 'PENDING' && taskInfo.taskStatus !== 'READY'">
                任务状态不允许派工（当前状态：{{ getTaskStatusText(taskInfo.taskStatus) }}）
              </li>
              <li v-if="taskInfo.dispatchStatus === 'DISPATCHED'">
                任务已经派工
              </li>
              <li v-if="taskInfo.dispatchStatus === 'COMPLETED'">
                任务已经完成
              </li>
            </ul>
          </div>
        </div>
      </el-card>
    </div>

    <div slot="footer" class="dialog-footer">
      <el-button @click="handleClose">关 闭</el-button>
      <el-button 
        type="primary" 
        @click="handleDispatch" 
        v-if="taskInfo.canDispatch"
      >
        立即派工
      </el-button>
      <el-button 
        type="success" 
        @click="handleViewTicket" 
        v-if="taskInfo.ticketCode"
      >
        查看工票
      </el-button>
    </div>
  </el-dialog>
</template>

<script>
import { getTaskDetail, checkTaskDispatchable } from "@/api/mes/dispatch/personnelDispatch";
import { fullApiMixin } from '@/mixins/api'

export default {
  name: "TaskDetailDialog",
  mixins: [fullApiMixin],
  data() {
    return {
      visible: false,
      loading: false,
      checkLoading: false,
      taskId: null,
      taskInfo: {}
    };
  },
  methods: {
    // 打开弹窗
    open(taskId) {
      this.visible = true;
      this.taskId = taskId;
      this.loadTaskDetail();
    },

    // 关闭弹窗
    handleClose() {
      this.visible = false;
      this.taskInfo = {};
      this.taskId = null;
    },

    // 加载任务详情
    loadTaskDetail() {
      this.loading = true;
      getTaskDetail(this.taskId).then(response => {
        this.taskInfo = response.data || {};
        this.checkDispatchable();
      }).catch(() => {
        this.taskInfo = {};
      }).finally(() => {
        this.loading = false;
      });
    },

    // 检查可派工性
    checkDispatchable() {
      if (!this.taskId) return;
      
      this.checkLoading = true;
      checkTaskDispatchable(this.taskId).then(response => {
        this.taskInfo.canDispatch = (response.data && response.data.canDispatch) === 'Y';
      }).finally(() => {
        this.checkLoading = false;
      });
    },

    // 立即派工
    handleDispatch() {
      this.$emit('dispatch', this.taskInfo);
      this.handleClose();
    },

    // 查看工票
    handleViewTicket() {
      this.$emit('viewTicket', this.taskInfo.dispatchId);
      this.handleClose();
    },

    // 计算工期
    calculateDuration(startTime, endTime) {
      if (!startTime || !endTime) return '-';
      
      const start = new Date(startTime);
      const end = new Date(endTime);
      const diffMs = end - start;
      const diffHours = Math.round(diffMs / (1000 * 60 * 60));
      
      if (diffHours < 24) {
        return `${diffHours}小时`;
      } else {
        const days = Math.floor(diffHours / 24);
        const hours = diffHours % 24;
        return `${days}天${hours}小时`;
      }
    },

    // 计算剩余时间
    calculateRemainingTime(endTime) {
      if (!endTime) return '-';
      
      const now = new Date();
      const end = new Date(endTime);
      const diffMs = end - now;
      
      if (diffMs <= 0) {
        return '已超时';
      }
      
      const diffHours = Math.round(diffMs / (1000 * 60 * 60));
      
      if (diffHours < 24) {
        return `${diffHours}小时`;
      } else {
        const days = Math.floor(diffHours / 24);
        const hours = diffHours % 24;
        return `${days}天${hours}小时`;
      }
    },

    // 获取剩余时间样式类
    getRemainingTimeClass(endTime) {
      if (!endTime) return '';
      
      const now = new Date();
      const end = new Date(endTime);
      const diffMs = end - now;
      
      if (diffMs <= 0) {
        return 'overdue';
      } else if (diffMs < 24 * 60 * 60 * 1000) { // 24小时内
        return 'urgent';
      }
      return 'normal';
    },

    // 获取任务状态标签类型
    getTaskStatusTagType(status) {
      const typeMap = {
        'PENDING': 'warning',
        'READY': 'primary',
        'DISPATCHED': 'info',
        'STARTED': 'primary',
        'PAUSED': 'warning',
        'COMPLETE': 'success',
        'CANCELED': 'danger'
      };
      return typeMap[status] || 'info';
    },

    // 获取任务状态文本
    getTaskStatusText(status) {
      const textMap = {
        'PENDING': '待开始',
        'READY': '就绪',
        'DISPATCHED': '已派工',
        'STARTED': '进行中',
        'PAUSED': '暂停',
        'COMPLETE': '已完成',
        'CANCELED': '已取消'
      };
      return textMap[status] || status;
    },

    // 获取派工状态标签类型
    getDispatchStatusTagType(status) {
      const typeMap = {
        'PENDING': 'warning',
        'DISPATCHED': 'primary',
        'TICKET_GENERATED': 'success',
        'COMPLETED': 'success',
        'CANCELED': 'danger'
      };
      return typeMap[status] || 'info';
    },

    // 获取派工状态文本
    getDispatchStatusText(status) {
      const textMap = {
        'PENDING': '待派工',
        'DISPATCHED': '已派工',
        'TICKET_GENERATED': '已生成工票',
        'COMPLETED': '已完成',
        'CANCELED': '已取消'
      };
      return textMap[status] || status;
    },

    // 获取工票状态标签类型
    getTicketStatusTagType(status) {
      const typeMap = {
        'PENDING': 'warning',
        'STARTED': 'primary',
        'PAUSED': 'info',
        'COMPLETED': 'success',
        'RECALLED': 'danger'
      };
      return typeMap[status] || 'info';
    },

    // 获取工票状态文本
    getTicketStatusText(status) {
      const textMap = {
        'PENDING': '待开始',
        'STARTED': '进行中',
        'PAUSED': '暂停',
        'COMPLETED': '已完成',
        'RECALLED': '已回收'
      };
      return textMap[status] || status;
    },

    // 获取优先级标签类型
    getPriorityTagType(priority) {
      const typeMap = {
        'LOW': 'info',
        'NORMAL': 'primary',
        'HIGH': 'warning',
        'URGENT': 'danger'
      };
      return typeMap[priority] || 'primary';
    },

    // 获取优先级文本
    getPriorityText(priority) {
      const textMap = {
        'LOW': '低',
        'NORMAL': '普通',
        'HIGH': '高',
        'URGENT': '紧急'
      };
      return textMap[priority] || priority;
    }
  }
};
</script>

<style lang="scss" scoped>
.task-detail-dialog {
  .basic-info-card,
  .process-info-card,
  .time-plan-card,
  .dispatch-info-card,
  .ticket-info-card,
  .dispatchable-check-card {
    margin-bottom: 20px;

    .card-title {
      font-weight: bold;
      color: #303133;
    }

    .header-actions {
      float: right;
    }
  }

  .info-item {
    margin-bottom: 12px;
    
    label {
      font-weight: 500;
      color: #606266;
      margin-right: 8px;
      display: inline-block;
      min-width: 120px;
    }
    
    span {
      color: #303133;

      &.overdue {
        color: #f56c6c;
        font-weight: bold;
      }

      &.urgent {
        color: #e6a23c;
        font-weight: 500;
      }

      &.normal {
        color: #67c23a;
      }
    }
  }

  .dispatchable-result {
    .result-item {
      display: flex;
      align-items: center;
      margin-bottom: 16px;

      i {
        font-size: 20px;
        margin-right: 8px;
      }

      span {
        font-size: 16px;
        font-weight: 500;
      }
    }

    .not-dispatchable-reasons {
      .reason-title {
        font-weight: 500;
        color: #606266;
        margin-bottom: 8px;
      }

      .reason-list {
        margin: 0;
        padding-left: 20px;
        
        li {
          color: #f56c6c;
          margin-bottom: 4px;
        }
      }
    }
  }
}

.dialog-footer {
  text-align: right;
}
</style>