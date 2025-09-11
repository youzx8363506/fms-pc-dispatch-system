/**
 * Phase 2 Task 3: API优化配置文件
 * 
 * 统一管理API优化参数配置
 * 
 * 作者: Claude Code Assistant
 * 创建时间: 2025-08-27
 * 版本: v2.0
 */

// API优化器默认配置
export const DEFAULT_OPTIMIZER_CONFIG = {
  // 批量请求配置
  batchSize: 10,           // 批量请求大小
  batchDelay: 100,         // 批量延迟时间(ms)
  
  // 重试机制配置
  maxRetries: 3,           // 最大重试次数
  retryDelay: 1000,        // 重试延迟(ms)
  
  // 缓存配置
  cacheExpiry: 5 * 60 * 1000,  // 缓存过期时间(5分钟)
  
  // 性能监控
  enableStats: true,       // 启用统计功能
  logLevel: 'info'        // 日志级别: 'debug', 'info', 'warn', 'error'
}

// 人员派工场景专用配置
export const PERSONNEL_DISPATCH_CONFIG = {
  ...DEFAULT_OPTIMIZER_CONFIG,
  
  // 针对人员派工场景的优化
  batchSize: 5,            // 人员数据批量大小适中
  batchDelay: 50,          // 更短的批量延迟
  maxRetries: 2,           // 适度重试
  cacheExpiry: 3 * 60 * 1000,  // 3分钟缓存，数据时效性要求较高
  
  // 人员派工专用标识
  scenario: 'personnel-dispatch'
}

// 不同API类型的请求配置
export const API_REQUEST_CONFIGS = {
  // 人员数据加载
  PERSONNEL_DATA: {
    enableBatch: false,      // 人员数据不适合批量
    forceRefresh: false,     // 允许使用缓存
    maxRetries: 2
  },
  
  // 设备数据加载
  EQUIPMENT_DATA: {
    enableBatch: true,       // 设备数据适合批量处理
    forceRefresh: false,     // 允许使用缓存
    maxRetries: 1
  },
  
  // 班组数据加载
  TEAM_DATA: {
    enableBatch: true,       // 班组数据适合批量处理
    forceRefresh: false,     // 允许使用缓存
    maxRetries: 1
  },
  
  // 标准工时计算
  STANDARD_TIME_CALC: {
    enableBatch: true,       // 计算请求适合批量处理
    forceRefresh: true,      // 计算结果需要实时
    maxRetries: 1
  },
  
  // 批量派工提交
  BATCH_DISPATCH: {
    enableBatch: false,      // 提交操作不批量
    forceRefresh: true,      // 提交必须实时
    maxRetries: 2            // 重要操作多重试
  }
}

// API性能监控阈值配置
export const PERFORMANCE_THRESHOLDS = {
  // 响应时间阈值 (ms)
  responseTimeWarning: 2000,    // 响应时间警告阈值
  responseTimeError: 5000,      // 响应时间错误阈值
  
  // 缓存命中率阈值
  cacheHitRateTarget: 60,       // 目标缓存命中率 (%)
  cacheHitRateWarning: 40,      // 缓存命中率警告阈值 (%)
  
  // 错误率阈值
  errorRateWarning: 5,          // 错误率警告阈值 (%)
  errorRateError: 10,           // 错误率错误阈值 (%)
  
  // 重试率阈值
  retryRateWarning: 10,         // 重试率警告阈值 (%)
  retryRateError: 20            // 重试率错误阈值 (%)
}

// 生成API请求唯一标识的工具函数
export function generateApiKey(type, ...params) {
  return `${type}-${params.filter(p => p != null).join('-')}`
}

// 根据业务场景获取优化配置
export function getOptimizerConfig(scenario = 'default') {
  switch (scenario) {
    case 'personnel-dispatch':
      return PERSONNEL_DISPATCH_CONFIG
    default:
      return DEFAULT_OPTIMIZER_CONFIG
  }
}

// 根据API类型获取请求配置
export function getApiRequestConfig(apiType) {
  return API_REQUEST_CONFIGS[apiType] || {
    enableBatch: false,
    forceRefresh: false,
    maxRetries: 1
  }
}

// API优化器工厂函数
export function createApiOptimizer(scenario = 'default') {
  const ApiOptimizer = require('@/utils/ApiOptimizer').default
  const config = getOptimizerConfig(scenario)
  
  return new ApiOptimizer(config)
}

// 性能指标计算工具
export const PerformanceUtils = {
  /**
   * 计算API优化效果
   */
  calculateOptimizationEffect(stats) {
    const {
      totalRequests,
      cachedRequests, 
      batchedRequests,
      failedRequests,
      retriedRequests
    } = stats
    
    if (totalRequests === 0) return null
    
    return {
      cacheHitRate: ((cachedRequests / totalRequests) * 100).toFixed(2),
      batchRate: ((batchedRequests / totalRequests) * 100).toFixed(2), 
      errorRate: ((failedRequests / totalRequests) * 100).toFixed(2),
      retryRate: ((retriedRequests / totalRequests) * 100).toFixed(2)
    }
  },
  
  /**
   * 评估性能指标
   */
  evaluatePerformance(stats) {
    const effect = this.calculateOptimizationEffect(stats)
    if (!effect) return { level: 'unknown', suggestions: [] }
    
    const suggestions = []
    let level = 'good'
    
    // 评估缓存命中率
    const cacheHitRate = parseFloat(effect.cacheHitRate)
    if (cacheHitRate < PERFORMANCE_THRESHOLDS.cacheHitRateWarning) {
      level = 'warning'
      suggestions.push('缓存命中率偏低，建议调整缓存策略')
    }
    
    // 评估错误率
    const errorRate = parseFloat(effect.errorRate)
    if (errorRate > PERFORMANCE_THRESHOLDS.errorRateWarning) {
      level = errorRate > PERFORMANCE_THRESHOLDS.errorRateError ? 'error' : 'warning'
      suggestions.push('错误率偏高，建议检查网络和接口稳定性')
    }
    
    // 评估重试率
    const retryRate = parseFloat(effect.retryRate)
    if (retryRate > PERFORMANCE_THRESHOLDS.retryRateWarning) {
      level = retryRate > PERFORMANCE_THRESHOLDS.retryRateError ? 'error' : 'warning'
      suggestions.push('重试率偏高，建议优化接口性能')
    }
    
    return { level, suggestions, metrics: effect }
  }
}

export default {
  DEFAULT_OPTIMIZER_CONFIG,
  PERSONNEL_DISPATCH_CONFIG,
  API_REQUEST_CONFIGS,
  PERFORMANCE_THRESHOLDS,
  generateApiKey,
  getOptimizerConfig,
  getApiRequestConfig,
  createApiOptimizer,
  PerformanceUtils
}