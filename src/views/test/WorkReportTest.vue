<template>
  <div class="work-report-test">
    <h2>报工功能测试页面</h2>

    <!-- 测试工票信息 -->
    <el-card style="margin-bottom: 20px;">
      <div slot="header">
        <span>测试工票信息</span>
      </div>
      <el-form :model="testTicket" label-width="120px">
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="工票ID">
              <el-input v-model="testTicket.ticketId" placeholder="输入工票ID" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="工票编号">
              <el-input v-model="testTicket.ticketCode" placeholder="输入工票编号" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="计划数量">
              <el-input-number v-model="testTicket.planQuantity" :min="1" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </el-card>

    <!-- 报工表单测试 -->
    <el-card style="margin-bottom: 20px;">
      <div slot="header">
        <span>报工接口测试</span>
      </div>
      <el-form :model="workReportForm" label-width="120px">
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="报工类型">
              <el-select v-model="workReportForm.reportType" placeholder="选择报工类型">
                <el-option label="开始作业" value="START" />
                <el-option label="数量报工" value="QUANTITY" />
                <el-option label="完工报工" value="COMPLETE" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="完成数量">
              <el-input-number v-model="workReportForm.completedQuantity" :min="0" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="合格数量">
              <el-input-number v-model="workReportForm.qualifiedQuantity" :min="0" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="不良数量">
              <el-input-number v-model="workReportForm.defectQuantity" :min="0" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="实际开始时间">
              <el-date-picker
                v-model="workReportForm.actualStartTime"
                type="datetime"
                placeholder="选择开始时间"
                format="yyyy-MM-dd HH:mm:ss"
                value-format="yyyy-MM-dd HH:mm:ss"
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="实际结束时间">
              <el-date-picker
                v-model="workReportForm.actualEndTime"
                type="datetime"
                placeholder="选择结束时间"
                format="yyyy-MM-dd HH:mm:ss"
                value-format="yyyy-MM-dd HH:mm:ss"
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="24">
            <el-form-item label="报工备注">
              <el-input
                v-model="workReportForm.workReportRemark"
                type="textarea"
                placeholder="请输入报工备注"
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="24">
            <el-button type="primary" @click="submitWorkReport" :loading="reportLoading">
              提交报工
            </el-button>
            <el-button @click="resetForm">重置表单</el-button>
          </el-col>
        </el-row>
      </el-form>
    </el-card>

    <!-- 查看报工记录测试 -->
    <el-card style="margin-bottom: 20px;">
      <div slot="header">
        <span>查看报工记录测试</span>
      </div>
      <el-row :gutter="20">
        <el-col :span="8">
          <el-input v-model="queryTicketId" placeholder="输入工票ID" />
        </el-col>
        <el-col :span="8">
          <el-button type="primary" @click="getReportHistory" :loading="historyLoading">
            查看报工记录
          </el-button>
        </el-col>
      </el-row>
    </el-card>

    <!-- 报工记录展示 -->
    <el-card v-if="reportHistoryList.length > 0">
      <div slot="header">
        <span>报工记录列表</span>
      </div>
      <el-table :data="reportHistoryList" border size="small">
        <el-table-column prop="reportSequence" label="报工序号" width="80" />
        <el-table-column prop="reportType" label="报工类型" width="100">
          <template slot-scope="scope">
            <el-tag :type="getReportTypeTag(scope.row.reportType)" size="mini">
              {{ getReportTypeName(scope.row.reportType) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="completedQuantity" label="完成数量" width="90" />
        <el-table-column prop="qualifiedQuantity" label="合格数量" width="90" />
        <el-table-column prop="defectQuantity" label="不良数量" width="90" />
        <el-table-column prop="actualStartTime" label="开始时间" width="140">
          <template slot-scope="scope">
            {{ scope.row.actualStartTime || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="actualEndTime" label="结束时间" width="140">
          <template slot-scope="scope">
            {{ scope.row.actualEndTime || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="reportTime" label="报工时间" width="140" />
        <el-table-column prop="approveStatus" label="审核状态" width="100">
          <template slot-scope="scope">
            <el-tag :type="getApproveStatusTag(scope.row.approveStatus)" size="mini">
              {{ getApproveStatusName(scope.row.approveStatus) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="workReportRemark" label="报工备注" min-width="120" />
      </el-table>
    </el-card>

    <!-- API响应结果展示 -->
    <el-card>
      <div slot="header">
        <span>API响应结果</span>
        <el-button style="float: right;" @click="clearResults">清空结果</el-button>
      </div>
      <div v-if="apiResults.length > 0">
        <div v-for="(result, index) in apiResults" :key="index" style="margin-bottom: 15px;">
          <h4>{{ result.title }}</h4>
          <pre style="background: #f5f7fa; padding: 10px; border-radius: 4px; font-size: 12px;">{{ result.data }}</pre>
        </div>
      </div>
      <div v-else style="color: #909399; text-align: center; padding: 20px;">
        暂无API调用结果
      </div>
    </el-card>
  </div>
</template>

<script>
import { workReport, getWorkReportHistory } from '@/api/mes/personnelDispatch'

export default {
  name: 'WorkReportTest',
  data() {
    return {
      // 测试工票信息
      testTicket: {
        ticketId: '',
        ticketCode: 'TEST_TICKET_001',
        planQuantity: 100
      },

      // 报工表单
      workReportForm: {
        reportType: 'START',
        completedQuantity: null,
        qualifiedQuantity: null,
        defectQuantity: null,
        actualStartTime: '',
        actualEndTime: '',
        workReportRemark: '',
        reportPersonId: 1,
        reportPersonName: '测试用户'
      },

      // 查询相关
      queryTicketId: '',
      reportHistoryList: [],

      // 加载状态
      reportLoading: false,
      historyLoading: false,

      // API结果
      apiResults: []
    }
  },

  methods: {
    // 提交报工
    async submitWorkReport() {
      if (!this.testTicket.ticketId) {
        this.$message.error('请输入工票ID')
        return
      }

      this.reportLoading = true

      try {
        const reportData = {
          ticketId: parseInt(this.testTicket.ticketId),
          ticketCode: this.testTicket.ticketCode,
          reportType: this.workReportForm.reportType,
          completedQuantity: this.workReportForm.completedQuantity,
          qualifiedQuantity: this.workReportForm.qualifiedQuantity,
          defectQuantity: this.workReportForm.defectQuantity,
          actualStartTime: this.formatDateToISO(this.workReportForm.actualStartTime),
          actualEndTime: this.formatDateToISO(this.workReportForm.actualEndTime),
          workReportRemark: this.workReportForm.workReportRemark,
          reportPersonId: this.workReportForm.reportPersonId,
          reportPersonName: this.workReportForm.reportPersonName
        }

        console.log('🚀 [报工测试] 发送数据:', reportData)

        const response = await workReport(reportData)

        console.log('📥 [报工测试] 响应数据:', response)

        this.addApiResult('报工接口调用结果', {
          请求数据: reportData,
          响应数据: response
        })

        if (response.code === 200) {
          this.$message.success('报工成功')
        } else {
          this.$message.error(`报工失败: ${response.msg}`)
        }

      } catch (error) {
        console.error('❌ [报工测试] 接口异常:', error)
        this.$message.error(`报工异常: ${error.message}`)

        this.addApiResult('报工接口异常', {
          错误信息: error.message,
          错误详情: error.response?.data || error
        })
      } finally {
        this.reportLoading = false
      }
    },

    // 获取报工记录
    async getReportHistory() {
      if (!this.queryTicketId) {
        this.$message.error('请输入工票ID')
        return
      }

      this.historyLoading = true

      try {
        console.log('🔍 [报工记录测试] 查询工票ID:', this.queryTicketId)

        const response = await getWorkReportHistory(this.queryTicketId)

        console.log('📥 [报工记录测试] 响应数据:', response)

        this.addApiResult('报工记录查询结果', {
          查询参数: { ticketId: this.queryTicketId },
          响应数据: response
        })

        if (response.code === 200) {
          this.reportHistoryList = response.rows || response.data || []
          this.$message.success(`查询成功，找到 ${this.reportHistoryList.length} 条记录`)
        } else {
          this.$message.error(`查询失败: ${response.msg}`)
          this.reportHistoryList = []
        }

      } catch (error) {
        console.error('❌ [报工记录测试] 查询异常:', error)
        this.$message.error(`查询异常: ${error.message}`)

        this.addApiResult('报工记录查询异常', {
          错误信息: error.message,
          错误详情: error.response?.data || error
        })

        this.reportHistoryList = []
      } finally {
        this.historyLoading = false
      }
    },

    // 日期格式转换为ISO 8601格式
    formatDateToISO(dateStr) {
      if (!dateStr) return null

      try {
        // 如果已经是Date对象，直接转换
        if (dateStr instanceof Date) {
          return dateStr.toISOString()
        }

        // 如果是字符串格式：2025-09-16 09:00:00
        if (typeof dateStr === 'string') {
          // 将空格替换为T，并添加时区信息
          const isoString = dateStr.replace(' ', 'T') + '.000Z'
          return isoString
        }

        return null
      } catch (error) {
        console.error('日期格式转换错误:', error, '原始值:', dateStr)
        return null
      }
    },

    // 重置表单
    resetForm() {
      this.workReportForm = {
        reportType: 'START',
        completedQuantity: null,
        qualifiedQuantity: null,
        defectQuantity: null,
        actualStartTime: '',
        actualEndTime: '',
        workReportRemark: '',
        reportPersonId: 1,
        reportPersonName: '测试用户'
      }
    },

    // 清空结果
    clearResults() {
      this.apiResults = []
      this.reportHistoryList = []
    },

    // 添加API结果
    addApiResult(title, data) {
      this.apiResults.unshift({
        title: `${title} (${new Date().toLocaleTimeString()})`,
        data: JSON.stringify(data, null, 2)
      })
    },

    // 获取报工类型标签
    getReportTypeTag(type) {
      const tags = {
        'START': 'primary',
        'QUANTITY': 'warning',
        'COMPLETE': 'success'
      }
      return tags[type] || 'info'
    },

    // 获取报工类型名称
    getReportTypeName(type) {
      const names = {
        'START': '开始作业',
        'QUANTITY': '数量报工',
        'COMPLETE': '完工报工'
      }
      return names[type] || type
    },

    // 获取审核状态标签
    getApproveStatusTag(status) {
      const tags = {
        'APPROVED': 'success',
        'REJECTED': 'danger',
        'PENDING': 'info'
      }
      return tags[status] || 'info'
    },

    // 获取审核状态名称
    getApproveStatusName(status) {
      const names = {
        'APPROVED': '已审核',
        'REJECTED': '已拒绝',
        'PENDING': '待审核'
      }
      return names[status] || status
    }
  },

  mounted() {
    console.log('🎯 [报工测试页面] 页面已加载')
  }
}
</script>

<style scoped>
.work-report-test {
  padding: 20px;
}

pre {
  max-height: 300px;
  overflow-y: auto;
}
</style>