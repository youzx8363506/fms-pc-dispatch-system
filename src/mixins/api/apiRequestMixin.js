/**
 * API请求处理Mixin
 * 提供统一的API请求、缓存、重试机制
 * 兼容Vue 2.6.12 Options API
 */

export default {
  data() {
    return {
      // 加载状态管理
      loadingStates: {
        personnel: false,
        workOrder: false,
        task: false,
        dispatch: false,
        general: false
      },
      
      // API缓存
      apiCache: new Map(),
      
      // 请求队列
      requestQueue: [],
      maxConcurrentRequests: 5,
      activeRequests: 0
    }
  },
  
  methods: {
    /**
     * 统一API请求方法
     * @param {Object} config - 请求配置
     * @returns {Promise}
     */
    async apiRequest(config = {}) {
      const {
        url,
        method = 'GET',
        data = null,
        params = null,
        cache = true,
        cacheKey = null,
        cacheTTL = 300000, // 5分钟
        retries = 3,
        retryDelay = 1000,
        loadingType = 'general'
      } = config;

      // 生成缓存键
      const finalCacheKey = cacheKey || this.generateCacheKey(url, method, data, params);
      
      // 检查缓存
      if (cache && method === 'GET') {
        const cached = this.getCachedResponse(finalCacheKey);
        if (cached) {
          return cached;
        }
      }

      // 设置加载状态
      this.setLoadingState(loadingType, true);

      try {
        const response = await this.executeRequestWithRetry({
          url,
          method,
          data,
          params,
          retries,
          retryDelay
        });

        // 缓存成功响应
        if (cache && method === 'GET' && response.data) {
          this.setCachedResponse(finalCacheKey, response, cacheTTL);
        }

        return response;
      } catch (error) {
        throw error;
      } finally {
        this.setLoadingState(loadingType, false);
      }
    },

    /**
     * 带重试的请求执行
     */
    async executeRequestWithRetry(config) {
      const { retries, retryDelay, ...requestConfig } = config;
      
      for (let attempt = 0; attempt <= retries; attempt++) {
        try {
          // 这里需要根据实际项目的HTTP客户端调整
          // 假设使用axios或类似的库
          const response = await this.$http(requestConfig);
          return response;
        } catch (error) {
          if (attempt === retries) {
            throw error;
          }
          
          // 延迟后重试
          await this.delay(retryDelay * Math.pow(2, attempt));
        }
      }
    },

    /**
     * 生成缓存键
     */
    generateCacheKey(url, method, data, params) {
      const key = `${method}:${url}`;
      if (params) {
        key += ':' + JSON.stringify(params);
      }
      if (data) {
        key += ':' + JSON.stringify(data);
      }
      return key;
    },

    /**
     * 获取缓存响应
     */
    getCachedResponse(cacheKey) {
      const cached = this.apiCache.get(cacheKey);
      if (cached && Date.now() < cached.expiry) {
        return cached.data;
      }
      if (cached) {
        this.apiCache.delete(cacheKey);
      }
      return null;
    },

    /**
     * 设置缓存响应
     */
    setCachedResponse(cacheKey, response, ttl) {
      this.apiCache.set(cacheKey, {
        data: response,
        expiry: Date.now() + ttl
      });
    },

    /**
     * 设置加载状态
     */
    setLoadingState(type, loading) {
      if (this.loadingStates.hasOwnProperty(type)) {
        this.loadingStates[type] = loading;
      }
    },

    /**
     * 延迟函数
     */
    delay(ms) {
      return new Promise(resolve => setTimeout(resolve, ms));
    },

    /**
     * 清理缓存
     */
    clearApiCache(pattern = null) {
      if (pattern) {
        for (const key of this.apiCache.keys()) {
          if (key.includes(pattern)) {
            this.apiCache.delete(key);
          }
        }
      } else {
        this.apiCache.clear();
      }
    }
  },

  beforeDestroy() {
    // 清理缓存
    this.clearApiCache();
  }
};