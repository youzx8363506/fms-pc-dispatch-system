/**
 * CardModeHandlers Composable Hook - Vue 2 兼容版本
 * @author: Claude Code Assistant
 * @created: 2025-09-01
 * @description: 卡片模式事件处理相关逻辑的组合式函数
 * 主要功能：
 * - 卡片选择状态管理
 * - 卡片设备变更处理
 * - 卡片时间变更处理
 * - 卡片操作事件处理（派工、查看、编辑）
 * @version: v1.0
 */

import Vue from 'vue'


// 调试开关 - 设为 false 关闭所有调试日志
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

export function useCardModeHandlers() {
  // ==================== 响应式状态管理 ====================
  
  const state = Vue.observable({
    // 卡片选择状态缓存
    cardSelectionCache: new Map(),
    
    // 事件统计
    eventStats: {
      selectionChangeCount: 0,
      equipmentChangeCount: 0,
      timeChangeCount: 0,
      dispatchCount: 0,
      viewDetailsCount: 0,
      editCount: 0
    },
    
    // 最后操作时间
    lastOperationTime: Date.now()
  })

  // ==================== 内部工具方法 ====================

  /**
   * 更新操作统计
   * @param {string} operation 操作类型
   */
  const updateOperationStats = (operation) => {
    if (state.eventStats.hasOwnProperty(`${operation}Count`)) {
      state.eventStats[`${operation}Count`]++
    }
    state.lastOperationTime = Date.now()
  }

  /**
   * 安全的emit函数包装器
   * @param {Function} emitFn 原始emit函数
   * @param {string} eventName 事件名称
   * @param {*} eventData 事件数据
   */
  const safeEmit = (emitFn, eventName, eventData) => {
    try {
      if (typeof emitFn === 'function') {
        emitFn(eventName, eventData)
      } else {
        debugWarn(`useCardModeHandlers - safeEmit: emitFn不是函数`, emitFn)
      }
    } catch (error) {
      debugError(`useCardModeHandlers - safeEmit错误:`, error)
    }
  }

  // ==================== 核心事件处理方法 ====================

  /**
   * 创建卡片事件处理器 - 主要导出方法
   * @param {Object} context 上下文参数
   * @returns {Object} 事件处理器对象
   */
  const createCardHandlers = (context) => {
    const {
      internalSelection = [],
      selectedPersonnelIds = [],
      personnelSelection = null,
      equipmentChangeHandler = null,
      eventHandlers = null,
      messageFn = null,
      emitFn = null
    } = context

    // 验证必需的上下文参数
    if (!emitFn || typeof emitFn !== 'function') {
      debugWarn('useCardModeHandlers - createCardHandlers: 缺少emitFn参数')
    }

    return {
      /**
       * 处理卡片选择变化 - 从PersonnelTable迁移
       * @param {Object} personnel 人员信息
       * @param {boolean} selected 是否选中
       */
      onSelectionChange: (personnel, selected) => {
        updateOperationStats('selectionChange')
        
        if (!personnel || !personnel.personnelId) {
          debugWarn('useCardModeHandlers - onSelectionChange: personnel参数无效')
          return
        }

        // 缓存选择状态
        state.cardSelectionCache.set(personnel.personnelId, selected)
        
        if (selected) {
          // 添加到选择列表
          if (personnelSelection && !personnelSelection.isPersonnelSelected(personnel)) {
            internalSelection.push(personnel)
            selectedPersonnelIds.push(personnel.personnelId)
          }
        } else {
          // 从选择列表移除
          const index = internalSelection.findIndex(p => p.personnelId === personnel.personnelId)
          if (index > -1) {
            internalSelection.splice(index, 1)
            const idIndex = selectedPersonnelIds.indexOf(personnel.personnelId)
            if (idIndex > -1) {
              selectedPersonnelIds.splice(idIndex, 1)
            }
          }
        }
        
        // 触发选择变化事件
        safeEmit(emitFn, 'personnel-selection-change', internalSelection)
        safeEmit(emitFn, 'selection-change', internalSelection)
      },

      /**
       * 处理卡片设备变化 - 复用表格模式逻辑
       * @param {Object} personnel 人员信息
       * @param {number} machineryId 设备ID
       */
      onEquipmentChange: async (personnel, machineryId) => {
        updateOperationStats('equipmentChange')
        
        if (!personnel || !personnel.personnelId) {
          debugWarn('useCardModeHandlers - onEquipmentChange: personnel参数无效')
          return
        }

        if (typeof equipmentChangeHandler === 'function') {
          try {
            await equipmentChangeHandler(personnel, machineryId)
          } catch (error) {
            debugError('useCardModeHandlers - onEquipmentChange错误:', error)
          }
        } else {
          debugWarn('useCardModeHandlers - onEquipmentChange: 缺少equipmentChangeHandler')
        }
      },

      /**
       * 处理时间变更 - 统一的时间变更处理
       * @param {Object} personnel 人员信息
       * @param {string} time 时间值
       * @param {string} timeType 时间类型 ('standard', 'start', 'end')
       */
      onTimeChange: (personnel, time, timeType = 'standard') => {
        updateOperationStats('timeChange')
        
        if (!personnel || !personnel.personnelId) {
          debugWarn('useCardModeHandlers - onTimeChange: personnel参数无效')
          return
        }

        if (eventHandlers) {
          const emitWrapper = (eventName, eventData) => safeEmit(emitFn, eventName, eventData)
          
          try {
            switch (timeType) {
              case 'standard':
                eventHandlers.handleStandardTimeChange?.(personnel, time, emitWrapper)
                break
              case 'start':
                eventHandlers.handleStartTimeChange?.(personnel, time, emitWrapper)
                break
              case 'end':
                eventHandlers.handleEndTimeChange?.(personnel, time, emitWrapper)
                break
              default:
                debugWarn(`useCardModeHandlers - onTimeChange: 未知时间类型 ${timeType}`)
            }
          } catch (error) {
            debugError(`useCardModeHandlers - onTimeChange错误 (${timeType}):`, error)
          }
        }
      },

      /**
       * 处理标准工时变化
       * @param {Object} personnel 人员信息
       * @param {string} time 标准工时
       */
      onStandardTimeChange: (personnel, time) => {
        return handlers.onTimeChange(personnel, time, 'standard')
      },

      /**
       * 处理开始时间变化
       * @param {Object} personnel 人员信息
       * @param {string} time 开始时间
       */
      onStartTimeChange: (personnel, time) => {
        return handlers.onTimeChange(personnel, time, 'start')
      },

      /**
       * 处理结束时间变化
       * @param {Object} personnel 人员信息
       * @param {string} time 结束时间
       */
      onEndTimeChange: (personnel, time) => {
        return handlers.onTimeChange(personnel, time, 'end')
      },

      /**
       * 处理卡片派工操作 - 从PersonnelTable迁移
       * @param {Object} personnel 人员信息
       */
      onDispatch: (personnel) => {
        updateOperationStats('dispatch')
        
        if (!personnel || !personnel.personnelName) {
          debugWarn('useCardModeHandlers - onDispatch: personnel参数无效')
          return
        }

        // 触发派工事件到父组件
        safeEmit(emitFn, 'dispatch-personnel', personnel)
        
        // 显示成功提示
        if (messageFn && typeof messageFn.success === 'function') {
          messageFn.success(`${personnel.personnelName} 派工操作已提交`)
        } else {
          debugLog(`派工操作已提交: ${personnel.personnelName}`)
        }
      },

      /**
       * 处理查看详情 - 从PersonnelTable迁移
       * @param {Object} personnel 人员信息
       */
      onViewDetails: (personnel) => {
        updateOperationStats('viewDetails')
        
        if (!personnel) {
          debugWarn('useCardModeHandlers - onViewDetails: personnel参数无效')
          return
        }

        // 触发详情查看事件到父组件
        safeEmit(emitFn, 'view-personnel-details', personnel)
      },

      /**
       * 处理卡片编辑 - 从PersonnelTable迁移
       * @param {Object} personnel 人员信息
       */
      onEdit: (personnel) => {
        updateOperationStats('edit')
        
        if (!personnel) {
          debugWarn('useCardModeHandlers - onEdit: personnel参数无效')
          return
        }

        // 触发编辑事件到父组件
        safeEmit(emitFn, 'edit-personnel', personnel)
      }
    }
  }

  /**
   * 批量处理卡片操作
   * @param {Array} personnelList 人员列表
   * @param {string} operation 操作类型
   * @param {Object} context 上下文
   * @returns {Promise} 处理结果
   */
  const batchCardOperation = async (personnelList, operation, context) => {
    if (!Array.isArray(personnelList) || personnelList.length === 0) {
      return { success: false, message: '人员列表为空' }
    }

    const handlers = createCardHandlers(context)
    const results = []

    for (const personnel of personnelList) {
      try {
        switch (operation) {
          case 'select':
            handlers.onSelectionChange(personnel, true)
            break
          case 'deselect':
            handlers.onSelectionChange(personnel, false)
            break
          case 'dispatch':
            handlers.onDispatch(personnel)
            break
          default:
            debugWarn(`useCardModeHandlers - batchCardOperation: 未知操作 ${operation}`)
        }
        results.push({ personnel, success: true })
      } catch (error) {
        debugError(`useCardModeHandlers - batchCardOperation错误 (${personnel.personnelName}):`, error)
        results.push({ personnel, success: false, error })
      }
    }

    return {
      success: true,
      results,
      successCount: results.filter(r => r.success).length,
      failCount: results.filter(r => !r.success).length
    }
  }

  /**
   * 检查卡片选择状态
   * @param {string} personnelId 人员ID
   * @returns {boolean|null} 选择状态
   */
  const getCardSelectionState = (personnelId) => {
    return state.cardSelectionCache.get(personnelId) || null
  }

  // ==================== 状态管理方法 ====================

  /**
   * 清理所有状态和缓存
   */
  const clearAllState = () => {
    state.cardSelectionCache.clear()
    state.eventStats = {
      selectionChangeCount: 0,
      equipmentChangeCount: 0,
      timeChangeCount: 0,
      dispatchCount: 0,
      viewDetailsCount: 0,
      editCount: 0
    }
    state.lastOperationTime = Date.now()
  }

  /**
   * 获取事件统计信息
   * @returns {Object} 统计信息
   */
  const getEventStatistics = () => {
    const total = Object.values(state.eventStats).reduce((sum, count) => sum + count, 0)
    
    return {
      ...state.eventStats,
      totalEvents: total,
      lastOperationTime: new Date(state.lastOperationTime).toISOString(),
      cacheSize: state.cardSelectionCache.size
    }
  }

  /**
   * 获取性能信息
   * @returns {Object} 性能信息
   */
  const getPerformanceInfo = () => {
    return {
      memoryUsage: {
        cacheSize: state.cardSelectionCache.size,
        estimatedMemory: state.cardSelectionCache.size * 64 + 'bytes' // 粗略估算
      },
      eventFrequency: {
        totalEvents: Object.values(state.eventStats).reduce((sum, count) => sum + count, 0),
        avgEventsPerMinute: 0 // 可以根据时间窗口计算
      }
    }
  }

  // ==================== 返回公共接口 ====================

  return {
    // 状态访问器
    get eventStats() { 
      return { ...state.eventStats } 
    },
    get cacheSize() { 
      return state.cardSelectionCache.size 
    },
    
    // 核心功能
    createCardHandlers,
    batchCardOperation,
    getCardSelectionState,
    
    // 状态管理
    clearAllState,
    getEventStatistics,
    getPerformanceInfo
  }
}

// ==================== 类型定义和常量 ====================

/**
 * 卡片处理器上下文类型定义 (JSDoc)
 * @typedef {Object} CardHandlerContext
 * @property {Array} internalSelection 内部选择列表
 * @property {Array} selectedPersonnelIds 选中人员ID列表
 * @property {Object} personnelSelection 人员选择管理器
 * @property {Function} equipmentChangeHandler 设备变更处理函数
 * @property {Object} eventHandlers 事件处理器
 * @property {Object} messageFn 消息提示函数
 * @property {Function} emitFn 事件发射函数
 */

/**
 * 事件统计信息类型定义 (JSDoc)
 * @typedef {Object} EventStatistics
 * @property {number} selectionChangeCount 选择变化次数
 * @property {number} equipmentChangeCount 设备变更次数
 * @property {number} timeChangeCount 时间变更次数
 * @property {number} dispatchCount 派工次数
 * @property {number} viewDetailsCount 查看详情次数
 * @property {number} editCount 编辑次数
 * @property {number} totalEvents 总事件数
 * @property {string} lastOperationTime 最后操作时间
 * @property {number} cacheSize 缓存大小
 */

// 导出常量
export const CARD_MODE_CONSTANTS = {
  TIME_TYPES: {
    STANDARD: 'standard',
    START: 'start',
    END: 'end'
  },
  OPERATIONS: {
    SELECT: 'select',
    DESELECT: 'deselect', 
    DISPATCH: 'dispatch'
  },
  EVENTS: {
    SELECTION_CHANGE: 'personnel-selection-change',
    DISPATCH: 'dispatch-personnel',
    VIEW_DETAILS: 'view-personnel-details',
    EDIT: 'edit-personnel'
  }
}