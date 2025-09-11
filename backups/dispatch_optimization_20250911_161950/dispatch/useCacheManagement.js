/**
 * 缓存管理 Composable Hook - Vue 2 兼容版本
 * @author: Claude Code
 * @created: 2025-08-28
 * @description: 缓存管理相关业务逻辑
 * @version: 2.0.0 - Vue 2兼容版本
 */

/**
 * 缓存管理Hook - Vue 2兼容版本
 */

// 调试开关 - 设为 false 关闭所有调试日志
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

export function useCacheManagement() {
  // ==================== 响应式状态 ====================
  const state = {
    isInitialized: false,
    cacheSize: 0,
    maxCacheSize: 1000,
    hitCount: 0,
    missCount: 0,
    cleanupCount: 0
  }
  
  const cacheMap = new Map()

  // ==================== 核心方法 ====================
  
  /**
   * 初始化缓存系统
   */
  const initializeCache = () => {
    if (state.isInitialized) {
      debugLog('[useCacheManagement] 缓存系统已经初始化')
      return
    }
    
    debugLog('[useCacheManagement] 初始化缓存系统')
    state.isInitialized = true
    state.cacheSize = 0
    state.hitCount = 0
    state.missCount = 0
    state.cleanupCount = 0

    // 设置定期清理过期缓存
    setInterval(() => {
      cleanupExpiredCache()
    }, 5 * 60 * 1000) // 每5分钟清理一次
  }

  /**
   * 清空所有缓存
   */
  const clearAllCache = () => {
    const previousSize = cacheMap.size
    cacheMap.clear()
    state.cacheSize = 0
    debugLog(`[useCacheManagement] 已清空所有缓存，清理了 ${previousSize} 个缓存项`)
  }

  /**
   * 设置缓存
   * @param {string} key 缓存键
   * @param {any} value 缓存值
   * @param {number} expireTime 过期时间(毫秒)，默认30分钟
   */
  const setCache = (key, value, expireTime = 30 * 60 * 1000) => {
    // 检查缓存大小限制
    if (cacheMap.size >= state.maxCacheSize) {
      cleanupOldestCache()
    }

    const cacheItem = {
      data: value,
      timestamp: Date.now(),
      expireTime: expireTime ? Date.now() + expireTime : null,
      accessCount: 0,
      lastAccessed: Date.now()
    }
    
    const hadItem = cacheMap.has(key)
    cacheMap.set(key, cacheItem)
    
    if (!hadItem) {
      state.cacheSize++
    }
    
    debugLog(`[useCacheManagement] 设置缓存: ${key}`, {
      expireTime: expireTime ? new Date(cacheItem.expireTime).toLocaleString() : '永不过期',
      cacheSize: state.cacheSize
    })
  }

  /**
   * 获取缓存
   * @param {string} key 缓存键
   * @returns {any|null} 缓存值或null
   */
  const getCache = (key) => {
    const item = cacheMap.get(key)
    
    if (!item) {
      state.missCount++
      debugLog(`[useCacheManagement] 缓存未命中: ${key}`)
      return null
    }
    
    // 检查是否过期
    if (item.expireTime && Date.now() > item.expireTime) {
      cacheMap.delete(key)
      state.cacheSize--
      state.missCount++
      debugLog(`[useCacheManagement] 缓存已过期: ${key}`)
      return null
    }
    
    // 更新访问统计
    item.accessCount++
    item.lastAccessed = Date.now()
    state.hitCount++
    
    debugLog(`[useCacheManagement] 缓存命中: ${key}`, {
      accessCount: item.accessCount,
      hitRate: ((state.hitCount / (state.hitCount + state.missCount)) * 100).toFixed(2) + '%'
    })
    
    return item.data
  }

  /**
   * 删除指定缓存
   * @param {string} key 缓存键
   * @returns {boolean} 是否删除成功
   */
  const deleteCache = (key) => {
    const deleted = cacheMap.delete(key)
    if (deleted) {
      state.cacheSize--
      debugLog(`[useCacheManagement] 删除缓存: ${key}`)
    }
    return deleted
  }

  /**
   * 检查缓存是否存在
   * @param {string} key 缓存键
   * @returns {boolean} 是否存在
   */
  const hasCache = (key) => {
    const item = cacheMap.get(key)
    if (!item) return false
    
    // 检查是否过期
    if (item.expireTime && Date.now() > item.expireTime) {
      cacheMap.delete(key)
      state.cacheSize--
      return false
    }
    
    return true
  }

  /**
   * 清理过期的缓存项
   */
  const cleanupExpiredCache = () => {
    const now = Date.now()
    let cleanedCount = 0
    
    for (const [key, item] of cacheMap.entries()) {
      if (item.expireTime && now > item.expireTime) {
        cacheMap.delete(key)
        state.cacheSize--
        cleanedCount++
      }
    }
    
    if (cleanedCount > 0) {
      state.cleanupCount += cleanedCount
      debugLog(`[useCacheManagement] 清理过期缓存: ${cleanedCount} 个，剩余缓存: ${state.cacheSize} 个`)
    }
  }

  /**
   * 清理最老的缓存项（LRU策略）
   */
  const cleanupOldestCache = () => {
    let oldestKey = null
    let oldestTime = Date.now()
    
    for (const [key, item] of cacheMap.entries()) {
      if (item.lastAccessed < oldestTime) {
        oldestTime = item.lastAccessed
        oldestKey = key
      }
    }
    
    if (oldestKey) {
      cacheMap.delete(oldestKey)
      state.cacheSize--
      debugLog(`[useCacheManagement] 清理最老缓存: ${oldestKey}`)
    }
  }

  /**
   * 获取缓存统计信息
   * @returns {Object} 缓存统计
   */
  const getCacheStats = () => {
    const totalRequests = state.hitCount + state.missCount
    return {
      cacheSize: state.cacheSize,
      hitCount: state.hitCount,
      missCount: state.missCount,
      hitRate: totalRequests > 0 ? ((state.hitCount / totalRequests) * 100).toFixed(2) + '%' : '0%',
      cleanupCount: state.cleanupCount,
      maxCacheSize: state.maxCacheSize,
      isInitialized: state.isInitialized
    }
  }

  /**
   * 预热缓存 - 批量设置缓存
   * @param {Object} cacheData 缓存数据对象
   * @param {number} expireTime 过期时间
   */
  const warmupCache = (cacheData, expireTime = 30 * 60 * 1000) => {
    if (!cacheData || typeof cacheData !== 'object') {
      debugWarn('[useCacheManagement] 预热缓存数据格式无效')
      return
    }

    let warmedCount = 0
    Object.entries(cacheData).forEach(([key, value]) => {
      setCache(key, value, expireTime)
      warmedCount++
    })
    
    debugLog(`[useCacheManagement] 缓存预热完成，设置了 ${warmedCount} 个缓存项`)
  }

  // ==================== 返回公共接口 ====================
  return {
    // 状态访问器 - Vue 2兼容的getter模式
    get isInitialized() { return state.isInitialized },
    get cacheSize() { return state.cacheSize },
    get hitCount() { return state.hitCount },
    get missCount() { return state.missCount },
    
    // 核心方法
    initializeCache,
    clearAllCache,
    setCache,
    getCache,
    deleteCache,
    hasCache,
    
    // 管理方法
    cleanupExpiredCache,
    getCacheStats,
    warmupCache
  }
}