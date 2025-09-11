/**
 * 派工数据验证业务逻辑Composable Hook - Vue 2 兼容版本
 * @author: Claude Code
 * @created: 2025-08-28
 * @description: 从WorkHourDispatchDialog.vue中提取的派工数据验证相关业务逻辑Hook函数
 * @version: 2.0.0 - Vue 2兼容版本
 */

import { dispatchTime, dispatchValidate, dispatchCalculate, dispatchFormat } from '@/utils/dispatch'

/**
 * 派工验证业务逻辑Hook - Vue 2兼容版本
 * @param {Object} options 配置选项
 * @returns {Object} 派工验证业务逻辑对象
 */

// 调试开关 - 设为 false 关闭所有调试日志
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

export function useDispatchValidation(options = {}) {
  // 配置选项
  const config = {
    enableRealTimeValidation: true,
    enableConflictCheck: true,
    enableCapacityCheck: true,
    enableSkillCheck: false,
    strictMode: false,
    ...options
  }
  
  // 验证状态 - Vue 2兼容版本
  const validationState = {
    // 总体验证状态
    isValid: false,
    isValidating: false,
    
    // 错误和警告
    errors: [],
    warnings: [],
    infos: [],
    
    // 具体验证结果
    taskValidation: {
      isValid: false,
      errors: [],
      warnings: []
    },
    
    personnelValidation: {
      isValid: false,
      errors: [],
      warnings: []
    },
    
    timeValidation: {
      isValid: false,
      errors: [],
      warnings: []
    },
    
    capacityValidation: {
      isValid: false,
      errors: [],
      warnings: []
    },
    
    conflictValidation: {
      isValid: false,
      errors: [],
      warnings: [],
      conflicts: []
    },
    
    skillValidation: {
      isValid: false,
      errors: [],
      warnings: []
    },
    
    // 验证规则配置
    rules: {
      task: {
        required: ['taskId', 'taskCode', 'taskName', 'workstationId'],
        taskId: { required: true, type: 'number', min: 1 },
        taskCode: { required: true, type: 'string', minLength: 1, maxLength: 64 },
        taskName: { required: true, type: 'string', minLength: 1, maxLength: 255 },
        workstationId: { required: true, type: 'number', min: 1 },
        quantity: { type: 'number', min: 0.01 }
      },
      
      personnel: {
        required: ['personnelId'],
        personnelId: { required: true, type: 'number', min: 1 },
        personnelCode: { required: true, type: 'string', maxLength: 64 },
        personnelName: { required: true, type: 'string', maxLength: 255 },
        maxPersonnelCount: 10,
        minPersonnelCount: 1
      },
      
      time: {
        required: ['planStartTime', 'planEndTime'],
        planStartTime: { required: true, format: 'HH:mm:ss' },
        planEndTime: { required: true, format: 'HH:mm:ss' },
        minWorkHours: '00:30:00', // 最小工时30分钟
        maxWorkHours: '12:00:00', // 最大工时12小时
        allowOvernight: false
      },
      
      capacity: {
        checkAvailableWorkHours: true,
        checkWorkload: true,
        maxWorkloadPercentage: 100
      },
      
      skill: {
        checkRequiredSkills: false,
        checkSkillLevel: false,
        requiredSkillLevel: 1
      }
    },
    
    // 验证统计
    statistics: {
      totalChecks: 0,
      passedChecks: 0,
      failedChecks: 0,
      warningChecks: 0,
      lastValidationTime: null,
      validationDuration: 0
    }
  }
  
  // 引用
  let validationTimerRef = null
  
  // 计算属性处理函数 - Vue 2兼容版本
  const getHasErrors = () => {
    return validationState.errors.length > 0
  }
  
  const getHasWarnings = () => {
    return validationState.warnings.length > 0
  }
  
  const getHasInfos = () => {
    return validationState.infos.length > 0
  }
  
  const getErrorCount = () => {
    return validationState.errors.length
  }
  
  const getWarningCount = () => {
    return validationState.warnings.length
  }
  
  const getValidationSummary = () => {
    const { statistics } = validationState
    return {
      totalChecks: statistics.totalChecks,
      passedChecks: statistics.passedChecks,
      failedChecks: statistics.failedChecks,
      warningChecks: statistics.warningChecks,
      successRate: statistics.totalChecks > 0 ? 
        (statistics.passedChecks / statistics.totalChecks * 100).toFixed(1) + '%' : '0%',
      lastValidationTime: statistics.lastValidationTime,
      validationDuration: statistics.validationDuration + 'ms'
    }
  }
  
  const getAllValidationResults = () => {
    return [
      validationState.taskValidation,
      validationState.personnelValidation,
      validationState.timeValidation,
      validationState.capacityValidation,
      validationState.conflictValidation,
      validationState.skillValidation
    ]
  }
  
  // 核心验证方法
  
  /**
   * 执行完整验证
   * @param {Object} dispatchData 派工数据
   * @returns {Object} 验证结果
   */
  async function performFullValidation(dispatchData) {
    const startTime = Date.now()
    
    try {
      validationState.isValidating = true
      clearAllValidationResults()
      
      // 并行执行各项验证
      const validationPromises = [
        validateTask(dispatchData.taskInfo),
        validatePersonnel(dispatchData.personnelList || [dispatchData.personnelInfo]),
        validateTime(dispatchData.timeSettings),
        config.enableCapacityCheck ? validateCapacity(dispatchData) : Promise.resolve({ isValid: true, errors: [], warnings: [] }),
        config.enableConflictCheck ? validateConflicts(dispatchData) : Promise.resolve({ isValid: true, errors: [], warnings: [], conflicts: [] }),
        config.enableSkillCheck ? validateSkills(dispatchData) : Promise.resolve({ isValid: true, errors: [], warnings: [] })
      ]
      
      const [
        taskResult,
        personnelResult,
        timeResult,
        capacityResult,
        conflictResult,
        skillResult
      ] = await Promise.all(validationPromises)
      
      // 更新验证结果
      validationState.taskValidation = taskResult
      validationState.personnelValidation = personnelResult
      validationState.timeValidation = timeResult
      validationState.capacityValidation = capacityResult
      validationState.conflictValidation = conflictResult
      validationState.skillValidation = skillResult
      
      // 汇总验证结果
      const overallResult = summarizeValidationResults()
      
      // 更新统计信息
      updateValidationStatistics(startTime)
      
      return overallResult
      
    } catch (error) {
      debugError('验证过程中发生错误:', error)
      validationState.errors.push(`验证失败: ${error.message}`)
      return {
        isValid: false,
        errors: validationState.errors,
        warnings: validationState.warnings,
        infos: validationState.infos
      }
    } finally {
      validationState.isValidating = false
    }
  }
  
  /**
   * 验证任务信息
   * @param {Object} taskInfo 任务信息
   * @returns {Object} 验证结果
   */
  async function validateTask(taskInfo) {
    const errors = []
    const warnings = []
    
    if (!taskInfo) {
      errors.push('任务信息为空')
      return { isValid: false, errors, warnings }
    }
    
    const rules = validationState.rules.task
    
    // 必填字段验证
    for (const field of rules.required) {
      if (!taskInfo[field] || (typeof taskInfo[field] === 'string' && taskInfo[field].trim() === '')) {
        errors.push(`任务${getFieldDisplayName(field)}为必填项`)
      }
    }
    
    // 具体字段验证
    if (taskInfo.taskId && (typeof taskInfo.taskId !== 'number' || taskInfo.taskId < rules.taskId.min)) {
      errors.push('任务ID格式不正确')
    }
    
    if (taskInfo.taskCode) {
      if (taskInfo.taskCode.length > rules.taskCode.maxLength) {
        errors.push(`任务编码长度不能超过${rules.taskCode.maxLength}字符`)
      }
    }
    
    if (taskInfo.taskName) {
      if (taskInfo.taskName.length > rules.taskName.maxLength) {
        errors.push(`任务名称长度不能超过${rules.taskName.maxLength}字符`)
      }
    }
    
    if (taskInfo.quantity !== undefined && taskInfo.quantity !== null) {
      if (typeof taskInfo.quantity !== 'number' || taskInfo.quantity < rules.quantity.min) {
        errors.push('任务数量必须大于0')
      }
    }
    
    // 业务逻辑验证
    if (taskInfo.status && !['PENDING', 'READY', 'IN_PROGRESS'].includes(taskInfo.status)) {
      warnings.push('任务状态可能不适合派工操作')
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      warnings
    }
  }
  
  /**
   * 验证人员信息
   * @param {Array} personnelList 人员列表
   * @returns {Object} 验证结果
   */
  async function validatePersonnel(personnelList) {
    const errors = []
    const warnings = []
    
    if (!Array.isArray(personnelList)) {
      errors.push('人员列表格式不正确')
      return { isValid: false, errors, warnings }
    }
    
    if (personnelList.length === 0) {
      errors.push('至少需要选择一名人员')
      return { isValid: false, errors, warnings }
    }
    
    const rules = validationState.rules.personnel
    
    // 人员数量验证
    if (personnelList.length > rules.maxPersonnelCount) {
      errors.push(`选择的人员数量不能超过${rules.maxPersonnelCount}人`)
    }
    
    if (personnelList.length < rules.minPersonnelCount) {
      errors.push(`至少需要选择${rules.minPersonnelCount}名人员`)
    }
    
    // 验证每个人员
    const personnelIds = new Set()
    
    for (let i = 0; i < personnelList.length; i++) {
      const personnel = personnelList[i]
      const index = i + 1
      
      // 必填字段验证
      if (!personnel.personnelId) {
        errors.push(`第${index}个人员的ID为空`)
        continue
      }
      
      // 重复人员检查
      if (personnelIds.has(personnel.personnelId)) {
        errors.push(`人员${personnel.personnelName || personnel.personnelId}被重复选择`)
        continue
      }
      personnelIds.add(personnel.personnelId)
      
      // 人员状态检查
      const personnelStatus = dispatchFormat.personnelStatus(personnel)
      if (personnelStatus === '无排班') {
        warnings.push(`人员${personnel.personnelName || personnel.personnelCode}当前无排班安排`)
      } else if (personnelStatus === '工时已满') {
        errors.push(`人员${personnel.personnelName || personnel.personnelCode}的工时已满，无法继续派工`)
      }
      
      // 字段长度验证
      if (personnel.personnelCode && personnel.personnelCode.length > rules.personnelCode.maxLength) {
        errors.push(`人员${personnel.personnelName}的编码长度超出限制`)
      }
      
      if (personnel.personnelName && personnel.personnelName.length > rules.personnelName.maxLength) {
        errors.push(`人员${personnel.personnelName}的姓名长度超出限制`)
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      warnings
    }
  }
  
  /**
   * 验证时间设置
   * @param {Object} timeSettings 时间设置
   * @returns {Object} 验证结果
   */
  async function validateTime(timeSettings) {
    const errors = []
    const warnings = []
    
    if (!timeSettings) {
      errors.push('时间设置信息为空')
      return { isValid: false, errors, warnings }
    }
    
    const rules = validationState.rules.time
    const { planStartTime, planEndTime } = timeSettings
    
    // 必填验证
    if (!planStartTime) {
      errors.push('计划开始时间为必填项')
    }
    
    if (!planEndTime) {
      errors.push('计划结束时间为必填项')
    }
    
    if (errors.length > 0) {
      return { isValid: false, errors, warnings }
    }
    
    // 时间格式验证
    if (!dispatchTime.validate(planStartTime)) {
      errors.push('计划开始时间格式不正确（应为HH:mm:ss格式）')
    }
    
    if (!dispatchTime.validate(planEndTime)) {
      errors.push('计划结束时间格式不正确（应为HH:mm:ss格式）')
    }
    
    if (errors.length > 0) {
      return { isValid: false, errors, warnings }
    }
    
    // 时间逻辑验证
    const startMinutes = dispatchTime.toMinutes(planStartTime)
    const endMinutes = dispatchTime.toMinutes(planEndTime)
    
    // 检查结束时间是否晚于开始时间
    if (endMinutes <= startMinutes && !rules.allowOvernight) {
      errors.push('计划结束时间必须晚于开始时间')
    }
    
    // 计算工时并验证
    let workHours
    try {
      if (rules.allowOvernight && endMinutes <= startMinutes) {
        // 跨天工时计算
        workHours = dispatchTime.duration(planStartTime, planEndTime, true)
      } else {
        workHours = dispatchTime.duration(planStartTime, planEndTime)
      }
    } catch (error) {
      errors.push('工时计算失败，请检查时间设置')
      return { isValid: false, errors, warnings }
    }
    
    // 最小工时验证
    const minWorkMinutes = dispatchTime.toMinutes(rules.minWorkHours)
    const workMinutes = dispatchTime.toMinutes(workHours)
    
    if (workMinutes < minWorkMinutes) {
      errors.push(`工时不能少于${dispatchFormat.workHour(rules.minWorkHours)}`)
    }
    
    // 最大工时验证
    const maxWorkMinutes = dispatchTime.toMinutes(rules.maxWorkHours)
    if (workMinutes > maxWorkMinutes) {
      warnings.push(`工时超过推荐的最大值${dispatchFormat.workHour(rules.maxWorkHours)}，请确认是否正确`)
    }
    
    // 工作时间段检查
    const currentTime = new Date()
    const workStartHour = parseInt(planStartTime.split(':')[0])
    const workEndHour = parseInt(planEndTime.split(':')[0])
    
    if (workStartHour < 6 || workEndHour > 22) {
      warnings.push('派工时间在非常规工作时间段，请确认是否需要加班安排')
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      warnings
    }
  }
  
  /**
   * 验证工作能力和负载
   * @param {Object} dispatchData 派工数据
   * @returns {Object} 验证结果
   */
  async function validateCapacity(dispatchData) {
    const errors = []
    const warnings = []
    
    if (!dispatchData.personnelList || !dispatchData.timeSettings) {
      return { isValid: true, errors, warnings }
    }
    
    const rules = validationState.rules.capacity
    const { planStartTime, planEndTime } = dispatchData.timeSettings
    const requestedWorkHours = dispatchTime.duration(planStartTime, planEndTime)
    
    for (const personnel of dispatchData.personnelList) {
      const workHourInfo = personnel.workHourInfo || {}
      const availableWorkHours = workHourInfo.availableWorkHours || '08:00:00'
      const assignedWorkHours = workHourInfo.assignedWorkHours || '00:00:00'
      
      // 检查可用工时
      if (rules.checkAvailableWorkHours) {
        const availableMinutes = dispatchTime.toMinutes(availableWorkHours)
        const requestedMinutes = dispatchTime.toMinutes(requestedWorkHours)
        
        if (requestedMinutes > availableMinutes) {
          errors.push(`人员${personnel.personnelName}的可用工时不足（需要${dispatchFormat.workHour(requestedWorkHours)}，可用${dispatchFormat.workHour(availableWorkHours)}）`)
        }
      }
      
      // 检查工作负载
      if (rules.checkWorkload) {
        const assignedMinutes = dispatchTime.toMinutes(assignedWorkHours)
        const requestedMinutes = dispatchTime.toMinutes(requestedWorkHours)
        const totalMinutes = dispatchTime.toMinutes(availableWorkHours)
        
        const currentLoadPercentage = totalMinutes > 0 ? (assignedMinutes / totalMinutes * 100) : 0
        const afterLoadPercentage = totalMinutes > 0 ? ((assignedMinutes + requestedMinutes) / totalMinutes * 100) : 0
        
        if (afterLoadPercentage > rules.maxWorkloadPercentage) {
          errors.push(`人员${personnel.personnelName}的工作负载将超过限制（${afterLoadPercentage.toFixed(1)}% > ${rules.maxWorkloadPercentage}%）`)
        } else if (afterLoadPercentage > 80) {
          warnings.push(`人员${personnel.personnelName}的工作负载较高（${afterLoadPercentage.toFixed(1)}%）`)
        }
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      warnings
    }
  }
  
  /**
   * 验证时间冲突
   * @param {Object} dispatchData 派工数据
   * @returns {Object} 验证结果
   */
  async function validateConflicts(dispatchData) {
    const errors = []
    const warnings = []
    const conflicts = []
    
    if (!dispatchData.personnelList || !dispatchData.timeSettings) {
      return { isValid: true, errors, warnings, conflicts }
    }
    
    const { planStartTime, planEndTime } = dispatchData.timeSettings
    
    for (const personnel of dispatchData.personnelList) {
      // 检查与现有任务的时间冲突
      const personalConflicts = dispatchTime.conflict(
        { startTime: planStartTime, endTime: planEndTime },
        personnel.scheduleData || {},
        personnel.assignedTasks || []
      )
      
      if (personalConflicts.hasConflict) {
        conflicts.push({
          personnelId: personnel.personnelId,
          personnelName: personnel.personnelName,
          conflictType: personalConflicts.conflictType,
          conflictTime: personalConflicts.conflictTime,
          conflictTaskId: personalConflicts.conflictTaskId,
          conflictDescription: personalConflicts.description
        })
        
        if (personalConflicts.conflictType === 'TASK') {
          errors.push(`人员${personnel.personnelName}在时间段${personalConflicts.conflictTime}已有任务安排`)
        } else if (personalConflicts.conflictType === 'BREAK') {
          warnings.push(`人员${personnel.personnelName}在时间段${personalConflicts.conflictTime}为休息时间`)
        } else if (personalConflicts.conflictType === 'OVERTIME') {
          warnings.push(`人员${personnel.personnelName}的派工时间超出正常工作时间`)
        }
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      conflicts
    }
  }
  
  /**
   * 验证技能匹配
   * @param {Object} dispatchData 派工数据
   * @returns {Object} 验证结果
   */
  async function validateSkills(dispatchData) {
    const errors = []
    const warnings = []
    
    if (!config.enableSkillCheck) {
      return { isValid: true, errors, warnings }
    }
    
    const rules = validationState.rules.skill
    const taskInfo = dispatchData.taskInfo
    const personnelList = dispatchData.personnelList || []
    
    // 检查任务所需技能
    if (rules.checkRequiredSkills && taskInfo.requiredSkills) {
      for (const personnel of personnelList) {
        const personnelSkills = personnel.skillList || []
        const missingSkills = taskInfo.requiredSkills.filter(
          requiredSkill => !personnelSkills.some(skill => skill.skillId === requiredSkill.skillId)
        )
        
        if (missingSkills.length > 0) {
          const skillNames = missingSkills.map(skill => skill.skillName).join('、')
          warnings.push(`人员${personnel.personnelName}缺少以下技能：${skillNames}`)
        }
      }
    }
    
    // 检查技能等级
    if (rules.checkSkillLevel && taskInfo.requiredSkillLevel) {
      for (const personnel of personnelList) {
        const skillLevel = personnel.skillLevel || 1
        if (skillLevel < taskInfo.requiredSkillLevel) {
          warnings.push(`人员${personnel.personnelName}的技能等级（${skillLevel}）低于任务要求（${taskInfo.requiredSkillLevel}）`)
        }
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      warnings
    }
  }
  
  /**
   * 清除所有验证结果
   */
  function clearAllValidationResults() {
    validationState.errors = []
    validationState.warnings = []
    validationState.infos = []
    
    const resetValidation = { isValid: false, errors: [], warnings: [] }
    validationState.taskValidation = { ...resetValidation }
    validationState.personnelValidation = { ...resetValidation }
    validationState.timeValidation = { ...resetValidation }
    validationState.capacityValidation = { ...resetValidation }
    validationState.skillValidation = { ...resetValidation }
    validationState.conflictValidation = { ...resetValidation, conflicts: [] }
  }
  
  /**
   * 汇总验证结果
   * @returns {Object} 汇总结果
   */
  function summarizeValidationResults() {
    const allResults = getAllValidationResults()
    const allErrors = []
    const allWarnings = []
    
    allResults.forEach(result => {
      if (result.errors) {
        allErrors.push(...result.errors)
      }
      if (result.warnings) {
        allWarnings.push(...result.warnings)
      }
    })
    
    validationState.errors = [...new Set(allErrors)] // 去重
    validationState.warnings = [...new Set(allWarnings)] // 去重
    validationState.isValid = allErrors.length === 0
    
    return {
      isValid: validationState.isValid,
      errors: validationState.errors,
      warnings: validationState.warnings,
      infos: validationState.infos,
      details: {
        task: validationState.taskValidation,
        personnel: validationState.personnelValidation,
        time: validationState.timeValidation,
        capacity: validationState.capacityValidation,
        conflict: validationState.conflictValidation,
        skill: validationState.skillValidation
      }
    }
  }
  
  /**
   * 更新验证统计信息
   * @param {number} startTime 开始时间
   */
  function updateValidationStatistics(startTime) {
    const endTime = Date.now()
    const allResults = getAllValidationResults()
    
    validationState.statistics = {
      totalChecks: allResults.length,
      passedChecks: allResults.filter(r => r.isValid).length,
      failedChecks: allResults.filter(r => !r.isValid).length,
      warningChecks: allResults.filter(r => r.warnings && r.warnings.length > 0).length,
      lastValidationTime: new Date(),
      validationDuration: endTime - startTime
    }
  }
  
  /**
   * 获取字段显示名称
   * @param {string} fieldName 字段名
   * @returns {string} 显示名称
   */
  function getFieldDisplayName(fieldName) {
    const displayNames = {
      taskId: 'ID',
      taskCode: '编码',
      taskName: '名称',
      workstationId: '工位ID',
      quantity: '数量',
      personnelId: '人员ID',
      personnelCode: '人员编码',
      personnelName: '人员姓名',
      planStartTime: '计划开始时间',
      planEndTime: '计划结束时间'
    }
    
    return displayNames[fieldName] || fieldName
  }
  
  /**
   * 快速验证（仅基础验证，不包含复杂业务逻辑）
   * @param {Object} data 待验证数据
   * @returns {Object} 验证结果
   */
  function quickValidation(data) {
    const errors = []
    
    // 基础字段验证
    if (!data.taskInfo) {
      errors.push('任务信息为空')
    }
    
    if (!data.personnelList || data.personnelList.length === 0) {
      errors.push('未选择人员')
    }
    
    if (!data.timeSettings || !data.timeSettings.planStartTime || !data.timeSettings.planEndTime) {
      errors.push('时间设置不完整')
    }
    
    return {
      isValid: errors.length === 0,
      errors
    }
  }
  
  /**
   * 设置验证规则
   * @param {string} category 规则分类
   * @param {Object} rules 规则配置
   */
  function setValidationRules(category, rules) {
    if (validationState.rules[category]) {
      validationState.rules[category] = { ...validationState.rules[category], ...rules }
    }
  }
  
  /**
   * 获取验证规则
   * @param {string} category 规则分类
   * @returns {Object} 规则配置
   */
  function getValidationRules(category) {
    return validationState.rules[category] || {}
  }
  
  // 返回Hook接口 - Vue 2兼容版本
  return {
    // 状态访问器
    get validationState() { return validationState },
    
    // 计算属性访问器 - Vue 2兼容的getter模式
    get hasErrors() { return getHasErrors() },
    get hasWarnings() { return getHasWarnings() },
    get hasInfos() { return getHasInfos() },
    get errorCount() { return getErrorCount() },
    get warningCount() { return getWarningCount() },
    get validationSummary() { return getValidationSummary() },
    get allValidationResults() { return getAllValidationResults() },
    
    // 核心验证方法
    performFullValidation,
    validateTask,
    validatePersonnel,
    validateTime,
    validateCapacity,
    validateConflicts,
    validateSkills,
    
    // 工具方法
    clearAllValidationResults,
    quickValidation,
    setValidationRules,
    getValidationRules,
    summarizeValidationResults,
    
    // 计算属性获取函数（显式调用）
    getHasErrors,
    getHasWarnings,
    getHasInfos,
    getErrorCount,
    getWarningCount,
    getValidationSummary,
    getAllValidationResults,
    
    // 配置
    config
  }
}