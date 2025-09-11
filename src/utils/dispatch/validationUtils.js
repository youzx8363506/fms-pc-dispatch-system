/**
 * 派工系统验证工具集 - 优化版本
 * 统一数据验证工具，提升数据完整性和系统稳定性
 * @author Claude Code Assistant (深度优化版)
 * @date 2025-09-11
 * @version 2.0.0
 */

import moment from 'moment'
import { timeToMinutes, isValidTimeFormat } from './timeUtils'

/**
 * 数据验证工具集
 */
export const validationUtils = {
  /**
   * 验证工时派工数据 - 核心验证函数
   * @param {Object} workHourData 工时数据对象
   * @param {Object} options 验证选项
   * @returns {Object} 验证结果
   */
  validateWorkHourData(workHourData, options = {}) {
    const errors = []
    const warnings = []
    
    if (!workHourData || typeof workHourData !== 'object') {
      return { valid: false, errors: ['工时数据为空或格式无效'], warnings }
    }
    
    // 基本字段验证
    if (!workHourData.id && !workHourData.taskId) {
      errors.push('任务ID缺失')
    }
    
    if (!workHourData.taskName && !workHourData.name) {
      warnings.push('任务名称缺失')
    }
    
    // 时间字段验证
    if (workHourData.planStartTime) {
      if (!isValidTimeFormat(workHourData.planStartTime)) {
        errors.push('计划开始时间格式错误')
      }
    }
    
    if (workHourData.planEndTime) {
      if (!isValidTimeFormat(workHourData.planEndTime)) {
        errors.push('计划结束时间格式错误')
      }
    }
    
    // 时间范围验证
    if (workHourData.planStartTime && workHourData.planEndTime) {
      const timeValidation = this.validateTimeRange(workHourData.planStartTime, workHourData.planEndTime, options)
      if (!timeValidation.valid) {
        errors.push(timeValidation.message)
      }
    }
    
    // 工时数据验证
    if (workHourData.standardTime !== undefined && workHourData.standardTime !== null) {
      if (typeof workHourData.standardTime !== 'number' || workHourData.standardTime < 0) {
        errors.push('标准工时必须为非负数')
      }
    }
    
    // 数量验证
    if (workHourData.quantity !== undefined && workHourData.quantity !== null) {
      const quantityValidation = this.validateQuantity(workHourData.quantity, options.quantityOptions)
      if (!quantityValidation.isValid) {
        const errorMessage = quantityValidation.errors && quantityValidation.errors.length > 0 
          ? quantityValidation.errors[0] 
          : '数量验证失败'
        errors.push(errorMessage)
      }
    }
    
    // 人员验证
    if (workHourData.personnel) {
      const personnelValidation = validatePersonnelDispatchInfo(workHourData.personnel)
      if (!personnelValidation.isValid) {
        errors.push(...personnelValidation.errors)
        warnings.push(...personnelValidation.warnings)
      }
    }
    
    // 设备验证
    if (workHourData.equipment) {
      const equipmentValidation = validateEquipmentConfig(workHourData.equipment)
      if (!equipmentValidation.isValid) {
        errors.push(...equipmentValidation.errors)
        warnings.push(...equipmentValidation.warnings)
      }
    }
    
    return {
      valid: errors.length === 0,
      errors,
      warnings,
      message: errors.length > 0 ? errors[0] : ''
    }
  },

  /**
   * 验证时间范围 - 增强版
   * @param {string|Date} startTime - 开始时间
   * @param {string|Date} endTime - 结束时间
   * @param {Object} options - 验证选项
   * @returns {Object} 验证结果
   */
  validateTimeRange(startTime, endTime, options = {}) {
    if (!startTime || !endTime) {
      return { valid: false, message: '开始时间和结束时间不能为空' }
    }
    
    // 🔧 修复：将非标准时间格式转换为ISO标准格式，避免Moment.js警告
    const normalizeTimeFormat = (timeStr) => {
      if (!timeStr) return timeStr
      // 处理 "2025-09-11 8:00:00" -> "2025-09-11 08:00:00" (补充小时前导零)
      return timeStr.replace(/(\d{4}-\d{2}-\d{2}\s)(\d):(\d{2}:\d{2})/, (match, datePart, hour, timePart) => {
        return datePart + '0' + hour + ':' + timePart
      })
    }
    
    const normalizedStartTime = normalizeTimeFormat(startTime)
    const normalizedEndTime = normalizeTimeFormat(endTime)
    
    const start = moment(normalizedStartTime)
    const end = moment(normalizedEndTime)
    
    if (!start.isValid() || !end.isValid()) {
      return { valid: false, message: '时间格式不正确' }
    }
    
    if (start.isSameOrAfter(end)) {
      return { valid: false, message: '开始时间必须早于结束时间' }
    }
    
    // 检查最小时长
    const minDuration = options.minDuration || 30 // 分钟
    const duration = end.diff(start, 'minutes')
    if (duration < minDuration) {
      return { 
        valid: false, 
        message: `时间跨度不能少于${minDuration}分钟` 
      }
    }
    
    // 检查最大时长
    const maxDuration = options.maxDuration || 24 * 60 // 分钟
    if (duration > maxDuration) {
      return { 
        valid: false, 
        message: `时间跨度不能超过${Math.floor(maxDuration/60)}小时` 
      }
    }
    
    return { valid: true, message: '', duration }
  },

  /**
   * 验证数量值
   * @param {number|string} quantity 数量
   * @param {Object} options 验证选项
   * @returns {Object} 验证结果
   */
  validateQuantity(quantity, options = {}) {
    return validateQuantityInput(quantity, options)
  },

  /**
   * 验证人员分配
   * @param {Object} assignment 人员分配对象
   * @param {Object} options 验证选项
   * @returns {Object} 验证结果
   */
  validatePersonnelAssignment(assignment, options = {}) {
    const errors = []
    const warnings = []
    
    if (!assignment || typeof assignment !== 'object') {
      return { valid: false, errors: ['人员分配数据无效'], warnings }
    }
    
    // 人员ID验证
    if (!assignment.personnelId) {
      errors.push('人员ID不能为空')
    }
    
    // 工时验证
    if (assignment.allocatedHours !== undefined) {
      if (typeof assignment.allocatedHours !== 'number' || assignment.allocatedHours <= 0) {
        errors.push('分配工时必须为正数')
      }
    }
    
    return {
      valid: errors.length === 0,
      errors,
      warnings,
      message: errors.length > 0 ? errors[0] : ''
    }
  },

  /**
   * 验证设备分配
   * @param {Object} assignment 设备分配对象
   * @param {Object} options 验证选项
   * @returns {Object} 验证结果
   */
  validateMachineAssignment(assignment, options = {}) {
    const errors = []
    const warnings = []
    
    if (!assignment || typeof assignment !== 'object') {
      return { valid: false, errors: ['设备分配数据无效'], warnings }
    }
    
    if (!assignment.machineId) {
      errors.push('设备ID不能为空')
    }
    
    return {
      valid: errors.length === 0,
      errors,
      warnings,
      message: errors.length > 0 ? errors[0] : ''
    }
  },

  /**
   * 验证工序步骤
   * @param {Object} processStep 工序步骤对象
   * @param {Object} options 验证选项
   * @returns {Object} 验证结果
   */
  validateProcessStep(processStep, options = {}) {
    const errors = []
    const warnings = []
    
    if (!processStep || typeof processStep !== 'object') {
      return { valid: false, errors: ['工序步骤数据无效'], warnings }
    }
    
    if (!processStep.stepId) {
      errors.push('工序ID不能为空')
    }
    
    return {
      valid: errors.length === 0,
      errors,
      warnings,
      message: errors.length > 0 ? errors[0] : ''
    }
  },

  /**
   * 批量验证数据
   * @param {Array} dataList 要验证的数据列表
   * @param {Function} validator 验证器函数
   * @param {Object} options 验证选项
   * @returns {Object} 验证结果
   */
  validateBatchData(dataList, validator, options = {}) {
    if (!Array.isArray(dataList)) {
      return { valid: false, errors: ['数据列表格式无效'], details: [] }
    }
    
    const results = dataList.map((data, index) => {
      const result = validator(data, options)
      return { index, ...result, data }
    })
    
    const validItems = results.filter(r => r.valid)
    const invalidItems = results.filter(r => !r.valid)
    
    return {
      valid: invalidItems.length === 0,
      validCount: validItems.length,
      invalidCount: invalidItems.length,
      totalCount: dataList.length,
      errors: invalidItems.map(item => `索引${item.index}: ${item.message || item.errors.join(', ')}`),
      details: results
    }
  },

  /**
   * 验证优先级级别
   * @param {number|string} priorityLevel 优先级级别
   * @param {Object} options 验证选项
   * @returns {Object} 验证结果
   */
  validatePriorityLevel(priorityLevel, options = {}) {
    const minLevel = options.minLevel || 1
    const maxLevel = options.maxLevel || 5
    
    if (priorityLevel === null || priorityLevel === undefined) {
      return { valid: false, message: '优先级不能为空' }
    }
    
    const level = parseInt(priorityLevel)
    if (isNaN(level)) {
      return { valid: false, message: '优先级必须为数字' }
    }
    
    if (level < minLevel || level > maxLevel) {
      return { valid: false, message: `优先级必须在${minLevel}-${maxLevel}之间` }
    }
    
    return { valid: true, message: '' }
  },

  /**
   * 检查是否为空值
   * @param {any} value - 要检查的值
   * @returns {boolean} 是否为空
   */
  isEmpty(value) {
    return value === null || value === undefined || value === '' || 
           (Array.isArray(value) && value.length === 0) ||
           (typeof value === 'object' && Object.keys(value).length === 0)
  }
}

/**
 * 验证任务信息完整性
 * @param {Object} taskInfo 任务信息对象
 * @returns {Object} 验证结果 { isValid, errors, warnings }
 */
export function validateTaskInfo(taskInfo) {
  const errors = []
  const warnings = []
  
  if (!taskInfo) {
    errors.push('任务信息为空')
    return { isValid: false, errors, warnings }
  }
  
  // 必需字段检查
  if (!taskInfo.taskId) {
    errors.push('任务ID缺失')
  }
  
  if (!taskInfo.taskName) {
    warnings.push('任务名称缺失')
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings
  }
}

/**
 * 验证人员派工信息
 * @param {Object} personnel 人员信息对象
 * @returns {Object} 验证结果
 */
export function validatePersonnelDispatchInfo(personnel) {
  const errors = []
  const warnings = []
  
  if (!personnel || typeof personnel !== 'object') {
    errors.push('人员信息为空或格式无效')
    return { isValid: false, errors, warnings }
  }
  
  // 基本字段验证
  if (!personnel.id) {
    errors.push('人员ID缺失')
  }
  
  if (!personnel.name) {
    warnings.push('人员姓名缺失')
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings
  }
}

/**
 * 验证派工时间设置
 * @param {string} startTime 开始时间
 * @param {string} endTime 结束时间
 * @param {Object} options 验证选项
 * @returns {Object} 验证结果
 */
export function validateDispatchTimeSettings(startTime, endTime, options = {}) {
  return validationUtils.validateTimeRange(startTime, endTime, options)
}

/**
 * 验证数量输入
 * @param {number|string} quantity 数量
 * @param {Object} options 验证选项
 * @returns {Object} 验证结果
 */
export function validateQuantityInput(quantity, options = {}) {
  const errors = []
  const warnings = []
  
  // 🔍 添加详细调试日志
  console.log('🔍 [validateQuantityInput] 详细调试信息:')
  console.log('  - 输入 quantity:', quantity, '(类型:', typeof quantity, ')')
  console.log('  - 输入 options:', options)
  console.log('  - quantity === null:', quantity === null)
  console.log('  - quantity === undefined:', quantity === undefined)
  console.log('  - quantity === "":', quantity === '')
  console.log('  - options.allowEmpty:', options.allowEmpty)
  console.log('  - options.allowZero:', options.allowZero)
  
  // 🔧 修复：添加对undefined的特殊处理，避免不必要的错误提示
  if (quantity === null || quantity === undefined) {
    console.log('  - 检测到 null 或 undefined')
    // 如果明确允许空值，则返回有效结果
    if (options.allowEmpty === true) {
      console.log('  - allowEmpty=true，返回有效结果')
      return { isValid: true, errors: [], warnings: ['数量未设置，将使用默认值'] }
    }
    // 🔧 关键修复：对于null/undefined，如果允许0值，也应该允许空值（将其视为0）
    if (options.allowZero === true) {
      console.log('  - allowZero=true，将空值视为0，返回有效结果')
      return { isValid: true, errors: [], warnings: ['数量未设置，将作为0处理'] }
    }
    console.log('  - allowEmpty≠true 且 allowZero≠true，返回"数量不能为空"错误')
    return { isValid: false, errors: ['数量不能为空'], warnings }
  }
  
  const numQuantity = parseFloat(quantity)
  console.log('  - parseFloat(quantity):', numQuantity)
  console.log('  - isNaN(numQuantity):', isNaN(numQuantity))
  
  if (isNaN(numQuantity)) {
    console.log('  - 返回"数量必须为数字"错误')
    return { isValid: false, errors: ['数量必须为数字'], warnings }
  }
  
  // 检查数量是否为负数或者是否允许零值
  console.log('  - numQuantity < 0:', numQuantity < 0)
  if (numQuantity < 0) {
    console.log('  - 返回"数量不能为负数"错误')
    return { isValid: false, errors: ['数量不能为负数'], warnings }
  }
  
  console.log('  - numQuantity === 0:', numQuantity === 0)
  console.log('  - options.allowZero:', options.allowZero)
  console.log('  - !options.allowZero:', !options.allowZero)
  if (numQuantity === 0 && !options.allowZero) {
    console.log('  - 返回"数量必须大于0"错误')
    return { isValid: false, errors: ['数量必须大于0'], warnings }
  }
  
  const maxQuantity = options.maxQuantity || 10000
  console.log('  - maxQuantity:', maxQuantity)
  console.log('  - numQuantity > maxQuantity:', numQuantity > maxQuantity)
  if (numQuantity > maxQuantity) {
    console.log('  - 返回"数量不能超过"错误')
    return { isValid: false, errors: [`数量不能超过${maxQuantity}`], warnings }
  }
  
  console.log('  - 验证通过，返回有效结果')
  return { isValid: true, errors, warnings }
}

/**
 * 验证人员选择
 * @param {Array} selectedPersonnel 选中的人员
 * @param {Object} options 验证选项
 * @returns {Object} 验证结果
 */
export function validatePersonnelSelection(selectedPersonnel, options = {}) {
  const errors = []
  const warnings = []
  
  if (!Array.isArray(selectedPersonnel)) {
    return { isValid: false, errors: ['人员选择数据格式错误'], warnings }
  }
  
  if (selectedPersonnel.length === 0) {
    return { isValid: false, errors: ['至少需要选择一个人员'], warnings }
  }
  
  return { isValid: true, errors, warnings }
}

/**
 * 验证设备配置
 * @param {Object} equipment 设备配置
 * @returns {Object} 验证结果
 */
export function validateEquipmentConfig(equipment) {
  const errors = []
  const warnings = []
  
  if (!equipment || typeof equipment !== 'object') {
    errors.push('设备配置为空或格式无效')
    return { isValid: false, errors, warnings }
  }
  
  if (!equipment.id) {
    errors.push('设备ID缺失')
  }
  
  return { isValid: errors.length === 0, errors, warnings }
}

/**
 * 验证批量派工数据
 * @param {Array} dispatchList 派工列表
 * @returns {Object} 验证结果
 */
export function validateBatchDispatchData(dispatchList) {
  const errors = []
  const warnings = []
  
  if (!Array.isArray(dispatchList)) {
    return { isValid: false, errors: ['派工列表格式错误'], warnings }
  }
  
  if (dispatchList.length === 0) {
    return { isValid: false, errors: ['派工列表为空'], warnings }
  }
  
  return { isValid: true, errors, warnings }
}

/**
 * 检查是否为空值
 * @param {any} value 要检查的值
 * @returns {boolean} 是否为空
 */
export function isEmpty(value) {
  return validationUtils.isEmpty(value)
}

/**
 * 验证必填字段
 * @param {Object} data 数据对象
 * @param {Array} requiredFields 必填字段列表
 * @returns {Object} 验证结果
 */
export function validateRequiredFields(data, requiredFields) {
  const errors = []
  
  if (!data || typeof data !== 'object') {
    return { isValid: false, errors: ['数据为空或格式错误'] }
  }
  
  requiredFields.forEach(field => {
    if (isEmpty(data[field])) {
      errors.push(`${field}不能为空`)
    }
  })
  
  return { isValid: errors.length === 0, errors }
}

/**
 * 格式化验证消息
 * @param {Array} errors 错误列表
 * @param {Array} warnings 警告列表
 * @returns {string} 格式化后的消息
 */
export function formatValidationMessage(errors, warnings) {
  const messages = []
  
  if (errors && errors.length > 0) {
    messages.push('错误：')
    messages.push(...errors.map(error => `• ${error}`))
  }
  
  if (warnings && warnings.length > 0) {
    if (messages.length > 0) messages.push('')
    messages.push('警告：')
    messages.push(...warnings.map(warning => `• ${warning}`))
  }
  
  return messages.join('\n')
}

// 单独导出主要函数以保持向后兼容
export const validateWorkHourData = (workHourData, options = {}) => 
  validationUtils.validateWorkHourData(workHourData, options)

export const validateTimeRange = (startTime, endTime, options = {}) => 
  validationUtils.validateTimeRange(startTime, endTime, options)

export const validatePersonnelAssignment = (assignment, options = {}) => 
  validationUtils.validatePersonnelAssignment(assignment, options)

export const validateMachineAssignment = (assignment, options = {}) => 
  validationUtils.validateMachineAssignment(assignment, options)

export const validateProcessStep = (processStep, options = {}) => 
  validationUtils.validateProcessStep(processStep, options)

export const validateBatchData = (dataList, validator, options = {}) => 
  validationUtils.validateBatchData(dataList, validator, options)

export const validatePriorityLevel = (priorityLevel, options = {}) => 
  validationUtils.validatePriorityLevel(priorityLevel, options)

export const validateQuantity = (quantity, options = {}) => 
  validationUtils.validateQuantity(quantity, options)