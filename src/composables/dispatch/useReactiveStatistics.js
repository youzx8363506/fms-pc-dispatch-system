// useReactiveStatistics.js - 响应式统计计算增强方案
// 解决统计数据不实时更新的问题

import Vue from 'vue'
import { usePersonnelStatistics } from './usePersonnelStatistics.js'
import { getPersonnelDispatchedHours } from '@/api/mes/dispatch/personnel'

// 调试开关 - 只显示已排字段相关日志
const DEBUG_ENABLED = true
const debugLog = (message, ...args) => {
  if (DEBUG_ENABLED && (message.includes('已排工时') || message.includes('已排字段') || message.includes('dispatched hours from database') || message.includes('数据库查询'))) {
    // console.log(`[已排字段] ${message}`, ...args)
  }
}

/**
 * 🔧 新增：将HH:mm:ss格式转换为小时数
 * @param {string} timeString - HH:mm:ss格式的时间字符串
 * @returns {number} 小时数
 */
function convertTimeStringToHours(timeString) {
  if (!timeString || typeof timeString !== 'string') return 0
  
  const parts = timeString.split(':')
  if (parts.length !== 3) return 0
  
  const hours = parseInt(parts[0], 10) || 0
  const minutes = parseInt(parts[1], 10) || 0
  const seconds = parseInt(parts[2], 10) || 0
  
  return hours + (minutes / 60) + (seconds / 3600)
}

/**
 * 解析日期时间字符串
 * @param {string} dateTimeStr - 日期时间字符串
 * @returns {Date|null} Date对象或null
 */
function parseDateTime(dateTimeStr) {
  if (!dateTimeStr) return null
  
  try {
    // 处理各种日期时间格式
    if (dateTimeStr instanceof Date) {
      return dateTimeStr
    }
    
    // 处理 ISO 格式
    if (dateTimeStr.includes('T')) {
      return new Date(dateTimeStr)
    }
    
    // 处理空格分隔的日期时间
    if (dateTimeStr.includes(' ')) {
      // 修复单位数小时的问题：将 "8:00:00" 转换为 "08:00:00"
      let fixedTimeStr = dateTimeStr
      const parts = fixedTimeStr.split(' ')
      if (parts.length === 2) {
        const [datePart, timePart] = parts
        // 检查时间部分是否需要补零
        const timeMatch = timePart.match(/^(\d{1,2}):(\d{2}):(\d{2})$/)
        if (timeMatch) {
          const [_, hours, minutes, seconds] = timeMatch
          const paddedTime = `${hours.padStart(2, '0')}:${minutes}:${seconds}`
          fixedTimeStr = `${datePart} ${paddedTime}`
        }
      }
      
      return new Date(fixedTimeStr.replace(' ', 'T'))
    }
    
    // 处理仅时间格式 (如 "20:00:00" 或 "08:00:00")
    if (typeof dateTimeStr === 'string' && dateTimeStr.match(/^\d{1,2}:\d{2}:\d{2}$/)) {
      const today = new Date()
      const [hours, minutes, seconds] = dateTimeStr.split(':').map(Number)
      return new Date(today.getFullYear(), today.getMonth(), today.getDate(), hours, minutes, seconds)
    }
    
    // 尝试直接解析
    return new Date(dateTimeStr)
    
  } catch (error) {
    console.error('[parseDateTime] 解析失败:', error)
    return null
  }
}

export function useReactiveStatistics() {
  
  // 获取基础统计计算方法
  const baseStatistics = usePersonnelStatistics()
  
  // 创建响应式状态管理
  const state = Vue.observable({
    // 统计触发器 - 用于强制重新计算
    statisticsVersion: 0,
    // 数据映射缓存
    dataMapping: new Map(),
    // 计算结果缓存
    cachedResults: {},
    // 数据库查询的已排工时缓存
    dbDispatchedHours: {},
    // 数据库查询状态
    isQuerying: false
  })
  
  /**
   * 触发统计数据重新计算
   * 通过改变版本号来强制所有依赖的计算属性重新计算
   */
  const triggerStatisticsUpdate = () => {
    state.statisticsVersion++
    state.cachedResults = {} // 清空缓存
    debugLog(`[统计更新] 触发统计重新计算 v${state.statisticsVersion}`)
  }
  
  /**
   * 查询数据库中的已排工时
   * @param {Array} personnelIds - 人员ID数组
   * @param {Object} options - 查询选项
   * @returns {Promise} 查询结果
   */
  const queryDispatchedHoursFromDB = async (personnelIds, options = {}) => {
    if (!personnelIds || personnelIds.length === 0) {
      debugLog('[数据库查询] 无人员ID，跳过查询')
      return {}
    }

    // 如果正在查询，直接返回缓存
    if (state.isQuerying) {
      debugLog('[数据库查询] 正在查询中，返回缓存数据')
      return state.dbDispatchedHours
    }

    try {
      state.isQuerying = true
      debugLog(`[数据库查询] 开始查询已排工时，人员数量: ${personnelIds.length}`, personnelIds)

      // 🔧 修复时区问题：使用本地时间而不是UTC时间
      const currentDate = new Date()
      // ✅ 使用本地日期，避免UTC时区转换问题
      const correctLocalDate = currentDate.toLocaleDateString('en-CA') // YYYY-MM-DD格式的本地日期
      const finalDate = options.date || correctLocalDate

      const params = {
        personnelIds: personnelIds.join(','), // 转换数组为逗号分隔的字符串
        date: finalDate, // 使用修复时区后的日期
        excludeTaskId: options.excludeTaskId // 排除当前任务
      }

      const response = await getPersonnelDispatchedHours(params)
      
      // 🔧 详细输出JSON格式的接口返回数据
      console.log('=== personnel/dispatched-hours 接口返回数据 START ===')
      console.log('请求参数:', JSON.stringify(params, null, 2))
      console.log('响应完整数据:', JSON.stringify(response, null, 2))
      
      if (response && response.data) {
        console.log('响应data字段:', JSON.stringify(response.data, null, 2))
        if (Array.isArray(response.data)) {
          response.data.forEach((item, index) => {
            console.log(`数据项[${index}]:`, JSON.stringify(item, null, 2))
          })
        }
      }
      console.log('=== personnel/dispatched-hours 接口返回数据 END ===')
      
      debugLog('[数据库查询] 接口调用完成', { 
        date: params.date, 
        personnelCount: params.personnelIds.split(',').length,
        dataCount: response?.data?.length || 0 
      })

      if (response && response.code === 200 && response.data) {
        // 转换数组数据为对象映射格式，方便查找
        const dispatchedHoursMap = {}
        if (Array.isArray(response.data)) {
          response.data.forEach(item => {
            if (item.personnelId) {
              dispatchedHoursMap[item.personnelId] = item
            }
          })
        }
        
        // 更新缓存
        state.dbDispatchedHours = dispatchedHoursMap
        debugLog('[数据库查询] 已转换并更新缓存:', state.dbDispatchedHours)
        return dispatchedHoursMap
      } else {
        console.warn('[数据库查询] 查询失败或无数据:', response)
        return {}
      }

    } catch (error) {
      console.error('[数据库查询] 查询已排工时失败:', error)
      return {}
    } finally {
      state.isQuerying = false
    }
  }

  /**
   * 从多个数据源获取人员的实际派工工时
   * 这是解决数据源断层问题的核心方法
   * @param {Object} personnel - 人员信息对象
   * @param {Object} personnelEquipmentMap - 人员设备映射
   * @param {Object} personnelStandardTimeMap - 人员标准工时映射  
   * @param {Object} personnelDispatchMap - 人员派工映射
   * @returns {number} 实际派工工时（小时）
   */
  const getRealDispatchedHours = (personnel, personnelEquipmentMap = {}, personnelStandardTimeMap = {}, personnelDispatchMap = {}) => {
    if (!personnel) return 0
    
    const personnelId = personnel.personnelId || personnel.userId
    
    try {
      // 🐛 调试：打印人员数据结构
      debugLog(`[调试] 计算人员${personnel.personnelName}(ID:${personnelId})的派工工时`)
      debugLog(`[调试] 人员对象:`, {
        dispatchQuantity: personnel.dispatchQuantity,
        standardTime: personnel.standardTime,
        dispatchedHours: personnel.dispatchedHours
      })
      debugLog(`[调试] 标准工时映射:`, personnelStandardTimeMap[personnelId])
      debugLog(`[调试] 派工映射:`, personnelDispatchMap[personnelId])

      // 0. 优先从数据库查询缓存获取已排工时
      const dbDispatchedData = state.dbDispatchedHours[personnelId]
      if (dbDispatchedData && dbDispatchedData.dispatchedHours) {
        // 直接使用后端返回的dispatchedHours字段
        const dispatchedTime = dbDispatchedData.dispatchedHours
        if (typeof dispatchedTime === 'string' && dispatchedTime.includes(':')) {
          const hours = convertTimeStringToHours(dispatchedTime)
          debugLog(`[调试] 从数据库缓存获取已排工时: ${personnelId} = ${hours}h (${dispatchedTime})`)
          return hours
        }
      }
      
      // 1. 优先从派工映射中获取（最准确的数据源）
      const dispatchData = personnelDispatchMap[personnelId]
      if (dispatchData && dispatchData.totalHours) {
        // 🔧 修复：处理HH:mm:ss格式的派工工时
        const totalHours = dispatchData.totalHours
        if (typeof totalHours === 'string' && totalHours.includes(':')) {
          // 转换HH:mm:ss格式为小时数
          const hours = convertTimeStringToHours(totalHours)
          debugLog(`[调试] 从派工映射获取总工时(时分秒): ${totalHours} = ${hours}h`)
          return hours
        } else {
          const hours = parseFloat(totalHours) || 0
          debugLog(`[调试] 从派工映射获取总工时(数字): ${hours}h`)
          return hours
        }
      }
      
      // 2. 检查人员对象是否有计划开始和结束时间（最准确的派工工时来源）
      // 派工工时 = 结束时间 - 开始时间，与数量无关
      debugLog(`[调试] 检查人员时间: planStartTime=${personnel.planStartTime}, planEndTime=${personnel.planEndTime}`)
      
      if (personnel.planStartTime && personnel.planEndTime) {
        const startTime = parseDateTime(personnel.planStartTime)
        const endTime = parseDateTime(personnel.planEndTime)
        
        debugLog(`[调试] 解析后的时间: startTime=${startTime}, endTime=${endTime}`)
        
        if (startTime && endTime) {
          // 计算时间差（毫秒）
          let diffMs = endTime.getTime() - startTime.getTime()
          
          // 处理跨天情况
          if (diffMs < 0) {
            diffMs += 24 * 60 * 60 * 1000 // 加24小时
            debugLog(`[调试] 检测到跨天，调整后的差值: ${diffMs}ms`)
          }
          
          const hours = diffMs / (1000 * 60 * 60) // 转换为小时
          const result = isNaN(hours) ? 0 : hours
          debugLog(`[调试] 从时间差计算派工工时: ${personnel.planStartTime} 到 ${personnel.planEndTime} = ${result}h`)
          return result
        } else {
          debugLog(`[调试] 时间解析失败: startTime=${startTime}, endTime=${endTime}`)
        }
      } else {
        debugLog(`[调试] 人员没有计划时间: planStartTime=${personnel.planStartTime}, planEndTime=${personnel.planEndTime}`)
      }
      
      // 3. 从标准工时映射中获取（注意：这不应该用于派工工时）
      // 标准工时是预设值，派工工时是实际安排的时间
      // const standardTimeData = personnelStandardTimeMap[personnelId]
      // if (standardTimeData && standardTimeData.totalHours) {
      //   const hours = parseFloat(standardTimeData.totalHours) || 0
      //   debugLog(`[调试] 从标准工时映射获取: ${hours}h`)
      //   return hours
      // }
      
      // 4. 使用基础统计方法作为后备
      const baseResult = baseStatistics.getDispatchedHoursNumeric(personnel)
      debugLog(`[调试] 基础统计方法结果: ${baseResult}h`)
      return baseResult
      
    } catch (error) {
      console.error(`[统计计算] 获取人员${personnel.personnelName}派工工时失败:`, error)
      return 0
    }
  }
  
  /**
   * 从多个数据源获取人员的实际可用工时
   * @param {Object} personnel - 人员信息对象
   * @returns {number} 实际可用工时（小时）
   */
  const getRealAvailableHours = (personnel) => {
    if (!personnel) return 0
    
    try {
      // 优先使用基础统计方法
      const hours = baseStatistics.getAvailableWorkHoursNumeric(personnel)
      return hours || 8.0 // 默认8小时工作制
      
    } catch (error) {
      console.error(`[统计计算] 获取人员${personnel.personnelName}可用工时失败:`, error)
      return 8.0
    }
  }
  
  /**
   * 响应式计算总可用工时
   * @param {Array} selectedList - 选中人员列表
   * @param {Object} dataMaps - 各种数据映射对象
   * @returns {string} 总可用工时显示文本
   */
  const calculateReactiveTotalAvailableHours = (selectedList, dataMaps = {}) => {
    // 访问版本号以建立响应式依赖
    const version = state.statisticsVersion
    
    if (!selectedList || selectedList.length === 0) {
      return '0.00h'
    }
    
    // 🔧 修复缓存键问题：使用人员ID列表确保缓存准确性
    const personnelIds = selectedList.map(p => p.personnelId || p.userId).sort().join(',')
    const cacheKey = `available-${version}-${personnelIds}`
    if (state.cachedResults[cacheKey]) {
      debugLog(`[调试] 使用缓存的总可用工时: ${state.cachedResults[cacheKey]}`)
      return state.cachedResults[cacheKey]
    }
    
    debugLog(`[调试] 计算总可用工时，选中人员数量: ${selectedList.length}`)
    let total = 0
    selectedList.forEach((personnel, index) => {
      const hours = getRealAvailableHours(personnel)
      total += hours
      debugLog(`[调试] 人员${index + 1}: ${personnel.personnelName || personnel.userName} = ${hours}h，累计: ${total}h`)
    })
    
    const result = total.toFixed(2) + 'h'
    state.cachedResults[cacheKey] = result
    
    debugLog(`[统计计算] 总可用工时计算完成: ${selectedList.length}人 = ${result}`)
    return result
  }
  
  /**
   * 响应式计算总派工工时
   * @param {Array} selectedList - 选中人员列表
   * @param {Object} dataMaps - 各种数据映射对象
   * @returns {string} 总派工工时显示文本
   */
  const calculateReactiveTotalDispatchedHours = (selectedList, dataMaps = {}) => {
    // 访问版本号以建立响应式依赖
    const version = state.statisticsVersion
    
    debugLog(`[调试] 开始计算总派工工时，选中人员数量: ${selectedList ? selectedList.length : 0}`)
    
    if (!selectedList || selectedList.length === 0) {
      debugLog(`[调试] 无选中人员，返回0.00h`)
      return '0.00h'
    }
    
    // 🔧 修复缓存键问题：使用人员ID列表确保缓存准确性
    const personnelIds = selectedList.map(p => p.personnelId || p.userId).sort().join(',')
    const cacheKey = `dispatched-${version}-${personnelIds}`
    if (state.cachedResults[cacheKey]) {
      debugLog(`[调试] 使用缓存结果: ${state.cachedResults[cacheKey]}`)
      return state.cachedResults[cacheKey]
    }
    
    const {
      personnelEquipmentMap = {},
      personnelStandardTimeMap = {},
      personnelDispatchMap = {}
    } = dataMaps
    
    debugLog(`[调试] 数据映射对象:`, {
      equipmentMapKeys: Object.keys(personnelEquipmentMap).length,
      standardTimeMapKeys: Object.keys(personnelStandardTimeMap).length, 
      dispatchMapKeys: Object.keys(personnelDispatchMap).length
    })
    
    let total = 0
    selectedList.forEach((personnel, index) => {
      const hours = getRealDispatchedHours(
        personnel, 
        personnelEquipmentMap, 
        personnelStandardTimeMap, 
        personnelDispatchMap
      )
      total += hours
      debugLog(`[调试] 人员${index + 1}: ${personnel.personnelName} = ${hours}h，累计: ${total}h`)
    })
    
    const result = total.toFixed(2) + 'h'
    state.cachedResults[cacheKey] = result
    
    debugLog(`[统计计算] 总派工工时计算完成: ${selectedList.length}人 = ${result}`)
    return result
  }
  
  /**
   * 响应式计算整体工时利用率
   * @param {Array} selectedList - 选中人员列表
   * @param {Object} dataMaps - 各种数据映射对象
   * @returns {string} 整体利用率显示文本
   */
  const calculateReactiveOverallUtilizationRate = (selectedList, dataMaps = {}) => {
    // 访问版本号以建立响应式依赖
    const version = state.statisticsVersion
    
    if (!selectedList || selectedList.length === 0) {
      return '0%'
    }
    
    // 🔧 修复缓存键问题：使用人员ID列表确保缓存准确性
    const personnelIds = selectedList.map(p => p.personnelId || p.userId).sort().join(',')
    const cacheKey = `utilization-${version}-${personnelIds}`
    if (state.cachedResults[cacheKey]) {
      return state.cachedResults[cacheKey]
    }
    
    const {
      personnelEquipmentMap = {},
      personnelStandardTimeMap = {},
      personnelDispatchMap = {}
    } = dataMaps
    
    let totalAvailable = 0
    let totalDispatched = 0
    
    selectedList.forEach(personnel => {
      totalAvailable += getRealAvailableHours(personnel)
      totalDispatched += getRealDispatchedHours(
        personnel,
        personnelEquipmentMap,
        personnelStandardTimeMap, 
        personnelDispatchMap
      )
    })
    
    const rate = totalAvailable === 0 ? 0 : ((totalDispatched / totalAvailable) * 100)
    const result = Math.min(100, rate).toFixed(0) + '%'
    state.cachedResults[cacheKey] = result
    
    debugLog(`[统计计算] 工时利用率: ${totalDispatched.toFixed(2)}h/${totalAvailable.toFixed(2)}h = ${result}`)
    return result
  }
  
  /**
   * 数据变化监听器 - 自动触发统计更新
   * @param {Object} watchTarget - 要监听的数据对象
   * @param {Function} callback - 变化时的回调函数
   * @param {Object} vueInstance - Vue实例对象
   */
  const createDataWatcher = (watchTarget, callback = null, vueInstance = null) => {
    if (!watchTarget || typeof watchTarget !== 'object') return
    if (!vueInstance || typeof vueInstance.$watch !== 'function') {
      console.warn('[统计监听器] 无效的Vue实例，无法创建数据监听器')
      return
    }
    
    // 使用Vue实例的深度监听
    const unwatch = vueInstance.$watch(
      () => watchTarget,
      (newVal, oldVal) => {
        triggerStatisticsUpdate()
        if (callback && typeof callback === 'function') {
          callback(newVal, oldVal)
        }
      },
      { deep: true, immediate: false }
    )
    
    return unwatch
  }
  
  /**
   * 批量数据更新时的优化处理
   * @param {Function} updateFn - 批量更新函数
   */
  const batchUpdateStatistics = (updateFn) => {
    // 暂停统计更新
    const originalVersion = state.statisticsVersion
    
    try {
      // 执行批量更新
      updateFn()
    } finally {
      // 恢复并触发单次更新
      if (state.statisticsVersion === originalVersion) {
        triggerStatisticsUpdate()
      }
    }
  }
  
  return {
    // 响应式计算方法（增强版）
    calculateReactiveTotalAvailableHours,
    calculateReactiveTotalDispatchedHours, 
    calculateReactiveOverallUtilizationRate,
    
    // 实际数据获取方法
    getRealDispatchedHours,
    getRealAvailableHours,
    
    // 数据库查询方法
    queryDispatchedHoursFromDB,
    
    // 统计更新控制
    triggerStatisticsUpdate,
    batchUpdateStatistics,
    
    // 数据监听工具
    createDataWatcher,
    
    // 继承基础统计方法
    ...baseStatistics,
    
    // 状态访问
    get statisticsVersion() { return state.statisticsVersion },
    get cachedResults() { return state.cachedResults },
    get dbDispatchedHours() { return state.dbDispatchedHours }
  }
}