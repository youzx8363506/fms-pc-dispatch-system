<template>
  <div class="personnel-gantt-integration" :class="{ 'fullscreen-mode': isFullScreen }">
    <!-- 全屏模式下的顶部工具栏 -->
    <div v-if="isFullScreen" class="fullscreen-toolbar">
      <div class="toolbar-left">
        <h3>人员任务甘特图 - 全屏模式</h3>

        <!-- 全屏模式下的状态信息显示区域 -->
        <div class="fullscreen-status-area">
          <div v-if="statusMessages.length > 0" class="status-messages-fullscreen">
            <div
              v-for="(message, index) in statusMessages.slice(-2)"
              :key="message.id"
              :class="['status-message-mini', `status-${message.type}`]"
            >
              <i :class="getStatusIcon(message.type)"></i>
              <span class="message-text">{{ message.text }}</span>
              <span class="message-time">{{ formatTime(message.timestamp) }}</span>
            </div>
          </div>
        </div>
      </div>
      <div class="toolbar-right">
        <el-button-group>
          <el-button 
            size="small"
            :type="viewMode === 'day' ? 'primary' : ''" 
            @click="setViewMode('day')">
            日视图
          </el-button>
          <el-button 
            size="small"
            :type="viewMode === 'week' ? 'primary' : ''" 
            @click="setViewMode('week')">
            周视图
          </el-button>
          <el-button 
            size="small"
            :type="viewMode === 'month' ? 'primary' : ''" 
            @click="setViewMode('month')">
            月视图
          </el-button>
        </el-button-group>
        <el-button 
          type="danger" 
          size="small"
          icon="el-icon-close" 
          @click="exitFullScreen">
          退出全屏 (ESC)
        </el-button>
      </div>
    </div>
    
    <!-- 超紧凑的控制栏 -->
    <div v-if="!isFullScreen" class="gantt-compact-toolbar">
      <div class="toolbar-content">
        <!-- 左侧：标题和快捷统计 -->
        <div class="toolbar-left">
          <i class="el-icon-s-grid"></i>
          <span class="toolbar-title">甘特图</span>
          <span class="quick-stats">{{ taskStatistics.totalTasks }}任务</span>
          <span class="quick-stats progress" v-if="taskStatistics.inProgressTasks > 0">
            {{ taskStatistics.inProgressTasks }}进行中
          </span>
        </div>

        <!-- 中间：主要控制按钮 -->
        <div class="toolbar-center" v-if="!isIntegratedCollapsed">
          <el-button-group class="view-controls">
            <el-button size="mini" :type="viewMode === 'day' ? 'primary' : ''" @click="setViewMode('day')">日</el-button>
            <el-button size="mini" :type="viewMode === 'week' ? 'primary' : ''" @click="setViewMode('week')">周</el-button>
            <el-button size="mini" :type="viewMode === 'month' ? 'primary' : ''" @click="setViewMode('month')">月</el-button>
          </el-button-group>

          <el-button-group class="display-controls">
            <el-button size="mini" :type="displayMode === 'merged' ? 'primary' : ''" @click="setDisplayMode('merged')" icon="el-icon-connection"></el-button>
            <el-button size="mini" :type="displayMode === 'detailed' ? 'primary' : ''" @click="setDisplayMode('detailed')" icon="el-icon-menu"></el-button>
          </el-button-group>

          <el-button size="mini" type="info" icon="el-icon-full-screen" @click="enterFullScreen"></el-button>
        </div>

        <!-- 右侧：统计和收起按钮 -->
        <div class="toolbar-right">
          <span class="compact-stat" v-if="!isIntegratedCollapsed && taskStatistics.completedTasks > 0">
            完成{{ taskStatistics.completedTasks }}
          </span>
          <span class="compact-stat workload" v-if="!isIntegratedCollapsed && taskStatistics.workloadPercentage > 0">
            {{ taskStatistics.workloadPercentage }}%
          </span>
          <el-button
            type="text"
            size="mini"
            :icon="isIntegratedCollapsed ? 'el-icon-arrow-down' : 'el-icon-arrow-up'"
            class="collapse-toggle"
            @click="toggleIntegratedCollapse"
          >
          </el-button>
        </div>
      </div>
    </div>

    <!-- 甘特图统计区域 -->
    <div v-if="!isFullScreen && !isIntegratedCollapsed" class="gantt-statistics-section">
      <div class="stats-container">
        <div class="stats-grid">
          <div class="stat-card total">
            <div class="stat-icon">
              <i class="el-icon-s-data"></i>
            </div>
            <div class="stat-content">
              <div class="stat-value">{{ taskStatistics.totalTasks || 0 }}</div>
              <div class="stat-label">任务总数</div>
            </div>
          </div>

          <div class="stat-card completed">
            <div class="stat-icon">
              <i class="el-icon-circle-check"></i>
            </div>
            <div class="stat-content">
              <div class="stat-value">{{ taskStatistics.completedTasks || 0 }}</div>
              <div class="stat-label">已完成</div>
            </div>
          </div>

          <div class="stat-card progress">
            <div class="stat-icon">
              <i class="el-icon-loading"></i>
            </div>
            <div class="stat-content">
              <div class="stat-value">{{ taskStatistics.inProgressTasks || 0 }}</div>
              <div class="stat-label">进行中</div>
            </div>
          </div>

          <div class="stat-card overdue">
            <div class="stat-icon">
              <i class="el-icon-warning"></i>
            </div>
            <div class="stat-content">
              <div class="stat-value">{{ taskStatistics.overdueTasks || 0 }}</div>
              <div class="stat-label">延期任务</div>
            </div>
          </div>
        </div>
      </div>
    </div>


    <!-- 甘特图主体区域 -->
    <div class="gantt-main-section">
      <!-- 甘特图标题栏 -->
      <div class="gantt-main-header">
        <div class="main-title">
          <h4>
            <i class="el-icon-s-grid"></i>
            甘特图视图
          </h4>
        </div>
        <div class="main-header-right">
          <el-button
            type="text"
            size="mini"
            :icon="isGanttCollapsed ? 'el-icon-arrow-down' : 'el-icon-arrow-up'"
            class="gantt-collapse-btn"
            @click="toggleGanttCollapse"
          >
            {{ isGanttCollapsed ? '展开甘特图' : '收起甘特图' }}
          </el-button>
        </div>
      </div>

      <!-- 甘特图内容区域 -->
      <el-collapse-transition>
        <div v-show="!isGanttCollapsed" class="gantt-main-content">
          <div
            ref="ganttContainer"
            class="gantt-container"
            :class="{ 'full-screen': isFullScreen }"
            :style="{ height: isFullScreen ? 'calc(100vh - 200px)' : '450px' }">
            <div id="gantt_here" style="width: 100%; height: 100%;"></div>
          </div>

          <!-- 甘特图图例 -->
          <div class="gantt-legend">
            <div class="legend-title">状态图例：</div>
            <div class="legend-items">
              <span class="legend-item">
                <span class="legend-color status-pending"></span>
                待开始
              </span>
              <span class="legend-item">
                <span class="legend-color status-dispatched"></span>
                已派工
              </span>
              <span class="legend-item">
                <span class="legend-color status-issued"></span>
                已发放
              </span>
              <span class="legend-item">
                <span class="legend-color status-progress"></span>
                进行中
              </span>
              <span class="legend-item">
                <span class="legend-color status-completed"></span>
                已完成
              </span>
              <span class="legend-item">
                <span class="legend-color status-recalled"></span>
                已回收
              </span>
              <span class="legend-item">
                <span class="legend-color status-cancelled"></span>
                已取消
              </span>
              <span class="legend-item urgent-legend">
                <span class="legend-color urgent-task"></span>
                紧急任务
              </span>
            </div>
          </div>
        </div>
      </el-collapse-transition>
    </div>
  </div>
</template>

<script>
import { gantt } from 'dhtmlx-gantt'
import 'dhtmlx-gantt/codebase/dhtmlxgantt.css'
import { getGanttChartData, getWorkTicketsByTaskCode } from '@/api/mes/dispatch/personnelTaskIntegration'

export default {
  name: 'PersonnelGanttIntegration',
  
  props: {
    taskData: {
      type: Array,
      default: () => []
    },
    // 指定任务ID，用于获取特定任务的派工记录
    taskId: {
      type: String,
      default: ''
    }
  },

  watch: {
    // 监听父组件传递的taskData变化
    taskData: {
      handler(newData) {
        if (newData && newData.length > 0) {
          // // console.log('📊 [甘特图] taskData发生变化，重新渲染甘特图', newData.length, '条数据')
          // 直接使用传递的数据，不调用API
          this.realGanttData = newData
          this.updateTaskStatistics(newData)
          this.updateGanttData(newData)

          // 显示数据加载成功的状态消息
          this.addStatusMessage(`甘特图数据已更新，共${newData.length}条任务`, 'success', 3000)
        } else {
          // // console.log('📊 [甘特图] taskData为空，清空甘特图')
          this.realGanttData = []
          this.updateTaskStatistics([])
          this.clearGanttData()

          // 显示数据清空的状态消息
          this.addStatusMessage('甘特图数据已清空', 'info', 2000)
        }
      },
      immediate: false, // 不立即执行，避免重复调用
      deep: true
    },

    // 监听taskId变化 - 仅作为兜底，正常情况下应该使用taskData
    taskId: {
      handler(newTaskId) {
        if (newTaskId) {
          // // console.log('📊 [甘特图] taskId发生变化:', newTaskId)
          // 只有在没有父组件数据时才调用API
          if (!this.taskData || this.taskData.length === 0) {
            // // console.log('⚠️ [甘特图] 父组件无数据，调用API作为兜底')
            this.loadGanttData()
          } else {
            // // console.log('✅ [甘特图] 父组件有数据，跳过API调用')
          }
        }
      },
      immediate: false
    }
  },

  data() {
    return {
      viewMode: 'day',
      displayMode: 'detailed', // 新增：显示模式 merged(合并) or detailed(详细)
      isFullScreen: false,
      ganttInstance: null,

      // 状态消息计数器（仅用于生成ID）
      messageIdCounter: 0,
      loading: false,
      realGanttData: [], // 真实API数据
      taskStatistics: {
        totalTasks: 0,
        inProgressTasks: 0,
        completedTasks: 0,
        workloadPercentage: 0
      },
      // API数据为空时的空状态
      emptyData: [],
      // 整合区域的折叠状态（合并原来的统计和头部折叠状态）
      isIntegratedCollapsed: true,
      // 甘特图主体区域的折叠状态
      isGanttCollapsed: false
    }
  },
  
  computed: {
    // 暂无计算属性
  },
  
  watch: {
    taskData: {
      handler(newData) {
        this.updateTaskStatistics(newData)
        this.updateGanttData(newData)
      },
      deep: true,
      immediate: true
    }
  },
  
  mounted() {
    this.$nextTick(() => {
      // 确保容器尺寸
      const container = document.getElementById('gantt_here')
      if (container) {
        container.style.width = '100%'
        container.style.height = '100%'

        // 延迟初始化，确保DOM完全渲染
        setTimeout(() => {
          this.initGantt()
          
          // 延迟初始化甘特图数据，确保甘特图完全初始化
          setTimeout(() => {
            if (this.ganttInstance) {
              try {
                gantt.render()
                // 再次强制调整大小
                setTimeout(() => {
                  if (gantt.setSizes) {
                    gantt.setSizes()
                  }
                }, 50)
              } catch (error) {
                // // console.warn('甘特图渲染时出错:', error)
              }
            }
          }, 300)
        }, 100)
      } else {
        // // console.warn('甘特图容器未找到')
      }
    })
    
    // 添加ESC键监听，用于退出全屏
    this.handleEscKey = (e) => {
      if (e.key === 'Escape' && this.isFullScreen) {
        this.exitFullScreen()
      }
    }
    document.addEventListener('keydown', this.handleEscKey)
    
    // 监听窗口大小变化，重新渲染甘特图
    this.handleResize = () => {
      if (this.ganttInstance && gantt.config) {
        try {
          gantt.render()
        } catch (error) {
          // // console.warn('甘特图重新渲染时出错，将重新初始化:', error)
          // 如果渲染失败，尝试重新调整大小
          this.$nextTick(() => {
            if (gantt.setSizes) {
              gantt.setSizes()
            }
          })
        }
      }
    }
    window.addEventListener('resize', this.handleResize)
  },

  // 处理Tab切换激活时的滚动条重绘
  activated() {
    this.$nextTick(() => {
      // console.log('🎯 [Tab激活] 组件被激活，强制重新绘制滚动条')
      setTimeout(() => {
        this.forceScrollbarDisplay()

        // 重新设置甘特图尺寸
        if (this.ganttInstance && gantt.setSizes) {
          gantt.setSizes()
        }

        // 特别处理水平滚动条显示
        const ganttContainer = document.querySelector('#gantt_here')
        if (ganttContainer) {
          // 强制设置最小宽度触发水平滚动
          ganttContainer.style.minWidth = '1200px'

          // 查找并强制显示DHTMLX水平滚动条
          setTimeout(() => {
            const horScrollElements = [
              document.querySelector('.gantt_hor_scroll'),
              document.querySelector('.dhx_scroll_hor'),
              document.querySelector('[class*="gantt_hor"]'),
              document.querySelector('[class*="scroll"][class*="hor"]')
            ].filter(Boolean)

            horScrollElements.forEach(el => {
              if (el) {
                // 强制显示并设置样式
                el.style.setProperty('height', '18px', 'important')
                el.style.setProperty('background-color', '#e4e7ed', 'important')
                el.style.setProperty('opacity', '1', 'important')
                el.style.setProperty('visibility', 'visible', 'important')
                el.style.setProperty('display', 'block', 'important')
                el.style.setProperty('z-index', '10000', 'important')
                el.style.setProperty('position', 'relative', 'important')
                // console.log('🔧 [Tab激活] 修复水平滚动条样式', el.className)
              }
            })
          }, 100)
        }
      }, 200)
    })
  },

  beforeDestroy() {
    // 清理定时器
    if (this.markerUpdateInterval) {
      clearInterval(this.markerUpdateInterval)
      this.markerUpdateInterval = null
    }
    
    // 销毁甘特图实例
    if (this.ganttInstance) {
      try {
        gantt.clearAll()
        gantt.destructor()
      } catch (error) {
        // // console.warn('销毁甘特图时出错:', error)
      }
      this.ganttInstance = null
    }
    
    // 清理全屏状态
    if (this.isFullScreen) {
      document.body.classList.remove('gantt-fullscreen')
    }
    
    // 移除事件监听
    if (this.handleEscKey) {
      document.removeEventListener('keydown', this.handleEscKey)
    }
    
    if (this.handleResize) {
      window.removeEventListener('resize', this.handleResize)
    }
  },
  
  created() {
    // 🔧 修复：不在组件创建时立即加载数据，等待父组件传递数据或taskId变化
    // // console.log('📊 [甘特图] 组件创建，等待数据传递')

    // 添加欢迎消息
    this.$nextTick(() => {
      this.addStatusMessage('人员任务甘特图已加载，等待数据...', 'info', 0)
    })
  },
  
  methods: {
    // ===================== 状态消息管理方法 =====================

    /**
     * 添加状态消息（发送到父组件）
     * @param {String} text 消息文本
     * @param {String} type 消息类型：success, warning, error, info
     * @param {Number} autoRemoveDelay 自动移除延迟时间（毫秒），0表示不自动移除
     */
    addStatusMessage(text, type = 'info', autoRemoveDelay = 5000) {
      const message = {
        id: ++this.messageIdCounter,
        text: text,
        type: type,
        timestamp: new Date(),
        autoRemove: autoRemoveDelay > 0
      }

      // 触发事件通知父组件显示状态消息
      this.$emit('status-message', message)

      // 控制台日志
      // // console.log(`💬 [甘特图状态] ${type.toUpperCase()}: ${text}`)
    },


    // ===================== 原有方法 =====================

    /**
     * 格式化时间显示
     * @param {Date} date - 日期对象
     * @returns {String} 格式化的时间字符串
     */
    formatTime(date) {
      if (!date) return ''
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      const hours = String(date.getHours()).padStart(2, '0')
      const minutes = String(date.getMinutes()).padStart(2, '0')
      return `${year}-${month}-${day} ${hours}:${minutes}`
    },
    
    /**
     * 加载甘特图数据
     */
    async loadGanttData() {
      this.loading = true
      try {
        let data = []

        // 🔧 修复：使用父组件传递的taskData，避免重复API调用
        if (this.taskData && this.taskData.length > 0) {
          // // console.log(`使用父组件传递的数据，共${this.taskData.length}条`)
          data = this.taskData
        } else if (this.taskId) {
          // 仅在没有父组件数据时才调用API
          // // console.log('⚠️ 父组件无数据，回退到API调用 - taskId:', this.taskId)
          const response = await getWorkTicketsByTaskCode(this.taskId)
          if (response.code === 200 && response.data) {
            data = Array.isArray(response.data) ? response.data : [response.data]
            // // console.log(`成功获取任务${this.taskId}的工票数据:`, data)
          } else {
            // // console.log(`任务${this.taskId}无工票数据`)
          }
        } else {
          // 🔧 修复：没有taskId时不获取任何数据，直接显示空状态
          // // console.log('未选择任务，显示空状态')
          data = []
        }
        
        if (data.length > 0) {
          this.realGanttData = data
          this.updateTaskStatistics(data)
          this.updateGanttData(data)
        } else {
          // API无数据，显示空状态
          this.realGanttData = []
          this.updateTaskStatistics([])
          this.updateGanttData([])
          // // console.warn('API返回数据为空')
        }
      } catch (error) {
        // // console.error('加载甘特图数据失败:', error)
        this.realGanttData = []
        this.updateTaskStatistics([])
        this.updateGanttData([])
        this.addStatusMessage('甘特图数据加载失败', 'error')
      } finally {
        this.loading = false
      }
    },
    
    
    /**
     * 刷新甘特图数据
     */
    async refreshGantt() {
      await this.loadGanttData()
    },
    
    /**
     * 初始化甘特图
     */
    initGantt() {
      try {
        // 检查甘特图是否已经存在，如果存在则先清理
        if (this.ganttInstance) {
          try {
            gantt.clearAll()
            gantt.destructor()
          } catch (e) {
            // // console.warn('清理现有甘特图实例时出错:', e)
          }
          this.ganttInstance = null
        }

        // 检查DOM容器是否存在
        const ganttContainer = document.getElementById('gantt_here')
        if (!ganttContainer) {
          // console.warn('甘特图DOM容器不存在，延迟初始化')
          setTimeout(() => this.initGantt(), 100)
          return
        }

        // 启用必要的插件，包含Split Tasks支持
        gantt.plugins({
          marker: true,       // 启用标记线功能
          tooltip: true,      // 启用增强工具提示
          multiselect: true   // 启用多选
        })
        
        // 启用Split Tasks功能 - 关键配置
        gantt.config.split_tasks = true
        gantt.config.open_split_tasks = true // 允许展开/折叠分段任务
        
        // 基础配置
        gantt.config.date_format = "%Y-%m-%d %H:%i:%s"
        gantt.config.scale_height = 50
        gantt.config.row_height = 35
        gantt.config.bar_height = 22
        gantt.config.autosize = false // 禁用autosize，让甘特图使用固定尺寸和滚动条
        gantt.config.autosize_min_width = 1200 // 增加最小宽度，确保触发水平滚动
        gantt.config.readonly = true // 只读模式，防止意外编辑
        gantt.config.open_tree_initially = true // 默认展开树形结构
        gantt.config.grid_width = 320 // 左侧网格宽度，优化后紧凑布局
        gantt.config.show_markers = true // 显示标记线

        // 滚动条配置（强制启用水平和垂直滚动条）
        gantt.config.scroll_on_load = true // 加载时自动滚动
        gantt.config.auto_scroll = true // 启用自动滚动
        gantt.config.auto_scroll_speed = 40 // 滚动速度
        gantt.config.preserve_scroll = true // 保持滚动位置
        gantt.config.fit_tasks = false // 不自动适应任务宽度，强制使用滚动条
        gantt.config.horizontal_scroll_key = "shiftKey" // 支持Shift+滚轮水平滚动

        // 基础显示配置
        gantt.config.show_grid = true // 确保网格显示
        gantt.config.show_chart = true // 确保图表显示
        
        // 中文本地化
        gantt.config.time_step = 60 // 1小时刻度
        gantt.locale.labels.section_time = "时间"
        gantt.locale.labels.section_type = "类型"
        
        // 配置任务详情提示框
        gantt.config.tooltip_timeout = 100
        gantt.config.tooltip_offset_x = 10
        gantt.config.tooltip_offset_y = 20
        
        // 自定义提示框模板
        gantt.templates.tooltip_text = (start, end, task) => {
          if (task.type === 'project') {
            // 班组节点提示
            return `<b>班组：</b> ${task.teamName || '未分配'}<br/>
                    <b>人员数：</b> ${task.$open ? task.$children ? task.$children.length : 0 : '...'}`
          } else if (this.displayMode === 'merged') {
            // 合并模式下的人员节点提示
            const taskList = task.originalTasks || []
            let tooltipHtml = `<b>人员：</b> ${task.personnelName || '未知'}<br/>`
            
            // 如果是分段显示，添加段信息
            if (task.segmentInfo) {
              tooltipHtml += `<b>段信息：</b> <span style="color: #409EFF;">${task.segmentInfo}</span><br/>`
            }
            
            tooltipHtml += `<b>任务数：</b> ${taskList.length}<br/>`
            tooltipHtml += `<b>时间范围：</b> ${gantt.templates.tooltip_date_format(start)} - ${gantt.templates.tooltip_date_format(end)}<br/>`
            
            // 计算实际工作时长
            const duration = Math.round((end - start) / (1000 * 60 * 60))
            tooltipHtml += `<b>工作时长：</b> ${duration} 小时<br/>`
            
            if (taskList.length > 0) {
              tooltipHtml += '<hr style="margin: 5px 0;"/>'
              tooltipHtml += '<b>任务明细：</b><br/>'
              taskList.forEach((t, index) => {
                if (index < 5) { // 最多显示5个任务
                  const statusText = this.getStatusText(t.dispatchStatus)
                  const statusColor = this.getTaskStatusColor(t.dispatchStatus)
                  tooltipHtml += `<div style="padding: 2px 0;">
                    ${index + 1}. ${t.workorderCode || '未知工单'} - ${t.processName || '未知工序'}
                    <span style="color: ${statusColor};">[${statusText}]</span><br/>
                    &nbsp;&nbsp;&nbsp;&nbsp;时间: ${t.planStartTime} ~ ${t.planEndTime}<br/>
                    &nbsp;&nbsp;&nbsp;&nbsp;数量: ${t.planQuantity || 0} 件
                  </div>`
                }
              })
              if (taskList.length > 5) {
                tooltipHtml += `<div style="color: #999;">...还有 ${taskList.length - 5} 个任务</div>`
              }
            }
            
            // 如果是分段显示，添加提示
            if (task.isSegmented) {
              tooltipHtml += '<hr style="margin: 5px 0;"/>'
              tooltipHtml += '<div style="color: #E6A23C; font-size: 12px;">⚠ 注意：此人员有多个不连续的任务段</div>'
            }
            
            return tooltipHtml
          } else {
            // 详细模式下的单个任务提示
            return `<b>派工单：</b> ${task.dispatchCode || '未知'}<br/>
                    <b>工单：</b> ${task.workorderCode || '未知'}<br/>
                    <b>工序：</b> ${task.processName || '未知'}<br/>
                    <b>产品：</b> ${task.productName || '未知'}<br/>
                    <b>计划数量：</b> ${task.planQuantity || 0}<br/>
                    <b>开始时间：</b> ${gantt.templates.tooltip_date_format(start)}<br/>
                    <b>结束时间：</b> ${gantt.templates.tooltip_date_format(end)}<br/>
                    <b>状态：</b> <span style="color: ${task.color};">${this.getStatusText(task.dispatchStatus)}</span>`
          }
        }
        
        // 日期格式化
        gantt.templates.tooltip_date_format = gantt.date.date_to_str('%Y-%m-%d %H:%i')
        
        // 时间刻度配置
        this.setTimeScale(this.viewMode)
        
        // 列配置 - 适应三级结构：工单→人员→任务
        gantt.config.columns = [
          {
            name: "hierarchyInfo",
            label: "工单/人员/任务",
            width: 140,
            tree: true,
            template: (task) => {
              if (String(task.id).startsWith('workorder_')) {
                // 第一级：工单节点
                return `<b style="color:#409EFF;">📋 ${task.workorderCode.length > 15 ? task.workorderCode.substr(0,15)+'...' : task.workorderCode}</b>`
              } else if (task.id.includes('_split')) {
                // Split Task父节点：显示人员分段信息
                return `👤 ${task.personnelName} <span style="color:#E6A23C; font-size:10px;">(${task.segments.length}段)</span>`
              } else if (String(task.id).startsWith('segment_')) {
                // 段节点：显示段信息
                return `📍 段${task.segmentIndex + 1} <span style="color:#67C23A; font-size:10px;">(${task.tasks.length})</span>`
              } else if (String(task.id).startsWith('task_')) {
                // 单个任务节点
                let processName = task.processName || '未知工序'
                if (processName.length > 8) processName = processName.substr(0,8)+'...'
                let displayText = `⚙️ ${processName}`
                if (task.urgentFlag === 'Y') {
                  displayText = `⚡${displayText}`
                }
                return displayText
              } else {
                // 其他情况
                return task.text || '未知'
              }
            }
          },
          {
            name: "statusInfo",
            label: "状态",
            width: 70,
            align: 'center',
            template: (task) => {
              if (String(task.id).startsWith('workorder_')) {
                // 工单节点：显示整体进度
                const allTasks = task.allTasks || []
                const completedTasks = allTasks.filter(t => t.dispatchStatus === 'COMPLETED').length
                const totalTasks = allTasks.length
                const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0
                return `<b>${progressPercent}%</b>`
              } else if (String(task.id).startsWith('person_')) {
                // 人员节点：显示人员任务统计
                const personTasks = task.tasks || []
                const completedCount = personTasks.filter(t => t.dispatchStatus === 'COMPLETED').length
                const inProgressCount = personTasks.filter(t => t.dispatchStatus === 'IN_PROGRESS').length
                return `✓${completedCount}▶${inProgressCount}`
              } else {
                // 任务节点：显示任务状态
                const statusMap = {
                  'COMPLETED': '✅',
                  'IN_PROGRESS': '▶',
                  'ISSUED': '📤',
                  'PENDING': '⏳',
                  'CANCELLED': '❌'
                }
                return statusMap[task.dispatchStatus] || '❓'
              }
            }
          },
          {
            name: "timeInfo",
            label: "时间",
            width: 80,
            align: 'center',
            template: (task) => {
              if (String(task.id).startsWith('workorder_')) {
                // 工单节点：显示工单时间跨度
                const allTasks = task.allTasks || []
                if (allTasks.length === 0) return '-'

                const startTimes = allTasks.map(t => new Date(t.planStartTime)).filter(d => !isNaN(d))
                const endTimes = allTasks.map(t => new Date(t.planEndTime)).filter(d => !isNaN(d))

                if (startTimes.length === 0 || endTimes.length === 0) return '-'

                const earliestStart = new Date(Math.min(...startTimes))
                const latestEnd = new Date(Math.max(...endTimes))
                const durationHours = Math.ceil((latestEnd - earliestStart) / (1000 * 60 * 60))

                return `<span style="font-size:10px;">${durationHours}h</span>`
              } else if (String(task.id).startsWith('person_')) {
                // 人员节点：显示该人员的工作时间统计
                const personTasks = task.tasks || []
                if (personTasks.length === 0) return '-'

                let totalDuration = 0
                personTasks.forEach(t => {
                  const start = new Date(t.planStartTime)
                  const end = new Date(t.planEndTime)
                  if (!isNaN(start) && !isNaN(end)) {
                    totalDuration += (end - start) / (1000 * 60 * 60)
                  }
                })

                return `<span style="color:#E6A23C; font-size:10px;">${Math.ceil(totalDuration)}h</span>`
              } else {
                // 任务节点：显示具体时间
                if (!task.start_date || !task.end_date) return '-'
                const formatTime = (date) => {
                  if (!date) return ''
                  const d = new Date(date)
                  return d.toLocaleString('zh-CN', {
                    hour: '2-digit', minute: '2-digit'
                  }).replace(/\s/g, '')
                }
                const startTime = formatTime(task.start_date)
                const endTime = formatTime(task.end_date)
                return `<span style="font-size:9px;">${startTime}-${endTime}</span>`
              }
            }
          },
          {
            name: "quantityInfo",
            label: "数量",
            width: 50,
            align: 'center',
            template: (task) => {
              if (String(task.id).startsWith('workorder_')) {
                // 工单节点：显示工单总数量
                const allTasks = task.allTasks || []
                const totalQuantity = allTasks.reduce((sum, t) => sum + (parseInt(t.planQuantity) || 0), 0)
                return totalQuantity > 0 ? `<b>${totalQuantity}</b>` : '-'
              } else if (String(task.id).startsWith('person_')) {
                // 人员节点：显示该人员负责的总数量
                const personTasks = task.tasks || []
                const personQuantity = personTasks.reduce((sum, t) => sum + (parseInt(t.planQuantity) || 0), 0)
                return personQuantity > 0 ? `${personQuantity}` : '-'
              } else {
                // 任务节点：显示具体任务数量
                const quantity = parseInt(task.planQuantity) || 0
                return quantity > 0 ? `${quantity}` : '-'
              }
            }
          }
        ]
        
        // 自定义任务显示模板
        gantt.templates.task_class = (start, end, task) => {
          let className = this.getStatusClass(task.dispatchStatus)
          if (task.urgentFlag === 'Y') {
            className += ' urgent-task'
          }
          if (task.isMultiSegment) {
            className += ' multi-segment-task'
          }
          return className
        }
        
        // 自定义任务条内容渲染 - 重点修改：使用HTML实现多段显示
        gantt.templates.task_text = (start, end, task) => {
          if (task.isMultiSegment && task.segments) {
            // 多段任务：在任务条内部渲染多个分段
            let segmentHtml = ''
            const taskPos = gantt.getTaskPosition(task, start, end)
            const totalWidth = taskPos.width
            
            task.segments.forEach((segment, idx) => {
              const segStart = new Date(segment.start)
              const segEnd = new Date(segment.end)
              const segPos = gantt.getTaskPosition(task, segStart, segEnd)
              
              // 计算段的相对位置和宽度
              const leftPercent = ((segPos.left - taskPos.left) / totalWidth * 100).toFixed(2)
              const widthPercent = (segPos.width / totalWidth * 100).toFixed(2)
              
              // 获取段的状态颜色
              const bgColor = this.getTaskStatusColor(segment.status)
              
              // 创建段的HTML
              segmentHtml += `<div style="position:absolute; left:${leftPercent}%; width:${widthPercent}%; 
                height:100%; background:${bgColor}; opacity:0.9; border-radius:2px; 
                display:inline-block; overflow:hidden;">
                <span style="color:#fff; font-size:10px; padding:2px;">段${idx + 1}</span>
              </div>`
            })
            
            // 返回包含所有段的容器
            return `<div style="position:relative; width:100%; height:100%;">${segmentHtml}</div>`
          } else {
            // 单段任务正常显示
            const duration = Math.round((end - start) / (1000 * 60 * 60)) // 小时
            const taskCount = task.taskCount || 1
            return `<b>${task.workorderCodes || '工单'}</b><br/><small>${task.processNames || '工序'} | ${taskCount}个任务 | ${duration}h</small>`
          }
        }
        
        // DHTMLX Gantt 7.1.11使用Split Tasks功能显示多段任务
        // Split Tasks配置在config中已设置，无需额外图层
        
        
        // 任务提示信息
        gantt.templates.tooltip_text = (start, end, task) => {
          const duration = Math.round((end - start) / (1000 * 60 * 60))
          const startStr = gantt.date.date_to_str('%Y-%m-%d %H:%i')(start)
          const endStr = gantt.date.date_to_str('%Y-%m-%d %H:%i')(end)
          
          // 根据任务类型和层级显示不同的提示信息
          let tooltipContent = '<div class="gantt-tooltip">'
          
          if (task.type === 'project') {
            // 项目节点（班组、工单、人员）
            if (task.parent === 0) {
              // 第一级：班组节点
              tooltipContent += `
                <h4>${task.teamName} - 班组</h4>
                <p><strong>工单数量:</strong> ${task.$children ? task.$children.length : 0}个</p>
                <p><strong>任务总数:</strong> ${task.allTasks ? task.allTasks.length : 0}个</p>
              `
            } else if (task.workorderCode) {
              // 第二级：工单节点
              tooltipContent += `
                <h4>${task.workorderCode} - 工单</h4>
                <p><strong>产品名称:</strong> ${task.productName || '未指定'}</p>
                <p><strong>人员数量:</strong> ${task.$children ? task.$children.length : 0}人</p>
                <p><strong>任务数量:</strong> ${task.allTasks ? task.allTasks.length : 0}个</p>
              `
            } else if (task.personnelId) {
              // 第三级：人员节点
              tooltipContent += `
                <h4>${task.personnelName} - 人员</h4>
                <p><strong>班组:</strong> ${task.teamName || '未分配'}</p>
                <p><strong>人员ID:</strong> ${task.personnelId}</p>
                <p><strong>任务数量:</strong> ${task.taskCount || 0}个</p>
                <p><strong>任务段数:</strong> ${task.segments ? task.segments.length : 0}段</p>
                <p><strong>开始时间:</strong> ${startStr}</p>
                <p><strong>结束时间:</strong> ${endStr}</p>
                <p><strong>总工期:</strong> ${duration} 小时</p>
              `
            }
          } else {
            // 第四级：具体任务节点
            tooltipContent += `
              <h4>${task.text}</h4>
              <p><strong>任务编号:</strong> ${task.taskCode || task.dispatchCode || '未知'}</p>
              <p><strong>工序名称:</strong> ${task.processName || '未知工序'}</p>
              <p><strong>工单编号:</strong> ${task.workorderCode || '未知'}</p>
              <p><strong>排产数量:</strong> ${task.planQuantity || 0} 件</p>
              <p><strong>班组:</strong> ${task.teamName || '未分配'}</p>
              <p><strong>人员:</strong> ${task.personnelName || '未分配'}</p>
              <p><strong>设备:</strong> ${task.machineName || '未指定'}</p>
              <p><strong>开始时间:</strong> ${startStr}</p>
              <p><strong>结束时间:</strong> ${endStr}</p>
              <p><strong>工期:</strong> ${duration} 小时</p>
              <p><strong>状态:</strong> ${this.getStatusText(task.dispatchStatus)}</p>
              ${task.urgentFlag === 'Y' ? '<p style="color: red;"><strong>⚠ 紧急任务</strong></p>' : ''}
              ${task.issuerName ? `<p><strong>发单人:</strong> ${task.issuerName}</p>` : ''}
              ${task.issueTime ? `<p><strong>发单时间:</strong> ${task.issueTime}</p>` : ''}
            `
          }
          
          tooltipContent += '</div>'
          return tooltipContent
        }
        
        // 时间轴标签格式化
        gantt.templates.date_scale = (date) => {
          return gantt.date.date_to_str(gantt.config.scales[0].format)(date)
        }
        
        // 添加任务点击事件
        gantt.attachEvent("onTaskClick", (id, e) => {
          const task = gantt.getTask(id)
          // console.log('点击任务:', task)
          
          // 判断节点类型
          if (task.type === 'project') {
            // 项目节点（班组、工单或人员节点）
            if (id.startsWith('team_')) {
              // 班组节点
              this.$emit('gantt-item-click', {
                type: 'team',
                teamName: task.teamName || task.text,
                personnelIds: task.personnelIds || [],
                tasks: task.tasks || task.allTasks || []
              })
              this.addStatusMessage(`查看班组 [${task.teamName || task.text}] 的所有任务`, 'info')
            } else if (id.startsWith('workorder_')) {
              // 工单节点
              this.$emit('gantt-item-click', {
                type: 'workorder',
                workorderCode: task.workorderCode,
                productName: task.productName,
                tasks: task.allTasks || []
              })
              this.addStatusMessage(`查看工单 [${task.workorderCode}] 的所有任务`, 'info')
            } else if (id.startsWith('person_') || id.includes('personnel')) {
              // 人员节点（详细视图中的人员节点或合并视图中的人员节点）
              this.$emit('gantt-item-click', {
                type: 'personnel',
                personnelId: task.personnelId || id.split('_').pop(),
                personnelName: task.personnelName || task.text.split('(')[0].trim(),
                teamName: task.teamName,
                tasks: task.tasks || task.originalTasks || []
              })
              this.addStatusMessage(`查看 [${task.personnelName || task.text.split('(')[0].trim()}] 的派工任务`, 'info')
            }
          } else {
            // 任务节点（task类型）
            if (task.isSegment) {
              // 段任务节点（多段任务中的一个段）
              this.$emit('gantt-item-click', {
                type: 'personnel',
                personnelId: task.personnelId,
                personnelName: task.personnelName,
                teamName: task.teamName,
                tasks: task.originalTasks,
                segmentInfo: {
                  index: task.segmentIndex,
                  total: task.totalSegments,
                  startTime: task.startTime,
                  endTime: task.endTime
                }
              })
              this.addStatusMessage(`查看 [${task.personnelName}] 第${task.segmentIndex + 1}段任务 (共${task.totalSegments}段)`, 'info')
            } else if (task.originalTasks && task.originalTasks.length > 0) {
              // 合并视图的任务节点，包含多个原始任务
              this.$emit('gantt-item-click', {
                type: 'personnel',
                personnelId: task.personnelId || id.split('_').pop(),
                personnelName: task.personnelName || task.text,
                teamName: task.teamName,
                tasks: task.originalTasks
              })
              this.addStatusMessage(`查看 [${task.personnelName || task.text}] 的派工任务`, 'info')
            } else {
              // 详细视图的单个任务节点
              this.$emit('gantt-item-click', {
                type: 'task',
                taskDetails: task.taskDetails || task, // 传递任务详情
                dispatchCode: task.dispatchCode || task.ticketCode,
                personnelId: task.personnelId,
                personnelName: task.personnelName,
                teamName: task.teamName
              })
              this.addStatusMessage(`查看任务 [${task.dispatchCode || task.text}]`, 'info')
            }
          }
          
          return true
        })
        
        // 添加空白区域点击事件（重置过滤）
        gantt.attachEvent("onEmptyClick", (e) => {
          // console.log('点击空白区域，重置过滤')
          this.$emit('gantt-item-click', {
            type: 'reset'
          })
          this.addStatusMessage('显示所有任务', 'info')
          return true
        })
        
        // 初始化甘特图 - 使用安全的初始化方式
        try {
          gantt.init("gantt_here")
          this.ganttInstance = gantt

          // 强制设置甘特图尺寸，确保滚动条正常工作
          setTimeout(() => {
            // 强制设置甘特图的固定尺寸，移除maxHeight限制以允许垂直滚动
            const container = document.getElementById('gantt_here')
            if (container) {
              container.style.minWidth = '800px' // 确保最小宽度，强制水平滚动
              // 移除maxHeight设置，允许内容撑开高度和垂直滚动
            }
            gantt.setSizes()
            gantt.render()
          }, 100)

          // 初始化时先加载空数据，避免初始化错误
          gantt.parse({
            data: [],
            links: []
          })
          
        } catch (initError) {
          // console.error('甘特图初始化失败:', initError)
          // 初始化失败时，设置一个标记，避免后续操作
          this.ganttInstance = null
          return
        }
        
        // 添加时间标记线
        this.addTimeMarkers()
        
        // 添加自定义任务图层
        this.addCustomTaskLayers()
        
        // console.log('甘特图初始化成功')
      } catch (error) {
        // console.error('甘特图初始化失败:', error)
        this.addStatusMessage('甘特图初始化失败：' + error.message, 'error')
      }
    },
    
    /**
     * 添加时间标记线
     */
    addTimeMarkers() {
      // 确保甘特图已初始化
      if (!gantt.addMarker) {
        // console.warn('甘特图标记功能未就绪')
        return
      }
      
      const now = new Date()
      
      // 添加当前时间标记线
      this.currentTimeMarker = gantt.addMarker({
        start_date: now,
        css: "today-marker",
        text: "当前",
        title: this.formatTime(now)
      })
      
      // 添加早班开始时间标记（8:00）
      const morningShift = new Date()
      morningShift.setHours(8, 0, 0, 0)
      gantt.addMarker({
        start_date: morningShift,
        css: "shift-marker morning",
        text: "早班",
        title: "早班开始 08:00"
      })
      
      // 添加中班开始时间标记（16:00）
      const afternoonShift = new Date()
      afternoonShift.setHours(16, 0, 0, 0)
      gantt.addMarker({
        start_date: afternoonShift,
        css: "shift-marker afternoon",
        text: "中班",
        title: "中班开始 16:00"
      })
      
      // 添加晚班开始时间标记（24:00/0:00）
      const nightShift = new Date()
      nightShift.setDate(nightShift.getDate() + 1)
      nightShift.setHours(0, 0, 0, 0)
      gantt.addMarker({
        start_date: nightShift,
        css: "shift-marker night",
        text: "晚班",
        title: "晚班开始 00:00"
      })
      
      // 每分钟更新当前时间标记
      this.markerUpdateInterval = setInterval(() => {
        if (this.currentTimeMarker && gantt.getMarker) {
          const marker = gantt.getMarker(this.currentTimeMarker)
          if (marker) {
            marker.start_date = new Date()
            marker.title = this.formatTime(marker.start_date)
            gantt.updateMarker(this.currentTimeMarker)
          }
        }
      }, 60000) // 每60秒更新一次
    },
    
    /**
     * 添加自定义任务图层 - DHTMLX Gantt 7.1.11兼容版本
     * 使用任务模板和CSS样式替代addTaskLayer
     */
    addCustomTaskLayers() {
      // DHTMLX Gantt 7.1.11不支持addTaskLayer方法
      // 使用任务模板和CSS样式实现相同效果
      // console.log('使用任务模板和CSS样式实现自定义显示效果')
      
      // 增强任务文本模板，显示状态标识
      gantt.templates.task_text = (start, end, task) => {
        let statusIcon = ''
        let urgentIcon = task.urgentFlag === 'Y' ? '⚡' : ''
        let countInfo = ''
        
        // 状态图标
        switch(task.dispatchStatus) {
          case 'COMPLETED':
            statusIcon = '✓'
            break
          case 'IN_PROGRESS':
            statusIcon = '▶'
            break
          case 'PAUSED':
            statusIcon = '‖'
            break
          case 'CANCELLED':
            statusIcon = '✗'
            break
          default:
            statusIcon = ''
        }
        
        // 任务数量信息
        if (task.isMultiSegment && task.segments && task.segments.length > 1) {
          countInfo = `[${task.segments.length}段]`
        } else if (task.taskCount > 1) {
          countInfo = `[${task.taskCount}任务]`
        }
        
        return `${urgentIcon}${statusIcon} ${task.text} ${countInfo}`.trim()
      }
    },
    
    /**
     * 设置时间刻度
     */
    setTimeScale(mode) {
      const scaleConfigs = {
        day: [
          {unit: "day", step: 1, format: "%m月%d日"},
          {unit: "hour", step: 4, format: "%H:%i"}
        ],
        week: [
          {unit: "week", step: 1, format: "第%W周"},
          {unit: "day", step: 1, format: "%m-%d"}
        ],
        month: [
          {unit: "month", step: 1, format: "%Y年%m月"},
          {unit: "day", step: 7, format: "%d日"}
        ]
      }
      
      gantt.config.scales = scaleConfigs[mode] || scaleConfigs.day
    },
    
    /**
     * 设置视图模式
     */
    setViewMode(mode) {
      this.viewMode = mode
      this.setTimeScale(mode)
      if (this.ganttInstance) {
        gantt.render()
      }
      this.addStatusMessage(`已切换到${mode === 'day' ? '日' : mode === 'week' ? '周' : '月'}视图`, 'info')
    },
    
    /**
     * 设置显示模式
     */
    setDisplayMode(mode) {
      this.displayMode = mode
      // 重新加载数据以应用新的显示模式
      if (this.realGanttData && this.realGanttData.length > 0) {
        this.updateGanttData(this.realGanttData)
      }
      this.addStatusMessage(`已切换到${mode === 'merged' ? '合并' : '详细'}视图模式`, 'info', 3000)
    },
    
    /**
     * 清空甘特图数据
     */
    clearGanttData() {
      if (this.ganttInstance) {
        try {
          gantt.clearAll()
          // console.log('📊 [甘特图] 数据已清空')
        } catch (error) {
          // console.error('📊 [甘特图] 清空数据失败:', error)
        }
      }
    },

    /**
     * 强制显示滚动条 - 解决Tab切换后滚动条消失的问题
     */
    forceScrollbarDisplay() {
      this.$nextTick(() => {
        setTimeout(() => {
          if (this.ganttInstance) {
            // 强制重新设置甘特图尺寸
            gantt.setSizes()
            gantt.render()

            // 强制重新应用滚动条样式
            const ganttContainer = document.getElementById('gantt_here')
            if (ganttContainer) {
              // 临时改变容器样式以强制滚动条重绘
              ganttContainer.style.overflow = 'hidden'
              setTimeout(() => {
                ganttContainer.style.overflow = 'auto'
                ganttContainer.style.overflowX = 'auto'
                ganttContainer.style.overflowY = 'auto'

                // 确保最小宽度触发水平滚动
                ganttContainer.style.minWidth = '1200px'

                // 强制重绘滚动条
                ganttContainer.scrollLeft = ganttContainer.scrollLeft
                ganttContainer.scrollTop = ganttContainer.scrollTop

                // 特别处理DHTMLX甘特图的原生水平滚动条
                setTimeout(() => {
                  const horScrollElements = [
                    document.querySelector('.gantt_hor_scroll'),
                    document.querySelector('.dhx_scroll_hor'),
                    document.querySelector('[class*="gantt_hor_scroll"]')
                  ].filter(Boolean)

                  horScrollElements.forEach((el, index) => {
                    if (el) {
                      // console.log(`🔧 [强制滚动条] 修复水平滚动条 #${index}`)
                      el.style.setProperty('height', '18px', 'important')
                      el.style.setProperty('background-color', '#e4e7ed', 'important')
                      el.style.setProperty('opacity', '1', 'important')
                      el.style.setProperty('visibility', 'visible', 'important')
                      el.style.setProperty('display', 'block', 'important')
                      el.style.setProperty('z-index', '1000', 'important')
                      el.style.setProperty('position', 'relative', 'important')
                      el.style.setProperty('overflow', 'visible', 'important')

                      // 如果滚动条有子元素，也强制显示
                      const scrollThumb = el.querySelector('[class*="thumb"]')
                      if (scrollThumb) {
                        scrollThumb.style.setProperty('background-color', '#c1c1c1', 'important')
                        scrollThumb.style.setProperty('visibility', 'visible', 'important')
                      }
                    }
                  })

                  // 额外处理：强制触发滚动事件来确保滚动条激活
                  if (ganttContainer.scrollWidth > ganttContainer.clientWidth) {
                    const currentScrollLeft = ganttContainer.scrollLeft
                    ganttContainer.scrollLeft = currentScrollLeft + 1
                    setTimeout(() => {
                      ganttContainer.scrollLeft = currentScrollLeft
                    }, 10)
                  }
                }, 150)

                // console.log('🔄 强制重新应用滚动条样式')
              }, 50)
            }
          }
        }, 100)
      })
    },

    /**
     * 更新甘特图数据 - 根据显示模式展示不同的视图
     * @param {Array} taskData - 任务数据
     */
    updateGanttData(taskData) {
      if (!this.ganttInstance) {
        // console.log('甘特图实例未初始化，跳过数据更新')
        return
      }
      
      try {
        if (!taskData || taskData.length === 0) {
          // console.log('没有任务数据，显示空甘特图')
          // 安全地清空甘特图并显示空状态
          gantt.clearAll()
          gantt.parse({
            data: [{
              id: 'empty_placeholder',
              text: '暂无数据',
              type: 'project',
              start_date: new Date(),
              end_date: new Date(Date.now() + 24 * 60 * 60 * 1000),
              parent: 0,
              readonly: true
            }],
            links: []
          })

          // 即使没有数据也要应用滚动条样式
          this.forceScrollbarDisplay()
          return
        }
      } catch (error) {
        // console.error('清空甘特图数据时出错:', error)
        return
      }
      
      try {
        // console.log('开始更新甘特图，任务数:', taskData.length, '显示模式:', this.displayMode)
        
        // 根据显示模式处理数据
        if (this.displayMode === 'detailed') {
          // 详细模式：显示每个独立任务
          this.updateDetailedGanttData(taskData)
        } else {
          // 合并模式：按班组和人员分组
          this.updateMergedGanttData(taskData)
        }
      } catch (error) {
        // console.error('更新甘特图数据失败:', error)
        this.loading = false
      }
    },
    
    /**
     * 更新合并视图的甘特图数据
     */
    updateMergedGanttData(taskData) {
      // 按班组和人员分组任务
      const teamPersonnelGroups = this.groupTasksByTeamAndPersonnel(taskData)
      
      // 构建甘特图数据结构 - 树形结构
      const ganttData = {
        data: [],
        links: []
      }
      
      // 按班组分组，构建树形结构
      const teamGroups = {}
      teamPersonnelGroups.forEach(group => {
        if (!teamGroups[group.teamName]) {
          teamGroups[group.teamName] = {
            teamName: group.teamName,
            personnelList: []
          }
        }
        teamGroups[group.teamName].personnelList.push(group)
      })
        
        // 创建树形甘特图数据
        Object.keys(teamGroups).forEach((teamName, teamIndex) => {
          const team = teamGroups[teamName]
          
          // 收集班组下所有人员ID和任务
          const teamPersonnelIds = []
          const teamTasks = []
          team.personnelList.forEach(person => {
            teamPersonnelIds.push(person.personnelId)
            teamTasks.push(...person.tasks)
          })
          
          // 分析班组的任务时间段
          const teamSegments = this.smartMergeTasks(teamTasks)
          
          // 创建班组父节点 - 使用Split Tasks显示班组的不同时间段
          const teamNode = {
            id: `team_${teamIndex}`,
            text: `${teamName} (${team.personnelList.length}人/${teamTasks.length}任务/${teamSegments.length}段)`,
            type: 'project', // 使用project类型作为父节点
            render: teamSegments.length > 1 ? 'split' : undefined, // 多段时启用Split Tasks
            teamName: teamName,
            personnelCount: team.personnelList.length,
            segments: teamSegments,
            start_date: teamTasks.length > 0 ? new Date(Math.min(...teamTasks.map(t => new Date(t.planStartTime)))) : null,
            end_date: teamTasks.length > 0 ? new Date(Math.max(...teamTasks.map(t => new Date(t.planEndTime)))) : null,
            duration: null,
            progress: 0,
            parent: 0,
            open: true, // 默认展开
            readonly: true, // 父节点只读
            personnelIds: teamPersonnelIds, // 保存班组下的人员ID列表
            tasks: teamTasks // 保存班组下的所有任务
          }
          
          ganttData.data.push(teamNode)
          // console.log('创建班组节点:', teamNode)
          
          // 为班组下的每个人员创建子节点 - 始终使用Split Tasks显示断开的任务
          team.personnelList.forEach((group, personIndex) => {
            const personnelTasks = group.tasks
            
            // 创建人员父节点，使用Split Tasks显示断开的任务段
            const personNode = {
              id: `team_${teamIndex}_person_${personIndex}`,
              text: `${group.personnelName} (${personnelTasks.length}任务)`,
              type: 'project',
              render: 'split', // 始终启用Split Tasks以显示断开的任务
              parent: teamNode.id,
              start_date: new Date(Math.min(...personnelTasks.map(t => new Date(t.planStartTime)))),
              end_date: new Date(Math.max(...personnelTasks.map(t => new Date(t.planEndTime)))),
              personnelId: group.personnelId,
              personnelName: group.personnelName,
              teamName: group.teamName,
              taskCount: personnelTasks.length,
              tasks: personnelTasks,
              open: false  // 人员节点默认折叠，不显示下级任务
            }
            ganttData.data.push(personNode)
            
            // 为每个任务创建独立的任务条（不合并，直接显示）
            personnelTasks.forEach((task, taskIndex) => {
              const taskNode = {
                id: `task_${teamIndex}_${personIndex}_${taskIndex}`,
                text: `${task.processName || '未知工序'} (${task.planQuantity || 0}件)`,
                type: 'task',
                parent: personNode.id,
                start_date: new Date(task.planStartTime),
                end_date: new Date(task.planEndTime),
                taskCode: task.taskCode,
                taskName: task.taskName,
                processName: task.processName,
                workorderCode: task.workorderCode,
                dispatchStatus: task.dispatchStatus,
                planQuantity: task.planQuantity,
                color: this.getTaskStatusColor(task.dispatchStatus),
                progress: task.dispatchStatus === 'COMPLETED' ? 1 : 0.5,
                urgentFlag: task.urgentFlag,
                personnelId: task.personnelId,
                personnelName: task.personnelName,
                teamName: task.teamName,
                machineName: task.machineName,
                issuerName: task.issuerName,
                issueTime: task.issueTime,
                // 保存完整任务详情
                taskDetails: task,
                dispatchCode: task.dispatchCode || task.ticketCode
              }
              ganttData.data.push(taskNode)
            })
          })
        })
        
        // console.log('合并模式甘特图数据（班组→人员→独立任务）:', ganttData)
        
        gantt.clearAll()
        gantt.parse(ganttData)

        // 强制重新应用滚动条样式，解决Tab切换后滚动条消失的问题
        this.forceScrollbarDisplay()

        const totalTasks = taskData.length
        const uniqueTeams = Object.keys(teamGroups).length
        const uniquePersonnel = new Set(taskData.map(t => t.personnelId)).size

        // console.log(`合并视图已更新：${uniqueTeams}个班组 → ${uniquePersonnel}个人员 → ${totalTasks}个独立任务`)
        this.addStatusMessage(`已按班组结构加载 ${uniqueTeams}个班组的 ${totalTasks}个任务`, 'success')
    },
    
    /**
     * Split Tasks已内置多段渲染功能，无需额外处理
     * DHTMLX Gantt会自动在同一行显示多个不连续的时间段
     */
    
    /**
     * 更新详细视图的甘特图数据 - 按班组→工单→人员→任务的四级结构显示
     */
    updateDetailedGanttData(taskData) {
      // 构建甘特图数据结构
      const ganttData = {
        data: [],
        links: []
      }
      
      // 按班组→工单→人员→任务的四级结构分组
      const teamGroups = {}
      
      taskData.forEach(task => {
        const teamName = task.teamName || '未分配班组'
        const workorderCode = task.workorderCode || '未指定工单'
        const personnelName = task.personnelName || '未分配人员'
        const personnelId = task.personnelId || 'unassigned'
        
        // 第一级：班组
        if (!teamGroups[teamName]) {
          teamGroups[teamName] = {
            teamName: teamName,
            workorders: {},
            allTasks: []
          }
        }
        
        // 第二级：工单
        if (!teamGroups[teamName].workorders[workorderCode]) {
          teamGroups[teamName].workorders[workorderCode] = {
            workorderCode: workorderCode,
            productName: task.productName || '',
            personnel: {},
            allTasks: []
          }
        }
        
        // 第三级：人员
        if (!teamGroups[teamName].workorders[workorderCode].personnel[personnelId]) {
          teamGroups[teamName].workorders[workorderCode].personnel[personnelId] = {
            personnelId: personnelId,
            personnelName: personnelName,
            teamName: teamName,
            tasks: []
          }
        }
        
        teamGroups[teamName].workorders[workorderCode].personnel[personnelId].tasks.push(task)
        teamGroups[teamName].workorders[workorderCode].allTasks.push(task)
        teamGroups[teamName].allTasks.push(task)
      })
      
      // 创建四级树形结构：班组 → 工单 → 人员 → 任务
      Object.keys(teamGroups).forEach((teamName, teamIndex) => {
        const team = teamGroups[teamName]
        const workorderCount = Object.keys(team.workorders).length
        const totalTaskCount = team.allTasks.length
        
        // 分析班组的任务时间段
        const teamSegments = this.smartMergeTasks(team.allTasks)
        
        // 第一级：班组节点（主节点）- 使用Split Tasks显示班组的不同时间段
        const teamNode = {
          id: `team_${teamIndex}`,
          text: `${teamName} (${workorderCount}个工单/${totalTaskCount}个任务/${teamSegments.length}段)`,
          type: 'project',
          nodeType: 'team', // 添加节点类型标识
          render: teamSegments.length > 1 ? 'split' : undefined, // 多段时启用Split Tasks
          teamName: teamName,
          tasks: team.allTasks, // 改为tasks，统一命名
          allTasks: team.allTasks,
          segments: teamSegments,
          start_date: team.allTasks.length > 0 ? new Date(Math.min(...team.allTasks.map(t => new Date(t.planStartTime)))) : null,
          end_date: team.allTasks.length > 0 ? new Date(Math.max(...team.allTasks.map(t => new Date(t.planEndTime)))) : null,
          duration: null,
          progress: 0,
          parent: 0,
          open: true,
          readonly: true
        }
        ganttData.data.push(teamNode)
        
        // 第二级：工单节点 - 使用Split Tasks显示工单的不同时间段
        Object.keys(team.workorders).forEach((workorderCode, workorderIndex) => {
          const workorder = team.workorders[workorderCode]
          const personnelCount = Object.keys(workorder.personnel).length
          const workorderTaskCount = workorder.allTasks.length
          
          // 分析工单的任务时间段
          const workorderSegments = this.smartMergeTasks(workorder.allTasks)
          
          const workorderNode = {
            id: `workorder_${teamIndex}_${workorderIndex}`,
            text: `${workorderCode}${workorder.productName ? ' - ' + workorder.productName : ''} (${personnelCount}人/${workorderTaskCount}任务/${workorderSegments.length}段)`,
            type: 'project',
            nodeType: 'workorder', // 添加节点类型标识
            render: workorderSegments.length > 1 ? 'split' : undefined, // 多段时启用Split Tasks
            workorderCode: workorderCode,
            productName: workorder.productName,
            tasks: workorder.allTasks, // 改为tasks，统一命名
            allTasks: workorder.allTasks,
            segments: workorderSegments,
            start_date: workorder.allTasks.length > 0 ? new Date(Math.min(...workorder.allTasks.map(t => new Date(t.planStartTime)))) : null,
            end_date: workorder.allTasks.length > 0 ? new Date(Math.max(...workorder.allTasks.map(t => new Date(t.planEndTime)))) : null,
            duration: null,
            progress: 0,
            parent: teamNode.id,
            open: true,
            readonly: true
          }
          ganttData.data.push(workorderNode)
          
          // 第三级：为每个人员创建节点，使用Split Tasks显示断开的任务段
          Object.values(workorder.personnel).forEach((person, personIndex) => {
            const personnelTasks = person.tasks
            
            // 使用智能合并算法识别不连续的任务段
            const taskSegments = this.smartMergeTasks(personnelTasks)
            
            // 为人员创建父节点
            const personNode = {
              id: `person_${teamIndex}_${workorderIndex}_${personIndex}`,
              text: `${person.personnelName} (${taskSegments.length}段/${personnelTasks.length}任务)`,
              type: 'project',
              nodeType: 'personnel', // 添加节点类型标识
              render: taskSegments.length > 1 ? 'split' : undefined, // 多段时启用Split Tasks
              parent: workorderNode.id,
              start_date: new Date(Math.min(...personnelTasks.map(t => new Date(t.planStartTime)))),
              end_date: new Date(Math.max(...personnelTasks.map(t => new Date(t.planEndTime)))),
              personnelId: person.personnelId,
              personnelName: person.personnelName,
              teamName: person.teamName,
              isMultiSegment: taskSegments.length > 1,
              segments: taskSegments,
              taskCount: personnelTasks.length,
              tasks: personnelTasks, // 添加任务数组
              open: false  // 人员节点默认折叠，不显示下级任务
            }
            ganttData.data.push(personNode)
            
            // 第四级：为每个任务创建独立的任务条（不合并，直接显示）
            personnelTasks.forEach((task, taskIndex) => {
              const taskNode = {
                id: `task_${teamIndex}_${workorderIndex}_${personIndex}_${taskIndex}`,
                text: `${task.processName || '未知工序'} (${task.planQuantity || 0}件)`,
                type: 'task',
                parent: personNode.id,
                start_date: new Date(task.planStartTime),
                end_date: new Date(task.planEndTime),
                taskCode: task.taskCode,
                taskName: task.taskName,
                processName: task.processName,
                dispatchStatus: task.dispatchStatus,
                planQuantity: task.planQuantity,
                color: this.getTaskStatusColor(task.dispatchStatus),
                progress: task.dispatchStatus === 'COMPLETED' ? 1 : 0.5,
                
                // 保存完整任务详情
                taskDetails: task,
                dispatchCode: task.dispatchCode || task.ticketCode,
                workorderCode: task.workorderCode,
                urgentFlag: task.urgentFlag,
                personnelId: task.personnelId,
                personnelName: task.personnelName,
                teamName: task.teamName,
                machineName: task.machineName,
                issuerName: task.issuerName,
                issueTime: task.issueTime
              }
              ganttData.data.push(taskNode)
            })
          })
        })
      })
      
      // console.log('四级详细模式甘特图数据:', ganttData)
      
      gantt.clearAll()
      gantt.parse(ganttData)

      // 强制重新应用滚动条样式，解决Tab切换后滚动条消失的问题
      this.forceScrollbarDisplay()

      const totalTasks = taskData.length
      const uniqueTeams = Object.keys(teamGroups).length
      const uniqueWorkorders = new Set(taskData.map(t => t.workorderCode)).size
      const uniquePersonnel = new Set(taskData.map(t => t.personnelId)).size

      // console.log(`详细视图已更新：${uniqueTeams}个班组 → ${uniqueWorkorders}个工单 → ${uniquePersonnel}个人员 → ${totalTasks}个独立任务`)
      this.addStatusMessage(`已按班组-工单结构加载 ${uniqueTeams}个班组的 ${totalTasks}个任务`, 'success')
    },
    
    /**
     * 智能合并任务 - 只合并时间连续的任务
     * @param {Array} tasks 任务列表
     * @returns {Array} 合并后的时间段数组
     */
    smartMergeTasks(tasks) {
      if (!tasks || tasks.length === 0) return []
      
      // 按开始时间排序
      const sortedTasks = [...tasks].sort((a, b) => {
        return new Date(a.planStartTime) - new Date(b.planStartTime)
      })
      
      const mergedSegments = []
      let currentSegment = null
      
      // 定义连续性阈值（2小时 = 2 * 60 * 60 * 1000毫秒）
      const continuityThreshold = 2 * 60 * 60 * 1000
      
      sortedTasks.forEach(task => {
        const taskStart = new Date(task.planStartTime)
        const taskEnd = new Date(task.planEndTime)
        
        if (!currentSegment) {
          // 第一个任务，创建新段
          currentSegment = {
            start: taskStart,
            end: taskEnd,
            tasks: [task]
          }
        } else {
          // 计算与当前段的时间间隔
          const gap = taskStart - currentSegment.end
          
          if (gap <= continuityThreshold) {
            // 任务连续或重叠，合并到当前段
            currentSegment.end = new Date(Math.max(currentSegment.end, taskEnd))
            currentSegment.tasks.push(task)
          } else {
            // 任务不连续，保存当前段并创建新段
            mergedSegments.push(currentSegment)
            currentSegment = {
              start: taskStart,
              end: taskEnd,
              tasks: [task]
            }
          }
        }
      })
      
      // 保存最后一个段
      if (currentSegment) {
        mergedSegments.push(currentSegment)
      }
      
      // 输出调试信息
      // console.log(`智能合并：${tasks.length}个任务 -> ${mergedSegments.length}个时间段`)
      // console.log(`连续性阈值: ${continuityThreshold / (1000 * 60 * 60)}小时`)
      mergedSegments.forEach((seg, idx) => {
        const gap = idx > 0 ? (seg.start - mergedSegments[idx - 1].end) / (1000 * 60 * 60) : 0
        // console.log(`  段${idx + 1}: ${seg.tasks.length}个任务, 时间: ${seg.start.toLocaleString()} - ${seg.end.toLocaleString()}${idx > 0 ? `, 与上段间隔: ${gap.toFixed(1)}小时` : ''}`)
        seg.tasks.forEach(task => {
          // console.log(`    - ${task.dispatchCode}: ${task.planStartTime} -> ${task.planEndTime}`)
        })
      })
      
      return mergedSegments
    },
    
    /**
     * 根据任务状态获取颜色
     */
    getTaskStatusColor(status) {
      const statusColors = {
        'PENDING': '#FFA500',      // 橙色 - 待开始
        'DISPATCHED': '#4169E1',   // 蓝色 - 已派工
        'IN_PROGRESS': '#1E90FF',  // 深蓝色 - 进行中
        'COMPLETED': '#32CD32',    // 绿色 - 已完成
        'CANCELLED': '#DC143C'     // 红色 - 已取消
      }
      return statusColors[status] || '#808080'
    },
    
    /**
     * 获取状态文本
     */
    getStatusText(status) {
      const statusTexts = {
        'PENDING': '待开始',
        'DISPATCHED': '已派工',
        'IN_PROGRESS': '进行中',
        'COMPLETED': '已完成',
        'CANCELLED': '已取消'
      }
      return statusTexts[status] || '未知'
    },
    
    /**
     * 计算任务持续时间
     */
    calculateDuration(startTime, endTime) {
      if (!startTime || !endTime) return 1
      const start = new Date(startTime)
      const end = new Date(endTime)
      const hours = Math.ceil((end - start) / (1000 * 60 * 60))
      return Math.max(1, hours)
    },
    
    /**
     * 解析日期
     */
    parseDate(date) {
      if (date instanceof Date) {
        return date
      }
      return new Date(date)
    },
    
    /**
     * 按班组+人员分组任务数据
     */
    groupTasksByTeamAndPersonnel(taskData) {
      const groups = {}
      
      // console.log('开始按班组+人员分组任务数据:', taskData)
      
      taskData.forEach(task => {
        const teamName = task.teamName || task.processName || '未分配班组'
        const personnelId = task.personnelId || 'unassigned'
        const groupKey = `${teamName}_${personnelId}`
        
        if (!groups[groupKey]) {
          groups[groupKey] = {
            teamName: teamName,
            teamId: task.teamId,
            personnelId: personnelId,
            personnelName: task.personnelName || '未分配人员',
            phoneNumber: task.phoneNumber || task.personnelPhone || '无',
            tasks: []
          }
        }
        
        groups[groupKey].tasks.push(task)
      })
      
      // 转换为数组并按班组+人员排序
      const result = Object.values(groups).sort((a, b) => {
        // 先按班组排序
        if (a.teamName !== b.teamName) {
          return a.teamName.localeCompare(b.teamName)
        }
        // 再按人员排序
        return a.personnelName.localeCompare(b.personnelName)
      })
      
      // console.log('按班组+人员分组后的数据:', result)
      return result
    },
    
    /**
     * 转换任务数据为甘特图格式
     */
    transformToGanttTask(task) {
      try {
        const start_date = new Date(task.planStartTime)
        const end_date = new Date(task.planEndTime)
        const duration = Math.max(1, Math.ceil((end_date - start_date) / (1000 * 60 * 60))) // 至少1小时
        
        const ganttTask = {
          id: `task_${task.dispatchId || task.taskId || task.ticketId}`,
          text: `${task.workorderCode} - ${task.processName}`,
          start_date: start_date,
          end_date: end_date,
          duration: duration,
          progress: this.calculateProgress(task.dispatchStatus),
          type: 'task',
          
          // 任务详细信息（用于提示框显示）
          ticketCode: task.ticketCode || task.dispatchCode || '',
          workorderCode: task.workorderCode || task.workOrderCode || '',
          workorderName: task.workorderName || '',
          productCode: task.productCode || task.itemCode || '',
          processName: task.processName || '',
          planQuantity: task.planQuantity || 0,
          urgentFlag: task.urgentFlag || task.priority || 'N',
          deviceCode: task.deviceCode || task.machineryCode || task.equipmentCode || '',
          
          // 其他任务信息
          dispatchStatus: task.dispatchStatus || 'PENDING',
          issueTime: task.issueTime || task.createTime,
          issuer: task.issuer || task.createBy,
          workstationName: task.workstationName || '',
          unitOfMeasure: task.unitOfMeasure || '件',
          dispatchRemark: task.dispatchRemark || task.remark || '',
          
          // 人员信息（用于显示和筛选）
          personnelId: task.personnelId,
          personnelName: task.personnelName,
          teamName: task.teamName || task.teamCode,
          phoneNumber: task.phoneNumber || task.personnelPhone
        }
        
        // console.log('转换后的甘特图任务:', ganttTask)
        return ganttTask
      } catch (error) {
        // console.error('任务数据转换失败:', task, error)
        return null
      }
    },
    
    /**
     * 计算任务进度
     */
    calculateProgress(status) {
      const progressMap = {
        'PENDING': 0,
        'ISSUED': 0.2,
        'IN_PROGRESS': 0.6,
        'COMPLETED': 1.0,
        'RECALLED': 0
      }
      return progressMap[status] || 0
    },
    
    /**
     * 获取状态样式类
     */
    getStatusClass(status) {
      const classMap = {
        'PENDING': 'status-pending',
        'DISPATCHED': 'status-dispatched',
        'ISSUED': 'status-issued',
        'IN_PROGRESS': 'status-progress',
        'COMPLETED': 'status-completed',
        'RECALLED': 'status-recalled',
        'CANCELLED': 'status-cancelled'
      }
      return classMap[status] || 'status-pending'
    },
    
    /**
     * 获取状态文本
     */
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
    
    /**
     * 进入全屏模式
     */
    enterFullScreen() {
      this.isFullScreen = true
      document.body.classList.add('gantt-fullscreen')
      
      this.$nextTick(() => {
        if (this.ganttInstance) {
          gantt.setSizes()
        }
      })
      
      this.addStatusMessage('按ESC键或点击退出全屏按钮可退出全屏模式', 'info')
    },
    
    /**
     * 退出全屏模式
     */
    exitFullScreen() {
      this.isFullScreen = false
      document.body.classList.remove('gantt-fullscreen')

      this.$nextTick(() => {
        if (this.ganttInstance) {
          gantt.setSizes()
        }
      })

      this.addStatusMessage('已退出全屏模式', 'success')
    },

    /**
     * 切换整合区域的折叠状态（统计信息和控制面板一起控制）
     */
    toggleIntegratedCollapse() {
      this.isIntegratedCollapsed = !this.isIntegratedCollapsed

      // 添加状态消息反馈
      const message = this.isIntegratedCollapsed
        ? '控制面板和统计信息已收起'
        : '控制面板和统计信息已展开'
      this.addStatusMessage(message, 'info', 2000)

      // 延迟调整甘特图大小，确保动画完成
      this.$nextTick(() => {
        setTimeout(() => {
          if (this.ganttInstance) {
            gantt.setSizes()
          }
        }, 300) // 等待折叠动画完成
      })
    },

    /**
     * 切换甘特图主体区域的折叠状态
     */
    toggleGanttCollapse() {
      this.isGanttCollapsed = !this.isGanttCollapsed

      // 添加状态消息反馈
      const message = this.isGanttCollapsed
        ? '甘特图已收起，节省页面空间'
        : '甘特图已展开'
      this.addStatusMessage(message, 'info', 2000)

      // 如果展开甘特图，需要延迟调整大小
      if (!this.isGanttCollapsed) {
        this.$nextTick(() => {
          setTimeout(() => {
            if (this.ganttInstance) {
              gantt.setSizes()
            }
          }, 300) // 等待展开动画完成
        })
      }
    },
    
    /**
     * 更新任务统计
     */
    updateTaskStatistics(taskData) {
      if (!taskData || taskData.length === 0) {
        this.taskStatistics = {
          totalTasks: 0,
          inProgressTasks: 0,
          completedTasks: 0,
          overdueTasks: 0,
          workloadPercentage: 0
        }
        return
      }

      const totalTasks = taskData.length
      const inProgressTasks = taskData.filter(task => task.dispatchStatus === 'IN_PROGRESS').length
      const completedTasks = taskData.filter(task => task.dispatchStatus === 'COMPLETED').length

      // 计算延期任务：预计结束时间小于当前时间但状态不是已完成的任务
      const currentTime = new Date()
      const overdueTasks = taskData.filter(task => {
        if (task.dispatchStatus === 'COMPLETED') return false
        if (!task.planEndTime) return false
        const planEndTime = new Date(task.planEndTime)
        return planEndTime < currentTime
      }).length

      const workloadPercentage = Math.round((inProgressTasks / totalTasks) * 100)

      this.taskStatistics = {
        totalTasks,
        inProgressTasks,
        completedTasks,
        overdueTasks,
        workloadPercentage
      }
    },
    
    /**
     * 计算多个任务的平均进度
     */
    calculateAverageProgress(tasks) {
      if (!tasks || tasks.length === 0) return 0
      const totalProgress = tasks.reduce((sum, task) => {
        return sum + this.calculateProgress(task.dispatchStatus)
      }, 0)
      return Math.round(totalProgress / tasks.length)
    },
    
    /**
     * 获取多个任务的合并状态
     */
    getMergedStatus(tasks) {
      if (!tasks || tasks.length === 0) return 'PENDING'
      
      const statusCounts = {}
      tasks.forEach(task => {
        const status = task.dispatchStatus || 'PENDING'
        statusCounts[status] = (statusCounts[status] || 0) + 1
      })
      
      // 优先级：完成 > 进行中 > 已发放 > 待派工
      if (statusCounts.COMPLETED && statusCounts.COMPLETED === tasks.length) return 'COMPLETED'
      if (statusCounts.IN_PROGRESS) return 'IN_PROGRESS'
      if (statusCounts.ISSUED) return 'ISSUED'
      return 'PENDING'
    },

    /**
     * 刷新甘特图 - 供外部调用
     */
    refreshGantt() {
      if (this.ganttInstance) {
        this.addStatusMessage('正在刷新甘特图...', 'info', 2000)

        this.$nextTick(() => {
          // 重新设置甘特图大小
          gantt.setSizes()
          // 重新渲染
          gantt.render()
          // 如果有数据，重新加载
          if (this.taskData && this.taskData.length > 0) {
            this.updateGanttData(this.taskData)
          } else if (this.realGanttData && this.realGanttData.length > 0) {
            this.updateGanttData(this.realGanttData)
          } else {
            this.updateGanttData([])
          }

          this.addStatusMessage('甘特图刷新完成', 'success', 3000)
        })
      }
    },

    /**
     * 设置当前任务ID并重新加载数据
     * @param {String} taskCode - 任务编码
     */
    async setCurrentTask(taskCode) {
      // console.log('甘特图组件设置新任务ID:', taskCode)

      // 直接重新加载数据，组件会根据新的taskId（通过prop传递）获取数据
      // 由于taskId是通过prop传递的，我们直接调用loadGanttData让它重新获取数据
      await this.loadGanttData()
    }
  }
}
</script>

<style scoped lang="scss">
.personnel-gantt-integration {
  background: #fff;
  border-radius: 4px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  padding: 16px;
  width: 100%;
  max-width: 100%;
  overflow: hidden; // 父容器隐藏溢出
}

// 超紧凑工具栏样式 - 最大化空间利用
.gantt-compact-toolbar {
  margin-bottom: 6px;

  .toolbar-content {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 6px 12px;
    height: 32px;
    background: linear-gradient(135deg, #6c7ae0 0%, #7b68ee 100%);
    border-radius: 4px;
    color: white;
    font-size: 12px;

    .toolbar-left {
      display: flex;
      align-items: center;
      gap: 8px;

      i {
        font-size: 14px;
        color: #fff;
      }

      .toolbar-title {
        font-weight: 600;
        font-size: 13px;
      }

      .quick-stats {
        padding: 1px 6px;
        background: rgba(255, 255, 255, 0.15);
        border-radius: 8px;
        font-size: 10px;
        white-space: nowrap;

        &.progress {
          background: rgba(103, 194, 58, 0.8);
        }
      }
    }

    .toolbar-center {
      display: flex;
      align-items: center;
      gap: 8px;

      .view-controls {
        .el-button--mini {
          padding: 2px 6px;
          font-size: 10px;
          min-width: 20px;
        }
      }

      .display-controls {
        .el-button--mini {
          padding: 2px 4px;
          min-width: 20px;
        }
      }

      > .el-button--mini {
        padding: 2px 6px;
        font-size: 10px;
      }
    }

    .toolbar-right {
      display: flex;
      align-items: center;
      gap: 6px;

      .compact-stat {
        padding: 1px 4px;
        background: rgba(255, 255, 255, 0.1);
        border-radius: 6px;
        font-size: 10px;
        white-space: nowrap;

        &.workload {
          background: rgba(230, 162, 60, 0.8);
        }
      }

      .collapse-toggle {
        padding: 2px;
        min-width: 20px;
        color: rgba(255, 255, 255, 0.8);

        &:hover {
          color: white;
          background: rgba(255, 255, 255, 0.1);
        }
      }
    }
  }
}

// 保留原有的独立样式（用于全屏模式等特殊情况）
.gantt-header {
  margin-bottom: 16px;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  background-color: #fff;

  .gantt-title-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 16px;
    background-color: #fafafa;
    border-bottom: 1px solid #e4e7ed;
    border-radius: 4px 4px 0 0;

    .title-left h3 {
      margin: 0;
      color: #303133;
      font-size: 16px;
      font-weight: 600;
    }

    .header-collapse-btn {
      padding: 4px 8px;
      font-size: 12px;
      color: #606266;
      transition: all 0.2s;

      &:hover {
        color: #409eff;
        background-color: #ecf5ff;
      }

      .el-icon-arrow-up,
      .el-icon-arrow-down {
        margin-right: 4px;
      }
    }
  }

  .gantt-controls {
    padding: 12px 16px;
    display: flex;
    justify-content: flex-start;
    align-items: center;
  }

  // 收起状态下的样式
  &.collapsed {
    .gantt-title-bar {
      border-radius: 4px;
      border-bottom: none;
    }
  }
}

// 移除重复的gantt-controls样式，已在gantt-header中定义


.gantt-status-info {
  margin-bottom: 16px;
  background-color: #f5f7fa;
  border-radius: 4px;
  border: 1px solid #e4e7ed;
  transition: all 0.3s ease;

  .stats-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 16px;
    background-color: #fafafa;
    border-bottom: 1px solid #e4e7ed;
    border-radius: 4px 4px 0 0;

    .stats-title {
      font-size: 14px;
      font-weight: 600;
      color: #303133;
      display: flex;
      align-items: center;

      i {
        margin-right: 6px;
        color: #409eff;
      }
    }

    .collapse-btn {
      padding: 4px 8px;
      font-size: 12px;
      color: #606266;
      transition: all 0.2s;

      &:hover {
        color: #409eff;
        background-color: #ecf5ff;
      }

      .el-icon-arrow-up,
      .el-icon-arrow-down {
        margin-right: 4px;
      }
    }
  }

  .stats-content {
    padding: 16px;

    .stat-item {
      text-align: center;

      .stat-title {
        font-size: 14px;
        color: #909399;
        margin-bottom: 8px;
      }

      .stat-value {
        font-size: 24px;
        font-weight: 600;
        color: #303133;
      }
    }
  }

  // 收起状态下的样式
  &.collapsed {
    .stats-header {
      border-radius: 4px;
      border-bottom: none;
    }
  }
}

// 甘特图主体区域样式
.gantt-main-section {
  margin-bottom: 16px;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  background-color: #fff;

  .gantt-main-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 16px;
    background-color: #fafafa;
    border-bottom: 1px solid #e4e7ed;
    border-radius: 4px 4px 0 0;

    .main-title {
      h4 {
        margin: 0;
        color: #303133;
        font-size: 15px;
        font-weight: 600;
        display: flex;
        align-items: center;

        i {
          margin-right: 8px;
          color: #67c23a;
        }
      }
    }

    .main-header-right {
      .gantt-collapse-btn {
        padding: 6px 12px;
        font-size: 12px;
        color: #606266;
        transition: all 0.2s;
        border-radius: 4px;

        &:hover {
          color: #67c23a;
          background-color: #f0f9ff;
        }

        .el-icon-arrow-up,
        .el-icon-arrow-down {
          margin-right: 4px;
        }
      }
    }
  }

  .gantt-main-content {
    padding: 0;
    width: 100%;
  }

  // 收起状态下的样式
  &.collapsed {
    .gantt-main-header {
      border-radius: 4px;
      border-bottom: none;
    }
  }
}

.gantt-container {
  height: 500px; // 固定高度，防止水平滚动条被推出可视区域
  width: 100%;
  border: 1px solid #e6ebf5;
  border-radius: 4px;
  overflow: auto; // 甘特图容器允许滚动
  position: relative;
  margin: 8px 0 30px 0; // 增加底部边距，为水平滚动条留出空间
  box-sizing: border-box;
  z-index: 1; // 设置较低的z-index，确保滚动条不被遮挡

  #gantt_here {
    width: 100%;
    height: 480px; // 固定高度，比容器小20px，确保滚动条可见
    min-width: 1200px; // 进一步增加最小宽度，强制显示水平滚动条
    position: relative;
    overflow: auto; // 确保甘特图内部也可以滚动
    // 确保甘特图内容不会遮挡滚动条
    padding-bottom: 20px; // 增加底部内边距，为水平滚动条预留空间
  }
}

// 全屏模式样式
.fullscreen-mode {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 9999;
  background: white;
  padding: 0;
  
  .fullscreen-toolbar {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    height: 50px;
    background: #fff;
    border-bottom: 1px solid #dcdfe6;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0 20px;
    z-index: 10000;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    
    h3 {
      margin: 0;
      color: #303133;
      font-size: 16px;
    }
    
    .toolbar-right {
      display: flex;
      gap: 10px;
      align-items: center;
    }
  }
  
  .gantt-status-info {
    margin-top: 60px;
  }
  
  .gantt-container {
    border: none;
    border-radius: 0;
    height: calc(100vh - 250px);
    margin-top: 10px;
    
    #gantt_here {
      height: 100% !important;
    }
  }
  
  .gantt-legend {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    margin: 0;
    border-radius: 0;
    border-top: 1px solid #dcdfe6;
  }
}

.gantt-legend {
  margin: 16px; // 与甘特图容器保持一致的内边距
  padding: 12px;
  background-color: #f5f7fa;
  border-radius: 4px;
  border-top: 1px solid #e4e7ed; // 添加顶部边框与甘特图分隔
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  z-index: 0; // 设置较低的z-index，确保不遮挡滚动条
  position: relative; // 明确定位方式
  
  .legend-title {
    font-weight: 600;
    color: #303133;
    margin-right: 12px;
  }
  
  .legend-items {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
  }
  
  .legend-item {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 12px;
    color: #606266;
  }
  
  .legend-color {
    width: 16px;
    height: 16px;
    border-radius: 2px;
    display: inline-block;
  }
}

// 全屏时的body样式
:global(.gantt-fullscreen) {
  overflow: hidden;
}

// 响应式布局优化
@media (max-width: 768px) {
  // 甘特图整合头部的移动端适配
  .gantt-integrated-header {
    margin-bottom: 8px;

    .integrated-title-bar {
      padding: 6px 12px;
      min-height: 36px;

      .title-section {
        gap: 8px;

        .title-stats {
          .stat-chip {
            font-size: 10px;
            padding: 1px 6px;
          }
        }
      }

      .title-actions {
        .toggle-btn {
          font-size: 10px;
          padding: 3px 6px;
        }
      }
    }

    .integrated-content {
      .compact-controls {
        padding: 6px 12px;
        gap: 12px;
        flex-direction: column;
        align-items: flex-start;

        .control-group {
          width: 100%;
          justify-content: space-between;

          .group-label {
            font-size: 11px;
          }

          .el-button--mini {
            padding: 2px 4px;
            font-size: 10px;
          }
        }

        .compact-stats {
          width: 100%;
          margin-left: 0;
          justify-content: flex-start;

          .stat-item {
            font-size: 10px;
            padding: 1px 4px;
          }
        }
      }
    }
  }

  // 保留原有样式
  .gantt-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }

  .gantt-controls {
    width: 100%;
    justify-content: flex-end;
  }
}

// 小屏幕进一步优化
@media (max-width: 480px) {
  .gantt-integrated-header {
    .integrated-content {
      .compact-controls {
        .control-group {
          flex-direction: column;
          align-items: flex-start;
          gap: 4px;
        }
      }
    }
  }
}
</style>

<style lang="scss">
// 甘特图全局样式（不使用scoped）
.gantt_task_line {
  &.status-pending { 
    background-color: #FFA500 !important; 
    border-color: #FFA500 !important;
  }
  &.status-dispatched { 
    background-color: #4169E1 !important; 
    border-color: #4169E1 !important;
  }
  &.status-issued { 
    background-color: #E6A23C !important; 
    border-color: #E6A23C !important;
  }
  &.status-progress { 
    background-color: #1E90FF !important; 
    border-color: #1E90FF !important;
  }
  &.status-completed { 
    background-color: #32CD32 !important; 
    border-color: #32CD32 !important;
  }
  &.status-recalled { 
    background-color: #F56C6C !important; 
    border-color: #F56C6C !important;
  }
  &.status-cancelled { 
    background-color: #DC143C !important; 
    border-color: #DC143C !important;
  }
  
  &.urgent-task {
    border: 2px solid #ff4d4f !important;
    box-shadow: 0 0 5px rgba(255, 77, 79, 0.5) !important;
    animation: urgent-blink 2s infinite;
  }
}

// 图例颜色
.status-pending { background-color: #FFA500; }
.status-dispatched { background-color: #4169E1; }
.status-issued { background-color: #E6A23C; }
.status-progress { background-color: #1E90FF; }
.status-completed { background-color: #32CD32; }
.status-recalled { background-color: #F56C6C; }
.status-cancelled { background-color: #DC143C; }
.urgent-task { 
  background: linear-gradient(45deg, #ff4d4f, #ff7875);
  border: 1px solid #ff4d4f;
}

// 紧急任务闪烁动画
@keyframes urgent-blink {
  0%, 50% { opacity: 1; }
  25%, 75% { opacity: 0.7; }
}

// 多段任务样式
.multi-segment-task {
  background: transparent !important;
  border: 1px dashed #909399 !important;
  
  .gantt_task_content {
    background: transparent !important;
  }
}

.multi-segment-container {
  pointer-events: none;
  
  .task-segment {
    pointer-events: all;
    cursor: pointer;
    transition: opacity 0.2s;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
    
    &:hover {
      opacity: 1 !important;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
    }
    
    .segment-text {
      text-align: center;
      line-height: 20px;
      font-weight: 500;
    }
  }
}

// 多段任务样式
.multi-segment-task {
  .gantt_task_content {
    background: transparent !important;
    border: 1px dashed #ccc !important;
  }
  
  .gantt_task_progress {
    display: none !important;
  }
}

// 任务段样式
.task-segment {
  position: absolute;
  border-radius: 3px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
  transition: opacity 0.3s;
}

/* 时间标记线样式 */
.gantt_marker {
  z-index: 100;
}

.gantt_marker.current-time-marker .gantt_marker_content {
  background-color: #ff4444;
  color: white;
  padding: 2px 8px;
  border-radius: 3px;
  font-size: 12px;
  font-weight: bold;
}

.gantt_marker.shift-marker .gantt_marker_content {
  background-color: #4CAF50;
  color: white;
  padding: 2px 6px;
  border-radius: 3px;
  font-size: 11px;
}

/* 自定义徽章样式 */
.task-segment-badge {
  position: absolute;
  top: -8px;
  right: 5px;
  background-color: #409EFF;
  color: white;
  padding: 2px 6px;
  border-radius: 10px;
  font-size: 10px;
  font-weight: bold;
  z-index: 10;
  box-shadow: 0 1px 3px rgba(0,0,0,0.3);
}

.task-count-badge {
  position: absolute;
  top: 50%;
  left: 5px;
  transform: translateY(-50%);
  background-color: #67C23A;
  color: white;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: bold;
  z-index: 10;
  box-shadow: 0 1px 3px rgba(0,0,0,0.3);
}

.task-urgent-indicator {
  position: absolute;
  top: 2px;
  right: 25px;
  color: #F56C6C;
  font-size: 16px;
  z-index: 10;
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.7; transform: scale(1.1); }
}

.task-status-icon {
  position: absolute;
  bottom: 2px;
  right: 5px;
  font-size: 14px;
  font-weight: bold;
  z-index: 10;
}

.task-status-icon.status-completed { color: #67C23A; }
.task-status-icon.status-in-progress { color: #409EFF; }
.task-status-icon.status-paused { color: #E6A23C; }
.task-status-icon.status-cancelled { color: #F56C6C; }

.task-segment:hover {
  opacity: 1 !important;
  box-shadow: 0 2px 6px rgba(0,0,0,0.2);
}

.segment-label {
  color: #fff;
  font-size: 11px;
  padding: 0 4px;
  text-align: center;
  line-height: 20px;
  font-weight: 500;
}

// 自定义甘特图提示框样式
.gantt-tooltip {
  max-width: 300px;
  padding: 8px 12px;
  
  h4 {
    margin: 0 0 8px 0;
    color: #303133;
    font-size: 14px;
  }
  
  p {
    margin: 4px 0;
    font-size: 12px;
    color: #606266;
  }
}

// 甘特图表格头部样式
.gantt_grid_head_cell {
  background-color: #fafafa !important;
  color: #303133 !important;
  font-weight: 600 !important;
}

// 甘特图滚动条样式
.gantt_layout_content {
  scrollbar-width: thin;
  scrollbar-color: #c1c1c1 transparent;
}

.gantt_layout_content::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

.gantt_layout_content::-webkit-scrollbar-thumb {
  background-color: #c1c1c1;
  border-radius: 4px;

  &:hover {
    background-color: #a1a1a1;
  }
}

.gantt_layout_content::-webkit-scrollbar-track {
  background-color: transparent;
}

// 甘特图主要容器滚动条（确保甘特图本身的滚动条可见）
:global(.gantt_container),
:global(.gantt_task_bg),
:global(.gantt_data_area),
:global(.gantt_grid_data),
:global(.gantt_task_data) {
  &::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }

  &::-webkit-scrollbar-thumb {
    background-color: #c1c1c1;
    border-radius: 4px;

    &:hover {
      background-color: #a1a1a1;
    }
  }

  &::-webkit-scrollbar-track {
    background-color: #f5f5f5;
  }
}

// 确保甘特图的所有滚动元素都有滚动条
:global(#gantt_here) {
  * {
    scrollbar-width: thin;
    scrollbar-color: #c1c1c1 #f5f5f5;
  }

  *::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }

  *::-webkit-scrollbar-thumb {
    background-color: #c1c1c1;
    border-radius: 4px;

    &:hover {
      background-color: #a1a1a1;
    }
  }

  *::-webkit-scrollbar-track {
    background-color: #f5f5f5;
  }
}

// 强制显示甘特图滚动条，解决遮挡问题
:global(.gantt_container) {
  overflow: auto !important; // 改为auto以显示滚动条
  overflow-x: auto !important; // 强制显示水平滚动条
  overflow-y: auto !important; // 强制显示垂直滚动条

  ::-webkit-scrollbar {
    width: 16px !important;  // 增加滚动条宽度，更易见
    height: 16px !important; // 增加滚动条高度，更易见
    z-index: 10000 !important;
    display: block !important; // 强制显示
  }

  ::-webkit-scrollbar-thumb {
    background-color: #409EFF !important;
    border-radius: 8px !important;
    border: 2px solid #ffffff !important;
    min-width: 20px !important; // 最小宽度
    min-height: 20px !important; // 最小高度

    &:hover {
      background-color: #337ecc !important;
    }
  }

  ::-webkit-scrollbar-track {
    background-color: #e4e7ed !important;
    border-radius: 8px !important;
  }

  ::-webkit-scrollbar-corner {
    background-color: #e4e7ed !important;
  }
}

// 确保甘特图水平滚动条区域可见
:global(.gantt_hor_scroll) {
  z-index: 10000 !important;
  height: 20px !important;
  background-color: #f5f5f5 !important;
}

// 确保甘特图垂直滚动条区域可见
:global(.gantt_ver_scroll) {
  z-index: 10000 !important;
  width: 20px !important;
  background-color: #f5f5f5 !important;
}

// 甘特图统计区域样式
.gantt-statistics-section {
  margin-bottom: 8px;

  .stats-container {
    padding: 0 4px;

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;

      .stat-card {
        display: flex;
        align-items: center;
        padding: 8px 12px;
        background: white;
        border-radius: 6px;
        border: 1px solid #e4e7ed;
        transition: all 0.3s ease;
        min-height: 60px;

        &:hover {
          border-color: #c0c4cc;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }

        .stat-icon {
          margin-right: 12px;
          width: 36px;
          height: 36px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          font-size: 18px;
          color: white;
        }

        .stat-content {
          flex: 1;

          .stat-value {
            font-size: 20px;
            font-weight: 700;
            margin-bottom: 2px;
            color: #303133;
          }

          .stat-label {
            font-size: 12px;
            color: #909399;
            font-weight: 500;
          }
        }

        &.total {
          .stat-icon {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          }
        }

        &.completed {
          .stat-icon {
            background: linear-gradient(135deg, #67C23A 0%, #85CE61 100%);
          }
        }

        &.progress {
          .stat-icon {
            background: linear-gradient(135deg, #409EFF 0%, #66B1FF 100%);
          }
        }

        &.overdue {
          .stat-icon {
            background: linear-gradient(135deg, #F56C6C 0%, #F78989 100%);
          }
        }
      }
    }
  }
}
</style>