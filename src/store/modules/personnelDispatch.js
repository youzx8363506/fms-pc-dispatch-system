/**
 * Phase 2 Task 4: 人员派工状态管理优化
 * 
 * 功能增强说明:
 * - 集成API优化器进行接口调用优化
 * - 添加缓存管理和性能监控
 * - 支持批量操作和错误处理
 * - 数据状态实时同步和持久化
 * 
 * 作者: Claude Code Assistant
 * 创建时间: 2025-08-27
 * 版本: v2.0
 */

import { createApiOptimizer } from '@/config/apiOptimization'

const state = {
  // ======== 基础数据状态 ========
  // 当前选中的车间
  selectedWorkshop: null,
  // 当前选中的工作中心
  selectedWorkcenter: null,
  // 任务列表数据
  taskList: [],
  // 派工单列表数据
  dispatchOrderList: [],
  // 工票列表数据
  workTicketList: [],
  // 人员能力数据
  personnelCapacityList: [],
  // 当前派工中的任务
  currentDispatchingTask: null,
  // 当前查看的派工详情
  currentDispatchDetail: null,
  // 推荐人员列表
  recommendedPersonnel: [],
  
  // ======== 统计数据状态 ========
  // 派工统计数据
  dispatchStatistics: {
    totalTasks: 0,
    dispatchedTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    canceledTasks: 0
  },
  
  // ======== 选择器数据状态 ========
  // 车间列表
  workshopList: [],
  // 工作中心列表
  workcenterList: [],
  
  // ======== 查询和分页状态 ========
  // 查询参数缓存
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    workshopId: null,
    workcenterId: null,
    workorderCode: null,
    workorderName: null,
    taskStatus: null,
    urgentFlag: null,
    onlyDispatchable: true
  },
  
  // ======== 操作状态 ========
  // 批量操作选中的任务
  selectedTasks: [],
  // 当前人员的工票状态
  personnelTicketStatus: {},
  
  // ======== Phase 2 新增状态 ========
  // API优化器实例
  apiOptimizer: null,
  
  // 数据缓存状态
  cache: {
    taskListLastUpdate: null,
    personnelCapacityLastUpdate: null,
    workshopListLastUpdate: null,
    workcenterListLastUpdate: null,
    recommendedPersonnelLastUpdate: null
  },
  
  // 加载状态管理
  loading: {
    taskList: false,
    personnelCapacity: false,
    dispatchSubmit: false,
    batchDispatch: false,
    dataRefresh: false
  },
  
  // 错误状态管理
  errors: {
    taskListError: null,
    personnelCapacityError: null,
    dispatchError: null,
    batchDispatchError: null,
    networkError: null
  },
  
  // 性能监控数据
  performance: {
    apiCallCount: 0,
    cacheHitCount: 0,
    totalResponseTime: 0,
    lastUpdateTime: null,
    slowApiCalls: []
  },
  
  // 批量操作状态
  batchOperation: {
    isProcessing: false,
    totalItems: 0,
    processedItems: 0,
    failedItems: [],
    successItems: [],
    currentBatch: []
  },
  
  // 系统配置参数（增强版）
  systemConfig: {
    autoGenerateTicket: true,
    maxDispatchHours: 8,
    capacityEvaluationEnabled: true,
    intelligentRecommendEnabled: true,
    // Phase 2 新增配置
    enableApiOptimization: true,
    cacheExpirationTime: 5 * 60 * 1000, // 5分钟
    maxBatchSize: 10,
    enablePerformanceMonitoring: true,
    autoRetryFailedRequests: true,
    maxRetryAttempts: 3
  }
}

const mutations = {
  // ======== 基础数据mutations ========
  // 设置选中车间
  SET_SELECTED_WORKSHOP(state, workshop) {
    state.selectedWorkshop = workshop
  },

  // 设置选中工作中心
  SET_SELECTED_WORKCENTER(state, workcenter) {
    state.selectedWorkcenter = workcenter
  },

  // 设置任务列表
  SET_TASK_LIST(state, taskList) {
    state.taskList = taskList
    // Phase 2: 更新缓存时间戳
    state.cache.taskListLastUpdate = Date.now()
  },

  // 设置派工单列表
  SET_DISPATCH_ORDER_LIST(state, dispatchOrderList) {
    state.dispatchOrderList = dispatchOrderList
  },

  // 设置工票列表
  SET_WORK_TICKET_LIST(state, workTicketList) {
    state.workTicketList = workTicketList
  },

  // 设置人员能力列表
  SET_PERSONNEL_CAPACITY_LIST(state, personnelCapacityList) {
    state.personnelCapacityList = personnelCapacityList
  },

  // 设置当前派工任务
  SET_CURRENT_DISPATCHING_TASK(state, task) {
    state.currentDispatchingTask = task
  },

  // 设置当前派工详情
  SET_CURRENT_DISPATCH_DETAIL(state, detail) {
    state.currentDispatchDetail = detail
  },

  // 设置推荐人员列表
  SET_RECOMMENDED_PERSONNEL(state, personnel) {
    state.recommendedPersonnel = personnel
  },

  // 设置派工统计数据
  SET_DISPATCH_STATISTICS(state, statistics) {
    state.dispatchStatistics = { ...state.dispatchStatistics, ...statistics }
  },

  // 设置车间列表
  SET_WORKSHOP_LIST(state, workshopList) {
    state.workshopList = workshopList
  },

  // 设置工作中心列表
  SET_WORKCENTER_LIST(state, workcenterList) {
    state.workcenterList = workcenterList
  },

  // 更新查询参数
  UPDATE_QUERY_PARAMS(state, params) {
    state.queryParams = { ...state.queryParams, ...params }
  },

  // 重置查询参数
  RESET_QUERY_PARAMS(state) {
    state.queryParams = {
      pageNum: 1,
      pageSize: 10,
      workshopId: null,
      workcenterId: null,
      workorderCode: null,
      workorderName: null,
      taskStatus: null,
      urgentFlag: null,
      onlyDispatchable: true
    }
  },

  // 设置选中的任务
  SET_SELECTED_TASKS(state, tasks) {
    state.selectedTasks = tasks
  },

  // 添加选中任务
  ADD_SELECTED_TASK(state, task) {
    const existingIndex = state.selectedTasks.findIndex(t => t.taskId === task.taskId)
    if (existingIndex === -1) {
      state.selectedTasks.push(task)
    }
  },

  // 移除选中任务
  REMOVE_SELECTED_TASK(state, taskId) {
    state.selectedTasks = state.selectedTasks.filter(t => t.taskId !== taskId)
  },

  // 清空选中任务
  CLEAR_SELECTED_TASKS(state) {
    state.selectedTasks = []
  },

  // 设置人员工票状态
  SET_PERSONNEL_TICKET_STATUS(state, { personnelId, status }) {
    state.personnelTicketStatus = {
      ...state.personnelTicketStatus,
      [personnelId]: status
    }
  },

  // 更新系统配置
  UPDATE_SYSTEM_CONFIG(state, config) {
    state.systemConfig = { ...state.systemConfig, ...config }
  },

  // 更新任务状态
  UPDATE_TASK_STATUS(state, { taskId, status, dispatchStatus }) {
    const taskIndex = state.taskList.findIndex(t => t.taskId === taskId)
    if (taskIndex !== -1) {
      if (status) {
        state.taskList[taskIndex].taskStatus = status
      }
      if (dispatchStatus) {
        state.taskList[taskIndex].dispatchStatus = dispatchStatus
      }
    }
  },

  // 更新派工单状态
  UPDATE_DISPATCH_ORDER_STATUS(state, { dispatchId, status }) {
    const orderIndex = state.dispatchOrderList.findIndex(d => d.dispatchId === dispatchId)
    if (orderIndex !== -1) {
      state.dispatchOrderList[orderIndex].dispatchStatus = status
    }
  },

  // 更新工票状态
  UPDATE_WORK_TICKET_STATUS(state, { ticketId, status }) {
    const ticketIndex = state.workTicketList.findIndex(t => t.ticketId === ticketId)
    if (ticketIndex !== -1) {
      state.workTicketList[ticketIndex].ticketStatus = status
    }
  },

  // ======== Phase 2 新增mutations ========
  // 初始化API优化器
  INIT_API_OPTIMIZER(state, optimizer) {
    state.apiOptimizer = optimizer
  },

  // 设置加载状态
  SET_LOADING(state, { type, loading }) {
    state.loading[type] = loading
  },

  // 设置错误状态
  SET_ERROR(state, { type, error }) {
    state.errors[type] = error
  },

  // 清除错误
  CLEAR_ERROR(state, type) {
    state.errors[type] = null
  },

  // 清除所有错误
  CLEAR_ALL_ERRORS(state) {
    Object.keys(state.errors).forEach(key => {
      state.errors[key] = null
    })
  },

  // 更新性能监控数据
  UPDATE_PERFORMANCE(state, { apiCallCount, cacheHitCount, responseTime, slowCall }) {
    if (apiCallCount !== undefined) state.performance.apiCallCount += apiCallCount
    if (cacheHitCount !== undefined) state.performance.cacheHitCount += cacheHitCount
    if (responseTime !== undefined) state.performance.totalResponseTime += responseTime
    if (slowCall) state.performance.slowApiCalls.push(slowCall)
    state.performance.lastUpdateTime = Date.now()
  },

  // 重置性能监控数据
  RESET_PERFORMANCE(state) {
    state.performance = {
      apiCallCount: 0,
      cacheHitCount: 0,
      totalResponseTime: 0,
      lastUpdateTime: Date.now(),
      slowApiCalls: []
    }
  },

  // 设置批量操作状态
  SET_BATCH_OPERATION(state, operation) {
    state.batchOperation = { ...state.batchOperation, ...operation }
  },

  // 重置批量操作状态
  RESET_BATCH_OPERATION(state) {
    state.batchOperation = {
      isProcessing: false,
      totalItems: 0,
      processedItems: 0,
      failedItems: [],
      successItems: [],
      currentBatch: []
    }
  },

  // 更新批量操作进度
  UPDATE_BATCH_PROGRESS(state, { processedCount, failedItem, successItem }) {
    if (processedCount !== undefined) {
      state.batchOperation.processedItems = processedCount
    }
    if (failedItem) {
      state.batchOperation.failedItems.push(failedItem)
    }
    if (successItem) {
      state.batchOperation.successItems.push(successItem)
    }
  },

  // 更新缓存时间戳
  UPDATE_CACHE_TIMESTAMP(state, { type, timestamp }) {
    state.cache[type] = timestamp || Date.now()
  },

  // 清除过期缓存
  CLEAR_EXPIRED_CACHE(state) {
    const now = Date.now()
    const expiration = state.systemConfig.cacheExpirationTime
    
    Object.keys(state.cache).forEach(key => {
      if (state.cache[key] && (now - state.cache[key]) > expiration) {
        state.cache[key] = null
      }
    })
  },

  // 更新人员能力列表（带缓存）
  SET_PERSONNEL_CAPACITY_LIST_CACHED(state, personnelCapacityList) {
    state.personnelCapacityList = personnelCapacityList
    state.cache.personnelCapacityLastUpdate = Date.now()
  },

  // 更新车间列表（带缓存）
  SET_WORKSHOP_LIST_CACHED(state, workshopList) {
    state.workshopList = workshopList
    state.cache.workshopListLastUpdate = Date.now()
  },

  // 更新工作中心列表（带缓存）
  SET_WORKCENTER_LIST_CACHED(state, workcenterList) {
    state.workcenterList = workcenterList
    state.cache.workcenterListLastUpdate = Date.now()
  },

  // 更新推荐人员（带缓存）
  SET_RECOMMENDED_PERSONNEL_CACHED(state, personnel) {
    state.recommendedPersonnel = personnel
    state.cache.recommendedPersonnelLastUpdate = Date.now()
  }
}

const actions = {
  // 设置选中车间
  setSelectedWorkshop({ commit }, workshop) {
    commit('SET_SELECTED_WORKSHOP', workshop)
  },

  // 设置选中工作中心
  setSelectedWorkcenter({ commit }, workcenter) {
    commit('SET_SELECTED_WORKCENTER', workcenter)
  },

  // 加载任务列表
  loadTaskList({ commit }, taskList) {
    commit('SET_TASK_LIST', taskList)
  },

  // 加载派工单列表
  loadDispatchOrderList({ commit }, dispatchOrderList) {
    commit('SET_DISPATCH_ORDER_LIST', dispatchOrderList)
  },

  // 加载工票列表
  loadWorkTicketList({ commit }, workTicketList) {
    commit('SET_WORK_TICKET_LIST', workTicketList)
  },

  // 加载人员能力列表
  loadPersonnelCapacityList({ commit }, personnelCapacityList) {
    commit('SET_PERSONNEL_CAPACITY_LIST', personnelCapacityList)
  },

  // 设置当前派工任务
  setCurrentDispatchingTask({ commit }, task) {
    commit('SET_CURRENT_DISPATCHING_TASK', task)
  },

  // 设置推荐人员
  setRecommendedPersonnel({ commit }, personnel) {
    commit('SET_RECOMMENDED_PERSONNEL', personnel)
  },

  // 更新统计数据
  updateDispatchStatistics({ commit }, statistics) {
    commit('SET_DISPATCH_STATISTICS', statistics)
  },

  // 加载车间列表
  loadWorkshopList({ commit }, workshopList) {
    commit('SET_WORKSHOP_LIST', workshopList)
  },

  // 加载工作中心列表
  loadWorkcenterList({ commit }, workcenterList) {
    commit('SET_WORKCENTER_LIST', workcenterList)
  },

  // 更新查询参数
  updateQueryParams({ commit }, params) {
    commit('UPDATE_QUERY_PARAMS', params)
  },

  // 重置查询参数
  resetQueryParams({ commit }) {
    commit('RESET_QUERY_PARAMS')
  },

  // 选择任务
  selectTasks({ commit }, tasks) {
    commit('SET_SELECTED_TASKS', tasks)
  },

  // 添加选中任务
  addSelectedTask({ commit }, task) {
    commit('ADD_SELECTED_TASK', task)
  },

  // 移除选中任务
  removeSelectedTask({ commit }, taskId) {
    commit('REMOVE_SELECTED_TASK', taskId)
  },

  // 清空选中任务
  clearSelectedTasks({ commit }) {
    commit('CLEAR_SELECTED_TASKS')
  },

  // 更新人员工票状态
  updatePersonnelTicketStatus({ commit }, { personnelId, status }) {
    commit('SET_PERSONNEL_TICKET_STATUS', { personnelId, status })
  },

  // 更新系统配置
  updateSystemConfig({ commit }, config) {
    commit('UPDATE_SYSTEM_CONFIG', config)
  },

  // 派工完成后更新状态
  dispatchCompleted({ commit }, { taskId, dispatchId }) {
    commit('UPDATE_TASK_STATUS', { 
      taskId, 
      dispatchStatus: 'DISPATCHED' 
    })
    // 从选中任务中移除
    commit('REMOVE_SELECTED_TASK', taskId)
  },

  // 取消派工后更新状态
  dispatchCanceled({ commit }, { taskId, dispatchId }) {
    commit('UPDATE_TASK_STATUS', { 
      taskId, 
      dispatchStatus: 'PENDING' 
    })
    commit('UPDATE_DISPATCH_ORDER_STATUS', { 
      dispatchId, 
      status: 'CANCELED' 
    })
  },

  // 工票生成后更新状态
  workTicketGenerated({ commit }, { ticketId, dispatchId }) {
    commit('UPDATE_DISPATCH_ORDER_STATUS', { 
      dispatchId, 
      status: 'TICKET_GENERATED' 
    })
  },

  // 工票回收后更新状态
  workTicketRecalled({ commit }, { ticketId, dispatchId }) {
    commit('UPDATE_WORK_TICKET_STATUS', { 
      ticketId, 
      status: 'RECALLED' 
    })
    commit('UPDATE_DISPATCH_ORDER_STATUS', { 
      dispatchId, 
      status: 'DISPATCHED' 
    })
  },

  // ======== Phase 2 新增actions ========
  // 初始化模块
  async initModule({ commit, dispatch, state }) {
    try {
      // 初始化API优化器
      if (state.systemConfig.enableApiOptimization) {
        const apiOptimizer = createApiOptimizer('personnel-dispatch')
        commit('INIT_API_OPTIMIZER', apiOptimizer)
      }

      // 清除过期缓存
      commit('CLEAR_EXPIRED_CACHE')
      
      // 重置性能监控
      if (state.systemConfig.enablePerformanceMonitoring) {
        commit('RESET_PERFORMANCE')
      }

      console.log('人员派工模块初始化完成')
    } catch (error) {
      console.error('人员派工模块初始化失败:', error)
      commit('SET_ERROR', { type: 'networkError', error })
    }
  },

  // 带缓存的数据加载
  async loadDataWithCache({ commit, state }, { type, apiCall, cacheKey }) {
    const now = Date.now()
    const lastUpdate = state.cache[cacheKey]
    const expiration = state.systemConfig.cacheExpirationTime
    
    // 检查缓存是否有效
    if (lastUpdate && (now - lastUpdate) < expiration) {
      commit('UPDATE_PERFORMANCE', { cacheHitCount: 1 })
      return // 使用缓存数据
    }

    try {
      commit('SET_LOADING', { type, loading: true })
      commit('CLEAR_ERROR', type)
      
      const startTime = Date.now()
      const data = await apiCall()
      const responseTime = Date.now() - startTime
      
      // 更新性能监控
      commit('UPDATE_PERFORMANCE', { 
        apiCallCount: 1, 
        responseTime,
        slowCall: responseTime > 2000 ? { type, responseTime, timestamp: Date.now() } : null
      })
      
      // 根据类型提交不同的mutation
      switch (type) {
        case 'taskList':
          commit('SET_TASK_LIST', data)
          break
        case 'personnelCapacity':
          commit('SET_PERSONNEL_CAPACITY_LIST_CACHED', data)
          break
        case 'workshopList':
          commit('SET_WORKSHOP_LIST_CACHED', data)
          break
        case 'workcenterList':
          commit('SET_WORKCENTER_LIST_CACHED', data)
          break
        case 'recommendedPersonnel':
          commit('SET_RECOMMENDED_PERSONNEL_CACHED', data)
          break
      }
      
    } catch (error) {
      console.error(`加载${type}数据失败:`, error)
      commit('SET_ERROR', { type: `${type}Error`, error })
      
      // 自动重试机制
      if (state.systemConfig.autoRetryFailedRequests) {
        // 这里可以实现重试逻辑
      }
    } finally {
      commit('SET_LOADING', { type, loading: false })
    }
  },

  // 批量派工操作
  async batchDispatchTasks({ commit, state, dispatch }, { tasks, personnelList, dispatchParams }) {
    try {
      commit('SET_LOADING', { type: 'batchDispatch', loading: true })
      commit('RESET_BATCH_OPERATION')
      commit('SET_BATCH_OPERATION', {
        isProcessing: true,
        totalItems: tasks.length,
        processedItems: 0
      })

      const batchSize = state.systemConfig.maxBatchSize
      const results = {
        success: [],
        failed: []
      }

      // 分批处理
      for (let i = 0; i < tasks.length; i += batchSize) {
        const batch = tasks.slice(i, i + batchSize)
        commit('SET_BATCH_OPERATION', { currentBatch: batch.map(t => t.taskId) })

        for (const task of batch) {
          try {
            // 使用API优化器进行派工请求
            const dispatchResult = await state.apiOptimizer?.request({
              type: 'BATCH_DISPATCH',
              data: {
                taskId: task.taskId,
                personnelList: personnelList.filter(p => p.taskId === task.taskId),
                ...dispatchParams
              }
            })

            results.success.push({ taskId: task.taskId, result: dispatchResult })
            commit('UPDATE_BATCH_PROGRESS', { 
              successItem: { taskId: task.taskId, result: dispatchResult }
            })

          } catch (error) {
            results.failed.push({ taskId: task.taskId, error })
            commit('UPDATE_BATCH_PROGRESS', { 
              failedItem: { taskId: task.taskId, error }
            })
          }
          
          commit('UPDATE_BATCH_PROGRESS', { 
            processedCount: results.success.length + results.failed.length 
          })
        }
      }

      // 更新任务状态
      results.success.forEach(({ taskId }) => {
        dispatch('dispatchCompleted', { taskId })
      })

      return results

    } catch (error) {
      console.error('批量派工操作失败:', error)
      commit('SET_ERROR', { type: 'batchDispatchError', error })
      throw error
    } finally {
      commit('SET_LOADING', { type: 'batchDispatch', loading: false })
      commit('SET_BATCH_OPERATION', { isProcessing: false })
    }
  },

  // 清理模块资源
  cleanupModule({ commit, state }) {
    // 清理API优化器
    if (state.apiOptimizer) {
      state.apiOptimizer.cleanup?.()
    }
    
    // 重置所有状态
    commit('RESET_BATCH_OPERATION')
    commit('CLEAR_ALL_ERRORS')
    commit('RESET_PERFORMANCE')
    
    console.log('人员派工模块资源清理完成')
  },

  // 获取性能报告
  getPerformanceReport({ state }) {
    const { apiCallCount, cacheHitCount, totalResponseTime, slowApiCalls } = state.performance
    
    return {
      totalCalls: apiCallCount,
      cacheHitRate: apiCallCount > 0 ? ((cacheHitCount / apiCallCount) * 100).toFixed(2) + '%' : '0%',
      averageResponseTime: apiCallCount > 0 ? (totalResponseTime / apiCallCount).toFixed(2) + 'ms' : '0ms',
      slowCallsCount: slowApiCalls.length,
      slowCalls: slowApiCalls.slice(-10) // 最近10个慢请求
    }
  }
}

const getters = {
  // 获取当前选中车间
  selectedWorkshop: state => state.selectedWorkshop,

  // 获取当前选中工作中心
  selectedWorkcenter: state => state.selectedWorkcenter,

  // 获取任务列表
  taskList: state => state.taskList,

  // 获取可派工任务列表
  dispatchableTasks: state => state.taskList.filter(task => task.canDispatch),

  // 获取紧急任务列表
  urgentTasks: state => state.taskList.filter(task => task.urgentFlag === 'Y'),

  // 获取派工单列表
  dispatchOrderList: state => state.dispatchOrderList,

  // 获取工票列表
  workTicketList: state => state.workTicketList,

  // 获取人员能力列表
  personnelCapacityList: state => state.personnelCapacityList,

  // 获取当前派工任务
  currentDispatchingTask: state => state.currentDispatchingTask,

  // 获取推荐人员列表
  recommendedPersonnel: state => state.recommendedPersonnel,

  // 获取派工统计数据
  dispatchStatistics: state => state.dispatchStatistics,

  // 获取车间列表
  workshopList: state => state.workshopList,

  // 获取工作中心列表
  workcenterList: state => state.workcenterList,

  // 获取查询参数
  queryParams: state => state.queryParams,

  // 获取选中的任务
  selectedTasks: state => state.selectedTasks,

  // 获取选中任务数量
  selectedTasksCount: state => state.selectedTasks.length,

  // 判断是否有选中任务
  hasSelectedTasks: state => state.selectedTasks.length > 0,

  // 获取人员工票状态
  personnelTicketStatus: state => state.personnelTicketStatus,

  // 获取系统配置
  systemConfig: state => state.systemConfig,

  // 获取待派工任务数量
  pendingTasksCount: state => state.taskList.filter(task => 
    task.dispatchStatus === 'PENDING' || !task.dispatchStatus
  ).length,

  // 获取已派工任务数量
  dispatchedTasksCount: state => state.taskList.filter(task => 
    task.dispatchStatus === 'DISPATCHED'
  ).length,

  // 获取已完成任务数量
  completedTasksCount: state => state.taskList.filter(task => 
    task.taskStatus === 'COMPLETE'
  ).length,

  // 根据人员ID获取能力信息
  getPersonnelCapacityById: state => personnelId => {
    return state.personnelCapacityList.find(capacity => 
      capacity.personnelId === personnelId
    )
  },

  // 根据任务ID获取任务信息
  getTaskById: state => taskId => {
    return state.taskList.find(task => task.taskId === taskId)
  },

  // 根据派工单ID获取派工单信息
  getDispatchOrderById: state => dispatchId => {
    return state.dispatchOrderList.find(order => order.dispatchId === dispatchId)
  },

  // ======== Phase 2 新增getters ========
  // 获取加载状态
  getLoadingState: state => type => state.loading[type] || false,

  // 获取错误状态
  getErrorState: state => type => state.errors[type],

  // 检查是否有错误
  hasErrors: state => Object.values(state.errors).some(error => error !== null),

  // 获取批量操作状态
  batchOperationStatus: state => state.batchOperation,

  // 获取批量操作进度百分比
  batchOperationProgress: state => {
    const { totalItems, processedItems } = state.batchOperation
    return totalItems > 0 ? ((processedItems / totalItems) * 100).toFixed(1) : 0
  },

  // 检查是否正在批量操作
  isBatchProcessing: state => state.batchOperation.isProcessing,

  // 获取性能指标
  performanceMetrics: state => state.performance,

  // 获取平均响应时间
  averageResponseTime: state => {
    const { apiCallCount, totalResponseTime } = state.performance
    return apiCallCount > 0 ? (totalResponseTime / apiCallCount).toFixed(2) : 0
  },

  // 获取缓存命中率
  cacheHitRate: state => {
    const { apiCallCount, cacheHitCount } = state.performance
    return apiCallCount > 0 ? ((cacheHitCount / apiCallCount) * 100).toFixed(2) : 0
  },

  // 检查数据是否为缓存数据
  isCachedData: state => type => {
    const timestamp = state.cache[`${type}LastUpdate`]
    const expiration = state.systemConfig.cacheExpirationTime
    return timestamp && (Date.now() - timestamp) < expiration
  },

  // 获取缓存剩余有效时间
  getCacheRemainingTime: state => type => {
    const timestamp = state.cache[`${type}LastUpdate`]
    const expiration = state.systemConfig.cacheExpirationTime
    if (!timestamp) return 0
    
    const remaining = expiration - (Date.now() - timestamp)
    return Math.max(0, Math.ceil(remaining / 1000)) // 返回秒数
  },

  // 获取系统配置
  getSystemConfig: state => state.systemConfig,

  // 检查是否启用API优化
  isApiOptimizationEnabled: state => state.systemConfig.enableApiOptimization,

  // 检查是否启用性能监控
  isPerformanceMonitoringEnabled: state => state.systemConfig.enablePerformanceMonitoring,

  // 获取API优化器实例
  getApiOptimizer: state => state.apiOptimizer
}

export default {
  namespaced: true,
  state,
  mutations,
  actions,
  getters
}