/**
 * 工时派工业务逻辑Composable Hook - Vue 2 兼容版本
 * @author: Claude Code
 * @created: 2025-08-28
 * @description: 从WorkHourDispatchDialog.vue中提取的核心派工业务逻辑Hook函数
 * @version: 2.0.0 - Vue 2兼容版本
 */
import { dispatchTime, dispatchValidate, dispatchCalculate, dispatchFormat, dispatchCache } from '@/utils/dispatch'
import { getPersonnelByWorkstation, createDispatchOrder, createBatchDispatchOrder } from '@/api/mes/dispatch/personnelDispatch'
import { safeParseResponseData, validatePersonnelData } from '@/utils/dispatch/responseParser'
import { Message } from 'element-ui'

/**
 * 工时派工核心业务逻辑Hook - Vue 2兼容版本
 * @param {Object} props - 组件属性
 * @param {Function} emit - 事件发射器
 * @returns {Object} 派工业务逻辑对象
 */

// 调试开关 - 设为 false 关闭所有调试日志
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

export function useWorkHourDispatch(props, emit) {
  // 响应式数据状态管理 - Vue 2兼容版本
  const dispatchState = {
    // 基础数据状态
    loading: false,
    submitting: false,
    dataLoading: false,
    
    // 任务相关数据
    taskInfo: null,
    taskList: [],
    currentTaskIndex: 0,
    batchMode: false,
    
    // 人员数据
    personnelList: [],
    selectedPersonnel: [],
    personnelStats: {},
    
    // 派工配置
    dispatchConfig: {
      defaultStartTime: '08:00:00',
      defaultEndTime: '17:00:00',
      allowOvertime: false,
      checkConflict: true,
      autoCalculateTime: true
    },
    
    // 派工表单数据
    dispatchForm: {
      taskId: null,
      personnelId: null,
      planStartTime: null,
      planEndTime: null,
      workHours: '00:00:00',
      priority: 'NORMAL',
      urgentFlag: 'N',
      remark: ''
    },
    
    // UI状态
    dialogVisible: false,
    formExpanded: true,
    showAdvanced: false,
    
    // 错误状态
    errors: [],
    warnings: []
  }
  
  // 数据引用 - Vue 2兼容版本
  let formRef = null
  let tableRef = null
  let timeDebounceTimer = null
  
  // 计算属性处理函数 - Vue 2兼容版本
  const getIsValidDispatch = () => {
    const { taskId, personnelId, planStartTime, planEndTime } = dispatchState.dispatchForm
    return taskId && personnelId && planStartTime && planEndTime && dispatchState.errors.length === 0
  }
  
  const getTotalWorkHours = () => {
    if (!dispatchState.selectedPersonnel.length) return '00:00:00'
    
    return dispatchState.selectedPersonnel.reduce((total, personnel) => {
      const workHours = personnel.workHours || '00:00:00'
      return dispatchCalculate.sum([total, workHours])
    }, '00:00:00')
  }
  
  const getAvailablePersonnelCount = () => {
    return dispatchState.personnelList.filter(personnel => 
      dispatchFormat.personnelStatus(personnel) === '可派工'
    ).length
  }
  
  const getDispatchSummary = () => {
    return dispatchCalculate.summary({
      totalTasks: dispatchState.taskList.length,
      selectedPersonnel: dispatchState.selectedPersonnel.length,
      totalWorkHours: getTotalWorkHours(),
      estimatedCompletion: getEstimatedCompletionTime()
    })
  }
  
  const getEstimatedCompletionTime = () => {
    if (!dispatchState.taskInfo || !dispatchState.selectedPersonnel.length) {
      return null
    }
    
    return dispatchCalculate.completion(
      dispatchState.taskInfo,
      dispatchState.selectedPersonnel,
      dispatchState.dispatchForm
    )
  }
  
  // 监听器管理 - Vue 2兼容版本
  const setupWatchers = (propsVisibleCallback, propsTaskInfoCallback) => {
    // 在实际使用时需要外部组件传入这些回调函数来模拟watch行为
    // Vue 2中无法在Composable内部直接watch外部的props
    debugLog('[useWorkHourDispatch] 监听器设置完成 - 需要外部组件配合watch')
  }
  
  // 提供监听器回调函数
  const handleVisibleChange = (newVisible) => {
    dispatchState.dialogVisible = newVisible
    if (newVisible) {
      initializeDispatchDialog()
    } else {
      resetDispatchState()
    }
  }
  
  const handleTaskInfoChange = (newTaskInfo) => {
    if (newTaskInfo) {
      dispatchState.taskInfo = { ...newTaskInfo }
      loadDispatchData()
    }
  }
  
  const handlePlanStartTimeChange = (newTime) => {
    handleTimeChange('start', newTime)
  }
  
  const handlePlanEndTimeChange = (newTime) => {
    handleTimeChange('end', newTime)
  }
  
  // 核心业务方法
  
  /**
   * 初始化派工对话框
   */
  async function initializeDispatchDialog() {
    try {
      dispatchState.loading = true
      dispatchState.errors = []
      dispatchState.warnings = []
      
      // 验证任务信息
      const taskValidation = dispatchValidate.task(dispatchState.taskInfo)
      if (!taskValidation.isValid) {
        dispatchState.errors.push(...taskValidation.errors)
        return
      }
      
      // 设置默认时间
      setDefaultTimes()
      
      // 加载派工数据
      await loadDispatchData()
      
    } catch (error) {
      debugError('初始化派工对话框失败:', error)
      dispatchState.errors.push('初始化失败，请重试')
      Message.error('初始化派工对话框失败')
    } finally {
      dispatchState.loading = false
    }
  }
  
  /**
   * 加载派工相关数据
   */
  async function loadDispatchData() {
    if (!dispatchState.taskInfo) {
      return
    }
    
    try {
      dispatchState.dataLoading = true
      
      const cacheKey = dispatchCache.Manager.prototype.generateKey('dispatch_data', {
        taskId: dispatchState.taskInfo.taskId,
        workstationId: dispatchState.taskInfo.workstationId
      })
      
      // 尝试从缓存获取
      const cachedData = dispatchCache.default.get(cacheKey)
      if (cachedData) {
        applyLoadedData(cachedData)
        return
      }
      
      // 并行加载人员数据和统计信息
      const [personnelResult, statsResult] = await Promise.all([
        loadPersonnelByWorkstation(),
        loadPersonnelStats()
      ])
      
      const loadedData = {
        personnelList: personnelResult,
        personnelStats: statsResult,
        timestamp: Date.now()
      }
      
      // 缓存数据
      dispatchCache.default.set(cacheKey, loadedData, 3 * 60 * 1000) // 3分钟缓存
      
      applyLoadedData(loadedData)
      
    } catch (error) {
      debugError('加载派工数据失败:', error)
      dispatchState.errors.push(dispatchFormat.errorDisplay(error))
      Message.error('加载数据失败，请检查网络连接')
    } finally {
      dispatchState.dataLoading = false
    }
  }
  
  /**
   * 根据工位加载人员列表
   */
  async function loadPersonnelByWorkstation() {
    if (!dispatchState.taskInfo?.workstationId) {
      return []
    }
    
    try {
      const response = await getPersonnelByWorkstation({
        workstationId: dispatchState.taskInfo.workstationId,
        includeSchedule: true,
        includeWorkHours: true,
        enabledOnly: true
      })
      
      // 使用统一数据解析器处理响应数据
      const parseResult = safeParseResponseData(response, '人员数据')
      
      if (parseResult.success && parseResult.data.length > 0) {
        // 验证并处理每个人员数据
        const validPersonnel = parseResult.data.filter(validatePersonnelData)
        
        if (validPersonnel.length !== parseResult.data.length) {
          debugWarn(`[useWorkHourDispatch] 过滤掉 ${parseResult.data.length - validPersonnel.length} 条无效人员数据`)
        }
        
        return validPersonnel.map(personnel => {
          // 计算人员可用工时
          const workHourInfo = dispatchCalculate.workHours(personnel, dispatchState.personnelStats[personnel.personnelId])
          
          return {
            ...personnel,
            workHourInfo,
            status: dispatchFormat.personnelStatus(personnel),
            displayName: dispatchFormat.personnelDisplay(personnel).name
          }
        })
      }
      
      // 处理解析失败的情况
      if (!parseResult.success) {
        debugError('[useWorkHourDispatch] 人员数据解析失败:', parseResult.error)
        Message.error(`人员数据加载失败: ${parseResult.error}`)
      }
      
      return []
    } catch (error) {
      debugError('加载工位人员失败:', error)
      throw new Error(`加载工位人员失败: ${error.message}`)
    }
  }
  
  /**
   * 加载人员工时统计数据
   */
  async function loadPersonnelStats() {
    // 这里应该调用实际的API获取人员工时统计
    // 暂时返回空对象，后续可以扩展
    return {}
  }
  
  /**
   * 应用加载的数据
   */
  function applyLoadedData(data) {
    dispatchState.personnelList = data.personnelList || []
    dispatchState.personnelStats = data.personnelStats || {}
    
    // 验证人员数据
    if (dispatchState.personnelList.length === 0) {
      dispatchState.warnings.push('当前工位暂无可用人员')
    }
  }
  
  /**
   * 设置默认时间
   */
  function setDefaultTimes() {
    const now = new Date()
    const defaultStart = dispatchTime.parse(dispatchState.dispatchConfig.defaultStartTime)
    const defaultEnd = dispatchTime.parse(dispatchState.dispatchConfig.defaultEndTime)
    
    // 设置计划开始时间（如果是工作时间内，使用当前时间，否则使用默认开始时间）
    const currentMinutes = dispatchTime.toMinutes(dispatchTime.current())
    const startMinutes = dispatchTime.toMinutes(dispatchState.dispatchConfig.defaultStartTime)
    const endMinutes = dispatchTime.toMinutes(dispatchState.dispatchConfig.defaultEndTime)
    
    if (currentMinutes >= startMinutes && currentMinutes <= endMinutes) {
      dispatchState.dispatchForm.planStartTime = dispatchTime.current()
    } else {
      dispatchState.dispatchForm.planStartTime = dispatchState.dispatchConfig.defaultStartTime
    }
    
    dispatchState.dispatchForm.planEndTime = dispatchState.dispatchConfig.defaultEndTime
    calculateWorkHours()
  }
  
  /**
   * 处理时间变更事件（防抖处理）
   */
  function handleTimeChange(type, newTime) {
    if (timeDebounceTimer) {
      clearTimeout(timeDebounceTimer)
    }
    
    timeDebounceTimer = setTimeout(() => {
      validateTimeAndCalculate(type, newTime)
    }, 300)
  }
  
  /**
   * 验证时间并计算工时
   */
  function validateTimeAndCalculate(type, newTime) {
    try {
      // 验证时间格式
      const timeValidation = dispatchValidate.time({
        [type === 'start' ? 'startTime' : 'endTime']: newTime
      })
      
      if (!timeValidation.isValid) {
        dispatchState.errors = timeValidation.errors
        return
      }
      
      // 检查时间冲突
      if (dispatchState.dispatchConfig.checkConflict && dispatchState.selectedPersonnel.length > 0) {
        const conflicts = checkTimeConflicts(newTime)
        if (conflicts.length > 0) {
          dispatchState.warnings = conflicts.map(conflict => 
            `${conflict.personnelName}在${conflict.conflictTime}已有派工安排`
          )
        }
      }
      
      // 自动计算工时
      if (dispatchState.dispatchConfig.autoCalculateTime) {
        calculateWorkHours()
      }
      
      // 清除相关错误
      dispatchState.errors = dispatchState.errors.filter(error => 
        !error.includes('时间') && !error.includes('工时')
      )
      
    } catch (error) {
      debugError('时间验证计算失败:', error)
      dispatchState.errors.push('时间计算失败，请检查输入')
    }
  }
  
  /**
   * 计算工时
   */
  function calculateWorkHours() {
    const { planStartTime, planEndTime } = dispatchState.dispatchForm
    
    if (!planStartTime || !planEndTime) {
      return
    }
    
    try {
      const workHours = dispatchTime.duration(planStartTime, planEndTime)
      dispatchState.dispatchForm.workHours = workHours
    } catch (error) {
      debugError('计算工时失败:', error)
      dispatchState.dispatchForm.workHours = '00:00:00'
    }
  }
  
  /**
   * 检查时间冲突
   */
  function checkTimeConflicts(time) {
    const conflicts = []
    
    dispatchState.selectedPersonnel.forEach(personnel => {
      const conflict = dispatchTime.conflict(
        time,
        personnel.scheduleData || {},
        personnel.assignedTasks || []
      )
      
      if (conflict.hasConflict) {
        conflicts.push({
          personnelName: personnel.personnelName,
          conflictTime: conflict.conflictTime,
          conflictType: conflict.conflictType
        })
      }
    })
    
    return conflicts
  }
  
  /**
   * 处理人员选择变更
   */
  function handlePersonnelSelectionChange(selection) {
    dispatchState.selectedPersonnel = [...selection]
    
    // 验证选择的人员
    const selectionValidation = dispatchValidate.selection(dispatchState.selectedPersonnel)
    if (!selectionValidation.isValid) {
      dispatchState.errors = selectionValidation.errors
      return
    }
    
    // 重新计算相关数据
    recalculateDispatchData()
    
    // 发射选择变更事件
    emit('personnel-selection-change', dispatchState.selectedPersonnel)
  }
  
  /**
   * 重新计算派工相关数据
   */
  function recalculateDispatchData() {
    // 重新检查时间冲突
    if (dispatchState.dispatchConfig.checkConflict) {
      const conflicts = checkTimeConflicts(dispatchState.dispatchForm.planStartTime)
      dispatchState.warnings = conflicts.map(conflict => 
        `${conflict.personnelName}在计划时间段内已有其他安排`
      )
    }
    
    // 更新工时计算
    calculateWorkHours()
  }
  
  /**
   * 确认派工
   */
  async function handleDispatchConfirm() {
    try {
      // 开始提交流程
      dispatchState.submitting = true
      dispatchState.errors = []
      
      // 最终验证
      const finalValidation = await performFinalValidation()
      if (!finalValidation.isValid) {
        dispatchState.errors = finalValidation.errors
        return
      }
      
      // 构建派工数据
      const dispatchData = buildDispatchData()
      
      // 执行派工
      const result = await executeDispatch(dispatchData)
      
      if (result.success) {
        Message.success('派工成功')
        emit('dispatch-success', result.data)
        closeDialog()
      } else {
        dispatchState.errors.push(result.message || '派工失败')
        Message.error(result.message || '派工失败')
      }
      
    } catch (error) {
      debugError('派工确认失败:', error)
      const errorMessage = dispatchFormat.errorDisplay(error)
      dispatchState.errors.push(errorMessage)
      Message.error(errorMessage)
    } finally {
      dispatchState.submitting = false
    }
  }
  
  /**
   * 执行最终验证
   */
  async function performFinalValidation() {
    const errors = []
    
    // 验证任务信息
    const taskValidation = dispatchValidate.task(dispatchState.taskInfo)
    if (!taskValidation.isValid) {
      errors.push(...taskValidation.errors)
    }
    
    // 验证人员选择
    const personnelValidation = dispatchValidate.selection(dispatchState.selectedPersonnel)
    if (!personnelValidation.isValid) {
      errors.push(...personnelValidation.errors)
    }
    
    // 验证时间设置
    const timeValidation = dispatchValidate.time(dispatchState.dispatchForm)
    if (!timeValidation.isValid) {
      errors.push(...timeValidation.errors)
    }
    
    // 验证数量设置
    if (dispatchState.taskInfo.quantity) {
      const quantityValidation = dispatchValidate.quantity(dispatchState.taskInfo.quantity)
      if (!quantityValidation.isValid) {
        errors.push(...quantityValidation.errors)
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors
    }
  }
  
  /**
   * 构建派工数据
   */
  function buildDispatchData() {
    const baseData = {
      taskId: dispatchState.taskInfo.taskId,
      taskCode: dispatchState.taskInfo.taskCode,
      taskName: dispatchState.taskInfo.taskName,
      workstationId: dispatchState.taskInfo.workstationId,
      workstationName: dispatchState.taskInfo.workstationName,
      planStartTime: dispatchState.dispatchForm.planStartTime,
      planEndTime: dispatchState.dispatchForm.planEndTime,
      workHours: dispatchState.dispatchForm.workHours,
      priority: dispatchState.dispatchForm.priority,
      urgentFlag: dispatchState.dispatchForm.urgentFlag,
      remark: dispatchState.dispatchForm.remark
    }
    
    if (dispatchState.selectedPersonnel.length === 1) {
      // 单人派工
      return {
        ...baseData,
        personnelId: dispatchState.selectedPersonnel[0].personnelId,
        personnelCode: dispatchState.selectedPersonnel[0].personnelCode,
        personnelName: dispatchState.selectedPersonnel[0].personnelName
      }
    } else {
      // 批量派工
      return {
        ...baseData,
        personnelList: dispatchState.selectedPersonnel.map(personnel => ({
          personnelId: personnel.personnelId,
          personnelCode: personnel.personnelCode,
          personnelName: personnel.personnelName,
          workHours: personnel.workHours || baseData.workHours
        }))
      }
    }
  }
  
  /**
   * 执行派工操作
   */
  async function executeDispatch(dispatchData) {
    try {
      let response
      
      if (dispatchData.personnelList) {
        // 批量派工
        response = await createBatchDispatchOrder(dispatchData)
      } else {
        // 单人派工
        response = await createDispatchOrder(dispatchData)
      }
      
      if (response.code === 200) {
        return {
          success: true,
          data: response.data,
          message: response.msg
        }
      } else {
        return {
          success: false,
          message: response.msg || '派工操作失败'
        }
      }
      
    } catch (error) {
      debugError('执行派工失败:', error)
      return {
        success: false,
        message: dispatchFormat.errorDisplay(error)
      }
    }
  }
  
  /**
   * 关闭对话框
   */
  function closeDialog() {
    emit('update:visible', false)
  }
  
  /**
   * 重置派工状态
   */
  function resetDispatchState() {
    // 清理定时器
    if (timeDebounceTimer) {
      clearTimeout(timeDebounceTimer)
      timeDebounceTimer = null
    }
    
    // 重置数据状态
    Object.assign(dispatchState, {
      loading: false,
      submitting: false,
      dataLoading: false,
      taskInfo: null,
      personnelList: [],
      selectedPersonnel: [],
      personnelStats: {},
      errors: [],
      warnings: [],
      dispatchForm: {
        taskId: null,
        personnelId: null,
        planStartTime: null,
        planEndTime: null,
        workHours: '00:00:00',
        priority: 'NORMAL',
        urgentFlag: 'N',
        remark: ''
      }
    })
    
    // 清理表单引用
    if (formRef && formRef.clearValidate) {
      formRef.clearValidate()
    }
  }
  
  // 生命周期管理 - Vue 2兼容版本
  const initWorkHourDispatch = () => {
    debugLog('🚀 useWorkHourDispatch Hook 已初始化')
  }
  
  const destroyWorkHourDispatch = () => {
    resetDispatchState()
    debugLog('🔚 useWorkHourDispatch Hook 已销毁')
  }
  
  // 返回Hook接口 - Vue 2兼容版本
  return {
    // 响应式状态访问器 - Vue 2兼容的getter/setter模式
    get dispatchState() { return dispatchState },
    set dispatchState(value) { Object.assign(dispatchState, value) },
    
    // 引用访问器
    get formRef() { return formRef },
    set formRef(value) { formRef = value },
    get tableRef() { return tableRef },
    set tableRef(value) { tableRef = value },
    
    // 计算属性访问器 - Vue 2兼容的getter模式
    get isValidDispatch() { return getIsValidDispatch() },
    get totalWorkHours() { return getTotalWorkHours() },
    get availablePersonnelCount() { return getAvailablePersonnelCount() },
    get dispatchSummary() { return getDispatchSummary() },
    get estimatedCompletionTime() { return getEstimatedCompletionTime() },
    
    // 监听器回调函数 - 供外部组件使用
    handleVisibleChange,
    handleTaskInfoChange,
    handlePlanStartTimeChange,
    handlePlanEndTimeChange,
    
    // 核心方法
    initializeDispatchDialog,
    loadDispatchData,
    handleTimeChange,
    handlePersonnelSelectionChange,
    handleDispatchConfirm,
    closeDialog,
    resetDispatchState,
    
    // 工具方法
    setDefaultTimes,
    calculateWorkHours,
    checkTimeConflicts,
    recalculateDispatchData,
    
    // 数据构建方法
    buildDispatchData,
    executeDispatch,
    
    // 生命周期管理
    initWorkHourDispatch,
    destroyWorkHourDispatch
  }
}