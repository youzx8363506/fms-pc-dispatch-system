/**
 * PersonnelUtilization Composable Hook - Vue 2 兼容版本
 * @author: Claude Code Assistant
 * @created: 2025-09-01
 * @description: 人员利用率计算和显示相关逻辑的组合式函数
 * 主要功能：
 * - 人员工时利用率计算
 * - 利用率样式类生成
 * - 时间格式化工具
 * - 标准工时更新管理
 * @version: v1.0
 */

import Vue from 'vue'


// 调试开关 - 设为 false 关闭所有调试日志
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

export function usePersonnelUtilization() {
  // ==================== 响应式状态管理 ====================
  
  const state = Vue.observable({
    // 利用率计算缓存
    utilizationCache: new Map(),
    
    // 缓存配置
    cacheConfig: {
      maxSize: 200,
      ttl: 60000 // 1分钟缓存
    },
    
    // 统计信息
    statistics: {
      calculateCount: 0,
      cacheHitCount: 0,
      lastClearTime: Date.now()
    }
  })

  // ==================== 内部工具方法 ====================

  /**
   * 格式化秒数为HH:mm:ss格式
   * @param {number} seconds 秒数
   * @returns {string} 格式化的时间字符串
   */
  const formatSecondsToHMS = (seconds) => {
    if (!seconds || isNaN(seconds) || seconds < 0) {
      return '00:00:00'
    }
    
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = Math.floor(seconds % 60)
    
    return [
      String(hours).padStart(2, '0'),
      String(minutes).padStart(2, '0'),
      String(secs).padStart(2, '0')
    ].join(':')
  }

  /**
   * 将时间字符串转换为分钟数
   * @param {string} timeString 时间字符串 (HH:mm 或 HH:mm:ss 或小数小时)
   * @returns {number} 分钟数
   */
  const parseTimeToMinutes = (timeString) => {
    if (!timeString) return 0
    
    // 处理数字类型（小数小时）
    if (typeof timeString === 'number') {
      return timeString * 60
    }
    
    // 处理字符串类型
    if (typeof timeString === 'string') {
      // 检查是否包含冒号（时间格式）
      if (timeString.includes(':')) {
        const parts = timeString.split(':')
        const hours = parseInt(parts[0]) || 0
        const minutes = parseInt(parts[1]) || 0
        return hours * 60 + minutes
      } else {
        // 纯数字字符串，当作小数小时处理
        const hours = parseFloat(timeString) || 0
        return hours * 60
      }
    }
    
    return 0
  }

  /**
   * 生成缓存键
   * @param {Object} personnel 人员信息
   * @returns {string} 缓存键
   */
  const generateCacheKey = (personnel) => {
    if (!personnel || !personnel.personnelId) return null
    
    // 基于人员ID、可用工时、派工信息生成缓存键
    const availableHours = personnel.availableWorkHours || '0'
    const dispatchInfo = personnel.dispatchInfo || {}
    const startTime = dispatchInfo.startTime || ''
    const endTime = dispatchInfo.endTime || ''
    const dispatchedHours = personnel.dispatchedHours || '0'
    
    return `${personnel.personnelId}_${availableHours}_${startTime}_${endTime}_${dispatchedHours}`
  }

  /**
   * 清理过期缓存
   */
  const clearExpiredCache = () => {
    const now = Date.now()
    const { ttl } = state.cacheConfig
    
    for (const [key, value] of state.utilizationCache.entries()) {
      if (now - value.timestamp > ttl) {
        state.utilizationCache.delete(key)
      }
    }
    
    // 控制缓存大小
    if (state.utilizationCache.size > state.cacheConfig.maxSize) {
      const entries = Array.from(state.utilizationCache.entries())
      entries.sort((a, b) => a[1].timestamp - b[1].timestamp)
      
      const toDelete = entries.slice(0, entries.length - state.cacheConfig.maxSize)
      toDelete.forEach(([key]) => state.utilizationCache.delete(key))
    }
    
    state.statistics.lastClearTime = now
  }

  // ==================== 核心业务方法 ====================

  /**
   * 获取利用率 - 从PersonnelTable迁移 (原35行逻辑)
   * @param {Object} personnel 人员信息
   * @param {boolean} useCache 是否使用缓存 (默认true)
   * @returns {string} 利用率百分比字符串
   */
  const getUtilizationRate = (personnel, useCache = true) => {
    if (!personnel) return '0%'
    
    // 尝试从缓存获取
    const cacheKey = generateCacheKey(personnel)
    if (useCache && cacheKey && state.utilizationCache.has(cacheKey)) {
      state.statistics.cacheHitCount++
      return state.utilizationCache.get(cacheKey).value
    }
    
    state.statistics.calculateCount++
    
    // 获取可用工时（分钟）
    let availableMinutes = 0
    if (personnel.availableWorkHours) {
      availableMinutes = parseTimeToMinutes(personnel.availableWorkHours)
    }
    
    // 获取派工工时（分钟）
    let dispatchedMinutes = 0
    
    // 优先使用派工信息中的开始结束时间
    if (personnel.dispatchInfo && personnel.dispatchInfo.startTime && personnel.dispatchInfo.endTime) {
      const startTime = personnel.dispatchInfo.startTime
      const endTime = personnel.dispatchInfo.endTime
      
      const startMinutes = parseTimeToMinutes(startTime)
      const endMinutes = parseTimeToMinutes(endTime)
      
      dispatchedMinutes = endMinutes - startMinutes
      if (dispatchedMinutes < 0) dispatchedMinutes += 24 * 60 // 跨天处理
    } 
    // 其次使用直接的派工工时字段
    else if (personnel.dispatchedHours) {
      dispatchedMinutes = parseTimeToMinutes(personnel.dispatchedHours)
    }
    
    // 计算利用率
    if (availableMinutes === 0) return '0%'
    
    const utilizationRate = ((dispatchedMinutes / availableMinutes) * 100).toFixed(1) + '%'
    
    // 缓存结果
    if (useCache && cacheKey) {
      state.utilizationCache.set(cacheKey, {
        value: utilizationRate,
        timestamp: Date.now()
      })
      
      // 定期清理缓存
      if (state.utilizationCache.size > state.cacheConfig.maxSize) {
        clearExpiredCache()
      }
    }
    
    return utilizationRate
  }

  /**
   * 获取利用率样式类 - 从PersonnelTable迁移 (原8行逻辑)
   * @param {Object} personnel 人员信息
   * @returns {string} CSS样式类名
   */
  const getUtilizationRateClass = (personnel) => {
    if (!personnel) return 'low-utilized'
    
    const rateString = getUtilizationRate(personnel)
    const rate = parseFloat(rateString.replace('%', ''))
    
    if (rate > 100) return 'over-utilized'
    if (rate > 80) return 'high-utilized' 
    if (rate > 60) return 'normal-utilized'
    return 'low-utilized'
  }

  /**
   * 获取利用率完整信息
   * @param {Object} personnel 人员信息
   * @returns {Object} 利用率信息对象
   */
  const getUtilizationInfo = (personnel) => {
    const rate = getUtilizationRate(personnel)
    const rateClass = getUtilizationRateClass(personnel)
    const numericRate = parseFloat(rate.replace('%', ''))
    
    return {
      rate,
      rateClass,
      numericRate,
      level: numericRate > 100 ? 'over' : 
             numericRate > 80 ? 'high' :
             numericRate > 60 ? 'normal' : 'low'
    }
  }

  /**
   * 更新人员标准工时 - 从PersonnelTable迁移 (原3行逻辑)
   * @param {string} personnelId 人员ID
   * @param {Object} standardTime 标准工时数据
   * @param {Function} setFn Vue.set函数
   * @param {Object} targetMap 目标映射对象
   */
  const updatePersonnelStandardTime = (personnelId, standardTime, setFn, targetMap) => {
    if (!personnelId || !setFn || !targetMap) {
      debugWarn('usePersonnelUtilization - updatePersonnelStandardTime: 缺少必需参数')
      return
    }
    
    try {
      setFn(targetMap, personnelId, standardTime)
    } catch (error) {
      debugError('usePersonnelUtilization - updatePersonnelStandardTime错误:', error)
    }
  }

  /**
   * 批量计算多个人员的利用率
   * @param {Array} personnelList 人员列表
   * @param {boolean} useCache 是否使用缓存
   * @returns {Array} 利用率信息数组
   */
  const batchCalculateUtilization = (personnelList, useCache = true) => {
    if (!Array.isArray(personnelList)) return []
    
    return personnelList.map(personnel => ({
      personnelId: personnel.personnelId,
      personnelName: personnel.personnelName,
      ...getUtilizationInfo(personnel)
    }))
  }

  /**
   * 获取利用率统计信息
   * @param {Array} personnelList 人员列表
   * @returns {Object} 统计信息
   */
  const getUtilizationStatistics = (personnelList) => {
    if (!Array.isArray(personnelList) || personnelList.length === 0) {
      return {
        totalCount: 0,
        avgRate: 0,
        overUtilized: 0,
        highUtilized: 0,
        normalUtilized: 0,
        lowUtilized: 0
      }
    }
    
    const utilizationInfoList = batchCalculateUtilization(personnelList)
    const totalCount = utilizationInfoList.length
    
    let totalRate = 0
    let overUtilized = 0
    let highUtilized = 0
    let normalUtilized = 0
    let lowUtilized = 0
    
    utilizationInfoList.forEach(info => {
      totalRate += info.numericRate
      
      switch (info.level) {
        case 'over': overUtilized++; break
        case 'high': highUtilized++; break
        case 'normal': normalUtilized++; break
        case 'low': lowUtilized++; break
      }
    })
    
    return {
      totalCount,
      avgRate: (totalRate / totalCount).toFixed(1),
      overUtilized,
      highUtilized,
      normalUtilized,
      lowUtilized
    }
  }

  // ==================== 状态管理方法 ====================

  /**
   * 清理所有缓存和状态
   */
  const clearAllCache = () => {
    state.utilizationCache.clear()
    state.statistics.calculateCount = 0
    state.statistics.cacheHitCount = 0
    state.statistics.lastClearTime = Date.now()
  }

  /**
   * 获取性能统计信息
   * @returns {Object} 性能统计
   */
  const getPerformanceStats = () => {
    const cacheHitRate = state.statistics.calculateCount > 0 
      ? (state.statistics.cacheHitCount / state.statistics.calculateCount * 100).toFixed(1)
      : '0'
      
    return {
      calculateCount: state.statistics.calculateCount,
      cacheHitCount: state.statistics.cacheHitCount,
      cacheHitRate: `${cacheHitRate}%`,
      cacheSize: state.utilizationCache.size,
      lastClearTime: new Date(state.statistics.lastClearTime).toISOString()
    }
  }

  // ==================== 返回公共接口 ====================

  return {
    // 状态访问器
    get cacheSize() { 
      return state.utilizationCache.size 
    },
    
    // 核心业务方法
    getUtilizationRate,
    getUtilizationRateClass,
    getUtilizationInfo,
    updatePersonnelStandardTime,
    
    // 批量处理方法
    batchCalculateUtilization,
    getUtilizationStatistics,
    
    // 工具方法
    formatSecondsToHMS,
    parseTimeToMinutes,
    
    // 状态管理
    clearAllCache,
    clearExpiredCache,
    getPerformanceStats
  }
}

// ==================== 类型定义和常量 ====================

/**
 * 利用率信息类型定义 (JSDoc)
 * @typedef {Object} UtilizationInfo
 * @property {string} rate 利用率百分比字符串 (如"85.2%")
 * @property {string} rateClass CSS样式类名
 * @property {number} numericRate 数值型利用率 (如85.2)
 * @property {string} level 利用率等级 ('over', 'high', 'normal', 'low')
 */

/**
 * 利用率统计信息类型定义 (JSDoc)
 * @typedef {Object} UtilizationStatistics
 * @property {number} totalCount 总人员数量
 * @property {string} avgRate 平均利用率
 * @property {number} overUtilized 超负荷人员数量
 * @property {number} highUtilized 高负荷人员数量
 * @property {number} normalUtilized 正常负荷人员数量
 * @property {number} lowUtilized 低负荷人员数量
 */

// 导出常量
export const UTILIZATION_CONSTANTS = {
  RATES: {
    OVER: 100,
    HIGH: 80,
    NORMAL: 60,
    LOW: 0
  },
  CLASSES: {
    OVER: 'over-utilized',
    HIGH: 'high-utilized', 
    NORMAL: 'normal-utilized',
    LOW: 'low-utilized'
  },
  DEFAULT_RATE: '0%',
  DEFAULT_CLASS: 'low-utilized'
}