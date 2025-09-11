/**
 * 计算属性管理器Composable
 * @author: Claude Code Assistant
 * @created: 2025-09-01  
 * @description: 为PersonnelTable组件提供复杂计算属性的优化管理
 * 
 * 主要功能:
 * - 设备列表计算与缓存优化
 * - 复杂业务逻辑的性能优化
 * - 计算结果缓存管理
 * - 完全向后兼容的接口设计
 * 
 * 安全等级: 高 (只处理计算逻辑，不改变组件状态)
 * @version: v1.0
 */

import Vue from 'vue'


// 调试开关 - 设为 false 关闭所有调试日志
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

export function useComputedProperties() {
  
  // 内部缓存状态
  const state = Vue.observable({
    cachedAvailableEquipment: {},
    lastWorkstationId: null,
    lastPersonnelListLength: 0
  })

  /**
   * 获取可用设备列表 - 优化版本
   * @param {Array} personnelList 人员列表
   * @param {Object} dataManager 数据管理器
   * @param {Object} methods 组件方法
   * @returns {Array} 设备列表
   */
  const getAvailableEquipmentList = (personnelList, dataManager, methods) => {
    try {
      // 基础数据验证
      if (!personnelList || personnelList.length === 0) {
        clearCache() // 清理缓存
        return []
      }

      const firstPersonnel = personnelList[0]
      if (!firstPersonnel || !firstPersonnel.workstationId) {
        clearCache() // 清理缓存
        return []
      }

      const workstationId = firstPersonnel.workstationId

      // 缓存优化 - 检查是否可以使用缓存结果
      const canUseCache = (
        state.lastWorkstationId === workstationId &&
        state.lastPersonnelListLength === personnelList.length &&
        state.cachedAvailableEquipment[workstationId]
      )

      if (canUseCache) {
        return state.cachedAvailableEquipment[workstationId]
      }

      // 计算新结果 - 保持原有的fallback逻辑
      let equipmentList = []
      
      // 方法1: 尝试使用统一管理器方法
      if (methods?.getWorkstationEquipmentList) {
        equipmentList = methods.getWorkstationEquipmentList(workstationId)
      }
      // 方法2: fallback到数据管理器
      else if (dataManager?.getWorkstationEquipmentList) {
        equipmentList = dataManager.getWorkstationEquipmentList(workstationId)
      }

      // 确保返回数组格式
      const finalResult = Array.isArray(equipmentList) ? equipmentList : []

      // 更新缓存
      Vue.set(state.cachedAvailableEquipment, workstationId, finalResult)
      state.lastWorkstationId = workstationId
      state.lastPersonnelListLength = personnelList.length

      return finalResult

    } catch (error) {
      debugError('[useComputedProperties] 获取可用设备列表失败:', error)
      clearCache() // 出错时清理缓存
      return []
    }
  }

  /**
   * 获取内部选中列表 - 简化版本
   * @param {Array} internalSelection 内部选择
   * @param {Array} selectedPersonnelList 外部选择列表
   * @returns {Array} 选中的人员列表
   */
  const getInternalSelectedList = (internalSelection, selectedPersonnelList) => {
    try {
      const internal = Array.isArray(internalSelection) ? internalSelection : []
      const external = Array.isArray(selectedPersonnelList) ? selectedPersonnelList : []
      
      return internal.length > 0 ? internal : external
    } catch (error) {
      debugError('[useComputedProperties] 获取内部选中列表失败:', error)
      return []
    }
  }

  /**
   * 清理所有缓存
   */
  const clearCache = () => {
    try {
      Vue.set(state, 'cachedAvailableEquipment', {})
      state.lastWorkstationId = null
      state.lastPersonnelListLength = 0
    } catch (error) {
      debugError('[useComputedProperties] 清理缓存失败:', error)
    }
  }

  /**
   * 获取缓存统计信息 - 用于调试
   * @returns {Object} 缓存统计
   */
  const getCacheStats = () => {
    try {
      const cachedWorkstations = Object.keys(state.cachedAvailableEquipment)
      return {
        cachedWorkstationCount: cachedWorkstations.length,
        cachedWorkstations: cachedWorkstations,
        lastWorkstationId: state.lastWorkstationId,
        lastPersonnelListLength: state.lastPersonnelListLength
      }
    } catch (error) {
      debugError('[useComputedProperties] 获取缓存统计失败:', error)
      return {}
    }
  }

  /**
   * 验证计算属性工具是否正常工作
   * @returns {Boolean} 验证结果
   */
  const validateComputedProperties = () => {
    try {
      // 测试基础功能
      const testResult1 = getAvailableEquipmentList([], null, null)
      const testResult2 = getInternalSelectedList([], [])
      
      const isValid = (
        Array.isArray(testResult1) &&
        Array.isArray(testResult2) &&
        typeof clearCache === 'function' &&
        typeof getCacheStats === 'function'
      )

      if (!isValid) {
        debugWarn('[useComputedProperties] 基础功能验证失败')
        return false
      }

      return true
    } catch (error) {
      debugError('[useComputedProperties] 验证失败:', error)
      return false
    }
  }

  return {
    // 核心计算方法
    getAvailableEquipmentList,
    getInternalSelectedList,
    
    // 缓存管理方法
    clearCache,
    getCacheStats,
    
    // 验证方法
    validateComputedProperties
  }
}