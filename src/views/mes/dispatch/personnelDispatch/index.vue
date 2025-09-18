<template>
  <div class="personnel-dispatch-container">
    <el-tabs v-model="activeTab" @tab-click="handleTabClick" class="custom-tabs">
      <!-- 第一个Tab：待派工任务列表 -->
      <el-tab-pane name="taskList" class="task-list-tab">
        <span slot="label" class="tab-label">
          <i class="el-icon-s-order tab-icon"></i>
          <span class="tab-text">待派工任务列表</span>
          <el-badge :value="scheduleTasks.length" class="task-count-badge" type="primary" v-if="scheduleTasks.length > 0"></el-badge>
        </span>

        <div class="tab-content">
          <!-- 查询条件区域 -->
          <div class="query-section">
            <QueryConditions
              ref="queryConditions"
              @query="handleTaskQuery"
              @reset="handleQueryReset"
            />
          </div>

          <!-- 待派工任务列表区域 -->
          <div class="task-list-section">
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
          </div>
        </div>
      </el-tab-pane>

      <!-- 第二个Tab：人员任务一体化管理 -->
      <el-tab-pane name="personnelManagement" class="personnel-management-tab">
        <span slot="label" class="tab-label">
          <i class="el-icon-s-custom tab-icon"></i>
          <span class="tab-text">人员任务一体化管理</span>
          <el-tag size="mini" type="success" effect="plain" v-if="selectedTask">已选任务</el-tag>
        </span>
        <!-- 人员任务一体化管理区域 - 使用iframe隔离甘特图冲突 -->
        <div class="personnel-task-integrated-area" :class="{ 'fullscreen': isFullscreen }">
          <div class="iframe-header">
            <div class="header-left">
              <div class="header-title">
                <i class="el-icon-s-data header-icon"></i>
                <h3>人员任务一体化管理</h3>
              </div>
              <div class="selected-task-info" v-if="selectedTask">
                <div class="task-info-card">
                  <el-tag type="success" size="small" effect="dark" class="task-tag">
                    <i class="el-icon-check"></i>
                    当前任务: {{ selectedTask.taskCode }}
                  </el-tag>
                  <div class="task-detail">
                    <span class="task-name">{{ selectedTask.taskName }}</span>
                    <span class="task-workorder">工单: {{ selectedTask.workorderCode }}</span>
                  </div>
                </div>
              </div>
              <div class="no-task-selected" v-else>
                <div class="empty-state">
                  <i class="el-icon-warning-outline empty-icon"></i>
                  <el-tag type="warning" size="small" effect="plain" class="empty-tag">
                    请从待派工任务列表中选择任务
                  </el-tag>
                </div>
              </div>
            </div>
            <div class="iframe-actions">
              <el-button
                size="small"
                type="primary"
                icon="el-icon-refresh"
                @click="refreshIframe"
                class="action-btn"
              >
                刷新数据
              </el-button>
              <el-button
                size="small"
                :type="isFullscreen ? 'warning' : 'success'"
                :icon="isFullscreen ? 'el-icon-aim' : 'el-icon-full-screen'"
                @click="toggleFullscreen"
                class="action-btn"
              >
                {{ isFullscreen ? '退出全屏' : '全屏显示' }}
              </el-button>
            </div>
          </div>

          <div class="iframe-container">
            <iframe
              ref="personnelTaskIframe"
              :src="iframeUrl"
              class="personnel-task-iframe"
              frameborder="0"
              scrolling="yes"
              @load="handleIframeLoad"
            ></iframe>

            <!-- 加载状态 -->
            <div v-if="iframeLoading" class="iframe-loading">
              <i class="el-icon-loading"></i>
              <span>正在加载人员任务一体化管理...</span>
            </div>
          </div>
        </div>
      </el-tab-pane>
    </el-tabs>
    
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
    DispatchDialog,
    WorkHourDispatchDialog,
    BatchDispatchDialog,
    ScheduleDetailDialog,
    EditDispatchDialog
  },
  data() {
    return {
      // Tab页管理
      activeTab: 'taskList',

      // 工序排产任务数据
      scheduleTasks: [],
      taskLoading: false,
      selectedTask: null,
      selectedTasks: [],
      lastSentTaskId: null, // 记录上次发送给iframe的任务ID，避免重复发送
      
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
      },

      // 集成任务管理相关 - iframe模式
      showIntegratedTask: false,
      integratedTaskEnabled: false,
      integratedTaskData: null,

      // iframe相关配置
      iframeUrl: '',
      iframeLoading: true,
      isFullscreen: false
    }
  },
  
  created() {
    // console.log('[派工编辑] 主组件created - 检查方法定义')
    // console.log('[派工编辑] handleEditDispatch存在:', typeof this.handleEditDispatch)
    // console.log('[派工编辑] 组件名称:', this.$options.name)

    // 初始化iframe URL
    this.initIframeUrl()

    // 监听来自iframe的消息
    this.setupIframeMessageListener()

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

  beforeDestroy() {
    // 清理iframe消息监听器
    window.removeEventListener('message', this.handleIframeMessage)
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

        // 🔧 修复：优化响应数据处理逻辑，支持多种数据格式
        let personnelData = []

        if (response.data) {
          // 标准格式：{code: 200, data: [...]}
          if (response.data.code === 200) {
            personnelData = response.data.data || []
          }
          // 简化格式：{data: [...]}
          else if (Array.isArray(response.data.data)) {
            personnelData = response.data.data
          }
          // 直接数组格式：[...]
          else if (Array.isArray(response.data)) {
            personnelData = response.data
          }
        }
        // 兼容直接返回数组的情况
        else if (Array.isArray(response)) {
          personnelData = response
        }

        this.availablePersonnel = personnelData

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
      // console.log('=== ✅ handleDispatchClick 被调用 ===')
      // console.log('任务数据:', task)
      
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
      
      // console.log('设置 currentDispatchTask:', this.currentDispatchTask)
      // console.log('设置 workHourDispatchDialogVisible = true')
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
      console.log('🎯 [任务选择] 开始处理任务选择变化')

      // 更新选中的任务
      const previousTask = this.selectedTask
      this.selectedTask = task

      // 检查任务是否真正发生了变化
      const taskChanged = this.isTaskChanged(previousTask, task)

      if (!taskChanged) {
        console.log('📝 [任务选择] 任务未变化，跳过iframe通信')
        return
      }

      console.log('🔄 [任务选择] 检测到任务变化，准备通知iframe')

      // 只有在人员任务管理Tab激活时才发送消息，否则缓存任务信息
      if (this.activeTab === 'personnelManagement' && task && task.taskCode) {
        this.sendTaskToIframe(task)
      } else {
        console.log('📋 [任务选择] 当前不在人员管理Tab，任务信息已缓存')
      }
    },

    /**
     * 检查任务是否发生变化
     */
    isTaskChanged(previousTask, currentTask) {
      // 如果之前没有任务，现在有任务，则是变化
      if (!previousTask && currentTask) return true

      // 如果之前有任务，现在没有任务，则是变化
      if (previousTask && !currentTask) return true

      // 如果都没有任务，则没有变化
      if (!previousTask && !currentTask) return false

      // 比较任务ID是否相同
      return previousTask.taskId !== currentTask.taskId
    },

    /**
     * 发送任务信息到iframe
     */
    sendTaskToIframe(task) {
      if (!task || !task.taskCode) {
        console.warn('⚠️ [任务选择] 任务对象或taskCode为空，无法发送消息')
        return
      }

      // 避免重复发送相同的任务
      if (this.lastSentTaskId === task.taskId) {
        console.log('📝 [任务选择] 相同任务已发送，跳过重复通信')
        return
      }

      // 临时修复：如果所有任务的taskCode都相同，使用taskId作为唯一标识
      const uniqueTaskCode = task.taskCode && task.taskCode !== 'TASK20250013'
        ? task.taskCode
        : `TASK_${task.taskId}_${Date.now().toString().slice(-6)}`

      const messageData = {
        taskCode: uniqueTaskCode,
        taskId: task.taskId,
        taskName: task.taskName,
        workorderCode: task.workorderCode,
        workorder_code: task.workorderCode,
        itemName: task.itemName,
        processName: task.processName,
        timestamp: new Date().getTime()
      }

      console.log('🚀 [任务选择] 发送TASK_SELECTED消息到iframe:', messageData.taskId)
      this.sendMessageToIframe('TASK_SELECTED', messageData)

      // 记录已发送的任务ID
      this.lastSentTaskId = task.taskId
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
    },

    // ======================= 集成任务管理功能相关方法 =======================

    /**
     * 切换集成任务管理显示
     */
    toggleIntegratedTask() {
      this.showIntegratedTask = !this.showIntegratedTask

      if (this.showIntegratedTask) {
        this.loadIntegratedTaskData()
      }
    },

    /**
     * 加载集成任务管理数据
     */
    loadIntegratedTaskData() {
      // 预留给IntegratedTaskManagement组件的数据加载逻辑
      dispatchLog.debug('加载集成任务管理数据')
      // TODO: 实现数据加载逻辑
    },

    /**
     * 处理任务更新
     */
    handleTaskUpdated(taskData) {
      dispatchLog.debug('任务已更新:', taskData)
      // 刷新待派工任务列表
      this.loadScheduleTasks()
    },

    /**
     * 处理人员更新
     */
    handlePersonnelUpdated(personnelData) {
      dispatchLog.debug('人员已更新:', personnelData)
      // 刷新人员相关数据
      this.loadAvailablePersonnel(this.taskQueryParams.workcenterId)
    },

    /**
     * 处理数据刷新请求
     */
    handleDataRefresh() {
      dispatchLog.debug('执行全局数据刷新')
      // 执行全局数据刷新
      this.loadDefaultData()
    },

    /**
     * 处理组件错误
     */
    handleErrorOccurred(error) {
      dispatchLog.error('组件错误:', error)
      this.$message.error('操作失败，请重试')
    },

    // ======================= Tab页相关方法 =======================

    /**
     * 处理Tab页切换 - 优化版本，避免不必要的数据加载
     */
    handleTabClick(tab, event) {
      console.log('🔄 [Tab切换] 切换到:', tab.name)

      // 如果切换到人员任务一体化管理Tab
      if (tab.name === 'personnelManagement') {
        // 确保iframe已初始化
        if (!this.iframeUrl) {
          console.log('🔧 [Tab切换] 初始化iframe URL')
          this.initIframeUrl()
        }

        // 只有在有选中任务且该任务尚未发送给iframe时，才发送消息
        if (this.selectedTask && this.lastSentTaskId !== this.selectedTask.taskId) {
          console.log('📤 [Tab切换] 发送缓存的任务信息到iframe:', this.selectedTask.taskId)
          this.$nextTick(() => {
            this.sendTaskToIframe(this.selectedTask)
          })
        } else if (this.selectedTask) {
          console.log('📋 [Tab切换] 任务信息已发送过，无需重复发送')
        } else {
          console.log('📝 [Tab切换] 当前无选中任务')
        }
      }

      // 记录当前激活的Tab
      this.activeTab = tab.name
    },

    // ======================= iframe相关方法 =======================

    /**
     * 初始化iframe URL
     */
    initIframeUrl() {
      // 构造iframe的URL，指向独立的人员任务一体化管理页面
      const baseUrl = window.location.origin
      const iframePath = '/mes/dispatch/personnel-task-integrated'
      this.iframeUrl = `${baseUrl}${iframePath}`

      dispatchLog.debug('iframe URL初始化完成:', this.iframeUrl)
    },

    /**
     * 设置iframe消息监听器
     */
    setupIframeMessageListener() {
      window.addEventListener('message', this.handleIframeMessage)
    },

    /**
     * 处理来自iframe的消息
     */
    handleIframeMessage(event) {
      // 验证消息来源
      if (event.origin !== window.location.origin) return

      const { type, data, source } = event.data

      // 只处理来自personnelTaskIntegrated的消息
      if (source !== 'personnelTaskIntegrated') return

      dispatchLog.debug('收到iframe消息:', { type, data })

      switch (type) {
        case 'TASK_UPDATED':
          this.handleTaskUpdated(data)
          break
        case 'PERSONNEL_UPDATED':
          this.handlePersonnelUpdated(data)
          break
        case 'DATA_REFRESH_COMPLETED':
          dispatchLog.debug('iframe数据刷新完成')
          break
        case 'ERROR_OCCURRED':
          this.handleErrorOccurred(data.error)
          break
      }
    },

    /**
     * 向iframe发送消息
     */
    sendMessageToIframe(type, data) {
      // console.log('📤 [父窗口] sendMessageToIframe - 开始发送消息')
      // console.log('📤 [父窗口] 消息类型:', type)
      // console.log('📤 [父窗口] 消息数据:', JSON.stringify(data, null, 2))

      if (this.$refs.personnelTaskIframe) {
        if (this.$refs.personnelTaskIframe.contentWindow) {
          const message = {
            type: type,
            data: data
          }

          // console.log('📤 [父窗口] iframe引用存在，contentWindow可用')
          // console.log('📤 [父窗口] 发送完整消息对象:', JSON.stringify(message, null, 2))
          // console.log('📤 [父窗口] 目标域:', window.location.origin)

          this.$refs.personnelTaskIframe.contentWindow.postMessage(message, window.location.origin)

          // console.log('✅ [父窗口] postMessage调用完成')
        } else {
          // console.error('❌ [父窗口] iframe contentWindow不可用')
        }
      } else {
        // console.error('❌ [父窗口] iframe引用不存在')
        // console.log('❌ [父窗口] $refs.personnelTaskIframe:', this.$refs.personnelTaskIframe)
      }
    },

    /**
     * 处理iframe加载完成
     */
    handleIframeLoad() {
      this.iframeLoading = false
      console.log('✅ [iframe加载] iframe加载完成')

      // 发送初始化数据并检查是否需要发送当前选中的任务
      this.$nextTick(() => {
        this.sendMessageToIframe('INITIAL_DATA', {
          timestamp: new Date().getTime()
        })

        // iframe内部的组件会自动处理滚动条显示，无需父组件干预

        // 如果当前在人员管理Tab且有选中的任务，发送给iframe
        if (this.activeTab === 'personnelManagement' && this.selectedTask) {
          console.log('📤 [iframe加载] iframe加载完成，发送当前选中任务:', this.selectedTask.taskId)
          // 重置发送状态，确保任务被发送
          this.lastSentTaskId = null
          setTimeout(() => {
            this.sendTaskToIframe(this.selectedTask)
          }, 500) // 稍微延迟确保iframe完全准备好
        }
      })

      dispatchLog.debug('iframe加载完成')
    },

    /**
     * 刷新iframe - 智能刷新，保持当前任务上下文
     */
    refreshIframe() {
      console.log('🔄 [iframe刷新] 开始刷新iframe数据')

      // 优先使用消息传递方式刷新，保持当前任务状态
      if (this.$refs.personnelTaskIframe && this.$refs.personnelTaskIframe.contentWindow) {
        console.log('📡 [iframe刷新] 通过消息传递刷新数据，保持任务上下文')

        this.sendMessageToIframe('REFRESH_DATA', {
          timestamp: new Date().getTime(),
          keepContext: true,
          selectedTask: this.selectedTask // 确保当前任务上下文被保持
        })

        this.$message.success('数据刷新完成')
      } else {
        // 兜底方案：重新加载iframe，但会重新发送当前选中的任务
        console.warn('⚠️ [iframe刷新] iframe通信失败，使用重新加载方式')
        this.iframeLoading = true

        if (this.$refs.personnelTaskIframe) {
          this.$refs.personnelTaskIframe.src = this.iframeUrl + '?t=' + new Date().getTime()

          // 重新加载后重置发送状态，以便重新发送当前任务
          this.lastSentTaskId = null

          // 等待iframe加载完成后发送当前任务
          if (this.selectedTask) {
            setTimeout(() => {
              console.log('🔄 [iframe刷新] iframe重新加载完成，重新发送当前任务')
              this.sendTaskToIframe(this.selectedTask)
            }, 2000) // 等待2秒确保iframe完全加载
          }
        }

        this.$message.warning('iframe已重新加载，正在恢复任务状态')
      }

      dispatchLog.debug('iframe刷新完成')
    },

    /**
     * 切换全屏显示
     */
    toggleFullscreen() {
      if (this.isFullscreen) {
        // 退出全屏模式
        this.isFullscreen = false
        this.$message.success('已退出全屏模式')

        // 延迟滚动到iframe区域，确保DOM更新完成
        this.$nextTick(() => {
          setTimeout(() => {
            this.scrollToIframe()
          }, 100)
        })
      } else {
        // 进入全屏模式
        this.isFullscreen = true
        this.$message.success('已进入全屏模式')
      }
    },

    /**
     * 滚动到iframe区域
     */
    scrollToIframe() {
      const iframeContainer = this.$el.querySelector('.iframe-container')
      if (iframeContainer) {
        // 使用smooth滚动效果
        iframeContainer.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
          inline: 'nearest'
        })

        // 额外向上调整一些像素，确保iframe完全可见
        setTimeout(() => {
          const currentScrollTop = window.pageYOffset || document.documentElement.scrollTop
          window.scrollTo({
            top: Math.max(0, currentScrollTop - 60), // 向上偏移60px，确保有些边距
            behavior: 'smooth'
          })
        }, 300)
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.personnel-dispatch-container {
  padding: 0;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  min-height: calc(100vh - 60px);

  // 美化的Tab样式
  :deep(.custom-tabs) {
    background: #fff;
    border-radius: 8px;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
    margin: 8px;
    overflow: hidden;

    .el-tabs__header {
      margin: 0;
      border-bottom: none;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      position: relative;

      &::after {
        content: '';
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        height: 1px;
        background: linear-gradient(to right, transparent, rgba(255,255,255,0.3), transparent);
      }

      .el-tabs__nav-wrap {
        padding: 16px 24px 12px;

        .el-tabs__nav-scroll {
          .el-tabs__nav {
            border: none;

            .el-tabs__item {
              height: auto;
              line-height: 1.4;
              padding: 12px 20px;
              font-size: 14px;
              margin-right: 8px;
              border: none;
              border-radius: 8px 8px 0 0;
              background: rgba(255, 255, 255, 0.1);
              color: rgba(255, 255, 255, 0.8);
              transition: all 0.3s ease;
              position: relative;
              backdrop-filter: blur(5px);

              &:hover {
                background: rgba(255, 255, 255, 0.2);
                color: #fff;
                transform: translateY(-2px);
              }

              &.is-active {
                background: #fff;
                color: #667eea;
                font-weight: 600;
                transform: translateY(-2px);
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);

                &::after {
                  content: '';
                  position: absolute;
                  bottom: -1px;
                  left: 0;
                  right: 0;
                  height: 2px;
                  background: linear-gradient(to right, #667eea, #764ba2);
                }
              }

              // Tab标签内容样式
              .tab-label {
                display: flex;
                align-items: center;
                gap: 8px;
                position: relative;

                .tab-icon {
                  font-size: 16px;
                  transition: transform 0.3s ease;
                }

                .tab-text {
                  white-space: nowrap;
                }

                .task-count-badge {
                  :deep(.el-badge__content) {
                    background: #f56c6c;
                    border: 2px solid #fff;
                    animation: pulse 2s infinite;
                  }
                }

                .el-tag {
                  margin-left: 8px;
                  animation: slideIn 0.5s ease;
                }
              }

              &.is-active .tab-icon {
                transform: rotate(360deg);
              }
            }
          }
        }
      }
    }

    .el-tabs__content {
      padding: 0;
      background: #fff;

      .el-tab-pane {
        padding: 0;
        margin: 0;
      }
    }
  }

  // Tab内容区域样式
  .tab-content {
    padding: 20px;

    .query-section {
      margin-bottom: 20px;
      background: #fff;
      border-radius: 8px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
    }

    .task-list-section {
      background: #fff;
      border-radius: 8px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
    }
  }

  // 人员任务一体化管理区域美化
  .personnel-task-integrated-area {
    margin-top: 0; // 完全消除上边距
    min-height: 85vh; // 增加最小高度以利用更多空间
    height: auto;
    background: white;
    border-radius: 2px; // 减小圆角
    overflow: visible; // 修改为visible，允许iframe内部滚动条显示
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04); // 减弱阴影

    .iframe-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      padding: 8px 16px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      box-shadow: 0 1px 4px rgba(102, 126, 234, 0.2);
      min-height: 48px;

      .header-left {
        flex: 1;
        display: flex;
        align-items: center;
        gap: 16px;

        .header-title {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-shrink: 0;

          .header-icon {
            font-size: 16px;
            color: #fff;
          }

          h3 {
            margin: 0;
            color: white;
            font-size: 14px;
            font-weight: 600;
          }
        }

        .selected-task-info {
          flex: 1;
          max-width: 400px;

          .task-info-card {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 6px 12px;
            background: rgba(255, 255, 255, 0.12);
            border-radius: 4px;
            backdrop-filter: blur(10px);

            .task-tag {
              flex-shrink: 0;
              font-size: 11px;
              height: 20px;
              line-height: 18px;

              i {
                margin-right: 2px;
                font-size: 10px;
              }
            }

            .task-detail {
              display: flex;
              align-items: center;
              gap: 8px;
              font-size: 12px;
              min-width: 0;

              .task-name {
                font-weight: 500;
                color: white;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                max-width: 120px;
              }

              .task-workorder {
                color: rgba(255, 255, 255, 0.8);
                white-space: nowrap;
                flex-shrink: 0;
              }
            }
          }
        }

        .no-task-selected {
          .empty-state {
            display: flex;
            align-items: center;
            gap: 6px;

            .empty-icon {
              font-size: 14px;
              color: rgba(255, 255, 255, 0.7);
            }

            .empty-tag {
              background: rgba(255, 255, 255, 0.1);
              border-color: rgba(255, 255, 255, 0.2);
              color: rgba(255, 255, 255, 0.9);
              font-size: 11px;
              height: 20px;
              line-height: 18px;
            }
          }
        }
      }

      .iframe-actions {
        display: flex;
        gap: 6px;
        flex-shrink: 0;

        .action-btn {
          border: 1px solid rgba(255, 255, 255, 0.3);
          background: rgba(255, 255, 255, 0.1);
          color: white;
          padding: 4px 8px;
          font-size: 12px;
          height: 28px;

          &:hover {
            background: rgba(255, 255, 255, 0.2);
            border-color: rgba(255, 255, 255, 0.5);
            transform: translateY(-1px);
          }

          &.el-button--primary {
            background: rgba(64, 158, 255, 0.8);
            border-color: rgba(64, 158, 255, 0.9);

            &:hover {
              background: rgba(64, 158, 255, 1);
            }
          }

          &.el-button--success {
            background: rgba(103, 194, 58, 0.8);
            border-color: rgba(103, 194, 58, 0.9);

            &:hover {
              background: rgba(103, 194, 58, 1);
            }
          }

          &.el-button--warning {
            background: rgba(230, 162, 60, 0.8);
            border-color: rgba(230, 162, 60, 0.9);

            &:hover {
              background: rgba(230, 162, 60, 1);
            }
          }

          i {
            font-size: 12px;
          }
        }
      }
    }

    .iframe-container {
      position: relative;
      min-height: 82vh; // 增加iframe最小高度
      height: auto;
      width: 100%;
      overflow: visible; // 确保iframe内部的滚动条可以显示

      .personnel-task-iframe {
        width: 100%;
        min-height: 82vh; // 增加iframe最小高度
        height: auto;
        border: none;
        background: #f5f5f5;
        transition: opacity 0.3s ease;
      }
    }

    // 全屏模式：整个personnel-task-integrated-area全屏
    &.fullscreen {
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      z-index: 2000;
      background: white;
      margin: 0;

      .iframe-container {
        height: calc(100vh - 50px); // 减去header高度

        .personnel-task-iframe {
          height: calc(100vh - 50px);
        }

        .iframe-loading {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 15px;
          color: #909399;
          font-size: 14px;

          i {
            font-size: 32px;
            animation: rotate 2s linear infinite;
          }

          @keyframes rotate {
            from {
              transform: rotate(0deg);
            }
            to {
              transform: rotate(360deg);
            }
          }
        }
      }
    }

    .iframe-container {
      .iframe-loading {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 15px;
        color: #909399;
        font-size: 14px;

        i {
          font-size: 32px;
          animation: rotate 2s linear infinite;
        }

        @keyframes rotate {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
      }
    }
  }

  // 动画效果
  @keyframes pulse {
    0% {
      transform: scale(1);
    }
    50% {
      transform: scale(1.05);
    }
    100% {
      transform: scale(1);
    }
  }

  @keyframes slideIn {
    0% {
      opacity: 0;
      transform: translateX(20px);
    }
    100% {
      opacity: 1;
      transform: translateX(0);
    }
  }

  @keyframes fadeInUp {
    0% {
      opacity: 0;
      transform: translateY(20px);
    }
    100% {
      opacity: 1;
      transform: translateY(0);
    }
  }

  // iframe容器美化
  .iframe-container {
    .personnel-task-iframe {
      border-radius: 0 0 8px 8px;
      box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.06);
    }
  }

  // 响应式设计
  @media (max-width: 768px) {
    :deep(.custom-tabs) {
      margin: 4px;

      .el-tabs__header {
        .el-tabs__nav-wrap {
          padding: 12px 16px 8px;

          .el-tabs__item {
            padding: 8px 12px;
            font-size: 12px;
            margin-right: 4px;

            .tab-label {
              .tab-text {
                display: none;
              }
            }
          }
        }
      }
    }

    .personnel-task-integrated-area {
      .iframe-header {
        padding: 12px 16px;
        flex-direction: column;
        gap: 12px;

        .header-left {
          width: 100%;
        }

        .iframe-actions {
          flex-direction: row;
          width: 100%;
          justify-content: center;
        }
      }
    }

    .tab-content {
      padding: 12px;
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

// 全局优化，移除各种组件的多余间距
:deep(.el-card) {
  margin: 0 !important;

  .el-card__header {
    padding: 8px 12px !important; // 减少卡片头部内边距
    border-bottom: 1px solid #ebeef5;
  }

  .el-card__body {
    padding: 5px !important; // 减少卡片内容区域内边距
  }
}

:deep(.el-form) {
  margin-bottom: 3px !important; // 减少表单底部间距

  .el-form-item {
    margin-bottom: 6px !important; // 减少表单项间距

    .el-form-item__label {
      padding: 0 8px 0 0 !important; // 减少标签右边距
      line-height: 28px !important; // 调整行高
    }

    .el-form-item__content {
      line-height: 28px !important; // 调整行高
    }
  }
}

:deep(.el-table) {
  margin: 0 !important;

  th, td {
    padding: 6px 8px !important; // 减少表格单元格内边距
  }

  .el-table__header {
    th {
      padding: 4px 8px !important; // 减少表头内边距
    }
  }
}

:deep(.el-pagination) {
  padding: 5px 0 !important; // 减少分页器内边距
  margin: 0 !important;
}

:deep(.el-button) {
  padding: 5px 10px !important; // 减少按钮内边距
  font-size: 12px !important; // 减小按钮字体

  &.el-button--small {
    padding: 3px 8px !important; // 小按钮更紧凑
    font-size: 11px !important;
  }
}

// 响应式设计
@media (min-width: 1400px) {
  .personnel-dispatch-container {
    .personnel-task-integrated-area {
      min-height: 90vh; // 大屏幕下使用更多空间
    }
  }
}

@media (max-width: 1400px) {
  .personnel-dispatch-container {
    .personnel-task-integrated-area {
      padding: 15px;
      min-height: 75vh;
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

@media (max-width: 768px) {
  .personnel-dispatch-container {
    padding: 10px;

    .personnel-task-integrated-area {
      margin-top: 10px;
      padding: 15px;
      min-height: 70vh;
      border-radius: 2px;
    }
  }
}
</style>