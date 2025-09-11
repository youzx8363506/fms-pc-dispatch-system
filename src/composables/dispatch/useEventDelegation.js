/**
 * 事件委托处理Composable
 * @author: Claude Code Assistant
 * @created: 2025-09-01
 * @description: 统一处理PersonnelTable组件的事件委托功能
 * 
 * 主要功能:
 * - 时间变化事件委托
 * - 数量变化事件委托
 * - 数量输入相关事件委托
 * - 字段变化事件委托
 * - 派工信息更新事件委托
 * 
 * @version: v1.0
 */


// 调试开关 - 设为 false 关闭所有调试日志
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

export function useEventDelegation() {

  /**
   * 处理时间变化事件委托
   * @param {Object|String} data 时间变化数据或事件名
   * @param {Object} context 组件上下文
   */
  const handleTimeChange = (data, context) => {
    const { eventHandlers, $emit } = context
    
    if (!eventHandlers) {
      debugWarn('[useEventDelegation] eventHandlers不可用')
      return
    }

    try {
      const emitFn = (eventName, eventData) => {
        $emit(eventName, eventData)
        // 保持兼容性
        if (eventName === 'time-change') {
          $emit('timeChange', eventData)
        }
      }
      
      eventHandlers.handleTimeChange(data, emitFn)
    } catch (error) {
      debugError('[useEventDelegation] 时间变化事件处理失败:', error)
    }
  }

  /**
   * 处理数量变化事件委托
   * @param {Object} personnel 人员信息
   * @param {Number} quantity 数量
   * @param {Object} context 组件上下文
   */
  const handleQuantityChange = (personnel, quantity, context) => {
    const { eventHandlers, $emit } = context

    if (!eventHandlers) {
      debugWarn('[useEventDelegation] eventHandlers不可用')
      return
    }

    try {
      const emitFn = (eventName, eventData) => $emit(eventName, eventData)
      
      // 如果是从WorkHourEditCell调用（只有一个参数data对象）
      if (arguments.length === 3 && typeof personnel === 'object' && personnel.personnel) {
        eventHandlers.handleQuantityChange(personnel.personnel, personnel.quantity, emitFn)
        return
      }
      
      // 如果是从排产数量列调用（personnel对象和quantity值）
      eventHandlers.handleQuantityChange(personnel, quantity, emitFn)
    } catch (error) {
      debugError('[useEventDelegation] 数量变化事件处理失败:', error)
    }
  }

  /**
   * 处理数量输入事件委托
   * @param {Object} personnel 人员信息
   * @param {String} value 输入值
   * @param {Object} context 组件上下文
   */
  const handleQuantityInput = (personnel, value, context) => {
    const { eventHandlers } = context

    if (!eventHandlers) {
      debugWarn('[useEventDelegation] eventHandlers不可用')
      return
    }

    try {
      eventHandlers.handleQuantityInput(personnel, value)
    } catch (error) {
      debugError('[useEventDelegation] 数量输入事件处理失败:', error)
    }
  }

  /**
   * 处理数量聚焦事件委托
   * @param {Object} personnel 人员信息
   * @param {Object} context 组件上下文
   */
  const handleQuantityFocus = (personnel, context) => {
    const { eventHandlers } = context

    if (!eventHandlers) {
      debugWarn('[useEventDelegation] eventHandlers不可用')
      return
    }

    try {
      eventHandlers.handleQuantityFocus(personnel)
    } catch (error) {
      debugError('[useEventDelegation] 数量聚焦事件处理失败:', error)
    }
  }

  /**
   * 处理数量失焦事件委托
   * @param {Object} personnel 人员信息
   * @param {Object} context 组件上下文
   */
  const handleQuantityBlur = (personnel, context) => {
    const { eventHandlers } = context

    if (!eventHandlers) {
      debugWarn('[useEventDelegation] eventHandlers不可用')
      return
    }

    try {
      eventHandlers.handleQuantityBlur(personnel)
    } catch (error) {
      debugError('[useEventDelegation] 数量失焦事件处理失败:', error)
    }
  }

  /**
   * 处理字段变化事件委托
   * @param {Object} data 字段变化数据
   * @param {Object} context 组件上下文
   */
  const handleFieldChange = (data, context) => {
    const { eventHandlers, $emit } = context

    if (!eventHandlers) {
      debugWarn('[useEventDelegation] eventHandlers不可用')
      return
    }

    try {
      const emitFn = (eventName, eventData) => $emit(eventName, eventData)
      eventHandlers.handleFieldChange(data, emitFn)
    } catch (error) {
      debugError('[useEventDelegation] 字段变化事件处理失败:', error)
    }
  }

  /**
   * 处理派工信息更新事件委托
   * @param {Object} personnel 人员信息
   * @param {Object} dispatchInfo 派工信息
   * @param {Object} context 组件上下文
   */
  const handleDispatchInfoUpdate = (personnel, dispatchInfo, context) => {
    const { eventHandlers, $emit } = context

    if (!eventHandlers) {
      debugWarn('[useEventDelegation] eventHandlers不可用')
      return
    }

    try {
      const emitFn = (eventName, eventData) => $emit(eventName, eventData)
      eventHandlers.handleDispatchInfoUpdate(personnel, dispatchInfo, emitFn)
    } catch (error) {
      debugError('[useEventDelegation] 派工信息更新事件处理失败:', error)
    }
  }

  /**
   * 处理派工信息直接更新事件委托（通过.sync修饰符）
   * @param {Object} dispatchInfo 派工信息
   * @param {Object} personnel 人员信息
   * @param {Object} context 组件上下文
   */
  const handleDispatchInfoDirectUpdate = (dispatchInfo, personnel, context) => {
    const { eventHandlers } = context

    if (!eventHandlers) {
      debugWarn('[useEventDelegation] eventHandlers不可用')
      return
    }

    try {
      eventHandlers.handleDispatchInfoDirectUpdate(dispatchInfo, personnel)
    } catch (error) {
      debugError('[useEventDelegation] 派工信息直接更新事件处理失败:', error)
    }
  }

  /**
   * 处理表格选择变化事件委托
   * @param {Array} selection 选中的数据
   * @param {Object} context 组件上下文
   */
  const handleSelectionChange = (selection, context) => {
    const { personnelSelection, $emit } = context

    if (!personnelSelection) {
      debugWarn('[useEventDelegation] personnelSelection不可用')
      return
    }

    try {
      const emitFn = (eventName, data) => $emit(eventName, data)
      personnelSelection.handleSelectionChange(selection, emitFn)
    } catch (error) {
      debugError('[useEventDelegation] 选择变化事件处理失败:', error)
    }
  }

  /**
   * 更新批量统计
   * @param {Array} selection 选中的人员列表
   * @param {Object} context 组件上下文
   */
  const updateBatchStatistics = (selection, context) => {
    const { workHourCalculation, $emit } = context

    try {
      const stats = {
        totalAvailable: 0,
        totalCapacity: 0,
        avgEfficiency: 0
      }
      
      selection.forEach(person => {
        if (workHourCalculation?.getAvailableWorkHoursNumeric) {
          stats.totalAvailable += workHourCalculation.getAvailableWorkHoursNumeric(person)
        }
        stats.totalCapacity += person.dailyCapacity || 0
        stats.avgEfficiency += person.workEfficiency || 100
      })
      
      if (selection.length > 0) {
        stats.avgEfficiency = (stats.avgEfficiency / selection.length).toFixed(1)
      }
      
      $emit('batch-stats-update', stats)
    } catch (error) {
      debugError('[useEventDelegation] 批量统计更新失败:', error)
    }
  }

  /**
   * 创建完整的事件委托处理器
   * @param {Object} context 组件上下文
   * @returns {Object} 事件委托处理器对象
   */
  const createEventDelegators = (context) => {
    return {
      handleTimeChange: (data) => handleTimeChange(data, context),
      handleQuantityChange: (personnel, quantity) => handleQuantityChange(personnel, quantity, context),
      handleQuantityInput: (personnel, value) => handleQuantityInput(personnel, value, context),
      handleQuantityFocus: (personnel) => handleQuantityFocus(personnel, context),
      handleQuantityBlur: (personnel) => handleQuantityBlur(personnel, context),
      handleFieldChange: (data) => handleFieldChange(data, context),
      handleDispatchInfoUpdate: (personnel, dispatchInfo) => handleDispatchInfoUpdate(personnel, dispatchInfo, context),
      handleDispatchInfoDirectUpdate: (dispatchInfo, personnel) => handleDispatchInfoDirectUpdate(dispatchInfo, personnel, context),
      handleSelectionChange: (selection) => handleSelectionChange(selection, context),
      updateBatchStatistics: (selection) => updateBatchStatistics(selection, context)
    }
  }

  /**
   * 验证事件委托处理器配置
   * @param {Object} context 组件上下文
   * @returns {Object} 验证结果
   */
  const validateEventDelegators = (context) => {
    const validation = {
      valid: true,
      errors: [],
      warnings: []
    }

    // 检查必要的上下文
    const requiredContext = ['$emit']
    const optionalContext = ['eventHandlers', 'personnelSelection', 'workHourCalculation']

    requiredContext.forEach(key => {
      if (!context[key]) {
        validation.errors.push(`缺少必要的上下文: ${key}`)
        validation.valid = false
      }
    })

    optionalContext.forEach(key => {
      if (!context[key]) {
        validation.warnings.push(`缺少可选上下文: ${key}`)
      }
    })

    return validation
  }

  return {
    // 核心事件委托方法
    handleTimeChange,
    handleQuantityChange,
    handleQuantityInput,
    handleQuantityFocus,
    handleQuantityBlur,
    handleFieldChange,
    handleDispatchInfoUpdate,
    handleDispatchInfoDirectUpdate,
    handleSelectionChange,
    updateBatchStatistics,
    
    // 工厂方法
    createEventDelegators,
    
    // 工具方法
    validateEventDelegators
  }
}