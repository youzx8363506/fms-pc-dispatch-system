<template>
  <div class="personnel-gantt-container">
    <!-- 甘特图容器 -->
    <div 
      ref="gantt" 
      class="gantt-container"
      v-loading="loading"
      element-loading-text="加载甘特图数据..."
    ></div>
  </div>
</template>

<script>
import { gantt } from 'dhtmlx-gantt'

export default {
  name: 'PersonnelGanttChart',
  props: {
    tasks: {
      type: Object,
      default() {
        return { data: [], links: [] }
      }
    },
    loading: {
      type: Boolean,
      default: false
    }
  },
  
  data() {
    return {
      ganttInstance: null,
      updateTimer: null, // 防抖定时器
      dispatchHandler: null // 派工处理函数引用
    }
  },
  
  computed: {
    /**
     * 处理传入的甘特图数据 - 直接使用父组件传入的数据格式
     */
    processedTasks() {
      // 如果传入的tasks已经是正确的甘特图格式，直接使用
      if (this.tasks && this.tasks.data && Array.isArray(this.tasks.data)) {
        return this.tasks
      }
      
      // 否则返回空数据
      return {
        data: [],
        links: []
      }
    }
  },
  
  watch: {
    tasks: {
      handler(newTasks, oldTasks) {
        // 性能优化：使用防抖和更精确的比较
        if (!this.compareTasksEqual(newTasks, oldTasks)) {
          this.debouncedUpdateGanttData()
        }
      },
      deep: false, // 降低深度监听开销
      immediate: true
    }
  },
  
  mounted() {
    this.initGantt()
  },
  
  beforeDestroy() {
    // 清理定时器
    if (this.updateTimer) {
      clearTimeout(this.updateTimer)
    }
    
    // 清理全局函数
    if (this.dispatchHandler && window.handleDispatchTask === this.dispatchHandler) {
      delete window.handleDispatchTask
    }
    
    // 清理甘特图
    if (this.ganttInstance) {
      try {
        gantt.ext.tooltips && gantt.ext.tooltips.tooltip && gantt.ext.tooltips.tooltip.hide()
      } catch (e) {
        // 忽略错误
      }
      gantt.clearAll()
    }
  },
  
  methods: {
    /**
     * 性能优化：任务数据比较方法
     */
    compareTasksEqual(newTasks, oldTasks) {
      // 快速比较
      if (!newTasks || !oldTasks) return false
      if (!newTasks.data || !oldTasks.data) return false
      if (newTasks.data.length !== oldTasks.data.length) return false
      
      // 简单比较第一个和最后一个任务的ID
      if (newTasks.data.length > 0) {
        const newFirst = newTasks.data[0]
        const oldFirst = oldTasks.data[0]
        const newLast = newTasks.data[newTasks.data.length - 1]
        const oldLast = oldTasks.data[oldTasks.data.length - 1]
        
        if (newFirst.id !== oldFirst.id || newLast.id !== oldLast.id) {
          return false
        }
      }
      
      return true
    },
    
    /**
     * 性能优化：防抖更新方法
     */
    debouncedUpdateGanttData() {
      if (this.updateTimer) {
        clearTimeout(this.updateTimer)
      }
      
      this.updateTimer = setTimeout(() => {
        this.updateGanttData()
      }, 300) // 300ms 防抖延迟
    },
    
    /**
     * 初始化甘特图 - 极简版本
     */
    initGantt() {
      try {
        // 最基础的配置
        gantt.config.readonly = true
        gantt.config.grid_width = 650 // 增加网格宽度以容纳更多字段
        gantt.config.drag_move = false
        gantt.config.drag_resize = false
        gantt.config.drag_progress = false
        
        // 简单的列配置 - 添加工作中心、工序、开始时间、结束时间字段
        gantt.config.columns = [
          { name: 'text', label: '任务名称', tree: true, width: 150 },
          { 
            name: 'workCenter', 
            label: '工作中心', 
            width: 100,
            template: (task) => {
              if (task.type === 'project') return ''
              return task.workCenter || task.workCenterName || ''
            }
          },
          { 
            name: 'process', 
            label: '工序', 
            width: 100,
            template: (task) => {
              if (task.type === 'project') return ''
              return task.process || task.processName || ''
            }
          },
          { 
            name: 'start_date', 
            label: '开始时间', 
            width: 120,
            template: (task) => {
              if (task.type === 'project') return ''
              return task.start_date ? gantt.date.date_to_str('%Y-%m-%d %H:%i')(task.start_date) : ''
            }
          },
          { 
            name: 'end_date', 
            label: '结束时间', 
            width: 120,
            template: (task) => {
              if (task.type === 'project') return ''
              return task.end_date ? gantt.date.date_to_str('%Y-%m-%d %H:%i')(task.end_date) : ''
            }
          },
          { 
            name: 'operation', 
            label: '操作', 
            width: 80,
            template: (task) => {
              if (task.type === 'project') return ''
              return `<button class="dispatch-btn" onclick="window.handleDispatchTask('${task.id}')">派工</button>`
            }
          }
        ]
        
        // 初始化甘特图
        gantt.init(this.$refs.gantt)
        
        // 设置全局派工处理函数
        this.setupGlobalDispatchHandler()
        
        this.ganttInstance = gantt
      } catch (error) {
        console.error('甘特图初始化失败:', error)
      }
    },
    
    /**
     * 设置全局派工处理函数 - 优化版本（加入详细日志）
     */
    setupGlobalDispatchHandler() {
      // 调试日志已移除
      
      // 保存组件实例的引用
      const self = this
      
      // 创建处理函数
      this.dispatchHandler = function(taskId) {
        // 调试日志已移除
        // 调试日志已移除
        console.log('当前时间:', new Date().toLocaleString())
        
        try {
          // 获取任务数据 - 使用缓存避免重复查询
          const task = gantt.getTask(taskId)
          // 调试日志已移除
          
          if (task && task.type !== 'project') {
            // 调试日志已移除
            
            // 构造事件数据对象
            const eventData = {
              taskId: task.id,
              taskName: task.text,
              taskCode: task.taskCode,
              itemName: task.product || task.productName,
              processName: task.process || task.processName,
              workorderCode: task.workorderCode,
              quantity: task.quantity || task.planQuantity,
              unitOfMeasure: task.unitOfMeasure,
              scheduleStatus: task.scheduleStatus,
              ticketStatus: task.ticketStatus,
              startTime: task.start_date,
              endTime: task.end_date
            }
            
            // 调试日志已移除
            // 调试日志已移除
            // 调试日志已移除
            // 调试日志已移除
            
            // 发送派工事件到父组件
            self.$emit('dispatch-task', eventData)
            // 调试日志已移除
          } else {
            console.warn('任务验证失败 - task:', task, 'taskId:', taskId)
            if (!task) {
              console.error('未找到taskId对应的任务:', taskId)
            } else if (task.type === 'project') {
              console.warn('跳过项目类型任务:', task.type)
            }
          }
        } catch (error) {
          console.error('派工处理失败:', error)
          console.error('错误堆栈:', error.stack)
          self.$message && self.$message.error('派工操作失败')
        }
      }
      
      // 设置全局函数 - 避免重复设置
      if (!window.handleDispatchTask) {
        // 调试日志已移除
        window.handleDispatchTask = this.dispatchHandler
        // 调试日志已移除
      } else {
        // 调试日志已移除
        window.handleDispatchTask = this.dispatchHandler
      }
      
      // 调试日志已移除
    },
    
    /**
     * 更新甘特图数据 - 优化版本
     */
    updateGanttData() {
      if (!this.ganttInstance || !this.$refs.gantt) return
      
      const processedData = this.processedTasks
      
      // 性能优化：避免不必要的清理
      const currentTaskCount = gantt.getTaskCount ? gantt.getTaskCount() : 0
      const newTaskCount = processedData.data ? processedData.data.length : 0
      
      // 如果都是空数据，不需要操作
      if (currentTaskCount === 0 && newTaskCount === 0) {
        return
      }
      
      // 如果新数据为空，清理并返回
      if (newTaskCount === 0) {
        gantt.clearAll()
        return
      }
      
      // 性能优化：使用静默模式更新
      gantt.silent(function() {
        gantt.clearAll()
        gantt.parse(processedData)
      })
      
      // 批量更新后统一渲染
      this.addTodayMarker()
      gantt.render()
    },
    
    /**
     * 添加今日标记线 - 简化版本
     */
    addTodayMarker() {
      // 暂时禁用今日标记线以提升性能
    },
    
    /**
     * 处理刷新
     */
    handleRefresh() {
      this.$emit('refresh')
    }
  }
}
</script>

<style lang="scss" scoped>
@import "~dhtmlx-gantt/codebase/dhtmlxgantt.css";

.personnel-gantt-container {
  height: 100%;
  
  .gantt-container {
    height: 100%;
    width: 100%;
    min-height: 400px;
    border: 1px solid #e6ebf5;
    border-radius: 4px;
  }
}
</style>

<style>
/* 甘特图样式覆盖 */
.gantt_tree_icon.gantt_file, 
.gantt_tree_icon.gantt_folder_open, 
.gantt_tree_icon.gantt_folder_closed {
  width: 10px; 
  background-image: none;
}

.gantt_task_line {
  height: 18px !important;
  line-height: 18px !important;
  margin-top: 8px;
  border: none !important;
  border-radius: 9px;
}

.gantt_grid_data .gantt_row.odd:hover, 
.gantt_grid_data .gantt_row:hover {
  background-color: #f3f1fe !important;
}

.gantt_grid_data .gantt_row.gantt_selected, 
.gantt_grid_data .gantt_row.odd.gantt_selected, 
.gantt_task_row.gantt_selected {
  background-color: #f3f1fe !important;
}

.gantt_task_row.gantt_selected .gantt_task_cell {
  border-right-color: #f3f1fe !important;
}

.today-marker {
  background-color: #f4ae05;
  opacity: 0.8;
}

.gantt-urgent-task .gantt_task_line {
  box-shadow: 0 0 5px rgba(255, 0, 0, 0.5);
  border: 1px solid #ff4d4f !important;
}

.gantt-issued-task .gantt_task_line {
  border: 1px solid #52c41a !important;
}

/* 项目行样式 */
.gantt_row[data-task-type="project"] {
  background-color: #fafafa !important;
  font-weight: 600;
}

.gantt_row[data-task-type="project"] .gantt_cell {
  border-bottom: 1px solid #d9d9d9 !important;
}

/* 派工按钮样式 */
.dispatch-btn {
  background: #409eff;
  color: white;
  border: 1px solid #409eff;
  border-radius: 3px;
  padding: 2px 8px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.3s;
  min-width: 40px;
  outline: none;
}

.dispatch-btn:hover {
  background: #66b1ff;
  border-color: #66b1ff;
}

.dispatch-btn-disabled {
  background: #c0c4cc;
  color: white;
  border: 1px solid #c0c4cc;
  border-radius: 3px;
  padding: 2px 8px;
  font-size: 12px;
  cursor: not-allowed;
  min-width: 40px;
  outline: none;
}

.dispatch-btn-disabled:hover {
  background: #c0c4cc;
  border-color: #c0c4cc;
}
</style>