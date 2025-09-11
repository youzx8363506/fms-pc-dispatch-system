/**
 * 标准工时计算Composable
 * @author: Claude Code Assistant
 * @created: 2025-09-01
 * @description: 统一处理人员标准工时的计算、提取、格式化等功能
 * 
 * 主要功能:
 * - 从设备数据中提取标准工时
 * - 计算人员标准工时并缓存
 * - 格式化工时显示
 * - 动态工时显示和分解
 * - 工时数据源管理
 * 
 * @version: v1.0
 */

// 调试开关 - 设为 false 关闭所有调试日志
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

export function useStandardTimeCalculation() {

  /**
   * 格式化秒数为时分秒显示
   * @param {number} seconds 秒数
   * @returns {string} HH:mm:ss格式
   */
  const formatTimeFromSeconds = (seconds) => {
    if (!seconds || seconds <= 0) {
      return "00:00:00"
    }
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  /**
   * 从设备数据中提取标准工时
   * @param {Object} equipment 设备信息
   * @param {Object} taskInfo 任务信息
   * @returns {Object|null} 标准工时数据
   */
  const extractStandardTimeFromEquipment = (equipment, taskInfo) => {
    try {
      // 方式1: 如果设备数据包含标准工时信息
      if (equipment.standardManualTime !== undefined && equipment.standardMachineTime !== undefined) {
        const manual = equipment.standardManualTime || 0
        const machine = equipment.standardMachineTime || 0
        const total = manual + machine
        
        return {
          manual,
          machine,
          total,
          manualTime: formatTimeFromSeconds(manual),
          machineTime: formatTimeFromSeconds(machine),
          totalTimeDisplay: formatTimeFromSeconds(total),
          dataSource: equipment.programName ? `设备程序: ${equipment.programName}` : '设备程序',
          calculationFormula: `${formatTimeFromSeconds(manual)} + ${formatTimeFromSeconds(machine)} = ${formatTimeFromSeconds(total)}`
        }
      }
      
      // 方式2: 降级到任务默认标准工时
      return getTaskDefaultStandardTime(taskInfo)
      
    } catch (error) {
      debugError('[useStandardTimeCalculation] 标准工时提取失败:', error)
      return null
    }
  }

  /**
   * 获取任务默认标准工时
   * @param {Object} taskInfo 任务信息
   * @returns {Object} 标准工时数据
   */
  const getTaskDefaultStandardTime = (taskInfo) => {
    const manual = (taskInfo?.standardManualTime) || 0
    const machine = (taskInfo?.standardMachineTime) || 0
    const total = manual + machine
    
    return {
      manual,
      machine,
      total,
      manualTime: formatTimeFromSeconds(manual),
      machineTime: formatTimeFromSeconds(machine),
      totalTimeDisplay: formatTimeFromSeconds(total),
      dataSource: '任务默认',
      calculationFormula: `${formatTimeFromSeconds(manual)} + ${formatTimeFromSeconds(machine)} = ${formatTimeFromSeconds(total)}`
    }
  }

  /**
   * 为人员计算标准工时
   * @param {Object} personnel 人员信息
   * @param {Object} equipment 设备信息
   * @param {Object} taskInfo 任务信息
   * @param {Object} options 选项
   * @param {Function} options.$set Vue.$set方法
   * @param {Object} options.personnelStandardTimeMap 人员标准工时映射
   * @param {Function} options.$forceUpdate Vue.$forceUpdate方法
   * @returns {Promise<Object|null>} 计算结果
   */
  const calculateStandardTimeForPersonnel = async (personnel, equipment, taskInfo, options = {}) => {
    const { $set, personnelStandardTimeMap, $forceUpdate } = options
    
    try {
      // 1. 从设备数据中提取标准工时
      const standardTimeData = extractStandardTimeFromEquipment(equipment, taskInfo)
      
      if (standardTimeData && $set && personnelStandardTimeMap) {
        // 2. 存储到本地映射
        $set(personnelStandardTimeMap, personnel.personnelId, standardTimeData)
        
        debugLog(`[useStandardTimeCalculation] 已设置 ${personnel.personnelName} 标准工时:`, {
          总工时: standardTimeData.totalTimeDisplay,
          手工: standardTimeData.manualTime,
          机器: standardTimeData.machineTime,
          数据源: standardTimeData.dataSource
        })
        
        // 3. 触发Vue响应式更新，确保界面显示
        if ($forceUpdate && typeof $forceUpdate === 'function') {
          $forceUpdate()
        }
        
        return standardTimeData
      } else {
        debugWarn(`[useStandardTimeCalculation] ${personnel.personnelName} 无法获取设备标准工时`)
        return null
      }
      
    } catch (error) {
      debugError(`[useStandardTimeCalculation] ${personnel.personnelName} 标准工时计算失败:`, error)
      return null
    }
  }

  /**
   * 获取人员动态标准工时显示
   * @param {Object} personnel 人员信息
   * @param {Object} personnelEquipmentMap 人员设备映射
   * @param {Object} personnelStandardTimeMap 人员标准工时映射
   * @param {Object} equipmentCalculatingMap 设备计算状态映射
   * @returns {string} 标准工时显示
   */
  const getPersonnelDynamicStandardTime = (personnel, personnelEquipmentMap, personnelStandardTimeMap, equipmentCalculatingMap) => {
    // 防御性编程：确保personnel和personnelId存在
    if (!personnel || !personnel.personnelId) {
      return '00:00:00'
    }
    
    // 检查是否选择了设备
    const selectedEquipment = personnelEquipmentMap[personnel.personnelId]
    if (!selectedEquipment) {
      return '00:00:00'
    }
    
    // 获取该人员基于所选设备计算的标准工时
    const standardTime = personnelStandardTimeMap[personnel.personnelId]
    if (standardTime && standardTime.total > 0) {
      return formatTimeFromSeconds(standardTime.total)
    }
    
    // 选择了设备但还未计算出标准工时，显示计算中或等待状态
    if (equipmentCalculatingMap[personnel.personnelId]) {
      return '计算中...'
    }
    
    // 选择了设备但计算失败或无标准工时数据
    return '00:00:00'
  }

  /**
   * 获取人员动态工时分解显示
   * @param {Object} personnel 人员信息  
   * @param {Object} personnelEquipmentMap 人员设备映射
   * @param {Object} personnelStandardTimeMap 人员标准工时映射
   * @param {Object} equipmentCalculatingMap 设备计算状态映射
   * @returns {string} 工时分解显示
   */
  const getPersonnelDynamicTimeBreakdown = (personnel, personnelEquipmentMap, personnelStandardTimeMap, equipmentCalculatingMap) => {
    // 防御性编程：确保personnel和personnelId存在
    if (!personnel || !personnel.personnelId) {
      return '手工: 00:00:00 | 机器: 00:00:00'
    }
    
    // 检查是否选择了设备
    const selectedEquipment = personnelEquipmentMap[personnel.personnelId]
    if (!selectedEquipment) {
      return '未选择设备'
    }
    
    // 获取该人员基于所选设备计算的标准工时分解
    const standardTime = personnelStandardTimeMap[personnel.personnelId]
    if (standardTime) {
      const manual = formatTimeFromSeconds(standardTime.manual || 0)
      const machine = formatTimeFromSeconds(standardTime.machine || 0)
      return `${manual}+${machine}`
    }
    
    // 选择了设备但还未计算出标准工时
    if (equipmentCalculatingMap[personnel.personnelId]) {
      return '计算中...'
    }
    
    // 选择了设备但计算失败或无数据
    return '00:00:00+00:00:00'
  }

  /**
   * 获取工时数据源
   * @param {Object} personnel 人员信息
   * @param {Object} personnelEquipmentMap 人员设备映射
   * @param {Object} personnelStandardTimeMap 人员标准工时映射
   * @returns {string} 数据来源
   */
  const getPersonnelTimeSource = (personnel, personnelEquipmentMap, personnelStandardTimeMap) => {
    // 防御性编程：确保personnel和personnelId存在
    if (!personnel || !personnel.personnelId) {
      return '数据源未知'
    }
    
    const standardTime = personnelStandardTimeMap[personnel.personnelId]
    if (standardTime?.dataSource) {
      return standardTime.dataSource
    }
    
    // 检查是否选择了设备，如果没有选择设备，显示对应提示
    const selectedEquipment = personnelEquipmentMap[personnel.personnelId]
    if (!selectedEquipment) {
      return '请选择设备'
    }
    
    return '任务默认'
  }

  /**
   * 检查设备是否正在计算工时
   * @param {Object} personnel 人员信息
   * @param {Object} equipmentCalculatingMap 设备计算状态映射
   * @returns {boolean} 是否正在计算
   */
  const isCalculatingEquipment = (personnel, equipmentCalculatingMap) => {
    // 防御性编程：确保personnel和personnelId存在，以及equipmentCalculatingMap已初始化
    if (!personnel || !personnel.personnelId || !equipmentCalculatingMap) {
      return false
    }
    return equipmentCalculatingMap[personnel.personnelId] || false
  }

  /**
   * 设置设备计算状态
   * @param {number} personnelId 人员ID
   * @param {boolean} isCalculating 是否正在计算
   * @param {Object} equipmentCalculatingMap 设备计算状态映射
   * @param {Function} $set Vue.$set方法
   */
  const setEquipmentCalculatingStatus = (personnelId, isCalculating, equipmentCalculatingMap, $set) => {
    if ($set && equipmentCalculatingMap) {
      $set(equipmentCalculatingMap, personnelId, isCalculating)
    }
  }

  /**
   * 批量清理标准工时数据
   * @param {Array} personnelIds 人员ID列表
   * @param {Object} personnelStandardTimeMap 人员标准工时映射
   * @param {Function} $delete Vue.$delete方法
   */
  const clearStandardTimeForPersonnel = (personnelIds, personnelStandardTimeMap, $delete) => {
    if (!$delete || !personnelStandardTimeMap) return
    
    personnelIds.forEach(personnelId => {
      $delete(personnelStandardTimeMap, personnelId)
    })
  }

  /**
   * 验证标准工时数据格式
   * @param {Object} standardTime 标准工时数据
   * @returns {boolean} 是否有效
   */
  const validateStandardTime = (standardTime) => {
    return standardTime && 
           typeof standardTime.manual === 'number' &&
           typeof standardTime.machine === 'number' &&
           typeof standardTime.total === 'number' &&
           standardTime.total >= 0
  }

  return {
    // 核心计算方法
    calculateStandardTimeForPersonnel,
    extractStandardTimeFromEquipment,
    getTaskDefaultStandardTime,
    
    // 格式化方法
    formatTimeFromSeconds,
    
    // 动态显示方法
    getPersonnelDynamicStandardTime,
    getPersonnelDynamicTimeBreakdown,
    getPersonnelTimeSource,
    
    // 状态管理方法
    isCalculatingEquipment,
    setEquipmentCalculatingStatus,
    clearStandardTimeForPersonnel,
    
    // 工具方法
    validateStandardTime
  }
}