/**
 * 数据访问器Composable
 * @author: Claude Code Assistant
 * @created: 2025-09-01
 * @description: 统一处理PersonnelTable组件的数据访问功能
 * 
 * 主要功能:
 * - 行数据访问
 * - 人员状态检查
 * - 派工信息获取
 * - 利用率计算
 * - 设备信息访问
 * - 选择状态检查
 * 
 * @version: v1.0
 */


// 调试开关 - 设为 false 关闭所有调试日志
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

export function useDataAccessors() {

  /**
   * 获取行键值
   * @param {Object} personnel 人员信息
   * @param {Number} index 行索引
   * @returns {String} 行键值
   */
  const getRowKey = (personnel, index) => {
    return personnel.personnelId || `row-${index}`
  }

  /**
   * 检查人员是否被选中
   * @param {Object} personnel 人员信息
   * @param {Object} context 组件上下文
   * @returns {Boolean} 是否被选中
   */
  const isPersonnelSelected = (personnel, context) => {
    const { methods } = context
    
    try {
      if (methods?.isPersonnelSelected) {
        return methods.isPersonnelSelected(personnel)
      }
      
      // Fallback逻辑：检查selectedPersonnelIds
      const selectedIds = context.selectedPersonnelIds || []
      return selectedIds.includes(personnel.personnelId)
    } catch (error) {
      debugError('[useDataAccessors] 检查人员选中状态失败:', error)
      return false
    }
  }

  /**
   * 检查是否正在计算
   * @param {Object} personnel 人员信息
   * @param {Object} context 组件上下文
   * @returns {Boolean} 是否正在计算
   */
  const isCalculating = (personnel, context) => {
    const { calculatingPersonnel } = context
    
    try {
      if (calculatingPersonnel && calculatingPersonnel.has) {
        return calculatingPersonnel.has(personnel.personnelId)
      }
      
      // Fallback逻辑：检查计算状态映射
      const calculatingMap = context.equipmentCalculatingMap || {}
      return calculatingMap[personnel.personnelId] || false
    } catch (error) {
      debugError('[useDataAccessors] 检查计算状态失败:', error)
      return false
    }
  }

  /**
   * 检查是否有时间冲突
   * @param {Object} personnel 人员信息
   * @returns {Boolean} 是否有时间冲突
   */
  const hasTimeConflict = (personnel) => {
    try {
      // 实现时间冲突检测逻辑
      return personnel.hasTimeConflict || false
    } catch (error) {
      debugError('[useDataAccessors] 检查时间冲突失败:', error)
      return false
    }
  }

  /**
   * 获取派工信息
   * @param {Object} personnel 人员信息
   * @param {Object} context 组件上下文
   * @returns {Object} 派工信息
   */
  const getDispatchInfo = (personnel, context) => {
    const { methods, dataManager, taskInfo } = context
    
    try {
      if (methods?.getDispatchInfo) {
        const currentTaskInfo = dataManager?.taskInfo || taskInfo
        return methods.getDispatchInfo(personnel, currentTaskInfo) || {}
      }
      
      // Fallback逻辑：返回基本派工信息
      return {
        personnelId: personnel.personnelId,
        personnelName: personnel.personnelName,
        workstationId: personnel.workstationId,
        taskId: taskInfo?.taskId || null
      }
    } catch (error) {
      debugError('[useDataAccessors] 获取派工信息失败:', error)
      return {}
    }
  }

  /**
   * 获取利用率
   * @param {Object} personnel 人员信息
   * @param {Object} context 组件上下文
   * @returns {String} 利用率百分比
   */
  const getUtilizationRate = (personnel, context) => {
    const { personnelUtilization } = context
    
    try {
      if (personnelUtilization?.getUtilizationRate) {
        return personnelUtilization.getUtilizationRate(personnel)
      }
      
      // Fallback逻辑：基本利用率计算
      if (personnel.totalWorkHours && personnel.availableWorkHours) {
        const total = parseFloat(personnel.totalWorkHours) || 0
        const available = parseFloat(personnel.availableWorkHours) || 0
        if (available > 0) {
          return Math.min(100, (total / available * 100)).toFixed(1) + '%'
        }
      }
      
      return '0.0%'
    } catch (error) {
      debugError('[useDataAccessors] 获取利用率失败:', error)
      return '0.0%'
    }
  }

  /**
   * 获取利用率样式类
   * @param {Object} personnel 人员信息
   * @param {Object} context 组件上下文
   * @returns {String} CSS样式类名
   */
  const getUtilizationRateClass = (personnel, context) => {
    const { personnelUtilization } = context
    
    try {
      if (personnelUtilization?.getUtilizationRateClass) {
        return personnelUtilization.getUtilizationRateClass(personnel)
      }
      
      // Fallback逻辑：基于利用率返回样式类
      const rate = parseFloat(getUtilizationRate(personnel, context))
      if (rate >= 90) return 'high-utilization'
      if (rate >= 70) return 'medium-utilization'
      if (rate >= 50) return 'low-utilization'
      return 'very-low-utilization'
    } catch (error) {
      debugError('[useDataAccessors] 获取利用率样式类失败:', error)
      return ''
    }
  }

  /**
   * 检查人员是否可选择
   * @param {Object} row 人员行数据
   * @param {Object} context 组件上下文
   * @returns {Boolean} 是否可选择
   */
  const checkSelectable = (row, context) => {
    const { methods } = context
    
    try {
      if (methods?.checkSelectable) {
        return methods.checkSelectable(row)
      }
      
      // Fallback逻辑：已派工的人员不可选，且必须有排班和可用工时
      return !row.dispatchId && 
             row.hasSchedule && 
             row.availableWorkHours && 
             row.availableWorkHours !== '00:00:00'
    } catch (error) {
      debugError('[useDataAccessors] 检查人员可选择性失败:', error)
      return false
    }
  }

  /**
   * 获取工位设备列表
   * @param {Object} personnel 人员信息
   * @param {Object} context 组件上下文
   * @returns {Array} 设备列表
   */
  const getWorkstationEquipmentList = (personnel, context) => {
    const { dataManager, personnelEquipment, equipmentList, $forceUpdate } = context
    
    try {
      // 优先使用dataManager
      if (dataManager?.getWorkstationEquipmentList) {
        const list = dataManager.getWorkstationEquipmentList(personnel.workstationId)
        if (list && list.length > 0) {
          return list
        }
      }
      
      // 使用personnelEquipment Composable
      if (personnelEquipment?.getWorkstationEquipmentList) {
        return personnelEquipment.getWorkstationEquipmentList(
          personnel, 
          dataManager, 
          equipmentList, 
          $forceUpdate
        ) || []
      }
      
      // Fallback到基础equipmentList
      return equipmentList?.filter(eq => eq.workstationId === personnel.workstationId) || []
    } catch (error) {
      debugError('[useDataAccessors] 获取工位设备列表失败:', error)
      return []
    }
  }

  /**
   * 获取人员已选设备
   * @param {Object} personnel 人员信息
   * @param {Object} context 组件上下文
   * @returns {Object|null} 已选设备信息
   */
  const getPersonnelSelectedEquipment = (personnel, context) => {
    const { dataManager, personnelEquipment, personnelEquipmentMap } = context
    
    try {
      // 优先使用dataManager
      if (dataManager?.getPersonnelSelectedEquipment) {
        const equipment = dataManager.getPersonnelSelectedEquipment(personnel.personnelId)
        if (equipment) {
          return equipment
        }
      }
      
      // 使用personnelEquipment Composable
      if (personnelEquipment?.getPersonnelSelectedEquipment) {
        return personnelEquipment.getPersonnelSelectedEquipment(personnel, dataManager)
      }
      
      // Fallback逻辑：根据personnelEquipmentMap查找
      const selectedId = personnelEquipmentMap?.[personnel.personnelId]
      if (selectedId) {
        const equipmentList = getWorkstationEquipmentList(personnel, context)
        return equipmentList.find(eq => eq.machineryId === selectedId) || null
      }
      
      return null
    } catch (error) {
      debugError('[useDataAccessors] 获取人员已选设备失败:', error)
      return null
    }
  }

  /**
   * 获取人员动态标准工时显示
   * @param {Object} personnel 人员信息
   * @param {Object} context 组件上下文
   * @returns {String} 标准工时显示
   */
  const getPersonnelDynamicStandardTime = (personnel, context) => {
    const { standardTimeCalculation, personnelEquipmentMap, personnelStandardTimeMap, equipmentCalculatingMap } = context
    
    try {
      if (standardTimeCalculation?.getPersonnelDynamicStandardTime) {
        return standardTimeCalculation.getPersonnelDynamicStandardTime(
          personnel, 
          personnelEquipmentMap, 
          personnelStandardTimeMap, 
          equipmentCalculatingMap
        )
      }
      
      // Fallback逻辑
      const selectedEquipment = personnelEquipmentMap?.[personnel.personnelId]
      if (!selectedEquipment) return '00:00:00'
      
      const standardTime = personnelStandardTimeMap?.[personnel.personnelId]
      if (standardTime && standardTime.total > 0) {
        const hours = Math.floor(standardTime.total / 3600)
        const minutes = Math.floor((standardTime.total % 3600) / 60)
        const seconds = standardTime.total % 60
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
      }
      
      return equipmentCalculatingMap?.[personnel.personnelId] ? '计算中...' : '00:00:00'
    } catch (error) {
      debugError('[useDataAccessors] 获取人员动态标准工时失败:', error)
      return '00:00:00'
    }
  }

  /**
   * 创建完整的数据访问器
   * @param {Object} context 组件上下文
   * @returns {Object} 数据访问器对象
   */
  const createDataAccessors = (context) => {
    return {
      getRowKey: (personnel, index) => getRowKey(personnel, index),
      isPersonnelSelected: (personnel) => isPersonnelSelected(personnel, context),
      isCalculating: (personnel) => isCalculating(personnel, context),
      hasTimeConflict: (personnel) => hasTimeConflict(personnel),
      getDispatchInfo: (personnel) => getDispatchInfo(personnel, context),
      getUtilizationRate: (personnel) => getUtilizationRate(personnel, context),
      getUtilizationRateClass: (personnel) => getUtilizationRateClass(personnel, context),
      checkSelectable: (row) => checkSelectable(row, context),
      getWorkstationEquipmentList: (personnel) => getWorkstationEquipmentList(personnel, context),
      getPersonnelSelectedEquipment: (personnel) => getPersonnelSelectedEquipment(personnel, context),
      getPersonnelDynamicStandardTime: (personnel) => getPersonnelDynamicStandardTime(personnel, context)
    }
  }

  /**
   * 验证数据访问器配置
   * @param {Object} context 组件上下文
   * @returns {Object} 验证结果
   */
  const validateDataAccessors = (context) => {
    const validation = {
      valid: true,
      errors: [],
      warnings: []
    }

    // 检查必要的上下文
    const requiredContext = []
    const optionalContext = [
      'methods', 'calculatingPersonnel', 'selectedPersonnelIds', 
      'dataManager', 'taskInfo', 'personnelUtilization', 
      'personnelEquipment', 'equipmentList', 'personnelEquipmentMap',
      'standardTimeCalculation', 'personnelStandardTimeMap', 'equipmentCalculatingMap'
    ]

    requiredContext.forEach(key => {
      if (!context[key]) {
        validation.errors.push(`缺少必要的上下文: ${key}`)
        validation.valid = false
      }
    })

    optionalContext.forEach(key => {
      if (!context[key]) {
        validation.warnings.push(`缺少可选上下文: ${key}`)
      }
    })

    return validation
  }

  return {
    // 核心数据访问方法
    getRowKey,
    isPersonnelSelected,
    isCalculating,
    hasTimeConflict,
    getDispatchInfo,
    getUtilizationRate,
    getUtilizationRateClass,
    checkSelectable,
    getWorkstationEquipmentList,
    getPersonnelSelectedEquipment,
    getPersonnelDynamicStandardTime,
    
    // 工厂方法
    createDataAccessors,
    
    // 工具方法
    validateDataAccessors
  }
}