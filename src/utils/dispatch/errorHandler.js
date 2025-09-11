/**
 * 派工系统错误处理和验证机制 - 深度优化版本
 * 统一错误处理、数据验证和异常恢复机制
 * @author Claude Code Assistant (深度优化版)
 * @date 2025-09-11
 * @version 2.0.0
 */

import { dispatchValidation, dispatchFormat, dispatchTime } from './index'
import { formatPersonnelName } from './formatUtils'

/**
 * 错误类型常量
 */
export const ERROR_TYPES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',      // 验证错误
  NETWORK_ERROR: 'NETWORK_ERROR',           // 网络错误  
  BUSINESS_ERROR: 'BUSINESS_ERROR',         // 业务错误
  SYSTEM_ERROR: 'SYSTEM_ERROR',             // 系统错误
  DATA_ERROR: 'DATA_ERROR',                 // 数据错误
  TIMEOUT_ERROR: 'TIMEOUT_ERROR',           // 超时错误
  PERMISSION_ERROR: 'PERMISSION_ERROR',     // 权限错误
  CONFLICT_ERROR: 'CONFLICT_ERROR'          // 冲突错误
}

/**
 * 错误严重程度
 */
export const ERROR_SEVERITY = {
  LOW: 'low',           // 低 - 警告信息
  MEDIUM: 'medium',     // 中 - 需要处理但不阻止操作  
  HIGH: 'high',         // 高 - 阻止操作继续
  CRITICAL: 'critical'  // 严重 - 系统级错误
}

/**
 * 派工系统错误处理器
 */
export class DispatchErrorHandler {
  constructor(options = {}) {
    this.options = {
      enableLogging: true,
      enableAutoRecovery: true,
      maxRetryCount: 3,
      retryDelay: 1000,
      ...options
    }
    
    this.errorHistory = []
    this.retryCount = new Map() // 记录重试次数
    this.recoveryStrategies = new Map() // 恢复策略
    
    this.initializeRecoveryStrategies()
  }

  /**
   * 初始化恢复策略
   */
  initializeRecoveryStrategies() {
    // 网络错误恢复策略
    this.recoveryStrategies.set(ERROR_TYPES.NETWORK_ERROR, {
      canRecover: true,
      recoveryAction: async (error, context) => {
        if (this.getRetryCount(error.id) < this.options.maxRetryCount) {
          await this.delay(this.options.retryDelay)
          this.incrementRetryCount(error.id)
          return { shouldRetry: true, message: '网络连接异常，正在重试...' }
        }
        return { shouldRetry: false, message: '网络连接失败，请检查网络状态' }
      }
    })

    // 数据验证错误恢复策略
    this.recoveryStrategies.set(ERROR_TYPES.VALIDATION_ERROR, {
      canRecover: true,
      recoveryAction: async (error, context) => {
        const fixedData = await this.autoFixValidationError(error, context)
        if (fixedData) {
          return { 
            shouldRetry: true, 
            fixedData,
            message: '数据格式已自动修正，重新验证中...' 
          }
        }
        return { 
          shouldRetry: false, 
          message: `数据验证失败: ${error.message}，请手动修正` 
        }
      }
    })

    // 业务冲突错误恢复策略
    this.recoveryStrategies.set(ERROR_TYPES.CONFLICT_ERROR, {
      canRecover: true,
      recoveryAction: async (error, context) => {
        const resolution = await this.resolveConflict(error, context)
        return resolution
      }
    })

    // 超时错误恢复策略
    this.recoveryStrategies.set(ERROR_TYPES.TIMEOUT_ERROR, {
      canRecover: true,
      recoveryAction: async (error, context) => {
        if (this.getRetryCount(error.id) < this.options.maxRetryCount) {
          await this.delay(this.options.retryDelay * 2) // 超时时延长重试间隔
          this.incrementRetryCount(error.id)
          return { shouldRetry: true, message: '请求超时，正在重试...' }
        }
        return { shouldRetry: false, message: '请求超时，请稍后重试' }
      }
    })
  }

  /**
   * 处理错误的主要方法
   * @param {Error|Object} error - 错误对象
   * @param {Object} context - 上下文信息
   * @param {Object} options - 处理选项
   * @returns {Promise<Object>} 处理结果
   */
  async handleError(error, context = {}, options = {}) {
    const processedError = this.normalizeError(error, context)
    
    // 记录错误
    this.logError(processedError, context)
    
    // 记录错误历史
    this.errorHistory.push({
      ...processedError,
      timestamp: new Date(),
      context: { ...context }
    })

    // 尝试自动恢复
    let recoveryResult = null
    if (this.options.enableAutoRecovery && !options.skipAutoRecovery) {
      recoveryResult = await this.attemptRecovery(processedError, context)
    }

    return {
      error: processedError,
      recovery: recoveryResult,
      handled: !!recoveryResult?.shouldRetry,
      message: recoveryResult?.message || this.getErrorMessage(processedError)
    }
  }

  /**
   * 标准化错误对象
   * @param {Error|Object} error - 原始错误
   * @param {Object} context - 上下文
   * @returns {Object} 标准化错误对象
   */
  normalizeError(error, context) {
    let errorType = ERROR_TYPES.SYSTEM_ERROR
    let severity = ERROR_SEVERITY.MEDIUM
    let message = '未知错误'
    let code = 'UNKNOWN'
    let details = {}

    if (error instanceof Error) {
      message = error.message
      if (error.name) {
        code = error.name.toUpperCase()
      }
    } else if (typeof error === 'object') {
      message = error.message || error.msg || '系统错误'
      code = error.code || error.status || 'UNKNOWN'
      details = error.details || {}
      
      // 根据响应状态码判断错误类型
      if (error.status || error.code) {
        const statusCode = error.status || error.code
        if (statusCode >= 400 && statusCode < 500) {
          errorType = statusCode === 401 || statusCode === 403 ? 
            ERROR_TYPES.PERMISSION_ERROR : ERROR_TYPES.BUSINESS_ERROR
          severity = ERROR_SEVERITY.MEDIUM
        } else if (statusCode >= 500) {
          errorType = ERROR_TYPES.SYSTEM_ERROR
          severity = ERROR_SEVERITY.HIGH
        }
      }

      // 根据错误消息内容判断类型
      if (message.includes('网络') || message.includes('连接') || message.includes('timeout')) {
        errorType = message.includes('timeout') ? ERROR_TYPES.TIMEOUT_ERROR : ERROR_TYPES.NETWORK_ERROR
        severity = ERROR_SEVERITY.MEDIUM
      } else if (message.includes('验证') || message.includes('格式') || message.includes('必填')) {
        errorType = ERROR_TYPES.VALIDATION_ERROR
        severity = ERROR_SEVERITY.LOW
      } else if (message.includes('冲突') || message.includes('占用') || message.includes('重复')) {
        errorType = ERROR_TYPES.CONFLICT_ERROR
        severity = ERROR_SEVERITY.MEDIUM
      }
    } else {
      message = String(error)
    }

    return {
      id: this.generateErrorId(),
      type: errorType,
      severity,
      code,
      message,
      details,
      timestamp: new Date().toISOString(),
      context: context.component || context.method || 'unknown'
    }
  }

  /**
   * 尝试自动恢复
   * @param {Object} error - 标准化错误对象
   * @param {Object} context - 上下文
   * @returns {Promise<Object>} 恢复结果
   */
  async attemptRecovery(error, context) {
    const strategy = this.recoveryStrategies.get(error.type)
    
    if (!strategy || !strategy.canRecover) {
      return null
    }

    try {
      return await strategy.recoveryAction(error, context)
    } catch (recoveryError) {
      this.logError({
        ...this.normalizeError(recoveryError),
        message: `恢复策略执行失败: ${recoveryError.message}`
      }, context)
      return null
    }
  }

  /**
   * 自动修复验证错误
   * @param {Object} error - 验证错误
   * @param {Object} context - 上下文
   * @returns {Promise<Object>} 修复后的数据
   */
  async autoFixValidationError(error, context) {
    const { data } = context
    if (!data) return null

    const fixedData = { ...data }
    let hasChanges = false

    // 时间格式修复
    if (error.message.includes('时间格式')) {
      ['planStartTime', 'planEndTime', 'startTime', 'endTime'].forEach(field => {
        if (fixedData[field] && typeof fixedData[field] === 'string') {
          try {
            const formattedTime = dispatchTime.formatTime(fixedData[field])
            if (formattedTime !== fixedData[field]) {
              fixedData[field] = formattedTime
              hasChanges = true
            }
          } catch (e) {
            // 时间格式化失败，尝试默认值
            if (field.includes('Start')) {
              fixedData[field] = dispatchTime.formatTime(new Date(), 'HH:mm:ss')
              hasChanges = true
            }
          }
        }
      })
    }

    // 数量修复
    if (error.message.includes('数量')) {
      ['quantity', 'dispatchQuantity', 'allocatedQuantity'].forEach(field => {
        if (fixedData[field] !== undefined) {
          const num = Number(fixedData[field])
          if (isNaN(num) || num < 0) {
            fixedData[field] = 0
            hasChanges = true
          } else if (num > 9999) {
            fixedData[field] = 9999
            hasChanges = true
          }
        }
      })
    }

    // 人员名称格式修复
    if (error.message.includes('人员') || error.message.includes('姓名')) {
      ['personnelName', 'userName', 'realName'].forEach(field => {
        if (fixedData[field] && typeof fixedData[field] === 'string') {
          const formatted = formatPersonnelName({
            [field]: fixedData[field]
          })
          if (formatted !== fixedData[field]) {
            fixedData[field] = formatted
            hasChanges = true
          }
        }
      })
    }

    return hasChanges ? fixedData : null
  }

  /**
   * 解决冲突
   * @param {Object} error - 冲突错误
   * @param {Object} context - 上下文
   * @returns {Promise<Object>} 解决方案
   */
  async resolveConflict(error, context) {
    // 时间冲突自动解决
    if (error.message.includes('时间冲突')) {
      return {
        shouldRetry: false,
        message: '检测到时间冲突，请调整派工时间',
        suggestedActions: [
          '调整开始时间',
          '调整结束时间', 
          '选择其他人员',
          '分批派工'
        ]
      }
    }

    // 设备占用冲突
    if (error.message.includes('设备') && error.message.includes('占用')) {
      return {
        shouldRetry: false,
        message: '设备已被占用，请选择其他设备或调整时间',
        suggestedActions: [
          '选择其他可用设备',
          '调整派工时间',
          '等待设备释放'
        ]
      }
    }

    return {
      shouldRetry: false,
      message: '发生冲突，请手动处理',
      suggestedActions: ['检查数据完整性', '联系管理员']
    }
  }

  /**
   * 记录错误日志
   * @param {Object} error - 错误对象
   * @param {Object} context - 上下文
   */
  logError(error, context) {
    if (!this.options.enableLogging) return

    const logLevel = this.getLogLevel(error.severity)
    const logMessage = `[派工系统错误] ${error.type}: ${error.message}`
    
    const logData = {
      error,
      context,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href
    }

    // 根据严重程度使用不同的日志级别
    if (logLevel === 'error') {
      console.error(logMessage, logData)
    } else if (logLevel === 'warn') {
      console.warn(logMessage, logData)
    } else {
      console.log(logMessage, logData)
    }
  }

  /**
   * 获取错误消息
   * @param {Object} error - 错误对象
   * @returns {string} 用户友好的错误消息
   */
  getErrorMessage(error) {
    const messages = {
      [ERROR_TYPES.VALIDATION_ERROR]: '数据验证失败，请检查输入信息',
      [ERROR_TYPES.NETWORK_ERROR]: '网络连接异常，请检查网络状态',
      [ERROR_TYPES.BUSINESS_ERROR]: '操作失败，请稍后重试',
      [ERROR_TYPES.SYSTEM_ERROR]: '系统错误，请联系管理员',
      [ERROR_TYPES.DATA_ERROR]: '数据异常，请刷新页面重试',
      [ERROR_TYPES.TIMEOUT_ERROR]: '请求超时，请稍后重试',
      [ERROR_TYPES.PERMISSION_ERROR]: '权限不足，请联系管理员',
      [ERROR_TYPES.CONFLICT_ERROR]: '操作冲突，请检查相关设置'
    }

    return messages[error.type] || error.message || '未知错误，请重试'
  }

  /**
   * 获取日志级别
   * @param {string} severity - 错误严重程度
   * @returns {string} 日志级别
   */
  getLogLevel(severity) {
    const levels = {
      [ERROR_SEVERITY.LOW]: 'log',
      [ERROR_SEVERITY.MEDIUM]: 'warn',
      [ERROR_SEVERITY.HIGH]: 'error',
      [ERROR_SEVERITY.CRITICAL]: 'error'
    }
    return levels[severity] || 'log'
  }

  /**
   * 生成错误ID
   * @returns {string} 唯一错误ID
   */
  generateErrorId() {
    return `dispatch_error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * 获取重试次数
   * @param {string} errorId - 错误ID
   * @returns {number} 重试次数
   */
  getRetryCount(errorId) {
    return this.retryCount.get(errorId) || 0
  }

  /**
   * 增加重试次数
   * @param {string} errorId - 错误ID
   */
  incrementRetryCount(errorId) {
    const currentCount = this.getRetryCount(errorId)
    this.retryCount.set(errorId, currentCount + 1)
  }

  /**
   * 延迟函数
   * @param {number} ms - 毫秒数
   * @returns {Promise}
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  /**
   * 清理错误历史
   * @param {number} maxAge - 最大保留时间（毫秒）
   */
  cleanupErrorHistory(maxAge = 24 * 60 * 60 * 1000) { // 默认24小时
    const now = Date.now()
    this.errorHistory = this.errorHistory.filter(
      error => (now - new Date(error.timestamp).getTime()) < maxAge
    )
  }

  /**
   * 获取错误统计
   * @returns {Object} 错误统计信息
   */
  getErrorStatistics() {
    const stats = {
      total: this.errorHistory.length,
      byType: {},
      bySeverity: {},
      recent: 0 // 最近1小时的错误数量
    }

    const oneHourAgo = Date.now() - 60 * 60 * 1000

    this.errorHistory.forEach(error => {
      // 按类型统计
      stats.byType[error.type] = (stats.byType[error.type] || 0) + 1
      
      // 按严重程度统计
      stats.bySeverity[error.severity] = (stats.bySeverity[error.severity] || 0) + 1
      
      // 最近错误统计
      if (new Date(error.timestamp).getTime() > oneHourAgo) {
        stats.recent++
      }
    })

    return stats
  }

  /**
   * 重置错误处理器状态
   */
  reset() {
    this.errorHistory = []
    this.retryCount.clear()
  }
}

/**
 * 全局错误处理器实例
 */
export const globalErrorHandler = new DispatchErrorHandler({
  enableLogging: true,
  enableAutoRecovery: true,
  maxRetryCount: 3,
  retryDelay: 1000
})

/**
 * 错误处理装饰器
 * @param {Object} options - 装饰器选项
 */
export function handleErrors(options = {}) {
  return function(target, propertyKey, descriptor) {
    const originalMethod = descriptor.value
    
    descriptor.value = async function(...args) {
      try {
        return await originalMethod.apply(this, args)
      } catch (error) {
        const context = {
          component: target.constructor.name,
          method: propertyKey,
          args: options.logArgs ? args : undefined
        }
        
        const result = await globalErrorHandler.handleError(error, context, options)
        
        if (result.recovery?.shouldRetry && result.recovery?.fixedData) {
          // 使用修复后的数据重新执行
          const fixedArgs = args.map((arg, index) => {
            return index === 0 && typeof arg === 'object' ? 
              { ...arg, ...result.recovery.fixedData } : arg
          })
          return await originalMethod.apply(this, fixedArgs)
        }
        
        // 如果不能自动恢复，重新抛出错误
        if (!result.handled) {
          throw error
        }
        
        return null
      }
    }
    
    return descriptor
  }
}

/**
 * Vue混入：为组件提供错误处理能力
 */
export const errorHandlerMixin = {
  created() {
    this.$errorHandler = globalErrorHandler
  },
  
  methods: {
    /**
     * 处理组件错误
     * @param {Error} error - 错误对象
     * @param {Object} context - 上下文
     * @returns {Promise} 处理结果
     */
    async handleError(error, context = {}) {
      const fullContext = {
        ...context,
        component: this.$options.name || 'UnknownComponent',
        route: this.$route?.path
      }
      
      const result = await this.$errorHandler.handleError(error, fullContext)
      
      // 显示用户友好的错误消息
      if (this.$message) {
        const messageType = result.error.severity === ERROR_SEVERITY.HIGH ? 'error' : 'warning'
        this.$message[messageType](result.message)
      }
      
      return result
    },
    
    /**
     * 安全执行异步方法
     * @param {Function} asyncFn - 异步函数
     * @param {Object} context - 上下文
     * @returns {Promise} 执行结果
     */
    async safeExecute(asyncFn, context = {}) {
      try {
        return await asyncFn()
      } catch (error) {
        return await this.handleError(error, context)
      }
    }
  }
}

export default DispatchErrorHandler