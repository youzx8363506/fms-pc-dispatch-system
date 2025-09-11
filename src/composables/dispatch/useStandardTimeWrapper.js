/**
 * 标准工时包装器Composable
 * @author: Claude Code Assistant
 * @created: 2025-09-01
 * @description: 为PersonnelTable组件提供标准工时相关方法的统一包装
 * 
 * 主要功能:
 * - 标准工时计算方法包装
 * - 工时格式化和显示
 * - 动态工时计算
 * - 工时数据源管理
 * - 计算状态管理
 * 
 * @version: v1.0
 */


// 调试开关 - 设为 false 关闭所有调试日志
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

export function useStandardTimeWrapper() {

  /**
   * 为人员计算标准工时（包装方法）
   * @param {Object} personnel 人员信息
   * @param {Object} equipment 设备信息
   * @param {Object} context 组件上下文
   * @returns {Promise<Object|null>} 计算结果
   */
  const calculateStandardTimeForPersonnel = async (personnel, equipment, context) => {
    const { standardTimeCalculation, dataManager, taskInfo, $set, personnelStandardTimeMap, $forceUpdate } = context
    
    try {
      const currentTaskInfo = dataManager ? dataManager.taskInfo : taskInfo
      
      return await standardTimeCalculation.calculateStandardTimeForPersonnel(
        personnel, 
        equipment, 
        currentTaskInfo, 
        {
          $set,
          personnelStandardTimeMap,
          $forceUpdate
        }
      )
    } catch (error) {
      debugError('[useStandardTimeWrapper] 计算标准工时失败:', error)
      return null
    }
  }

  /**
   * 从设备数据中提取标准工时（包装方法）
   * @param {Object} equipment 设备信息
   * @param {Object} taskInfo 任务信息
   * @param {Object} context 组件上下文
   * @returns {Object|null} 标准工时数据
   */
  const extractStandardTimeFromEquipment = (equipment, taskInfo, context) => {
    const { standardTimeCalculation } = context
    
    try {
      return standardTimeCalculation.extractStandardTimeFromEquipment(equipment, taskInfo)
    } catch (error) {
      debugError('[useStandardTimeWrapper] 提取设备标准工时失败:', error)
      return null
    }
  }

  /**
   * 获取任务默认标准工时（包装方法）
   * @param {Object} taskInfo 任务信息
   * @param {Object} context 组件上下文
   * @returns {Object} 标准工时数据
   */
  const getTaskDefaultStandardTime = (taskInfo, context) => {
    const { standardTimeCalculation } = context
    
    try {
      return standardTimeCalculation.getTaskDefaultStandardTime(taskInfo)
    } catch (error) {
      debugError('[useStandardTimeWrapper] 获取任务默认标准工时失败:', error)
      return {
        manual: 0,
        machine: 0,
        total: 0,
        manualTime: "00:00:00",
        machineTime: "00:00:00",
        totalTimeDisplay: "00:00:00",
        dataSource: '任务默认',
        calculationFormula: '00:00:00 + 00:00:00 = 00:00:00'
      }
    }
  }

  /**
   * 格式化秒数为时分秒显示（包装方法）
   * @param {number} seconds 秒数
   * @param {Object} context 组件上下文
   * @returns {string} HH:mm:ss格式
   */
  const formatTimeFromSeconds = (seconds, context) => {
    const { standardTimeCalculation } = context
    
    try {
      return standardTimeCalculation.formatTimeFromSeconds(seconds)
    } catch (error) {
      debugError('[useStandardTimeWrapper] 格式化时间失败:', error)
      return "00:00:00"
    }
  }

  /**
   * 检查设备是否正在计算工时（包装方法）
   * @param {Object} personnel 人员信息
   * @param {Object} context 组件上下文
   * @returns {boolean} 是否正在计算
   */
  const isCalculatingEquipment = (personnel, context) => {
    const { standardTimeCalculation, equipmentCalculatingMap } = context
    
    try {
      return standardTimeCalculation.isCalculatingEquipment(personnel, equipmentCalculatingMap)
    } catch (error) {
      debugError('[useStandardTimeWrapper] 检查计算状态失败:', error)
      return false
    }
  }

  /**
   * 获取人员动态标准工时显示（包装方法）
   * @param {Object} personnel 人员信息
   * @param {Object} context 组件上下文
   * @returns {string} 标准工时显示
   */
  const getPersonnelDynamicStandardTime = (personnel, context) => {
    const { 
      standardTimeCalculation, 
      personnelEquipmentMap, 
      personnelStandardTimeMap, 
      equipmentCalculatingMap 
    } = context
    
    try {
      return standardTimeCalculation.getPersonnelDynamicStandardTime(
        personnel, 
        personnelEquipmentMap, 
        personnelStandardTimeMap, 
        equipmentCalculatingMap
      )
    } catch (error) {
      debugError('[useStandardTimeWrapper] 获取动态标准工时失败:', error)
      return '00:00:00'
    }
  }

  /**
   * 获取人员动态工时分解显示（包装方法）
   * @param {Object} personnel 人员信息
   * @param {Object} context 组件上下文
   * @returns {string} 工时分解显示
   */
  const getPersonnelDynamicTimeBreakdown = (personnel, context) => {
    const { 
      standardTimeCalculation, 
      personnelEquipmentMap, 
      personnelStandardTimeMap, 
      equipmentCalculatingMap 
    } = context
    
    try {
      return standardTimeCalculation.getPersonnelDynamicTimeBreakdown(
        personnel,
        personnelEquipmentMap,
        personnelStandardTimeMap,
        equipmentCalculatingMap
      )
    } catch (error) {
      debugError('[useStandardTimeWrapper] 获取工时分解失败:', error)
      return '00:00:00+00:00:00'
    }
  }

  /**
   * 获取工时数据源（包装方法）
   * @param {Object} personnel 人员信息
   * @param {Object} context 组件上下文
   * @returns {string} 数据来源
   */
  const getPersonnelTimeSource = (personnel, context) => {
    const { 
      standardTimeCalculation, 
      personnelEquipmentMap, 
      personnelStandardTimeMap 
    } = context
    
    try {
      return standardTimeCalculation.getPersonnelTimeSource(
        personnel,
        personnelEquipmentMap,
        personnelStandardTimeMap
      )
    } catch (error) {
      debugError('[useStandardTimeWrapper] 获取工时数据源失败:', error)
      return '数据源未知'
    }
  }

  /**
   * 更新人员标准工时缓存（包装方法）
   * @param {number} personnelId 人员ID
   * @param {Object} standardTime 标准工时数据
   * @param {Object} context 组件上下文
   */
  const updatePersonnelStandardTime = (personnelId, standardTime, context) => {
    const { personnelUtilization, $set, personnelStandardTimeMap } = context
    
    try {
      if (personnelUtilization?.updatePersonnelStandardTime) {
        personnelUtilization.updatePersonnelStandardTime(
          personnelId, 
          standardTime, 
          $set, 
          personnelStandardTimeMap
        )
      } else {
        // Fallback逻辑
        $set(personnelStandardTimeMap, personnelId, standardTime)
      }
    } catch (error) {
      debugError('[useStandardTimeWrapper] 更新标准工时缓存失败:', error)
    }
  }

  /**
   * 批量更新人员标准工时
   * @param {Array} updates 更新数据列表 [{personnelId, standardTime}]
   * @param {Object} context 组件上下文
   */
  const batchUpdatePersonnelStandardTime = (updates, context) => {
    const { $nextTick } = context
    
    try {
      debugLog('[useStandardTimeWrapper] 开始批量更新标准工时')
      
      updates.forEach(({ personnelId, standardTime }) => {
        updatePersonnelStandardTime(personnelId, standardTime, context)
      })
      
      // 触发视图更新
      if ($nextTick) {
        $nextTick(() => {
          debugLog('[useStandardTimeWrapper] 批量更新标准工时完成')
        })
      }
    } catch (error) {
      debugError('[useStandardTimeWrapper] 批量更新标准工时失败:', error)
    }
  }

  /**
   * 清理人员标准工时数据
   * @param {Array} personnelIds 人员ID列表
   * @param {Object} context 组件上下文
   */
  const clearPersonnelStandardTime = (personnelIds, context) => {
    const { $delete, personnelStandardTimeMap, equipmentCalculatingMap } = context
    
    try {
      personnelIds.forEach(personnelId => {
        $delete(personnelStandardTimeMap, personnelId)
        $delete(equipmentCalculatingMap, personnelId)
      })
      
      debugLog(`[useStandardTimeWrapper] 已清理${personnelIds.length}个人员的标准工时数据`)
    } catch (error) {
      debugError('[useStandardTimeWrapper] 清理标准工时数据失败:', error)
    }
  }

  /**
   * 创建完整的标准工时包装器
   * @param {Object} context 组件上下文
   * @returns {Object} 标准工时包装器对象
   */
  const createStandardTimeWrapper = (context) => {
    return {
      calculateStandardTimeForPersonnel: (personnel, equipment) => 
        calculateStandardTimeForPersonnel(personnel, equipment, context),
      
      extractStandardTimeFromEquipment: (equipment, taskInfo) => 
        extractStandardTimeFromEquipment(equipment, taskInfo, context),
      
      getTaskDefaultStandardTime: (taskInfo) => 
        getTaskDefaultStandardTime(taskInfo, context),
      
      formatTimeFromSeconds: (seconds) => 
        formatTimeFromSeconds(seconds, context),
      
      isCalculatingEquipment: (personnel) => 
        isCalculatingEquipment(personnel, context),
      
      getPersonnelDynamicStandardTime: (personnel) => 
        getPersonnelDynamicStandardTime(personnel, context),
      
      getPersonnelDynamicTimeBreakdown: (personnel) => 
        getPersonnelDynamicTimeBreakdown(personnel, context),
      
      getPersonnelTimeSource: (personnel) => 
        getPersonnelTimeSource(personnel, context),
      
      updatePersonnelStandardTime: (personnelId, standardTime) => 
        updatePersonnelStandardTime(personnelId, standardTime, context),
      
      batchUpdatePersonnelStandardTime: (updates) => 
        batchUpdatePersonnelStandardTime(updates, context),
      
      clearPersonnelStandardTime: (personnelIds) => 
        clearPersonnelStandardTime(personnelIds, context)
    }
  }

  return {
    // 核心包装方法
    calculateStandardTimeForPersonnel,
    extractStandardTimeFromEquipment,
    getTaskDefaultStandardTime,
    formatTimeFromSeconds,
    isCalculatingEquipment,
    getPersonnelDynamicStandardTime,
    getPersonnelDynamicTimeBreakdown,
    getPersonnelTimeSource,
    updatePersonnelStandardTime,
    
    // 批量操作方法
    batchUpdatePersonnelStandardTime,
    clearPersonnelStandardTime,
    
    // 工厂方法
    createStandardTimeWrapper
  }
}