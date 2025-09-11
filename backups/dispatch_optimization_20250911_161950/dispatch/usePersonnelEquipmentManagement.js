// usePersonnelEquipmentManagement.js - 人员设备管理相关的逻辑

import Vue from 'vue'


// 调试开关 - 设为 false 关闭所有调试日志
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

export function usePersonnelEquipmentManagement() {
  
  // 使用Vue.observable创建响应式状态
  const state = Vue.observable({
    personnelStandardTimeMap: {}, // 人员标准工时映射
    personnelEquipmentMap: {},    // 人员设备映射
    equipmentLoadingStates: {}    // 设备加载状态
  })

  /**
   * 提取设备的标准工时信息
   * @param {Object} equipment - 设备信息
   * @param {Object} taskInfo - 任务信息
   * @returns {Object|null} 标准工时数据
   */
  const extractStandardTimeFromEquipment = (equipment, taskInfo) => {
    try {
      if (!equipment || !taskInfo) {
        return null
      }

      // 从设备中提取标准工时
      const manualTime = equipment.standardManualTime || 0
      const machineTime = equipment.standardMachineTime || 0
      
      // 计算总工时
      const totalSeconds = manualTime + machineTime
      
      // 转换为小时显示
      const totalHours = totalSeconds / 3600
      const totalTimeDisplay = totalHours.toFixed(2) + 'h'

      return {
        standardManualTime: manualTime,
        standardMachineTime: machineTime,
        totalSeconds: totalSeconds,
        totalTimeDisplay: totalTimeDisplay,
        manualTime: (manualTime / 3600).toFixed(2) + 'h',
        machineTime: (machineTime / 3600).toFixed(2) + 'h',
        dataSource: 'equipment'
      }
    } catch (error) {
      debugError('提取设备标准工时失败:', error)
      return null
    }
  }

  /**
   * 为人员计算标准工时
   * @param {Object} personnel - 人员信息
   * @param {Object} equipment - 设备信息
   * @param {Object} taskInfo - 任务信息
   */
  const calculateStandardTimeForPersonnel = async (personnel, equipment, taskInfo) => {
    try {
      if (!personnel || !equipment) {
        debugWarn('计算标准工时失败: 缺少人员或设备信息')
        return
      }

      debugLog(`开始计算 ${personnel.personnelName} 的标准工时`, {
        设备: equipment.equipmentName,
        人员ID: personnel.personnelId
      })

      // 1. 从设备提取标准工时数据
      const standardTimeData = extractStandardTimeFromEquipment(equipment, taskInfo)
      
      if (standardTimeData) {
        // 2. 存储到本地映射
        Vue.set(state.personnelStandardTimeMap, personnel.personnelId, standardTimeData)
        
        debugLog(`已设置 ${personnel.personnelName} 标准工时:`, {
          总工时: standardTimeData.totalTimeDisplay,
          手工: standardTimeData.manualTime,
          机器: standardTimeData.machineTime,
          数据源: standardTimeData.dataSource
        })
        
      } else {
        debugWarn(`${personnel.personnelName} 无法获取设备标准工时`)
      }
      
    } catch (error) {
      debugError(`${personnel.personnelName} 标准工时计算失败:`, error)
    }
  }

  /**
   * 静默更新人员标准工时
   * @param {Object} personnel - 人员信息
   * @param {Object} equipment - 设备信息
   * @param {Object} taskInfo - 任务信息
   */
  const updatePersonnelStandardTimeSilently = async (personnel, equipment, taskInfo) => {
    await calculateStandardTimeForPersonnel(personnel, equipment, taskInfo)
  }

  /**
   * 初始化设备选择
   * @param {Array} personnelList - 人员列表
   * @param {Function} getWorkstationEquipmentList - 获取工位设备列表的函数
   */
  const initializeEquipmentData = async (personnelList, getWorkstationEquipmentList) => {
    if (!personnelList || personnelList.length === 0) {
      return
    }

    debugLog('开始初始化人员设备选择:', personnelList.length, '个人员')

    const promises = personnelList.map(async (personnel) => {
      try {
        // 获取该人员工位的设备列表
        const equipmentList = getWorkstationEquipmentList ? 
          getWorkstationEquipmentList(personnel.workstationId) : []
        
        if (equipmentList && equipmentList.length > 0) {
          // 选择默认设备（第一个）
          const defaultEquipment = equipmentList[0]
          
          // 更新人员的设备映射
          Vue.set(state.personnelEquipmentMap, personnel.personnelId, defaultEquipment)
          
          debugLog(`${personnel.personnelName} 默认选择设备: ${defaultEquipment.equipmentName}`)
          
          // 计算标准工时
          await calculateStandardTimeForPersonnel(personnel, defaultEquipment, {})
          
        } else {
          debugWarn(`${personnel.personnelName} 工位(${personnel.workstationId})无可用设备`)
        }
        
      } catch (error) {
        debugError(`${personnel.personnelName} 设备初始化失败:`, error)
      }
    })

    // 等待所有人员的设备初始化完成
    await Promise.all(promises)
    debugLog('人员设备初始化完成')
  }

  /**
   * 等待设备数据加载完成
   * @param {Function} checkAllWorkstationsHaveEquipment - 检查所有工位是否有设备的函数
   */
  const waitForEquipmentData = async (checkAllWorkstationsHaveEquipment) => {
    if (!checkAllWorkstationsHaveEquipment) {
      return
    }

    debugLog('等待设备数据加载完成...')
    
    // 最多等待3秒
    const maxWaitTime = 3000
    const checkInterval = 100
    let waitedTime = 0
    
    while (waitedTime < maxWaitTime) {
      // 检查是否所有工位都有设备数据
      const allWorkstationsHaveData = checkAllWorkstationsHaveEquipment()
      
      if (allWorkstationsHaveData) {
        debugLog('✅ 设备数据加载完成')
        return
      }
      
      // 等待一段时间后再检查
      await new Promise(resolve => setTimeout(resolve, checkInterval))
      waitedTime += checkInterval
      
      // 每500ms输出一次等待日志
      if (waitedTime % 500 === 0) {
        debugLog(`等待设备数据中... (${waitedTime}ms)`)
      }
    }
    
    debugWarn('⚠️ 等待设备数据超时(3秒)，继续使用当前可用数据')
  }

  /**
   * 处理设备变更事件
   * @param {Object} personnel - 人员信息
   * @param {Object} equipment - 新设备信息
   * @param {Object} taskInfo - 任务信息
   */
  const handleEquipmentChange = async (personnel, equipment, taskInfo) => {
    try {
      debugLog(`${personnel.personnelName} 设备变更:`, equipment.equipmentName)
      
      // 更新设备映射
      Vue.set(state.personnelEquipmentMap, personnel.personnelId, equipment)
      
      // 重新计算标准工时
      await calculateStandardTimeForPersonnel(personnel, equipment, taskInfo)
      
    } catch (error) {
      debugError('设备变更处理失败:', error)
    }
  }

  /**
   * 获取人员的当前设备
   * @param {number} personnelId - 人员ID
   * @returns {Object|null} 设备信息
   */
  const getPersonnelEquipment = (personnelId) => {
    return state.personnelEquipmentMap[personnelId] || null
  }

  /**
   * 获取人员的标准工时
   * @param {number} personnelId - 人员ID
   * @returns {Object|null} 标准工时信息
   */
  const getPersonnelStandardTime = (personnelId) => {
    return state.personnelStandardTimeMap[personnelId] || null
  }

  /**
   * 清理人员设备数据
   * @param {number} personnelId - 人员ID
   */
  const clearPersonnelEquipmentData = (personnelId) => {
    Vue.delete(state.personnelEquipmentMap, personnelId)
    Vue.delete(state.personnelStandardTimeMap, personnelId)
  }

  /**
   * 批量清理设备数据
   */
  const clearAllEquipmentData = () => {
    Vue.set(state, 'personnelEquipmentMap', {})
    Vue.set(state, 'personnelStandardTimeMap', {})
    Vue.set(state, 'equipmentLoadingStates', {})
  }

  return {
    // 响应式状态
    get personnelStandardTimeMap() { return state.personnelStandardTimeMap },
    get personnelEquipmentMap() { return state.personnelEquipmentMap },
    get equipmentLoadingStates() { return state.equipmentLoadingStates },
    
    // 设备标准工时管理
    extractStandardTimeFromEquipment,
    calculateStandardTimeForPersonnel,
    updatePersonnelStandardTimeSilently,
    
    // 设备初始化管理
    initializeEquipmentData,
    waitForEquipmentData,
    
    // 设备变更管理
    handleEquipmentChange,
    
    // 数据访问方法
    getPersonnelEquipment,
    getPersonnelStandardTime,
    
    // 数据清理方法
    clearPersonnelEquipmentData,
    clearAllEquipmentData
  }
}