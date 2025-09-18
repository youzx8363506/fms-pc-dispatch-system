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
     * 初始化甘特图 - 优化版本（增强时间显示精度）
     */
    initGantt() {
      try {
        // 启用必要的插件
        gantt.plugins({
          marker: true,       // 启用标记线功能
          tooltip: true,      // 启用增强工具提示
          multiselect: true   // 启用多选
        })

        // 最基础的配置
        gantt.config.readonly = true
        gantt.config.grid_width = 650 // 增加网格宽度以容纳更多字段
        gantt.config.drag_move = false
        gantt.config.drag_resize = false
        gantt.config.drag_progress = false

        // 滚动配置
        gantt.config.scroll_on_load = true
        gantt.config.auto_scroll = true
        gantt.config.auto_scroll_speed = 40

        // 🔧 时间精度配置优化
        gantt.config.date_format = "%Y-%m-%d %H:%i:%s"  // 支持秒级精度
        gantt.config.scale_height = 60  // 增加时间轴高度
        gantt.config.time_step = 30     // 30分钟刻度，更精细
        gantt.config.min_column_width = 50  // 最小列宽
        gantt.config.fit_tasks = false     // 不自动适应，支持水平滚动

        // 自适应高度配置
        gantt.config.autosize = 'y'
        gantt.config.autosize_min_width = 1200  // 增加最小宽度
        gantt.config.row_height = 35
        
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
            width: 140,
            template: (task) => {
              if (task.type === 'project') return ''
              return task.start_date ? gantt.date.date_to_str('%m-%d %H:%i')(task.start_date) : ''
            }
          },
          {
            name: 'end_date',
            label: '结束时间',
            width: 140,
            template: (task) => {
              if (task.type === 'project') return ''
              return task.end_date ? gantt.date.date_to_str('%m-%d %H:%i')(task.end_date) : ''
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

        // 🔧 配置多级时间刻度
        this.setupTimeScales()

        // 🔧 配置缩放功能
        this.setupZoomConfig()

        // 初始化甘特图
        gantt.init(this.$refs.gantt)

        // 设置全局派工处理函数
        this.setupGlobalDispatchHandler()

        // 添加任务行点击事件监听器
        this.setupTaskClickHandler()

        this.ganttInstance = gantt
      } catch (error) {
        // console.error('甘特图初始化失败:', error)
      }
    },

    /**
     * 🔧 配置多级时间刻度 - 提供精细的时间显示
     */
    setupTimeScales() {
      // 定义格式化函数
      const weekScaleTemplate = function (date) {
        const dateToStr = gantt.date.date_to_str("%m月%d日")
        const endDate = gantt.date.add(gantt.date.add(date, 1, "week"), -1, "day")
        return dateToStr(date) + " - " + dateToStr(endDate)
      }

      const dayTemplate = function(date) {
        const dateToStr = gantt.date.date_to_str("%m月%d日")
        const weekDay = gantt.date.date_to_str("%D")
        return dateToStr(date) + "(" + weekDay(date) + ")"
      }

      const hourRangeFormat = function(step) {
        return function(date) {
          const hourToStr = gantt.date.date_to_str("%H:%i")
          const intervalEnd = new Date(gantt.date.add(date, step, "hour") - 1)
          return hourToStr(date) + "-" + hourToStr(intervalEnd)
        }
      }

      // 🎯 精细的多级时间刻度配置
      gantt.config.scales = [
        // 第一级：日期 + 星期
        {
          unit: "day",
          step: 1,
          format: dayTemplate,
          css: function(date) {
            return (date.getDay() === 0 || date.getDay() === 6) ? "weekend-scale" : ""
          }
        },
        // 第二级：小时刻度（每2小时显示）
        {
          unit: "hour",
          step: 2,
          format: "%H:%i"
        }
      ]

      // 中文本地化
      gantt.i18n.setLocale("cn")
    },

    /**
     * 🔧 配置缩放功能 - 支持时间范围调整
     */
    setupZoomConfig() {
      const weekScaleTemplate = function (date) {
        const dateToStr = gantt.date.date_to_str("%m月%d日")
        const endDate = gantt.date.add(gantt.date.add(date, 1, "week"), -1, "day")
        return dateToStr(date) + " - " + dateToStr(endDate)
      }

      const dayTemplate = function(date) {
        const dateToStr = gantt.date.date_to_str("%m月%d日")
        const weekDay = gantt.date.date_to_str("%D")
        return dateToStr(date) + "(" + weekDay(date) + ")"
      }

      const hourRangeFormat = function(step) {
        return function(date) {
          const hourToStr = gantt.date.date_to_str("%H:%i")
          const intervalEnd = new Date(gantt.date.add(date, step, "hour") - 1)
          return hourToStr(date) + "-" + hourToStr(intervalEnd)
        }
      }

      // 🎯 多级缩放配置
      const zoomConfig = {
        min_column_width: 40,
        max_column_width: 300,
        levels: [
          {
            name: "month",
            scales: [
              {unit: "month", format: "%Y年%m月", step: 1},
              {unit: "week", format: weekScaleTemplate, step: 1}
            ]
          },
          {
            name: "week",
            scales: [
              {unit: "week", format: weekScaleTemplate, step: 1},
              {unit: "day", format: dayTemplate, step: 1}
            ]
          },
          {
            name: "day",
            scales: [
              {unit: "day", format: dayTemplate, step: 1},
              {unit: "hour", format: hourRangeFormat(6), step: 6}
            ]
          },
          {
            name: "hour",
            scales: [
              {unit: "day", format: dayTemplate, step: 1},
              {unit: "hour", format: hourRangeFormat(2), step: 2}
            ]
          },
          {
            name: "minute",
            scales: [
              {unit: "day", format: dayTemplate, step: 1},
              {unit: "hour", format: "%H:%i", step: 1}
            ]
          }
        ],
        useKey: "ctrlKey",
        trigger: "wheel",
        element: function() {
          return gantt.$root.querySelector(".gantt_task")
        }
      }

      // 启用缩放插件
      gantt.ext.zoom.init(zoomConfig)
      gantt.ext.zoom.setLevel("hour") // 默认设置为小时级别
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
        // console.log('当前时间:', new Date().toLocaleString())
        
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
            // console.warn('任务验证失败 - task:', task, 'taskId:', taskId)
            if (!task) {
              // console.error('未找到taskId对应的任务:', taskId)
            } else if (task.type === 'project') {
              // console.warn('跳过项目类型任务:', task.type)
            }
          }
        } catch (error) {
          // console.error('派工处理失败:', error)
          // console.error('错误堆栈:', error.stack)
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
     * 设置任务点击处理函数
     */
    setupTaskClickHandler() {
      const self = this

      // 监听任务行点击事件
      gantt.attachEvent('onTaskClick', function(id, e) {
        // console.log('=== 任务行点击事件触发 ===', id)

        // 如果点击的是派工按钮，不处理选中事件
        if (e.target && (e.target.classList.contains('dispatch-btn') || e.target.onclick)) {
          // console.log('点击的是派工按钮，跳过任务选中')
          return true
        }

        try {
          // 获取任务数据
          const task = gantt.getTask(id)
          // console.log('点击的任务数据:', task)

          if (task && task.type !== 'project') {
            // 构造任务选中事件数据
            const taskSelectData = {
              taskId: task.id,
              taskCode: task.taskCode || task.id,
              taskName: task.text,
              itemName: task.itemName || task.text,
              processName: task.process || task.processName,
              workorderCode: task.workorderCode,
              workorderName: task.workorderName,
              quantity: task.quantity || task.planQuantity,
              unitOfMeasure: task.unitOfMeasure,
              workstationName: task.workCenter || task.workCenterName,
              expectStartTime: task.start_date,
              expectEndTime: task.end_date,
              scheduleStatus: task.scheduleStatus
            }

            // console.log('发送任务选中事件:', taskSelectData)
            // 发送任务选中事件到父组件
            self.$emit('task-select', taskSelectData)

            return true
          } else {
            // console.log('跳过项目类型任务或无效任务')
            return true
          }
        } catch (error) {
          // console.error('任务点击处理失败:', error)
          return true
        }
      })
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

      // 自动调整甘特图高度以适应数据量
      this.$nextTick(() => {
        this.adjustGanttHeight()
      })
    },
    
    /**
     * 添加今日标记线 - 简化版本
     */
    addTodayMarker() {
      // 暂时禁用今日标记线以提升性能
    },

    /**
     * 自动调整甘特图高度以适应数据量
     */
    adjustGanttHeight() {
      try {
        if (!this.ganttInstance || !this.$refs.gantt) return

        const taskCount = this.processedTasks.data ? this.processedTasks.data.length : 0
        if (taskCount === 0) return

        // 计算所需高度：行高35px * 任务数量 + 表头高度50px + 时间轴高度60px + 滚动条高度20px
        const headerHeight = 50
        const timeAxisHeight = 60
        const scrollBarHeight = 20
        const rowHeight = 35
        const calculatedHeight = Math.min(taskCount * rowHeight + headerHeight + timeAxisHeight + scrollBarHeight, 600) // 最大600px
        const minHeight = 400

        const finalHeight = Math.max(calculatedHeight, minHeight)

        // 更新甘特图容器高度
        if (this.$refs.gantt) {
          this.$refs.gantt.style.height = `${finalHeight}px`
        }

        // 通知甘特图重新调整大小
        setTimeout(() => {
          if (this.ganttInstance && gantt.setSizes) {
            gantt.setSizes()
          }
        }, 100)
      } catch (error) {
        // console.error('调整甘特图高度失败:', error)
      }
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
  overflow: hidden; /* 父容器隐藏溢出 */

  .gantt-container {
    height: 100%;
    width: 100%;
    min-height: 400px;
    border: 1px solid #e6ebf5;
    border-radius: 4px;
    overflow: auto; /* 甘特图容器允许滚动 */
    position: relative;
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

/* 🔧 优化时间显示样式 */
.weekend-scale {
  background: #f5f7fa !important;
  color: #909399 !important;
}

/* 时间轴样式优化 */
.gantt_scale_line {
  border-bottom: 1px solid #e4e7ed;
  font-size: 12px;
  font-weight: 500;
}

.gantt_scale_cell {
  color: #606266;
  text-align: center;
  border-right: 1px solid #ebeef5;
}

/* 甘特图时间刻度hover效果 */
.gantt_scale_cell:hover {
  background-color: #f0f9ff;
}

/* 今日标记线样式 */
.gantt_marker {
  background-color: #f56c6c;
  opacity: 0.8;
  width: 2px !important;
  z-index: 10;
}

/* 缩放提示文字 */
.gantt_container::after {
  content: "💡 提示：按住Ctrl+滚轮可缩放时间精度";
  position: absolute;
  bottom: 5px;
  right: 10px;
  font-size: 11px;
  color: #909399;
  background: rgba(255, 255, 255, 0.9);
  padding: 2px 6px;
  border-radius: 3px;
  pointer-events: none;
  z-index: 100;
}
</style>