/**
 * 缓存管理Mixin
 * 提供多层缓存管理功能（内存、会话、本地存储）
 * 兼容Vue 2.6.12 Options API
 */

export default {
  data() {
    return {
      // 内存缓存
      memoryCache: new Map(),
      
      // 缓存配置
      cacheConfig: {
        personnel: {
          type: 'memory',
          ttl: 300000, // 5分钟
          maxSize: 100
        },
        workOrder: {
          type: 'memory', 
          ttl: 180000, // 3分钟
          maxSize: 50
        },
        task: {
          type: 'session',
          ttl: 600000, // 10分钟
          maxSize: 200
        },
        dispatch: {
          type: 'memory',
          ttl: 120000, // 2分钟
          maxSize: 150
        },
        system: {
          type: 'local',
          ttl: 86400000, // 24小时
          maxSize: 50
        }
      },
      
      // 缓存统计
      cacheStats: {
        hits: 0,
        misses: 0,
        sets: 0,
        evictions: 0
      }
    }
  },

  methods: {
    /**
     * 设置缓存
     * @param {string} key - 缓存键
     * @param {any} value - 缓存值
     * @param {string} category - 缓存分类
     * @param {number} customTTL - 自定义TTL
     */
    setCache(key, value, category = 'default', customTTL = null) {
      const config = this.cacheConfig[category] || this.cacheConfig.personnel;
      const ttl = customTTL || config.ttl;
      const cacheType = config.type;

      const cacheEntry = {
        value,
        timestamp: Date.now(),
        expiry: Date.now() + ttl,
        category,
        accessCount: 0
      };

      try {
        switch (cacheType) {
          case 'memory':
            this.setMemoryCache(key, cacheEntry, config.maxSize);
            break;
          case 'session':
            this.setSessionCache(key, cacheEntry);
            break;
          case 'local':
            this.setLocalCache(key, cacheEntry);
            break;
        }

        this.cacheStats.sets++;
      } catch (error) {
        console.warn('[Cache Manager] 设置缓存失败:', error);
      }
    },

    /**
     * 获取缓存
     * @param {string} key - 缓存键
     * @param {string} category - 缓存分类
     */
    getCache(key, category = 'default') {
      const config = this.cacheConfig[category] || this.cacheConfig.personnel;
      const cacheType = config.type;

      try {
        let cacheEntry = null;

        switch (cacheType) {
          case 'memory':
            cacheEntry = this.getMemoryCache(key);
            break;
          case 'session':
            cacheEntry = this.getSessionCache(key);
            break;
          case 'local':
            cacheEntry = this.getLocalCache(key);
            break;
        }

        if (cacheEntry) {
          // 检查是否过期
          if (Date.now() > cacheEntry.expiry) {
            this.deleteCache(key, category);
            this.cacheStats.misses++;
            return null;
          }

          // 更新访问计数
          cacheEntry.accessCount++;
          this.cacheStats.hits++;
          return cacheEntry.value;
        }

        this.cacheStats.misses++;
        return null;
      } catch (error) {
        console.warn('[Cache Manager] 获取缓存失败:', error);
        this.cacheStats.misses++;
        return null;
      }
    },

    /**
     * 删除缓存
     * @param {string} key - 缓存键
     * @param {string} category - 缓存分类
     */
    deleteCache(key, category = 'default') {
      const config = this.cacheConfig[category] || this.cacheConfig.personnel;
      const cacheType = config.type;

      try {
        switch (cacheType) {
          case 'memory':
            this.memoryCache.delete(key);
            break;
          case 'session':
            sessionStorage.removeItem(`cache_${key}`);
            break;
          case 'local':
            localStorage.removeItem(`cache_${key}`);
            break;
        }
      } catch (error) {
        console.warn('[Cache Manager] 删除缓存失败:', error);
      }
    },

    /**
     * 内存缓存操作
     */
    setMemoryCache(key, cacheEntry, maxSize) {
      // LRU淘汰策略
      if (this.memoryCache.size >= maxSize) {
        const firstKey = this.memoryCache.keys().next().value;
        this.memoryCache.delete(firstKey);
        this.cacheStats.evictions++;
      }

      this.memoryCache.set(key, cacheEntry);
    },

    getMemoryCache(key) {
      const entry = this.memoryCache.get(key);
      if (entry) {
        // LRU: 重新插入到末尾
        this.memoryCache.delete(key);
        this.memoryCache.set(key, entry);
      }
      return entry;
    },

    /**
     * 会话存储缓存操作
     */
    setSessionCache(key, cacheEntry) {
      sessionStorage.setItem(`cache_${key}`, JSON.stringify(cacheEntry));
    },

    getSessionCache(key) {
      const cached = sessionStorage.getItem(`cache_${key}`);
      return cached ? JSON.parse(cached) : null;
    },

    /**
     * 本地存储缓存操作
     */
    setLocalCache(key, cacheEntry) {
      localStorage.setItem(`cache_${key}`, JSON.stringify(cacheEntry));
    },

    getLocalCache(key) {
      const cached = localStorage.getItem(`cache_${key}`);
      return cached ? JSON.parse(cached) : null;
    },

    /**
     * 清空指定分类的缓存
     * @param {string} category - 缓存分类
     */
    clearCacheByCategory(category) {
      const config = this.cacheConfig[category];
      if (!config) return;

      try {
        switch (config.type) {
          case 'memory':
            // 清空内存中该分类的缓存
            for (const [key, entry] of this.memoryCache.entries()) {
              if (entry.category === category) {
                this.memoryCache.delete(key);
              }
            }
            break;
          case 'session':
            // 清空会话存储中的缓存
            this.clearStorageByPattern(sessionStorage, 'cache_');
            break;
          case 'local':
            // 清空本地存储中的缓存
            this.clearStorageByPattern(localStorage, 'cache_');
            break;
        }
      } catch (error) {
        console.warn('[Cache Manager] 清空缓存失败:', error);
      }
    },

    /**
     * 清空所有缓存
     */
    clearAllCache() {
      try {
        // 清空内存缓存
        this.memoryCache.clear();
        
        // 清空存储缓存
        this.clearStorageByPattern(sessionStorage, 'cache_');
        this.clearStorageByPattern(localStorage, 'cache_');
        
        // 重置统计
        this.cacheStats = {
          hits: 0,
          misses: 0,
          sets: 0,
          evictions: 0
        };
      } catch (error) {
        console.warn('[Cache Manager] 清空所有缓存失败:', error);
      }
    },

    /**
     * 按模式清空存储
     */
    clearStorageByPattern(storage, pattern) {
      const keysToRemove = [];
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (key && key.startsWith(pattern)) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach(key => storage.removeItem(key));
    },

    /**
     * 获取缓存统计信息
     */
    getCacheStats() {
      const hitRate = this.cacheStats.hits + this.cacheStats.misses > 0 
        ? (this.cacheStats.hits / (this.cacheStats.hits + this.cacheStats.misses) * 100).toFixed(2)
        : 0;

      return {
        ...this.cacheStats,
        hitRate: `${hitRate}%`,
        memorySize: this.memoryCache.size
      };
    },

    /**
     * 检查缓存是否存在且未过期
     * @param {string} key - 缓存键
     * @param {string} category - 缓存分类
     */
    hasCacheValid(key, category = 'default') {
      return this.getCache(key, category) !== null;
    }
  },

  beforeDestroy() {
    // 清理内存缓存
    this.memoryCache.clear();
  }
};