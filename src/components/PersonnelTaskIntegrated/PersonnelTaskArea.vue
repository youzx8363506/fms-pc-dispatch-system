<template>
  <div class="personnel-task-area">
    <!-- 人员任务区域标题 -->
    <div class="area-header">
      <h3>人员任务区域</h3>
      <div class="header-controls">
        <el-button 
          type="primary" 
          size="small" 
          icon="el-icon-refresh"
          @click="refreshData"
          :loading="loading">
          刷新数据
        </el-button>
      </div>
    </div>

    <!-- 人员信息列表 -->
    <div class="personnel-info-section">
      <PersonnelInfoList 
        ref="personnelList"
        :personnel-list="personnelList"
        :selected-personnel="selectedPersonnel"
        @personnel-click="handlePersonnelClick"
        @personnel-select="handlePersonnelSelect"
        @assign-task="handleAssignTaskClick"
        @show-schedule-detail="handleShowScheduleDetail"
      />
    </div>
    
    <!-- 人员甘特图 -->
    <div class="gantt-section">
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
  </div>
</template>

<script>
// 导入现有的人员派工组件
import PersonnelInfoList from '@/views/mes/dispatch/personnelDispatch/components/PersonnelInfoList.vue'
import PersonnelGanttChart from '@/views/mes/dispatch/personnelDispatch/components/PersonnelGanttChart.vue'
import { getPersonnelList, getWorkTicketsByTaskCode } from '@/api/mes/dispatch/personnelTaskIntegration'

export default {
  name: 'PersonnelTaskArea',
  
  components: {
    PersonnelInfoList,
    PersonnelGanttChart
  },
  
  props: {
    // 接收上层传入的数据（如果需要）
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
      // 加载状态
      loading: false,
      ganttLoading: false,
      
      // 人员数据
      personnelList: [],
      selectedPersonnel: [],
      
      // 甘特图数据
      ganttData: {
        data: [],
        links: []
      }
    }
  },
  
  mounted() {
    // 初始化加载数据
    this.initData()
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
     * 初始化数据
     */
    async initData() {
      await this.loadPersonnelList()
      await this.loadGanttData()
    },
    
    /**
     * 加载人员列表数据
     */
    async loadPersonnelList() {
      this.loading = true
      try {
        // 使用真实API获取人员数据
        const response = await getPersonnelList({})
        if (response.code === 200 && response.rows) {
          this.personnelList = response.rows
          // console.log('Personnel data loaded:', this.personnelList.length)
        } else {
          // console.warn('人员数据加载为空')
          this.personnelList = []
        }
      } catch (error) {
        // console.error('Failed to load personnel data:', error)
        this.emitStatusMessage('加载人员数据失败：' + error.message, 'error')
        this.personnelList = []
      } finally {
        this.loading = false
      }
    },
    
    /**
     * 加载甘特图数据
     */
    async loadGanttData() {
      this.ganttLoading = true
      try {
        // 使用真实API获取甘特图数据
        if (!this.taskCode) {
          // console.warn('PersonnelTaskArea: 未提供taskCode，跳过数据加载')
          return
        }
        const response = await getWorkTicketsByTaskCode(this.taskCode)
        if (response.code === 200 && response.data) {
          // 转换为甘特图格式
          this.ganttData = {
            data: response.data.map((ticket, index) => ({
              id: ticket.ticketId || index + 1,
              text: `${ticket.ticketCode || ticket.taskCode} - ${ticket.personnelName}`,
              start_date: new Date(ticket.planStartTime || Date.now()),
              end_date: new Date(ticket.planEndTime || Date.now() + 3600000),
              progress: 0
            })),
            links: []
          }
          // console.log('Gantt data loaded:', this.ganttData.data.length)
        } else {
          this.ganttData = { data: [], links: [] }
        }
      } catch (error) {
        // console.error('Failed to load gantt data:', error)
        this.emitStatusMessage('加载甘特图数据失败：' + error.message, 'error')
        this.ganttData = { data: [], links: [] }
      } finally {
        this.ganttLoading = false
      }
    },
    
    
    /**
     * 刷新数据
     */
    async refreshData() {
      await this.initData()
      this.$emit('data-refreshed')
    },
    
    /**
     * 人员点击事件
     */
    handlePersonnelClick(personnel) {
      // console.log('Personnel clicked:', personnel)
      this.$emit('personnel-clicked', personnel)
    },

    /**
     * 人员选择事件
     */
    handlePersonnelSelect(selectedPersonnel) {
      this.selectedPersonnel = selectedPersonnel
      // console.log('Personnel selected:', selectedPersonnel)
      this.$emit('personnel-selected', selectedPersonnel)
    },

    /**
     * 分配任务点击事件
     */
    handleAssignTaskClick(personnel) {
      // console.log('Assign task clicked:', personnel)
      this.$emit('assign-task', personnel)
    },

    /**
     * 显示排班详情事件
     */
    handleShowScheduleDetail(personnel) {
      // console.log('Show schedule detail:', personnel)
      this.$emit('show-schedule-detail', personnel)
    },

    /**
     * 甘特图任务点击事件
     */
    handleGanttTaskClick(taskId, e) {
      // console.log('Gantt task clicked:', taskId)
      this.$emit('gantt-task-clicked', taskId, e)
    },

    /**
     * 甘特图任务双击事件
     */
    handleGanttTaskDblClick(taskId, e) {
      // console.log('Gantt task double clicked:', taskId)
      this.$emit('gantt-task-double-clicked', taskId, e)
    },

    /**
     * 甘特图日期变化事件
     */
    handleDateChange(date) {
      // console.log('Gantt date changed:', date)
      this.$emit('gantt-date-changed', date)
    },

    /**
     * 甘特图刷新事件
     */
    handleGanttRefresh() {
      // console.log('Gantt refresh requested')
      this.loadGanttData()
    }
  }
}
</script>

<style scoped lang="scss">
.personnel-task-area {
  background: #fff;
  border-radius: 4px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.area-header {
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

.personnel-info-section {
  border-bottom: 1px solid #e6e6e6;
}

.gantt-section {
  min-height: 400px;
}

// 响应式布局
@media (max-width: 1200px) {
  .area-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }
}
</style>