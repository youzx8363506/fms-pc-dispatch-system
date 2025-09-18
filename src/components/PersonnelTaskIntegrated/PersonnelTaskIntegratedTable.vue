<template>
  <div class="personnel-task-integrated-table">
    <!-- 标题区域 -->
    <div class="section-header">
      <h3>人员任务</h3>
      <div class="header-controls">
        <el-button 
          type="primary" 
          size="small" 
          icon="el-icon-refresh"
          @click="refreshData"
          :loading="loading">
          刷新
        </el-button>
      </div>
    </div>

    <!-- 人员任务一体化表格 -->
    <div class="integrated-table-container" v-loading="loading">
      <!-- 时间范围控制器 -->
      <div class="gantt-controls">
        <div class="control-row">
          <div class="current-date">{{ currentDateRange }}</div>
          <div class="time-range-selector">
            <el-radio-group v-model="timeRangeMode" @change="onTimeRangeModeChange" size="mini">
              <el-radio-button label="today">今天</el-radio-button>
              <el-radio-button label="week">本周</el-radio-button>
              <el-radio-button label="month">本月</el-radio-button>
              <el-radio-button label="all">全部</el-radio-button>
            </el-radio-group>
          </div>
          <div class="date-navigation" v-if="timeRangeMode !== 'all'">
            <el-button size="mini" icon="el-icon-arrow-left" @click="previousPeriod"></el-button>
            <el-button size="mini" @click="goToCurrentPeriod">当前</el-button>
            <el-button size="mini" icon="el-icon-arrow-right" @click="nextPeriod"></el-button>
          </div>
        </div>
      </div>
      
      <!-- 人员任务甘特图 - 包含人员信息的完整甘特图 -->
      <div class="gantt-container">
        <PersonnelGanttChart 
          ref="personnelGantt"
          :tasks="ganttTasks"
          :loading="loading"
          @dispatch-task="handleGanttDispatch"
        />
      </div>
    </div>

    <!-- 任务详情区域（下方表格） -->
    <div class="task-details-area">
      <div class="details-header">
        <h4>任务详情</h4>
        <div class="search-controls">
          <el-input
            v-model="searchParams.taskCode"
            placeholder="任务编号"
            size="small"
            style="width: 120px;"
            clearable
          />
          <el-input
            v-model="searchParams.taskName"
            placeholder="任务名称"
            size="small"
            style="width: 120px;"
            clearable
          />
          <el-button type="primary" size="small" @click="searchTasks">搜索</el-button>
          <el-button size="small" @click="resetSearch">重置</el-button>
        </div>
      </div>

      <!-- 批量操作按钮区域 -->
      <div class="batch-operations" v-if="selectedTasks.length > 0">
        <el-alert
          :title="`已选择 ${selectedTasks.length} 个任务`"
          type="info"
          :closable="false"
          style="margin-bottom: 10px;"
        >
          <template slot="default">
            <div class="batch-buttons">
              <el-button 
                type="primary" 
                size="small" 
                icon="el-icon-s-promotion"
                @click="openBatchDispatchDialog"
                :disabled="!canBatchDispatch"
              >
                批量派工
              </el-button>
              <el-button 
                type="success" 
                size="small" 
                icon="el-icon-document"
                @click="batchIssue"
                :disabled="!canBatchIssue"
              >
                批量发放
              </el-button>
              <el-button 
                type="warning" 
                size="small" 
                icon="el-icon-refresh-left"
                @click="batchRecover"
                :disabled="!canBatchRecover"
              >
                批量回收
              </el-button>
              <el-button 
                type="info" 
                size="small" 
                icon="el-icon-check"
                @click="openBatchConfirmDialog"
                :disabled="!canBatchConfirm"
              >
                批量派工确认
              </el-button>
              <el-button 
                size="small" 
                @click="clearSelection"
              >
                清空选择
              </el-button>
            </div>
          </template>
        </el-alert>
      </div>

      <!-- 任务详情表格 -->
      <el-table
        ref="taskTable"
        :data="taskDetailsList"
        border
        size="small"
        height="300"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column prop="taskCode" label="工票编号" width="140" />
        <el-table-column prop="startTime" label="开始时间" width="100" />
        <el-table-column prop="endTime" label="结束时间" width="100" />
        <el-table-column prop="planQuantity" label="排产数量" width="80" />
        <el-table-column prop="priority" label="优先级" width="70" />
        <el-table-column prop="issueTime" label="发票时间" width="140" />
        <el-table-column prop="issuer" label="发票人" width="80" />
        <el-table-column prop="machineName" label="设备" width="100" />
        <el-table-column prop="workorderCode" label="工单编号" width="120" />
        <el-table-column prop="workorderName" label="工单名称" width="120" />
        <el-table-column prop="productName" label="产品" width="100" />
        <el-table-column prop="processName" label="工序" width="100" />
        <el-table-column prop="teamName" label="班组" width="100" />
        <el-table-column prop="personnelName" label="员工姓名" width="100" />
        <el-table-column prop="status" label="标识" width="80">
          <template slot-scope="{ row }">
            <el-tag :type="getStatusTagType(row.status)">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="160" fixed="right">
          <template slot-scope="{ row }">
            <el-button type="text" size="mini" @click="editTask(row)">修改</el-button>
            <el-button type="text" size="mini" @click="deleteTask(row)">删除</el-button>
            <el-button type="text" size="mini" @click="issueTask(row)">发放</el-button>
            <el-button type="text" size="mini" @click="recoverTask(row)">回收</el-button>
            <el-button type="text" size="mini" @click="reportWork(row)">报工</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 批量派工对话框 -->
    <el-dialog
      title="批量派工"
      :visible.sync="batchDispatchDialogVisible"
      width="80%"
      :close-on-click-modal="false"
      @close="closeBatchDispatchDialog"
    >
      <div class="batch-dispatch-content">
        <div class="selected-tasks-info">
          <el-alert
            :title="`准备为 ${selectedTasks.length} 个任务进行批量派工`"
            type="info"
            :closable="false"
            style="margin-bottom: 15px;"
          />
          
          <!-- 选中任务列表 -->
          <el-collapse v-model="activeCollapse" style="margin-bottom: 15px;">
            <el-collapse-item title="查看选中的任务" name="selectedTasks">
              <el-table :data="selectedTasks" size="mini" max-height="200">
                <el-table-column prop="taskCode" label="工票编号" width="120" />
                <el-table-column prop="workorderCode" label="工单编号" width="120" />
                <el-table-column prop="productName" label="产品" width="100" />
                <el-table-column prop="processName" label="工序" width="100" />
                <el-table-column prop="planQuantity" label="数量" width="80" />
                <el-table-column prop="status" label="状态" width="80">
                  <template slot-scope="{ row }">
                    <el-tag :type="getStatusTagType(row.status)" size="mini">
                      {{ getStatusText(row.status) }}
                    </el-tag>
                  </template>
                </el-table-column>
              </el-table>
            </el-collapse-item>
          </el-collapse>
        </div>

        <!-- 批量派工表单 -->
        <el-form
          ref="batchDispatchForm"
          :model="batchDispatchForm"
          :rules="batchDispatchRules"
          label-width="120px"
          size="small"
        >
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="工作中心" prop="workCenterId">
                <el-select
                  v-model="batchDispatchForm.workCenterId"
                  placeholder="请选择工作中心"
                  style="width: 100%;"
                  @change="onWorkCenterChange"
                >
                  <el-option
                    v-for="center in workCenterList"
                    :key="center.workCenterId"
                    :label="center.workCenterName"
                    :value="center.workCenterId"
                  />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="班组" prop="teamId">
                <el-select
                  v-model="batchDispatchForm.teamId"
                  placeholder="请选择班组"
                  style="width: 100%;"
                  @change="onTeamChange"
                >
                  <el-option
                    v-for="team in teamList"
                    :key="team.teamId"
                    :label="team.teamName"
                    :value="team.teamId"
                  />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>
          
          <el-form-item label="人员选择" prop="personnelIds">
            <el-transfer
              v-model="batchDispatchForm.personnelIds"
              :data="personnelTransferData"
              :titles="['可选人员', '已选人员']"
              :props="{
                key: 'personnelId',
                label: 'displayName',
                disabled: 'disabled'
              }"
              style="text-align: left; display: inline-block"
            />
          </el-form-item>
          
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="计划开始时间" prop="planStartTime">
                <el-date-picker
                  v-model="batchDispatchForm.planStartTime"
                  type="datetime"
                  placeholder="选择开始时间"
                  style="width: 100%;"
                  format="yyyy-MM-dd HH:mm:ss"
                  value-format="yyyy-MM-dd HH:mm:ss"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="计划结束时间" prop="planEndTime">
                <el-date-picker
                  v-model="batchDispatchForm.planEndTime"
                  type="datetime"
                  placeholder="选择结束时间"
                  style="width: 100%;"
                  format="yyyy-MM-dd HH:mm:ss"
                  value-format="yyyy-MM-dd HH:mm:ss"
                />
              </el-form-item>
            </el-col>
          </el-row>
          
          <el-form-item label="设备选择">
            <el-select
              v-model="batchDispatchForm.machineryId"
              placeholder="请选择设备（可选）"
              style="width: 100%;"
              clearable
            >
              <el-option
                v-for="machine in equipmentList"
                :key="machine.machineryId"
                :label="machine.machineName"
                :value="machine.machineryId"
              />
            </el-select>
          </el-form-item>
          
          <el-form-item label="派工备注">
            <el-input
              v-model="batchDispatchForm.dispatchRemark"
              type="textarea"
              :rows="3"
              placeholder="请输入批量派工备注信息"
              maxlength="200"
              show-word-limit
            />
          </el-form-item>
        </el-form>
      </div>

      <div slot="footer" class="dialog-footer">
        <el-button @click="closeBatchDispatchDialog">取消</el-button>
        <el-button
          type="primary"
          @click="confirmBatchDispatch"
          :loading="batchDispatchLoading"
        >
          确认批量派工
        </el-button>
      </div>
    </el-dialog>

    <!-- 批量派工确认对话框 -->
    <el-dialog
      title="批量派工确认"
      :visible.sync="batchConfirmDialogVisible"
      width="70%"
      :close-on-click-modal="false"
      @close="closeBatchConfirmDialog"
    >
      <div class="batch-confirm-content">
        <div class="selected-tasks-info">
          <el-alert
            :title="`准备确认 ${selectedTasks.length} 个派工任务`"
            type="warning"
            :closable="false"
            style="margin-bottom: 15px;"
          />
          
          <!-- 选中任务列表 -->
          <el-collapse v-model="activeConfirmCollapse" style="margin-bottom: 15px;">
            <el-collapse-item title="查看待确认的任务" name="selectedTasks">
              <el-table :data="selectedTasks" size="mini" max-height="200">
                <el-table-column prop="taskCode" label="工票编号" width="120" />
                <el-table-column prop="workorderCode" label="工单编号" width="120" />
                <el-table-column prop="productName" label="产品" width="100" />
                <el-table-column prop="processName" label="工序" width="100" />
                <el-table-column prop="planQuantity" label="计划数量" width="80" />
                <el-table-column prop="personnelName" label="执行人员" width="100" />
                <el-table-column prop="status" label="状态" width="80">
                  <template slot-scope="{ row }">
                    <el-tag :type="getStatusTagType(row.status)" size="mini">
                      {{ getStatusText(row.status) }}
                    </el-tag>
                  </template>
                </el-table-column>
              </el-table>
            </el-collapse-item>
          </el-collapse>
        </div>

        <!-- 批量确认表单 -->
        <el-form
          ref="batchConfirmForm"
          :model="batchConfirmForm"
          :rules="batchConfirmRules"
          label-width="120px"
          size="small"
        >
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="确认数量" prop="confirmQuantity">
                <el-input-number
                  v-model="batchConfirmForm.confirmQuantity"
                  :min="0.001"
                  :step="1"
                  :precision="3"
                  controls-position="right"
                  style="width: 100%;"
                  placeholder="请输入确认数量"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="数量操作">
                <el-button-group>
                  <el-button size="mini" @click="setConfirmQuantityFromSelected">按选中任务总量</el-button>
                  <el-button size="mini" @click="setConfirmQuantityAverage">按任务平均分配</el-button>
                </el-button-group>
              </el-form-item>
            </el-col>
          </el-row>
          
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="计划开始时间" prop="planStartTime">
                <el-date-picker
                  v-model="batchConfirmForm.planStartTime"
                  type="datetime"
                  placeholder="选择开始时间"
                  style="width: 100%;"
                  format="yyyy-MM-dd HH:mm:ss"
                  value-format="yyyy-MM-dd HH:mm:ss"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="计划结束时间" prop="planEndTime">
                <el-date-picker
                  v-model="batchConfirmForm.planEndTime"
                  type="datetime"
                  placeholder="选择结束时间"
                  style="width: 100%;"
                  format="yyyy-MM-dd HH:mm:ss"
                  value-format="yyyy-MM-dd HH:mm:ss"
                />
              </el-form-item>
            </el-col>
          </el-row>
          
          <el-form-item label="确认备注">
            <el-input
              v-model="batchConfirmForm.dispatchRemark"
              type="textarea"
              :rows="3"
              placeholder="请输入批量确认备注信息"
              maxlength="200"
              show-word-limit
            />
          </el-form-item>
        </el-form>
      </div>

      <div slot="footer" class="dialog-footer">
        <el-button @click="closeBatchConfirmDialog">取消</el-button>
        <el-button
          type="primary"
          @click="confirmBatchConfirm"
          :loading="batchConfirmLoading"
        >
          确认批量派工确认
        </el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import PersonnelGanttChart from '@/views/mes/dispatch/personnelDispatch/components/PersonnelGanttChart.vue'
import { 
  getPersonnelList, 
  getPersonnelTaskGanttData, 
  getWorkTicketsByTaskCode,
  batchCreatePersonnelDispatch,
  batchIssueWorkTickets,
  batchRecallWorkTickets,
  batchConfirmDispatch,
  getWorkCenterList,
  getTeamsByWorkCenter,
  getPersonnelByTeamId,
  getAvailableEquipment
} from '@/api/mes/dispatch/personnelTaskIntegration'

export default {
  name: 'PersonnelTaskIntegratedTable',
  
  components: {
    PersonnelGanttChart
  },
  
  props: {
    // 接收上层传入的数据
    externalData: {
      type: Object,
      default: () => ({})
    },
    // 任务编号，用于加载特定任务的数据
    taskCode: {
      type: String,
      default: ''
    }
  },
  
  data() {
    return {
      loading: false,
      
      // 缓存的日期对象 - 防止甘特图持续刷新
      cachedDates: {
        today: null,
        yesterday: null,
        tomorrow: null
      },
      
      // 人员数据
      personnelList: [],
      selectedPersonnelIds: [],
      
      // 任务数据
      tasksList: [],
      taskDetailsList: [],
      
      // 甘特图配置
      timeColumns: [], // 所有时间列
      dateGroups: [], // 日期分组数据
      currentDate: '', // 当前显示的日期
      selectedDate: new Date(), // 选择的日期对象
      
      // 甘特图组件数据
      ganttTasks: {
        data: [],
        links: []
      },
      
      // 时间范围模式
      timeRangeMode: 'today', // today, week, month, all
      currentDateRange: '', // 当前时间范围显示文本
      dateRangeStart: null, // 时间范围开始日期
      dateRangeEnd: null, // 时间范围结束日期
      
      // 搜索参数
      searchParams: {
        taskCode: '',
        taskName: ''
      },
      
      // 批量操作相关
      selectedTasks: [], // 选中的任务列表
      batchDispatchDialogVisible: false, // 批量派工对话框显示状态
      batchDispatchLoading: false, // 批量派工加载状态
      activeCollapse: [], // 折叠面板激活状态
      
      // 批量派工确认相关
      batchConfirmDialogVisible: false, // 批量派工确认对话框显示状态
      batchConfirmLoading: false, // 批量派工确认加载状态
      activeConfirmCollapse: [], // 确认对话框折叠面板激活状态
      
      // 批量派工表单数据
      batchDispatchForm: {
        workCenterId: null,
        teamId: null,
        personnelIds: [],
        planStartTime: '',
        planEndTime: '',
        machineryId: null,
        dispatchRemark: ''
      },
      
      // 批量派工表单验证规则
      batchDispatchRules: {
        workCenterId: [
          { required: true, message: '请选择工作中心', trigger: 'change' }
        ],
        teamId: [
          { required: true, message: '请选择班组', trigger: 'change' }
        ],
        personnelIds: [
          { required: true, message: '请至少选择一个人员', trigger: 'change' }
        ],
        planStartTime: [
          { required: true, message: '请选择计划开始时间', trigger: 'change' }
        ],
        planEndTime: [
          { required: true, message: '请选择计划结束时间', trigger: 'change' }
        ]
      },
      
      // 下拉选项数据
      workCenterList: [],
      teamList: [],
      personnelTransferData: [],
      equipmentList: [],
      
      // 批量派工确认表单数据
      batchConfirmForm: {
        confirmQuantity: null,
        planStartTime: '',
        planEndTime: '',
        dispatchRemark: ''
      },
      
      // 批量派工确认表单验证规则
      batchConfirmRules: {
        confirmQuantity: [
          { required: true, message: '请输入确认数量', trigger: 'blur' },
          { 
            validator: (rule, value, callback) => {
              if (value === null || value === undefined || value <= 0) {
                callback(new Error('确认数量必须大于0'));
              } else {
                callback();
              }
            }, 
            trigger: 'blur' 
          }
        ],
        planStartTime: [
          { required: true, message: '请选择计划开始时间', trigger: 'change' }
        ],
        planEndTime: [
          { required: true, message: '请选择计划结束时间', trigger: 'change' }
        ]
      }
    }
  },
  
  computed: {
    // 是否可以批量派工
    canBatchDispatch() {
      return this.selectedTasks.length > 0 && 
             this.selectedTasks.every(task => 
               ['PENDING', 'NOT_ISSUED'].includes(task.status)
             )
    },
    
    // 是否可以批量发放
    canBatchIssue() {
      return this.selectedTasks.length > 0 && 
             this.selectedTasks.every(task => 
               ['DISPATCHED', 'RECOVERED'].includes(task.status)
             )
    },
    
    // 是否可以批量回收
    canBatchRecover() {
      return this.selectedTasks.length > 0 && 
             this.selectedTasks.every(task => 
               ['ISSUED', 'IN_PROGRESS'].includes(task.status)
             )
    },
    
    // 是否可以批量派工确认
    canBatchConfirm() {
      return this.selectedTasks.length > 0 && 
             this.selectedTasks.every(task => 
               ['DISPATCHED', 'PENDING'].includes(task.status)
             )
    }
  },
  
  mounted() {
    // 使用nextTick确保DOM完全渲染后再初始化
    this.$nextTick(() => {
      this.initTimeRange()
      // 延迟初始化数据，避免与甘特图初始化冲突
      setTimeout(() => {
        this.initData()
      }, 100)
    })
  },
  
  methods: {
    /**
     * 发送状态消息到父组件
     */
    emitStatusMessage(text, type = 'info', autoRemoveDelay = 5000) {
      this.$emit('status-message', {
        text: text,
        type: type,
        timestamp: new Date(),
        autoRemove: autoRemoveDelay > 0
      })
    },

    /**
     * 高性能数据初始化方法
     */
    async initData() {
      // 防止重复加载
      if (this.loading) {
        return
      }

      this.loading = true
      try {
        // 并行加载数据以提升性能
        await Promise.all([
          this.loadPersonnelData(),
          this.loadTasksData()
        ])

        // 使用nextTick确保DOM更新后再初始化时间轴
        this.$nextTick(() => {
          this.initTimeColumns()
        })

      } catch (error) {
        // console.error('数据加载失败:', error)
        this.emitStatusMessage('数据加载失败：' + error.message, 'error')
      } finally {
        this.loading = false
      }
    },
    
    /**
     * 加载人员数据
     */
    async loadPersonnelData() {
      try {
        // 调用真实API获取人员数据
        const response = await getPersonnelList({})
        if (response.code === 200 && response.rows) {
          this.personnelList = response.rows.map(personnel => ({
            personnelId: personnel.personnelId,
            teamId: personnel.teamId,
            teamName: personnel.teamName,
            personnelName: personnel.personnelName,
            phoneNumber: personnel.phoneNumber
          }))
          // console.log('已加载真实人员数据:', this.personnelList)
        } else {
          // console.error('获取人员数据失败:', response.msg)
          this.personnelList = []
        }
      } catch (error) {
        // console.error('加载人员数据异常:', error)
        this.personnelList = []
      }
    },
    
    /**
     * 初始化缓存的日期对象 - 防止甘特图持续刷新
     */
    initCachedDates() {
      if (!this.cachedDates.today) {
        const today = new Date()
        const yesterday = new Date(today)
        yesterday.setDate(yesterday.getDate() - 1)
        const tomorrow = new Date(today)
        tomorrow.setDate(tomorrow.getDate() + 1)
        
        // 使用Object.freeze冻结日期对象，防止意外修改
        this.cachedDates.today = Object.freeze(today)
        this.cachedDates.yesterday = Object.freeze(yesterday)
        this.cachedDates.tomorrow = Object.freeze(tomorrow)
      }
    },
    
    /**
     * 加载任务数据
     */
    async loadTasksData() {
      try {
        // 使用缓存的日期对象，避免每次创建新对象导致甘特图刷新
        this.initCachedDates()
        
        // 构建查询参数
        const query = {
          startDate: this.formatDate(this.cachedDates.yesterday),
          endDate: this.formatDate(this.cachedDates.tomorrow)
        }
        
        // 使用真实的工票接口获取数据
        if (!this.taskCode) {
          // console.warn('PersonnelTaskIntegratedTable: 未提供taskCode，跳过数据加载')
          return
        }
        const response = await getWorkTicketsByTaskCode(this.taskCode)
        if (response.code === 200 && response.data) {
          this.tasksList = response.data.map(task => ({
            taskId: task.taskId,
            taskCode: task.taskCode || task.ticketCode,
            taskName: task.taskName,
            personnelId: task.personnelId,
            taskDate: this.formatDate(new Date(task.planStartTime)),
            startTime: task.planStartTime ? new Date(task.planStartTime).toTimeString().slice(0, 5) : '',
            endTime: task.planEndTime ? new Date(task.planEndTime).toTimeString().slice(0, 5) : '',
            planQuantity: task.planQuantity,
            priority: task.urgentFlag === 'Y' ? '**' : '*',
            issueTime: task.issueTime || task.createTime,
            issuer: task.issuerName || task.createBy,
            machineName: task.machineName,
            workorderCode: task.workorderCode,
            workorderName: task.workorderName,
            productName: task.productName || task.itemName,
            processName: task.processName,
            teamName: task.teamName,
            personnelName: task.personnelName,
            status: task.dispatchStatus || task.ticketStatus
          }))
          // console.log('已加载真实任务数据:', this.tasksList)
        } else {
          // console.error('获取任务数据失败:', response.msg)
          this.tasksList = []
        }

        // 初始化详情列表
        this.taskDetailsList = [...this.tasksList]
      } catch (error) {
        // console.error('加载任务数据异常:', error)
        this.tasksList = []
        this.taskDetailsList = []
      }
    },
    
    /**
     * 初始化时间轴 - 转换为甘特图数据格式
     */
    initTimeColumns() {
      // 根据时间范围筛选工票数据
      const filteredTasks = this.getFilteredTasksByDateRange()
      
      if (filteredTasks.length === 0) {
        // 只在数据真正改变时更新
        if (this.ganttTasks.data && this.ganttTasks.data.length > 0) {
          this.ganttTasks = { data: [], links: [] }
        }
        return
      }
      
      // 转换为甘特图数据格式
      this.convertToGanttData(filteredTasks)
    },
    
    /**
     * 转换为甘特图数据格式 - 人员任务显示
     */
    convertToGanttData(tasks) {
      const ganttData = {
        data: [],
        links: []
      }
      
      // 直接转换任务数据，重点显示人员信息
      tasks.forEach((task, index) => {
        const startDate = new Date(`${task.taskDate} ${task.startTime}`)
        const endDate = new Date(`${task.taskDate} ${task.endTime}`)
        const duration = Math.ceil((endDate - startDate) / (1000 * 60 * 60)) // 小时为单位
        
        // 根据personnelId查找人员信息获取手机号
        const personnel = this.personnelList.find(p => p.personnelId === task.personnelId)
        const phoneNumber = personnel ? personnel.phoneNumber : ''
        
        ganttData.data.push({
          id: task.taskId,
          text: task.taskName,
          start_date: this.formatDateForGantt(startDate),
          duration: Math.max(1, duration), // 最少1小时
          progress: this.getTaskProgress(task.status),
          
          // 人员相关字段 - 直接使用字段名，在甘特图内显示
          teamName: task.teamName,
          personnelName: task.personnelName,
          phoneNumber: phoneNumber,
          
          // 保持兼容性的映射字段
          workCenter: task.teamName, // 工作中心字段显示班组
          process: task.personnelName, // 工序字段显示人员姓名
          
          // 原有字段保留
          taskCode: task.taskCode,
          workorderCode: task.workorderCode,
          processName: task.processName,
          machineName: task.machineName,
          planQuantity: task.planQuantity,
          priority: task.priority,
          status: task.status,
          personnelId: task.personnelId
        })
      })
      
      // 使用性能优化的数据比较和更新
      if (!this.isGanttDataEqual(this.ganttTasks, ganttData)) {
        // 使用Object.freeze冻结数据，防止意外修改导致的刷新
        this.ganttTasks = Object.freeze(ganttData)
        // console.log('甘特图数据已更新:', ganttData) // 生产环境移除日志
      }
    },
    
    /**
     * 高性能甘特图数据对比方法（基于dhtmlxGantt最佳实践）
     */
    isGanttDataEqual(oldData, newData) {
      // 引用相等检查 - 最快的比较
      if (oldData === newData) return true
      
      // 空值检查
      if (!oldData && !newData) return true
      if (!oldData || !newData) return false
      if (!oldData.data && !newData.data) return true
      if (!oldData.data || !newData.data) return false
      
      // 数组长度比较
      const oldLength = oldData.data.length
      const newLength = newData.data.length
      if (oldLength !== newLength) return false
      
      // 如果都是空数组
      if (oldLength === 0 && newLength === 0) return true
      
      // 基于数据哈希的快速比较
      if (oldLength > 0) {
        const oldHash = this.generateDataHash(oldData.data)
        const newHash = this.generateDataHash(newData.data)
        return oldHash === newHash
      }
      
      return true
    },
    
    /**
     * 生成数据哈希用于快速比较
     */
    generateDataHash(data) {
      if (!data || data.length === 0) return ''
      
      // 只比较关键字段以减少计算开销
      const keyFields = data.map(item => 
        `${item.id}-${item.start_date}-${item.end_date}-${item.text || ''}-${item.status || ''}`
      ).join('|')
      
      return keyFields
    },
    
    /**
     * 格式化日期为甘特图格式
     */
    formatDateForGantt(date) {
      const d = new Date(date)
      const day = String(d.getDate()).padStart(2, '0')
      const month = String(d.getMonth() + 1).padStart(2, '0')
      const year = d.getFullYear()
      return `${day}-${month}-${year}`
    },
    
    /**
     * 根据任务状态获取进度
     */
    getTaskProgress(status) {
      switch (status) {
        case 'NOT_ISSUED': return 0
        case 'ISSUED': return 0.5
        case 'RECOVERED': return 1
        default: return 0
      }
    },
    
    /**
     * 甘特图派工处理
     */
    handleGanttDispatch(task) {
      // console.log('甘特图派工处理:', task)
      this.$emit('dispatch-task', task)
    },
    
    
    /**
     * 将时间字符串转换为分钟数
     */
    parseTimeToMinutes(timeStr) {
      const [hours, minutes] = timeStr.split(':').map(Number)
      return hours * 60 + minutes
    },
    
    /**
     * 初始化时间范围
     */
    initTimeRange() {
      this.selectedDate = new Date()
      this.updateDateRange()
    },
    
    /**
     * 更新时间范围显示
     */
    updateDateRange() {
      const today = new Date()
      const selectedDate = this.selectedDate
      
      switch (this.timeRangeMode) {
        case 'today':
          this.dateRangeStart = new Date(selectedDate)
          this.dateRangeEnd = new Date(selectedDate)
          this.currentDateRange = this.formatDate(selectedDate) + ' (今天)'
          break
          
        case 'week':
          const weekStart = this.getWeekStart(selectedDate)
          const weekEnd = this.getWeekEnd(selectedDate)
          this.dateRangeStart = weekStart
          this.dateRangeEnd = weekEnd
          this.currentDateRange = `${this.formatDate(weekStart)} - ${this.formatDate(weekEnd)} (本周)`
          break
          
        case 'month':
          const monthStart = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)
          const monthEnd = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0)
          this.dateRangeStart = monthStart
          this.dateRangeEnd = monthEnd
          this.currentDateRange = `${selectedDate.getFullYear()}年${selectedDate.getMonth() + 1}月`
          break
          
        case 'all':
          this.dateRangeStart = null
          this.dateRangeEnd = null
          this.currentDateRange = '全部时间'
          break
      }
    },
    
    /**
     * 获取一周的开始日期（周一）
     */
    getWeekStart(date) {
      const d = new Date(date)
      const day = d.getDay()
      const diff = d.getDate() - day + (day === 0 ? -6 : 1) // 调整到周一
      return new Date(d.setDate(diff))
    },
    
    /**
     * 获取一周的结束日期（周日）
     */
    getWeekEnd(date) {
      const weekStart = this.getWeekStart(date)
      const weekEnd = new Date(weekStart)
      weekEnd.setDate(weekEnd.getDate() + 6)
      return weekEnd
    },
    
    /**
     * 格式化日期显示
     */
    formatDate(date) {
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      return `${year}-${month}-${day}`
    },
    
    /**
     * 根据时间范围筛选工票数据
     */
    getFilteredTasksByDateRange() {
      if (this.timeRangeMode === 'all') {
        return this.tasksList
      }
      
      if (!this.dateRangeStart || !this.dateRangeEnd) {
        return this.tasksList
      }
      
      return this.tasksList.filter(task => {
        if (!task.taskDate) return false
        
        const taskDate = new Date(task.taskDate)
        return taskDate >= this.dateRangeStart && taskDate <= this.dateRangeEnd
      })
    },
    
    /**
     * 时间范围模式变化处理
     */
    onTimeRangeModeChange() {
      this.updateDateRange()
      this.initTimeColumns()
    },
    
    /**
     * 上一个时间段
     */
    previousPeriod() {
      switch (this.timeRangeMode) {
        case 'today':
          this.selectedDate.setDate(this.selectedDate.getDate() - 1)
          break
        case 'week':
          this.selectedDate.setDate(this.selectedDate.getDate() - 7)
          break
        case 'month':
          this.selectedDate.setMonth(this.selectedDate.getMonth() - 1)
          break
      }
      this.updateDateRange()
      this.initTimeColumns()
    },
    
    /**
     * 下一个时间段
     */
    nextPeriod() {
      switch (this.timeRangeMode) {
        case 'today':
          this.selectedDate.setDate(this.selectedDate.getDate() + 1)
          break
        case 'week':
          this.selectedDate.setDate(this.selectedDate.getDate() + 7)
          break
        case 'month':
          this.selectedDate.setMonth(this.selectedDate.getMonth() + 1)
          break
      }
      this.updateDateRange()
      this.initTimeColumns()
    },
    
    /**
     * 回到当前时间段
     */
    goToCurrentPeriod() {
      this.selectedDate = new Date()
      this.updateDateRange()
      this.initTimeColumns()
    },
    
    /**
     * 初始化当前日期（保留原方法以兼容）
     */
    initCurrentDate() {
      this.selectedDate = new Date()
      this.updateCurrentDateDisplay()
    },
    
    /**
     * 更新当前日期显示
     */
    updateCurrentDateDisplay() {
      const year = this.selectedDate.getFullYear()
      const month = String(this.selectedDate.getMonth() + 1).padStart(2, '0')
      const day = String(this.selectedDate.getDate()).padStart(2, '0')
      const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
      const weekDay = weekDays[this.selectedDate.getDay()]
      
      this.currentDate = `${year}-${month}-${day} (${weekDay})`
    },
    
    /**
     * 获取指定人员的任务列表 - 根据时间范围筛选
     */
    getPersonnelTasks(personnelId) {
      const filteredTasks = this.getFilteredTasksByDateRange()
      return filteredTasks.filter(task => task.personnelId === personnelId)
    },
    
    /**
     * 计算任务条的样式 - 基于实际工票时间区间
     */
    getTaskBarStyle(task) {
      if (this.timeColumns.length === 0) {
        return { display: 'none' }
      }
      
      // 查找当前任务对应的时间区间（日期+时间组合）
      const taskTimeSlot = `${task.taskDate} ${task.startTime}-${task.endTime}`
      const columnIndex = this.timeColumns.findIndex(col => col.key === taskTimeSlot)
      
      if (columnIndex === -1) {
        return { display: 'none' }
      }
      
      // 每个时间区间列宽度固定为100px
      const columnWidth = 100
      const left = columnIndex * columnWidth
      const width = columnWidth - 2 // 预留2px边距
      
      // 根据状态设置颜色
      const colors = {
        'NOT_ISSUED': '#f56c6c', // 红色 - 未发放
        'ISSUED': '#67c23a',      // 绿色 - 已发放
        'RECOVERED': '#909399'    // 灰色 - 已回收
      }
      
      return {
        left: left + 'px',
        width: width + 'px',
        backgroundColor: colors[task.status] || '#409eff'
      }
    },
    
    /**
     * 获取任务提示信息
     */
    getTaskTooltip(task) {
      return `${task.taskName}\n时间：${task.startTime} - ${task.endTime}\n数量：${task.planQuantity}\n状态：${this.getStatusText(task.status)}`
    },
    
    /**
     * 格式化时间
     */
    formatTime(timeStr) {
      return timeStr.substring(0, 5) // 只显示HH:mm
    },
    
    /**
     * 获取状态文本
     */
    getStatusText(status) {
      const statusMap = {
        'NOT_ISSUED': '未发放',
        'ISSUED': '已发放',
        'RECOVERED': '已回收'
      }
      return statusMap[status] || status
    },
    
    /**
     * 获取状态标签类型
     */
    getStatusTagType(status) {
      const typeMap = {
        'NOT_ISSUED': 'danger',
        'ISSUED': 'success',
        'RECOVERED': 'info'
      }
      return typeMap[status] || 'primary'
    },
    
    /**
     * 选择人员
     */
    selectPersonnel(person) {
      const index = this.selectedPersonnelIds.indexOf(person.personnelId)
      if (index > -1) {
        this.selectedPersonnelIds.splice(index, 1)
      } else {
        this.selectedPersonnelIds.push(person.personnelId)
      }
      
      // 过滤任务详情列表
      this.filterTaskDetails()
      
      this.$emit('personnel-selected', person, this.selectedPersonnelIds)
    },
    
    /**
     * 过滤任务详情
     */
    filterTaskDetails() {
      if (this.selectedPersonnelIds.length > 0) {
        this.taskDetailsList = this.tasksList.filter(task => 
          this.selectedPersonnelIds.includes(task.personnelId)
        )
      } else {
        this.taskDetailsList = [...this.tasksList]
      }
    },
    
    /**
     * 任务点击事件
     */
    handleTaskClick(task) {
      // console.log('任务点击:', task)
      this.$emit('task-clicked', task)
    },

    /**
     * 任务双击事件
     */
    handleTaskDoubleClick(task) {
      // console.log('任务双击:', task)
      this.$emit('task-double-clicked', task)
    },
    
    /**
     * 搜索任务
     */
    searchTasks() {
      let filteredTasks = [...this.tasksList]
      
      if (this.searchParams.taskCode) {
        filteredTasks = filteredTasks.filter(task => 
          task.taskCode.includes(this.searchParams.taskCode)
        )
      }
      
      if (this.searchParams.taskName) {
        filteredTasks = filteredTasks.filter(task => 
          task.taskName.includes(this.searchParams.taskName)
        )
      }
      
      this.taskDetailsList = filteredTasks
    },
    
    /**
     * 重置搜索
     */
    resetSearch() {
      this.searchParams = {
        taskCode: '',
        taskName: ''
      }
      this.taskDetailsList = [...this.tasksList]
    },
    
    /**
     * 刷新数据
     */
    async refreshData() {
      await this.initData()
      this.emitStatusMessage('数据已刷新', 'success')
    },
    
    /**
     * 任务操作方法
     */
    editTask(task) {
      // console.log('修改任务:', task)
      this.$emit('edit-task', task)
    },

    deleteTask(task) {
      // console.log('删除任务:', task)
      this.$emit('delete-task', task)
    },

    issueTask(task) {
      // console.log('发放任务:', task)
      this.$emit('issue-task', task)
    },

    recoverTask(task) {
      // console.log('回收任务:', task)
      this.$emit('recover-task', task)
    },

    reportWork(task) {
      // console.log('报工任务:', task)
      this.$emit('report-work', task)
    },
    
    
    /**
     * 为指定日期加载任务数据
     */
    async loadTasksForDate() {
      // 根据选择的日期重新加载任务数据
      // 这里可以调用API获取指定日期的任务
      await this.loadTasksData()
    },
    
    // ==================== 批量操作相关方法 ====================
    
    /**
     * 处理表格选择变化
     */
    handleSelectionChange(selection) {
      this.selectedTasks = selection
    },
    
    /**
     * 清空选择
     */
    clearSelection() {
      this.$refs.taskTable.clearSelection()
      this.selectedTasks = []
    },
    
    /**
     * 打开批量派工对话框
     */
    async openBatchDispatchDialog() {
      if (!this.canBatchDispatch) {
        this.$message.warning('请选择可以派工的任务')
        return
      }
      
      this.batchDispatchDialogVisible = true
      
      // 加载基础数据
      await this.loadBatchDispatchData()
    },
    
    /**
     * 关闭批量派工对话框
     */
    closeBatchDispatchDialog() {
      this.batchDispatchDialogVisible = false
      this.resetBatchDispatchForm()
    },
    
    /**
     * 重置批量派工表单
     */
    resetBatchDispatchForm() {
      this.batchDispatchForm = {
        workCenterId: null,
        teamId: null,
        personnelIds: [],
        planStartTime: '',
        planEndTime: '',
        machineryId: null,
        dispatchRemark: ''
      }
      
      this.workCenterList = []
      this.teamList = []
      this.personnelTransferData = []
      this.equipmentList = []
      
      if (this.$refs.batchDispatchForm) {
        this.$refs.batchDispatchForm.clearValidate()
      }
    },
    
    /**
     * 加载批量派工相关数据
     */
    async loadBatchDispatchData() {
      try {
        // 加载工作中心列表
        const workCenterResponse = await getWorkCenterList()
        if (workCenterResponse.code === 200 && workCenterResponse.data) {
          this.workCenterList = workCenterResponse.data
        }
        
        // 设置默认时间
        const now = new Date()
        const startTime = new Date(now.getTime() + 30 * 60 * 1000) // 30分钟后
        const endTime = new Date(startTime.getTime() + 2 * 60 * 60 * 1000) // 2小时后
        
        this.batchDispatchForm.planStartTime = this.formatDateTime(startTime)
        this.batchDispatchForm.planEndTime = this.formatDateTime(endTime)
        
      } catch (error) {
        console.error('加载批量派工数据失败:', error)
        this.emitStatusMessage('加载派工数据失败', 'error')
        
        // 使用模拟数据作为备选
        this.workCenterList = [
          { workCenterId: 1, workCenterName: '加工中心1' },
          { workCenterId: 2, workCenterName: '装配中心1' }
        ]
      }
    },
    
    /**
     * 工作中心变化处理
     */
    async onWorkCenterChange(workCenterId) {
      this.batchDispatchForm.teamId = null
      this.batchDispatchForm.personnelIds = []
      this.teamList = []
      this.personnelTransferData = []
      
      if (!workCenterId) return
      
      try {
        // 加载班组数据
        const teamResponse = await getTeamsByWorkCenter(workCenterId)
        if (teamResponse.code === 200 && teamResponse.data) {
          this.teamList = teamResponse.data
        }
        
        // 加载设备数据
        const equipmentResponse = await getAvailableEquipment(workCenterId)
        if (equipmentResponse.code === 200 && equipmentResponse.data) {
          this.equipmentList = equipmentResponse.data
        }
      } catch (error) {
        console.error('加载班组数据失败:', error)
        // 使用模拟数据作为备选
        this.teamList = [
          { teamId: 1, teamName: '白班', workCenterId: workCenterId },
          { teamId: 2, teamName: '夜班', workCenterId: workCenterId }
        ]
        this.equipmentList = [
          { machineryId: 1, machineName: '加工设备001' },
          { machineryId: 2, machineName: '装配设备001' }
        ]
      }
    },
    
    /**
     * 班组变化处理
     */
    async onTeamChange(teamId) {
      this.batchDispatchForm.personnelIds = []
      this.personnelTransferData = []
      
      if (!teamId) return
      
      try {
        // 加载人员数据
        const personnelResponse = await getPersonnelByTeamId(teamId)
        if (personnelResponse.code === 200 && personnelResponse.data) {
          this.personnelTransferData = personnelResponse.data.map(person => ({
            personnelId: person.personnelId,
            displayName: `${person.personnelName} (${person.phoneNumber})`,
            disabled: false
          }))
        } else {
          // 使用本地人员数据作为备选
          const personnelList = this.personnelList.filter(p => p.teamId === teamId)
          this.personnelTransferData = personnelList.map(person => ({
            personnelId: person.personnelId,
            displayName: `${person.personnelName} (${person.phoneNumber})`,
            disabled: false
          }))
        }
      } catch (error) {
        console.error('加载人员数据失败:', error)
        // 使用本地人员数据作为备选
        const personnelList = this.personnelList.filter(p => p.teamId === teamId)
        this.personnelTransferData = personnelList.map(person => ({
          personnelId: person.personnelId,
          displayName: `${person.personnelName} (${person.phoneNumber})`,
          disabled: false
        }))
      }
    },
    
    /**
     * 确认批量派工
     */
    async confirmBatchDispatch() {
      try {
        // 表单验证
        await this.$refs.batchDispatchForm.validate()
        
        // 时间验证
        const startTime = new Date(this.batchDispatchForm.planStartTime)
        const endTime = new Date(this.batchDispatchForm.planEndTime)
        const now = new Date()
        
        if (startTime <= now) {
          this.$message.error('计划开始时间不能早于当前时间')
          return
        }
        
        if (endTime <= startTime) {
          this.$message.error('计划结束时间不能早于开始时间')
          return
        }
        
        this.batchDispatchLoading = true
        
        // 构建批量派工数据
        const batchDispatchData = {
          taskId: this.selectedTasks[0].taskId, // 使用第一个任务的ID作为基准
          dispatchList: this.batchDispatchForm.personnelIds.map(personnelId => ({
            personnelId: personnelId,
            personnelName: this.personnelTransferData.find(p => p.personnelId === personnelId)?.displayName || '',
            planStartTime: this.batchDispatchForm.planStartTime,
            planEndTime: this.batchDispatchForm.planEndTime,
            planQuantity: this.selectedTasks.reduce((sum, task) => sum + (task.planQuantity || 0), 0),
            machineryId: this.batchDispatchForm.machineryId,
            dispatchRemark: this.batchDispatchForm.dispatchRemark || '批量派工',
            dispatchType: 'BATCH',
            generateTicketImmediately: true
          }))
        }
        
        console.log('批量派工数据:', batchDispatchData)
        
        // 调用批量派工API
        const response = await batchCreatePersonnelDispatch(batchDispatchData)
        
        if (response.code === 200) {
          // 解析批量派工结果
          const result = response.data
          const successCount = result.successCount || 0
          const failedCount = result.failedCount || 0
          
          if (successCount > 0 && failedCount === 0) {
            this.$message.success(`批量派工全部成功！已为 ${this.selectedTasks.length} 个任务分配给 ${this.batchDispatchForm.personnelIds.length} 个人员`)
          } else if (successCount > 0 && failedCount > 0) {
            this.$message.warning(`批量派工部分成功：成功 ${successCount} 个，失败 ${failedCount} 个`)
          } else {
            this.$message.error(`批量派工全部失败：${result.message || '未知错误'}`)
          }
        } else {
          throw new Error(response.msg || '批量派工API调用失败')
        }
        
        // 关闭对话框并刷新数据
        this.closeBatchDispatchDialog()
        this.clearSelection()
        await this.refreshData()
        
      } catch (error) {
        console.error('批量派工失败:', error)
        
        if (error.fields) {
          // 表单验证失败
          this.$message.error('请完善必填信息')
        } else {
          this.$message.error(`批量派工失败：${error.message || '未知错误'}`)
        }
      } finally {
        this.batchDispatchLoading = false
      }
    },
    
    /**
     * 批量发放
     */
    async batchIssue() {
      if (!this.canBatchIssue) {
        this.$message.warning('请选择可以发放的任务')
        return
      }
      
      try {
        await this.$confirm(`确定要发放选中的 ${this.selectedTasks.length} 个任务吗？`, '批量发放确认', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        
        // 构建批量发放数据
        const batchIssueData = {
          ticketIds: this.selectedTasks.map(task => task.ticketId || task.taskId),
          operatorId: 1, // 当前操作员ID，需要从登录信息获取
          operatorName: '系统操作员', // 当前操作员名称
          issueRemark: '批量发放工票'
        }
        
        // 调用批量发放API
        const response = await batchIssueWorkTickets(batchIssueData)
        
        if (response.code === 200) {
          const result = response.data
          const successCount = result.successCount || this.selectedTasks.length
          this.$message.success(`批量发放成功！已发放 ${successCount} 个任务`)
        } else {
          throw new Error(response.msg || '批量发放失败')
        }
        
        this.clearSelection()
        await this.refreshData()
        
      } catch (error) {
        if (error !== 'cancel') {
          console.error('批量发放失败:', error)
          this.$message.error(`批量发放失败：${error.message || '未知错误'}`)
        }
      }
    },
    
    /**
     * 批量回收
     */
    async batchRecover() {
      if (!this.canBatchRecover) {
        this.$message.warning('请选择可以回收的任务')
        return
      }
      
      try {
        await this.$confirm(`确定要回收选中的 ${this.selectedTasks.length} 个任务吗？`, '批量回收确认', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        
        // 构建批量回收数据
        const batchRecallData = {
          ticketIds: this.selectedTasks.map(task => task.ticketId || task.taskId),
          recallReason: '批量回收工票',
          operatorId: 1, // 当前操作员ID
          operatorName: '系统操作员' // 当前操作员名称
        }
        
        // 调用批量回收API
        const response = await batchRecallWorkTickets(batchRecallData)
        
        if (response.code === 200) {
          const result = response.data
          const successCount = result.successCount || this.selectedTasks.length
          this.$message.success(`批量回收成功！已回收 ${successCount} 个任务`)
        } else {
          throw new Error(response.msg || '批量回收失败')
        }
        
        this.clearSelection()
        await this.refreshData()
        
      } catch (error) {
        if (error !== 'cancel') {
          console.error('批量回收失败:', error)
          this.$message.error(`批量回收失败：${error.message || '未知错误'}`)
        }
      }
    },
    
    /**
     * 格式化日期时间
     */
    formatDateTime(date) {
      if (!date) return ''
      const d = new Date(date)
      const year = d.getFullYear()
      const month = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      const hours = String(d.getHours()).padStart(2, '0')
      const minutes = String(d.getMinutes()).padStart(2, '0')
      const seconds = String(d.getSeconds()).padStart(2, '0')
      return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
    },
    
    // ==================== 批量派工确认相关方法 ====================
    
    /**
     * 打开批量派工确认对话框
     */
    async openBatchConfirmDialog() {
      if (!this.canBatchConfirm) {
        this.$message.warning('请选择可以确认的已派工任务')
        return
      }
      
      this.batchConfirmDialogVisible = true
      
      // 设置默认时间
      const now = new Date()
      const startTime = new Date(now.getTime() + 30 * 60 * 1000) // 30分钟后
      const endTime = new Date(startTime.getTime() + 2 * 60 * 60 * 1000) // 2小时后
      
      this.batchConfirmForm.planStartTime = this.formatDateTime(startTime)
      this.batchConfirmForm.planEndTime = this.formatDateTime(endTime)
      
      // 设置默认确认数量为选中任务的总计划数量
      this.setConfirmQuantityFromSelected()
    },
    
    /**
     * 关闭批量派工确认对话框
     */
    closeBatchConfirmDialog() {
      this.batchConfirmDialogVisible = false
      this.resetBatchConfirmForm()
    },
    
    /**
     * 重置批量派工确认表单
     */
    resetBatchConfirmForm() {
      this.batchConfirmForm = {
        confirmQuantity: null,
        planStartTime: '',
        planEndTime: '',
        dispatchRemark: ''
      }
      
      if (this.$refs.batchConfirmForm) {
        this.$refs.batchConfirmForm.clearValidate()
      }
    },
    
    /**
     * 按选中任务总量设置确认数量
     */
    setConfirmQuantityFromSelected() {
      const totalQuantity = this.selectedTasks.reduce((sum, task) => {
        return sum + (parseFloat(task.planQuantity) || 0)
      }, 0)
      this.batchConfirmForm.confirmQuantity = totalQuantity
    },
    
    /**
     * 按任务平均分配设置确认数量
     */
    setConfirmQuantityAverage() {
      const totalQuantity = this.selectedTasks.reduce((sum, task) => {
        return sum + (parseFloat(task.planQuantity) || 0)
      }, 0)
      const averageQuantity = this.selectedTasks.length > 0 ? totalQuantity / this.selectedTasks.length : 0
      this.batchConfirmForm.confirmQuantity = Math.round(averageQuantity * 100) / 100 // 保留2位小数
    },
    
    /**
     * 确认批量派工确认
     */
    async confirmBatchConfirm() {
      try {
        // 表单验证
        await this.$refs.batchConfirmForm.validate()
        
        // 时间验证
        const startTime = new Date(this.batchConfirmForm.planStartTime)
        const endTime = new Date(this.batchConfirmForm.planEndTime)
        const now = new Date()
        
        if (startTime <= now) {
          this.$message.error('计划开始时间不能早于当前时间')
          return
        }
        
        if (endTime <= startTime) {
          this.$message.error('计划结束时间不能早于开始时间')
          return
        }
        
        // 确认数量验证
        if (this.batchConfirmForm.confirmQuantity <= 0) {
          this.$message.error('确认数量必须大于0')
          return
        }
        
        this.batchConfirmLoading = true
        
        // 构建批量派工确认数据
        const batchConfirmData = {
          dispatchList: this.selectedTasks.map(task => ({
            dispatchId: task.dispatchId || task.taskId, // 使用派工单ID，如果没有则使用任务ID
            ticketId: task.ticketId || task.taskId, // 工票ID
            confirmQuantity: this.batchConfirmForm.confirmQuantity / this.selectedTasks.length, // 平均分配确认数量
            planStartTime: this.batchConfirmForm.planStartTime,
            planEndTime: this.batchConfirmForm.planEndTime,
            dispatchRemark: this.batchConfirmForm.dispatchRemark || '批量派工确认'
          })),
          batchRemark: this.batchConfirmForm.dispatchRemark || '批量派工确认操作'
        }
        
        console.log('批量派工确认数据:', batchConfirmData)
        
        // 调用批量派工确认API
        const response = await batchConfirmDispatch(batchConfirmData)
        
        if (response.code === 200) {
          // 解析批量确认结果
          const result = response.data || response
          const successCount = result.successCount || 0
          const failCount = result.failCount || 0
          const hasFailures = result.hasFailures || false
          
          if (successCount > 0 && !hasFailures) {
            this.$message.success(`批量派工确认全部成功！已确认 ${this.selectedTasks.length} 个任务`)
          } else if (successCount > 0 && hasFailures) {
            this.$message.warning(`批量派工确认部分成功：成功 ${successCount} 个，失败 ${failCount} 个`)
            
            // 显示详细的失败信息
            if (result.failList && result.failList.length > 0) {
              let failDetails = result.failList.map(fail => 
                `任务ID ${fail.dispatchId}: ${fail.message}`
              ).join('\n')
              this.$alert(failDetails, '部分任务确认失败', {
                confirmButtonText: '确定',
                type: 'warning'
              })
            }
          } else {
            this.$message.error(`批量派工确认全部失败：${result.message || response.msg || '未知错误'}`)
          }
        } else {
          throw new Error(response.msg || '批量派工确认API调用失败')
        }
        
        // 关闭对话框并刷新数据
        this.closeBatchConfirmDialog()
        this.clearSelection()
        await this.refreshData()
        
      } catch (error) {
        console.error('批量派工确认失败:', error)
        
        if (error.fields) {
          // 表单验证失败
          this.$message.error('请完善必填信息')
        } else {
          this.$message.error(`批量派工确认失败：${error.message || '未知错误'}`)
        }
      } finally {
        this.batchConfirmLoading = false
      }
    }
  }
}
</script>

<style scoped lang="scss">
.personnel-task-integrated-table {
  background: #fff;
  border-radius: 4px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #e6e6e6;
  background: #fafafa;
  
  h3 {
    margin: 0;
    color: #303133;
    font-size: 16px;
    font-weight: 600;
  }
  
  .header-controls {
    display: flex;
    gap: 10px;
  }
}

.integrated-table-container {
  display: flex;
  border-bottom: 1px solid #e6e6e6;
  min-height: 400px;
}

// 人员信息区域（左侧固定）
.personnel-info-area {
  width: 300px;
  border-right: 1px solid #e6e6e6;
  flex-shrink: 0;
  
  .personnel-header {
    display: flex;
    background: #f5f7fa;
    border-bottom: 1px solid #e6e6e6;
    
    .info-column {
      flex: 1;
      padding: 10px;
      border-right: 1px solid #e6e6e6;
      font-weight: 600;
      text-align: center;
      font-size: 12px;
      
      &:last-child {
        border-right: none;
      }
    }
  }
  
  .personnel-row {
    display: flex;
    border-bottom: 1px solid #e6e6e6;
    cursor: pointer;
    transition: background-color 0.3s;
    
    &:hover {
      background-color: #f5f7fa;
    }
    
    &.selected {
      background-color: #ecf5ff;
      border-color: #409eff;
    }
    
    .info-column {
      flex: 1;
      padding: 10px;
      border-right: 1px solid #e6e6e6;
      text-align: center;
      font-size: 12px;
      
      &:last-child {
        border-right: none;
      }
      
      &.team-name {
        color: #606266;
      }
      
      &.person-name {
        color: #303133;
        font-weight: 500;
      }
      
      &.phone-number {
        color: #909399;
      }
    }
  }
}

// 甘特图任务区域（右侧可滚动）
.task-gantt-area {
  flex: 1;
  overflow-x: auto;
  min-width: 800px;
  
  .gantt-controls {
    background: #f5f7fa;
    border-bottom: 1px solid #e6e6e6;
    padding: 8px 16px;
    
    .control-row {
      border-bottom: 1px solid #e6e6e6;
      padding: 8px 16px;
      background: #ffffff;
      
      .date-controls {
        display: flex;
        justify-content: space-between;
        align-items: center;
        
        .current-date {
          font-size: 14px;
          font-weight: 600;
          color: #303133;
        }
        
        .time-range-selector {
          .el-radio-group {
            .el-radio-button--mini {
              .el-radio-button__inner {
                padding: 4px 8px;
                font-size: 12px;
              }
            }
          }
        }
        
        .date-navigation {
          display: flex;
          gap: 5px;
          
          .el-button--mini {
            padding: 4px 8px;
            font-size: 12px;
          }
        }
      }
    }
    
    .date-row {
      display: flex;
      border-bottom: 1px solid #e6e6e6;
      
      .date-column {
        border-right: 1px solid #e6e6e6;
        background: #e8f4f8;
        font-weight: 600;
        text-align: center;
        padding: 8px 4px;
        font-size: 12px;
        color: #303133;
        
        &:last-child {
          border-right: none;
        }
      }
    }
    
    .time-row {
      display: flex;
      
      .time-column {
        width: 100px;
        min-width: 100px;
        flex-shrink: 0;
        padding: 6px 4px;
        border-right: 1px solid #e6e6e6;
        font-weight: 600;
        text-align: center;
        font-size: 11px;
        background: #f5f7fa;
        
        &:last-child {
          border-right: none;
        }
      }
    }
  }
  
  .gantt-row {
    display: flex;
    border-bottom: 1px solid #e6e6e6;
    height: 40px;
    position: relative;
    
    .task-bars-container {
      position: relative;
      width: 100%;
      height: 100%;
      
      .task-bar {
        position: absolute;
        top: 4px;
        height: 32px;
        border-radius: 4px;
        cursor: pointer;
        transition: all 0.3s;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 8px;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        
        &:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
        }
        
        .task-content {
          flex: 1;
          overflow: hidden;
          
          .task-name {
            display: block;
            color: #fff;
            font-size: 11px;
            font-weight: 500;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          
          .task-time {
            display: block;
            color: rgba(255, 255, 255, 0.8);
            font-size: 10px;
            margin-top: 2px;
          }
        }
        
        .task-status {
          background: rgba(255, 255, 255, 0.2);
          color: #fff;
          font-size: 10px;
          padding: 2px 6px;
          border-radius: 2px;
          white-space: nowrap;
        }
      }
    }
  }
}

.task-details-area {
  padding: 16px 20px;
  
  .details-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
    
    h4 {
      margin: 0;
      color: #303133;
      font-size: 14px;
      font-weight: 600;
    }
    
    .search-controls {
      display: flex;
      gap: 10px;
      align-items: center;
    }
  }
}

// 批量操作样式
.batch-operations {
  margin-bottom: 10px;
  
  .batch-buttons {
    display: flex;
    gap: 10px;
    align-items: center;
    margin-top: 10px;
    
    .el-button {
      transition: all 0.3s;
      
      &:hover {
        transform: translateY(-1px);
        box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
      }
    }
  }
}

// 批量派工对话框样式
.batch-dispatch-content {
  .selected-tasks-info {
    .el-alert {
      border-radius: 6px;
      
      .el-alert__content {
        .el-alert__title {
          font-weight: 600;
          color: #409eff;
        }
      }
    }
    
    .el-collapse {
      border: 1px solid #e6e6e6;
      border-radius: 4px;
      
      .el-collapse-item__header {
        background: #f5f7fa;
        padding: 0 20px;
        border-bottom: 1px solid #e6e6e6;
        font-weight: 500;
        
        &:hover {
          background: #ecf5ff;
        }
      }
      
      .el-collapse-item__content {
        padding: 15px 20px;
        background: #fff;
      }
    }
  }
  
  .el-form {
    .el-form-item {
      margin-bottom: 20px;
      
      .el-form-item__label {
        font-weight: 500;
        color: #303133;
      }
      
      .el-transfer {
        .el-transfer-panel {
          border-radius: 6px;
          
          .el-transfer-panel__header {
            background: #f5f7fa;
            border-bottom: 1px solid #e6e6e6;
            padding: 12px 15px;
            font-weight: 500;
          }
          
          .el-transfer-panel__list {
            height: 200px;
          }
        }
      }
    }
  }
}

.dialog-footer {
  text-align: right;
  
  .el-button {
    margin-left: 10px;
    
    &.el-button--primary {
      background: linear-gradient(135deg, #409eff, #5a6ace);
      border: none;
      
      &:hover {
        background: linear-gradient(135deg, #5a6ace, #409eff);
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(64, 158, 255, 0.3);
      }
    }
  }
}

// 响应式布局
@media (max-width: 1200px) {
  .integrated-table-container {
    flex-direction: column;
  }
  
  .gantt-container {
    height: 500px;
    border: 1px solid #e6e6e6;
    border-radius: 4px;
    overflow: hidden;
    
    // 甘特图组件内部样式
    ::v-deep .gantt_container {
      font-family: Arial, sans-serif;
    }
  }
}
</style>