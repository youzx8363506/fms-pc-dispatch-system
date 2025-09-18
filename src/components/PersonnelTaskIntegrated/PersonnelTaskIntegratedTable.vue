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

      <!-- 任务详情表格 -->
      <el-table
        :data="taskDetailsList"
        border
        size="small"
        height="300"
      >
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
  </div>
</template>

<script>
import PersonnelGanttChart from '@/views/mes/dispatch/personnelDispatch/components/PersonnelGanttChart.vue'
import { getPersonnelList, getPersonnelTaskGanttData, getWorkTicketsByTaskCode } from '@/api/mes/dispatch/personnelTaskIntegration'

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
      }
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