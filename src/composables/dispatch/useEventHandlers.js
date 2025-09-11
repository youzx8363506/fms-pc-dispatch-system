/**
 * 事件处理 Composable Hook - Vue 2 兼容版本
 * @author: Claude Code
 * @created: 2025-08-31
 * @description: 从PersonnelTable.vue中提取各种事件处理逻辑
 * @version: 1.0.0
 */

import Vue from 'vue'


// 调试开关 - 设为 false 关闭所有调试日志
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

export function useEventHandlers() {
  
  /**
   * 处理时间变化
   * @param {Object} data 时间变化数据
   * @param {Function} emitFn 事件发射函数
   */
  const handleTimeChange = (data, emitFn) => {
    try {
      const { personnel, field, value } = data
      
      if (!personnel || !field) {
        debugWarn('[useEventHandlers] 时间变化数据不完整')
        return
      }
      
      // 🔧 关键修复：不要使用Vue.set修改personnel对象
      // 这会触发响应式更新，导致表格重新渲染，选择状态丢失
      
      debugLog('[useEventHandlers] 时间变化:', field, value)
      
      // 触发事件，传递数据但不修改原始对象
      if (emitFn) {
        emitFn('time-change', {
          personnel,
          field,
          value,
          dispatchInfo: { ...personnel.dispatchInfo, [field]: value }
        })
      }
      
    } catch (error) {
      debugError('[useEventHandlers] 处理时间变化失败:', error)
    }
  }

  /**
   * 处理数量变化
   * @param {Object} personnel 人员信息
   * @param {number} quantity 数量
   * @param {Function} emitFn 事件发射函数
   */
  const handleQuantityChange = (personnel, quantity, emitFn) => {
    try {
      if (!personnel) {
        debugWarn('[useEventHandlers] 人员信息缺失')
        return
      }
      
      // 🔧 关键修复：不要使用Vue.set修改personnel对象
      // 只记录数量变化，不修改原始数据
      
      debugLog('[useEventHandlers] 数量变化:', quantity)
      
      // 触发事件，传递数据但不修改原始对象
      if (emitFn) {
        emitFn('quantity-change', {
          personnel,
          quantity,
          dispatchInfo: { ...personnel.dispatchInfo, assignedQuantity: quantity }
        })
      }
      
    } catch (error) {
      debugError('[useEventHandlers] 处理数量变化失败:', error)
    }
  }

  /**
   * 处理数量输入
   * @param {Object} personnel 人员信息
   * @param {string} value 输入值
   */
  const handleQuantityInput = (personnel, value) => {
    try {
      // 🔧 关键修复：不要使用Vue.set修改personnel对象
      // 这会触发响应式更新，导致表格重新渲染，选择状态丢失
      
      // 不再修改原始对象，只记录日志
      debugLog('[useEventHandlers] 数量输入值:', value)
      
    } catch (error) {
      debugError('[useEventHandlers] 处理数量输入失败:', error)
    }
  }

  /**
   * 处理数量焦点获得
   * @param {Object} personnel 人员信息
   */
  const handleQuantityFocus = (personnel) => {
    try {
      // 🔧 关键修复：不要使用Vue.set修改personnel对象
      // 只记录焦点事件，不修改原始数据
      
      debugLog('[useEventHandlers] 数量输入框获得焦点')
      
    } catch (error) {
      debugError('[useEventHandlers] 处理数量焦点失败:', error)
    }
  }

  /**
   * 处理数量焦点失去
   * @param {Object} personnel 人员信息
   */
  const handleQuantityBlur = (personnel) => {
    try {
      // 🔧 关键修复：不要使用Vue.set或Vue.delete修改personnel对象
      // 只记录失焦事件，不修改原始数据
      
      debugLog('[useEventHandlers] 数量输入框失去焦点')
      
    } catch (error) {
      debugError('[useEventHandlers] 处理数量失焦失败:', error)
    }
  }

  /**
   * 处理字段变化
   * @param {Object} data 字段变化数据
   * @param {Function} emitFn 事件发射函数
   */
  const handleFieldChange = (data, emitFn) => {
    try {
      const { personnel, field, value } = data
      
      if (!personnel || !field) {
        debugWarn('[useEventHandlers] 字段变化数据不完整')
        return
      }
      
      // 🔧 关键修复：不要使用Vue.set修改personnel对象
      // 这会触发响应式更新，导致表格重新渲染，选择状态丢失
      
      debugLog('[useEventHandlers] 字段变化:', field, value)
      
      // 触发事件，传递数据但不修改原始对象
      if (emitFn) {
        emitFn('field-change', {
          personnel,
          field,
          value,
          dispatchInfo: { ...personnel.dispatchInfo, [field]: value }
        })
      }
      
    } catch (error) {
      debugError('[useEventHandlers] 处理字段变化失败:', error)
    }
  }

  /**
   * 处理派工信息更新
   * @param {Object} personnel 人员信息
   * @param {Object} dispatchInfo 派工信息
   * @param {Function} emitFn 事件发射函数
   */
  const handleDispatchInfoUpdate = (personnel, dispatchInfo, emitFn) => {
    try {
      if (!personnel) {
        debugWarn('[useEventHandlers] 人员信息缺失')
        return
      }
      
      // 🔧 关键修复：不要使用Vue.set修改personnel对象
      // Vue.set(personnel, 'dispatchInfo', { ...dispatchInfo })
      
      debugLog('[useEventHandlers] 派工信息更新事件:', dispatchInfo)
      
      // 只触发事件，不修改原始数据
      if (emitFn) {
        emitFn('dispatch-info-update', {
          personnel,
          dispatchInfo: dispatchInfo
        })
      }
      
    } catch (error) {
      debugError('[useEventHandlers] 处理派工信息更新失败:', error)
    }
  }

  /**
   * 处理派工信息直接更新
   * @param {Object} dispatchInfo 派工信息
   * @param {Object} personnel 人员信息
   */
  const handleDispatchInfoDirectUpdate = (dispatchInfo, personnel) => {
    try {
      if (!personnel || !dispatchInfo) {
        debugWarn('[useEventHandlers] 派工信息直接更新参数缺失')
        return
      }
      
      // 🔧 关键修复：不要使用Vue.set直接修改personnel对象
      // 这会触发表格重新渲染，导致选择状态丢失
      // 应该通过事件通知父组件，让父组件决定如何更新数据
      
      debugLog('[useEventHandlers] 派工信息更新:', dispatchInfo)
      
      // 不再直接修改personnel对象
      // 而是返回或发射事件让父组件处理
      
    } catch (error) {
      debugError('[useEventHandlers] 处理派工信息直接更新失败:', error)
    }
  }

  /**
   * 处理标准工时变化
   * @param {Object} personnel 人员信息
   * @param {string} time 时间值
   * @param {Function} emitFn 事件发射函数
   */
  const handleStandardTimeChange = (personnel, time, emitFn) => {
    try {
      if (!personnel) return
      
      // 🔧 关键修复：不要使用Vue.set修改personnel对象
      // 这会触发响应式更新，导致表格重新渲染，选择状态丢失
      
      debugLog('[useEventHandlers] 标准工时变化:', time)
      
      // 触发事件，传递数据但不修改原始对象
      if (emitFn) {
        emitFn('standard-time-change', { 
          personnel, 
          time,
          dispatchInfo: { ...personnel.dispatchInfo, standardTime: time }
        })
      }
      
    } catch (error) {
      debugError('[useEventHandlers] 处理标准工时变化失败:', error)
    }
  }

  /**
   * 处理开始时间变化
   * @param {Object} personnel 人员信息
   * @param {string} time 时间值
   * @param {Function} emitFn 事件发射函数
   */
  const handleStartTimeChange = (personnel, time, emitFn) => {
    try {
      if (!personnel) return
      
      // 🔧 关键修复：不要使用Vue.set修改personnel对象
      // 这会触发响应式更新，导致表格重新渲染，选择状态丢失
      
      debugLog('[useEventHandlers] 开始时间变化:', time)
      
      // 触发事件，传递数据但不修改原始对象
      if (emitFn) {
        emitFn('start-time-change', { 
          personnel, 
          time,
          dispatchInfo: { ...personnel.dispatchInfo, startTime: time }
        })
      }
      
    } catch (error) {
      debugError('[useEventHandlers] 处理开始时间变化失败:', error)
    }
  }

  /**
   * 处理结束时间变化
   * @param {Object} personnel 人员信息
   * @param {string} time 时间值
   * @param {Function} emitFn 事件发射函数
   */
  const handleEndTimeChange = (personnel, time, emitFn) => {
    try {
      if (!personnel) return
      
      // 🔧 关键修复：不要使用Vue.set修改personnel对象
      // 这会触发响应式更新，导致表格重新渲染，选择状态丢失
      
      debugLog('[useEventHandlers] 结束时间变化:', time)
      
      // 触发事件，传递数据但不修改原始对象
      if (emitFn) {
        emitFn('end-time-change', { 
          personnel, 
          time,
          dispatchInfo: { ...personnel.dispatchInfo, endTime: time }
        })
      }
      
    } catch (error) {
      debugError('[useEventHandlers] 处理结束时间变化失败:', error)
    }
  }

  return {
    // 事件处理方法
    handleTimeChange,
    handleQuantityChange,
    handleQuantityInput,
    handleQuantityFocus,
    handleQuantityBlur,
    handleFieldChange,
    handleDispatchInfoUpdate,
    handleDispatchInfoDirectUpdate,
    handleStandardTimeChange,
    handleStartTimeChange,
    handleEndTimeChange
  }
}