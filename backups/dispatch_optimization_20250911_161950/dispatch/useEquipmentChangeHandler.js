/**
 * 设备变更处理Composable
 * @author: Claude Code Assistant
 * @created: 2025-09-01
 * @description: 统一处理PersonnelTable组件的设备变更核心逻辑
 * 
 * 主要功能:
 * - 设备切换核心逻辑
 * - 设备信息获取和验证
 * - 标准工时计算集成
 * - 状态管理和事件发送
 * - 错误处理和用户反馈
 * 
 * @version: v1.0
 */


// 调试开关 - 设为 false 关闭所有调试日志
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

export function useEquipmentChangeHandler() {

  /**
   * 处理设备切换核心逻辑
   * @param {Object} personnel 人员信息
   * @param {number} machineryId 设备ID
   * @param {Object} context 组件上下文
   */
  const handleEquipmentChange = async (personnel, machineryId, context) => {
    const {
      $set,
      $delete,
      $emit,
      $message,
      equipmentCalculatingMap,
      personnelEquipmentMap,
      personnelStandardTimeMap,
      calculateStandardTimeForPersonnel,
      getWorkstationEquipmentList,
      taskInfo
    } = context

    try {
      // 设置计算状态
      $set(equipmentCalculatingMap, personnel.personnelId, true)
      
      // 更新人员设备映射
      if (machineryId) {
        $set(personnelEquipmentMap, personnel.personnelId, machineryId)
        
        // 获取选中的设备信息
        const equipmentList = getWorkstationEquipmentList ? 
          getWorkstationEquipmentList(personnel.workstationId) : []
        const selectedEquipment = equipmentList.find(eq => eq.machineryId === machineryId)
        
        if (selectedEquipment) {
          // 更新人员对象的设备信息
          $set(personnel, 'machineryId', selectedEquipment.machineryId)
          $set(personnel, 'machineryName', selectedEquipment.machineryName)
          $set(personnel, 'machineryCode', selectedEquipment.machineryCode)
          
          console.log(`更新人员 ${personnel.personnelName} 的设备信息:`, {
            machineryId: selectedEquipment.machineryId,
            machineryName: selectedEquipment.machineryName,
            machineryCode: selectedEquipment.machineryCode
          })
          
          // 计算并更新标准工时
          await calculateStandardTimeForPersonnel(personnel, selectedEquipment)
        } else {
          debugWarn(`[useEquipmentChangeHandler] 未找到设备信息: ${machineryId}`)
        }
        
      } else {
        // 清空选择
        $delete(personnelEquipmentMap, personnel.personnelId)
        $delete(personnelStandardTimeMap, personnel.personnelId)
        
        // 同时清空人员对象上的设备相关字段
        if (personnel.machineryId !== undefined) {
          personnel.machineryId = null
        }
        if (personnel.machineryName !== undefined) {
          personnel.machineryName = null
        }
        if (personnel.machineryCode !== undefined) {
          personnel.machineryCode = null
        }
        if (personnel.equipmentId !== undefined) {
          personnel.equipmentId = null
        }
        if (personnel.selectedEquipmentId !== undefined) {
          personnel.selectedEquipmentId = null
        }
        if (personnel.dispatchInfo && personnel.dispatchInfo.equipmentId !== undefined) {
          personnel.dispatchInfo.equipmentId = null
        }
        
        // 如果存在dataManagement，也通过它清空设备数据
        const dataManagement = context.dataManagement || context.dataManager
        if (dataManagement && dataManagement.updatePersonnelData) {
          dataManagement.updatePersonnelData(personnel.personnelId, {
            equipmentId: null,
            machineryId: null
          })
          debugLog(`[useEquipmentChangeHandler] 已通过dataManagement清空人员${personnel.personnelName || personnel.userName}的设备数据`)
        }
        
        $set(equipmentCalculatingMap, personnel.personnelId, false)
        debugLog(`[useEquipmentChangeHandler] 已清空人员${personnel.personnelName || personnel.userName}的所有设备设置`)
        return
      }

      // 发送事件到父组件
      const eventData = {
        personnel: personnel,
        machineryId: machineryId,
        taskInfo: taskInfo,
        standardTime: personnelStandardTimeMap[personnel.personnelId]
      }
      
      $emit('equipment-change', eventData)
      
      // 清除计算状态
      setTimeout(() => {
        $set(equipmentCalculatingMap, personnel.personnelId, false)
      }, 500)
      
    } catch (error) {
      debugError('[useEquipmentChangeHandler] 设备切换失败:', error)
      $message?.error('设备切换失败，请重试')
      $set(equipmentCalculatingMap, personnel.personnelId, false)
    }
  }

  /**
   * 获取工位设备列表（统一处理逻辑）
   * @param {Object} personnel 人员信息
   * @param {Object} context 组件上下文
   * @returns {Array} 设备列表
   */
  const getWorkstationEquipmentList = (personnel, context) => {
    const { methods, dataManager, personnelEquipment, equipmentList, $forceUpdate } = context

    try {
      // 优先使用统一管理器
      if (methods?.getWorkstationEquipmentList) {
        return methods.getWorkstationEquipmentList(personnel.workstationId)
      }
      
      // 使用数据管理器
      if (dataManager?.getWorkstationEquipmentList) {
        return dataManager.getWorkstationEquipmentList(personnel.workstationId)
      }
      
      // 最后fallback到旧实现
      return personnelEquipment?.getWorkstationEquipmentList?.(
        personnel, 
        dataManager, 
        equipmentList, 
        $forceUpdate
      ) || []
    } catch (error) {
      debugError('[useEquipmentChangeHandler] 获取工位设备列表失败:', error)
      return []
    }
  }

  /**
   * 获取人员选择的设备ID
   * @param {Object} personnel 人员信息
   * @param {Object} context 组件上下文
   * @returns {number|null} 设备ID
   */
  const getPersonnelSelectedEquipment = (personnel, context) => {
    const { personnelEquipment, personnelEquipmentMap } = context

    try {
      if (personnelEquipment?.getPersonnelSelectedEquipment) {
        return personnelEquipment.getPersonnelSelectedEquipment(
          personnel, 
          personnelEquipmentMap, 
          false // 默认关闭详细调试日志
        )
      }
      
      // Fallback逻辑
      return personnelEquipmentMap[personnel.personnelId] || null
    } catch (error) {
      debugError('[useEquipmentChangeHandler] 获取人员选择设备失败:', error)
      return null
    }
  }

  /**
   * 创建设备上下文
   * @param {Object} baseContext 基础上下文
   * @returns {Object} 设备操作上下文
   */
  const createEquipmentContext = (baseContext) => {
    const {
      personnelEquipment,
      dataManager,
      equipmentList,
      $forceUpdate,
      $set,
      $delete,
      personnelEquipmentMap,
      personnelStandardTimeMap,
      equipmentCalculatingMap,
      calculateStandardTimeForPersonnel,
      $emit,
      $nextTick,
      taskInfo
    } = baseContext

    return {
      personnelEquipment,
      dataManager,
      equipmentList,
      $forceUpdate,
      $set,
      $delete,
      personnelEquipmentMap,
      personnelStandardTimeMap,
      equipmentCalculatingMap,
      calculateStandardTimeForPersonnel,
      $emit,
      $nextTick,
      taskInfo
    }
  }

  /**
   * 验证设备变更参数
   * @param {Object} personnel 人员信息
   * @param {number} machineryId 设备ID
   * @param {Object} context 组件上下文
   * @returns {Object} 验证结果
   */
  const validateEquipmentChangeParams = (personnel, machineryId, context) => {
    const validation = {
      valid: true,
      errors: []
    }

    if (!personnel || !personnel.personnelId) {
      validation.errors.push('人员信息无效')
      validation.valid = false
    }

    if (!personnel.workstationId) {
      validation.errors.push('人员缺少工位信息')
      validation.valid = false
    }

    const requiredContext = ['$set', '$emit', 'equipmentCalculatingMap', 'personnelEquipmentMap']
    requiredContext.forEach(key => {
      if (!context[key]) {
        validation.errors.push(`缺少必要的上下文: ${key}`)
        validation.valid = false
      }
    })

    return validation
  }

  /**
   * 批量设备变更处理
   * @param {Array} personnelList 人员列表
   * @param {Object} equipmentMapping 人员设备映射
   * @param {Object} context 组件上下文
   */
  const batchHandleEquipmentChange = async (personnelList, equipmentMapping, context) => {
    const { $nextTick } = context

    try {
      debugLog('[useEquipmentChangeHandler] 开始批量设备变更')

      for (const personnel of personnelList) {
        const machineryId = equipmentMapping[personnel.personnelId]
        if (machineryId) {
          await handleEquipmentChange(personnel, machineryId, context)
          // 添加小延迟避免并发问题
          await new Promise(resolve => setTimeout(resolve, 50))
        }
      }

      // 确保视图更新
      if ($nextTick) {
        await $nextTick()
      }

      debugLog('[useEquipmentChangeHandler] 批量设备变更完成')
    } catch (error) {
      debugError('[useEquipmentChangeHandler] 批量设备变更失败:', error)
      throw error
    }
  }

  return {
    // 核心设备变更方法
    handleEquipmentChange,
    getWorkstationEquipmentList,
    getPersonnelSelectedEquipment,
    
    // 上下文和工具方法
    createEquipmentContext,
    validateEquipmentChangeParams,
    batchHandleEquipmentChange
  }
}