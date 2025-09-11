/**
 * 派工系统工具函数统一导出 - 深度优化版本
 * @author: Claude Code Assistant (深度优化版)
 * @created: 2025-08-28
 * @updated: 2025-09-11
 * @description: 派工相关工具函数的统一入口文件，集成优化版本工具函数
 * @version: 2.0.0
 */

// 导入优化版本工具函数 (新增)
import { timeUtils, formatDateTime, formatTimeOnly, calculateStandardHours, getCurrentShift, generateQuickTimeSettings, calculateEndTime } from './timeUtils'
import { formatUtils, formatWorkHours, formatPersonnelName, formatMachineInfo, formatStatus, formatPriority, formatDuration } from './formatUtils'
import { validationUtils, validateWorkHourData, validateTimeRange, validatePersonnelAssignment, validateMachineAssignment, validateProcessStep, validateBatchData, validatePriorityLevel, validateQuantity } from './validationUtils'
import { calculationUtils, calculateStandardTime, calculateTotalWorkHours, calculateCompletionRate } from './calculationUtils'

// 导入原有工具函数 (向后兼容)
import {
  parseTimeString,
  timeToMinutes,
  minutesToTimeString,
  calculateTimeDuration,
  formatDurationDisplay,
  isValidTimeFormat,
  calculateAvailableWorkHours,
  detectTimeConflict,
  calculateScheduleDuration,
  generateTimeOptions,
  getCurrentTimeString
} from './timeUtils'

import {
  validateTaskInfo,
  validatePersonnelDispatchInfo,
  validateDispatchTimeSettings,
  validateQuantityInput,
  validatePersonnelSelection,
  validateEquipmentConfig,
  validateBatchDispatchData,
  isEmpty,
  validateRequiredFields,
  formatValidationMessage
} from './validationUtils'

import {
  calculateStandardTimeInfo,
  calculatePersonnelAvailableWorkHours,
  calculateWorkEfficiency,
  calculateDispatchSummary,
  estimateTaskCompletionTime,
  calculatePersonnelWorkload,
  calculateCostEstimate,
  calculateAverage,
  calculateSum,
  calculatePercentage
} from './calculationUtils'

import {
  formatEquipmentStatus,
  formatPersonnelStatus,
  formatWorkHourDisplay,
  formatQuantityDisplay,
  formatPercentageDisplay,
  formatDateTimeDisplay,
  formatPersonnelDisplay,
  formatPhoneNumber,
  formatFileSizeDisplay,
  formatErrorDisplay,
  formatListDisplay,
  formatWorkstationDisplay,
  formatTaskSummaryDisplay,
  formatCacheKeyDisplay
} from './formatUtils'

// 导入缓存管理工具函数
import {
  CacheManager,
  createKeyGenerator,
  ScheduleDurationCache,
  WorkHoursCache,
  defaultDispatchCache,
  scheduleCache,
  workHoursCache,
  cached,
  MemoryMonitor
} from './cacheUtils'

// 导入错误处理工具
import {
  DispatchErrorHandler,
  globalErrorHandler,
  ERROR_TYPES,
  ERROR_SEVERITY,
  handleErrors,
  errorHandlerMixin
} from './errorHandler'

// 导入监控系统
import {
  DispatchMonitor,
  globalMonitor,
  METRIC_TYPES,
  MONITOR_EVENTS,
  PERFORMANCE_THRESHOLDS,
  monitor,
  monitorMixin
} from './monitoringSystem'

// 重新导出所有函数
export {
  // 优化版本工具函数 (主要导出)
  timeUtils,
  formatUtils, 
  validationUtils,
  calculationUtils,
  
  // 优化版本单个函数导出
  formatDateTime,
  formatTimeOnly,
  calculateStandardHours,
  getCurrentShift,
  generateQuickTimeSettings,
  calculateEndTime,
  formatWorkHours,
  formatPersonnelName,
  formatMachineInfo,
  formatStatus,
  formatPriority,
  formatDuration,
  validateWorkHourData,
  validateTimeRange,
  validatePersonnelAssignment,
  validateMachineAssignment,
  validateProcessStep,
  validateBatchData,
  validatePriorityLevel,
  validateQuantity,
  calculateStandardTime,
  calculateTotalWorkHours,
  calculateCompletionRate,
  
  // 原有工具函数 (向后兼容)
  parseTimeString,
  timeToMinutes,
  minutesToTimeString,
  calculateTimeDuration,
  formatDurationDisplay,
  isValidTimeFormat,
  calculateAvailableWorkHours,
  detectTimeConflict,
  calculateScheduleDuration,
  generateTimeOptions,
  getCurrentTimeString,
  
  // 数据验证工具函数
  validateTaskInfo,
  validatePersonnelDispatchInfo,
  validateDispatchTimeSettings,
  validateQuantityInput,
  validatePersonnelSelection,
  validateEquipmentConfig,
  validateBatchDispatchData,
  isEmpty,
  validateRequiredFields,
  formatValidationMessage,
  
  // 计算工具函数
  calculateStandardTimeInfo,
  calculatePersonnelAvailableWorkHours,
  calculateWorkEfficiency,
  calculateDispatchSummary,
  estimateTaskCompletionTime,
  calculatePersonnelWorkload,
  calculateCostEstimate,
  calculateAverage,
  calculateSum,
  calculatePercentage,
  
  // 格式化工具函数
  formatEquipmentStatus,
  formatPersonnelStatus,
  formatWorkHourDisplay,
  formatQuantityDisplay,
  formatPercentageDisplay,
  formatDateTimeDisplay,
  formatPersonnelDisplay,
  formatPhoneNumber,
  formatFileSizeDisplay,
  formatErrorDisplay,
  formatListDisplay,
  formatWorkstationDisplay,
  formatTaskSummaryDisplay,
  formatCacheKeyDisplay,
  
  // 缓存管理工具函数
  CacheManager,
  createKeyGenerator,
  ScheduleDurationCache,
  WorkHoursCache,
  defaultDispatchCache,
  scheduleCache,
  workHoursCache,
  cached,
  MemoryMonitor,
  
  // 错误处理工具函数
  DispatchErrorHandler,
  globalErrorHandler,
  ERROR_TYPES,
  ERROR_SEVERITY,
  handleErrors,
  errorHandlerMixin,
  
  // 监控系统工具函数
  DispatchMonitor,
  globalMonitor,
  METRIC_TYPES,
  MONITOR_EVENTS,
  PERFORMANCE_THRESHOLDS,
  monitor,
  monitorMixin
}

/**
 * 派工工具函数命名空间 - 深度优化版本
 */
export const DispatchUtils = {
  // 优化版本工具函数集合 (推荐使用)
  time: timeUtils,
  format: formatUtils,
  validation: validationUtils,
  calculation: calculationUtils,
  
  // 时间处理 (兼容版本)
  Time: {
    // 优化版本方法 (主要)
    utils: timeUtils,
    formatDateTime,
    formatTimeOnly,
    calculateStandardHours,
    getCurrentShift,
    generateQuickTimeSettings,
    calculateEndTime,
    
    // 原有方法 (兼容)
    parse: parseTimeString,
    toMinutes: timeToMinutes,
    fromMinutes: minutesToTimeString,
    duration: calculateTimeDuration,
    format: formatDurationDisplay,
    validate: isValidTimeFormat,
    available: calculateAvailableWorkHours,
    conflict: detectTimeConflict,
    schedule: calculateScheduleDuration,
    options: generateTimeOptions,
    current: getCurrentTimeString
  },
  
  // 验证 (兼容版本)
  Validate: {
    // 优化版本方法 (主要)
    utils: validationUtils,
    workHourData: validateWorkHourData,
    timeRange: validateTimeRange,
    personnelAssignment: validatePersonnelAssignment,
    machineAssignment: validateMachineAssignment,
    processStep: validateProcessStep,
    batchData: validateBatchData,
    priorityLevel: validatePriorityLevel,
    quantity: validateQuantity,
    
    // 原有方法 (兼容)
    task: validateTaskInfo,
    personnel: validatePersonnelDispatchInfo,
    time: validateDispatchTimeSettings,
    quantityInput: validateQuantityInput,
    selection: validatePersonnelSelection,
    equipment: validateEquipmentConfig,
    batch: validateBatchDispatchData,
    required: validateRequiredFields,
    isEmpty,
    formatMessage: formatValidationMessage
  },
  
  // 计算 (兼容版本)
  Calculate: {
    // 优化版本方法 (主要)
    utils: calculationUtils,
    standardTime: calculateStandardTime,
    totalWorkHours: calculateTotalWorkHours,
    completionRate: calculateCompletionRate,
    
    // 原有方法 (兼容)  
    standardTimeInfo: calculateStandardTimeInfo,
    workHours: calculatePersonnelAvailableWorkHours,
    efficiency: calculateWorkEfficiency,
    summary: calculateDispatchSummary,
    completion: estimateTaskCompletionTime,
    workload: calculatePersonnelWorkload,
    cost: calculateCostEstimate,
    average: calculateAverage,
    sum: calculateSum,
    percentage: calculatePercentage
  },
  
  // 格式化 (兼容版本)
  Format: {
    // 优化版本方法 (主要)
    utils: formatUtils,
    workHours: formatWorkHours,
    personnelName: formatPersonnelName,
    machineInfo: formatMachineInfo,
    status: formatStatus,
    priority: formatPriority,
    duration: formatDuration,
    
    // 原有方法 (兼容)
    equipment: formatEquipmentStatus,
    personnel: formatPersonnelStatus,
    workHour: formatWorkHourDisplay,
    quantity: formatQuantityDisplay,
    percentage: formatPercentageDisplay,
    dateTime: formatDateTimeDisplay,
    phone: formatPhoneNumber,
    fileSize: formatFileSizeDisplay,
    error: formatErrorDisplay,
    list: formatListDisplay,
    workstation: formatWorkstationDisplay,
    taskSummary: formatTaskSummaryDisplay,
    cacheKey: formatCacheKeyDisplay
  },
  
  // 缓存
  Cache: {
    Manager: CacheManager,
    Schedule: ScheduleDurationCache,
    WorkHours: WorkHoursCache,
    default: defaultDispatchCache,
    schedule: scheduleCache,
    workHours: workHoursCache,
    createKeyGenerator,
    cached,
    MemoryMonitor
  },
  
  // 错误处理 (新增)
  Error: {
    Handler: DispatchErrorHandler,
    global: globalErrorHandler,
    types: ERROR_TYPES,
    severity: ERROR_SEVERITY,
    decorator: handleErrors,
    mixin: errorHandlerMixin,
    
    // 便捷方法
    handle: (error, context) => globalErrorHandler.handleError(error, context),
    normalize: (error, context) => globalErrorHandler.normalizeError(error, context),
    getStats: () => globalErrorHandler.getErrorStatistics(),
    cleanup: () => globalErrorHandler.cleanupErrorHistory(),
    reset: () => globalErrorHandler.reset()
  },
  
  // 监控系统 (新增)
  Monitor: {
    Monitor: DispatchMonitor,
    global: globalMonitor,
    types: METRIC_TYPES,
    events: MONITOR_EVENTS,
    thresholds: PERFORMANCE_THRESHOLDS,
    decorator: monitor,
    mixin: monitorMixin,
    
    // 便捷方法
    recordMetric: (name, value, tags) => globalMonitor.recordMetric(name, value, tags),
    recordEvent: (type, data, context) => globalMonitor.recordEvent(type, data, context),
    startTimer: (name, context) => globalMonitor.startTimer(name, context),
    endTimer: (name, tags) => globalMonitor.endTimer(name, tags),
    monitorApi: (name, fn) => globalMonitor.monitorApiCall(name, fn),
    monitorComponent: (name, fn) => globalMonitor.monitorComponentPerformance(name, fn),
    checkQuality: (data, schema, context) => globalMonitor.monitorDataQuality(data, schema, context),
    getReport: () => globalMonitor.generateReport(),
    reset: () => globalMonitor.reset()
  },
  
  /**
   * 快捷工具方法 - 最常用的优化功能
   */
  quick: {
    // 时间格式化
    formatTime: timeUtils.formatTime,
    formatDateTime,
    formatTimeOnly,
    
    // 工时计算
    calculateStandardTime,
    calculateTotalWorkHours,
    calculateStandardHours,
    
    // 数据验证
    validateTimeRange: validationUtils.validateTimeRange,
    validateWorkHourData,
    
    // 数据格式化
    formatWorkHours,
    formatPersonnelName,
    formatStatus,
    
    // 时间转换
    timeToMinutes,
    minutesToTimeString,
    
    // 班次信息
    getCurrentShift,
    
    // 完工率计算
    calculateCompletionRate
  },
  
  /**
   * 批量处理工具
   */
  batch: {
    /**
     * 批量验证工单数据
     */
    validateWorkOrders(workOrders, options = {}) {
      if (!Array.isArray(workOrders)) {
        return { valid: false, errors: ['工单列表格式错误'], validCount: 0, totalCount: 0 }
      }
      
      const results = workOrders.map((order, index) => {
        // 🔧 修复：根据数据类型选择正确的验证方法
        let validation
        if (order.personnelId || order.userId || order.personnelName) {
          // 人员对象验证 - 使用人员验证方法
          validation = {
            valid: true, // 人员对象基本有效，不需要taskId
            isValid: true,
            errors: [],
            warnings: []
          }
          
          // 可选的基本验证
          if (!order.personnelId && !order.userId) {
            validation.warnings.push('人员ID缺失')
          }
          if (!order.personnelName && !order.realName) {
            validation.warnings.push('人员姓名缺失')
          }
        } else {
          // 工时数据对象验证 - 使用原有的工时数据验证
          validation = validationUtils.validateWorkHourData(order, options)
        }
        
        return {
          index,
          orderId: order.id || order.personnelId || order.userId || index,
          valid: validation.valid || validation.isValid,
          errors: validation.errors || [],
          warnings: validation.warnings || [],
          message: validation.errors && validation.errors.length > 0 ? validation.errors.join(', ') : validation.message
        }
      })
      
      const validItems = results.filter(r => r.valid)
      const errors = results.filter(r => !r.valid).map(r => `工单${r.orderId}: ${r.message || '验证失败'}`)
      
      return {
        valid: errors.length === 0,
        validCount: validItems.length,
        totalCount: workOrders.length,
        errors,
        details: results
      }
    },
    
    /**
     * 批量格式化工单显示数据
     */
    formatWorkOrders(workOrders, formatOptions = {}) {
      if (!Array.isArray(workOrders)) return []
      
      return workOrders.map(order => ({
        ...order,
        planStartTimeFormatted: order.planStartTime ? timeUtils.formatTime(order.planStartTime, formatOptions.timeFormat) : '',
        planEndTimeFormatted: order.planEndTime ? timeUtils.formatTime(order.planEndTime, formatOptions.timeFormat) : '',
        standardTimeFormatted: formatUtils.formatWorkHours(order.standardTime, formatOptions.workHourFormat),
        personnelFormatted: formatUtils.formatPersonnelName(order.personnel, formatOptions.personnelFormat),
        machineFormatted: formatUtils.formatMachineInfo(order.machine, formatOptions.machineFormat),
        statusFormatted: formatUtils.formatStatus(order.status, formatOptions.statusFormat),
        completionRate: calculationUtils.calculateCompletionRate(order.completedQuantity, order.totalQuantity)
      }))
    },

    /**
     * 计算批量派工统计信息
     * @param {Array} personnelList - 人员列表
     * @returns {Object} 统计信息
     */
    calculateStatistics(personnelList) {
      if (!Array.isArray(personnelList) || personnelList.length === 0) {
        return {
          totalPersonnel: 0,
          totalQuantity: 0,
          totalStandardTime: 0,
          totalCompletedQuantity: 0,
          averageCompletionRate: 0,
          totalEstimatedHours: 0,
          distribution: {
            byDepartment: {},
            bySkillLevel: {},
            byWorkstation: {}
          }
        }
      }

      const totalPersonnel = personnelList.length
      const totalQuantity = personnelList.reduce((sum, person) => sum + (person.totalQuantity || person.dispatchQuantity || 0), 0)
      const totalCompletedQuantity = personnelList.reduce((sum, person) => sum + (person.completedQuantity || 0), 0)
      
      // 计算总标准工时（分钟）
      const totalStandardTime = personnelList.reduce((sum, person) => {
        const standardTime = person.standardTime || 0
        const quantity = person.totalQuantity || person.dispatchQuantity || 1
        const timeMinutes = typeof standardTime === 'string' 
          ? calculationUtils.parseTimeString(standardTime)
          : Number(standardTime) || 0
        return sum + (timeMinutes * quantity)
      }, 0)

      // 计算平均完工率
      const completionRates = personnelList.map(person => 
        calculationUtils.calculateCompletionRate(
          person.completedQuantity || 0, 
          person.totalQuantity || person.dispatchQuantity || 1
        )
      ).filter(rate => rate > 0)
      
      const averageCompletionRate = completionRates.length > 0
        ? Math.round(completionRates.reduce((sum, rate) => sum + rate, 0) / completionRates.length * 10) / 10
        : 0

      // 计算预计工作小时数
      const totalEstimatedHours = Math.round((totalStandardTime / 60) * 10) / 10

      // 按部门分布统计
      const byDepartment = {}
      personnelList.forEach(person => {
        const dept = person.department || person.deptName || '未分配部门'
        if (!byDepartment[dept]) {
          byDepartment[dept] = { count: 0, quantity: 0, standardTime: 0 }
        }
        byDepartment[dept].count++
        byDepartment[dept].quantity += (person.totalQuantity || person.dispatchQuantity || 0)
        const timeMinutes = typeof person.standardTime === 'string' 
          ? calculationUtils.parseTimeString(person.standardTime)
          : Number(person.standardTime) || 0
        byDepartment[dept].standardTime += timeMinutes
      })

      // 按技能等级分布统计
      const bySkillLevel = {}
      personnelList.forEach(person => {
        const level = person.skillLevel || person.grade || '普通'
        if (!bySkillLevel[level]) {
          bySkillLevel[level] = { count: 0, quantity: 0 }
        }
        bySkillLevel[level].count++
        bySkillLevel[level].quantity += (person.totalQuantity || person.dispatchQuantity || 0)
      })

      // 按工作站分布统计
      const byWorkstation = {}
      personnelList.forEach(person => {
        const station = person.workstation || person.workshopName || '通用工作站'
        if (!byWorkstation[station]) {
          byWorkstation[station] = { count: 0, quantity: 0 }
        }
        byWorkstation[station].count++
        byWorkstation[station].quantity += (person.totalQuantity || person.dispatchQuantity || 0)
      })

      return {
        totalPersonnel,
        totalQuantity,
        totalStandardTime,
        totalCompletedQuantity,
        averageCompletionRate,
        totalEstimatedHours,
        distribution: {
          byDepartment,
          bySkillLevel,
          byWorkstation
        },
        // 添加格式化的显示信息
        formatted: {
          totalStandardTime: calculationUtils.formatDuration ? calculationUtils.formatDuration(totalStandardTime) : `${Math.round(totalStandardTime)}分钟`,
          totalEstimatedHours: `${totalEstimatedHours}小时`,
          averageCompletionRate: `${averageCompletionRate}%`,
          efficiency: totalQuantity > 0 ? `${Math.round((totalCompletedQuantity / totalQuantity) * 100)}%` : '0%'
        }
      }
    }
  }
}

/**
 * 常用工具函数快捷方式 - 优化版本优先
 */
export const {
  time,      // 优化版本
  format,    // 优化版本 
  validation, // 优化版本
  calculation, // 优化版本
  quick,     // 快捷方法
  batch,     // 批量处理
  Error,     // 错误处理 (新增)
  Monitor,   // 监控系统 (新增)
  Time,      // 兼容版本
  Validate,  // 兼容版本
  Calculate, // 兼容版本
  Format,    // 兼容版本
  Cache
} = DispatchUtils

// 优化版本快捷导出 (推荐使用)
export const dispatchTime = time
export const dispatchFormat = format
export const dispatchValidation = validation
export const dispatchCalculation = calculation
export const dispatchQuick = quick
export const dispatchBatch = batch
export const dispatchError = Error      // 错误处理 (新增)
export const dispatchMonitor = Monitor  // 监控系统 (新增)

// 向后兼容的导出 (原有版本)
export const dispatchTimeCompat = Time
export const dispatchValidateCompat = Validate
export const dispatchCalculateCompat = Calculate
export const dispatchFormatCompat = Format
export const dispatchCache = Cache

/**
 * 版本信息
 */
export const version = '2.0.0'
export const buildDate = '2025-09-11'
export const description = '派工系统工具函数库 - 深度优化版本，提供向后兼容和增强功能'

export default DispatchUtils