/**
 * Phase 2 Task 3: API优化工具类
 * 
 * 功能特性:
 * - 请求合并和去重
 * - 批量请求处理
 * - 请求缓存机制
 * - 错误重试机制
 * - 请求队列管理
 * 
 * 作者: Claude Code Assistant
 * 创建时间: 2025-08-27
 * 版本: v2.0
 */

class ApiOptimizer {
  constructor(options = {}) {
    // 基础配置
    this.batchSize = options.batchSize || 10          // 批量请求大小
    this.batchDelay = options.batchDelay || 50        // 批量延迟时间(ms)
    this.maxRetries = options.maxRetries || 3         // 最大重试次数
    this.retryDelay = options.retryDelay || 1000      // 重试延迟(ms)
    this.cacheExpiry = options.cacheExpiry || 5 * 60 * 1000  // 缓存过期时间(5分钟)
    
    // 请求队列管理
    this.requestQueue = new Map()           // 待处理请求队列
    this.pendingRequests = new Map()        // 进行中的请求
    this.requestCache = new Map()           // 请求结果缓存
    this.cacheTimestamps = new Map()        // 缓存时间戳
    
    // 批量处理定时器
    this.batchTimers = new Map()
    
    // 统计信息
    this.stats = {
      totalRequests: 0,
      batchedRequests: 0,
      cachedRequests: 0,
      failedRequests: 0,
      retriedRequests: 0
    }
    
    console.log('ApiOptimizer 初始化完成:', {
      batchSize: this.batchSize,
      batchDelay: this.batchDelay,
      maxRetries: this.maxRetries,
      cacheExpiry: this.cacheExpiry
    })
  }
  
  /**
   * 优化的API请求方法
   * @param {string} key - 请求唯一标识
   * @param {Function} apiFunction - API调用函数
   * @param {Array} params - 请求参数
   * @param {Object} options - 选项配置
   * @returns {Promise} 请求结果Promise
   */
  async request(key, apiFunction, params = [], options = {}) {
    const requestId = this.generateRequestId(key, params)
    const now = Date.now()
    
    // 检查缓存
    const cachedResult = this.getCachedResult(requestId)
    if (cachedResult && !options.forceRefresh) {
      console.log(`ApiOptimizer - 缓存命中: ${requestId}`)
      this.stats.cachedRequests++
      return cachedResult
    }
    
    // 检查是否已有相同请求在进行中
    if (this.pendingRequests.has(requestId)) {
      console.log(`ApiOptimizer - 请求合并: ${requestId}`)
      return this.pendingRequests.get(requestId)
    }
    
    this.stats.totalRequests++
    
    // 根据配置决定是否使用批量处理
    if (options.enableBatch && this.shouldBatch(key, options)) {
      return this.addToBatch(key, apiFunction, params, options)
    } else {
      return this.executeSingleRequest(requestId, apiFunction, params, options)
    }
  }
  
  /**
   * 执行单个请求
   * @param {string} requestId - 请求ID
   * @param {Function} apiFunction - API函数
   * @param {Array} params - 参数
   * @param {Object} options - 选项
   * @returns {Promise} 请求结果
   */
  async executeSingleRequest(requestId, apiFunction, params, options) {
    const requestPromise = this.executeWithRetry(apiFunction, params, options)
    
    // 缓存进行中的请求
    this.pendingRequests.set(requestId, requestPromise)
    
    try {
      const result = await requestPromise
      
      // 缓存成功结果
      this.setCachedResult(requestId, result)
      
      console.log(`ApiOptimizer - 单个请求完成: ${requestId}`)
      return result
      
    } catch (error) {
      console.error(`ApiOptimizer - 请求失败: ${requestId}`, error)
      this.stats.failedRequests++
      throw error
      
    } finally {
      // 清理进行中的请求记录
      this.pendingRequests.delete(requestId)
    }
  }
  
  /**
   * 带重试机制的请求执行
   * @param {Function} apiFunction - API函数
   * @param {Array} params - 参数
   * @param {Object} options - 选项
   * @returns {Promise} 请求结果
   */
  async executeWithRetry(apiFunction, params, options) {
    let lastError = null
    let retryCount = 0
    const maxRetries = options.maxRetries || this.maxRetries
    
    while (retryCount <= maxRetries) {
      try {
        if (retryCount > 0) {
          console.log(`ApiOptimizer - 第${retryCount}次重试`)
          this.stats.retriedRequests++
          
          // 重试延迟
          await this.delay(this.retryDelay * retryCount)
        }
        
        return await apiFunction.apply(null, params)
        
      } catch (error) {
        lastError = error
        retryCount++
        
        // 检查是否应该重试
        if (!this.shouldRetry(error) || retryCount > maxRetries) {
          break
        }
        
        console.warn(`ApiOptimizer - 请求失败，准备重试: ${error.message}`)
      }
    }
    
    throw lastError
  }
  
  /**
   * 添加到批量处理队列
   * @param {string} key - 批量键
   * @param {Function} apiFunction - API函数
   * @param {Array} params - 参数
   * @param {Object} options - 选项
   * @returns {Promise} 请求结果Promise
   */
  addToBatch(key, apiFunction, params, options) {
    return new Promise((resolve, reject) => {
      // 初始化批量队列
      if (!this.requestQueue.has(key)) {
        this.requestQueue.set(key, [])
      }
      
      // 添加请求到队列
      const batchItem = {
        apiFunction,
        params,
        options,
        resolve,
        reject,
        timestamp: Date.now()
      }
      
      this.requestQueue.get(key).push(batchItem)
      
      // 设置批量处理定时器
      this.scheduleBatch(key)
    })
  }
  
  /**
   * 调度批量处理
   * @param {string} key - 批量键
   */
  scheduleBatch(key) {
    // 如果已有定时器，先清除
    if (this.batchTimers.has(key)) {
      clearTimeout(this.batchTimers.get(key))
    }
    
    // 设置新的定时器
    const timer = setTimeout(() => {
      this.processBatch(key)
    }, this.batchDelay)
    
    this.batchTimers.set(key, timer)
  }
  
  /**
   * 处理批量请求
   * @param {string} key - 批量键
   */
  async processBatch(key) {
    const queue = this.requestQueue.get(key)
    if (!queue || queue.length === 0) {
      return
    }
    
    console.log(`ApiOptimizer - 开始处理批量请求: ${key}, 数量: ${queue.length}`)
    
    // 清理定时器和队列
    this.batchTimers.delete(key)
    this.requestQueue.delete(key)
    
    // 按批量大小分组处理
    const batches = this.chunkArray(queue, this.batchSize)
    
    for (const batch of batches) {
      await this.executeBatch(batch)
    }
    
    this.stats.batchedRequests += queue.length
  }
  
  /**
   * 执行批量请求
   * @param {Array} batch - 批量请求数组
   */
  async executeBatch(batch) {
    const promises = batch.map(async (item) => {
      try {
        const result = await this.executeWithRetry(
          item.apiFunction, 
          item.params, 
          item.options
        )
        item.resolve(result)
        return { success: true, result }
      } catch (error) {
        item.reject(error)
        return { success: false, error }
      }
    })
    
    await Promise.allSettled(promises)
  }
  
  /**
   * 生成请求ID
   * @param {string} key - 请求键
   * @param {Array} params - 参数
   * @returns {string} 请求ID
   */
  generateRequestId(key, params) {
    const paramsString = JSON.stringify(params)
    const hash = this.hashString(paramsString)
    return `${key}_${hash}`
  }
  
  /**
   * 获取缓存结果
   * @param {string} requestId - 请求ID
   * @returns {*} 缓存结果或null
   */
  getCachedResult(requestId) {
    if (!this.requestCache.has(requestId)) {
      return null
    }
    
    const timestamp = this.cacheTimestamps.get(requestId)
    const now = Date.now()
    
    // 检查是否过期
    if (now - timestamp > this.cacheExpiry) {
      this.requestCache.delete(requestId)
      this.cacheTimestamps.delete(requestId)
      return null
    }
    
    return this.requestCache.get(requestId)
  }
  
  /**
   * 设置缓存结果
   * @param {string} requestId - 请求ID
   * @param {*} result - 结果
   */
  setCachedResult(requestId, result) {
    this.requestCache.set(requestId, result)
    this.cacheTimestamps.set(requestId, Date.now())
  }
  
  /**
   * 检查是否应该使用批量处理
   * @param {string} key - 请求键
   * @param {Object} options - 选项
   * @returns {boolean} 是否批量处理
   */
  shouldBatch(key, options) {
    // 如果明确禁用批量处理
    if (options.disableBatch) {
      return false
    }
    
    // 检查当前队列大小
    const currentQueue = this.requestQueue.get(key)
    return !currentQueue || currentQueue.length < this.batchSize
  }
  
  /**
   * 检查是否应该重试
   * @param {Error} error - 错误对象
   * @returns {boolean} 是否重试
   */
  shouldRetry(error) {
    // 网络错误或服务器错误应该重试
    const retryableCodes = [408, 429, 500, 502, 503, 504]
    
    if (error.response && error.response.status) {
      return retryableCodes.includes(error.response.status)
    }
    
    // 网络连接错误
    if (error.code === 'ECONNABORTED' || error.code === 'ENOTFOUND') {
      return true
    }
    
    return false
  }
  
  /**
   * 字符串哈希函数
   * @param {string} str - 输入字符串
   * @returns {string} 哈希值
   */
  hashString(str) {
    let hash = 0
    if (str.length === 0) return hash.toString()
    
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash // 转为32位整数
    }
    
    return Math.abs(hash).toString(36)
  }
  
  /**
   * 数组分块
   * @param {Array} array - 原数组
   * @param {number} size - 块大小
   * @returns {Array} 分块后的数组
   */
  chunkArray(array, size) {
    const chunks = []
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size))
    }
    return chunks
  }
  
  /**
   * 延迟函数
   * @param {number} ms - 延迟毫秒数
   * @returns {Promise} 延迟Promise
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
  
  /**
   * 清理过期缓存
   */
  cleanExpiredCache() {
    const now = Date.now()
    let cleanedCount = 0
    
    for (const [requestId, timestamp] of this.cacheTimestamps.entries()) {
      if (now - timestamp > this.cacheExpiry) {
        this.requestCache.delete(requestId)
        this.cacheTimestamps.delete(requestId)
        cleanedCount++
      }
    }
    
    if (cleanedCount > 0) {
      console.log(`ApiOptimizer - 清理过期缓存: ${cleanedCount} 条`)
    }
  }
  
  /**
   * 取消所有待处理的批量请求
   * @param {string} key - 批量键 (可选)
   */
  cancelPendingRequests(key = null) {
    if (key) {
      // 取消特定键的请求
      if (this.batchTimers.has(key)) {
        clearTimeout(this.batchTimers.get(key))
        this.batchTimers.delete(key)
      }
      
      const queue = this.requestQueue.get(key)
      if (queue) {
        queue.forEach(item => {
          item.reject(new Error('Request cancelled'))
        })
        this.requestQueue.delete(key)
      }
    } else {
      // 取消所有请求
      this.batchTimers.forEach(timer => clearTimeout(timer))
      this.batchTimers.clear()
      
      this.requestQueue.forEach(queue => {
        queue.forEach(item => {
          item.reject(new Error('Request cancelled'))
        })
      })
      this.requestQueue.clear()
    }
  }
  
  /**
   * 获取统计信息
   * @returns {Object} 统计数据
   */
  getStats() {
    const cacheHitRate = this.stats.totalRequests > 0
      ? (this.stats.cachedRequests / this.stats.totalRequests * 100).toFixed(2)
      : 0
    
    return {
      ...this.stats,
      cacheHitRate: `${cacheHitRate}%`,
      cacheSize: this.requestCache.size,
      pendingRequests: this.pendingRequests.size,
      queuedRequests: Array.from(this.requestQueue.values()).reduce((total, queue) => total + queue.length, 0)
    }
  }
  
  /**
   * 重置统计信息
   */
  resetStats() {
    this.stats = {
      totalRequests: 0,
      batchedRequests: 0,
      cachedRequests: 0,
      failedRequests: 0,
      retriedRequests: 0
    }
  }
  
  /**
   * 销毁优化器
   */
  destroy() {
    // 取消所有待处理的请求
    this.cancelPendingRequests()
    
    // 清理缓存
    this.requestCache.clear()
    this.cacheTimestamps.clear()
    this.pendingRequests.clear()
    
    console.log('ApiOptimizer - 已销毁')
  }
}

export default ApiOptimizer