<template>
  <el-card class="schedule-task-card">
    <div slot="header" class="card-header">
      <span>待派工任务列表</span>
      <div class="card-actions">
        <el-button-group size="small">
          <el-tooltip content="列表视图">
            <el-button 
              @click="setViewMode('list')" 
              :type="viewMode === 'list' ? 'primary' : ''"
              icon="el-icon-menu"
            ></el-button>
          </el-tooltip>
          <el-tooltip content="甘特图视图">
            <el-button 
              @click="setViewMode('gantt')" 
              :type="viewMode === 'gantt' ? 'primary' : ''"
              icon="el-icon-s-grid"
            ></el-button>
          </el-tooltip>
        </el-button-group>
        <el-button 
          v-if="selectedTaskIds.length > 0" 
          type="primary" 
          size="small" 
          icon="el-icon-s-operation"
          @click="handleBatchDispatch"
        >
          批量派工({{ selectedTaskIds.length }})
        </el-button>
        <el-tooltip content="刷新数据">
          <el-button size="small" icon="el-icon-refresh" @click="handleRefresh" :loading="loading"></el-button>
        </el-tooltip>
      </div>
    </div>
    
    <!-- 甘特图视图 -->
    <div v-if="viewMode === 'gantt'" class="gantt-view-container">
      <div v-if="tasks.length === 0" class="empty-data">
        <el-empty description="暂无待派工任务数据">
          <el-button type="primary" @click="handleRefresh">刷新数据</el-button>
        </el-empty>
      </div>
      <div v-else class="gantt-container" v-loading="loading" element-loading-text="加载甘特图数据...">
        <!-- 只显示甘特图，不显示任务选择面板 -->
        <div class="wrapper">
          <div class="container">
            <PersonnelGanttChart 
              class="left-container"
              ref="personnelGantt"
              :tasks="ganttTasks"
              :loading="false"
              @dispatch-task="handleGanttDispatch"
              @task-select="handleGanttTaskSelect"
            />
          </div>
        </div>
      </div>
    </div>
    
    <!-- 列表视图 -->
    <div v-else class="task-tree-container" v-loading="loading">
      <div v-if="tasks.length === 0" class="empty-data">
        <el-empty description="暂无待派工任务数据">
          <el-button type="primary" @click="handleRefresh">刷新数据</el-button>
        </el-empty>
      </div>
      
      <div v-else class="task-tree">
        <!-- 按产品分组显示任务 -->
        <div 
          v-for="productGroup in groupedTasks" 
          :key="productGroup.productCode"
          class="product-group"
        >
          <!-- 产品分组标题 -->
          <div class="product-header" @click="toggleProductGroup(productGroup.productCode)">
            <i :class="productGroup.expanded ? 'el-icon-arrow-down' : 'el-icon-arrow-right'"></i>
            <span class="product-title">
              {{ productGroup.productName }} ({{ productGroup.productCode }})
            </span>
            <el-tag type="info" size="mini">{{ productGroup.tasks.length }}个任务</el-tag>
          </div>
          
          <!-- 产品下的任务列表 -->
          <div v-show="productGroup.expanded" class="product-tasks">
            <div 
              v-for="task in productGroup.tasks" 
              :key="task.taskId"
              class="task-item"
              :class="{ 
                'selected': selectedTaskId === task.taskId,
                'multi-selected': selectedTaskIds.includes(task.taskId)
              }"
              @click="handleTaskClick(task)"
            >
              <div class="task-checkbox">
                <el-checkbox 
                  :value="selectedTaskIds.includes(task.taskId)"
                  @change="handleTaskCheckboxChange(task, $event)"
                  @click.stop
                ></el-checkbox>
              </div>
              <div class="task-info">
                <div class="task-header">
                  <span class="task-name">{{ task.taskName }}</span>
                  <span class="task-code">{{ task.taskCode }}</span>
                  <el-tag 
                    :type="getTaskStatusType(task.scheduleStatus)" 
                    size="mini"
                  >
                    {{ getTaskStatusText(task.scheduleStatus) }}
                  </el-tag>
                </div>
                
                <div class="task-details">
                  <div class="detail-row">
                    <span class="label">工单:</span>
                    <span class="value">{{ task.workorderCode }} - {{ task.workorderName }}</span>
                  </div>
                  <div class="detail-row">
                    <span class="label">工序:</span>
                    <span class="value">{{ task.processName }}</span>
                    <span class="label">数量:</span>
                    <span class="value">{{ task.quantity }} {{ task.unitOfMeasure }}</span>
                  </div>
                  <div class="detail-row">
                    <span class="label">计划时间:</span>
                    <span class="value">
                      {{ formatDateTime(task.expectStartTime) }} ~ {{ formatDateTime(task.expectEndTime) }}
                    </span>
                  </div>
                  <div class="detail-row">
                    <span class="label">工作站:</span>
                    <span class="value">{{ task.workstationName }}</span>
                    <span class="label">车间:</span>
                    <span class="value">{{ task.workshopName }}</span>
                  </div>
                </div>
              </div>
              
              <div class="task-actions">
                <el-button 
                  type="primary" 
                  size="mini" 
                  @click.stop="(event) => {
                    // 调试日志已移除
                    // 调试日志已移除
                    // 调试日志已移除
                    // 调试日志已移除
                    handleDispatch(task);
                  }"
                  :disabled="!canDispatch(task)"
                >
                  派工
                </el-button>
                <el-button 
                  type="info" 
                  size="mini" 
                  @click.stop="handleTaskDetail(task)"
                >
                  详情
                </el-button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部统计信息 -->
    <div class="task-statistics" v-if="tasks.length > 0">
      <div class="stat-item">
        <span class="stat-label">总任务:</span>
        <span class="stat-value">{{ tasks.length }}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">待排产:</span>
        <span class="stat-value stat-pending">{{ getStatusCount('PENDING') }}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">已排产:</span>
        <span class="stat-value stat-scheduled">{{ getStatusCount('SCHEDULED') }}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">已派工:</span>
        <span class="stat-value stat-dispatched">{{ getStatusCount('DISPATCHED') }}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">已完成:</span>
        <span class="stat-value stat-completed">{{ getStatusCount('COMPLETED') }}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">已选择:</span>
        <span class="stat-value stat-selected">{{ selectedTaskIds.length }}</span>
      </div>
    </div>
  </el-card>
</template>

<script>
import { parseTime } from '@/utils'
import PersonnelGanttChart from "./PersonnelGanttChart.vue"

export default {
  name: 'ScheduleTaskList',
  components: {
    PersonnelGanttChart
  },
  props: {
    tasks: {
      type: Array,
      default: () => []
    },
    loading: {
      type: Boolean,
      default: false
    }
  },
  
  data() {
    return {
      selectedTaskId: null,
      selectedTaskIds: [], // 多选的任务ID列表
      expandedProducts: new Set(), // 展开的产品组
      activeTaskGroups: [], // 甘特图模式下展开的任务组
      viewMode: 'gantt', // 'list' 或 'gantt'
      ganttTasks: {
        data: [],
        links: []
      }
    }
  },
  
  computed: {
    /**
     * 按产品分组的任务数据
     */
    groupedTasks() {
      const groups = {}
      
      this.tasks.forEach(task => {
        const key = task.itemCode || 'unknown'
        if (!groups[key]) {
          groups[key] = {
            productCode: task.itemCode,
            productName: task.itemName,
            tasks: [],
            expanded: this.expandedProducts.has(key)
          }
        }
        groups[key].tasks.push(task)
      })
      
      return Object.values(groups)
    }
  },
  
  watch: {
    tasks: {
      handler(newTasks) {
        // 当任务数据变化时，更新甘特图数据
        if (newTasks.length > 0) {
          this.expandAllProducts()
          this.updateGanttData()
        }
      },
      immediate: true
    }
  },
  
  methods: {
    /**
     * 格式化日期时间
     */
    formatDateTime(dateTime) {
      return parseTime(dateTime, '{y}-{m}-{d} {h}:{i}')
    },
    
    /**
     * 获取任务状态类型
     */
    getTaskStatusType(status) {
      const statusMap = {
        'PENDING': 'warning',
        'SCHEDULED': 'success',
        'DISPATCHED': 'primary',
        'COMPLETED': 'info'
      }
      return statusMap[status] || 'info'
    },
    
    /**
     * 获取任务状态文本
     */
    getTaskStatusText(status) {
      const statusMap = {
        'PENDING': '待排产',
        'SCHEDULED': '已排产',
        'DISPATCHED': '已派工',
        'COMPLETED': '已完成'
      }
      return statusMap[status] || status
    },
    
    /**
     * 判断是否可以派工
     */
    canDispatch(task) {
      // 定义不可派工的状态：只有CANCELED和PAUSED不能派工
      const forbiddenStatuses = ['CANCELED', 'PAUSED']
      
      // 检查任务状态：如果是禁止状态则不能派工
      if (task.status && forbiddenStatuses.includes(task.status.toUpperCase())) {
        return false
      }
      
      // 检查排产状态：如果是禁止状态则不能派工
      if (task.scheduleStatus && forbiddenStatuses.includes(task.scheduleStatus.toUpperCase())) {
        return false
      }
      
      // 其它所有状态都可以派工
      return true
    },
    
    /**
     * 切换产品组展开状态
     */
    toggleProductGroup(productCode) {
      if (this.expandedProducts.has(productCode)) {
        this.expandedProducts.delete(productCode)
      } else {
        this.expandedProducts.add(productCode)
      }
      // 触发重新计算
      this.$forceUpdate()
    },
    
    /**
     * 展开所有产品组
     */
    expandAllProducts() {
      this.expandedProducts.clear()
      this.groupedTasks.forEach(group => {
        this.expandedProducts.add(group.productCode)
      })
      
      // 同时设置甘特图模式下的展开状态
      this.activeTaskGroups = this.groupedTasks.map(group => group.productCode)
      
      this.$forceUpdate()
    },
    
    /**
     * 处理任务点击
     */
    handleTaskClick(task) {
      // console.log('🎯 [任务列表] handleTaskClick - 任务被点击')
      // console.log('🎯 [任务列表] 任务完整数据:', JSON.stringify(task, null, 2))
      // console.log('🎯 [任务列表] 关键字段检查:')
      // console.log('  - taskId:', task.taskId)
      // console.log('  - taskCode:', task.taskCode)
      // console.log('  - taskName:', task.taskName)
      // console.log('  - workorderCode:', task.workorderCode)
      // console.log('  - itemCode:', task.itemCode)
      // console.log('  - itemName:', task.itemName)
      // console.log('  - processName:', task.processName)

      this.selectedTaskId = task.taskId
      this.$emit('task-select', task)

      // console.log('✅ [任务列表] task-select事件已发送到父组件')
    },
    
    /**
     * 处理任务复选框变化
     */
    handleTaskCheckboxChange(task, checked) {
      if (checked) {
        if (!this.selectedTaskIds.includes(task.taskId)) {
          this.selectedTaskIds.push(task.taskId)
        }
      } else {
        const index = this.selectedTaskIds.indexOf(task.taskId)
        if (index > -1) {
          this.selectedTaskIds.splice(index, 1)
        }
      }
      
      // 发送选中的任务列表
      const selectedTasks = this.tasks.filter(t => this.selectedTaskIds.includes(t.taskId))
      this.$emit('tasks-selection-change', selectedTasks)
    },
    
    /**
     * 处理批量派工
     */
    handleBatchDispatch() {
      const selectedTasks = this.tasks.filter(t => this.selectedTaskIds.includes(t.taskId))
      if (selectedTasks.length === 0) {
        this.$modal.msgWarning('请选择要派工的任务')
        return
      }
      
      // 检查所有选中任务是否都可以派工
      const invalidTasks = selectedTasks.filter(task => !this.canDispatch(task))
      if (invalidTasks.length > 0) {
        this.$modal.msgWarning(`有${invalidTasks.length}个任务当前状态不允许派工`)
        return
      }
      
      this.$emit('batch-dispatch', selectedTasks)
    },
    
    /**
     * 处理派工按钮点击
     */
    handleDispatch(task) {
      // 添加详细的执行日志
      // 调试日志已移除
      // 调试日志已移除
      // 调试日志已移除
      // 调试日志已移除
      // 调试日志已移除
      // 调试日志已移除
      
      // 检查是否可以派工
      const canDispatchResult = this.canDispatch(task)
      // 调试日志已移除
      
      if (!canDispatchResult) {
        // 调试日志已移除
        this.$modal.msgWarning('该任务当前状态不允许派工')
        return
      }
      
      // 调试日志已移除
      this.$emit('dispatch', task)
      // 调试日志已移除
      // 调试日志已移除
    },
    
    /**
     * 处理任务详情
     */
    handleTaskDetail(task) {
      this.$emit('task-detail', task)
    },
    
    /**
     * 处理刷新
     */
    handleRefresh() {
      this.$emit('refresh')
    },
    
    /**
     * 设置视图模式
     */
    setViewMode(mode) {
      this.viewMode = mode
    },
    
    /**
     * 处理甘特图中的派工点击（加入详细日志）
     */
    handleGanttDispatch(taskData) {
      // 调试日志已移除
      // 调试日志已移除
      // 调试日志已移除
      
      // 根据任务ID找到完整的任务数据
      const task = this.tasks.find(t => t.taskId.toString() === taskData.taskId.toString())
      // 调试日志已移除
      
      if (task) {
        // 调试日志已移除
        // 调试日志已移除
        
        // 发送派工事件
        this.$emit('dispatch', task)
        // 调试日志已移除
      } else {
        // console.error('未找到任务数据！')
        this.$modal.msgWarning('未找到任务数据')
      }

      // 调试日志已移除
    },

    /**
     * 处理甘特图中的任务选中
     */
    handleGanttTaskSelect(taskData) {
      // console.log('🎯 [甘特图] handleGanttTaskSelect - 甘特图任务被选中')
      // console.log('🎯 [甘特图] 接收到的taskData:', JSON.stringify(taskData, null, 2))

      // 根据任务ID找到完整的任务数据
      const task = this.tasks.find(t => t.taskId.toString() === taskData.taskId.toString())
      // console.log('🎯 [甘特图] 在tasks数组中查找结果:', task ? '找到' : '未找到')

      if (task) {
        // console.log('🎯 [甘特图] 找到的完整任务数据:', JSON.stringify(task, null, 2))
        // console.log('🎯 [甘特图] 关键字段检查:')
        // console.log('  - taskId:', task.taskId)
        // console.log('  - taskCode:', task.taskCode)
        // console.log('  - taskName:', task.taskName)
        // console.log('  - workorderCode:', task.workorderCode)

        // 设置选中状态
        this.selectedTaskId = task.taskId

        // console.log('✅ [甘特图] 发送任务选中事件到父组件:', task.taskCode)
        // 发送任务选中事件到父组件
        this.$emit('task-select', task)
      } else {
        // console.error('❌ [甘特图] 未找到对应的任务数据！')
        // console.error('❌ [甘特图] 查找条件 - taskId:', taskData.taskId)
        // console.error('❌ [甘特图] 可用tasks:', this.tasks.map(t => ({ taskId: t.taskId, taskCode: t.taskCode })))
      }
    },

    /**
     * 更新甘特图数据 - 与生产排产完全一致的逻辑
     */
    updateGanttData() {
      const ganttData = {
        data: [],
        links: []
      }
      
      // 按工单分组创建甘特图数据（与生产排产逻辑一致）
      const workorderGroups = {}
      
      // 先按创建时间倒序排列任务（最新的任务排前面）
      const sortedTasks = [...this.tasks].sort((a, b) => {
        const timeA = a.createTime || a.expectStartTime || '0000-00-00'
        const timeB = b.createTime || b.expectStartTime || '0000-00-00'
        return new Date(timeB) - new Date(timeA) // 倒序：最新的在前
      })
      
      // 按工单分组任务
      sortedTasks.forEach(task => {
        const workorderKey = task.workorderId || 'unknown'
        if (!workorderGroups[workorderKey]) {
          workorderGroups[workorderKey] = {
            workorderId: task.workorderId,
            workorderCode: task.workorderCode,
            workorderName: task.workorderName,
            productName: task.itemName, // 使用任务的产品名称作为工单产品名称
            quantity: task.workorderQuantity || task.quantity, // 优先使用工单数量
            unitOfMeasure: task.unitOfMeasure,
            tasks: []
          }
        }
        workorderGroups[workorderKey].tasks.push(task)
      })
      
      // 将工单按最新时间排序（最新的工单排前面）
      const sortedWorkorderGroups = Object.values(workorderGroups).sort((a, b) => {
        const latestTimeA = Math.max(...a.tasks.map(task => new Date(task.createTime || task.expectStartTime || '0000-00-00')))
        const latestTimeB = Math.max(...b.tasks.map(task => new Date(task.createTime || task.expectStartTime || '0000-00-00')))
        return latestTimeB - latestTimeA // 倒序：最新的在前
      })
      
      // 为每个工单生成甘特图数据
      sortedWorkorderGroups.forEach(workorderGroup => {
        // 工单节点（project类型） - 与生产排产第142行逻辑一致
        const workorderId = `MO${workorderGroup.workorderId}`
        
        let workorderText = workorderGroup.productName
        if (workorderGroup.quantity && workorderGroup.unitOfMeasure) {
          workorderText = `${workorderGroup.productName}${workorderGroup.quantity}${workorderGroup.unitOfMeasure}`
        }
        
        ganttData.data.push({
          id: workorderId,
          text: workorderText,
          type: 'project',
          open: true,
          parent: 0,
          progress: this.calculateGroupProgress(workorderGroup.tasks),
          start_date: this.getGroupStartDate(workorderGroup.tasks),
          end_date: this.getGroupEndDate(workorderGroup.tasks)
        })
        
        // 工单下的任务 - 与生产排产第163行逻辑一致
        workorderGroup.tasks.forEach(task => {
          let taskText = ''
          if (task.itemName && task.quantity && task.unitOfMeasure) {
            // 完全按照后端ProTaskController第163行逻辑：itemName + quantity + unitOfMeasure
            taskText = `${task.itemName}${task.quantity}${task.unitOfMeasure}`
          } else if (task.itemName) {
            taskText = task.itemName
          } else {
            taskText = task.processName || task.taskName || ''
          }
          
          ganttData.data.push({
            id: String(task.taskId),
            text: taskText,
            parent: workorderId,
            start_date: this.formatDateForGantt(task.expectStartTime),
            end_date: this.formatDateForGantt(task.expectEndTime),
            duration: this.calculateTaskDuration(task.expectStartTime, task.expectEndTime),
            progress: this.getTaskProgress(task),
            // 甘特图显示字段
            workCenter: task.workCenterName || task.workstationName, // 工作中心
            workCenterName: task.workCenterName || task.workstationName,
            process: task.processName, // 工序
            processName: task.processName,
            // 其他原始数据
            workstation: task.workstationName,
            routeProcess: task.processName,
            itemName: task.itemName,
            quantity: task.quantity,
            unitOfMeasure: task.unitOfMeasure,
            taskName: task.taskName,
            taskCode: task.taskCode,
            workorderCode: task.workorderCode
          })
        })
      })
      
      this.ganttTasks = ganttData
      
      // 更新甘特图
      this.$nextTick(() => {
        if (this.$refs.personnelGantt) {
          this.$refs.personnelGantt.updateGanttData()
        }
      })
    },
    
    /**
     * 格式化日期给甘特图使用
     */
    formatDateForGantt(dateTime) {
      if (!dateTime) return new Date()
      return new Date(dateTime)
    },
    
    /**
     * 计算分组进度
     */
    calculateGroupProgress(tasks) {
      if (!tasks.length) return 0
      const totalProgress = tasks.reduce((sum, task) => sum + this.getTaskProgress(task), 0)
      return totalProgress / tasks.length
    },
    
    /**
     * 获取分组开始时间
     */
    getGroupStartDate(tasks) {
      if (!tasks.length) return new Date()
      const dates = tasks.map(task => new Date(task.expectStartTime || new Date()))
      return new Date(Math.min(...dates))
    },
    
    /**
     * 获取分组结束时间
     */
    getGroupEndDate(tasks) {
      if (!tasks.length) return new Date()
      const dates = tasks.map(task => new Date(task.expectEndTime || new Date()))
      return new Date(Math.max(...dates))
    },
    
    /**
     * 计算任务持续时间（小时）
     */
    calculateTaskDuration(startTime, endTime) {
      if (!startTime || !endTime) return 8 // 默认8小时
      const start = new Date(startTime)
      const end = new Date(endTime)
      return Math.ceil((end - start) / (1000 * 60 * 60))
    },
    
    /**
     * 获取任务进度
     */
    getTaskProgress(task) {
      if (task.scheduleStatus === 'COMPLETED') return 1
      if (task.scheduleStatus === 'DISPATCHED') return 0.5
      if (task.scheduleStatus === 'SCHEDULED') return 0.2
      return 0
    },

    /**
     * 获取指定状态的任务数量
     */
    getStatusCount(status) {
      return this.tasks.filter(task =>
        task.scheduleStatus === status || task.status === status
      ).length
    }
  }
}
</script>

<style lang="scss" scoped>
.schedule-task-card {
  margin-bottom: 20px;

  .task-statistics {
    display: flex;
    justify-content: space-around;
    align-items: center;
    padding: 12px 20px;
    background-color: #f8f9fa;
    border-top: 1px solid #e6ebf5;
    border-radius: 0 0 4px 4px;

    .stat-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;

      .stat-label {
        font-size: 12px;
        color: #909399;
        font-weight: normal;
      }

      .stat-value {
        font-size: 16px;
        font-weight: 600;
        color: #303133;

        &.stat-pending {
          color: #e6a23c;
        }

        &.stat-scheduled {
          color: #409eff;
        }

        &.stat-dispatched {
          color: #67c23a;
        }

        &.stat-completed {
          color: #909399;
        }

        &.stat-selected {
          color: #f56c6c;
        }
      }
    }
  }
  
  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    
    .card-actions {
      display: flex;
      align-items: center;
      gap: 10px;
    }
  }
  
  .gantt-view-container {
    min-height: 400px;
    height: auto;
    
    .gantt-task-selector {
      margin-bottom: 15px;
      border: 1px solid #e6ebf5;
      border-radius: 4px;
      background: #fff;
      
      .task-selector-list {
        padding: 10px;
        display: flex;
        flex-wrap: wrap;
        gap: 15px;
        
        .el-checkbox {
          margin-bottom: 10px;
          white-space: nowrap;
        }
      }
    }
    
    .gantt-container {
      min-height: 400px;  /* 最小高度保证 */
      height: auto;       /* 自动高度 */
      border: 1px solid #e6ebf5;
      border-radius: 4px;
      overflow-y: auto; /* 垂直滚动条 */
      overflow-x: hidden; /* 隐藏水平滚动条，由甘特图内部处理 */

      .wrapper {
        height: auto;
        min-height: 400px;

        .container {
          height: auto;
          width: 100%;
          display: flex;
          flex-direction: column;

          .left-container {
            flex: 1;
            overflow: hidden; /* 由甘特图组件内部处理滚动 */
            position: relative;
            min-height: 350px;
            height: auto;
          }
        }
      }
    }
    
    .empty-data {
      display: flex;
      justify-content: center;
      align-items: center;
      height: 400px;
    }
  }
  
  .task-tree-container {
    min-height: 300px;
    
    .empty-data {
      display: flex;
      justify-content: center;
      align-items: center;
      height: 300px;
    }
  }
  
  .task-tree {
    .product-group {
      margin-bottom: 15px;
      border: 1px solid #e6ebf5;
      border-radius: 6px;
      
      .product-header {
        display: flex;
        align-items: center;
        padding: 12px 16px;
        background-color: #f8f9fa;
        cursor: pointer;
        border-bottom: 1px solid #e6ebf5;
        
        &:hover {
          background-color: #ecf5ff;
        }
        
        i {
          margin-right: 8px;
          color: #606266;
          transition: transform 0.3s;
        }
        
        .product-title {
          flex: 1;
          font-weight: 600;
          color: #303133;
        }
        
        .el-tag {
          margin-left: 10px;
        }
      }
      
      .product-tasks {
        .task-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px;
          border-bottom: 1px solid #f0f0f0;
          cursor: pointer;
          transition: all 0.3s;
          
          &:last-child {
            border-bottom: none;
          }
          
          &:hover {
            background-color: #f5f7fa;
          }
          
          &.selected {
            background-color: #ecf5ff;
            border-color: #409eff;
          }
          
          &.multi-selected {
            background-color: #e6f7ff;
            border-left: 3px solid #1890ff;
          }
          
          .task-checkbox {
            margin-right: 12px;
            display: flex;
            align-items: center;
          }
          
          .task-info {
            flex: 1;
            
            .task-header {
              display: flex;
              align-items: center;
              margin-bottom: 8px;
              
              .task-name {
                font-weight: 600;
                color: #303133;
                margin-right: 12px;
              }
              
              .task-code {
                color: #909399;
                font-size: 12px;
                margin-right: 12px;
              }
            }
            
            .task-details {
              .detail-row {
                display: flex;
                align-items: center;
                margin-bottom: 4px;
                font-size: 13px;
                
                &:last-child {
                  margin-bottom: 0;
                }
                
                .label {
                  color: #909399;
                  margin-right: 6px;
                  min-width: 60px;
                }
                
                .value {
                  color: #606266;
                  margin-right: 20px;
                }
              }
            }
          }
          
          .task-actions {
            display: flex;
            flex-direction: column;
            gap: 8px;
            
            .el-button {
              min-width: 60px;
            }
          }
        }
      }
    }
  }
}

// 响应式设计
@media (max-width: 768px) {
  .task-tree {
    .product-group {
      .product-tasks {
        .task-item {
          flex-direction: column;
          align-items: flex-start;
          
          .task-info {
            width: 100%;
            margin-bottom: 10px;
          }
          
          .task-actions {
            flex-direction: row;
            width: 100%;
            justify-content: flex-end;
          }
        }
      }
    }
  }
}
</style>