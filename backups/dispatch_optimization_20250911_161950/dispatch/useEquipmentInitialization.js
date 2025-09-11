/**
 * 设备初始化Composable
 * @author: Claude Code Assistant
 * @created: 2025-09-01
 * @description: 统一处理人员设备初始化相关功能
 * 
 * 主要功能:
 * - 检查设备数据加载状态
 * - 等待设备数据完全加载
 * - 批量初始化人员设备数据
 * - 为人员设置默认设备选择
 * - 设备数据完整性验证
 * 
 * @version: v1.0
 */

// 调试开关 - 设为 false 关闭所有调试日志
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

export function useEquipmentInitialization() {

  /**
   * 等待设备数据加载完成
   * @param {Function} checkAllWorkstationsHaveEquipment 检查函数
   * @param {Object} options 配置选项
   * @returns {Promise<boolean>} 是否加载成功
   */
  const waitForEquipmentData = async (checkAllWorkstationsHaveEquipment, options = {}) => {
    const {
      maxWaitTime = 3000,  // 3秒超时
      checkInterval = 100  // 100ms检查一次
    } = options
    
    let waitedTime = 0

    while (waitedTime < maxWaitTime) {
      try {
        if (await checkAllWorkstationsHaveEquipment()) {
          debugLog('[useEquipmentInitialization] 设备数据加载完成')
          return true
        }
      } catch (error) {
        debugError('[useEquipmentInitialization] 设备数据检查失败:', error)
      }
      
      await new Promise(resolve => setTimeout(resolve, checkInterval))
      waitedTime += checkInterval
    }

    debugWarn('[useEquipmentInitialization] 设备数据加载超时')
    return false
  }

  /**
   * 检查所有工位是否都有设备数据
   * @param {Array} personnelList 人员列表
   * @param {Object} context 上下文对象
   * @returns {Promise<boolean>} 是否所有工位都有设备
   */
  const checkAllWorkstationsHaveEquipment = async (personnelList, context) => {
    const {
      personnelEquipment,
      dataManager,
      equipmentList,
      $forceUpdate
    } = context
    
    const workstationIds = [...new Set(
      personnelList
        .map(p => p.workstationId)
        .filter(id => id && id > 0)
    )]

    if (workstationIds.length === 0) return true

    for (const workstationId of workstationIds) {
      try {
        const mockPersonnel = { workstationId, personnelName: `工位${workstationId}` }
        
        // 获取设备列表
        const equipmentListForWorkstation = dataManager?.getWorkstationEquipmentList(workstationId) ||
                         personnelEquipment?.getWorkstationEquipmentList?.(
                           mockPersonnel, 
                           dataManager, 
                           equipmentList, 
                           $forceUpdate
                         ) || []
                         
        if (!equipmentListForWorkstation || equipmentListForWorkstation.length === 0) {
          return false
        }
      } catch (error) {
        debugError(`[useEquipmentInitialization] 检查工位${workstationId}设备数据失败:`, error)
        return false
      }
    }

    return true
  }

  /**
   * 为单个人员设置默认设备选择
   * @param {Object} personnel 人员信息
   * @param {Object} context 上下文对象
   * @returns {Promise<boolean>} 是否设置成功
   */
  const setDefaultEquipmentSelection = async (personnel, context) => {
    const {
      dataManager,
      personnelEquipment,
      equipmentList,
      $forceUpdate,
      $set,
      personnelEquipmentMap,
      personnelStandardTimeMap,
      calculateStandardTimeForPersonnel,
      $emit,
      taskInfo
    } = context
    
    try {
      // 获取设备列表
      const workstationEquipmentList = dataManager?.getWorkstationEquipmentList(personnel.workstationId) ||
                       personnelEquipment?.getWorkstationEquipmentList?.(
                         personnel, 
                         dataManager, 
                         equipmentList, 
                         $forceUpdate
                       ) || []
      
      if (workstationEquipmentList && workstationEquipmentList.length > 0) {
        const defaultEquipment = workstationEquipmentList[0]
        const machineryId = Number(defaultEquipment.machineryId)
        
        // 设置默认设备
        if ($set && personnelEquipmentMap) {
          $set(personnelEquipmentMap, personnel.personnelId, machineryId)
        }
        
        // 立即计算并设置标准工时
        await calculateStandardTimeForPersonnel(personnel, defaultEquipment)
        
        // 触发设备变更事件（保持兼容）
        if ($emit && typeof $emit === 'function') {
          $emit('equipment-change', {
          personnel: personnel,
          machineryId: machineryId,
          taskInfo: dataManager?.taskInfo || taskInfo,
          standardTime: personnelStandardTimeMap[personnel.personnelId],
          isInitialization: true
          })
        }
        
        debugLog(`[useEquipmentInitialization] 为 ${personnel.personnelName} 设置默认设备: ${defaultEquipment.machineryName}`)
        return true
      } else {
        debugWarn(`[useEquipmentInitialization] 工位${personnel.workstationId}没有可用设备`)
        return false
      }
    } catch (error) {
      debugError(`[useEquipmentInitialization] 设置默认设备失败 (${personnel.personnelName}):`, error)
      return false
    }
  }

  /**
   * 批量初始化设备数据
   * @param {Array} personnelList 人员列表
   * @param {Object} context 上下文对象
   * @returns {Promise<void>}
   */
  const initializeEquipmentData = async (personnelList, context) => {
    const {
      personnelEquipmentMap,
      personnelStandardTimeMap,
      dataManager,
      calculateStandardTimeForPersonnel,
      $nextTick,
      $forceUpdate
    } = context
    
    debugLog('[useEquipmentInitialization] 开始批量初始化设备数据')
    
    try {
      // 等待下一个tick确保DOM更新完成
      if ($nextTick && typeof $nextTick === 'function') {
        await $nextTick()
      }
      
      // 为所有人员设置默认设备选择
      for (const personnel of personnelList) {
        if (!personnelEquipmentMap[personnel.personnelId] && personnel.workstationId) {
          await setDefaultEquipmentSelection(personnel, context)
        } else {
          // 如果已有设备选择，确保标准工时也已计算
          const selectedEquipmentId = personnelEquipmentMap[personnel.personnelId]
          if (selectedEquipmentId && !personnelStandardTimeMap[personnel.personnelId]) {
            const equipmentListForWorkstation = dataManager?.getWorkstationEquipmentList(personnel.workstationId) || []
            const selectedEquipment = equipmentListForWorkstation.find(eq => eq.machineryId === selectedEquipmentId)
            if (selectedEquipment) {
              await calculateStandardTimeForPersonnel(personnel, selectedEquipment)
            }
          }
        }
      }
      
      // 强制更新组件以确保界面刷新
      if ($forceUpdate && typeof $forceUpdate === 'function') {
        $forceUpdate()
      }
      
      debugLog('[useEquipmentInitialization] 设备数据批量初始化完成')
    } catch (error) {
      debugError('[useEquipmentInitialization] 设备初始化失败:', error)
      throw error
    }
  }

  /**
   * 初始化设备数据（如果需要）
   * @param {Array} personnelList 人员列表
   * @param {Object} context 上下文对象
   * @returns {Promise<void>}
   */
  const initializeEquipmentIfNeeded = async (personnelList, context) => {
    if (!personnelList || personnelList.length === 0) {
      return
    }

    debugLog('[useEquipmentInitialization] 开始初始化设备选择')
    
    try {
      // 等待设备数据加载完成
      const checkFn = () => checkAllWorkstationsHaveEquipment(personnelList, context)
      await waitForEquipmentData(checkFn)
      
      // 批量初始化设备数据
      await initializeEquipmentData(personnelList, context)
      
      debugLog('[useEquipmentInitialization] 设备初始化完成')
    } catch (error) {
      debugError('[useEquipmentInitialization] 设备初始化失败:', error)
      throw error
    }
  }

  /**
   * 验证人员设备配置完整性
   * @param {Array} personnelList 人员列表
   * @param {Object} personnelEquipmentMap 人员设备映射
   * @param {Object} personnelStandardTimeMap 人员标准工时映射
   * @returns {Object} 验证结果
   */
  const validateEquipmentConfiguration = (personnelList, personnelEquipmentMap, personnelStandardTimeMap) => {
    const validation = {
      valid: true,
      errors: [],
      warnings: [],
      statistics: {
        totalPersonnel: personnelList.length,
        configuredEquipment: 0,
        calculatedStandardTime: 0,
        missingEquipment: 0,
        missingStandardTime: 0
      }
    }

    personnelList.forEach(personnel => {
      const hasEquipment = personnelEquipmentMap[personnel.personnelId]
      const hasStandardTime = personnelStandardTimeMap[personnel.personnelId]

      if (hasEquipment) {
        validation.statistics.configuredEquipment++
      } else {
        validation.statistics.missingEquipment++
        validation.warnings.push(`人员 ${personnel.personnelName} 未配置设备`)
      }

      if (hasStandardTime) {
        validation.statistics.calculatedStandardTime++
      } else {
        validation.statistics.missingStandardTime++
        if (hasEquipment) {
          validation.warnings.push(`人员 ${personnel.personnelName} 已配置设备但未计算标准工时`)
        }
      }

      if (!personnel.workstationId) {
        validation.errors.push(`人员 ${personnel.personnelName} 缺少工位信息`)
        validation.valid = false
      }
    })

    return validation
  }

  /**
   * 清理设备初始化状态
   * @param {Object} context 上下文对象
   */
  const cleanupEquipmentInitialization = (context) => {
    const { personnelEquipmentMap, personnelStandardTimeMap, equipmentCalculatingMap, $delete } = context
    
    if (!$delete) return
    
    // 清理所有映射数据
    Object.keys(personnelEquipmentMap).forEach(personnelId => {
      $delete(personnelEquipmentMap, personnelId)
    })
    
    Object.keys(personnelStandardTimeMap).forEach(personnelId => {
      $delete(personnelStandardTimeMap, personnelId)
    })
    
    Object.keys(equipmentCalculatingMap).forEach(personnelId => {
      $delete(equipmentCalculatingMap, personnelId)
    })
    
    debugLog('[useEquipmentInitialization] 设备初始化状态已清理')
  }

  return {
    // 核心初始化方法
    initializeEquipmentIfNeeded,
    initializeEquipmentData,
    setDefaultEquipmentSelection,
    
    // 数据检查方法
    waitForEquipmentData,
    checkAllWorkstationsHaveEquipment,
    
    // 验证和工具方法
    validateEquipmentConfiguration,
    cleanupEquipmentInitialization
  }
}