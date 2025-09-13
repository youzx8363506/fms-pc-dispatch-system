<template>
  <div class="personnel-dispatch-container">
    <!-- 查询条件区域 -->
    <QueryConditions 
      ref="queryConditions"
      @query="handleTaskQuery" 
      @reset="handleQueryReset"
    />
    
    <!-- 待派工任务列表区域 -->
    <ScheduleTaskList 
      ref="taskList"
      :tasks="scheduleTasks"
      :loading="taskLoading"
      @dispatch="handleDispatchClick"
      @batch-dispatch="handleBatchDispatchClick"
      @tasks-selection-change="handleTasksSelectionChange"
      @task-select="handleTaskSelect"
      @task-detail="handleTaskDetail"
      @refresh="handleTaskRefresh"
    />
    
    <!-- 主要内容区域 - 分为左右两部分 -->
    <div class="main-content-area">
      <!-- 左侧：人员任务区域 -->
      <div class="personnel-area">
        <!-- 人员信息列表 -->
        <PersonnelInfoList 
          ref="personnelList"
          :personnel-list="availablePersonnel"
          :selected-personnel="selectedPersonnel"
          @personnel-click="handlePersonnelClick"
          @personnel-select="handlePersonnelSelect"
          @assign-task="handleAssignTaskClick"
          @show-schedule-detail="handleShowScheduleDetail"
        />
        
        <!-- 人员甘特图 -->
        <PersonnelGanttChart 
          ref="ganttChart"
          :gantt-data="ganttData"
          :personnel-list="selectedPersonnel"
          :loading="ganttLoading"
          @task-click="handleGanttTaskClick"
          @task-dblclick="handleGanttTaskDblClick"
          @date-change="handleDateChange"
          @refresh="handleGanttRefresh"
        />
      </div>
      
      <!-- 右侧：工票详情区域 -->
      <div class="work-ticket-area">
        <!-- 工票列表 -->
        <WorkTicketList 
          ref="ticketList"
          :work-ticket-list="workTickets"
          :total="ticketTotal"
          :loading="ticketLoading"
          @ticket-query="handleTicketQuery"
          @ticket-reset="handleTicketQueryReset"
          @ticket-selection-change="handleTicketSelectionChange"
          @ticket-row-click="handleTicketRowClick"
          @get-ticket-list="handleGetTicketList"
          @dispatch-ticket="handleDispatchTicket"
          @start-ticket="handleStartTicket"
          @complete-ticket="handleCompleteTicket"
          @refresh-data="handleTicketRefresh"
          @export-tickets="handleExportTickets"
        />
      </div>
    </div>
    
    <!-- 原派工对话框（保留） -->
    <DispatchDialog 
      v-if="dispatchDialogVisible"
      :visible.sync="dispatchDialogVisible"
      :dispatch-data="{
        selectedTasks: selectedTasks,
        personnelList: availablePersonnel
      }"
      @confirm-dispatch="handleDispatchConfirm"
    />
    
    <!-- 工时派工对话框（修复双重控制冲突） -->
    <WorkHourDispatchDialog 
      :visible.sync="workHourDispatchDialogVisible"
      :task-info="currentDispatchTask"
      @dispatch-success="handleWorkHourDispatchSuccess"
      @close="handleWorkHourDispatchClose"
      @show-schedule-detail="handleShowScheduleDetail"
    />
    
    <!-- 批量派工对话框 -->
    <BatchDispatchDialog 
      v-if="batchDispatchDialogVisible"
      :visible.sync="batchDispatchDialogVisible"
      :selected-tasks="selectedTasks"
      :personnel-list="availablePersonnel"
      @confirm-batch-dispatch="handleBatchDispatchConfirm"
    />
    
    <!-- 排班详情弹窗 -->
    <ScheduleDetailDialog
      ref="scheduleDetailDialog"
      @edit-dispatch="handleEditDispatch"
    />
    
    <!-- 编辑派工单弹窗 -->
    <EditDispatchDialog
      ref="editDispatchDialog"
      @success="handleEditDispatchSuccess"
    />
    
    <!-- 旧的排班详情弹窗（暂时保留，防止影响其他功能） -->
    <el-dialog 
      v-if="false"
      title="员工排班详情"
      :visible.sync="scheduleDetailDialogVisible"
      width="800px"
      :close-on-click-modal="false"
      append-to-body
    >
      <div v-if="currentPersonnelScheduleDetail" class="schedule-detail-content">
        <!-- 人员基本信息 -->
        <div class="personnel-info-section">
          <h4 class="section-title">
            <i class="el-icon-user"></i>
            人员信息
          </h4>
          <div class="info-grid">
            <div class="info-item">
              <label>员工姓名：</label>
              <span>{{ currentPersonnelScheduleDetail.personnelInfo.personnelName }}</span>
            </div>
            <div class="info-item">
              <label>手机号：</label>
              <span>{{ currentPersonnelScheduleDetail.personnelInfo.phoneNumber || '未填写' }}</span>
            </div>
            <div class="info-item">
              <label>班组：</label>
              <span>{{ currentPersonnelScheduleDetail.personnelInfo.teamName || '未分配' }}</span>
            </div>
            <div class="info-item">
              <label>当前状态：</label>
              <el-tag :type="getStatusType(currentPersonnelScheduleDetail.personnelInfo.personnelStatus)" size="mini">
                {{ getStatusText(currentPersonnelScheduleDetail.personnelInfo.personnelStatus) }}
              </el-tag>
            </div>
          </div>
        </div>
        
        <!-- 当前排班信息 -->
        <div class="current-schedule-section">
          <h4 class="section-title">
            <i class="el-icon-time"></i>
            当前排班状态
          </h4>
          <div class="current-schedule-info">
            <div class="schedule-status">
              <i :class="getScheduleIcon(currentPersonnelScheduleDetail.personnelInfo.scheduleStatus)" 
                 :style="{ color: getScheduleIconColor(currentPersonnelScheduleDetail.personnelInfo.scheduleStatus), fontSize: '18px' }"></i>
              <span class="status-text">{{ getScheduleStatusText(currentPersonnelScheduleDetail.personnelInfo.scheduleStatus) }}</span>
            </div>
            <div class="schedule-display">
              {{ currentPersonnelScheduleDetail.personnelInfo.scheduleDisplay || '无排班安排' }}
            </div>
          </div>
        </div>
        
        <!-- 详细排班数据 -->
        <div class="schedule-data-section">
          <h4 class="section-title">
            <i class="el-icon-date"></i>
            详细排班信息
          </h4>
          <div v-if="currentPersonnelScheduleDetail.scheduleData && currentPersonnelScheduleDetail.scheduleData.length > 0">
            <el-table 
              :data="currentPersonnelScheduleDetail.scheduleData" 
              size="small"
              border
              style="width: 100%"
            >
              <el-table-column prop="theDay" label="日期" width="100" align="center">
                <template slot-scope="scope">
                  <span>{{ scope.row.theDay }}</span>
                </template>
              </el-table-column>
              <el-table-column prop="shiftName" label="班次" width="100" align="center">
                <template slot-scope="scope">
                  <el-tag :type="getShiftTypeColor(scope.row.shiftType)" size="mini">
                    {{ scope.row.shiftName || '未安排' }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="shiftTime" label="班次时间" width="150" align="center">
                <template slot-scope="scope">
                  <span v-if="scope.row.shiftStartTime && scope.row.shiftEndTime">
                    {{ scope.row.shiftStartTime }} - {{ scope.row.shiftEndTime }}
                  </span>
                  <span v-else class="text-muted">无时间安排</span>
                </template>
              </el-table-column>
              <el-table-column prop="teamName" label="班组" width="120" align="center">
                <template slot-scope="scope">
                  <span>{{ scope.row.teamName || '未分配' }}</span>
                </template>
              </el-table-column>
              <el-table-column prop="shiftType" label="排班方式" width="100" align="center">
                <template slot-scope="scope">
                  <span>{{ getShiftTypeText(scope.row.shiftType) }}</span>
                </template>
              </el-table-column>
              <el-table-column prop="calendarType" label="日历类型" width="100" align="center">
                <template slot-scope="scope">
                  <span>{{ scope.row.calendarType || '-' }}</span>
                </template>
              </el-table-column>
              <el-table-column prop="planName" label="计划名称" min-width="120" align="center">
                <template slot-scope="scope">
                  <span>{{ scope.row.planName || '无计划' }}</span>
                </template>
              </el-table-column>
            </el-table>
          </div>
          <div v-else class="no-schedule-data">
            <i class="el-icon-warning-outline"></i>
            <span>暂无详细排班数据</span>
          </div>
        </div>
        
        <!-- 派工历史记录 -->
        <div class="dispatch-history-section">
          <h4 class="section-title">
            <i class="el-icon-time"></i>
            派工历史记录
          </h4>
          <div v-if="currentPersonnelScheduleDetail.dispatchHistory && currentPersonnelScheduleDetail.dispatchHistory.length > 0">
            <el-table 
              :data="currentPersonnelScheduleDetail.dispatchHistory" 
              size="small"
              border
              style="width: 100%"
            >
              <el-table-column prop="taskCode" label="任务编码" width="120" align="center" />
              <el-table-column prop="taskName" label="任务名称" min-width="150" show-overflow-tooltip />
              <el-table-column prop="workorderCode" label="工单编码" width="120" align="center" />
              <el-table-column prop="itemName" label="产品名称" min-width="120" show-overflow-tooltip />
              <el-table-column prop="quantity" label="派工数量" width="80" align="center" />
              <el-table-column prop="planStartTime" label="计划开始时间" width="140" align="center">
                <template slot-scope="scope">
                  <span>{{ parseTime(scope.row.planStartTime, '{y}-{m}-{d} {h}:{i}') }}</span>
                </template>
              </el-table-column>
              <el-table-column prop="planEndTime" label="计划结束时间" width="140" align="center">
                <template slot-scope="scope">
                  <span>{{ parseTime(scope.row.planEndTime, '{y}-{m}-{d} {h}:{i}') }}</span>
                </template>
              </el-table-column>
              <el-table-column prop="dispatchStatus" label="状态" width="80" align="center">
                <template slot-scope="scope">
                  <el-tag :type="getDispatchStatusType(scope.row.dispatchStatus)" size="mini">
                    {{ getDispatchStatusText(scope.row.dispatchStatus) }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="createTime" label="派工时间" width="140" align="center">
                <template slot-scope="scope">
                  <span>{{ parseTime(scope.row.createTime, '{y}-{m}-{d} {h}:{i}') }}</span>
                </template>
              </el-table-column>
            </el-table>
          </div>
          <div v-else class="no-dispatch-history">
            <i class="el-icon-info"></i>
            <span>暂无派工历史记录</span>
          </div>
        </div>
      </div>
      
      <div slot="footer" class="dialog-footer">
        <el-button @click="handleScheduleDetailClose">关闭</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { dispatchLog } from '@/utils/dispatch/monitoringSystem'
import QueryConditions from './components/QueryConditions'
import ScheduleTaskList from './components/ScheduleTaskList'
import PersonnelInfoList from './components/PersonnelInfoList'
import PersonnelGanttChart from './components/PersonnelGanttChart'
import TicketQueryConditions from './components/TicketQueryConditions'
import WorkTicketList from './components/WorkTicketList'
import DispatchDialog from './components/DispatchDialog'
import WorkHourDispatchDialog from './components/WorkHourDispatchDialog'
import BatchDispatchDialog from './components/BatchDispatchDialog'
import ScheduleDetailDialog from './components/ScheduleDetailDialog'
import EditDispatchDialog from './components/EditDispatchDialog'

// API接口导入
import { 
  getProductionScheduleTasks,
  getPersonnelList,
  getPersonnelListWithSchedule,
  getPersonnelScheduleDetail,
  getPersonnelGanttData,
  getWorkTicketList,
  dispatchTasks,
  startWorkTicket,
  completeWorkTicket,
  recallWorkTicket,
  exportWorkTickets
} from '@/api/mes/personnelDispatch'

import { getDispatchHistory } from '@/api/mes/dispatch/personnelDispatch'

export default {
  name: 'PersonnelDispatch',
  components: {
    QueryConditions,
    ScheduleTaskList,
    PersonnelInfoList,
    PersonnelGanttChart,
    TicketQueryConditions,
    WorkTicketList,
    DispatchDialog,
    WorkHourDispatchDialog,
    BatchDispatchDialog,
    ScheduleDetailDialog,
    EditDispatchDialog
  },
  data() {
    return {
      // 工序排产任务数据
      scheduleTasks: [],
      taskLoading: false,
      selectedTask: null,
      selectedTasks: [],
      
      // 人员数据
      availablePersonnel: [],
      selectedPersonnel: [],
      
      // 甘特图数据
      ganttData: [],
      ganttLoading: false,
      dateRange: [],
      
      // 工票数据
      workTickets: [],
      ticketTotal: 0,
      ticketLoading: false,
      selectedTickets: [],
      
      // 派工对话框
      dispatchDialogVisible: false,
      batchDispatchDialogVisible: false,
      workHourDispatchDialogVisible: false,
      currentDispatchTask: null,
      
      // 排班详情弹窗
      scheduleDetailDialogVisible: false,
      currentPersonnelScheduleDetail: null,
      
      // 查询参数
      taskQueryParams: {
        workshopId: null,
        workCenterId: null,
        workorderCode: null,
        workorderName: null,
        productCode: null,
        productName: null,
        processCode: null,
        processName: null
      },
      
      ticketQueryParams: {
        pageNum: 1,
        pageSize: 20,
        orderByColumn: 'create_time',
        isAsc: 'desc'
      }
    }
  },
  
  created() {
    // console.log('[派工编辑] 主组件created - 检查方法定义')
    // console.log('[派工编辑] handleEditDispatch存在:', typeof this.handleEditDispatch)
    // console.log('[派工编辑] 组件名称:', this.$options.name)
    this.initPage()
  },
  
  mounted() {
    // console.log('[派工编辑] 主组件mounted - 检查子组件引用')
    // console.log('[派工编辑] $refs.scheduleDetailDialog:', this.$refs.scheduleDetailDialog)
    // console.log('[派工编辑] $refs.editDispatchDialog:', this.$refs.editDispatchDialog)
    
    // 设置一个定时器延迟检查，确保所有组件都已挂载
    setTimeout(() => {
      if (this.$refs.scheduleDetailDialog) {
        // console.log('[派工编辑] scheduleDetailDialog已挂载')
        // console.log('[派工编辑] scheduleDetailDialog的父组件:', this.$refs.scheduleDetailDialog.$parent === this)
      }
    }, 1000)
  },
  
  methods: {
    /**
     * 页面初始化
     */
    initPage() {
      // 默认加载数据可以为空，等待用户查询
      this.loadDefaultData()
    },
    
    /**
     * 加载默认数据
     */
    loadDefaultData() {
      // 页面加载时自动查询待派工任务
      this.loadScheduleTasks()
      
      // 加载所有可用人员
      this.loadAvailablePersonnel(null)
      
      // 加载工票列表
      this.loadWorkTickets()
    },
    
    /**
     * 处理任务查询
     */
    handleTaskQuery(queryParams) {
      // 修正参数映射：前端传递workCenterId，后端期望workcenterId
      const mappedParams = { ...queryParams }
      if (mappedParams.workCenterId) {
        mappedParams.workcenterId = mappedParams.workCenterId
        delete mappedParams.workCenterId
      }
      
      this.taskQueryParams = mappedParams
      this.loadScheduleTasks()
      
      // 根据查询条件智能加载人员
      // 优先级：工作中心 > 车间 > 全部人员
      if (queryParams.workCenterId) {
        // 指定了工作中心，加载该工作中心的人员
        this.loadAvailablePersonnel(queryParams.workCenterId)
      } else if (queryParams.workshopId) {
        // 只指定了车间，加载整个车间的人员
        this.loadAvailablePersonnel(null)
      } else {
        // 没有指定任何条件，加载所有可用人员
        this.loadAvailablePersonnel(null)
      }
    },
    
    /**
     * 处理查询重置
     */
    handleQueryReset() {
      this.taskQueryParams = {
        workshopId: null,
        workCenterId: null,
        workorderCode: null,
        workorderName: null,
        productCode: null,
        productName: null,
        processCode: null,
        processName: null
      }
      this.scheduleTasks = []
      this.availablePersonnel = []
      this.selectedPersonnel = []
      this.ganttData = []
      this.workTickets = []
      this.ticketTotal = 0
    },
    
    /**
     * 加载工序排产任务
     */
    loadScheduleTasks() {
      this.taskLoading = true
      getProductionScheduleTasks(this.taskQueryParams).then(response => {
        this.scheduleTasks = response.data || []
        this.taskLoading = false
      }).catch(error => {
        dispatchLog.error('加载排产任务失败', error)
        this.taskLoading = false
      })
    },
    
    /**
     * 加载可派工人员（包含排班信息）
     */
    loadAvailablePersonnel(workCenterId) {
      const query = workCenterId ? { workCenterId } : {}
      
      dispatchLog.api('开始加载人员列表', { query, workCenterId })
      
      getPersonnelListWithSchedule(query).then(response => {
        dispatchLog.api('接口返回完整数据', {
          response: response,
          responseData: response.data,
          responseCode: response.data?.code,
          personnelData: response.data?.data
        })
        
        if (response.data && response.data.code === 200) {
          this.availablePersonnel = response.data.data || []
          
          // 🔧 详细输出每个人员的工时相关字段
          dispatchLog.detailedData('人员列表详细数据')
          this.availablePersonnel.forEach((person, index) => {
            dispatchLog.detailedData(`人员 ${index + 1}: ${person.personnelName || person.userName}`, {
              personnelId: person.personnelId,
              userId: person.userId,
              assignedWorkHours: person.assignedWorkHours,
              dispatchedHours: person.dispatchedHours,
              scheduledHours: person.scheduledHours,
              availableWorkHours: person.availableWorkHours,
              dispatchQuantity: person.dispatchQuantity,
              dispatchId: person.dispatchId,
              planStartTime: person.planStartTime,
              planEndTime: person.planEndTime,
              standardTime: person.standardTime,
              standardManualTime: person.standardManualTime,
              standardMachineTime: person.standardMachineTime,
              hasSchedule: person.hasSchedule,
              scheduleDetail: person.scheduleDetail,
              workHours: person.workHours,
              完整对象: person
            })
          })
        } else {
          dispatchLog.warn('主接口返回异常，使用兜底接口')
          // 兜底：使用原有API
          getPersonnelList(query).then(fallbackResponse => {
            dispatchLog.api('兜底接口返回数据', {
              fallbackResponse: fallbackResponse,
              fallbackData: fallbackResponse.data
            })
            this.availablePersonnel = fallbackResponse.data || []
          }).catch(fallbackError => {
            dispatchLog.error('兜底加载人员列表失败', fallbackError)
            this.availablePersonnel = []
          })
        }
        
        // 默认选择前几个人员显示甘特图
        if (this.availablePersonnel.length > 0) {
          this.selectedPersonnel = this.availablePersonnel.slice(0, 5)
          this.loadGanttData()
        }
      }).catch(error => {
        dispatchLog.error('加载人员列表（包含排班信息）失败', error)
        // 发生错误时使用原有API作为兜底
        this.loadAvailablePersonnelFallback(workCenterId)
      })
    },

    /**
     * 兜底方案：使用原有API加载人员列表
     */
    loadAvailablePersonnelFallback(workCenterId) {
      const query = workCenterId ? { workCenterId } : {}
      getPersonnelList(query).then(response => {
        this.availablePersonnel = response.data || []
        // 为每个人员添加排班相关的默认字段
        this.availablePersonnel.forEach(personnel => {
          personnel.hasSchedule = false
          personnel.scheduleDisplay = '无排班'
          personnel.scheduleStatus = 'NO_SCHEDULE'
        })
        
        // 默认选择前几个人员显示甘特图
        if (this.availablePersonnel.length > 0) {
          this.selectedPersonnel = this.availablePersonnel.slice(0, 5)
          this.loadGanttData()
        }
      }).catch(error => {
        dispatchLog.error('兜底加载人员列表失败', error)
        this.availablePersonnel = []
      })
    },
    
    /**
     * 加载甘特图数据
     */
    loadGanttData() {
      if (this.selectedPersonnel.length === 0) return
      
      this.ganttLoading = true
      const personnelIds = this.selectedPersonnel.map(p => p.personnelId)
      const query = {
        personnelIds: personnelIds.join(','),
        startTime: this.dateRange.length > 0 ? this.dateRange[0] : null,
        endTime: this.dateRange.length > 1 ? this.dateRange[1] : null
      }
      
      getPersonnelGanttData(query).then(response => {
        this.ganttData = response.data || []
        this.ganttLoading = false
      }).catch(error => {
        dispatchLog.error('加载甘特图数据失败', error)
        this.ganttLoading = false
      })
    },
    
    /**
     * 加载工票数据
     */
    loadWorkTickets() {
      this.ticketLoading = true
      getWorkTicketList(this.ticketQueryParams).then(response => {
        this.workTickets = response.rows || []
        this.ticketTotal = response.total || 0
        this.ticketLoading = false
      }).catch(error => {
        dispatchLog.error('加载工票列表失败', error)
        this.ticketLoading = false
      })
    },
    
    /**
     * 处理任务刷新
     */
    handleTaskRefresh() {
      this.loadScheduleTasks()
    },
    
    /**
     * 处理任务详情
     */
    handleTaskDetail(task) {
      this.$modal.msgInfo(`查看任务详情: ${task.taskName}`)
    },
    
    /**
     * 处理派工按钮点击
     */
    handleDispatchClick(task) {
      console.log('=== ✅ handleDispatchClick 被调用 ===')
      console.log('任务数据:', task)
      
      // 修复任务信息映射，确保所有字段都有正确的值
      this.currentDispatchTask = {
        // 基础ID字段
        taskId: task.taskId || task.id,
        taskCode: task.taskCode || task.task_code || task.code,
        taskName: task.taskName || task.task_name || task.text || task.name,
        
        // 工单信息
        workorderCode: task.workorderCode || task.workorder_code,
        workorderName: task.workorderName || task.workorder_name,
        workorderId: task.workorderId || task.workorder_id,
        
        // 产品信息
        itemCode: task.itemCode || task.item_code,
        itemName: task.itemName || task.item_name,
        productId: task.productId || task.product_id,
        
        // 数量信息
        quantity: task.quantity || 0,
        totalQuantity: task.totalQuantity || task.quantity || 0,
        remainingQuantity: task.remainingQuantity || task.quantity || 0,
        unitOfMeasure: task.unitOfMeasure || task.unit_of_measure || 'PCS',
        
        // 工作中心/工位信息
        workCenterId: task.workCenterId || task.workstationId || task.workstation_id,
        workCenterName: task.workCenterName || task.workstationName || task.workstation_name,
        workstationId: task.workstationId || task.workstation_id,
        workstationName: task.workstationName || task.workstation_name,
        
        // 工序信息
        processName: task.processName || task.process_name || task.process,
        processId: task.processId || task.process_id,
        
        // 路线信息
        routeId: task.routeId || task.route_id,
        routeCode: task.routeCode || task.route_code,
        
        // 标准工时字段
        processStandardTime: task.processStandardTime || '00:00:00',
        standardManualTime: task.standardManualTime || 0,
        standardMachineTime: task.standardMachineTime || 0,
        dataSource: task.dataSource || '',
        
        // 时间字段
        expectStartTime: task.expectStartTime || task.expect_start_time || task.start_date,
        expectEndTime: task.expectEndTime || task.expect_end_time || task.end_date,
        
        // 状态字段
        status: task.status
      }
      
      console.log('设置 currentDispatchTask:', this.currentDispatchTask)
      console.log('设置 workHourDispatchDialogVisible = true')
      this.workHourDispatchDialogVisible = true
    },
    
    /**
     * 处理批量派工按钮点击
     */
    handleBatchDispatchClick(selectedTasks) {
      this.selectedTasks = selectedTasks
      this.batchDispatchDialogVisible = true
    },
    
    /**
     * 处理任务多选变化
     */
    handleTasksSelectionChange(selectedTasks) {
      // 这里可以做一些选择变化的处理，比如更新UI状态
    },
    
    /**
     * 处理任务选择
     */
    handleTaskSelect(task) {
      this.selectedTask = task
    },
    
    /**
     * 处理人员点击
     */
    handlePersonnelClick(personnel) {
      // 触发人员详情弹窗
      this.$refs.personnelList.handlePersonnelDetail(personnel)
    },
    
    /**
     * 处理人员选择
     */
    handlePersonnelSelect(selectedPersonnel) {
      this.selectedPersonnel = selectedPersonnel
      this.loadGanttData()
    },
    
    /**
     * 处理分配任务点击
     */
    handleAssignTaskClick(personnel) {
      if (this.selectedTask) {
        this.selectedTasks = [this.selectedTask]
        this.dispatchDialogVisible = true
      } else {
        this.$modal.msgWarning('请先选择要派工的任务')
      }
    },
    
    /**
     * 处理甘特图任务点击
     */
    handleGanttTaskClick(taskData) {
      // 处理甘特图任务点击事件
    },
    
    /**
     * 处理甘特图任务双击
     */
    handleGanttTaskDblClick(taskData) {
      this.$modal.msgInfo(`任务详情: ${taskData.text}`)
    },
    
    /**
     * 处理日期范围变化
     */
    handleDateChange(dateRange) {
      this.dateRange = dateRange
      this.loadGanttData()
    },
    
    /**
     * 处理甘特图刷新
     */
    handleGanttRefresh() {
      this.loadGanttData()
    },
    
    /**
     * 处理工票查询
     */
    handleTicketQuery(queryParams) {
      this.ticketQueryParams = { ...this.ticketQueryParams, ...queryParams }
      this.ticketQueryParams.pageNum = 1
      this.loadWorkTickets()
    },
    
    /**
     * 处理工票查询重置
     */
    handleTicketQueryReset() {
      this.ticketQueryParams = {
        pageNum: 1,
        pageSize: 20,
        orderByColumn: 'create_time',
        isAsc: 'desc'
      }
      this.loadWorkTickets()
    },
    
    /**
     * 处理工票选择变化
     */
    handleTicketSelectionChange(selection) {
      this.selectedTickets = selection
    },
    
    /**
     * 处理工票行点击
     */
    handleTicketRowClick(row) {
      // 处理工票行点击事件
    },
    
    /**
     * 处理获取工票列表
     */
    handleGetTicketList(queryParams) {
      this.ticketQueryParams = { ...this.ticketQueryParams, ...queryParams }
      this.loadWorkTickets()
    },
    
    /**
     * 处理派发工票
     */
    handleDispatchTicket(ticket) {
      this.selectedTasks = [{ taskId: ticket.taskId, taskName: ticket.taskName }]
      this.dispatchDialogVisible = true
    },
    
    /**
     * 处理开始工票
     */
    handleStartTicket(ticket) {
      startWorkTicket(ticket.ticketId, {}).then(response => {
        if (response.code === 200) {
          this.$modal.msgSuccess('工票已开始执行')
          this.loadWorkTickets()
          this.loadGanttData()
        }
      }).catch(error => {
        this.$modal.msgError('开始执行失败')
      })
    },
    
    /**
     * 处理完成工票
     */
    handleCompleteTicket(ticket) {
      completeWorkTicket(ticket.ticketId, {}).then(response => {
        if (response.code === 200) {
          this.$modal.msgSuccess('工票已完成')
          this.loadWorkTickets()
          this.loadGanttData()
        }
      }).catch(error => {
        this.$modal.msgError('完成工票失败')
      })
    },
    
    /**
     * 处理工票列表刷新
     */
    handleTicketRefresh() {
      this.loadWorkTickets()
    },
    
    /**
     * 处理导出工票
     */
    handleExportTickets(queryParams) {
      exportWorkTickets(queryParams).then(response => {
        this.download.excel(response, '工票列表.xlsx')
      }).catch(error => {
        this.$modal.msgError('导出失败')
      })
    },
    
    /**
     * 处理派工确认
     */
    handleDispatchConfirm(dispatchParams) {
      // 处理派工参数，确保包含人员电话信息
      dispatchLog.debug('派工参数', dispatchParams)
      
      // 如果有执行人员信息，确保包含电话号码
      if (dispatchParams.executionPersonnel && dispatchParams.executionPersonnel.length > 0) {
        const personnel = dispatchParams.executionPersonnel[0] // 取第一个人员
        if (personnel.phoneNumber) {
          dispatchParams.personnelPhone = personnel.phoneNumber
        }
      }
      
      // 构造API调用参数
      const apiParams = {
        taskId: dispatchParams.taskInfo.taskId,
        personnelId: dispatchParams.executionPersonnel[0]?.personnelId,
        personnelPhone: dispatchParams.personnelPhone,
        planStartTime: dispatchParams.dispatchConfig.executeStartTime,
        planEndTime: dispatchParams.dispatchConfig.executeEndTime,
        dispatchRemark: dispatchParams.dispatchConfig.dispatchRemark,
        priorityLevel: dispatchParams.dispatchConfig.priorityLevel,
        dispatchType: 'MANUAL'
      }
      
      dispatchLog.api('API调用参数', apiParams)
      
      dispatchTasks(apiParams).then(response => {
        if (response.code === 200) {
          this.$modal.msgSuccess('派工成功')
          this.dispatchDialogVisible = false
          
          // 刷新相关数据
          this.loadScheduleTasks()
          this.loadGanttData()
          this.loadWorkTickets()
        } else {
          this.$modal.msgError(response.msg || '派工失败')
        }
      }).catch(error => {
        dispatchLog.error('派工失败', error)
        this.$modal.msgError('派工失败，请重试')
      })
    },
    
    /**
     * 处理批量派工确认
     */
    handleBatchDispatchConfirm(batchDispatchParams) {
      dispatchTasks(batchDispatchParams).then(response => {
        if (response.code === 200) {
          this.$modal.msgSuccess(`批量派工成功，共处理${this.selectedTasks.length}个任务`)
          this.batchDispatchDialogVisible = false
          
          // 刷新相关数据
          this.loadScheduleTasks()
          this.loadGanttData()
          this.loadWorkTickets()
        } else {
          this.$modal.msgError(response.msg || '批量派工失败')
        }
      }).catch(error => {
        this.$modal.msgError('批量派工失败，请重试')
      })
    },
    
    /**
     * 处理工时派工成功
     */
    handleWorkHourDispatchSuccess(result) {
      this.$modal.msgSuccess('工时派工操作完成')
      
      // 刷新相关数据
      this.loadScheduleTasks()
      this.loadGanttData()
      this.loadWorkTickets()
      
      // 🔧 关键修复：刷新人员列表以更新派工状态
      this.loadAvailablePersonnel(this.queryParams.workCenterId)
      
      // 清理当前派工任务
      this.currentDispatchTask = null
    },
    
    /**
     * 处理工时派工对话框关闭
     */
    handleWorkHourDispatchClose() {
      this.workHourDispatchDialogVisible = false
      this.currentDispatchTask = null
    },

    // ======================= 排班详情相关方法 =======================

    /**
     * 处理显示排班详情
     */
    handleShowScheduleDetail(personnel) {
      if (!personnel.personnelId && !personnel.userId) {
        this.$modal.msgWarning('人员信息不完整，无法查看排班详情')
        return
      }
      
      // 使用新的ScheduleDetailDialog组件
      if (this.$refs.scheduleDetailDialog) {
        this.$refs.scheduleDetailDialog.open(personnel)
      } else {
        dispatchLog.error('ScheduleDetailDialog组件未找到')
        this.$message.error('无法打开排班详情对话框')
      }
      return
      
      // 以下是旧代码，暂时保留但不执行
      // 显示加载状态
      const loading = this.$loading({
        lock: true,
        text: '正在加载详情...',
        spinner: 'el-icon-loading',
        background: 'rgba(0, 0, 0, 0.7)'
      })
      
      // 并行获取排班详情和派工历史
      Promise.all([
        getPersonnelScheduleDetail(personnel.personnelId),
        getDispatchHistory(personnel.personnelId, 10) // 获取最近10条派工记录
      ]).then(([scheduleResponse, historyResponse]) => {
        dispatchLog.debug('排班详情响应', scheduleResponse)
        dispatchLog.debug('派工历史响应', historyResponse)
        
        if (scheduleResponse.code === 200) {
          // 后端返回的数据结构是 {code: 200, data: [...], msg: "操作成功"}
          // 需要正确提取data字段中的数组数据
          const scheduleData = Array.isArray(scheduleResponse.data) ? scheduleResponse.data : 
                              (scheduleResponse.data && Array.isArray(scheduleResponse.data.data)) ? scheduleResponse.data.data : []
          
          this.currentPersonnelScheduleDetail = {
            personnelInfo: personnel,
            scheduleData: scheduleData,
            dispatchHistory: historyResponse.code === 200 ? historyResponse.data : []
          }
          
          dispatchLog.debug('处理后的排班数据', this.currentPersonnelScheduleDetail)
          this.scheduleDetailDialogVisible = true
        } else {
          this.$modal.msgError('获取排班详情失败：' + (scheduleResponse.msg || '未知错误'))
        }
      }).catch(error => {
        dispatchLog.error('获取详情失败', error)
        this.$modal.msgError('获取详情失败，请重试')
      }).finally(() => {
        loading.close()
      })
    },

    /**
     * 处理排班详情弹窗关闭
     */
    handleScheduleDetailClose() {
      this.scheduleDetailDialogVisible = false
      this.currentPersonnelScheduleDetail = null
    },

    // ======================= 排班详情弹窗辅助方法 =======================

    /**
     * 获取人员状态类型
     */
    getStatusType(status) {
      const statusMap = {
        'AVAILABLE': 'success',
        'BUSY': 'warning', 
        'OFFLINE': 'info',
        'LEAVE': 'danger'
      }
      return statusMap[status] || 'info'
    },

    /**
     * 获取人员状态文本
     */
    getStatusText(status) {
      const statusMap = {
        'AVAILABLE': '可用',
        'BUSY': '忙碌',
        'OFFLINE': '离线',
        'LEAVE': '请假'
      }
      return statusMap[status] || status
    },
    
    /**
     * 获取派工状态类型
     */
    getDispatchStatusType(status) {
      const statusMap = {
        'PENDING': 'info',
        'IN_PROGRESS': 'primary',
        'COMPLETED': 'success',
        'CANCELLED': 'danger',
        'PAUSED': 'warning'
      }
      return statusMap[status] || 'info'
    },
    
    /**
     * 获取派工状态文本
     */
    getDispatchStatusText(status) {
      const statusMap = {
        'PENDING': '待开始',
        'IN_PROGRESS': '进行中',
        'COMPLETED': '已完成',
        'CANCELLED': '已取消',
        'PAUSED': '已暂停'
      }
      return statusMap[status] || status
    },

    /**
     * 获取排班状态图标
     */
    getScheduleIcon(status) {
      const iconMap = {
        'ON_DUTY': 'el-icon-time',
        'BEFORE_SHIFT': 'el-icon-timer', 
        'AFTER_SHIFT': 'el-icon-alarm-clock',
        'NO_SCHEDULE': 'el-icon-warning-outline'
      }
      return iconMap[status] || 'el-icon-time'
    },

    /**
     * 获取排班状态图标颜色
     */
    getScheduleIconColor(status) {
      const colorMap = {
        'ON_DUTY': '#67c23a',      // 绿色 - 上班中
        'BEFORE_SHIFT': '#409eff', // 蓝色 - 班次开始前
        'AFTER_SHIFT': '#909399',  // 灰色 - 班次结束后
        'NO_SCHEDULE': '#e6a23c'   // 黄色 - 无排班
      }
      return colorMap[status] || '#909399'
    },

    /**
     * 获取排班状态文本描述
     */
    getScheduleStatusText(status) {
      const statusTextMap = {
        'ON_DUTY': '当前正在上班',
        'BEFORE_SHIFT': '班次尚未开始',
        'AFTER_SHIFT': '班次已经结束',
        'NO_SCHEDULE': '无排班安排'
      }
      return statusTextMap[status] || '未知状态'
    },

    /**
     * 获取班次类型颜色
     */
    getShiftTypeColor(shiftType) {
      const colorMap = {
        'SHIFT_TWO': 'primary',    // 二班倒
        'SHIFT_THREE': 'success',  // 三班倒
        'NORMAL': 'info'          // 正常班
      }
      return colorMap[shiftType] || 'info'
    },

    /**
     * 获取班次类型文本
     */
    getShiftTypeText(shiftType) {
      const typeMap = {
        'SHIFT_TWO': '二班倒',
        'SHIFT_THREE': '三班倒',
        'NORMAL': '正常班'
      }
      return typeMap[shiftType] || '未知类型'
    },

    // ======================= 编辑派工功能相关方法 =======================

    /**
     * 处理编辑派工请求
     */
    handleEditDispatch(dispatchData) {
      // console.log('=== [派工编辑] 主组件 - 接收编辑事件 ===')
      // console.log('[派工编辑] handleEditDispatch方法被调用')
      // console.log('[派工编辑] 接收到的派工单数据:', dispatchData)
      // console.log('[派工编辑] 数据完整性检查...')
      
      if (!dispatchData || !dispatchData.dispatchId) {
        dispatchLog.error('数据验证失败: 派工单信息不完整', { dispatchData, dispatchId: dispatchData ? dispatchData.dispatchId : 'undefined' })
        this.$message.error('派工单信息不完整，无法编辑')
        return
      }
      
      // console.log('[派工编辑] 数据验证通过，准备打开编辑对话框')
      // console.log('[派工编辑] 检查编辑对话框组件引用...')
      
      // 打开编辑对话框
      if (this.$refs.editDispatchDialog) {
        dispatchLog.debug('编辑对话框组件找到，调用open方法', dispatchData)
        
        try {
          this.$refs.editDispatchDialog.open(dispatchData)
          dispatchLog.debug('编辑对话框打开成功')
        } catch (error) {
          dispatchLog.error('打开编辑对话框异常', error)
          this.$message.error('打开编辑对话框失败: ' + error.message)
        }
      } else {
        dispatchLog.error('编辑对话框组件未找到', { editDispatchDialog: this.$refs.editDispatchDialog, allRefs: Object.keys(this.$refs) })
        this.$message.error('编辑对话框未找到')
      }
    },

    /**
     * 处理编辑派工成功
     */
    handleEditDispatchSuccess() {
      dispatchLog.debug('编辑派工成功，刷新相关数据')
      
      // 刷新排班详情对话框中的数据
      if (this.$refs.scheduleDetailDialog) {
        this.$refs.scheduleDetailDialog.handleRefresh()
      }
      
      // 刷新甘特图数据
      this.loadGanttData()
      
      // 刷新工票列表
      this.loadWorkTickets()
      
      this.$message.success('派工单编辑成功')
    }
  }
}
</script>

<style lang="scss" scoped>
.personnel-dispatch-container {
  padding: 20px;
  background-color: #f5f5f5;
  min-height: calc(100vh - 84px);
  
  .main-content-area {
    display: flex;
    gap: 20px;
    margin-top: 20px;
    height: calc(100vh - 400px);
    
    .personnel-area {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 20px;
      background: #fff;
      border-radius: 4px;
      padding: 20px;
    }
    
    .work-ticket-area {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 10px;
      background: #fff;
      border-radius: 4px;
      padding: 20px;
    }
  }
}

// 排班详情弹窗样式
.schedule-detail-content {
  .section-title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 16px;
    font-weight: 600;
    color: #303133;
    margin-bottom: 15px;
    padding-bottom: 8px;
    border-bottom: 1px solid #e6ebf5;
    
    i {
      color: #409eff;
      font-size: 18px;
    }
  }
  
  .personnel-info-section {
    margin-bottom: 25px;
    
    .info-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 15px;
      
      .info-item {
        display: flex;
        align-items: center;
        
        label {
          font-weight: 600;
          color: #606266;
          min-width: 80px;
          margin-right: 8px;
        }
        
        span {
          color: #303133;
        }
      }
    }
  }
  
  .current-schedule-section {
    margin-bottom: 25px;
    
    .current-schedule-info {
      background-color: #f8f9fa;
      border-radius: 6px;
      padding: 15px;
      border-left: 4px solid #409eff;
      
      .schedule-status {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 8px;
        
        .status-text {
          font-size: 14px;
          font-weight: 600;
          color: #303133;
        }
      }
      
      .schedule-display {
        font-size: 13px;
        color: #606266;
        padding-left: 26px;
      }
    }
  }
  
  .schedule-data-section {
    .no-schedule-data {
      text-align: center;
      padding: 40px 20px;
      color: #909399;
      
      i {
        font-size: 24px;
        margin-right: 8px;
        color: #e6a23c;
      }
      
      span {
        font-size: 14px;
      }
    }
  }
  
  // 派工历史部分样式
  .dispatch-history-section {
    margin-top: 20px;
    
    .section-title {
      margin: 0 0 15px;
      padding: 10px;
      background-color: #f0f2f5;
      border-left: 3px solid #409eff;
      font-size: 14px;
      color: #303133;
      
      i {
        margin-right: 8px;
        color: #409eff;
      }
    }
    
    .no-dispatch-history {
      text-align: center;
      padding: 40px;
      color: #909399;
      
      i {
        font-size: 32px;
        margin-right: 8px;
        color: #909399;
      }
      
      span {
        font-size: 14px;
      }
    }
  }
}

// 文本辅助类
.text-muted {
  color: #909399;
  font-size: 12px;
}

// 响应式设计
@media (max-width: 1400px) {
  .personnel-dispatch-container {
    .main-content-area {
      flex-direction: column;
      height: auto;
      
      .personnel-area,
      .work-ticket-area {
        flex: none;
        min-height: 400px;
      }
    }
  }
  
  .schedule-detail-content {
    .personnel-info-section {
      .info-grid {
        grid-template-columns: 1fr;
        gap: 10px;
      }
    }
  }
}
</style>