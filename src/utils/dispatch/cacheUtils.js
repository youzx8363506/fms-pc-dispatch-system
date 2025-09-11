/**
 * 派工系统缓存管理工具函数
 * @author: Claude Code
 * @created: 2025-08-28
 * @description: 从WorkHourDispatchDialog.vue中提取的缓存相关工具函数
 * @version: 1.0.0
 */

/**
 * 缓存管理器类
 */
export class CacheManager {
  constructor(options = {}) {
    this.cache = new Map()
    this.defaultExpireTime = options.expireTime || 5 * 60 * 1000 // 默认5分钟过期
    this.maxSize = options.maxSize || 100 // 最大缓存条目数
    this.enableAutoClean = options.enableAutoClean !== false // 默认启用自动清理
    this.cleanInterval = options.cleanInterval || 60 * 1000 // 清理间隔1分钟
    
    // 启动自动清理
    if (this.enableAutoClean) {
      this.startAutoClean()
    }
  }
  
  /**
   * 生成缓存键
   * @param {string} prefix 前缀
   * @param {Object} params 参数对象
   * @returns {string} 缓存键
   */
  generateKey(prefix, params) {
    if (!params || typeof params !== 'object') {
      return `${prefix}_${String(params)}`
    }
    
    // 将参数对象转换为稳定的字符串键
    const sortedParams = Object.keys(params).sort().reduce((result, key) => {
      if (params[key] !== null && params[key] !== undefined) {
        result[key] = params[key]
      }
      return result
    }, {})
    
    return `${prefix}_${JSON.stringify(sortedParams)}`
  }
  
  /**
   * 获取缓存数据
   * @param {string} key 缓存键
   * @returns {any|null} 缓存的数据或null
   */
  get(key) {
    if (!this.cache.has(key)) {
      return null
    }
    
    const cached = this.cache.get(key)
    const now = Date.now()
    
    // 检查是否过期
    if (cached.expireTime && now > cached.expireTime) {
      this.cache.delete(key)
      return null
    }
    
    // 更新访问时间
    cached.lastAccessed = now
    
    return cached.data
  }
  
  /**
   * 设置缓存数据
   * @param {string} key 缓存键
   * @param {any} data 要缓存的数据
   * @param {number} expireTime 过期时间（毫秒），可选
   */
  set(key, data, expireTime = null) {
    // 如果缓存已满，清理最老的缓存
    if (this.cache.size >= this.maxSize) {
      this.cleanOldest()
    }
    
    const cacheEntry = {
      data,
      timestamp: Date.now(),
      lastAccessed: Date.now(),
      expireTime: expireTime ? Date.now() + expireTime : (this.defaultExpireTime ? Date.now() + this.defaultExpireTime : null)
    }
    
    this.cache.set(key, cacheEntry)
  }
  
  /**
   * 删除缓存项
   * @param {string} key 缓存键
   * @returns {boolean} 是否成功删除
   */
  delete(key) {
    return this.cache.delete(key)
  }
  
  /**
   * 检查缓存是否存在
   * @param {string} key 缓存键
   * @returns {boolean} 是否存在且未过期
   */
  has(key) {
    return this.get(key) !== null
  }
  
  /**
   * 清除指定前缀的缓存
   * @param {string} prefix 键前缀
   * @returns {number} 清除的数量
   */
  clearByPrefix(prefix) {
    if (!prefix) {
      return 0
    }
    
    let count = 0
    const keysToDelete = []
    
    this.cache.forEach((value, key) => {
      if (key.startsWith(prefix)) {
        keysToDelete.push(key)
      }
    })
    
    keysToDelete.forEach(key => {
      this.cache.delete(key)
      count++
    })
    
    return count
  }
  
  /**
   * 清除所有缓存
   */
  clear() {
    this.cache.clear()
  }
  
  /**
   * 清理过期的缓存
   * @returns {number} 清理的数量
   */
  cleanExpired() {
    const now = Date.now()
    let cleanCount = 0
    const keysToDelete = []
    
    this.cache.forEach((cached, key) => {
      if (cached.expireTime && now > cached.expireTime) {
        keysToDelete.push(key)
      }
    })
    
    keysToDelete.forEach(key => {
      this.cache.delete(key)
      cleanCount++
    })
    
    return cleanCount
  }
  
  /**
   * 清理最老的缓存项
   * @param {number} count 清理数量
   */
  cleanOldest(count = 1) {
    const entries = Array.from(this.cache.entries())
      .sort(([,a], [,b]) => a.lastAccessed - b.lastAccessed)
      .slice(0, count)
    
    entries.forEach(([key]) => {
      this.cache.delete(key)
    })
  }
  
  /**
   * 获取缓存统计信息
   * @returns {Object} 统计信息
   */
  getStats() {
    const now = Date.now()
    let expiredCount = 0
    let totalSize = 0
    
    this.cache.forEach(cached => {
      if (cached.expireTime && now > cached.expireTime) {
        expiredCount++
      }
      
      try {
        totalSize += JSON.stringify(cached.data).length
      } catch (e) {
        // 忽略无法序列化的数据
      }
    })
    
    return {
      total: this.cache.size,
      expired: expiredCount,
      valid: this.cache.size - expiredCount,
      maxSize: this.maxSize,
      totalSize,
      hitRate: this.hitCount / Math.max(this.accessCount, 1)
    }
  }
  
  /**
   * 启动自动清理
   */
  startAutoClean() {
    if (this.cleanTimer) {
      return
    }
    
    this.cleanTimer = setInterval(() => {
      const cleanCount = this.cleanExpired()
      if (cleanCount > 0) {
        console.log(`🧹 自动清理 ${cleanCount} 个过期缓存项`)
      }
    }, this.cleanInterval)
  }
  
  /**
   * 停止自动清理
   */
  stopAutoClean() {
    if (this.cleanTimer) {
      clearInterval(this.cleanTimer)
      this.cleanTimer = null
    }
  }
  
  /**
   * 销毁缓存管理器
   */
  destroy() {
    this.stopAutoClean()
    this.clear()
  }
}

/**
 * 创建缓存键生成器
 * @param {string} prefix 前缀
 * @returns {Function} 键生成函数
 */
export function createKeyGenerator(prefix) {
  return (params) => {
    if (!params || typeof params !== 'object') {
      return `${prefix}_${String(params)}`
    }
    
    const sortedParams = Object.keys(params).sort().reduce((result, key) => {
      if (params[key] !== null && params[key] !== undefined) {
        result[key] = params[key]
      }
      return result
    }, {})
    
    return `${prefix}_${JSON.stringify(sortedParams)}`
  }
}

/**
 * 专用的排班时长缓存管理器
 */
export class ScheduleDurationCache extends CacheManager {
  constructor(options = {}) {
    super({
      expireTime: options.expireTime || 5 * 60 * 1000,
      maxSize: options.maxSize || 50,
      ...options
    })
    this.keyGenerator = createKeyGenerator('schedule_duration')
  }
  
  /**
   * 生成排班时长缓存键
   * @param {Object} personnel 人员对象
   * @returns {string} 缓存键
   */
  generateScheduleKey(personnel) {
    return this.keyGenerator({
      personnelId: personnel.personnelId,
      teamId: personnel.teamId,
      shiftName: personnel.shiftName,
      shiftStartTime: personnel.shiftStartTime,
      shiftEndTime: personnel.shiftEndTime,
      scheduleData: personnel.scheduleData || 'default'
    })
  }
  
  /**
   * 获取排班时长缓存
   * @param {Object} personnel 人员对象
   * @returns {string|null} 缓存的时长或null
   */
  getScheduleDuration(personnel) {
    const key = this.generateScheduleKey(personnel)
    return this.get(key)
  }
  
  /**
   * 设置排班时长缓存
   * @param {Object} personnel 人员对象
   * @param {string} duration 计算的时长
   */
  setScheduleDuration(personnel, duration) {
    const key = this.generateScheduleKey(personnel)
    this.set(key, duration)
  }
}

/**
 * 专用的可用工时缓存管理器
 */
export class WorkHoursCache extends CacheManager {
  constructor(options = {}) {
    super({
      expireTime: options.expireTime || 5 * 60 * 1000,
      maxSize: options.maxSize || 50,
      ...options
    })
    this.keyGenerator = createKeyGenerator('available_work_hours')
  }
  
  /**
   * 生成工时缓存键
   * @param {Object} personnel 人员信息
   * @param {Object} stats 工时统计
   * @returns {string} 缓存键
   */
  generateWorkHoursKey(personnel, stats) {
    const safeStats = stats || {}
    
    return this.keyGenerator({
      personnelId: personnel.personnelId,
      personnelName: personnel.personnelName,
      shiftStartTime: personnel.shiftStartTime,
      shiftEndTime: personnel.shiftEndTime,
      assignedWorkHours: safeStats.assignedWorkHours || '00:00:00',
      attendanceDuration: safeStats.attendanceDuration || 'default'
    })
  }
  
  /**
   * 获取工时缓存
   * @param {Object} personnel 人员信息
   * @param {Object} stats 工时统计
   * @returns {any|null} 缓存的工时数据
   */
  getWorkHours(personnel, stats) {
    const key = this.generateWorkHoursKey(personnel, stats)
    return this.get(key)
  }
  
  /**
   * 设置工时缓存
   * @param {Object} personnel 人员信息
   * @param {Object} stats 工时统计
   * @param {any} workHours 工时数据
   */
  setWorkHours(personnel, stats, workHours) {
    const key = this.generateWorkHoursKey(personnel, stats)
    this.set(key, workHours)
  }
}

/**
 * 创建默认的派工缓存管理器实例
 */
export const defaultDispatchCache = new CacheManager({
  expireTime: 5 * 60 * 1000, // 5分钟过期
  maxSize: 100,
  enableAutoClean: true,
  cleanInterval: 60 * 1000 // 1分钟清理一次
})

/**
 * 创建排班时长缓存实例
 */
export const scheduleCache = new ScheduleDurationCache()

/**
 * 创建工时缓存实例
 */
export const workHoursCache = new WorkHoursCache()

/**
 * 缓存装饰器 - 用于方法级别的缓存
 * @param {CacheManager} cacheManager 缓存管理器
 * @param {Function} keyGenerator 键生成函数
 * @param {number} expireTime 过期时间
 * @returns {Function} 装饰器函数
 */
export function cached(cacheManager = defaultDispatchCache, keyGenerator, expireTime) {
  return function(target, propertyName, descriptor) {
    const originalMethod = descriptor.value
    
    descriptor.value = function(...args) {
      const key = keyGenerator ? keyGenerator(...args) : `${propertyName}_${JSON.stringify(args)}`
      
      // 尝试从缓存获取
      const cached = cacheManager.get(key)
      if (cached !== null) {
        return Promise.resolve(cached)
      }
      
      // 执行原方法
      const result = originalMethod.apply(this, args)
      
      // 如果是Promise，等待结果后缓存
      if (result && typeof result.then === 'function') {
        return result.then(data => {
          cacheManager.set(key, data, expireTime)
          return data
        })
      } else {
        // 直接缓存结果
        cacheManager.set(key, result, expireTime)
        return result
      }
    }
    
    return descriptor
  }
}

/**
 * 内存使用监控
 */
export class MemoryMonitor {
  constructor(cacheManager) {
    this.cacheManager = cacheManager
    this.checkInterval = 30 * 1000 // 30秒检查一次
    this.maxMemoryThreshold = 50 * 1024 * 1024 // 50MB阈值
    this.startMonitoring()
  }
  
  /**
   * 获取内存使用情况
   */
  getMemoryUsage() {
    if (typeof performance !== 'undefined' && performance.memory) {
      return {
        used: performance.memory.usedJSHeapSize,
        total: performance.memory.totalJSHeapSize,
        limit: performance.memory.jsHeapSizeLimit
      }
    }
    return null
  }
  
  /**
   * 开始内存监控
   */
  startMonitoring() {
    this.monitorTimer = setInterval(() => {
      const memory = this.getMemoryUsage()
      if (memory && memory.used > this.maxMemoryThreshold) {
        console.warn('🚨 内存使用过高，清理缓存:', memory)
        this.cacheManager.cleanExpired()
        this.cacheManager.cleanOldest(10) // 清理10个最老的缓存
      }
    }, this.checkInterval)
  }
  
  /**
   * 停止内存监控
   */
  stopMonitoring() {
    if (this.monitorTimer) {
      clearInterval(this.monitorTimer)
      this.monitorTimer = null
    }
  }
}