<template>
  <div class="personnel-task-complete-view">
    <!-- 顶部标题 -->
    <div class="view-header">
      <h3>人员任务一体化管理</h3>
    </div>

    <!-- 合并视图：甘特图 + 表格 -->
    <div class="integrated-view-container">
      <!-- 上部分：甘特图 -->
      <div class="gantt-section">
        <PersonnelGanttIntegration 
          ref="ganttChart"
          :task-data="allTaskData"
          :task-id="currentTaskId"
          @gantt-item-click="handleGanttItemClick" />
      </div>
      
      <!-- 下部分：任务详情表格 -->
      <div class="table-section">
        <div class="section-header">
          <span class="section-title">
            任务详情列表
            <span v-if="selectedPersonnel">（{{ selectedPersonnel.personnelName }} - {{ displayTaskList.length }}条）</span>
            <span v-else>（全部任务 - {{ allTaskData.length }}条）</span>
          </span>
          <!-- 过滤条件区域 -->
        <div class="filter-section">
          <el-form :model="filterForm" inline size="mini">
            <el-form-item label="工单编号">
              <el-input v-model="filterForm.workorderCode" placeholder="请输入工单编号" clearable style="width: 140px;" />
            </el-form-item>
            <el-form-item label="产品编号">
              <el-input v-model="filterForm.productCode" placeholder="请输入产品编号" clearable style="width: 140px;" />
            </el-form-item>
            <el-form-item label="工序编号">
              <el-input v-model="filterForm.processCode" placeholder="请输入工序编号" clearable style="width: 140px;" />
            </el-form-item>
            <el-form-item label="工单编号">
              <el-input v-model="filterForm.workorderCode2" placeholder="请输入工单编号" clearable style="width: 140px;" />
            </el-form-item>
          </el-form>
          <el-form :model="filterForm" inline size="mini" style="margin-top: 8px;">
            <el-form-item label="任务编号">
              <el-input v-model="filterForm.taskCode" placeholder="请输入任务编号" clearable style="width: 140px;" />
            </el-form-item>
            <el-form-item label="任务名称">
              <el-input v-model="filterForm.taskName" placeholder="请输入任务名称" clearable style="width: 140px;" />
            </el-form-item>
            <el-form-item>
              <el-button type="danger" @click="handleReset">重置</el-button>
              <el-button type="primary" @click="handleSearch">搜索</el-button>
            </el-form-item>
          </el-form>
        </div>
        </div>
        
        <el-table 
          :data="displayTaskList" 
          border 
          stripe
          size="small"
          :row-class-name="tableRowClassName"
          style="width: 100%">
          <el-table-column prop="workorderCode" label="工单编号" width="120" />
          <el-table-column prop="productionDate" label="生产日期" width="100">
            <template slot-scope="scope">
              {{ formatDate(scope.row.productionDate) }}
            </template>
          </el-table-column>
          <el-table-column prop="planStartTime" label="开始时间" width="90">
            <template slot-scope="scope">
              {{ formatSimpleTime(scope.row.planStartTime) }}
            </template>
          </el-table-column>
          <el-table-column prop="planEndTime" label="结束时间" width="90">
            <template slot-scope="scope">
              {{ formatSimpleTime(scope.row.planEndTime) }}
            </template>
          </el-table-column>
          <el-table-column prop="planQuantity" label="排产数量" width="80" align="center" />
          <el-table-column prop="urgentFlag" label="优先级" width="70" align="center">
            <template slot-scope="scope">
              <span>{{ scope.row.urgentFlag === 'Y' ? '*' : '**' }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="issueTime" label="发单时间" width="130">
            <template slot-scope="scope">
              {{ formatDateTime(scope.row.issueTime) }}
            </template>
          </el-table-column>
          <el-table-column prop="issuerName" label="发单人" width="80" />
          <el-table-column prop="machineName" label="设备" width="100" />
          <el-table-column prop="workorderName" label="工单编号" width="80" />
          <el-table-column prop="taskName" label="工单名称" width="100" />
          <el-table-column prop="productName" label="产品" width="80" />
          <el-table-column prop="processName" label="工序" width="80" />
          <el-table-column prop="teamName" label="班组" width="80" />
          <el-table-column prop="personnelName" label="员工姓名" width="80" />
          <el-table-column prop="dispatchStatus" label="状态" width="80" align="center">
            <template slot-scope="scope">
              <span 
                :style="{
                  color: '#fff',
                  padding: '2px 8px',
                  borderRadius: '3px',
                  fontSize: '12px',
                  backgroundColor: getStatusColor(scope.row.dispatchStatus || scope.row.ticketStatus)
                }">
                {{ getStatusText(scope.row.dispatchStatus || scope.row.ticketStatus) }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="120" fixed="right">
            <template slot-scope="scope">
              <div style="display: flex; flex-direction: column; gap: 2px;">
                <!-- 回收状态下的按钮组：发放、修改、删除 -->
                <div v-if="isRecalledStatus(scope.row)" style="display: flex; gap: 5px;">
                  <el-button 
                    type="text" 
                    size="mini" 
                    style="color: #67C23A; padding: 0;"
                    @click="handleIssue(scope.row)">
                    发放
                  </el-button>
                  <el-button 
                    type="text" 
                    size="mini" 
                    style="color: #409EFF; padding: 0;"
                    @click="handleEditTicket(scope.row)">
                    修改
                  </el-button>
                  <el-button 
                    type="text" 
                    size="mini" 
                    style="color: #F56C6C; padding: 0;"
                    @click="handleDeleteTicket(scope.row)">
                    删除
                  </el-button>
                </div>
                <!-- 默认状态下的按钮组：回收、派工 -->
                <div v-else style="display: flex; flex-direction: column; gap: 2px;">
                  <el-button 
                    type="text" 
                    size="mini" 
                    style="color: #E6A23C; padding: 0;"
                    @click="handleRecall(scope.row)"
                    v-if="canRecall(scope.row)">
                    回收
                  </el-button>
                  <el-button 
                    type="text" 
                    size="mini" 
                    style="color: #409EFF; padding: 0;"
                    @click="handleDispatch(scope.row)">
                    派工
                  </el-button>
                </div>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="标识" width="80">
            <template slot-scope="scope">
              <span>{{ getStatusText(scope.row.dispatchStatus) }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="taskCode" label="任务编号" width="120" />
          <el-table-column prop="taskName" label="任务名称" width="120" />
        </el-table>
      </div>
    </div>
    
    <!-- 回收确认对话框 -->
    <el-dialog
      title="确认回收工票"
      :visible.sync="recallDialogVisible"
      width="500px"
      :close-on-click-modal="false">
      
      <!-- 工票信息展示 -->
      <div class="recall-info">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="派工编号">
            {{ currentTicket.dispatchCode || currentTicket.ticketCode }}
          </el-descriptions-item>
          <el-descriptions-item label="当前状态">
            <el-tag :type="getStatusType(currentTicket.dispatchStatus)" size="small">
              {{ getStatusText(currentTicket.dispatchStatus) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="执行人员">
            {{ currentTicket.personnelName }}
          </el-descriptions-item>
          <el-descriptions-item label="所属班组">
            {{ currentTicket.teamName }}
          </el-descriptions-item>
          <el-descriptions-item label="计划数量">
            {{ currentTicket.planQuantity }}
          </el-descriptions-item>
          <el-descriptions-item label="完成数量">
            <span :class="{ 'warning-text': currentTicket.completedQuantity > 0 }">
              {{ currentTicket.completedQuantity || 0 }}
            </span>
          </el-descriptions-item>
          <el-descriptions-item label="计划时间" :span="2">
            {{ formatDateTime(currentTicket.planStartTime) }} 至 
            {{ formatDateTime(currentTicket.planEndTime) }}
          </el-descriptions-item>
        </el-descriptions>
        
        <!-- 警告提示 -->
        <el-alert
          v-if="currentTicket.completedQuantity > 0"
          title="注意"
          type="warning"
          :closable="false"
          show-icon
          style="margin-top: 10px;">
          该工票已有完成数量 {{ currentTicket.completedQuantity }}，回收后数据将被保留
        </el-alert>
        
        <el-alert
          v-if="currentTicket.dispatchStatus === 'IN_PROGRESS'"
          title="警告"
          type="error"
          :closable="false"
          show-icon
          style="margin-top: 10px;">
          该工票正在执行中，回收后将中断当前生产
        </el-alert>
      </div>
      
      <!-- 回收原因输入 -->
      <el-form 
        ref="recallForm" 
        :model="recallForm" 
        :rules="recallRules" 
        label-width="80px"
        style="margin-top: 15px;">
        <el-form-item label="回收原因" prop="recallReason">
          <el-input
            v-model="recallForm.recallReason"
            type="textarea"
            :rows="3"
            placeholder="请输入回收原因（必填，10-200字）"
            maxlength="200"
            show-word-limit />
        </el-form-item>
      </el-form>
      
      <!-- 对话框按钮 -->
      <div slot="footer" class="dialog-footer">
        <el-button size="small" @click="recallDialogVisible = false">取 消</el-button>
        <el-button 
          type="primary" 
          size="small"
          @click="confirmRecall" 
          :loading="recallLoading">
          确认回收
        </el-button>
      </div>
    </el-dialog>
    
    <!-- 工票修改对话框 -->
    <WorkTicketEditDialog
      :visible.sync="editDialogVisible"
      :ticket-data="currentEditTicket"
      @success="handleEditSuccess" />
  </div>
</template>

<script>
import PersonnelGanttIntegration from './PersonnelGanttIntegration'
import WorkTicketEditDialog from './WorkTicketEditDialog'
import { 
  getPersonnelList, 
  getPersonnelTaskDetails, 
  editDispatchOrder, 
  deleteDispatchOrder, 
  issueDispatchOrder, 
  recallDispatchOrder,
  recallWorkTicket, 
  dispatchTask,
  getWorkTicketsByTaskCode
} from '@/api/mes/dispatch/personnelTaskIntegration'
import { deleteWorkTicket } from '@/api/mes/personnelDispatch'

export default {
  name: 'PersonnelTaskCompleteView',
  
  components: {
    PersonnelGanttIntegration,
    WorkTicketEditDialog
  },
  
  data() {
    return {
      // 过滤表单
      filterForm: {
        workorderCode: '',
        productCode: '',
        processCode: '', 
        workorderCode2: '',
        taskCode: '',
        taskName: ''
      },
      
      // 人员数据
      personnelList: [],
      selectedPersonnel: null,
      selectedPersonnelId: null,
      
      // 任务数据
      allTaskData: [],
      displayTaskList: [],
      
      // 加载状态
      loading: false,
      
      // 当前指定的任务ID，用于甘特图专门显示某个任务的派工记录
      currentTaskId: 'TASK20250007', // 默认显示TASK20250007的派工记录
      
      // 回收相关
      recallDialogVisible: false,
      recallLoading: false,
      currentTicket: {},
      recallForm: {
        recallReason: ''
      },
      recallRules: {
        recallReason: [
          { required: true, message: '请输入回收原因', trigger: 'blur' },
          { min: 10, max: 200, message: '回收原因长度在10到200个字符', trigger: 'blur' }
        ]
      },
      
      // 工票修改相关
      editDialogVisible: false,
      currentEditTicket: {}
    }
  },
  
  created() {
    this.initData()
  },
  
  
  mounted() {
    // 延迟刷新甘特图，确保DOM完全渲染
    setTimeout(() => {
      if (this.$refs.ganttChart) {
        this.$refs.ganttChart.refreshGantt()
      }
    }, 200)
  },
  
  methods: {
    // 初始化数据
    async initData() {
      this.loading = true
      try {
        await this.loadPersonnelList()
        await this.loadTaskData()
      } catch (error) {
        console.error('初始化数据失败:', error)
        this.$message.error('数据加载失败，请重试')
      } finally {
        this.loading = false
      }
    },
    
    // 加载人员列表
    async loadPersonnelList() {
      try {
        const response = await getPersonnelList()
        if (response && response.code === 200) {
          // 兼容不同的响应格式
          this.personnelList = response.rows || response.data || []
          if (this.personnelList.length === 0) {
            console.warn('API返回成功但人员列表为空')
          }
        } else {
          this.personnelList = []
          console.warn('API返回状态不正确，人员列表为空', response)
        }
      } catch (error) {
        console.error('获取人员列表失败:', error)
        this.personnelList = []
        // 空数据时不显示错误消息，避免干扰用户
        if (error.response && error.response.status !== 404) {
          this.$message.error('人员数据加载失败')
        }
      }
    },
    
    // 加载任务数据
    async loadTaskData() {
      try {
        // 如果有指定的任务ID，使用工票接口获取数据
        if (this.currentTaskId) {
          const response = await getWorkTicketsByTaskCode(this.currentTaskId)
          if (response && response.code === 200) {
            // 兼容不同的响应格式
            let taskData = response.data || response.rows || []
            this.allTaskData = Array.isArray(taskData) ? taskData : (taskData ? [taskData] : [])
            
            // 调试：检查数据中的生产日期字段
            console.log('任务数据示例（生产日期字段检查）:', this.allTaskData.slice(0, 2))
            
            // 按工单编号、生产日期排序
            this.sortTaskData(this.allTaskData)
            this.displayTaskList = [...this.allTaskData]
            
            if (this.allTaskData.length > 0) {
              console.log(`成功加载任务${this.currentTaskId}的数据:`, this.allTaskData.length, '条')
              console.log('初始化displayTaskList数据:', this.displayTaskList.length, '条')
              // 调试：查看第一条数据的状态
              console.log('第一条数据状态信息:', {
                dispatchStatus: this.allTaskData[0].dispatchStatus,
                ticketStatus: this.allTaskData[0].ticketStatus,
                ticket_status: this.allTaskData[0].ticket_status,
                完整数据: this.allTaskData[0]
              })
            } else {
              console.warn(`任务${this.currentTaskId}没有数据`)
            }
          } else {
            console.warn('工票接口返回状态不正确')
            this.allTaskData = []
            this.displayTaskList = []
          }
        } else {
          // 没有指定任务ID，使用通用接口
          const response = await getPersonnelTaskDetails()
          if (response && response.code === 200) {
            this.allTaskData = response.rows || response.data || []
            this.sortTaskData(this.allTaskData)
            this.displayTaskList = [...this.allTaskData]
          } else {
            this.allTaskData = []
            this.displayTaskList = []
          }
        }
      } catch (error) {
        console.error('获取任务数据失败:', error)
        this.allTaskData = []
        this.displayTaskList = []
        // 只有在真正的网络错误时才显示错误消息
        if (error.response && error.response.status !== 404) {
          this.$message.error('任务数据加载失败')
        } else {
          console.warn('任务数据为空，这可能是正常情况（数据已清空）')
        }
      }
    },

    // 备选方案：使用通用接口加载任务数据
    async loadFallbackTaskData() {
      try {
        const response = await getPersonnelTaskDetails()
        if (response && response.code === 200) {
          // 兼容不同的响应格式
          this.allTaskData = response.rows || response.data || []
          // 按工单编号、生产日期排序
          this.sortTaskData(this.allTaskData)
          this.displayTaskList = [...this.allTaskData]
          
          if (this.allTaskData.length === 0) {
            console.warn('通用接口也返回空数据')
          }
        } else {
          this.allTaskData = []
          this.displayTaskList = []
          console.warn('通用接口返回状态不正确，任务数据为空')
        }
      } catch (error) {
        console.error('备选接口获取任务数据失败:', error)
        this.allTaskData = []
        this.displayTaskList = []
      }
    },
    
    handlePersonnelChange(value) {
      // 处理人员选择
      if (value) {
        // 选择了特定人员，过滤显示该人员的任务
        this.displayTaskList = this.allTaskData.filter(task => 
          task.personnelId === value
        )
        const person = this.personnelList.find(p => p.personnelId === value)
        if (person) {
          this.selectedPersonnel = person
        }
      } else {
        // 清空选择，显示所有任务
        this.displayTaskList = [...this.allTaskData]
        this.selectedPersonnel = null
      }
    },
    
    async handleRefresh() {
      this.$message.success('数据已刷新')
      await this.initData()
      // 刷新甘特图
      if (this.$refs.ganttChart) {
        this.$refs.ganttChart.refreshGantt()
      }
    },
    
    getStatusType(status) {
      const typeMap = {
        'PENDING': 'info',
        'ISSUED': 'warning',
        'IN_PROGRESS': '',
        'COMPLETED': 'success',
        'RECALLED': 'danger'
      }
      return typeMap[status] || 'info'
    },
    
    getStatusText(status) {
      const textMap = {
        'PENDING': '待派工',
        'ISSUED': '已发放',
        'IN_PROGRESS': '执行中',
        'COMPLETED': '已完成',
        'RECALLED': '已回收'
      }
      return textMap[status] || '未知'
    },
    
    // 操作方法
    async handleEdit(row) {
      this.$message.info(`编辑任务：${row.taskName || row.dispatchCode}`)
      // TODO: 打开编辑对话框
      console.log('编辑任务数据:', row)
    },
    
    async handleDelete(row) {
      try {
        await this.$confirm(`确定要删除任务"${row.taskName || row.dispatchCode}"吗？`, '确认删除', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        
        const response = await deleteDispatchOrder(row.dispatchId)
        if (response.code === 200) {
          this.$message.success('删除成功')
          await this.loadTaskData() // 重新加载数据
        } else {
          this.$message.error('删除失败：' + (response.msg || '未知错误'))
        }
      } catch (error) {
        if (error !== 'cancel') {
          console.error('删除任务失败:', error)
          this.$message.error('删除任务失败')
        } else {
          this.$message.info('已取消删除')
        }
      }
    },
    
    async handleIssue(row) {
      try {
        await this.$confirm(`确定要发放任务"${row.taskName || row.dispatchCode}"吗？`, '确认发放', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        
        const response = await issueDispatchOrder(row.dispatchId)
        if (response.code === 200) {
          row.dispatchStatus = 'ISSUED'
          this.$message.success('任务发放成功')
        } else {
          this.$message.error('发放失败：' + (response.msg || '未知错误'))
        }
      } catch (error) {
        if (error !== 'cancel') {
          console.error('发放任务失败:', error)
          this.$message.error('发放任务失败')
        } else {
          this.$message.info('已取消发放')
        }
      }
    },
    
    async handleRecall(row) {
      try {
        await this.$confirm(`确定要回收任务"${row.taskName || row.dispatchCode}"吗？`, '确认回收', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        
        const response = await recallDispatchOrder(row.dispatchId)
        if (response.code === 200) {
          row.dispatchStatus = 'RECALLED'
          this.$message.success('任务回收成功')
        } else {
          this.$message.error('回收失败：' + (response.msg || '未知错误'))
        }
      } catch (error) {
        if (error !== 'cancel') {
          console.error('回收任务失败:', error)
          this.$message.error('回收任务失败')
        } else {
          this.$message.info('已取消回收')
        }
      }
    },
    
    async handleDispatch(row) {
      try {
        const response = await dispatchTask({
          dispatchId: row.dispatchId,
          personnelId: row.personnelId,
          taskId: row.taskId
        })
        if (response.code === 200) {
          this.$message.success('派工成功')
          await this.loadTaskData() // 重新加载数据
        } else {
          this.$message.error('派工失败：' + (response.msg || '未知错误'))
        }
      } catch (error) {
        console.error('派工失败:', error)
        this.$message.error('派工操作失败')
      }
    },
    
    // 搜索和过滤方法
    handleSearch() {
      let filteredData = [...this.allTaskData]
      
      // 根据过滤条件筛选
      if (this.filterForm.workorderCode) {
        filteredData = filteredData.filter(item => 
          item.workorderCode && item.workorderCode.toLowerCase().includes(this.filterForm.workorderCode.toLowerCase())
        )
      }
      if (this.filterForm.productCode) {
        filteredData = filteredData.filter(item => 
          item.productCode && item.productCode.toLowerCase().includes(this.filterForm.productCode.toLowerCase())
        )
      }
      if (this.filterForm.processCode) {
        filteredData = filteredData.filter(item => 
          item.processCode && item.processCode.toLowerCase().includes(this.filterForm.processCode.toLowerCase())
        )
      }
      if (this.filterForm.taskCode) {
        filteredData = filteredData.filter(item => 
          item.taskCode && item.taskCode.toLowerCase().includes(this.filterForm.taskCode.toLowerCase())
        )
      }
      if (this.filterForm.taskName) {
        filteredData = filteredData.filter(item => 
          item.taskName && item.taskName.toLowerCase().includes(this.filterForm.taskName.toLowerCase())
        )
      }
      
      // 对过滤后的数据进行排序
      this.sortTaskData(filteredData)
      this.displayTaskList = filteredData
      this.$message.success(`搜索完成，找到 ${filteredData.length} 条记录`)
    },
    
    handleReset() {
      // 重置过滤表单
      this.filterForm = {
        workorderCode: '',
        productCode: '',
        processCode: '',
        workorderCode2: '',
        taskCode: '',
        taskName: ''
      }
      
      // 重置显示数据
      this.displayTaskList = [...this.allTaskData]
      this.selectedPersonnel = null
      this.selectedPersonnelId = null
      
      this.$message.info('过滤条件已重置')
    },
    
    formatSimpleTime(dateTime) {
      if (!dateTime) return ''
      const date = new Date(dateTime)
      const hours = String(date.getHours()).padStart(2, '0')
      const minutes = String(date.getMinutes()).padStart(2, '0')
      return `${hours}:${minutes}`
    },
    
    formatDate(dateTime) {
      if (!dateTime) return ''
      const date = new Date(dateTime)
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      return `${year}-${month}-${day}`
    },
    
    /**
     * 对任务数据进行排序
     * 按工单编号、生产日期排序
     * @param {Array} data - 要排序的数据数组
     */
    sortTaskData(data) {
      data.sort((a, b) => {
        // 首先按工单编号排序
        const workorderCodeA = (a.workorderCode || '').toString()
        const workorderCodeB = (b.workorderCode || '').toString()
        
        if (workorderCodeA !== workorderCodeB) {
          return workorderCodeA.localeCompare(workorderCodeB)
        }
        
        // 工单编号相同时，按生产日期排序（由近到远）
        const dateA = new Date(a.productionDate || '1900-01-01')
        const dateB = new Date(b.productionDate || '1900-01-01')
        
        return dateB - dateA  // 降序排列：较新的日期在前
      })
    },
    
    formatDateTime(dateTime) {
      if (!dateTime) return ''
      const date = new Date(dateTime)
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      const hours = String(date.getHours()).padStart(2, '0')
      const minutes = String(date.getMinutes()).padStart(2, '0')
      const seconds = String(date.getSeconds()).padStart(2, '0')
      return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
    },
    
    /**
     * 表格行样式
     * @param {Object} row - 行数据
     * @returns {String} 样式类名
     */
    tableRowClassName({ row }) {
      // 获取状态 - 检查所有可能的字段
      const status = row.dispatchStatus || row.ticketStatus || row.ticket_status
      
      console.log('检查行状态:', {
        status: status,
        row: row
      })
      
      // 只有已回收状态才改变整行颜色
      if (status === 'RECALLED' || status === '已回收' || status === 'recalled') {
        console.log('应用recalled-row类')
        return 'recalled-row'
      }
      return ''
    },
    
    /**
     * 获取状态对应的颜色
     * @param {String} status - 状态码
     * @returns {String} 颜色值
     */
    getStatusColor(status) {
      const statusColors = {
        'PENDING': '#FFA500',       // 橙色 - 待派工
        'DISPATCHED': '#4169E1',    // 蓝色 - 已派工
        'ISSUED': '#E6A23C',        // 橙黄色 - 已发放
        'IN_PROGRESS': '#1E90FF',   // 亮蓝色 - 执行中
        'COMPLETED': '#32CD32',     // 绿色 - 已完成
        'RECALLED': '#F56C6C',      // 浅红色 - 已回收
        'CANCELLED': '#DC143C'      // 深红色 - 已取消
      }
      return statusColors[status] || '#909399'  // 默认灰色
    },
    
    /**
     * 获取状态文本
     * @param {String} status - 状态码
     * @returns {String} 状态文本
     */
    getStatusText(status) {
      const statusTexts = {
        'PENDING': '待派工',
        'DISPATCHED': '已派工',
        'ISSUED': '已发放',
        'IN_PROGRESS': '执行中',
        'COMPLETED': '已完成',
        'RECALLED': '已回收',
        'CANCELLED': '已取消'
      }
      return statusTexts[status] || '未知'
    },
    
    /**
     * 处理甘特图项目点击事件
     * @param {Object} data - 点击事件数据
     */
    handleGanttItemClick(data) {
      console.log('甘特图点击事件:', data)
      
      if (data.type === 'reset') {
        // 点击空白区域，显示所有任务
        this.displayTaskList = [...this.allTaskData]
        this.selectedPersonnel = null
        this.selectedPersonnelId = null
        this.$message.info(`显示所有任务（共${this.allTaskData.length}条）`)
      } else if (data.type === 'team' || data.nodeType === 'team') {
        // 点击班组，显示班组下所有人员的任务
        const teamTasks = data.tasks || []
        this.displayTaskList = teamTasks
        this.selectedPersonnel = {
          personnelName: `${data.teamName}班组`
        }
        this.$message.success(`显示${data.teamName}班组的任务（共${teamTasks.length}条）`)
      } else if (data.type === 'workorder' || data.nodeType === 'workorder') {
        // 点击工单，显示该工单下的所有任务
        const workorderTasks = data.tasks || []
        this.displayTaskList = workorderTasks
        this.selectedPersonnel = {
          personnelName: `工单 ${data.workorderCode}`
        }
        this.$message.success(`显示工单 [${data.workorderCode}] 的任务（共${workorderTasks.length}条）`)
      } else if (data.type === 'personnel' || data.nodeType === 'personnel') {
        // 点击人员，显示该人员的任务
        const personnelTasks = data.tasks || []
        this.displayTaskList = personnelTasks
        this.selectedPersonnel = {
          personnelName: data.personnelName
        }
        this.selectedPersonnelId = data.personnelId
        this.$message.success(`显示${data.personnelName}的任务（共${personnelTasks.length}条）`)
      } else if (data.type === 'task') {
        // 点击单个任务（详细视图模式）
        if (data.taskDetails) {
          // 显示单个任务
          this.displayTaskList = [data.taskDetails]
          this.selectedPersonnel = {
            personnelName: `${data.personnelName} - ${data.processName || '未知工序'}`
          }
          this.selectedPersonnelId = data.personnelId
          this.$message.success(`显示任务：${data.processName || '未知工序'}`)
        } else if (data.dispatchCode) {
          // 根据派工单号查找任务
          const task = this.allTaskData.find(t => 
            (t.dispatchCode === data.dispatchCode || t.ticketCode === data.dispatchCode)
          )
          if (task) {
            this.displayTaskList = [task]
            this.selectedPersonnel = {
              personnelName: `${data.personnelName} - ${data.processName || '未知工序'}`
            }
            this.selectedPersonnelId = data.personnelId
            this.$message.success(`显示任务：${data.processName || '未知工序'}`)
          } else {
            this.$message.warning('未找到对应的任务数据')
          }
        } else {
          this.$message.warning('任务数据不完整')
        }
      }
    },
    
    // ============= 回收功能相关方法 =============
    
    /**
     * 获取发放/回收按钮文本
     */
    getIssueOrRecallText(row) {
      // 根据状态返回不同的操作文本
      if (this.canRecall(row)) {
        return '发放 回收'
      } else if (row.dispatchStatus === 'RECALLED') {
        return '重新派工'
      } else if (row.dispatchStatus === 'COMPLETED') {
        return '已完成'
      } else {
        return '发放'
      }
    },
    
    /**
     * 处理发放或回收操作
     */
    handleIssueOrRecall(row) {
      // 判断是发放还是回收
      if (this.canRecall(row)) {
        // 显示操作选择
        this.$confirm('请选择操作', '操作选择', {
          distinguishCancelAndClose: true,
          confirmButtonText: '发放',
          cancelButtonText: '回收',
          type: 'info'
        }).then(() => {
          // 选择发放
          this.handleIssue(row)
        }).catch(action => {
          if (action === 'cancel') {
            // 选择回收
            this.handleRecall(row)
          }
        })
      } else if (row.dispatchStatus === 'RECALLED') {
        // 重新派工
        this.$message.info('重新派工功能待实现')
      }
    },
    
    /**
     * 判断工票是否可回收
     */
    canRecall(ticket) {
      const nonRecallableStatus = ['COMPLETED', 'RECALLED', 'CANCELLED']
      return !nonRecallableStatus.includes(ticket.dispatchStatus || ticket.ticketStatus)
    },
    
    /**
     * 处理回收操作
     */
    handleRecall(row) {
      this.currentTicket = { ...row }
      this.recallForm.recallReason = ''
      this.recallDialogVisible = true
    },
    
    /**
     * 确认回收
     */
    async confirmRecall() {
      this.$refs.recallForm.validate(async (valid) => {
        if (!valid) return
        
        // 二次确认（如果有完成数量）
        if (this.currentTicket.completedQuantity > 0) {
          try {
            await this.$confirm(
              `该工票已有完成数量 ${this.currentTicket.completedQuantity}，确定要回收吗？`,
              '重要提示',
              {
                confirmButtonText: '确定回收',
                cancelButtonText: '取消',
                type: 'warning'
              }
            )
          } catch {
            return
          }
        }
        
        this.recallLoading = true
        try {
          // 调用回收API，传递ticketId和dispatchId
          const ticketId = this.currentTicket.ticketId || this.currentTicket.ticket_id
          const dispatchId = this.currentTicket.dispatchId || this.currentTicket.dispatch_id
          
          if (!ticketId) {
            this.$message.error('工票ID不存在，无法回收')
            this.recallLoading = false
            return
          }
          
          const response = await recallWorkTicket({
            ticketId: ticketId,
            dispatchId: dispatchId,
            recallReason: this.recallForm.recallReason
          })
          
          if (response.code === 200) {
            this.$message.success('工票回收成功')
            this.recallDialogVisible = false
            
            // 更新本地数据状态
            const index = this.displayTaskList.findIndex(item => 
              item.dispatchId === this.currentTicket.dispatchId
            )
            if (index !== -1) {
              this.$set(this.displayTaskList[index], 'dispatchStatus', 'RECALLED')
            }
            
            // 更新全部数据
            const allIndex = this.allTaskData.findIndex(item => 
              item.dispatchId === this.currentTicket.dispatchId
            )
            if (allIndex !== -1) {
              this.$set(this.allTaskData[allIndex], 'dispatchStatus', 'RECALLED')
            }
            
            // 刷新甘特图
            if (this.$refs.ganttChart) {
              this.$refs.ganttChart.refreshGantt()
            }
          } else {
            this.$message.error(response.msg || '回收失败')
          }
        } catch (error) {
          this.$message.error('回收操作失败')
          console.error('回收失败:', error)
        } finally {
          this.recallLoading = false
        }
      })
    },
    
    // =================== 按钮显示逻辑 ===================
    
    // 判断是否为已回收状态
    isRecalledStatus(row) {
      const status = row.dispatchStatus || row.ticketStatus
      return status === 'RECALLED' || status === '已回收'
    },
    
    // =================== 工票修改功能 ===================
    
    // 判断是否可以修改工票（现在只在已回收状态下才显示）
    canEditTicket(row) {
      return this.isRecalledStatus(row)
    },
    
    // 判断是否可以删除工票（现在只在已回收状态下才显示）
    canDeleteTicket(row) {
      return this.isRecalledStatus(row)
    },
    
    // 处理修改工票
    handleEditTicket(row) {
      if (!this.canEditTicket(row)) {
        this.$message.warning('只有已回收状态的工票才能修改')
        return
      }
      
      console.log('handleEditTicket - 原始行数据完整结构:', row)
      console.log('handleEditTicket - 行数据所有键:', Object.keys(row))
      console.log('handleEditTicket - 关键字段值:', {
        ticketId: row.ticketId,
        dispatchId: row.dispatchId,
        teamId: row.teamId,
        teamName: row.teamName,
        personnelId: row.personnelId,
        personnelName: row.personnelName,
        workCenterId: row.workCenterId,
        processId: row.processId,
        processName: row.processName,
        machineryId: row.machineryId,
        machineName: row.machineName
      })
      
      // 准备工票数据 - 修正字段映射问题
      const ticketData = {
        ticketId: row.ticketId || row.dispatchId,
        ticketCode: row.ticketCode || row.dispatchCode,
        ticketStatus: row.ticketStatus || row.dispatchStatus,
        taskId: row.taskId,
        taskCode: row.taskCode,
        workOrderCode: row.workorderCode,
        // 修正：如果ID字段为null，尝试通过名称字段推导或设置为null让组件自行处理
        workCenterId: row.workCenterId || null, // 工作中心ID，如果为null会在dialog中处理
        workCenterName: row.workCenterName, // 保留工作中心名称用于匹配和显示
        teamId: row.teamId || null, // 班组ID，如果为null会在dialog中处理  
        teamName: row.teamName, // 保留班组名称用于匹配
        personnelId: row.personnelId,
        personnelName: row.personnelName, // 保留人员名称用于匹配
        phoneNumber: row.personnelPhone || row.phoneNumber,
        itemCode: row.itemCode || row.productCode,
        itemName: row.itemName || row.productName,
        processId: row.processId || null, // 工序ID，如果为null会在dialog中处理
        processName: row.processName, // 保留工序名称用于匹配
        machineryId: row.machineryId || null, // 设备ID，如果为null会在dialog中处理
        machineName: row.machineName, // 保留设备名称用于匹配
        planStartTime: row.planStartTime,
        planEndTime: row.planEndTime,
        planQuantity: row.planQuantity,
        dispatcherName: row.dispatcherName || row.issuerName,
        dispatcherPhone: row.dispatcherPhone,
        dispatchTime: row.dispatchTime || row.issueTime
      }
      
      console.log('准备传递给子组件的ticketData:', ticketData)
      
      // 使用Vue.set确保响应性
      this.$set(this, 'currentEditTicket', ticketData)
      this.editDialogVisible = true
    },
    
    // 处理删除工票
    handleDeleteTicket(row) {
      if (!this.canDeleteTicket(row)) {
        this.$message.warning('只有已回收状态的工票才能删除')
        return
      }
      
      this.$prompt('请输入删除原因：', '确认删除', {
        confirmButtonText: '确定删除',
        cancelButtonText: '取消',
        inputType: 'textarea',
        inputPlaceholder: '请输入删除原因（必填）',
        inputValidator: (value) => {
          if (!value || value.trim().length === 0) {
            return '删除原因不能为空'
          }
          if (value.trim().length > 200) {
            return '删除原因不能超过200个字符'
          }
          return true
        },
        inputErrorMessage: '请输入有效的删除原因'
      }).then(async ({ value }) => {
        try {
          const ticketId = row.ticketId || row.id
          if (!ticketId) {
            throw new Error('无法获取工票ID')
          }
          
          await deleteWorkTicket(ticketId, value.trim())
          this.$message.success(`工票 ${row.ticketCode || row.dispatchCode} 删除成功`)
          
          // 刷新数据
          await this.loadTaskData()
          if (this.$refs.ganttChart) {
            this.$refs.ganttChart.refreshGantt()
          }
        } catch (error) {
          this.$message.error('删除失败: ' + (error.message || '未知错误'))
          console.error('删除工票失败:', error)
        }
      }).catch(() => {
        // 用户取消删除
      })
    },
    
    // 处理修改成功
    handleEditSuccess() {
      this.$message.success('工票修改成功')
      this.editDialogVisible = false
      // 刷新数据
      this.loadTaskData()
      this.$refs.ganttChart.refreshGantt()
    }
  }
}
</script>

<style lang="scss">
.personnel-task-complete-view {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #f5f7fa;
  
  .view-header {
    background: white;
    padding: 12px 20px;
    border-bottom: 1px solid #e4e7ed;
    
    h3 {
      margin: 0;
      font-size: 18px;
      color: #303133;
    }
  }
  
  // 过滤条件区域样式
  .filter-section {
    background: white;
    padding: 16px;
    border-radius: 4px;
    margin-bottom: 10px;
    border: 1px solid #e4e7ed;
    
    .el-form {
      margin: 0;
    }
    
    .el-form-item {
      margin-right: 16px;
      margin-bottom: 8px;
      
      .el-form-item__label {
        font-weight: 500;
        color: #606266;
      }
    }
    
    .el-button {
      margin-left: 8px;
    }
  }

  // 合并视图样式
  .integrated-view-container {
    flex: 1;
    display: flex;
    flex-direction: column;
    padding: 10px;
    overflow: hidden;
    
    .gantt-section {
      flex: 1;
      background: white;
      border-radius: 4px;
      padding: 10px;
      margin-bottom: 10px;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.08);
      overflow: visible;
      min-height: 450px;
      display: flex;
      flex-direction: column;
      
      // 确保甘特图组件填满容器
      :deep(.personnel-gantt-integration) {
        flex: 1;
        height: 100%;
        display: flex;
        flex-direction: column;
        
        .gantt-container {
          flex: 1;
        }
      }
    }
    
    .table-section {
      background: white;
      border-radius: 4px;
      padding: 10px;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.08);
      
      .section-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 10px;
        padding-bottom: 8px;
        border-bottom: 2px solid #409EFF;
        
        .section-title {
          font-size: 14px;
          font-weight: 600;
          color: #303133;
        }
        
        .section-tools {
          display: flex;
          gap: 10px;
          align-items: center;
          
          .el-select {
            width: 150px;
          }
        }
      }
    }
  }
}

// Element UI 样式覆盖
:deep(.el-table) {
  font-size: 13px;
  
  .el-table__header {
    font-weight: 600;
  }
}

:deep(.el-tag) {
  font-size: 12px;
}

// 回收对话框样式
.recall-info {
  padding: 10px;
  
  .el-descriptions {
    margin-bottom: 10px;
  }
  
  .warning-text {
    color: #E6A23C;
    font-weight: bold;
  }
}

.dialog-footer {
  text-align: right;
}

// 已回收行的样式 - 整行变色
.el-table .recalled-row {
  background-color: #fef0f0 !important;
  
  td {
    background-color: #fef0f0 !important;
    color: #909399 !important;
    text-decoration: line-through;
  }
  
  // 状态列不要删除线
  td:nth-last-child(2) span {
    text-decoration: none !important;
  }
  
  // 操作列不要删除线
  td:last-child {
    text-decoration: none !important;
  }
}

// 鼠标悬停效果
.el-table .recalled-row:hover td {
  background-color: #fde2e2 !important;
}

// 处理斑马纹
.el-table--striped .el-table__body tr.recalled-row.el-table__row--striped td {
  background-color: #fef0f0 !important;
}
</style>