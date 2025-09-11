/**
 * 派工数据验证 Composable
 * 提供统一的数据验证逻辑和规则
 * @author Claude Code
 * @date 2025-08-30
 */

/**
 * 派工数据验证钩子函数
 */
export function useDispatchValidation() {
  
  /**
   * 基础数据验证
   * @param {Object} validationData - 待验证数据
   * @param {Array} validationData.selectedPersonnelList - 选中的人员列表
   * @param {Object} validationData.dispatchForm - 派工表单数据
   * @param {Object} validationData.taskInfo - 任务信息
   * @returns {Object} 验证结果
   */
  const validateBasicData = (validationData) => {
    const { selectedPersonnelList, dispatchForm, taskInfo } = validationData
    
    // 人员选择验证
    if (!selectedPersonnelList || selectedPersonnelList.length === 0) {
      return { 
        isValid: false, 
        code: 'PERSONNEL_REQUIRED',
        message: '请至少选择一个执行人员',
        field: 'selectedPersonnelList'
      }
    }
    
    // 时间范围验证
    if (!dispatchForm.executeTimeRange || dispatchForm.executeTimeRange.length !== 2) {
      return { 
        isValid: false, 
        code: 'TIME_RANGE_REQUIRED',
        message: '请设置完整的执行时间范围',
        field: 'executeTimeRange'
      }
    }
    
    // 任务信息验证
    if (!taskInfo || !taskInfo.taskId) {
      return { 
        isValid: false, 
        code: 'TASK_INFO_REQUIRED',
        message: '任务信息不完整，无法执行派工',
        field: 'taskInfo'
      }
    }
    
    return { 
      isValid: true, 
      code: 'BASIC_VALIDATION_SUCCESS',
      message: '基础数据验证通过' 
    }
  }
  
  /**
   * 业务逻辑验证
   * @param {Object} validationData - 待验证数据
   * @returns {Object} 验证结果
   */
  const validateBusinessLogic = (validationData) => {
    const { selectedPersonnelList, dispatchForm, taskInfo } = validationData
    
    // 时间逻辑验证
    const timeValidation = validateTimeLogic(dispatchForm.executeTimeRange)
    if (!timeValidation.isValid) {
      return timeValidation
    }
    
    // 人员有效性验证
    const personnelValidation = validatePersonnelData(selectedPersonnelList)
    if (!personnelValidation.isValid) {
      return personnelValidation
    }
    
    // 派工模式验证
    const modeValidation = validateDispatchMode(dispatchForm.dispatchMode)
    if (!modeValidation.isValid) {
      return modeValidation
    }
    
    return { 
      isValid: true, 
      code: 'BUSINESS_VALIDATION_SUCCESS',
      message: '业务逻辑验证通过' 
    }
  }
  
  /**
   * 时间逻辑验证
   * @param {Array} executeTimeRange - 时间范围数组
   * @returns {Object} 验证结果
   */
  const validateTimeLogic = (executeTimeRange) => {
    if (!executeTimeRange || executeTimeRange.length !== 2) {
      return { 
        isValid: false, 
        code: 'INVALID_TIME_RANGE',
        message: '执行时间范围格式不正确',
        field: 'executeTimeRange'
      }
    }
    
    const startTime = new Date(executeTimeRange[0])
    const endTime = new Date(executeTimeRange[1])
    const now = new Date()
    
    // 时间有效性检查
    if (isNaN(startTime.getTime()) || isNaN(endTime.getTime())) {
      return { 
        isValid: false, 
        code: 'INVALID_TIME_FORMAT',
        message: '时间格式不正确，请重新选择',
        field: 'executeTimeRange'
      }
    }
    
    // 开始时间必须早于结束时间
    if (startTime >= endTime) {
      return { 
        isValid: false, 
        code: 'INVALID_TIME_ORDER',
        message: '执行开始时间必须早于结束时间',
        field: 'executeTimeRange'
      }
    }
    
    // 结束时间不能是过去时间（允许1分钟的误差）
    const oneMinuteAgo = new Date(now.getTime() - 60 * 1000)
    if (endTime <= oneMinuteAgo) {
      return { 
        isValid: false, 
        code: 'END_TIME_IN_PAST',
        message: '执行结束时间不能早于当前时间',
        field: 'executeTimeRange'
      }
    }
    
    // 检查时间跨度是否合理（不能超过30天）
    const maxDuration = 30 * 24 * 60 * 60 * 1000 // 30天
    if (endTime.getTime() - startTime.getTime() > maxDuration) {
      return { 
        isValid: false, 
        code: 'TIME_SPAN_TOO_LONG',
        message: '执行时间跨度不能超过30天',
        field: 'executeTimeRange'
      }
    }
    
    return { isValid: true, code: 'TIME_VALIDATION_SUCCESS' }
  }
  
  /**
   * 人员数据验证
   * @param {Array} selectedPersonnelList - 选中的人员列表
   * @returns {Object} 验证结果
   */
  const validatePersonnelData = (selectedPersonnelList) => {
    if (!Array.isArray(selectedPersonnelList) || selectedPersonnelList.length === 0) {
      return { 
        isValid: false, 
        code: 'NO_PERSONNEL_SELECTED',
        message: '未选择执行人员',
        field: 'selectedPersonnelList'
      }
    }
    
    // 检查人员数据完整性
    const invalidPersonnel = []
    const duplicatePersonnel = new Set()
    const personnelIds = new Set()
    
    selectedPersonnelList.forEach((person, index) => {
      // 必填字段检查
      if (!person.personnelId || !person.personnelName) {
        invalidPersonnel.push({
          index,
          reason: '人员ID或姓名缺失',
          data: person
        })
      }
      
      // 重复人员检查
      if (personnelIds.has(person.personnelId)) {
        duplicatePersonnel.add(person.personnelName || person.personnelId)
      } else {
        personnelIds.add(person.personnelId)
      }
    })
    
    if (invalidPersonnel.length > 0) {
      return { 
        isValid: false, 
        code: 'INVALID_PERSONNEL_DATA',
        message: `存在无效的人员数据，共${invalidPersonnel.length}项`,
        field: 'selectedPersonnelList',
        details: invalidPersonnel
      }
    }
    
    if (duplicatePersonnel.size > 0) {
      return { 
        isValid: false, 
        code: 'DUPLICATE_PERSONNEL',
        message: `存在重复选择的人员: ${Array.from(duplicatePersonnel).join(', ')}`,
        field: 'selectedPersonnelList',
        details: Array.from(duplicatePersonnel)
      }
    }
    
    return { isValid: true, code: 'PERSONNEL_VALIDATION_SUCCESS' }
  }
  
  /**
   * 派工模式验证
   * @param {String} dispatchMode - 派工模式
   * @returns {Object} 验证结果
   */
  const validateDispatchMode = (dispatchMode) => {
    const validModes = ['1', '2', '3', 'SINGLE', 'PARALLEL', 'SEQUENCE'] // 支持数字和英文模式
    
    if (!dispatchMode) {
      return { 
        isValid: false, 
        code: 'DISPATCH_MODE_REQUIRED',
        message: '请选择派工执行模式',
        field: 'dispatchMode'
      }
    }
    
    if (!validModes.includes(dispatchMode)) {
      return { 
        isValid: false, 
        code: 'INVALID_DISPATCH_MODE',
        message: '无效的派工执行模式',
        field: 'dispatchMode'
      }
    }
    
    return { isValid: true, code: 'DISPATCH_MODE_VALIDATION_SUCCESS' }
  }
  
  /**
   * 数据一致性验证
   * @param {Object} validationData - 待验证数据
   * @returns {Object} 验证结果
   */
  const validateDataConsistency = (validationData) => {
    const { taskInfo } = validationData
    
    // 任务信息完整性检查
    const requiredTaskFields = [
      { field: 'taskId', name: '任务ID' },
      { field: 'taskCode', name: '任务编码' },
      { field: 'workorderCode', name: '工单编码' }
    ]
    
    const missingFields = []
    requiredTaskFields.forEach(({ field, name }) => {
      if (!taskInfo[field] || taskInfo[field].toString().trim() === '') {
        missingFields.push(name)
      }
    })
    
    if (missingFields.length > 0) {
      return { 
        isValid: false, 
        code: 'MISSING_TASK_FIELDS',
        message: `任务信息缺失必要字段: ${missingFields.join(', ')}`,
        field: 'taskInfo',
        details: missingFields
      }
    }
    
    // 任务状态检查（如果有状态字段的话）
    if (taskInfo.taskStatus && !isValidTaskStatus(taskInfo.taskStatus)) {
      return { 
        isValid: false, 
        code: 'INVALID_TASK_STATUS',
        message: '当前任务状态不允许执行派工操作',
        field: 'taskStatus'
      }
    }
    
    return { 
      isValid: true, 
      code: 'CONSISTENCY_VALIDATION_SUCCESS',
      message: '数据一致性验证通过' 
    }
  }
  
  /**
   * 检查任务状态是否有效
   * @param {String} taskStatus - 任务状态
   * @returns {Boolean} 是否有效
   */
  const isValidTaskStatus = (taskStatus) => {
    const validStatuses = ['CREATED', 'READY', 'PENDING'] // 允许派工的状态
    return validStatuses.includes(taskStatus)
  }
  
  /**
   * 最终数据完整性检查
   * @param {Object} dispatchData - 构建好的派工数据
   * @returns {Object} 验证结果
   */
  const performFinalDataCheck = (dispatchData) => {
    try {
      // JSON序列化测试
      const jsonString = JSON.stringify(dispatchData)
      if (!jsonString || jsonString === '{}' || jsonString === 'null') {
        return { 
          isValid: false, 
          code: 'JSON_SERIALIZATION_FAILED',
          message: '数据序列化失败'
        }
      }
      
      // 数据大小检查（限制在2MB以内）
      const dataSizeInBytes = new Blob([jsonString]).size
      const maxSize = 2 * 1024 * 1024 // 2MB
      
      if (dataSizeInBytes > maxSize) {
        return { 
          isValid: false, 
          code: 'DATA_SIZE_TOO_LARGE',
          message: '数据包过大，请减少选择的人员数量或简化备注内容',
          details: { 
            currentSize: Math.round(dataSizeInBytes / 1024) + 'KB',
            maxSize: Math.round(maxSize / 1024) + 'KB'
          }
        }
      }
      
      // 关键字段最终验证
      const criticalFields = [
        'taskInfo.taskId',
        'executionPersonnel',
        'dispatchConfig.executeStartTime',
        'dispatchConfig.executeEndTime'
      ]
      
      const missingCriticalFields = []
      criticalFields.forEach(fieldPath => {
        const value = getNestedValue(dispatchData, fieldPath)
        if (value === undefined || value === null || 
            (Array.isArray(value) && value.length === 0)) {
          missingCriticalFields.push(fieldPath)
        }
      })
      
      if (missingCriticalFields.length > 0) {
        return { 
          isValid: false, 
          code: 'MISSING_CRITICAL_FIELDS',
          message: '关键数据字段缺失',
          details: missingCriticalFields
        }
      }
      
      return { 
        isValid: true, 
        code: 'FINAL_CHECK_SUCCESS',
        message: '最终数据检查通过',
        details: {
          dataSize: Math.round(dataSizeInBytes / 1024) + 'KB',
          personnelCount: dispatchData.executionPersonnel?.length || 0
        }
      }
      
    } catch (error) {
      return { 
        isValid: false, 
        code: 'FINAL_CHECK_ERROR',
        message: `数据检查异常: ${error.message}`,
        error: error
      }
    }
  }
  
  /**
   * 获取嵌套对象的值
   * @param {Object} obj - 目标对象
   * @param {String} path - 属性路径，如 'taskInfo.taskId'
   * @returns {*} 属性值
   */
  const getNestedValue = (obj, path) => {
    return path.split('.').reduce((current, key) => {
      return current && current[key] !== undefined ? current[key] : undefined
    }, obj)
  }
  
  /**
   * 综合验证函数 - 执行所有验证步骤
   * @param {Object} validationData - 完整的验证数据
   * @returns {Object} 综合验证结果
   */
  const performCompleteValidation = (validationData) => {
    console.log('开始执行综合数据验证...')
    
    // 第一步：基础数据验证
    const basicResult = validateBasicData(validationData)
    if (!basicResult.isValid) {
      console.warn('基础数据验证失败:', basicResult)
      return { ...basicResult, step: 'basic' }
    }
    
    // 第二步：业务逻辑验证
    const businessResult = validateBusinessLogic(validationData)
    if (!businessResult.isValid) {
      console.warn('业务逻辑验证失败:', businessResult)
      return { ...businessResult, step: 'business' }
    }
    
    // 第三步：数据一致性验证
    const consistencyResult = validateDataConsistency(validationData)
    if (!consistencyResult.isValid) {
      console.warn('数据一致性验证失败:', consistencyResult)
      return { ...consistencyResult, step: 'consistency' }
    }
    
    console.log('综合数据验证全部通过')
    return { 
      isValid: true, 
      code: 'COMPLETE_VALIDATION_SUCCESS',
      message: '所有验证步骤均通过',
      step: 'complete'
    }
  }
  
  return {
    // 分步验证函数
    validateBasicData,
    validateBusinessLogic,
    validateDataConsistency,
    performFinalDataCheck,
    
    // 子验证函数
    validateTimeLogic,
    validatePersonnelData,
    validateDispatchMode,
    
    // 综合验证函数
    performCompleteValidation,
    
    // 工具函数
    getNestedValue,
    isValidTaskStatus
  }
}