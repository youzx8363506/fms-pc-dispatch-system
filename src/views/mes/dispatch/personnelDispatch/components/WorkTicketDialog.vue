<template>
  <el-dialog 
    title="工票预览" 
    :visible.sync="visible" 
    width="900px" 
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <div v-loading="loading" class="work-ticket-dialog">
      <!-- 工票头部信息 -->
      <div class="ticket-header">
        <div class="ticket-title">
          <h2>{{ ticketInfo.workorderName }} - 工票</h2>
          <div class="ticket-code">工票编码: {{ ticketInfo.ticketCode }}</div>
        </div>
        <div class="ticket-status">
          <el-tag 
            :type="getStatusTagType(ticketInfo.ticketStatus)" 
            size="large"
          >
            {{ getStatusText(ticketInfo.ticketStatus) }}
          </el-tag>
          <div v-if="ticketInfo.urgentFlag === 'Y'" class="urgent-flag">
            <el-tag type="danger" size="small">紧急</el-tag>
          </div>
        </div>
      </div>

      <!-- 基本信息 -->
      <el-card class="basic-info-card" shadow="never">
        <div slot="header">
          <span class="card-title">基本信息</span>
        </div>
        <el-row :gutter="20">
          <el-col :span="8">
            <div class="info-item">
              <label>工单编码：</label>
              <span>{{ ticketInfo.workorderCode }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>物料编码：</label>
              <span>{{ ticketInfo.itemCode }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>物料名称：</label>
              <span>{{ ticketInfo.itemName }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>工序编码：</label>
              <span>{{ ticketInfo.processCode }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>工序名称：</label>
              <span>{{ ticketInfo.processName }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>工作站：</label>
              <span>{{ ticketInfo.workstationName }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>执行人员：</label>
              <span>{{ ticketInfo.assignedPersonnelName }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>督导员：</label>
              <span>{{ ticketInfo.supervisorName || '-' }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>优先级：</label>
              <el-tag 
                :type="getPriorityTagType(ticketInfo.priorityLevel)"
                size="mini"
              >
                {{ getPriorityText(ticketInfo.priorityLevel) }}
              </el-tag>
            </div>
          </el-col>
        </el-row>
      </el-card>

      <!-- 时间和数量信息 -->
      <el-card class="time-quantity-card" shadow="never">
        <div slot="header">
          <span class="card-title">时间与数量</span>
        </div>
        <el-row :gutter="20">
          <el-col :span="12">
            <div class="info-item">
              <label>计划开始时间：</label>
              <span>{{ parseTime(ticketInfo.planStartTime, '{y}-{m}-{d} {h}:{i}:{s}') }}</span>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="info-item">
              <label>计划结束时间：</label>
              <span>{{ parseTime(ticketInfo.planEndTime, '{y}-{m}-{d} {h}:{i}:{s}') }}</span>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="info-item">
              <label>实际开始时间：</label>
              <span>{{ ticketInfo.actualStartTime ? parseTime(ticketInfo.actualStartTime, '{y}-{m}-{d} {h}:{i}:{s}') : '-' }}</span>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="info-item">
              <label>实际结束时间：</label>
              <span>{{ ticketInfo.actualEndTime ? parseTime(ticketInfo.actualEndTime, '{y}-{m}-{d} {h}:{i}:{s}') : '-' }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>计划数量：</label>
              <span>{{ ticketInfo.planQuantity }} {{ ticketInfo.unitOfMeasure }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>实际数量：</label>
              <span>{{ ticketInfo.actualQuantity || 0 }} {{ ticketInfo.unitOfMeasure }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>合格数量：</label>
              <span>{{ ticketInfo.qualifiedQuantity || 0 }} {{ ticketInfo.unitOfMeasure }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>工时：</label>
              <span>{{ ticketInfo.workHours || 0 }} 小时</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>效率比率：</label>
              <span>{{ ticketInfo.efficiencyRate || 0 }}%</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>质量合格率：</label>
              <span>{{ ticketInfo.qualityRate || 0 }}%</span>
            </div>
          </el-col>
        </el-row>
      </el-card>

      <!-- 作业指导 -->
      <el-card v-if="ticketInfo.operationInstruction" class="instruction-card" shadow="never">
        <div slot="header">
          <span class="card-title">作业指导</span>
        </div>
        <div class="instruction-content">
          {{ ticketInfo.operationInstruction }}
        </div>
      </el-card>

      <!-- 安全注意事项 -->
      <el-card v-if="ticketInfo.safetyNotes" class="safety-card" shadow="never">
        <div slot="header">
          <span class="card-title">安全注意事项</span>
        </div>
        <div class="safety-content">
          {{ ticketInfo.safetyNotes }}
        </div>
      </el-card>

      <!-- 质量要求 -->
      <el-card v-if="ticketInfo.qualityRequirements" class="quality-card" shadow="never">
        <div slot="header">
          <span class="card-title">质量要求</span>
        </div>
        <div class="quality-content">
          {{ ticketInfo.qualityRequirements }}
        </div>
      </el-card>

      <!-- 特殊要求 -->
      <el-card v-if="ticketInfo.specialRequirements" class="special-card" shadow="never">
        <div slot="header">
          <span class="card-title">特殊要求</span>
        </div>
        <div class="special-content">
          {{ ticketInfo.specialRequirements }}
        </div>
      </el-card>

      <!-- 条码信息 -->
      <el-card class="barcode-card" shadow="never">
        <div slot="header">
          <span class="card-title">条码信息</span>
        </div>
        <el-row :gutter="20">
          <el-col :span="12">
            <div class="info-item">
              <label>条码信息：</label>
              <span>{{ ticketInfo.barcodeInfo || '自动生成' }}</span>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="info-item">
              <label>二维码信息：</label>
              <span>{{ ticketInfo.qrCodeInfo || '自动生成' }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>打印次数：</label>
              <span>{{ ticketInfo.printCount || 0 }} 次</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>最后打印时间：</label>
              <span>{{ ticketInfo.lastPrintTime ? parseTime(ticketInfo.lastPrintTime, '{y}-{m}-{d} {h}:{i}') : '-' }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="info-item">
              <label>版本号：</label>
              <span>{{ ticketInfo.versionNo || 'v1.0' }}</span>
            </div>
          </el-col>
        </el-row>
      </el-card>
    </div>

    <div slot="footer" class="dialog-footer">
      <el-button @click="handleClose">关 闭</el-button>
      <el-button 
        type="primary" 
        @click="handlePrint" 
        :loading="printLoading"
        v-if="ticketInfo.ticketId"
      >
        打 印
      </el-button>
      <el-button 
        type="success" 
        @click="handleGenerateTicket" 
        :loading="generateLoading"
        v-if="!ticketInfo.ticketId"
      >
        生成工票
      </el-button>
    </div>
  </el-dialog>
</template>

<script>
import { getWorkTicket, generateWorkTicket } from "@/api/mes/dispatch/personnelDispatch";
import { fullApiMixin } from '@/mixins/api'

export default {
  name: "WorkTicketDialog",
  mixins: [fullApiMixin],
  data() {
    return {
      visible: false,
      loading: false,
      printLoading: false,
      generateLoading: false,
      dispatchId: null,
      ticketInfo: {}
    };
  },
  methods: {
    // 打开弹窗
    open(dispatchId) {
      this.visible = true;
      this.dispatchId = dispatchId;
      this.loadTicketInfo();
    },

    // 关闭弹窗
    handleClose() {
      this.visible = false;
      this.ticketInfo = {};
      this.dispatchId = null;
    },

    // 加载工票信息
    loadTicketInfo() {
      this.loading = true;
      getWorkTicket(this.dispatchId).then(response => {
        this.ticketInfo = response.data || {};
      }).catch(() => {
        this.ticketInfo = {};
      }).finally(() => {
        this.loading = false;
      });
    },

    // 生成工票
    handleGenerateTicket() {
      this.generateLoading = true;
      generateWorkTicket(this.dispatchId).then(response => {
        this.$modal.msgSuccess("工票生成成功");
        this.loadTicketInfo(); // 重新加载工票信息
        this.$emit('success');
      }).finally(() => {
        this.generateLoading = false;
      });
    },

    // 打印工票
    handlePrint() {
      this.printLoading = true;
      
      // 模拟打印过程
      setTimeout(() => {
        this.$modal.msgSuccess("工票打印成功");
        this.printLoading = false;
        
        // 更新打印次数
        if (this.ticketInfo.printCount !== undefined) {
          this.ticketInfo.printCount += 1;
          this.ticketInfo.lastPrintTime = new Date();
        }
      }, 2000);
    },

    // 获取状态标签类型
    getStatusTagType(status) {
      const typeMap = {
        'PENDING': 'warning',
        'STARTED': 'primary',
        'PAUSED': 'info',
        'COMPLETED': 'success',
        'RECALLED': 'danger'
      };
      return typeMap[status] || 'info';
    },

    // 获取状态文本
    getStatusText(status) {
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
.work-ticket-dialog {
  .ticket-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
    padding: 20px;
    background: #f8f9fa;
    border-radius: 4px;

    .ticket-title {
      h2 {
        margin: 0 0 8px 0;
        color: #303133;
        font-size: 20px;
      }

      .ticket-code {
        color: #606266;
        font-size: 14px;
      }
    }

    .ticket-status {
      text-align: right;

      .urgent-flag {
        margin-top: 8px;
      }
    }
  }

  .basic-info-card,
  .time-quantity-card,
  .instruction-card,
  .safety-card,
  .quality-card,
  .special-card,
  .barcode-card {
    margin-bottom: 20px;

    .card-title {
      font-weight: bold;
      color: #303133;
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
    }
  }

  .instruction-content,
  .safety-content,
  .quality-content,
  .special-content {
    background: #f5f7fa;
    padding: 16px;
    border-radius: 4px;
    line-height: 1.6;
    color: #303133;
    white-space: pre-wrap;
  }

  .safety-content {
    background: #fff5f5;
    color: #e53e3e;
    border-left: 4px solid #f56c6c;
    padding-left: 20px;
  }
}

.dialog-footer {
  text-align: right;
}
</style>