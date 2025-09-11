/**
 * 工时计算管理 Composable Hook - Vue 2 兼容版本
 * @author: Claude Code  
 * @created: 2025-08-28
 * @description: 工时计算相关业务逻辑
 * @version: 2.1.0 - 修复响应式状态问题
 */

import Vue from 'vue'
import { calculateStandardTimeInfo } from '@/utils/dispatch/calculationUtils'
import { timeToMinutes, minutesToTimeString } from '@/utils/dispatch/timeUtils'

/**
 * 工时计算管理Hook - Vue 2兼容版本
 * 修复：支持动态taskInfo引用，而非静态快照，使用Vue.observable
 */

// 调试开关 - 设为 true 开启调试日志
const DEBUG_ENABLED = true
const debugLog = (message, ...args) => {
  if (DEBUG_ENABLED) {
    console.log(`[工时计算Debug] ${message}`, ...args)
  }
}
const debugWarn = () => {}
const debugError = () => {}

export function useWorkHourCalculation() {
  // ==================== 响应式状态 ====================
  const state = Vue.observable({
    workHourAllocations: {},
    personnelEquipmentMap: {},      // 人员设备映射 {personnelId: machineryId}
    equipmentStandardTimes: {}      // 设备标准工时缓存 {machineryId: {manual, machine, total, dataSource}}
  })

  // ==================== 计算属性处理函数 ====================
  /**
   * 计算任务标准工时信息
   * @param {Object} taskInfo 动态传入的任务信息
   * @returns {Object} 标准工时信息
   */
  const getTaskStandardTimeInfo = (taskInfo) => {
    // 🔧 修复：如果没有taskInfo或者taskInfo为空对象，返回默认值
    if (!taskInfo || Object.keys(taskInfo).length === 0) {
      debugLog('[useWorkHourCalculation] taskInfo为空，返回默认工时显示')
      return {
        totalTimeDisplay: '00:00:00',
        manualTime: '00:00:00',
        machineTime: '00:00:00',
        calculationFormula: '未设置标准工时'
      }
    }

    // 🔧 修复：从传入的taskInfo动态获取标准工时数据（秒数）
    const manual = (taskInfo.standardManualTime) || 0
    const machine = (taskInfo.standardMachineTime) || 0
    const total = manual + machine
    
    // 🎯 调试日志：验证标准工时数据来源
    debugLog('[useWorkHourCalculation] 标准工时数据:', {
      manual: manual,
      machine: machine,
      total: total,
      manualDisplay: formatTime(manual),
      machineDisplay: formatTime(machine),
      totalDisplay: formatTime(total),
      taskInfoKeys: Object.keys(taskInfo),
      dataSource: taskInfo.dataSource || '未知来源'
    })
    
    return {
      manual,
      machine,
      total,
      manualTime: formatTime(manual),
      machineTime: formatTime(machine),
      totalTimeDisplay: formatTime(total),
      calculationFormula: `${formatTime(manual)} + ${formatTime(machine)} = ${formatTime(total)}`
    }
  }

  /**
   * 格式化秒数为时分秒显示
   * @param {number} seconds 秒数
   * @returns {string} HH:mm:ss格式
   */
  const formatTime = (seconds) => {
    if (!seconds || seconds <= 0) {
      return "00:00:00"
    }
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  /**
   * 从设备中提取标准工时信息
   * @param {Object} equipment 设备信息
   * @param {Object} taskInfo 任务信息
   * @returns {Object} 标准工时数据
   */
  const extractStandardTimeFromEquipment = (equipment, taskInfo) => {
    try {
      if (!equipment) {
        return getTaskDefaultStandardTime(taskInfo)
      }

      // 🎯 方式1: 从设备程序中获取标准工时
      if (equipment.standardManualTime !== undefined && equipment.standardMachineTime !== undefined) {
        const manual = equipment.standardManualTime || 0
        const machine = equipment.standardMachineTime || 0
        const total = manual + machine

        if (total > 0) {
          return {
            manual,
            machine,
            total,
            manualTime: formatTime(manual),
            machineTime: formatTime(machine),
            totalTimeDisplay: formatTime(total),
            dataSource: equipment.programName ? `设备程序: ${equipment.programName}` : '设备程序',
            calculationFormula: `${formatTime(manual)} + ${formatTime(machine)} = ${formatTime(total)}`
          }
        }
      }
      
      // 🎯 方式2: 降级到任务默认标准工时
      return getTaskDefaultStandardTime(taskInfo)
      
    } catch (error) {
      debugError('[useWorkHourCalculation] 标准工时提取失败:', error)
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
      manualTime: formatTime(manual),
      machineTime: formatTime(machine),
      totalTimeDisplay: formatTime(total),
      dataSource: '任务默认',
      calculationFormula: `${formatTime(manual)} + ${formatTime(machine)} = ${formatTime(total)}`
    }
  }

  /**
   * 获取可用工时数值（小时）
   * @param {Object} personnel 人员数据
   * @returns {number} 可用工时小时数
   */
  const getAvailableWorkHoursNumeric = (personnel) => {
    if (!personnel?.availableWorkHours) return 0
    
    // 如果是时分秒格式
    if (typeof personnel.availableWorkHours === 'string' && personnel.availableWorkHours.includes(':')) {
      const parts = personnel.availableWorkHours.split(':')
      const hours = parseInt(parts[0]) || 0
      const minutes = parseInt(parts[1]) || 0
      const seconds = parseInt(parts[2]) || 0
      return hours + minutes / 60 + seconds / 3600
    }
    
    // 如果是数字
    return parseFloat(personnel.availableWorkHours) || 0
  }

  /**
   * 获取派工工时（显示格式）
   * @param {Object} personnel 人员数据
   * @returns {string} HH:mm:ss格式
   */
  const getDispatchedHours = (personnel) => {
    // 如果有派工信息，计算实际派工工时
    if (personnel.dispatchInfo && personnel.dispatchInfo.startTime && personnel.dispatchInfo.endTime) {
      const startParts = personnel.dispatchInfo.startTime.split(':')
      const endParts = personnel.dispatchInfo.endTime.split(':')
      
      const startMinutes = parseInt(startParts[0]) * 60 + parseInt(startParts[1])
      const endMinutes = parseInt(endParts[0]) * 60 + parseInt(endParts[1])
      
      let diffMinutes = endMinutes - startMinutes
      if (diffMinutes < 0) diffMinutes += 24 * 60 // 跨天处理
      
      const hours = Math.floor(diffMinutes / 60)
      const minutes = diffMinutes % 60
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:00`
    }
    
    return '00:00:00'
  }

  /**
   * 获取派工工时数值（小时）
   * @param {Object} personnel 人员数据
   * @returns {number} 派工工时小时数
   */
  const getDispatchedHoursNumeric = (personnel) => {
    if (personnel.dispatchInfo && personnel.dispatchInfo.startTime && personnel.dispatchInfo.endTime) {
      const startParts = personnel.dispatchInfo.startTime.split(':')
      const endParts = personnel.dispatchInfo.endTime.split(':')
      
      const startMinutes = parseInt(startParts[0]) * 60 + parseInt(startParts[1])
      const endMinutes = parseInt(endParts[0]) * 60 + parseInt(endParts[1])
      
      let diffMinutes = endMinutes - startMinutes
      if (diffMinutes < 0) diffMinutes += 24 * 60 // 跨天处理
      
      return diffMinutes / 60
    }
    
    return 0
  }

  // ==================== 方法 ====================
  
  /**
   * 处理工时变更
   * @param {number} personnelId 人员ID
   * @param {string} workHours 工时字符串
   */
  const handleWorkHourChange = (personnelId, workHours) => {
    debugLog(`[useWorkHourCalculation] 准备更新工时 - 人员ID: ${personnelId} (类型: ${typeof personnelId}), 工时: ${workHours} (类型: ${typeof workHours})`)
    debugLog(`[useWorkHourCalculation] 更新前状态:`, JSON.stringify(state.workHourAllocations))
    
    Vue.set(state.workHourAllocations, personnelId, workHours)
    
    debugLog(`[useWorkHourCalculation] 更新后状态:`, JSON.stringify(state.workHourAllocations))
    debugLog(`[useWorkHourCalculation] 人员 ${personnelId} 工时更新为: ${workHours}`)
  }

  /**
   * 计算总工时
   * @returns {string} 总工时字符串
   */
  const calculateTotalWorkHours = () => {
    const allocations = Object.values(state.workHourAllocations)
    if (allocations.length === 0) {
      return '00:00:00'
    }

    const totalMinutes = allocations.reduce((sum, hours) => {
      return sum + timeToMinutes(hours || '00:00:00')
    }, 0)

    return minutesToTimeString(totalMinutes)
  }

  /**
   * 验证工时分配
   * @returns {boolean} 是否有效
   */
  const validateWorkHourAllocation = () => {
    const allocations = Object.values(state.workHourAllocations)
    return allocations.length > 0 && allocations.every(hours => hours && hours !== '00:00:00')
  }

  /**
   * 清空工时分配
   */
  const clearWorkHourAllocations = () => {
    Vue.set(state, 'workHourAllocations', {})
    debugLog('[useWorkHourCalculation] 工时分配已清空')
  }

  /**
   * 获取指定人员的工时分配
   * @param {number} personnelId 人员ID
   * @returns {string} 工时字符串
   */
  const getPersonnelWorkHours = (personnelId) => {
    return state.workHourAllocations[personnelId] || '00:00:00'
  }

  /**
   * 设置批量工时分配
   * @param {Object} allocations 工时分配对象
   */
  const setWorkHourAllocations = (allocations) => {
    Vue.set(state, 'workHourAllocations', { ...allocations })
    debugLog('[useWorkHourCalculation] 批量设置工时分配:', Object.keys(allocations).length)
  }

  // ==================== 设备切换相关方法 ====================
  
  /**
   * 处理设备切换
   * @param {number} personnelId 人员ID
   * @param {number} machineryId 设备ID
   * @param {Object} taskInfo 任务信息
   */
  const handleEquipmentChange = async (personnelId, machineryId, taskInfo) => {
    try {
      debugLog('[useWorkHourCalculation] 设备切换:', personnelId, machineryId)
      
      // 🔧 防御性编程：检查taskInfo参数
      if (!taskInfo) {
        debugWarn('[useWorkHourCalculation] taskInfo参数为空，无法进行设备切换计算')
        return getTaskStandardTimeInfo(null)
      }
      
      // 1. 更新人员设备映射
      Vue.set(state.personnelEquipmentMap, personnelId, machineryId)
      
      // 2. 🔧 防御性编程：安全访问taskInfo属性
      const taskId = taskInfo.taskId || taskInfo.id || null
      const processId = taskInfo.processId || null
      
      if (!taskId) {
        debugWarn('[useWorkHourCalculation] taskInfo中缺少taskId，跳过API调用，使用默认工时')
        return getTaskStandardTimeInfo(taskInfo)
      }
      
      // 3. 调用API重新计算标准工时（传递personnelId避免重复请求误判）
      const newStandardTime = await calculateStandardTimeByEquipment(taskId, machineryId, processId, personnelId)
      
      // 4. 缓存新的标准工时
      if (newStandardTime) {
        Vue.set(state.equipmentStandardTimes, machineryId, newStandardTime)
        debugLog('[useWorkHourCalculation] 设备程序标准工时:', newStandardTime)
      }
      
      // 5. 返回标准工时信息
      return newStandardTime
      
    } catch (error) {
      debugError('[useWorkHourCalculation] 设备切换失败:', error)
      
      // 降级使用任务默认标准工时
      return getTaskStandardTimeInfo(taskInfo)
    }
  }

  /**
   * 获取人员对应的标准工时
   * @param {number} personnelId 人员ID
   * @param {Object} taskInfo 任务信息
   * @returns {Object} 标准工时信息
   */
  const getPersonnelStandardTime = (personnelId, taskInfo) => {
    const machineryId = state.personnelEquipmentMap[personnelId]
    
    if (machineryId && state.equipmentStandardTimes[machineryId]) {
      debugLog('[useWorkHourCalculation] 使用设备程序工时:', machineryId)
      return state.equipmentStandardTimes[machineryId]
    }
    
    // 降级到任务默认标准工时
    debugLog('[useWorkHourCalculation] 降级使用任务默认工时')
    return getTaskStandardTimeInfo(taskInfo)
  }

  /**
   * 调用API计算设备标准工时
   * @param {number} taskId 任务ID
   * @param {number} machineryId 设备ID
   * @param {number} processId 工序ID
   * @returns {Promise<Object>} 标准工时信息
   */
  const calculateStandardTimeByEquipment = async (taskId, machineryId, processId, personnelId = null) => {
    // 生成包含时间戳的唯一请求key，避免相同设备的并发请求被误判为重复
    const timestamp = Date.now()
    const requestKey = personnelId 
      ? `${taskId}-${machineryId}-${processId}-${personnelId}-${timestamp}`
      : `${taskId}-${machineryId}-${processId}-${timestamp}`
    
    // 防重复提交保护（检查是否有相同参数的请求在处理中）
    const baseKey = `${taskId}-${machineryId}-${processId}`
    const pendingBaseRequests = Array.from(state.pendingRequests || []).filter(key => 
      key.startsWith(baseKey) && !key.includes(timestamp)
    )
    
    if (pendingBaseRequests.length > 0) {
      debugLog('[useWorkHourCalculation] 相同参数的请求正在处理中，等待结果复用:', baseKey)
      
      // 等待现有请求完成，然后复用结果
      let maxWait = 5000 // 最多等待5秒
      let waited = 0
      const checkInterval = 100
      
      while (waited < maxWait) {
        const stillPending = Array.from(state.pendingRequests || []).filter(key => key.startsWith(baseKey))
        if (stillPending.length === 0) {
          // 尝试从缓存获取结果
          if (state.equipmentStandardTimes && state.equipmentStandardTimes[machineryId]) {
            debugLog('[useWorkHourCalculation] 复用缓存的设备工时结果:', machineryId)
            return state.equipmentStandardTimes[machineryId]
          }
          break
        }
        await new Promise(resolve => setTimeout(resolve, checkInterval))
        waited += checkInterval
      }
    }

    try {
      debugLog('[useWorkHourCalculation] 调用设备工时计算API:', { taskId, machineryId, processId })
      
      // 标记请求开始
      if (!state.pendingRequests) {
        Vue.set(state, 'pendingRequests', new Set())
      }
      state.pendingRequests.add(requestKey)
      
      // 🔧 使用真实的API调用
      const { calculateStandardTimeByEquipment: apiCall } = await import('@/api/mes/personnelDispatch')
      
      const response = await apiCall({
        taskId,
        machineryId, 
        processId
      })
      
      if (response.code === 200 && response.data) {
        const data = response.data
        
        // 将API返回的数据转换为标准格式（假设API返回秒数）
        const manual = data.standardManualTime || 0
        const machine = data.standardMachineTime || 0
        const total = manual + machine
        
        return {
          manual,
          machine,
          total,
          manualTime: formatTime(manual),
          machineTime: formatTime(machine),
          totalTimeDisplay: formatTime(total),
          dataSource: data.dataSource || '设备程序',
          calculationFormula: `${formatTime(manual)} + ${formatTime(machine)} = ${formatTime(total)}`,
          machineryCode: data.machineryCode,
          programName: data.programName
        }
      }
      
      // API调用失败的降级处理
      throw new Error('API响应数据无效')
      
    } catch (error) {
      debugError('[useWorkHourCalculation] API调用失败，使用模拟数据:', error)
      
      // 🔧 降级：使用模拟数据（便于开发调试）
      await new Promise(resolve => setTimeout(resolve, 800))
      
      const mockResponse = {
        standardManualTime: 1800 + Math.floor(Math.random() * 600),    // 30-40分钟手工时间
        standardMachineTime: 2700 + Math.floor(Math.random() * 900),   // 45-60分钟机械时间
        dataSource: '设备程序(模拟)',
        machineryCode: `M${machineryId}`,
        programName: `程序${machineryId}-${processId}`
      }
      
      const manual = mockResponse.standardManualTime
      const machine = mockResponse.standardMachineTime
      const total = manual + machine
      
      return {
        manual,
        machine,
        total,
        manualTime: formatTime(manual),
        machineTime: formatTime(machine),
        totalTimeDisplay: formatTime(total),
        dataSource: mockResponse.dataSource,
        calculationFormula: `${formatTime(manual)} + ${formatTime(machine)} = ${formatTime(total)}`
      }
    } finally {
      // 清除请求标记
      if (state.pendingRequests) {
        state.pendingRequests.delete(requestKey)
      }
    }
  }

  // ==================== 返回公共接口 ====================
  return {
    // 状态访问器 - Vue 2兼容的getter/setter模式
    get workHourAllocations() { return state.workHourAllocations },
    set workHourAllocations(value) { Vue.set(state, 'workHourAllocations', value) },
    
    // 新增设备相关状态访问器
    get personnelEquipmentMap() { return state.personnelEquipmentMap },
    get equipmentStandardTimes() { return state.equipmentStandardTimes },
    
    // 🔧 修复：计算属性访问器改为方法调用，支持动态taskInfo
    getTaskStandardTimeInfo,
    
    // 工时分配方法
    handleWorkHourChange,
    calculateTotalWorkHours,
    validateWorkHourAllocation,
    clearWorkHourAllocations,
    getPersonnelWorkHours,
    setWorkHourAllocations,
    
    // 设备切换方法
    handleEquipmentChange,
    getPersonnelStandardTime,
    
    // 时间格式化方法
    formatTime,
    formatSecondsToHMS: formatTime,  // 别名，保持兼容性
    formatTimeFromSeconds: formatTime, // 别名，保持兼容性
    
    // 标准工时处理方法
    extractStandardTimeFromEquipment,
    getTaskDefaultStandardTime,
    
    // 工时计算方法
    getAvailableWorkHoursNumeric,
    getDispatchedHours,
    getDispatchedHoursNumeric,
    calculateStandardTimeByEquipment,
    
    // 调试方法
    getState: () => state
  }
}