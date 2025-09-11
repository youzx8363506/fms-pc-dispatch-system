/**
 * Phase 2 数据加载优化 - 懒加载工具类
 * 
 * 功能特性：
 * - 分页懒加载机制
 * - 智能预加载策略  
 * - 数据缓存管理
 * - 加载状态控制
 * 
 * 作者: Claude Code Assistant
 * 创建时间: 2025-08-27
 * 版本: v2.0
 */

class LazyLoader {
  constructor(options = {}) {
    // 基础配置
    this.pageSize = options.pageSize || 20
    this.preloadThreshold = options.preloadThreshold || 0.8 // 滚动到80%时触发预加载
    this.maxCacheSize = options.maxCacheSize || 100 // 最大缓存页数
    this.cacheTTL = options.cacheTTL || 5 * 60 * 1000 // 缓存过期时间：5分钟
    
    // 状态管理
    this.currentPage = 1
    this.totalPages = 0
    this.totalCount = 0
    this.isLoading = false
    this.hasMore = true
    
    // 缓存系统
    this.cache = new Map() // 页面数据缓存
    this.cacheTimestamps = new Map() // 缓存时间戳
    this.preloadedPages = new Set() // 已预加载的页面
    
    // 加载策略
    this.loadingStrategies = {
      IMMEDIATE: 'immediate', // 立即加载
      VIEWPORT: 'viewport',   // 视口触发加载
      PREFETCH: 'prefetch'    // 预取加载
    }
    
    // 性能统计
    this.stats = {
      totalRequests: 0,
      cacheHits: 0,
      cacheMisses: 0,
      averageLoadTime: 0,
      totalLoadTime: 0
    }
    
    // 回调函数
    this.onDataLoad = options.onDataLoad || null
    this.onLoadStart = options.onLoadStart || null  
    this.onLoadEnd = options.onLoadEnd || null
    this.onError = options.onError || null
    
    console.log('LazyLoader 初始化完成:', {
      pageSize: this.pageSize,
      preloadThreshold: this.preloadThreshold,
      maxCacheSize: this.maxCacheSize,
      cacheTTL: this.cacheTTL
    })
  }
  
  /**
   * 加载指定页面数据
   * @param {number} page - 页码 
   * @param {object} filters - 过滤条件
   * @param {string} strategy - 加载策略
   * @returns {Promise<object>} 页面数据
   */
  async loadPage(page, filters = {}, strategy = this.loadingStrategies.IMMEDIATE) {
    const cacheKey = this.generateCacheKey(page, filters)
    const startTime = Date.now()
    
    // 检查缓存
    const cachedData = this.getCachedData(cacheKey)
    if (cachedData) {
      this.stats.cacheHits++
      console.log(`LazyLoader - 缓存命中 页面${page}:`, cachedData.data.length, '条记录')
      
      // 触发预加载
      this.triggerPreload(page, filters)
      return cachedData
    }
    
    this.stats.cacheMisses++
    
    // 防重复加载
    if (this.isLoading && strategy !== this.loadingStrategies.PREFETCH) {
      console.log('LazyLoader - 正在加载中，跳过重复请求')
      return { data: [], hasMore: this.hasMore }
    }
    
    try {
      this.isLoading = true
      this.stats.totalRequests++
      
      // 触发加载开始回调
      if (this.onLoadStart) {
        this.onLoadStart(page, strategy)
      }
      
      // 模拟数据加载 (实际项目中应该调用API)
      const result = await this.fetchPageData(page, filters)
      
      // 更新状态
      this.currentPage = page
      this.totalPages = Math.ceil(result.total / this.pageSize)
      this.totalCount = result.total
      this.hasMore = page < this.totalPages
      
      // 缓存数据
      this.setCachedData(cacheKey, result)
      
      // 清理过期缓存
      this.cleanExpiredCache()
      
      // 更新性能统计
      const loadTime = Date.now() - startTime
      this.stats.totalLoadTime += loadTime
      this.stats.averageLoadTime = this.stats.totalLoadTime / this.stats.totalRequests
      
      console.log(`LazyLoader - 页面${page}加载完成:`, {
        dataCount: result.data.length,
        loadTime: `${loadTime}ms`,
        strategy,
        cacheSize: this.cache.size
      })
      
      // 触发数据加载回调
      if (this.onDataLoad) {
        this.onDataLoad(result, page, strategy)
      }
      
      // 触发预加载
      this.triggerPreload(page, filters)
      
      return result
      
    } catch (error) {
      console.error('LazyLoader - 加载失败:', error)
      
      if (this.onError) {
        this.onError(error, page, strategy)
      }
      
      throw error
      
    } finally {
      this.isLoading = false
      
      // 触发加载结束回调
      if (this.onLoadEnd) {
        this.onLoadEnd(page, strategy)
      }
    }
  }
  
  /**
   * 预加载下一页数据
   * @param {number} currentPage - 当前页码
   * @param {object} filters - 过滤条件
   */
  async triggerPreload(currentPage, filters) {
    const nextPage = currentPage + 1
    
    // 检查是否需要预加载
    if (nextPage > this.totalPages || this.preloadedPages.has(nextPage)) {
      return
    }
    
    // 检查是否已在缓存中
    const cacheKey = this.generateCacheKey(nextPage, filters)
    if (this.cache.has(cacheKey)) {
      this.preloadedPages.add(nextPage)
      return
    }
    
    console.log(`LazyLoader - 触发预加载 页面${nextPage}`)
    
    try {
      // 异步预加载，不阻塞主流程
      setTimeout(async () => {
        await this.loadPage(nextPage, filters, this.loadingStrategies.PREFETCH)
        this.preloadedPages.add(nextPage)
      }, 100)
      
    } catch (error) {
      console.warn('LazyLoader - 预加载失败:', error)
    }
  }
  
  /**
   * 生成缓存键
   * @param {number} page - 页码
   * @param {object} filters - 过滤条件
   * @returns {string} 缓存键
   */
  generateCacheKey(page, filters) {
    const filterString = JSON.stringify(filters || {})
    return `page_${page}_${this.hashString(filterString)}`
  }
  
  /**
   * 获取缓存数据
   * @param {string} key - 缓存键
   * @returns {object|null} 缓存的数据或null
   */
  getCachedData(key) {
    if (!this.cache.has(key)) {
      return null
    }
    
    const timestamp = this.cacheTimestamps.get(key)
    const now = Date.now()
    
    // 检查是否过期
    if (now - timestamp > this.cacheTTL) {
      this.cache.delete(key)
      this.cacheTimestamps.delete(key)
      console.log('LazyLoader - 缓存已过期:', key)
      return null
    }
    
    return this.cache.get(key)
  }
  
  /**
   * 设置缓存数据
   * @param {string} key - 缓存键
   * @param {object} data - 数据
   */
  setCachedData(key, data) {
    // 检查缓存容量
    if (this.cache.size >= this.maxCacheSize) {
      this.clearOldestCache()
    }
    
    this.cache.set(key, data)
    this.cacheTimestamps.set(key, Date.now())
  }
  
  /**
   * 清理过期缓存
   */
  cleanExpiredCache() {
    const now = Date.now()
    let cleanedCount = 0
    
    for (const [key, timestamp] of this.cacheTimestamps.entries()) {
      if (now - timestamp > this.cacheTTL) {
        this.cache.delete(key)
        this.cacheTimestamps.delete(key)
        cleanedCount++
      }
    }
    
    if (cleanedCount > 0) {
      console.log(`LazyLoader - 清理过期缓存: ${cleanedCount} 条`)
    }
  }
  
  /**
   * 清理最旧的缓存
   */
  clearOldestCache() {
    let oldestKey = null
    let oldestTime = Date.now()
    
    for (const [key, timestamp] of this.cacheTimestamps.entries()) {
      if (timestamp < oldestTime) {
        oldestTime = timestamp
        oldestKey = key
      }
    }
    
    if (oldestKey) {
      this.cache.delete(oldestKey)
      this.cacheTimestamps.delete(oldestKey)
      console.log('LazyLoader - 清理最旧缓存:', oldestKey)
    }
  }
  
  /**
   * 模拟获取页面数据的API调用
   * @param {number} page - 页码
   * @param {object} filters - 过滤条件
   * @returns {Promise<object>} API响应数据
   */
  async fetchPageData(page, filters) {
    // 模拟网络延迟
    const delay = Math.random() * 200 + 100 // 100-300ms随机延迟
    await new Promise(resolve => setTimeout(resolve, delay))
    
    // 模拟数据生成 (实际项目中这里应该是真实的API调用)
    const startIndex = (page - 1) * this.pageSize
    const mockData = []
    
    for (let i = 0; i < this.pageSize; i++) {
      const index = startIndex + i
      mockData.push({
        id: index + 1,
        personnelId: 100 + index,
        personnelName: `员工${index + 1}`,
        teamId: Math.floor(Math.random() * 5) + 1,
        teamName: `班组${Math.floor(Math.random() * 5) + 1}`,
        hasSchedule: Math.random() > 0.2,
        workHours: `0${Math.floor(Math.random() * 9) + 1}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}:00`,
        // 添加过滤条件模拟
        ...this.applyFilters(filters, index)
      })
    }
    
    return {
      data: mockData,
      total: 200, // 模拟总数据量
      page: page,
      pageSize: this.pageSize,
      hasMore: page * this.pageSize < 200
    }
  }
  
  /**
   * 应用过滤条件到模拟数据
   * @param {object} filters - 过滤条件
   * @param {number} index - 数据索引
   * @returns {object} 附加的过滤字段
   */
  applyFilters(filters, index) {
    const result = {}
    
    if (filters.teamId) {
      result.teamId = filters.teamId
      result.teamName = `班组${filters.teamId}`
    }
    
    if (filters.workCenter) {
      result.workCenter = filters.workCenter
    }
    
    return result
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
   * 重置加载器状态
   */
  reset() {
    this.currentPage = 1
    this.totalPages = 0
    this.totalCount = 0
    this.isLoading = false
    this.hasMore = true
    this.cache.clear()
    this.cacheTimestamps.clear()
    this.preloadedPages.clear()
    
    console.log('LazyLoader - 状态已重置')
  }
  
  /**
   * 获取性能统计信息
   * @returns {object} 统计数据
   */
  getStats() {
    const cacheHitRate = this.stats.totalRequests > 0 
      ? (this.stats.cacheHits / (this.stats.cacheHits + this.stats.cacheMisses) * 100).toFixed(2)
      : 0
      
    return {
      ...this.stats,
      cacheHitRate: `${cacheHitRate}%`,
      cacheSize: this.cache.size,
      preloadedPages: this.preloadedPages.size
    }
  }
  
  /**
   * 销毁加载器
   */
  destroy() {
    this.reset()
    this.onDataLoad = null
    this.onLoadStart = null
    this.onLoadEnd = null
    this.onError = null
    
    console.log('LazyLoader - 已销毁')
  }
}

export default LazyLoader