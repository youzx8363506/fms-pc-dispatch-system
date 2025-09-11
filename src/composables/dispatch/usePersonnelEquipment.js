/**
 * PersonnelEquipment Composable Hook - Vue 2 兼容版本
 * @author: Claude Code Assistant
 * @created: 2025-09-01
 * @description: 人员设备管理相关逻辑的组合式函数
 * 主要功能：
 * - 工位设备列表获取和管理
 * - 人员设备选择状态管理  
 * - 设备变更处理逻辑
 * - 设备初始化和计算状态
 * - 工时显示和数据源管理
 * @version: v1.0
 */

import Vue from 'vue'


// 调试开关 - 设为 false 关闭所有调试日志
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

export function usePersonnelEquipment() {
  // ==================== 响应式状态管理 ====================
  
  const state = Vue.observable({
    // 设备计算状态映射 (personnelId -> boolean)
    equipmentCalculatingMap: {},
    
    // 调试标记，避免重复日志输出
    debugFlags: {
      loggedWorkstation10: false
    },
    
    // 内部缓存
    cache: {
      equipmentLists: new Map(),
      lastUpdate: Date.now()
    }
  })

  // ==================== 内部工具方法 ====================
  
  /**
   * 格式化秒数为HH:mm:ss格式
   * @param {number} seconds 秒数
   * @returns {string} 格式化的时间字符串
   */
  const formatSecondsToHMS = (seconds) => {
    if (!seconds || isNaN(seconds) || seconds < 0) {
      return '00:00:00'
    }
    
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = Math.floor(seconds % 60)
    
    return [
      String(hours).padStart(2, '0'),
      String(minutes).padStart(2, '0'), 
      String(secs).padStart(2, '0')
    ].join(':')
  }

  /**
   * 安全的Vue.set操作包装器
   * @param {Object} target 目标对象
   * @param {string} key 属性键
   * @param {*} value 属性值
   */
  const safeSet = (target, key, value) => {
    if (target && key !== undefined) {
      Vue.set(target, key, value)
    }
  }

  /**
   * 安全的Vue.delete操作包装器  
   * @param {Object} target 目标对象
   * @param {string} key 属性键
   */
  const safeDelete = (target, key) => {
    if (target && key !== undefined) {
      Vue.delete(target, key)
    }
  }

  // ==================== 核心业务方法 ====================

  /**
   * 获取工位设备列表 - 从PersonnelTable迁移 (原77行逻辑)
   * @param {Object} personnel 人员信息
   * @param {Object} dataManager 数据管理实例 
   * @param {Array} equipmentList 设备列表(降级使用)
   * @param {Function} forceUpdateFn 强制更新函数
   * @returns {Array} 设备列表
   */
  const getWorkstationEquipmentList = (personnel, dataManager, equipmentList = [], forceUpdateFn = null) => {
    if (!personnel.workstationId) {
      debugWarn(`usePersonnelEquipment - 人员${personnel.personnelName}缺少workstationId`)
      return []
    }
    
    // 优先从dataManager实例获取工位设备数据
    if (dataManager?.getWorkstationEquipmentList) {
      const equipmentListResult = dataManager.getWorkstationEquipmentList(personnel.workstationId)
      
      // 只在初次加载时记录调试信息
      if (personnel.workstationId === 10 && !state.debugFlags.loggedWorkstation10) {
        debugLog(`usePersonnelEquipment - 工作站${personnel.workstationId}设备数据检查:`, {
          equipmentList: equipmentListResult,
          hasCache: dataManager.workstationEquipmentMap?.hasOwnProperty(personnel.workstationId),
          cacheData: dataManager.workstationEquipmentMap?.[personnel.workstationId],
          allCacheKeys: Object.keys(dataManager.workstationEquipmentMap || {})
        })
        state.debugFlags.loggedWorkstation10 = true
      }
      
      // 如果dataManager已经加载了该工位的数据，直接返回（即使为空）
      if (dataManager.workstationEquipmentMap?.hasOwnProperty(personnel.workstationId)) {
        return equipmentListResult || []
      } else {
        // 工位设备数据未缓存，触发加载
        debugLog(`usePersonnelEquipment - 工位${personnel.workstationId}设备数据未缓存，开始异步加载`)
        dataManager.loadWorkstationEquipment(personnel.workstationId).then(result => {
          // debugLog(`usePersonnelEquipment - 工位${personnel.workstationId}异步加载完成:`, result) // 减少日志输出
          if (forceUpdateFn && typeof forceUpdateFn === 'function') {
            forceUpdateFn() // 强制更新以刷新UI
          }
        }).catch(error => {
          debugError(`usePersonnelEquipment - 加载工位${personnel.workstationId}设备失败:`, error)
        })
      }
    }
    
    // 降级：从父组件传入的设备列表中筛选当前工位的设备
    debugLog(`usePersonnelEquipment - 使用降级方案，从父组件设备列表筛选工位${personnel.workstationId}设备`)
    return (equipmentList || []).filter(equipment => 
      equipment.workstationId === personnel.workstationId
    )
  }

  /**
   * 获取人员选择的设备ID - 从PersonnelTable迁移 (原29行逻辑，优化调试日志)
   * @param {Object} personnel 人员信息
   * @param {Object} personnelEquipmentMap 人员设备映射表
   * @param {boolean} enableDebug 是否启用详细调试日志 (默认false，减少日志输出)
   * @returns {number|null} 设备ID
   */
  const getPersonnelSelectedEquipment = (personnel, personnelEquipmentMap = {}, enableDebug = false) => {
    // 防御性编程：确保personnel和personnelId存在
    if (!personnel || !personnel.personnelId) {
      if (enableDebug) {
        debugWarn('usePersonnelEquipment - getPersonnelSelectedEquipment: personnel或personnelId缺失')
      }
      return null
    }
    
    // 获取存储的设备ID
    const equipmentId = personnelEquipmentMap[personnel.personnelId]
    
    // 🔍 优化调试日志 - 只在启用调试模式时输出详细信息
    if (enableDebug) {
      debugLog(`usePersonnelEquipment - getPersonnelSelectedEquipment 调用:`, {
        人员: personnel.personnelName,
        人员ID: personnel.personnelId,
        映射表中的值: equipmentId,
        值类型: typeof equipmentId,
        值是否存在: equipmentId !== undefined && equipmentId !== null,
        转换后: equipmentId ? Number(equipmentId) : null,
        映射表所有键: Object.keys(personnelEquipmentMap),
        映射表内容: JSON.stringify(personnelEquipmentMap)
      })
    } else {
      // 简化日志：只记录关键信息
      if (equipmentId === undefined || equipmentId === null) {
        debugLog(`usePersonnelEquipment - ${personnel.personnelName} 未选择设备`)
      }
    }
    
    // 确保返回正确的类型（el-select需要的value类型）
    if (equipmentId === undefined || equipmentId === null) {
      return null
    }
    
    const numericId = Number(equipmentId)
    if (isNaN(numericId)) {
      debugError(`usePersonnelEquipment - 设备ID转换失败:`, equipmentId, '人员:', personnel.personnelName)
      return null
    }
    
    return numericId
  }

  /**
   * 处理设备切换逻辑 - 从PersonnelTable迁移
   * 将在后续步骤中实现具体逻辑
   */
  const handleEquipmentChange = async (personnel, machineryId, context = {}) => {
    // TODO: 迁移48行的设备变更处理逻辑
    debugLog('usePersonnelEquipment - handleEquipmentChange 待实现')
  }

  /**
   * 初始化设备选择逻辑 - 从PersonnelTable迁移
   * 将在后续步骤中实现具体逻辑
   */
  const initializeEquipmentIfNeeded = async (personnelList, context = {}) => {
    // TODO: 迁移设备初始化逻辑
    debugLog('usePersonnelEquipment - initializeEquipmentIfNeeded 待实现')
  }

  /**
   * 检查设备是否正在计算工时
   * @param {Object} personnel 人员信息
   * @returns {boolean} 是否正在计算
   */
  const isCalculatingEquipment = (personnel) => {
    if (!personnel || !personnel.personnelId) {
      return false
    }
    return state.equipmentCalculatingMap[personnel.personnelId] || false
  }

  /**
   * 设置设备计算状态
   * @param {Object} personnel 人员信息
   * @param {boolean} calculating 是否正在计算
   */
  const setEquipmentCalculating = (personnel, calculating) => {
    if (personnel && personnel.personnelId) {
      safeSet(state.equipmentCalculatingMap, personnel.personnelId, calculating)
    }
  }

  /**
   * 获取人员动态标准工时显示 - 从PersonnelTable迁移
   * 将在后续步骤中实现具体逻辑
   */
  const getPersonnelDynamicStandardTime = (personnel, context = {}) => {
    // TODO: 迁移25行标准工时显示逻辑
    debugLog('usePersonnelEquipment - getPersonnelDynamicStandardTime 待实现')
    return '00:00:00'
  }

  /**
   * 获取人员动态工时分解显示 - 从PersonnelTable迁移
   * 将在后续步骤中实现具体逻辑
   */
  const getPersonnelDynamicTimeBreakdown = (personnel, context = {}) => {
    // TODO: 迁移27行工时分解显示逻辑
    debugLog('usePersonnelEquipment - getPersonnelDynamicTimeBreakdown 待实现')
    return '手工: 00:00:00 | 机器: 00:00:00'
  }

  /**
   * 获取工时数据源 - 从PersonnelTable迁移
   * 将在后续步骤中实现具体逻辑
   */
  const getPersonnelTimeSource = (personnel, context = {}) => {
    // TODO: 迁移18行工时数据源逻辑
    debugLog('usePersonnelEquipment - getPersonnelTimeSource 待实现')
    return '数据源未知'
  }

  // ==================== 状态管理方法 ====================

  /**
   * 清理所有设备数据
   */
  const clearAllEquipmentData = () => {
    state.equipmentCalculatingMap = {}
    state.cache.equipmentLists.clear()
    state.debugFlags.loggedWorkstation10 = false
  }

  /**
   * 获取当前状态信息 (用于调试)
   */
  const getStateInfo = () => {
    return {
      calculatingCount: Object.keys(state.equipmentCalculatingMap).length,
      cacheSize: state.cache.equipmentLists.size,
      debugFlags: { ...state.debugFlags }
    }
  }

  // ==================== 返回公共接口 ====================

  return {
    // 状态访问器 
    get equipmentCalculatingMap() { 
      return state.equipmentCalculatingMap 
    },
    
    // 核心业务方法
    getWorkstationEquipmentList,
    getPersonnelSelectedEquipment,
    handleEquipmentChange,
    initializeEquipmentIfNeeded,
    
    // 计算状态管理
    isCalculatingEquipment,
    setEquipmentCalculating,
    
    // 工时显示方法
    getPersonnelDynamicStandardTime,
    getPersonnelDynamicTimeBreakdown,
    getPersonnelTimeSource,
    
    // 工具方法
    formatSecondsToHMS,
    
    // 状态管理
    clearAllEquipmentData,
    getStateInfo
  }
}

// ==================== 类型定义和常量 ====================

/**
 * 设备信息类型定义 (JSDoc)
 * @typedef {Object} Equipment
 * @property {number} machineryId 设备ID
 * @property {string} machineryName 设备名称
 * @property {number} workstationId 工位ID
 * @property {string} machineryCode 设备编码
 * @property {string} status 设备状态
 */

/**
 * 人员信息类型定义 (JSDoc)
 * @typedef {Object} Personnel  
 * @property {string} personnelId 人员ID
 * @property {string} personnelName 人员姓名
 * @property {number} workstationId 工位ID
 * @property {boolean} hasSchedule 是否有排班
 * @property {string} shiftStartTime 排班开始时间
 * @property {Object} dispatchInfo 派工信息
 */

/**
 * 上下文参数类型定义 (JSDoc)
 * @typedef {Object} EquipmentContext
 * @property {Object} taskInfo 任务信息
 * @property {Object} personnelEquipmentMap 人员设备映射
 * @property {Object} personnelStandardTimeMap 人员标准工时映射
 * @property {Function} setFn Vue.set函数
 * @property {Function} deleteFn Vue.delete函数
 * @property {Function} emitFn 事件发射函数
 */

// 导出常量
export const EQUIPMENT_CONSTANTS = {
  DEFAULT_CALCULATION_TIME: '00:00:00',
  CALCULATING_TEXT: '计算中...',
  NO_EQUIPMENT_TEXT: '请选择设备',
  DEFAULT_TIME_SOURCE: '任务默认'
}