/**
 * API调用优化业务逻辑Composable Hook - Vue 2 兼容版本
 * @author: Claude Code
 * @created: 2025-08-28
 * @description: 从WorkHourDispatchDialog.vue中提取的API调用优化相关业务逻辑Hook函数
 * @version: 2.0.0 - Vue 2兼容版本
 */

import { dispatchCache, dispatchFormat } from '@/utils/dispatch'
import { Message } from 'element-ui'

/**
 * API优化业务逻辑Hook - Vue 2兼容版本
 * @param {Object} options 配置选项
 * @returns {Object} API优化业务逻辑对象
 */

// 调试开关 - 设为 false 关闭所有调试日志
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

export function useApiOptimization(options = {}) {
  // 配置选项
  const config = {
    enableBatching: true,
    enableCaching: true,
    enableRetry: true,
    enableLoadingState: true,
    batchSize: 10,
    batchDelay: 100,
    retryCount: 3,
    retryDelay: 1000,
    cacheTimeout: 5 * 60 * 1000, // 5分钟缓存
    requestTimeout: 30 * 1000, // 30秒请求超时
    ...options
  }
  
  // API优化状态 - Vue 2兼容版本
  const apiState = {
    // 请求状态管理
    activeRequests: new Map(),
    requestQueue: [],
    batchQueue: new Map(),
    
    // 加载状态
    globalLoading: false,
    specificLoading: {
      personnel: false,
      workHours: false,
      schedule: false,
      validation: false
    },
    
    // 错误状态
    apiErrors: new Map(),
    retryAttempts: new Map(),
    
    // 性能监控
    performanceMetrics: {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      cachedRequests: 0,
      batchedRequests: 0,
      averageResponseTime: 0,
      slowestRequest: { url: '', time: 0 },
      fastestRequest: { url: '', time: Infinity }
    },
    
    // 缓存统计
    cacheStats: {
      hits: 0,
      misses: 0,
      expired: 0,
      size: 0
    }
  }
  
  // 引用 - Vue 2兼容版本
  const requestCache = new dispatchCache.CacheManager({
    expireTime: config.cacheTimeout,
    maxSize: 100,
    enableAutoClean: true
  })
  
  let batchTimer = null
  let performanceTimer = null
  
  // 计算属性处理函数 - Vue 2兼容版本
  const getIsAnyLoading = () => {
    return apiState.globalLoading || Object.values(apiState.specificLoading).some(loading => loading)
  }
  
  const getCacheHitRate = () => {
    const total = apiState.cacheStats.hits + apiState.cacheStats.misses
    return total > 0 ? ((apiState.cacheStats.hits / total) * 100).toFixed(2) + '%' : '0%'
  }
  
  const getApiSuccessRate = () => {
    const { totalRequests, successfulRequests } = apiState.performanceMetrics
    return totalRequests > 0 ? ((successfulRequests / totalRequests) * 100).toFixed(2) + '%' : '0%'
  }
  
  const getPerformanceSummary = () => {
    const metrics = apiState.performanceMetrics
    return {
      totalRequests: metrics.totalRequests,
      successRate: getApiSuccessRate(),
      averageResponseTime: Math.round(metrics.averageResponseTime) + 'ms',
      cacheHitRate: getCacheHitRate(),
      batchedPercentage: metrics.totalRequests > 0 
        ? ((metrics.batchedRequests / metrics.totalRequests) * 100).toFixed(2) + '%' 
        : '0%'
    }
  }
  
  // 核心API优化方法
  
  /**
   * 优化的API请求函数
   * @param {Function} apiFunction API函数
   * @param {Object} params 请求参数
   * @param {Object} options 选项配置
   * @returns {Promise} 请求结果
   */
  async function optimizedRequest(apiFunction, params = {}, options = {}) {
    const requestOptions = {
      enableCache: config.enableCaching,
      enableRetry: config.enableRetry,
      enableBatch: config.enableBatching,
      loadingKey: null,
      cacheKey: null,
      timeout: config.requestTimeout,
      ...options
    }
    
    const startTime = Date.now()
    const requestId = generateRequestId(apiFunction.name, params)
    
    try {
      // 设置加载状态
      if (requestOptions.loadingKey) {
        setLoadingState(requestOptions.loadingKey, true)
      }
      
      // 检查缓存
      if (requestOptions.enableCache) {
        const cacheResult = await checkCache(apiFunction, params, requestOptions.cacheKey)
        if (cacheResult.found) {
          recordCacheHit()
          return cacheResult.data
        } else {
          recordCacheMiss()
        }
      }
      
      // 检查重复请求
      const duplicateRequest = checkDuplicateRequest(requestId)
      if (duplicateRequest) {
        return await duplicateRequest
      }
      
      // 执行请求
      const requestPromise = executeRequest(apiFunction, params, requestOptions)
      apiState.activeRequests.set(requestId, requestPromise)
      
      const result = await requestPromise
      
      // 缓存结果
      if (requestOptions.enableCache && result && result.code === 200) {
        cacheResult(apiFunction, params, result, requestOptions.cacheKey)
      }
      
      // 记录性能指标
      recordPerformanceMetrics(startTime, true, apiFunction.name)
      
      return result
      
    } catch (error) {
      // 记录错误
      recordApiError(requestId, error)
      recordPerformanceMetrics(startTime, false, apiFunction.name)
      
      // 重试逻辑
      if (requestOptions.enableRetry && shouldRetry(error, requestId)) {
        return await retryRequest(apiFunction, params, requestOptions, requestId)
      }
      
      throw error
      
    } finally {
      // 清理状态
      apiState.activeRequests.delete(requestId)
      
      if (requestOptions.loadingKey) {
        setLoadingState(requestOptions.loadingKey, false)
      }
    }
  }
  
  /**
   * 批量API请求
   * @param {Array} requests 请求列表
   * @param {Object} options 选项配置
   * @returns {Promise} 批量请求结果
   */
  async function batchRequest(requests, options = {}) {
    if (!config.enableBatching || !Array.isArray(requests) || requests.length === 0) {
      return Promise.all(requests.map(req => optimizedRequest(req.apiFunction, req.params, req.options)))
    }
    
    const batchOptions = {
      batchSize: config.batchSize,
      batchDelay: config.batchDelay,
      parallelBatches: true,
      ...options
    }
    
    const batches = []
    for (let i = 0; i < requests.length; i += batchOptions.batchSize) {
      batches.push(requests.slice(i, i + batchOptions.batchSize))
    }
    
    const batchResults = []
    
    if (batchOptions.parallelBatches) {
      // 并行执行批次
      const batchPromises = batches.map((batch, index) => 
        executeBatch(batch, index, batchOptions.batchDelay * index)
      )
      
      const results = await Promise.allSettled(batchPromises)
      results.forEach(result => {
        if (result.status === 'fulfilled') {
          batchResults.push(...result.value)
        } else {
          debugError('批次执行失败:', result.reason)
        }
      })
    } else {
      // 串行执行批次
      for (let i = 0; i < batches.length; i++) {
        try {
          const batchResult = await executeBatch(batches[i], i, batchOptions.batchDelay)
          batchResults.push(...batchResult)
        } catch (error) {
          debugError(`第${i + 1}个批次执行失败:`, error)
        }
      }
    }
    
    // 记录批量请求指标
    apiState.performanceMetrics.batchedRequests += requests.length
    
    return batchResults
  }
  
  /**
   * 执行单个批次
   * @param {Array} batch 批次请求
   * @param {number} batchIndex 批次索引
   * @param {number} delay 延迟时间
   * @returns {Promise} 批次结果
   */
  async function executeBatch(batch, batchIndex, delay = 0) {
    if (delay > 0) {
      await new Promise(resolve => setTimeout(resolve, delay))
    }
    
    debugLog(`🚀 执行第${batchIndex + 1}个批次，包含${batch.length}个请求`)
    
    const batchPromises = batch.map(request => 
      optimizedRequest(request.apiFunction, request.params, {
        ...request.options,
        enableBatch: false // 避免递归批处理
      })
    )
    
    return await Promise.all(batchPromises)
  }
  
  /**
   * 检查缓存
   * @param {Function} apiFunction API函数
   * @param {Object} params 参数
   * @param {string} customCacheKey 自定义缓存键
   * @returns {Object} 缓存结果
   */
  async function checkCache(apiFunction, params, customCacheKey) {
    const cacheKey = customCacheKey || generateCacheKey(apiFunction.name, params)
    const cachedData = requestCache.get(cacheKey)
    
    if (cachedData) {
      debugLog(`🎯 缓存命中: ${cacheKey}`)
      return {
        found: true,
        data: cachedData
      }
    }
    
    return {
      found: false,
      data: null
    }
  }
  
  /**
   * 缓存结果
   * @param {Function} apiFunction API函数
   * @param {Object} params 参数
   * @param {Object} result 结果
   * @param {string} customCacheKey 自定义缓存键
   */
  function cacheResult(apiFunction, params, result, customCacheKey) {
    const cacheKey = customCacheKey || generateCacheKey(apiFunction.name, params)
    requestCache.set(cacheKey, result)
    apiState.cacheStats.size = requestCache.cache.size
    debugLog(`💾 结果已缓存: ${cacheKey}`)
  }
  
  /**
   * 检查重复请求
   * @param {string} requestId 请求ID
   * @returns {Promise|null} 重复请求Promise
   */
  function checkDuplicateRequest(requestId) {
    return apiState.activeRequests.get(requestId) || null
  }
  
  /**
   * 执行API请求
   * @param {Function} apiFunction API函数
   * @param {Object} params 参数
   * @param {Object} options 选项
   * @returns {Promise} 请求Promise
   */
  async function executeRequest(apiFunction, params, options) {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => {
      controller.abort()
    }, options.timeout)
    
    try {
      const result = await apiFunction(params, {
        signal: controller.signal
      })
      
      clearTimeout(timeoutId)
      return result
      
    } catch (error) {
      clearTimeout(timeoutId)
      
      if (error.name === 'AbortError') {
        throw new Error('请求超时')
      }
      
      throw error
    }
  }
  
  /**
   * 重试请求
   * @param {Function} apiFunction API函数
   * @param {Object} params 参数
   * @param {Object} options 选项
   * @param {string} requestId 请求ID
   * @returns {Promise} 重试结果
   */
  async function retryRequest(apiFunction, params, options, requestId) {
    const currentAttempts = apiState.retryAttempts.get(requestId) || 0
    
    if (currentAttempts >= config.retryCount) {
      throw new Error(`请求重试次数已达上限 (${config.retryCount})`)
    }
    
    apiState.retryAttempts.set(requestId, currentAttempts + 1)
    
    // 指数退避延迟
    const delay = config.retryDelay * Math.pow(2, currentAttempts)
    await new Promise(resolve => setTimeout(resolve, delay))
    
    debugLog(`🔄 重试请求 ${requestId}，第${currentAttempts + 1}次尝试`)
    
    return await optimizedRequest(apiFunction, params, {
      ...options,
      enableRetry: currentAttempts + 1 < config.retryCount // 避免无限重试
    })
  }
  
  /**
   * 判断是否应该重试
   * @param {Error} error 错误信息
   * @param {string} requestId 请求ID
   * @returns {boolean} 是否重试
   */
  function shouldRetry(error, requestId) {
    const currentAttempts = apiState.retryAttempts.get(requestId) || 0
    
    if (currentAttempts >= config.retryCount) {
      return false
    }
    
    // 网络错误或服务器错误才重试
    if (error.code === 'NETWORK_ERROR' || 
        error.message.includes('timeout') ||
        error.message.includes('500') ||
        error.message.includes('502') ||
        error.message.includes('503')) {
      return true
    }
    
    return false
  }
  
  /**
   * 设置加载状态
   * @param {string} key 加载状态键
   * @param {boolean} loading 加载状态
   */
  function setLoadingState(key, loading) {
    if (key === 'global') {
      apiState.globalLoading = loading
    } else if (apiState.specificLoading.hasOwnProperty(key)) {
      apiState.specificLoading[key] = loading
    }
  }
  
  /**
   * 记录性能指标
   * @param {number} startTime 开始时间
   * @param {boolean} success 是否成功
   * @param {string} apiName API名称
   */
  function recordPerformanceMetrics(startTime, success, apiName) {
    const responseTime = Date.now() - startTime
    const metrics = apiState.performanceMetrics
    
    metrics.totalRequests++
    
    if (success) {
      metrics.successfulRequests++
    } else {
      metrics.failedRequests++
    }
    
    // 计算平均响应时间
    metrics.averageResponseTime = (
      (metrics.averageResponseTime * (metrics.totalRequests - 1) + responseTime) / 
      metrics.totalRequests
    )
    
    // 记录最快和最慢的请求
    if (responseTime > metrics.slowestRequest.time) {
      metrics.slowestRequest = { url: apiName, time: responseTime }
    }
    
    if (responseTime < metrics.fastestRequest.time) {
      metrics.fastestRequest = { url: apiName, time: responseTime }
    }
  }
  
  /**
   * 记录API错误
   * @param {string} requestId 请求ID
   * @param {Error} error 错误信息
   */
  function recordApiError(requestId, error) {
    apiState.apiErrors.set(requestId, {
      error,
      timestamp: Date.now(),
      attempts: apiState.retryAttempts.get(requestId) || 0
    })
    
    // 显示错误消息（可选）
    if (!error.message.includes('timeout') && !error.message.includes('重试')) {
      Message.error(dispatchFormat.errorDisplay(error))
    }
  }
  
  /**
   * 记录缓存命中
   */
  function recordCacheHit() {
    apiState.cacheStats.hits++
    apiState.performanceMetrics.cachedRequests++
  }
  
  /**
   * 记录缓存未命中
   */
  function recordCacheMiss() {
    apiState.cacheStats.misses++
  }
  
  /**
   * 生成请求ID
   * @param {string} functionName 函数名
   * @param {Object} params 参数
   * @returns {string} 请求ID
   */
  function generateRequestId(functionName, params) {
    const paramString = JSON.stringify(params, Object.keys(params).sort())
    return `${functionName}_${btoa(paramString).replace(/[^a-zA-Z0-9]/g, '').substring(0, 16)}`
  }
  
  /**
   * 生成缓存键
   * @param {string} functionName 函数名
   * @param {Object} params 参数
   * @returns {string} 缓存键
   */
  function generateCacheKey(functionName, params) {
    return requestCache.generateKey(functionName, params)
  }
  
  /**
   * 清除缓存
   * @param {string} pattern 缓存键模式
   */
  function clearCache(pattern) {
    if (pattern) {
      const count = requestCache.clearByPrefix(pattern)
      debugLog(`🧹 清除了${count}个匹配的缓存项`)
    } else {
      requestCache.clear()
      apiState.cacheStats = {
        hits: 0,
        misses: 0,
        expired: 0,
        size: 0
      }
      debugLog('🧹 已清除所有缓存')
    }
  }
  
  /**
   * 预热缓存
   * @param {Array} preloadRequests 预加载请求列表
   */
  async function preloadCache(preloadRequests) {
    if (!Array.isArray(preloadRequests) || preloadRequests.length === 0) {
      return
    }
    
    debugLog(`🔥 开始预热缓存，共${preloadRequests.length}个请求`)
    
    try {
      await batchRequest(preloadRequests.map(req => ({
        apiFunction: req.apiFunction,
        params: req.params,
        options: {
          ...req.options,
          enableCache: true,
          loadingKey: null // 预热时不显示加载状态
        }
      })))
      
      debugLog('✅ 缓存预热完成')
    } catch (error) {
      debugError('❌ 缓存预热失败:', error)
    }
  }
  
  /**
   * 获取API统计信息
   * @returns {Object} 统计信息
   */
  function getApiStatistics() {
    return {
      performance: getPerformanceSummary(),
      cache: {
        ...apiState.cacheStats,
        hitRate: getCacheHitRate()
      },
      errors: {
        total: apiState.apiErrors.size,
        recent: Array.from(apiState.apiErrors.entries())
          .filter(([, info]) => Date.now() - info.timestamp < 60000) // 最近1分钟的错误
          .length
      },
      activeRequests: apiState.activeRequests.size
    }
  }
  
  /**
   * 重置性能指标
   */
  function resetMetrics() {
    apiState.performanceMetrics = {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      cachedRequests: 0,
      batchedRequests: 0,
      averageResponseTime: 0,
      slowestRequest: { url: '', time: 0 },
      fastestRequest: { url: '', time: Infinity }
    }
    
    apiState.cacheStats = {
      hits: 0,
      misses: 0,
      expired: 0,
      size: requestCache.cache.size
    }
    
    apiState.apiErrors.clear()
    apiState.retryAttempts.clear()
  }
  
  // 生命周期管理 - Vue 2兼容版本
  const initApiOptimization = () => {
    // 启动性能监控
    performanceTimer = setInterval(() => {
      const stats = requestCache.getStats()
      apiState.cacheStats.expired = stats.expired
      apiState.cacheStats.size = stats.total
    }, 30000) // 每30秒更新一次
    
    debugLog('🚀 API优化系统已启动')
  }
  
  const destroyApiOptimization = () => {
    // 清理定时器
    if (batchTimer) {
      clearInterval(batchTimer)
      batchTimer = null
    }
    
    if (performanceTimer) {
      clearInterval(performanceTimer)
      performanceTimer = null
    }
    
    // 销毁缓存管理器
    requestCache.destroy()
    
    debugLog('🔚 API优化系统已关闭')
  }
  
  // 返回Hook接口 - Vue 2兼容版本
  return {
    // 响应式状态访问器 - Vue 2兼容的getter模式
    get apiState() { return apiState },
    
    // 计算属性访问器 - Vue 2兼容的getter模式
    get isAnyLoading() { return getIsAnyLoading() },
    get cacheHitRate() { return getCacheHitRate() },
    get apiSuccessRate() { return getApiSuccessRate() },
    get performanceSummary() { return getPerformanceSummary() },
    
    // 核心方法
    optimizedRequest,
    batchRequest,
    
    // 缓存管理
    clearCache,
    preloadCache,
    checkCache,
    cacheResult,
    
    // 状态管理
    setLoadingState,
    
    // 统计和监控
    getApiStatistics,
    resetMetrics,
    
    // 生命周期管理
    initApiOptimization,
    destroyApiOptimization,
    
    // 工具方法
    generateRequestId,
    generateCacheKey,
    
    // 配置
    config,
    
    // 缓存引用（用于高级操作）
    requestCache
  }
}