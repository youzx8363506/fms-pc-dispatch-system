/**
 * 派工系统监控和测试系统 - 深度优化版本
 * 提供性能监控、质量检测、自动化测试和实时诊断功能
 * @author Claude Code Assistant (深度优化版)
 * @date 2025-09-11
 * @version 2.0.0
 */

import { dispatchError, dispatchValidation, dispatchCalculation } from './index'

/**
 * 监控指标类型
 */
export const METRIC_TYPES = {
  PERFORMANCE: 'performance',        // 性能指标
  QUALITY: 'quality',               // 质量指标  
  RELIABILITY: 'reliability',       // 可靠性指标
  USABILITY: 'usability',          // 易用性指标
  BUSINESS: 'business'              // 业务指标
}

/**
 * 监控事件类型
 */
export const MONITOR_EVENTS = {
  COMPONENT_MOUNT: 'component_mount',
  COMPONENT_UPDATE: 'component_update',
  DATA_LOAD: 'data_load',
  USER_ACTION: 'user_action',
  API_CALL: 'api_call',
  ERROR_OCCURRED: 'error_occurred',
  PERFORMANCE_WARNING: 'performance_warning',
  VALIDATION_FAILED: 'validation_failed'
}

/**
 * 性能阈值常量
 */
export const PERFORMANCE_THRESHOLDS = {
  // 组件渲染时间 (ms)
  COMPONENT_RENDER_TIME: 100,
  // 数据加载时间 (ms)  
  DATA_LOAD_TIME: 2000,
  // API响应时间 (ms)
  API_RESPONSE_TIME: 3000,
  // 内存使用限制 (MB)
  MEMORY_USAGE: 100,
  // 组件更新频率 (次/秒)
  UPDATE_FREQUENCY: 10
}

/**
 * 派工系统监控器
 */
export class DispatchMonitor {
  constructor(options = {}) {
    this.options = {
      enablePerformanceMonitoring: true,
      enableQualityMonitoring: true,
      enableErrorTracking: true,
      enableUserTracking: false,
      sampleRate: 0.1, // 采样率
      bufferSize: 1000,
      reportInterval: 30000, // 30秒
      ...options
    }
    
    this.metrics = new Map()
    this.events = []
    this.timers = new Map()
    this.counters = new Map()
    this.watchers = new Map()
    
    this.startTime = Date.now()
    this.lastReportTime = this.startTime
    
    this.initializeMetrics()
    this.startReporting()
  }

  /**
   * 初始化监控指标
   */
  initializeMetrics() {
    // 性能指标
    this.metrics.set('component_render_time', [])
    this.metrics.set('data_load_time', [])
    this.metrics.set('api_response_time', [])
    this.metrics.set('memory_usage', [])
    
    // 质量指标
    this.metrics.set('validation_errors', [])
    this.metrics.set('calculation_errors', [])
    this.metrics.set('data_consistency', [])
    
    // 可靠性指标
    this.metrics.set('error_rate', [])
    this.metrics.set('success_rate', [])
    this.metrics.set('retry_count', [])
    
    // 业务指标
    this.metrics.set('dispatch_success_rate', [])
    this.metrics.set('time_conflict_rate', [])
    this.metrics.set('resource_utilization', [])
  }

  /**
   * 记录性能指标
   * @param {string} name - 指标名称
   * @param {number} value - 指标值
   * @param {Object} tags - 标签信息
   */
  recordMetric(name, value, tags = {}) {
    if (!this.options.enablePerformanceMonitoring) return
    
    const metric = {
      name,
      value,
      timestamp: Date.now(),
      tags: { ...tags }
    }
    
    if (!this.metrics.has(name)) {
      this.metrics.set(name, [])
    }
    
    const metrics = this.metrics.get(name)
    metrics.push(metric)
    
    // 保持缓冲区大小
    if (metrics.length > this.options.bufferSize) {
      metrics.splice(0, metrics.length - this.options.bufferSize)
    }
    
    // 检查性能阈值
    this.checkPerformanceThreshold(name, value, tags)
  }

  /**
   * 记录事件
   * @param {string} type - 事件类型
   * @param {Object} data - 事件数据
   * @param {Object} context - 上下文信息
   */
  recordEvent(type, data = {}, context = {}) {
    if (Math.random() > this.options.sampleRate) return // 采样控制
    
    const event = {
      id: this.generateId(),
      type,
      data,
      context,
      timestamp: Date.now(),
      url: window.location.href,
      userAgent: navigator.userAgent
    }
    
    this.events.push(event)
    
    // 保持缓冲区大小
    if (this.events.length > this.options.bufferSize) {
      this.events.splice(0, this.events.length - this.options.bufferSize)
    }
    
    // 触发实时处理
    this.processEventInRealTime(event)
  }

  /**
   * 开始计时
   * @param {string} name - 计时器名称
   * @param {Object} context - 上下文信息
   */
  startTimer(name, context = {}) {
    this.timers.set(name, {
      startTime: performance.now(),
      context
    })
  }

  /**
   * 结束计时并记录指标
   * @param {string} name - 计时器名称
   * @param {Object} additionalTags - 额外标签
   */
  endTimer(name, additionalTags = {}) {
    const timer = this.timers.get(name)
    if (!timer) return 0
    
    const duration = performance.now() - timer.startTime
    this.timers.delete(name)
    
    this.recordMetric(name, duration, {
      ...timer.context,
      ...additionalTags
    })
    
    return duration
  }

  /**
   * 增加计数器
   * @param {string} name - 计数器名称
   * @param {number} increment - 增量
   * @param {Object} tags - 标签
   */
  incrementCounter(name, increment = 1, tags = {}) {
    const key = `${name}_${JSON.stringify(tags)}`
    const current = this.counters.get(key) || 0
    this.counters.set(key, current + increment)
  }

  /**
   * 监控组件性能
   * @param {string} componentName - 组件名称
   * @param {Function} renderFn - 渲染函数
   * @returns {*} 渲染结果
   */
  async monitorComponentPerformance(componentName, renderFn) {
    const timerName = `${componentName}_render_time`
    
    this.startTimer(timerName, { component: componentName })
    this.recordEvent(MONITOR_EVENTS.COMPONENT_MOUNT, {}, { component: componentName })
    
    try {
      const result = await renderFn()
      
      const duration = this.endTimer(timerName)
      this.incrementCounter('component_renders', 1, { component: componentName })
      
      // 记录成功指标
      this.recordMetric('component_success_rate', 1, { component: componentName })
      
      return result
    } catch (error) {
      this.endTimer(timerName, { error: true })
      this.recordEvent(MONITOR_EVENTS.ERROR_OCCURRED, { 
        error: error.message,
        stack: error.stack
      }, { component: componentName })
      
      // 记录错误指标
      this.recordMetric('component_error_rate', 1, { component: componentName })
      
      throw error
    }
  }

  /**
   * 监控API调用
   * @param {string} apiName - API名称
   * @param {Function} apiFn - API调用函数
   * @returns {*} API结果
   */
  async monitorApiCall(apiName, apiFn) {
    const timerName = `${apiName}_api_time`
    
    this.startTimer(timerName, { api: apiName })
    this.recordEvent(MONITOR_EVENTS.API_CALL, { 
      api: apiName,
      startTime: Date.now() 
    })
    
    try {
      const result = await apiFn()
      
      const duration = this.endTimer(timerName)
      this.incrementCounter('api_calls', 1, { api: apiName, status: 'success' })
      
      // 记录API成功率
      this.recordMetric('api_success_rate', 1, { api: apiName })
      
      return result
    } catch (error) {
      const duration = this.endTimer(timerName, { error: true })
      
      this.recordEvent(MONITOR_EVENTS.ERROR_OCCURRED, {
        api: apiName,
        error: error.message,
        duration
      })
      
      this.incrementCounter('api_calls', 1, { api: apiName, status: 'error' })
      this.recordMetric('api_error_rate', 1, { api: apiName })
      
      throw error
    }
  }

  /**
   * 监控数据质量
   * @param {*} data - 数据对象
   * @param {Object} schema - 验证schema
   * @param {string} context - 上下文信息
   * @returns {Object} 质量报告
   */
  monitorDataQuality(data, schema = {}, context = '') {
    if (!this.options.enableQualityMonitoring) {
      return { valid: true, score: 1.0, issues: [] }
    }
    
    const qualityReport = {
      valid: true,
      score: 1.0,
      issues: [],
      metrics: {}
    }
    
    try {
      // 数据完整性检查
      const completenessScore = this.checkDataCompleteness(data, schema)
      qualityReport.metrics.completeness = completenessScore
      
      // 数据格式检查
      const formatScore = this.checkDataFormat(data, schema)
      qualityReport.metrics.format = formatScore
      
      // 数据一致性检查
      const consistencyScore = this.checkDataConsistency(data)
      qualityReport.metrics.consistency = consistencyScore
      
      // 业务规则检查
      const businessScore = this.checkBusinessRules(data, context)
      qualityReport.metrics.businessRules = businessScore
      
      // 计算总体质量分数
      qualityReport.score = (
        completenessScore * 0.3 +
        formatScore * 0.25 +
        consistencyScore * 0.25 +
        businessScore * 0.2
      )
      
      qualityReport.valid = qualityReport.score >= 0.7 // 70%通过阈值
      
      // 记录质量指标
      this.recordMetric('data_quality_score', qualityReport.score, { context })
      
    } catch (error) {
      qualityReport.valid = false
      qualityReport.score = 0
      qualityReport.issues.push(`质量检查异常: ${error.message}`)
      
      this.recordEvent(MONITOR_EVENTS.ERROR_OCCURRED, {
        error: error.message,
        context: `data_quality_${context}`
      })
    }
    
    return qualityReport
  }

  /**
   * 检查数据完整性
   * @param {*} data - 数据
   * @param {Object} schema - schema
   * @returns {number} 完整性分数 (0-1)
   */
  checkDataCompleteness(data, schema) {
    if (!data || typeof data !== 'object') return 0
    
    const requiredFields = schema.required || []
    if (requiredFields.length === 0) return 1.0
    
    let presentFields = 0
    requiredFields.forEach(field => {
      if (data[field] !== undefined && data[field] !== null && data[field] !== '') {
        presentFields++
      }
    })
    
    return presentFields / requiredFields.length
  }

  /**
   * 检查数据格式
   * @param {*} data - 数据
   * @param {Object} schema - schema
   * @returns {number} 格式分数 (0-1)
   */
  checkDataFormat(data, schema) {
    if (!data || typeof data !== 'object') return 0
    
    let totalChecks = 0
    let passedChecks = 0
    
    // 检查时间格式
    ['planStartTime', 'planEndTime', 'startTime', 'endTime'].forEach(field => {
      if (data[field] !== undefined) {
        totalChecks++
        const validation = dispatchValidation.validateTimeRange(data[field], data[field], { allowEmpty: true })
        if (validation.valid) passedChecks++
      }
    })
    
    // 检查数量格式
    ['quantity', 'dispatchQuantity', 'allocatedQuantity'].forEach(field => {
      if (data[field] !== undefined) {
        totalChecks++
        const validation = dispatchValidation.validateQuantity(data[field], {
          min: 0,
          max: 9999,
          allowZero: true,
          allowDecimal: false
        })
        if (validation.isValid) passedChecks++
      }
    })
    
    // 检查ID格式
    ['personnelId', 'taskId', 'machineryId'].forEach(field => {
      if (data[field] !== undefined) {
        totalChecks++
        if (typeof data[field] === 'number' && data[field] > 0) {
          passedChecks++
        }
      }
    })
    
    return totalChecks > 0 ? passedChecks / totalChecks : 1.0
  }

  /**
   * 检查数据一致性
   * @param {*} data - 数据
   * @returns {number} 一致性分数 (0-1)
   */
  checkDataConsistency(data) {
    if (!data || typeof data !== 'object') return 0
    
    let consistencyScore = 1.0
    const issues = []
    
    // 时间一致性检查
    if (data.planStartTime && data.planEndTime) {
      const startTime = new Date(data.planStartTime)
      const endTime = new Date(data.planEndTime)
      
      if (startTime >= endTime) {
        consistencyScore -= 0.3
        issues.push('结束时间必须晚于开始时间')
      }
    }
    
    // 数量一致性检查
    if (data.dispatchQuantity && data.allocatedQuantity) {
      if (data.dispatchQuantity !== data.allocatedQuantity) {
        consistencyScore -= 0.2
        issues.push('派工数量与分配数量不一致')
      }
    }
    
    // 人员设备关联性检查
    if (data.personnelId && data.machineryId) {
      // 这里可以加入更复杂的业务逻辑检查
      // 例如检查人员是否有操作该设备的权限
    }
    
    return Math.max(0, consistencyScore)
  }

  /**
   * 检查业务规则
   * @param {*} data - 数据
   * @param {string} context - 上下文
   * @returns {number} 业务规则分数 (0-1)
   */
  checkBusinessRules(data, context) {
    let ruleScore = 1.0
    
    // 派工相关业务规则
    if (context.includes('dispatch')) {
      // 规则1: 派工数量不能为0
      if (data.dispatchQuantity === 0) {
        ruleScore -= 0.4
      }
      
      // 规则2: 必须选择人员
      if (!data.personnelId && !data.userId) {
        ruleScore -= 0.5
      }
      
      // 规则3: 工作时间应该在合理范围内（不超过12小时）
      if (data.planStartTime && data.planEndTime) {
        const duration = dispatchCalculation.calculateTotalWorkHours([{
          planStartTime: data.planStartTime,
          planEndTime: data.planEndTime
        }])
        
        if (duration > 12 * 60) { // 超过12小时
          ruleScore -= 0.3
        }
      }
    }
    
    return Math.max(0, ruleScore)
  }

  /**
   * 检查性能阈值
   * @param {string} metricName - 指标名称
   * @param {number} value - 指标值
   * @param {Object} tags - 标签
   */
  checkPerformanceThreshold(metricName, value, tags = {}) {
    const thresholds = {
      'component_render_time': PERFORMANCE_THRESHOLDS.COMPONENT_RENDER_TIME,
      'data_load_time': PERFORMANCE_THRESHOLDS.DATA_LOAD_TIME,
      'api_response_time': PERFORMANCE_THRESHOLDS.API_RESPONSE_TIME
    }
    
    const threshold = thresholds[metricName]
    if (threshold && value > threshold) {
      this.recordEvent(MONITOR_EVENTS.PERFORMANCE_WARNING, {
        metric: metricName,
        value,
        threshold,
        exceeded: value - threshold
      }, tags)
      
      const config = typeof window !== 'undefined' && window.MONITOR_LOG_CONFIG || MONITOR_LOG_CONFIG
      if (config.enablePerformanceLog) {
        console.warn(`[性能警告] ${metricName}: ${value}ms 超过阈值 ${threshold}ms`, tags)
      }
    }
  }

  /**
   * 实时处理事件
   * @param {Object} event - 事件对象
   */
  processEventInRealTime(event) {
    // 错误事件实时处理
    if (event.type === MONITOR_EVENTS.ERROR_OCCURRED) {
      this.handleErrorEvent(event)
    }
    
    // 性能警告事件
    if (event.type === MONITOR_EVENTS.PERFORMANCE_WARNING) {
      this.handlePerformanceWarning(event)
    }
  }

  /**
   * 处理错误事件
   * @param {Object} event - 错误事件
   */
  handleErrorEvent(event) {
    // 增加错误计数
    this.incrementCounter('total_errors', 1, {
      component: event.context.component,
      type: event.data.error
    })
    
    // 如果启用错误追踪，记录到错误处理器
    if (this.options.enableErrorTracking && dispatchError) {
      dispatchError.handle(new Error(event.data.error), event.context)
    }
  }

  /**
   * 处理性能警告
   * @param {Object} event - 性能警告事件
   */
  handlePerformanceWarning(event) {
    // 记录性能问题
    this.incrementCounter('performance_warnings', 1, {
      metric: event.data.metric
    })
    
    // 如果性能问题严重，可以触发其他处理逻辑
    if (event.data.exceeded > event.data.threshold * 0.5) { // 超过50%阈值
      const config = typeof window !== 'undefined' && window.MONITOR_LOG_CONFIG || MONITOR_LOG_CONFIG
      if (config.enableErrorLog) {
        console.error('[严重性能问题]', event.data)
      }
    }
  }

  /**
   * 生成监控报告
   * @returns {Object} 监控报告
   */
  generateReport() {
    const now = Date.now()
    const timeRange = now - this.lastReportTime
    
    const report = {
      timestamp: now,
      timeRange,
      performance: this.generatePerformanceReport(),
      quality: this.generateQualityReport(),
      reliability: this.generateReliabilityReport(),
      business: this.generateBusinessReport(),
      events: this.getRecentEvents(),
      counters: Object.fromEntries(this.counters)
    }
    
    this.lastReportTime = now
    return report
  }

  /**
   * 生成性能报告
   * @returns {Object} 性能报告
   */
  generatePerformanceReport() {
    const performanceMetrics = [
      'component_render_time',
      'data_load_time', 
      'api_response_time'
    ]
    
    const report = {}
    
    performanceMetrics.forEach(metric => {
      const values = this.metrics.get(metric) || []
      if (values.length > 0) {
        const recentValues = values.filter(v => 
          Date.now() - v.timestamp < this.options.reportInterval
        ).map(v => v.value)
        
        if (recentValues.length > 0) {
          report[metric] = {
            count: recentValues.length,
            avg: recentValues.reduce((a, b) => a + b, 0) / recentValues.length,
            max: Math.max(...recentValues),
            min: Math.min(...recentValues),
            p95: this.calculatePercentile(recentValues, 0.95)
          }
        }
      }
    })
    
    return report
  }

  /**
   * 生成质量报告
   * @returns {Object} 质量报告
   */
  generateQualityReport() {
    const qualityScores = this.metrics.get('data_quality_score') || []
    const recentScores = qualityScores
      .filter(v => Date.now() - v.timestamp < this.options.reportInterval)
      .map(v => v.value)
    
    if (recentScores.length === 0) {
      return { avgScore: 0, count: 0 }
    }
    
    return {
      count: recentScores.length,
      avgScore: recentScores.reduce((a, b) => a + b, 0) / recentScores.length,
      minScore: Math.min(...recentScores),
      maxScore: Math.max(...recentScores),
      passRate: recentScores.filter(score => score >= 0.7).length / recentScores.length
    }
  }

  /**
   * 生成可靠性报告
   * @returns {Object} 可靠性报告
   */
  generateReliabilityReport() {
    const errorCount = this.counters.get('total_errors') || 0
    const totalOperations = Array.from(this.counters.keys())
      .filter(key => key.includes('success'))
      .reduce((sum, key) => sum + this.counters.get(key), 0)
    
    return {
      errorCount,
      totalOperations,
      errorRate: totalOperations > 0 ? errorCount / totalOperations : 0,
      uptime: (Date.now() - this.startTime) / 1000 / 60 // 分钟
    }
  }

  /**
   * 生成业务报告
   * @returns {Object} 业务报告
   */
  generateBusinessReport() {
    return {
      dispatches: this.counters.get('dispatch_operations') || 0,
      conflicts: this.counters.get('time_conflicts') || 0,
      validations: this.counters.get('validation_checks') || 0
    }
  }

  /**
   * 获取最近事件
   * @param {number} limit - 限制数量
   * @returns {Array} 事件列表
   */
  getRecentEvents(limit = 100) {
    return this.events
      .filter(event => Date.now() - event.timestamp < this.options.reportInterval)
      .slice(-limit)
  }

  /**
   * 计算百分位数
   * @param {Array} values - 数值数组
   * @param {number} percentile - 百分位 (0-1)
   * @returns {number} 百分位值
   */
  calculatePercentile(values, percentile) {
    const sorted = [...values].sort((a, b) => a - b)
    const index = Math.ceil(sorted.length * percentile) - 1
    return sorted[Math.max(0, index)]
  }

  /**
   * 开始定期报告
   */
  startReporting() {
    if (this.reportTimer) {
      clearInterval(this.reportTimer)
    }
    
    this.reportTimer = setInterval(() => {
      const report = this.generateReport()
      this.onReport(report)
    }, this.options.reportInterval)
  }

  /**
   * 报告处理回调
   * @param {Object} report - 监控报告
   */
  onReport(report) {
    // 通过全局配置控制日志输出
    const config = typeof window !== 'undefined' && window.MONITOR_LOG_CONFIG || MONITOR_LOG_CONFIG
    
    if (config.enableMonitorReport && process.env.NODE_ENV === 'development') {
      console.log('[派工系统监控报告]', report)
    }
    
    // 可以扩展为发送到监控服务器
  }

  /**
   * 生成唯一ID
   * @returns {string} ID
   */
  generateId() {
    return `monitor_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * 停止监控
   */
  stop() {
    if (this.reportTimer) {
      clearInterval(this.reportTimer)
      this.reportTimer = null
    }
  }

  /**
   * 重置监控数据
   */
  reset() {
    this.metrics.clear()
    this.events = []
    this.counters.clear()
    this.timers.clear()
    this.initializeMetrics()
    this.startTime = Date.now()
    this.lastReportTime = this.startTime
  }
}

/**
 * 全局监控配置 - 日志输出控制
 * 扩展派工系统专用日志分类控制
 */
export const MONITOR_LOG_CONFIG = {
  // === 通用监控日志 ===
  enableMonitorReport: false,     // 控制派工系统监控报告输出
  enablePerformanceLog: false,    // 控制性能日志输出
  enableErrorLog: true,           // 控制错误日志输出
  enableDebugLog: false,          // 控制调试日志输出
  
  // === 派工专用日志分类 ===
  dispatchDebugLog: false,        // 派工调试日志 - 功能开发和问题排查
  dispatchAPILog: false,          // 派工接口日志 - API调用和响应
  dispatchCalculationLog: false,  // 派工计算日志 - 工时计算、数量验证等
  dispatchEventLog: false,        // 派工事件日志 - 用户交互、状态变更
  dispatchTimeLog: false,         // 派工时间日志 - 时间选择器、时间计算
  dispatchDataLog: false,         // 派工数据日志 - 数据处理、同步更新
  
  // === 组件级别日志控制 ===
  cardModeLog: false,             // 卡片模式相关日志
  tableViewLog: false,            // 表格视图相关日志  
  statisticsLog: false,           // 统计计算相关日志
  validationLog: false,           // 数据验证相关日志
  
  // === 开发辅助日志 ===
  detailedDataLog: false,         // 详细数据结构日志 - 用于开发调试
  componentLifecycleLog: false,   // 组件生命周期日志
  stateChangeLog: false           // 状态变更追踪日志
}

/**
 * 全局监控实例
 */
export const globalMonitor = new DispatchMonitor({
  enablePerformanceMonitoring: true,
  enableQualityMonitoring: true,
  enableErrorTracking: true,
  sampleRate: process.env.NODE_ENV === 'development' ? 1.0 : 0.1,
  reportInterval: 30000
})

/**
 * 监控装饰器
 * @param {string} name - 监控名称
 * @param {Object} options - 选项
 */
export function monitor(name, options = {}) {
  return function(target, propertyKey, descriptor) {
    const originalMethod = descriptor.value
    
    descriptor.value = async function(...args) {
      const monitorName = `${name || target.constructor.name}_${propertyKey}`
      
      if (options.performance !== false) {
        return await globalMonitor.monitorComponentPerformance(
          monitorName,
          () => originalMethod.apply(this, args)
        )
      } else {
        return await originalMethod.apply(this, args)
      }
    }
    
    return descriptor
  }
}

/**
 * Vue监控混入
 */
export const monitorMixin = {
  created() {
    this.$monitor = globalMonitor
    
    if (this.$options.name) {
      this.$monitor.recordEvent(MONITOR_EVENTS.COMPONENT_MOUNT, {}, {
        component: this.$options.name
      })
    }
  },
  
  beforeDestroy() {
    if (this.$options.name) {
      this.$monitor.recordEvent('component_unmount', {}, {
        component: this.$options.name
      })
    }
  },
  
  methods: {
    /**
     * 监控方法调用
     * @param {string} methodName - 方法名
     * @param {Function} fn - 函数
     * @returns {*} 执行结果
     */
    async $monitorCall(methodName, fn) {
      const componentName = this.$options.name || 'UnknownComponent'
      return await this.$monitor.monitorComponentPerformance(
        `${componentName}_${methodName}`,
        fn
      )
    },
    
    /**
     * 监控数据质量
     * @param {*} data - 数据
     * @param {Object} schema - schema
     * @returns {Object} 质量报告
     */
    $monitorDataQuality(data, schema = {}) {
      const componentName = this.$options.name || 'UnknownComponent'
      return this.$monitor.monitorDataQuality(data, schema, componentName)
    },
    
    /**
     * 记录用户操作
     * @param {string} action - 操作名称
     * @param {Object} data - 数据
     */
    $recordUserAction(action, data = {}) {
      this.$monitor.recordEvent(MONITOR_EVENTS.USER_ACTION, {
        action,
        ...data
      }, {
        component: this.$options.name
      })
    }
  }
}

/**
 * 派工系统统一日志输出函数
 * 根据配置控制不同类型的日志输出
 */
export const dispatchLog = {
  /**
   * 派工调试日志
   */
  debug: (message, ...args) => {
    const config = typeof window !== 'undefined' && window.MONITOR_LOG_CONFIG || MONITOR_LOG_CONFIG
    if (config.dispatchDebugLog) {
      console.log(`🔧 [派工调试] ${message}`, ...args)
    }
  },
  
  /**
   * 派工API调用日志
   */
  api: (message, ...args) => {
    const config = typeof window !== 'undefined' && window.MONITOR_LOG_CONFIG || MONITOR_LOG_CONFIG
    if (config.dispatchAPILog) {
      console.log(`🌐 [派工API] ${message}`, ...args)
    }
  },
  
  /**
   * 派工计算日志
   */
  calculation: (message, ...args) => {
    const config = typeof window !== 'undefined' && window.MONITOR_LOG_CONFIG || MONITOR_LOG_CONFIG
    if (config.dispatchCalculationLog) {
      console.log(`📊 [派工计算] ${message}`, ...args)
    }
  },
  
  /**
   * 派工事件日志
   */
  event: (message, ...args) => {
    const config = typeof window !== 'undefined' && window.MONITOR_LOG_CONFIG || MONITOR_LOG_CONFIG
    if (config.dispatchEventLog) {
      console.log(`⚡ [派工事件] ${message}`, ...args)
    }
  },
  
  /**
   * 派工时间处理日志
   */
  time: (message, ...args) => {
    const config = typeof window !== 'undefined' && window.MONITOR_LOG_CONFIG || MONITOR_LOG_CONFIG
    if (config.dispatchTimeLog) {
      console.log(`🕐 [派工时间] ${message}`, ...args)
    }
  },
  
  /**
   * 派工数据处理日志
   */
  data: (message, ...args) => {
    const config = typeof window !== 'undefined' && window.MONITOR_LOG_CONFIG || MONITOR_LOG_CONFIG
    if (config.dispatchDataLog) {
      console.log(`💾 [派工数据] ${message}`, ...args)
    }
  },
  
  /**
   * 卡片模式日志
   */
  card: (message, ...args) => {
    const config = typeof window !== 'undefined' && window.MONITOR_LOG_CONFIG || MONITOR_LOG_CONFIG
    if (config.cardModeLog) {
      console.log(`🎴 [卡片模式] ${message}`, ...args)
    }
  },
  
  /**
   * 表格视图日志
   */
  table: (message, ...args) => {
    const config = typeof window !== 'undefined' && window.MONITOR_LOG_CONFIG || MONITOR_LOG_CONFIG
    if (config.tableViewLog) {
      console.log(`📋 [表格视图] ${message}`, ...args)
    }
  },
  
  /**
   * 统计计算日志
   */
  statistics: (message, ...args) => {
    const config = typeof window !== 'undefined' && window.MONITOR_LOG_CONFIG || MONITOR_LOG_CONFIG
    if (config.statisticsLog) {
      console.log(`📈 [统计计算] ${message}`, ...args)
    }
  },
  
  /**
   * 数据验证日志
   */
  validation: (message, ...args) => {
    const config = typeof window !== 'undefined' && window.MONITOR_LOG_CONFIG || MONITOR_LOG_CONFIG
    if (config.validationLog) {
      console.log(`✅ [数据验证] ${message}`, ...args)
    }
  },
  
  /**
   * 详细数据日志
   */
  detailedData: (message, ...args) => {
    const config = typeof window !== 'undefined' && window.MONITOR_LOG_CONFIG || MONITOR_LOG_CONFIG
    if (config.detailedDataLog) {
      console.log(`🔍 [详细数据] ${message}`, ...args)
    }
  },
  
  /**
   * 组件生命周期日志
   */
  lifecycle: (message, ...args) => {
    const config = typeof window !== 'undefined' && window.MONITOR_LOG_CONFIG || MONITOR_LOG_CONFIG
    if (config.componentLifecycleLog) {
      console.log(`🔄 [组件周期] ${message}`, ...args)
    }
  },
  
  /**
   * 状态变更日志
   */
  stateChange: (message, ...args) => {
    const config = typeof window !== 'undefined' && window.MONITOR_LOG_CONFIG || MONITOR_LOG_CONFIG
    if (config.stateChangeLog) {
      console.log(`🔀 [状态变更] ${message}`, ...args)
    }
  },
  
  /**
   * 错误日志（总是输出，除非完全禁用）
   */
  error: (message, ...args) => {
    const config = typeof window !== 'undefined' && window.MONITOR_LOG_CONFIG || MONITOR_LOG_CONFIG
    if (config.enableErrorLog) {
      console.error(`❌ [派工错误] ${message}`, ...args)
    }
  },
  
  /**
   * 警告日志
   */
  warn: (message, ...args) => {
    const config = typeof window !== 'undefined' && window.MONITOR_LOG_CONFIG || MONITOR_LOG_CONFIG
    if (config.enableErrorLog) { // 使用错误日志的开关
      console.warn(`⚠️ [派工警告] ${message}`, ...args)
    }
  }
}

/**
 * 监控日志控制工具函数
 */
export const monitorLogControl = {
  /**
   * 禁用所有监控日志输出
   */
  disableAllLogs() {
    Object.keys(MONITOR_LOG_CONFIG).forEach(key => {
      MONITOR_LOG_CONFIG[key] = false
    })
    if (typeof window !== 'undefined') {
      window.MONITOR_LOG_CONFIG = { ...MONITOR_LOG_CONFIG }
    }
    console.log('✅ 已禁用所有监控日志输出')
  },
  
  /**
   * 启用所有监控日志输出
   */
  enableAllLogs() {
    Object.keys(MONITOR_LOG_CONFIG).forEach(key => {
      MONITOR_LOG_CONFIG[key] = true
    })
    if (typeof window !== 'undefined') {
      window.MONITOR_LOG_CONFIG = { ...MONITOR_LOG_CONFIG }
    }
    console.log('✅ 已启用所有监控日志输出')
  },
  
  /**
   * 设置特定日志类型的开关状态
   * @param {string} logType - 日志类型
   * @param {boolean} enabled - 是否启用
   */
  setLogType(logType, enabled) {
    if (MONITOR_LOG_CONFIG.hasOwnProperty(logType)) {
      MONITOR_LOG_CONFIG[logType] = enabled
      if (typeof window !== 'undefined') {
        window.MONITOR_LOG_CONFIG = { ...MONITOR_LOG_CONFIG }
      }
      console.log(`✅ ${logType} 日志已${enabled ? '启用' : '禁用'}`)
    } else {
      console.warn(`❌ 未知的日志类型: ${logType}`)
    }
  },
  
  /**
   * 获取当前日志配置状态
   */
  getLogConfig() {
    const config = typeof window !== 'undefined' && window.MONITOR_LOG_CONFIG || MONITOR_LOG_CONFIG
    console.log('📋 当前监控日志配置:', config)
    return config
  },
  
  /**
   * 启用派工调试模式（开发时使用）
   */
  enableDispatchDebug() {
    this.setLogType('dispatchDebugLog', true)
    this.setLogType('dispatchEventLog', true) 
    this.setLogType('dispatchTimeLog', true)
    this.setLogType('cardModeLog', true)
    console.log('🔧 已启用派工调试模式')
  },
  
  /**
   * 启用派工数据追踪（数据问题排查）
   */
  enableDispatchDataTracking() {
    this.setLogType('dispatchDataLog', true)
    this.setLogType('statisticsLog', true)
    this.setLogType('detailedDataLog', true)
    this.setLogType('stateChangeLog', true)
    console.log('💾 已启用派工数据追踪模式')
  },
  
  /**
   * 启用派工时间追踪（时间计算问题排查）
   */
  enableDispatchTimeTracking() {
    this.setLogType('dispatchTimeLog', true)
    this.setLogType('dispatchCalculationLog', true)
    this.setLogType('statisticsLog', true)
    console.log('🕐 已启用派工时间追踪模式')
  },
  
  /**
   * 启用派工接口追踪（API问题排查）
   */
  enableDispatchAPITracking() {
    this.setLogType('dispatchAPILog', true)
    this.setLogType('validationLog', true)
    console.log('🌐 已启用派工接口追踪模式')
  },
  
  /**
   * 禁用所有派工日志（生产环境）
   */
  disableAllDispatchLogs() {
    const dispatchLogTypes = [
      'dispatchDebugLog', 'dispatchAPILog', 'dispatchCalculationLog',
      'dispatchEventLog', 'dispatchTimeLog', 'dispatchDataLog',
      'cardModeLog', 'tableViewLog', 'statisticsLog', 'validationLog',
      'detailedDataLog', 'componentLifecycleLog', 'stateChangeLog'
    ]
    
    dispatchLogTypes.forEach(logType => {
      this.setLogType(logType, false)
    })
    
    console.log('🚫 已禁用所有派工专用日志')
  }
}

// 将控制函数和日志函数暴露到全局，方便调试
if (typeof window !== 'undefined') {
  window.dispatchLog = dispatchLog
  window.monitorLogControl = monitorLogControl
  window.MONITOR_LOG_CONFIG = { ...MONITOR_LOG_CONFIG }
}

export default DispatchMonitor