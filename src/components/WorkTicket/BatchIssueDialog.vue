<template>
  <el-dialog
    title="批量发放工票"
    :visible.sync="visible"
    width="800px"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    @close="handleClose"
  >
    <!-- 工票列表 -->
    <div class="issue-section">
      <div class="section-title">
        <i class="el-icon-tickets" />
        待发放工票 ({{ selectedTickets.length }}张)
      </div>

      <el-table
        :data="ticketTableData"
        size="small"
        max-height="300"
        stripe
      >
        <el-table-column label="工票编号" prop="ticketCode" width="120" />
        <el-table-column label="任务名称" prop="taskName" width="140" />
        <el-table-column label="操作人员" prop="personnelName" width="100" />
        <el-table-column label="工序" prop="processName" width="100" />
        <el-table-column label="状态" prop="ticketStatus" width="80">
          <template slot-scope="scope">
            <el-tag
              :type="getStatusTagType(scope.row.ticketStatus)"
              size="mini"
            >
              {{ getStatusText(scope.row.ticketStatus) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="备注" prop="invalidReason">
          <template slot-scope="scope">
            <span v-if="scope.row.invalidReason" class="error-text">
              {{ scope.row.invalidReason }}
            </span>
            <span v-else class="success-text">可发放</span>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 发放选项 -->
    <div class="issue-section">
      <div class="section-title">
        <i class="el-icon-setting" />
        发放选项
      </div>

      <el-form
        ref="issueForm"
        :model="issueForm"
        :rules="issueRules"
        label-width="100px"
        size="small"
      >
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="设备编号" prop="equipmentCode">
              <el-select
                v-model="issueForm.equipmentCode"
                placeholder="请选择设备（可选）"
                clearable
                filterable
              >
                <el-option
                  v-for="equipment in equipmentOptions"
                  :key="equipment.code"
                  :label="`${equipment.code} - ${equipment.name}`"
                  :value="equipment.code"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="操作员">
              <el-input
                :value="currentOperator"
                disabled
                placeholder="当前登录用户"
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="发放备注" prop="issueRemark">
          <el-input
            v-model="issueForm.issueRemark"
            type="textarea"
            :rows="3"
            placeholder="请输入发放备注（可选）"
            maxlength="200"
            show-word-limit
          />
        </el-form-item>
      </el-form>
    </div>

    <!-- 发放进度 -->
    <div v-if="isIssuing" class="issue-section">
      <div class="section-title">
        <i class="el-icon-loading" />
        发放进度
      </div>

      <el-progress
        :percentage="issueProgress"
        :status="issueStatus"
        :stroke-width="20"
      />

      <div class="progress-text">
        {{ progressText }}
      </div>
    </div>

    <!-- 发放结果 -->
    <div v-if="issueResult" class="issue-section">
      <div class="section-title">
        <i class="el-icon-circle-check" />
        发放结果
      </div>

      <div class="result-summary">
        <el-alert
          :title="formatResultTitle()"
          :type="issueResult.success ? 'success' : 'error'"
          :closable="false"
          show-icon
        >
          <div slot="description">
            <p>总计: {{ issueResult.totalCount }} 张工票</p>
            <p>成功: {{ issueResult.successCount }} 张</p>
            <p v-if="issueResult.failedCount > 0">失败: {{ issueResult.failedCount }} 张</p>

            <!-- 成功列表详情 -->
            <div v-if="issueResult.successList && issueResult.successList.length > 0" style="margin-top: 10px;">
              <el-collapse accordion>
                <el-collapse-item title="查看成功发放详情" name="success">
                  <el-table :data="issueResult.successList" size="mini" border>
                    <el-table-column prop="ticketId" label="工票ID" width="80" />
                    <el-table-column prop="ticketCode" label="工票编号" width="120" />
                    <el-table-column prop="previousStatus" label="原状态" width="80" />
                    <el-table-column prop="currentStatus" label="现状态" width="80" />
                    <el-table-column prop="message" label="结果" show-overflow-tooltip />
                  </el-table>
                </el-collapse-item>
              </el-collapse>
            </div>

            <!-- 失败列表详情 -->
            <div v-if="issueResult.failList && issueResult.failList.length > 0" style="margin-top: 10px;">
              <el-collapse accordion>
                <el-collapse-item title="查看失败详情" name="fail">
                  <el-table :data="issueResult.failList" size="mini" border>
                    <el-table-column prop="ticketId" label="工票ID" width="80" />
                    <el-table-column prop="status" label="状态" width="80">
                      <template slot-scope="scope">
                        <el-tag type="danger" size="mini">{{ scope.row.status }}</el-tag>
                      </template>
                    </el-table-column>
                    <el-table-column prop="message" label="失败原因" show-overflow-tooltip />
                  </el-table>
                </el-collapse-item>
              </el-collapse>
            </div>
          </div>
        </el-alert>
      </div>
    </div>

    <!-- 按钮组 -->
    <div slot="footer" class="dialog-footer">
      <el-button @click="handleClose">取消</el-button>
      <el-button
        type="primary"
        :loading="isIssuing"
        :disabled="!canIssue"
        @click="handleIssue"
      >
        <i class="el-icon-position" />
        {{ isIssuing ? '发放中...' : '确认发放' }}
      </el-button>
    </div>
  </el-dialog>
</template>

<script>
import { mapGetters } from 'vuex'
import {
  batchIssueTickets,
  batchCheckTickets,
  formatIssueResult,
  validateIssueOptions,
  TICKET_STATUS
} from '@/utils/workTicketIssue'

export default {
  name: 'BatchIssueDialog',

  props: {
    visible: {
      type: Boolean,
      default: false
    },
    selectedTickets: {
      type: Array,
      default: () => []
    }
  },

  data() {
    return {
      // 发放表单
      issueForm: {
        equipmentCode: '',
        issueRemark: ''
      },

      // 表单验证规则
      issueRules: {
        issueRemark: [
          { max: 200, message: '备注不能超过200个字符', trigger: 'blur' }
        ]
      },

      // 设备选项
      equipmentOptions: [
        { code: 'CNC001', name: '数控车床1号' },
        { code: 'CNC002', name: '数控车床2号' },
        { code: 'MILL001', name: '铣床1号' },
        { code: 'DRILL001', name: '钻床1号' }
      ],

      // 发放状态
      isIssuing: false,
      issueProgress: 0,
      issueStatus: '',
      progressText: '',
      issueResult: null,

      // 工票检查结果
      validTickets: [],
      invalidTickets: []
    }
  },

  computed: {
    ...mapGetters(['name']),

    currentOperator() {
      return this.name || '未知用户'
    },

    ticketTableData() {
      return this.selectedTickets.map(ticket => {
        const checkResult = this.getTicketCheckResult(ticket)
        return {
          ...ticket,
          invalidReason: checkResult.invalidReason || null
        }
      })
    },

    canIssue() {
      // 只有在对话框可见时才进行工票发放检查，避免干扰批量报工功能
      if (!this.visible || this.isIssuing || this.selectedTickets.length === 0) {
        return false
      }

      // 检查是否有可发放的工票
      const { validTickets } = batchCheckTickets(this.selectedTickets)
      return validTickets.length > 0
    }
  },

  watch: {
    visible(newVal) {
      if (newVal) {
        this.initDialog()
      } else {
        this.resetDialog()
      }
    },

    selectedTickets: {
      handler() {
        this.checkTickets()
      },
      immediate: true
    }
  },

  methods: {
    /**
     * 初始化对话框
     */
    initDialog() {
      this.resetDialog()
      this.checkTickets()

      // 设置默认备注
      this.issueForm.issueRemark = `批量发放工票 - ${new Date().toLocaleString()}`
    },

    /**
     * 重置对话框
     */
    resetDialog() {
      this.issueForm = {
        equipmentCode: '',
        issueRemark: ''
      }
      this.isIssuing = false
      this.issueProgress = 0
      this.issueStatus = ''
      this.progressText = ''
      this.issueResult = null

      if (this.$refs.issueForm) {
        this.$refs.issueForm.clearValidate()
      }
    },

    /**
     * 检查工票状态
     */
    checkTickets() {
      if (this.selectedTickets.length === 0) {
        this.validTickets = []
        this.invalidTickets = []
        return
      }

      const checkResult = batchCheckTickets(this.selectedTickets)
      this.validTickets = checkResult.validTickets
      this.invalidTickets = checkResult.invalidTickets
    },

    /**
     * 获取工票检查结果
     */
    getTicketCheckResult(ticket) {
      const invalidTicket = this.invalidTickets.find(t => t.ticketId === ticket.ticketId)
      return invalidTicket || { invalidReason: null }
    },

    /**
     * 获取状态标签类型
     */
    getStatusTagType(status) {
      const statusMap = {
        [TICKET_STATUS.DISPATCHED]: 'warning',
        [TICKET_STATUS.ISSUED]: 'success',
        [TICKET_STATUS.IN_PROGRESS]: 'primary',
        [TICKET_STATUS.COMPLETED]: 'info',
        [TICKET_STATUS.RECALLED]: 'danger'
      }
      return statusMap[status] || 'info'
    },

    /**
     * 获取状态文本
     */
    getStatusText(status) {
      const statusMap = {
        [TICKET_STATUS.DISPATCHED]: '已派工',
        [TICKET_STATUS.ISSUED]: '已发放',
        [TICKET_STATUS.IN_PROGRESS]: '执行中',
        [TICKET_STATUS.COMPLETED]: '已完成',
        [TICKET_STATUS.RECALLED]: '已回收'
      }
      return statusMap[status] || status
    },

    /**
     * 处理发放操作
     */
    async handleIssue() {
      // 表单验证
      const formValid = await this.validateForm()
      if (!formValid) return

      // 选项验证
      const optionsValid = validateIssueOptions(this.issueForm)
      if (!optionsValid.valid) {
        this.$message.error(optionsValid.message)
        return
      }

      // 确认发放
      const confirmResult = await this.confirmIssue()
      if (!confirmResult) return

      // 执行发放
      await this.executeIssue()
    },

    /**
     * 表单验证
     */
    validateForm() {
      return new Promise((resolve) => {
        this.$refs.issueForm.validate((valid) => {
          resolve(valid)
        })
      })
    },

    /**
     * 确认发放
     */
    confirmIssue() {
      return this.$confirm(
        `确定要发放 ${this.validTickets.length} 张工票吗？`,
        '确认发放',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }
      ).then(() => true).catch(() => false)
    },

    /**
     * 执行发放
     */
    async executeIssue() {
      this.isIssuing = true
      this.issueProgress = 0
      this.issueStatus = ''
      this.progressText = '正在发放工票...'

      try {
        // 进度回调
        const progressCallback = (progressData) => {
          if (progressData.type === 'completed') {
            this.issueProgress = 100
            this.issueStatus = 'success'
            this.progressText = '发放完成'
          } else if (progressData.type === 'error') {
            this.issueProgress = 100
            this.issueStatus = 'exception'
            this.progressText = '发放失败'
          }
        }

        // 执行批量发放
        const result = await batchIssueTickets(
          this.selectedTickets,
          this.issueForm,
          progressCallback
        )

        this.issueResult = result

        // 显示结果消息
        if (result.success) {
          this.$message.success(formatIssueResult(result))
          // 通知父组件刷新数据
          this.$emit('issue-success', result)
        } else {
          this.$message.error(formatIssueResult(result))
        }
      } catch (error) {
        this.issueProgress = 100
        this.issueStatus = 'exception'
        this.progressText = '发放失败'
        this.issueResult = {
          success: false,
          message: error.message || '发放失败',
          totalCount: this.selectedTickets.length,
          successCount: 0,
          failedCount: this.selectedTickets.length,
          successList: [],
          failList: this.selectedTickets.map(ticket => ({
            ticketId: ticket.ticketId,
            status: 'failed',
            message: error.message || '发放失败'
          }))
        }
        this.$message.error(error.message || '发放失败')
      } finally {
        this.isIssuing = false
      }
    },

    /**
     * 格式化结果标题
     */
    formatResultTitle() {
      if (!this.issueResult) return ''

      if (this.issueResult.success) {
        return `发放成功 (${this.issueResult.successCount}/${this.issueResult.totalCount})`
      } else {
        return `发放失败 - ${this.issueResult.message}`
      }
    },

    /**
     * 关闭对话框
     */
    handleClose() {
      this.$emit('update:visible', false)
    }
  }
}
</script>

<style lang="scss" scoped>
.issue-section {
  margin-bottom: 20px;

  .section-title {
    font-size: 14px;
    font-weight: bold;
    margin-bottom: 10px;
    color: #409EFF;

    i {
      margin-right: 5px;
    }
  }
}

.error-text {
  color: #F56C6C;
  font-size: 12px;
}

.success-text {
  color: #67C23A;
  font-size: 12px;
}

.progress-text {
  text-align: center;
  margin-top: 10px;
  color: #606266;
  font-size: 14px;
}

.result-summary {
  .el-alert {
    margin-bottom: 10px;
  }
}

.dialog-footer {
  text-align: right;
}

// 表格样式优化
.el-table {
  font-size: 12px;

  ::v-deep .el-table__header {
    background-color: #f5f7fa;
  }

  ::v-deep .el-table__row:hover {
    background-color: #f5f7fa;
  }
}

// 表单样式优化
.el-form {
  ::v-deep .el-form-item__label {
    font-weight: 500;
  }
}
</style>
