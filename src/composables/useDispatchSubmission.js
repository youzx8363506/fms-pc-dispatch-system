/**
 * 派工数据提交 Composable
 * 提供统一的数据构建、提交和响应处理逻辑
 * @author Claude Code
 * @date 2025-08-30
 */

import { ref, reactive } from 'vue'

/**
 * 派工数据提交钩子函数
 */
export function useDispatchSubmission() {
  // 提交状态管理
  const submissionState = reactive({
    isSubmitting: false,
    submitCount: 0,
    lastSubmitTime: null,
    retryCount: 0,
    maxRetries: 3
  })
  
  // 提交历史记录
  const submissionHistory = ref([])
  
  /**
   * 构建标准化派工数据
   * @param {Object} formData - 表单数据
   * @param {Object} formData.taskInfo - 任务信息
   * @param {Object} formData.dispatchForm - 派工表单
   * @param {Array} formData.selectedPersonnelList - 选中人员列表
   * @returns {Object} 标准化的派工数据
   */
  const buildStandardDispatchData = (formData) => {
    const { taskInfo, dispatchForm, selectedPersonnelList } = formData
    const currentTime = new Date().toISOString()
    const requestId = generateRequestId()
    
    console.log('开始构建标准化派工数据...')
    
    const standardData = {
      // 请求标识信息
      requestId,
      requestTime: currentTime,
      dataVersion: 'v1.2',
      
      // 任务基础信息
      taskInfo: buildTaskInfo(taskInfo),
      
      // 派工配置参数
      dispatchConfig: buildDispatchConfig(dispatchForm),
      
      // 执行人员信息
      executionPersonnel: buildPersonnelList(selectedPersonnelList),
      
      // 提交元数据
      metadata: buildMetadata(currentTime, requestId)
    }
    
    console.log('标准化派工数据构建完成:', {
      requestId,
      taskId: standardData.taskInfo.taskId,
      personnelCount: standardData.executionPersonnel.length,
      dataSize: JSON.stringify(standardData).length
    })
    
    return standardData
  }
  
  /**
   * 构建任务信息
   * @param {Object} taskInfo - 原始任务信息
   * @returns {Object} 标准化任务信息
   */
  const buildTaskInfo = (taskInfo) => {
    return {
      taskId: taskInfo.taskId || null,
      taskCode: taskInfo.taskCode || '',
      taskName: taskInfo.taskName || '',
      taskType: taskInfo.taskType || 'PRODUCTION',
      workorderCode: taskInfo.workorderCode || '',
      workorderName: taskInfo.workorderName || '',
      productCode: taskInfo.productCode || '',
      productName: taskInfo.productName || '',
      processCode: taskInfo.processCode || '',
      processName: taskInfo.processName || '',
      workstationId: taskInfo.workstationId || null,
      workstationName: taskInfo.workstationName || '',
      planQuantity: taskInfo.planQuantity || 0,
      completedQuantity: taskInfo.completedQuantity || 0,
      unitOfMeasure: taskInfo.unitOfMeasure || 'PCS'
    }
  }
  
  /**
   * 构建派工配置
   * @param {Object} dispatchForm - 派工表单数据
   * @returns {Object} 标准化派工配置
   */
  const buildDispatchConfig = (dispatchForm) => {
    return {
      dispatchMode: dispatchForm.dispatchMode || '1',
      dispatchModeText: getDispatchModeText(dispatchForm.dispatchMode),
      executeStartTime: dispatchForm.executeTimeRange?.[0] || null,
      executeEndTime: dispatchForm.executeTimeRange?.[1] || null,
      executeDuration: calculateDuration(
        dispatchForm.executeTimeRange?.[0],
        dispatchForm.executeTimeRange?.[1]
      ),
      priorityLevel: parseInt(dispatchForm.priorityAdjust || 0),
      autoIssue: Boolean(dispatchForm.autoIssue),
      autoComplete: Boolean(dispatchForm.autoComplete),
      qualityCheck: Boolean(dispatchForm.qualityCheck),
      dispatchRemark: (dispatchForm.dispatchRemark || '').trim(),
      dispatchSource: 'MANUAL',
      urgent: dispatchForm.priorityAdjust > 0
    }
  }
  
  /**
   * 构建人员列表
   * @param {Array} selectedPersonnelList - 选中的人员列表
   * @returns {Array} 标准化人员列表
   */
  const buildPersonnelList = (selectedPersonnelList) => {
    return selectedPersonnelList.map((person, index) => ({
      sequenceNo: index + 1,
      personnelId: person.personnelId,
      personnelCode: person.personnelCode || '',
      personnelName: person.personnelName || '',
      teamId: person.teamId || null,
      teamName: person.teamName || '',
      departmentId: person.departmentId || null,
      departmentName: person.departmentName || '',
      roleType: person.roleType || 'OPERATOR',
      skillLevel: person.skillLevel || 'INTERMEDIATE',
      isPrimary: index === 0, // 第一个人员为主要负责人
      assignedTime: new Date().toISOString(),
      status: 'ASSIGNED'
    }))
  }
  
  /**
   * 构建元数据
   * @param {String} currentTime - 当前时间
   * @param {String} requestId - 请求ID
   * @returns {Object} 元数据对象
   */
  const buildMetadata = (currentTime, requestId) => {
    submissionState.submitCount++
    
    return {
      submitCount: submissionState.submitCount,
      retryCount: submissionState.retryCount,
      clientInfo: {
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        language: navigator.language,
        timestamp: currentTime,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        screenResolution: `${screen.width}x${screen.height}`
      },
      sessionInfo: {
        sessionId: getSessionId(),
        userId: getCurrentUserId(),
        userName: getCurrentUserName()
      },
      validationPassed: true,
      checksumInfo: {
        dataChecksum: generateDataChecksum(requestId + currentTime),
        algorithm: 'MD5_SIMPLIFIED'
      }
    }
  }
  
  /**
   * 生成请求ID
   * @returns {String} 唯一的请求ID
   */
  const generateRequestId = () => {
    const timestamp = Date.now()
    const random = Math.random().toString(36).substr(2, 9)
    return `DISPATCH_${timestamp}_${random}`
  }
  
  /**
   * 获取派工模式文本
   * @param {String} mode - 派工模式
   * @returns {String} 派工模式文本
   */
  const getDispatchModeText = (mode) => {
    const modeMap = {
      '1': '顺序执行',
      '2': '并行执行', 
      '3': '择优执行'
    }
    return modeMap[mode] || '未设置'
  }
  
  /**
   * 计算执行时长（小时）
   * @param {String} startTime - 开始时间
   * @param {String} endTime - 结束时间
   * @returns {Number} 时长（小时）
   */
  const calculateDuration = (startTime, endTime) => {
    if (!startTime || !endTime) return 0
    
    const start = new Date(startTime)
    const end = new Date(endTime)
    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return 0
    
    const durationMs = end.getTime() - start.getTime()
    return Math.round((durationMs / (1000 * 60 * 60)) * 100) / 100 // 保留2位小数
  }
  
  /**
   * 获取会话ID
   * @returns {String} 会话ID
   */
  const getSessionId = () => {
    // 从sessionStorage或其他地方获取会话ID
    return sessionStorage.getItem('sessionId') || 'ANONYMOUS_SESSION'
  }
  
  /**
   * 获取当前用户ID
   * @returns {String} 用户ID
   */
  const getCurrentUserId = () => {
    // 从Vuex store或localStorage获取用户ID
    return localStorage.getItem('userId') || 'ANONYMOUS_USER'
  }
  
  /**
   * 获取当前用户名
   * @returns {String} 用户名
   */
  const getCurrentUserName = () => {
    // 从Vuex store或localStorage获取用户名
    return localStorage.getItem('userName') || '匿名用户'
  }
  
  /**
   * 生成数据校验和（简化版MD5）
   * @param {String} data - 待计算数据
   * @returns {String} 校验和
   */
  const generateDataChecksum = (data) => {
    // 简化版hash计算，生产环境建议使用真正的MD5
    let hash = 0
    if (data.length === 0) return hash.toString()
    
    for (let i = 0; i < data.length; i++) {
      const char = data.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash // Convert to 32bit integer
    }
    
    return Math.abs(hash).toString(16)
  }
  
  /**
   * 执行数据提交
   * @param {Object} dispatchData - 派工数据
   * @param {Function} submitFunction - 提交函数
   * @returns {Promise<Object>} 提交结果
   */
  const performSubmission = async (dispatchData, submitFunction) => {
    if (submissionState.isSubmitting) {
      throw new Error('正在提交中，请勿重复操作')
    }
    
    submissionState.isSubmitting = true
    submissionState.lastSubmitTime = new Date().toISOString()
    
    const submissionRecord = {
      requestId: dispatchData.requestId,
      startTime: submissionState.lastSubmitTime,
      status: 'SUBMITTING',
      retryCount: submissionState.retryCount
    }
    
    submissionHistory.value.unshift(submissionRecord)
    
    try {
      console.log('开始执行数据提交...', {
        requestId: dispatchData.requestId,
        submitCount: submissionState.submitCount,
        retryCount: submissionState.retryCount
      })
      
      const result = await submitFunction(dispatchData)
      
      console.log('数据提交成功:', {
        requestId: dispatchData.requestId,
        result: result
      })
      
      // 更新提交记录
      submissionRecord.status = 'SUCCESS'
      submissionRecord.endTime = new Date().toISOString()
      submissionRecord.result = result
      
      // 重置重试计数
      submissionState.retryCount = 0
      
      return {
        success: true,
        data: result,
        requestId: dispatchData.requestId,
        submitTime: submissionRecord.endTime
      }
      
    } catch (error) {
      console.error('数据提交失败:', error)
      
      // 更新提交记录
      submissionRecord.status = 'FAILED'
      submissionRecord.endTime = new Date().toISOString()
      submissionRecord.error = {
        message: error.message,
        code: error.code,
        stack: error.stack
      }
      
      // 判断是否需要重试
      const shouldRetry = determineRetryStrategy(error)
      if (shouldRetry && submissionState.retryCount < submissionState.maxRetries) {
        submissionState.retryCount++
        console.log(`准备第${submissionState.retryCount}次重试...`)
        
        // 等待一段时间后重试
        await new Promise(resolve => setTimeout(resolve, 1000 * submissionState.retryCount))
        
        // 递归重试
        return await performSubmission(dispatchData, submitFunction)
      }
      
      throw error
      
    } finally {
      submissionState.isSubmitting = false
    }
  }
  
  /**
   * 判断重试策略
   * @param {Error} error - 错误对象
   * @returns {Boolean} 是否应该重试
   */
  const determineRetryStrategy = (error) => {
    // 网络错误或超时错误可以重试
    const retryableErrors = ['NETWORK_ERROR', 'TIMEOUT', 'CONNECTION_ERROR']
    return retryableErrors.some(code => 
      error.code === code || 
      error.message.includes(code.toLowerCase()) ||
      error.message.includes('timeout') ||
      error.message.includes('network')
    )
  }
  
  /**
   * 清理提交历史
   * @param {Number} keepCount - 保留的记录数量
   */
  const cleanupSubmissionHistory = (keepCount = 10) => {
    if (submissionHistory.value.length > keepCount) {
      submissionHistory.value = submissionHistory.value.slice(0, keepCount)
    }
  }
  
  /**
   * 获取提交统计信息
   * @returns {Object} 统计信息
   */
  const getSubmissionStats = () => {
    const history = submissionHistory.value
    
    return {
      totalSubmissions: history.length,
      successCount: history.filter(r => r.status === 'SUCCESS').length,
      failureCount: history.filter(r => r.status === 'FAILED').length,
      currentRetryCount: submissionState.retryCount,
      isSubmitting: submissionState.isSubmitting,
      lastSubmitTime: submissionState.lastSubmitTime
    }
  }
  
  /**
   * 重置提交状态
   */
  const resetSubmissionState = () => {
    submissionState.isSubmitting = false
    submissionState.submitCount = 0
    submissionState.retryCount = 0
    submissionState.lastSubmitTime = null
    submissionHistory.value = []
  }
  
  return {
    // 数据构建函数
    buildStandardDispatchData,
    buildTaskInfo,
    buildDispatchConfig,
    buildPersonnelList,
    buildMetadata,
    
    // 提交相关函数
    performSubmission,
    determineRetryStrategy,
    
    // 工具函数
    generateRequestId,
    getDispatchModeText,
    calculateDuration,
    generateDataChecksum,
    
    // 状态管理
    submissionState: readonly(submissionState),
    submissionHistory: readonly(submissionHistory),
    
    // 统计和清理函数
    getSubmissionStats,
    cleanupSubmissionHistory,
    resetSubmissionState
  }
}

// 导出默认配置
export const defaultDispatchConfig = {
  maxRetries: 3,
  retryDelay: 1000,
  maxDataSize: 2 * 1024 * 1024, // 2MB
  timeout: 30000 // 30秒
}

// 导出错误代码常量
export const SUBMISSION_ERROR_CODES = {
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT: 'TIMEOUT',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  BUSINESS_ERROR: 'BUSINESS_ERROR',
  SYSTEM_ERROR: 'SYSTEM_ERROR',
  DUPLICATE_SUBMISSION: 'DUPLICATE_SUBMISSION',
  DATA_TOO_LARGE: 'DATA_TOO_LARGE'
}