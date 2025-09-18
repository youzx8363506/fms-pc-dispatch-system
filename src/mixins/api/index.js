/**
 * API Mixin 集合
 * 提供完整的API处理、缓存管理、错误处理能力
 * 智能分流系统规则实现：分类、去重、分流、验证
 */

import apiRequestMixin from './apiRequestMixin'
import cacheManagerMixin from './cacheManagerMixin'
import errorHandlerMixin from './errorHandlerMixin'

// 完整版本 - 包含所有功能
export const fullApiMixin = {
  mixins: [
    apiRequestMixin,
    cacheManagerMixin, 
    errorHandlerMixin
  ],

  data() {
    return {
      // 智能分流系统状态
      distributionState: {
        requestCount: 0,
        lastRequestTime: null,
        activeRequests: new Set(),
        maxConcurrent: 5,
        rateLimitWindow: 60000, // 1分钟
        rateLimitCount: 100
      }
    }
  },

  methods: {
    /**
     * 增强的API请求方法
     * 集成智能分流系统规则
     */
    async enhancedApiRequest(config = {}) {
      const {
        classification = 'general',
        enableDeduplication = true,
        enableDistribution = true,
        enableValidation = true,
        ...apiConfig
      } = config;

      try {
        // 1. 分类 (Classification)
        const classifiedConfig = this.classifyRequest(apiConfig, classification);
        
        // 2. 去重 (Deduplication)  
        if (enableDeduplication) {
          const cached = await this.checkDuplication(classifiedConfig);
          if (cached) return cached;
        }

        // 3. 分流 (Distribution)
        if (enableDistribution) {
          await this.manageDistribution(classifiedConfig);
        }

        // 4. 验证 (Validation)
        if (enableValidation) {
          this.validateRequest(classifiedConfig);
        }

        // 执行API请求
        const response = await this.apiRequest(classifiedConfig);
        
        // 更新分流统计
        this.updateDistributionStats();
        
        return response;
      } catch (error) {
        // 统一错误处理
        this.handleError(error, {
          classification,
          config: apiConfig,
          timestamp: Date.now()
        });
        throw error;
      }
    },

    /**
     * 1. 分类 (Classification) - 按业务类型分类请求
     */
    classifyRequest(config, classification) {
      const classificationMap = {
        personnel: {
          category: 'personnel',
          priority: 'high',
          timeout: 30000,
          retries: 3
        },
        workOrder: {
          category: 'workOrder', 
          priority: 'high',
          timeout: 30000,
          retries: 3
        },
        task: {
          category: 'task',
          priority: 'medium',
          timeout: 20000,
          retries: 2
        },
        dispatch: {
          category: 'dispatch',
          priority: 'high',
          timeout: 30000,
          retries: 3
        },
        system: {
          category: 'system',
          priority: 'low', 
          timeout: 10000,
          retries: 1
        },
        general: {
          category: 'general',
          priority: 'medium',
          timeout: 20000,
          retries: 2
        }
      };

      const classConfig = classificationMap[classification] || classificationMap.general;
      
      return {
        ...config,
        classification,
        ...classConfig,
        // 保持原有配置优先级
        timeout: config.timeout || classConfig.timeout,
        retries: config.retries !== undefined ? config.retries : classConfig.retries
      };
    },

    /**
     * 2. 去重 (Deduplication) - 检查重复请求
     */
    async checkDuplication(config) {
      const requestKey = this.generateRequestKey(config);
      
      // 检查是否有相同的进行中请求
      if (this.distributionState.activeRequests.has(requestKey)) {
        console.log('[Deduplication] 发现重复请求，等待现有请求完成');
        return this.waitForActiveRequest(requestKey);
      }

      // 检查缓存
      const cached = this.getCache(requestKey, config.category);
      if (cached) {
        console.log('[Deduplication] 返回缓存结果');
        return cached;
      }

      // 标记请求为进行中
      this.distributionState.activeRequests.add(requestKey);
      
      return null;
    },

    /**
     * 3. 分流 (Distribution) - 负载均衡和并发控制
     */
    async manageDistribution(config) {
      // 检查并发限制
      while (this.distributionState.activeRequests.size >= this.distributionState.maxConcurrent) {
        console.log('[Distribution] 达到并发限制，等待');
        await this.delay(100);
      }

      // 检查频率限制
      await this.checkRateLimit();
      
      // 根据优先级调整等待时间
      if (config.priority === 'low') {
        await this.delay(50); // 低优先级请求稍微延迟
      }
    },

    /**
     * 4. 验证 (Validation) - 请求验证
     */
    validateRequest(config) {
      // 验证必要参数
      if (!config.url) {
        throw new Error('[Validation] 缺少必要的URL参数');
      }

      // 验证请求方法
      const validMethods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'];
      if (config.method && !validMethods.includes(config.method.toUpperCase())) {
        throw new Error(`[Validation] 不支持的请求方法: ${config.method}`);
      }

      // 验证数据格式
      if (config.data && typeof config.data !== 'object') {
        throw new Error('[Validation] 请求数据格式错误');
      }
    },

    /**
     * 生成请求唯一键
     */
    generateRequestKey(config) {
      const keyData = {
        url: config.url,
        method: config.method || 'GET',
        params: config.params,
        data: config.data
      };
      return btoa(JSON.stringify(keyData));
    },

    /**
     * 等待进行中的请求
     */
    async waitForActiveRequest(requestKey) {
      return new Promise((resolve, reject) => {
        const checkInterval = setInterval(() => {
          if (!this.distributionState.activeRequests.has(requestKey)) {
            clearInterval(checkInterval);
            // 尝试从缓存获取结果
            const cached = this.getCache(requestKey);
            if (cached) {
              resolve(cached);
            } else {
              reject(new Error('等待的请求未返回预期结果'));
            }
          }
        }, 100);

        // 超时处理
        setTimeout(() => {
          clearInterval(checkInterval);
          reject(new Error('等待请求超时'));
        }, 30000);
      });
    },

    /**
     * 检查频率限制
     */
    async checkRateLimit() {
      const now = Date.now();
      const windowStart = now - this.distributionState.rateLimitWindow;
      
      // 这里应该检查时间窗口内的请求数
      // 简化实现：检查请求间隔
      if (this.distributionState.lastRequestTime && 
          now - this.distributionState.lastRequestTime < 10) {
        await this.delay(10);
      }
      
      this.distributionState.lastRequestTime = now;
    },

    /**
     * 更新分流统计
     */
    updateDistributionStats() {
      this.distributionState.requestCount++;
    },

    /**
     * 获取智能分流系统统计
     */
    getDistributionStats() {
      return {
        ...this.distributionState,
        cacheStats: this.getCacheStats(),
        errorStats: this.getCurrentError()
      };
    }
  }
};

// 轻量版本 - 仅包含基础功能
export const lightApiMixin = {
  mixins: [apiRequestMixin, errorHandlerMixin]
};

// 缓存专用版本
export const cacheOnlyMixin = cacheManagerMixin;

// 错误处理专用版本  
export const errorOnlyMixin = errorHandlerMixin;

// 默认导出完整版本
export default fullApiMixin;