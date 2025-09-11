/**
 * 派工时间冲突检测服务
 * 提供实时冲突检测、缓存管理、防抖处理等功能
 */
import request from '@/utils/request'

class ConflictDetectionService {
  constructor() {
    // 缓存配置
    this.cache = new Map()
    this.cacheTimeout = 30000 // 30秒缓存
    
    // 防抖配置
    this.debounceTimer = null
    this.debounceDelay = 500 // 500ms防抖
    
    // 请求队列，避免重复请求
    this.pendingRequests = new Map()
  }
  
  /**
   * 检测派工时间冲突（带防抖和缓存）
   * @param {Object} params 检测参数
   * @param {Boolean} immediate 是否立即执行（跳过防抖）
   * @returns {Promise} 冲突检测结果
   */
  async checkConflict(params, immediate = false) {
    // 参数验证
    if (!params.personnelId || !params.taskId || !params.planStartTime || !params.planEndTime) {
      return {
        hasConflict: false,
        message: '参数不完整，跳过冲突检测'
      }
    }
    
    // 生成缓存键
    const cacheKey = this.generateCacheKey(params)
    
    // 检查缓存
    if (!immediate && this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey)
      if (Date.now() - cached.timestamp < this.cacheTimeout) {
        console.log('使用缓存的冲突检测结果:', cacheKey)
        return cached.data
      }
    }
    
    // 检查是否有相同的请求正在进行
    if (this.pendingRequests.has(cacheKey)) {
      console.log('等待已有的冲突检测请求:', cacheKey)
      return this.pendingRequests.get(cacheKey)
    }
    
    // 防抖处理
    if (!immediate && this.debounceTimer) {
      clearTimeout(this.debounceTimer)
    }
    
    // 创建请求Promise
    const requestPromise = new Promise((resolve, reject) => {
      const doCheck = async () => {
        try {
          console.log('发起冲突检测请求:', params)
          
          const response = await request({
            url: '/mes/dispatch/personnel/check-conflict',
            method: 'post',
            data: {
              personnelId: params.personnelId,
              taskId: params.taskId,
              machineryId: params.machineryId || '',
              planStartTime: params.planStartTime,
              planEndTime: params.planEndTime,
              excludeDispatchId: params.excludeDispatchId || null
            }
          })
          
          // 处理响应数据
          const result = {
            hasConflict: response.data.hasConflict || false,
            conflictCount: response.data.conflictCount || 0,
            conflicts: response.data.conflicts || [],
            suggestions: response.data.suggestions || [],
            message: response.data.message || '',
            timestamp: Date.now()
          }
          
          // 缓存结果
          this.cache.set(cacheKey, {
            data: result,
            timestamp: Date.now()
          })
          
          // 清除待处理请求
          this.pendingRequests.delete(cacheKey)
          
          resolve(result)
        } catch (error) {
          console.error('冲突检测失败:', error)
          
          // 清除待处理请求
          this.pendingRequests.delete(cacheKey)
          
          // 返回错误状态
          const errorResult = {
            hasConflict: false,
            error: true,
            message: error.message || '冲突检测失败，请重试'
          }
          
          reject(errorResult)
        }
      }
      
      if (immediate) {
        doCheck()
      } else {
        this.debounceTimer = setTimeout(doCheck, this.debounceDelay)
      }
    })
    
    // 添加到待处理请求
    this.pendingRequests.set(cacheKey, requestPromise)
    
    return requestPromise
  }
  
  /**
   * 生成缓存键
   * @param {Object} params 参数对象
   * @returns {String} 缓存键
   */
  generateCacheKey(params) {
    return `${params.personnelId}-${params.taskId}-${params.machineryId || 'none'}-${params.planStartTime}-${params.planEndTime}-${params.excludeDispatchId || 'none'}`
  }
  
  /**
   * 清除缓存
   * @param {String} cacheKey 可选，指定清除的缓存键
   */
  clearCache(cacheKey = null) {
    if (cacheKey) {
      this.cache.delete(cacheKey)
    } else {
      this.cache.clear()
    }
    console.log('缓存已清除')
  }
  
  /**
   * 获取可用时间建议
   * @param {Object} params 查询参数
   * @returns {Promise} 可用时间段列表
   */
  async getAvailableTimeSlots(params) {
    try {
      const response = await request({
        url: '/mes/dispatch/personnel/available-slots',
        method: 'post',
        data: {
          personnelId: params.personnelId,
          taskId: params.taskId,
          machineryId: params.machineryId,
          targetDate: params.targetDate,
          duration: params.duration // 所需时长（分钟）
        }
      })
      
      return response.data || []
    } catch (error) {
      console.error('获取可用时间段失败:', error)
      return []
    }
  }
  
  /**
   * 批量检测多个时间段的冲突
   * @param {Array} timeSlots 时间段列表
   * @returns {Promise} 批量检测结果
   */
  async batchCheckConflicts(timeSlots) {
    const promises = timeSlots.map(slot => 
      this.checkConflict(slot, true) // immediate = true，跳过防抖
        .catch(error => ({
          ...slot,
          hasConflict: null,
          error: true,
          message: error.message
        }))
    )
    
    const results = await Promise.allSettled(promises)
    
    return results.map((result, index) => ({
      ...timeSlots[index],
      hasConflict: result.status === 'fulfilled' ? result.value.hasConflict : null,
      conflictCount: result.status === 'fulfilled' ? result.value.conflictCount : 0,
      error: result.status === 'rejected',
      message: result.status === 'rejected' ? result.reason : ''
    }))
  }
  
  /**
   * 获取冲突详情
   * @param {Object} conflict 冲突对象
   * @returns {Object} 格式化的冲突详情
   */
  formatConflictDetail(conflict) {
    return {
      dispatchId: conflict.dispatchId,
      dispatchCode: conflict.dispatchCode || `DISPATCH-${conflict.dispatchId}`,
      personnelName: conflict.personnelName || '未知人员',
      taskName: conflict.taskName || '未知任务',
      machineryName: conflict.machineryName || '无设备',
      planStartTime: conflict.planStartTime,
      planEndTime: conflict.planEndTime,
      conflictType: this.getConflictType(conflict),
      overlapDuration: this.calculateOverlapDuration(conflict),
      severity: this.getConflictSeverity(conflict)
    }
  }
  
  /**
   * 获取冲突类型
   * @param {Object} conflict 冲突对象
   * @returns {String} 冲突类型描述
   */
  getConflictType(conflict) {
    if (conflict.personnelId && conflict.taskId && conflict.machineryId) {
      return '完全冲突'
    } else if (conflict.personnelId && conflict.taskId) {
      return '人员任务冲突'
    } else if (conflict.personnelId && conflict.machineryId) {
      return '人员设备冲突'
    } else if (conflict.personnelId) {
      return '人员时间冲突'
    }
    return '时间冲突'
  }
  
  /**
   * 计算重叠时长（分钟）
   * @param {Object} conflict 冲突对象
   * @returns {Number} 重叠时长
   */
  calculateOverlapDuration(conflict) {
    if (!conflict.overlapDetails) return 0
    
    const start1 = new Date(conflict.overlapDetails.existingStart)
    const end1 = new Date(conflict.overlapDetails.existingEnd)
    const start2 = new Date(conflict.overlapDetails.newStart)
    const end2 = new Date(conflict.overlapDetails.newEnd)
    
    const overlapStart = Math.max(start1.getTime(), start2.getTime())
    const overlapEnd = Math.min(end1.getTime(), end2.getTime())
    
    return Math.max(0, Math.floor((overlapEnd - overlapStart) / (1000 * 60)))
  }
  
  /**
   * 获取冲突严重程度
   * @param {Object} conflict 冲突对象
   * @returns {String} 严重程度：low/medium/high
   */
  getConflictSeverity(conflict) {
    const overlapDuration = this.calculateOverlapDuration(conflict)
    
    if (overlapDuration < 30) {
      return 'low'
    } else if (overlapDuration < 120) {
      return 'medium'
    } else {
      return 'high'
    }
  }
  
  /**
   * 获取缓存统计信息
   * @returns {Object} 缓存统计
   */
  getCacheStats() {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
      timeout: this.cacheTimeout
    }
  }
  
  /**
   * 设置缓存超时时间
   * @param {Number} timeout 超时时间（毫秒）
   */
  setCacheTimeout(timeout) {
    this.cacheTimeout = timeout
  }
  
  /**
   * 设置防抖延迟时间
   * @param {Number} delay 延迟时间（毫秒）
   */
  setDebounceDelay(delay) {
    this.debounceDelay = delay
  }
  
  /**
   * 销毁服务（清理资源）
   */
  destroy() {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer)
      this.debounceTimer = null
    }
    this.cache.clear()
    this.pendingRequests.clear()
    console.log('冲突检测服务已销毁')
  }
}

// 导出单例实例
export default new ConflictDetectionService()