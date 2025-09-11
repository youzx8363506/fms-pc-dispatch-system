/**
 * 设备管理 Composable Hook - Vue 2 兼容版本
 * @author: Claude Code
 * @created: 2025-08-31
 * @description: 从PersonnelTable.vue中提取设备选择、标准工时计算等逻辑
 * @version: 1.0.0
 */

import Vue from 'vue'


// 调试开关 - 设为 false 关闭所有调试日志
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

export function useEquipmentManagement() {
  
  // 使用Vue.observable创建响应式状态
  const state = Vue.observable({
    personnelEquipmentMap: {}, // 人员设备映射
    personnelStandardTimeMap: {}, // 人员标准工时映射
    equipmentCalculatingMap: {}, // 设备计算状态映射
    batchProcessing: false, // 批量处理状态
    processedCount: 0, // 已处理数量
    totalCount: 0 // 总数量
  })

  /**
   * 获取人员选择的设备
   * @param {Object} personnel 人员信息
   * @returns {Object|null} 设备信息
   */
  const getPersonnelSelectedEquipment = (personnel, availableEquipmentList) => {
    if (!personnel || !availableEquipmentList || availableEquipmentList.length === 0) {
      return null
    }
    
    const selectedEquipmentId = state.personnelEquipmentMap[personnel.personnelId]
    if (!selectedEquipmentId) return null
    
    return availableEquipmentList.find(eq => 
      (eq.machineryId || eq.id) === selectedEquipmentId
    )
  }

  /**
   * 处理设备变更
   * @param {Object} personnel 人员信息
   * @param {number} machineryId 设备ID
   * @param {Function} emitFn 事件发射函数
   * @param {Object} taskInfo 任务信息
   */
  const handleEquipmentChange = async (personnel, machineryId, emitFn, taskInfo) => {
    if (!personnel || !personnel.personnelId) {
      debugError('[useEquipmentManagement] 人员信息缺失')
      return
    }

    try {
      // 设置计算状态
      Vue.set(state.equipmentCalculatingMap, personnel.personnelId, true)
      
      if (machineryId) {
        // 更新设备映射
        Vue.set(state.personnelEquipmentMap, personnel.personnelId, machineryId)
        
        // 触发设备变更事件
        const eventData = {
          personnel: personnel,
          machineryId: machineryId,
          taskInfo: taskInfo,
          timestamp: Date.now()
        }
        
        if (emitFn) {
          emitFn('equipment-change', eventData)
        }
        
      } else {
        // 清除设备选择
        Vue.set(state.personnelEquipmentMap, personnel.personnelId, null)
        Vue.delete(state.personnelStandardTimeMap, personnel.personnelId)
        
        if (emitFn) {
          emitFn('equipment-change', {
            personnel: personnel,
            machineryId: null,
            taskInfo: taskInfo
          })
        }
      }
      
    } catch (error) {
      debugError(`[useEquipmentManagement] 设备变更处理失败:`, error)
    } finally {
      // 清除计算状态
      setTimeout(() => {
        Vue.set(state.equipmentCalculatingMap, personnel.personnelId, false)
      }, 1000)
    }
  }

  /**
   * 检查设备是否正在计算
   * @param {Object} personnel 人员信息
   * @returns {boolean} 是否正在计算
   */
  const isCalculatingEquipment = (personnel) => {
    return state.equipmentCalculatingMap[personnel.personnelId] || false
  }

  /**
   * 获取人员动态标准工时
   * @param {Object} personnel 人员信息
   * @returns {string} 标准工时字符串
   */
  const getPersonnelDynamicStandardTime = (personnel) => {
    // 优先从映射中获取
    const mappedTime = state.personnelStandardTimeMap[personnel.personnelId]
    if (mappedTime) {
      return mappedTime
    }
    
    // 从派工信息中获取
    if (personnel.dispatchInfo && personnel.dispatchInfo.standardTime) {
      return personnel.dispatchInfo.standardTime
    }
    
    // 从人员直接属性获取
    if (personnel.standardTime) {
      return personnel.standardTime
    }
    
    return '00:00:00'
  }

  /**
   * 更新人员标准工时
   * @param {string} personnelId 人员ID
   * @param {string} standardTime 标准工时
   */
  const updatePersonnelStandardTime = (personnelId, standardTime) => {
    if (!personnelId || !standardTime) return
    Vue.set(state.personnelStandardTimeMap, personnelId, standardTime)
  }

  /**
   * 计算人员标准工时
   * @param {Object} personnel 人员信息
   * @param {Object} equipment 设备信息
   * @param {Function} calculateStandardTimeFn 计算函数
   */
  const calculateStandardTimeForPersonnel = async (personnel, equipment, calculateStandardTimeFn) => {
    if (!personnel || !equipment || !calculateStandardTimeFn) return
    
    try {
      Vue.set(state.equipmentCalculatingMap, personnel.personnelId, true)
      
      const result = await calculateStandardTimeFn(personnel, equipment)
      
      if (result && result.standardTime) {
        Vue.set(state.personnelStandardTimeMap, personnel.personnelId, result.standardTime)
      }
      
    } catch (error) {
      debugError(`[useEquipmentManagement] 计算标准工时失败:`, error)
    } finally {
      Vue.set(state.equipmentCalculatingMap, personnel.personnelId, false)
    }
  }

  /**
   * 批量初始化设备选择
   * @param {Array} personnelList 人员列表
   * @param {Function} getWorkstationEquipmentListFn 获取工位设备列表函数
   * @param {Function} emitFn 事件发射函数
   */
  const initializeDefaultEquipmentSelection = async (personnelList, getWorkstationEquipmentListFn, emitFn) => {
    if (!personnelList || personnelList.length === 0) return
    
    try {
      state.batchProcessing = true
      state.processedCount = 0
      state.totalCount = personnelList.length
      
      for (const personnel of personnelList) {
        if (!personnel.workstationId) continue
        
        const equipmentList = await getWorkstationEquipmentListFn(personnel.workstationId)
        
        if (equipmentList && equipmentList.length > 0) {
          // 选择第一个设备作为默认
          const defaultEquipment = equipmentList[0]
          
          await handleEquipmentChange(
            personnel, 
            defaultEquipment.machineryId || defaultEquipment.id, 
            emitFn,
            null
          )
        }
        
        state.processedCount++
      }
      
    } catch (error) {
      debugError('[useEquipmentManagement] 批量初始化设备选择失败:', error)
    } finally {
      state.batchProcessing = false
      state.processedCount = 0
      state.totalCount = 0
    }
  }

  /**
   * 清除所有状态
   */
  const clearAllStates = () => {
    Vue.set(state, 'personnelEquipmentMap', {})
    Vue.set(state, 'personnelStandardTimeMap', {})
    Vue.set(state, 'equipmentCalculatingMap', {})
    state.batchProcessing = false
    state.processedCount = 0
    state.totalCount = 0
  }

  return {
    // 响应式状态
    get personnelEquipmentMap() { return state.personnelEquipmentMap },
    get personnelStandardTimeMap() { return state.personnelStandardTimeMap },
    get equipmentCalculatingMap() { return state.equipmentCalculatingMap },
    get batchProcessing() { return state.batchProcessing },
    get processedCount() { return state.processedCount },
    get totalCount() { return state.totalCount },
    
    // 设备管理方法
    getPersonnelSelectedEquipment,
    handleEquipmentChange,
    isCalculatingEquipment,
    getPersonnelDynamicStandardTime,
    updatePersonnelStandardTime,
    calculateStandardTimeForPersonnel,
    initializeDefaultEquipmentSelection,
    clearAllStates
  }
}