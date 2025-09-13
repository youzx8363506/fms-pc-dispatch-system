/**
 * 表格行级别统计功能
 * @description 提供实时、准确的行级别统计计算功能
 * @author Claude Code
 * @date 2025-09-04
 */

import Vue from 'vue'
import { dispatchLog } from '@/utils/dispatch/monitoringSystem'
import { useReactiveStatistics } from './useReactiveStatistics'

// 统一日志防抖处理，避免重复日志
const logCache = new Map()
const LOG_DEBOUNCE_TIME = 1000 // 1秒内相同消息只输出一次

const debouncedStatisticsLog = (message, ...args) => {
  const logKey = message + JSON.stringify(args[0])
  const now = Date.now()
  
  // 检查是否在防抖时间内
  if (logCache.has(logKey)) {
    const lastTime = logCache.get(logKey)
    if (now - lastTime < LOG_DEBOUNCE_TIME) {
      return // 跳过重复日志
    }
  }
  
  logCache.set(logKey, now)
  dispatchLog.statistics(message, ...args)
  
  // 清理过期的日志缓存
  if (logCache.size > 100) {
    const expiredKeys = []
    logCache.forEach((time, key) => {
      if (now - time > LOG_DEBOUNCE_TIME * 10) { // 10秒后清理
        expiredKeys.push(key)
      }
    })
    expiredKeys.forEach(key => logCache.delete(key))
  }
}

/**
 * 行级别统计Hook
 */
export function useRowStatistics() {
  // 获取反应性统计功能
  const reactiveStatistics = useReactiveStatistics()
  
  // 响应式状态
  const state = Vue.observable({
    // 统计数据缓存
    statisticsCache: new Map(),
    // 正在计算的人员ID集合
    calculatingSet: new Set(),
    // 更新触发器
    updateTrigger: 0
  })

  /**
   * 计算已排产工时
   * @param {Object} personnel - 人员数据
   * @param {Object} equipment - 设备信息（可选）
   * @param {Object} task - 任务信息（可选）
   * @returns {Object} 已排产工时信息
   */
  const calculateDispatchedHours = (personnel, equipment = null, task = null) => {
    const result = {
      minutes: 0,
      hours: 0,
      display: '00:00:00',
      source: 'none'
    }

    if (!personnel) return result

    // 🔧 优先使用 useReactiveStatistics 中的 getRealDispatchedHours 方法
    // 这个方法会正确处理后端返回的 dispatchedHours 字段
    try {
      const realHours = reactiveStatistics.getRealDispatchedHours(personnel, {}, {}, {})
      if (realHours > 0) {
        result.hours = realHours
        result.minutes = realHours * 60
        result.display = formatHoursToHMS(realHours)
        result.source = 'getRealDispatchedHours'
        
        dispatchLog.detailedData('✅ 使用 getRealDispatchedHours 获取已派工时', {
          personnelName: personnel.personnelName || personnel.userName,
          personnelId: personnel.personnelId || personnel.userId,
          realHours: realHours,
          display: result.display,
          source: result.source
        })
        
        return result
      }
    } catch (error) {
      dispatchLog.error('getRealDispatchedHours 调用失败', error)
    }

    // 🔧 添加详细的接口数据日志输出
    // 🔍 完整展开JSON数据，查看后台真实返回的已派工时数据
    dispatchLog.detailedData('calculateDispatchedHours 开始计算')
    dispatchLog.detailedData('人员姓名', personnel.personnelName || personnel.userName)
    dispatchLog.detailedData('人员ID', personnel.personnelId || personnel.userId)
    
    // 🔍 分字段输出人员数据，确保不被截断
    dispatchLog.detailedData('接口返回的人员对象字段详情')
    dispatchLog.detailedData('人员对象详细信息', {
      teamName: personnel.teamName,
      processStandardTime: personnel.processStandardTime,
      personnelName: personnel.personnelName,
      userId: personnel.userId,
      userName: personnel.userName,
      planStartTime: personnel.planStartTime,
      planEndTime: personnel.planEndTime,
      attendanceStatus: personnel.attendanceStatus,
      workingHours: personnel.workingHours,
      scheduleInfo: personnel.scheduleInfo,
      allKeys: Object.keys(personnel)
    })
    
    dispatchLog.detailedData('设备信息', equipment)
    dispatchLog.detailedData('任务信息', task)

    try {
      // 优先级1：检测并处理跨天工时情况
      if (personnel.planStartTime && personnel.planEndTime) {
        const startTime = parseDateTime(personnel.planStartTime)
        const endTime = parseDateTime(personnel.planEndTime)
        
        // 检测是否为跨天情况：结束时间小于开始时间
        const isCrossDayShift = endTime < startTime
        
        if (isCrossDayShift) {
          // 跨天班次：计算当天的工时部分（从开始时间到午夜24:00）
          const endOfDay = new Date(startTime)
          endOfDay.setHours(24, 0, 0, 0) // 设置为第二天的00:00:00，即当天的24:00
          
          const todayMinutes = (endOfDay - startTime) / (1000 * 60)
          const todayHours = todayMinutes / 60
          
          // 格式化显示当天工时
          const hours = Math.floor(todayHours)
          const minutes = Math.floor((todayHours - hours) * 60)
          const todayDisplay = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:00`
          
          result.minutes = todayMinutes
          result.hours = todayHours
          result.display = todayDisplay
          result.source = 'crossDay-today-calculated'
          
          // 计算总工时（包括次日部分）用于调试
          const nextDayStart = new Date(endTime)
          nextDayStart.setDate(nextDayStart.getDate() + 1)
          const totalMinutes = todayMinutes + (endTime.getHours() * 60 + endTime.getMinutes())
          const totalHours = totalMinutes / 60
          const totalDisplay = `${Math.floor(totalHours).toString().padStart(2, '0')}:${Math.floor((totalHours - Math.floor(totalHours)) * 60).toString().padStart(2, '0')}:00`
          
          dispatchLog.detailedData(`跨天工时处理 - ${personnel.personnelName || personnel.nickName}`, {
            原始开始时间: personnel.planStartTime,
            原始结束时间: personnel.planEndTime,
            解析开始时间: startTime,
            解析结束时间: endTime,
            检测到跨天班次: true,
            当天工时: todayDisplay,
            总工时: totalDisplay,
            当天分钟数: todayMinutes,
            总分钟数: totalMinutes,
            使用的显示值: result.display,
            计算源: result.source
          })
          
          return result
        }
      }
      
      // 优先级2：通过当前派工时间段计算（非跨天情况）
      if (personnel.planStartTime && personnel.planEndTime) {
        const start = parseDateTime(personnel.planStartTime)
        let end = parseDateTime(personnel.planEndTime)
        
        debouncedStatisticsLog(`时间解析 - ${personnel.personnelName || personnel.nickName}:`, {
          原始开始: personnel.planStartTime,
          原始结束: personnel.planEndTime,
          解析开始: start,
          解析结束: end
        })
        
        if (start && end) {
          // 处理跨天情况：如果结束时间小于开始时间，说明跨天了
          if (end <= start) {
            const originalEnd = new Date(end.getTime())
            end = new Date(end.getTime() + 24 * 60 * 60 * 1000) // 加一天
            // 跨天处理日志已禁用
          }
          
          // 在计算时间差前检查 start 和 end 对象
          // 时间对象验证日志已禁用
          
          const diffMs = end - start
          // 时间差计算日志已禁用
          
          const minutesFromMs = diffMs / (1000 * 60)
          // 分钟计算日志已禁用
          
          result.minutes = Math.max(0, minutesFromMs)
          // Math.max结果日志已禁用
          
          result.hours = result.minutes / 60
          // 小时计算日志已禁用
          
          result.display = formatMinutesToHMS(result.minutes)
          result.source = 'currentDispatchTime'
          
          debouncedStatisticsLog(`已排产工时计算详情 - ${personnel.personnelName || personnel.nickName}:`, {
            开始时间: personnel.planStartTime,
            结束时间: personnel.planEndTime,
            解析开始: start,
            解析结束: end,
            时间差毫秒: diffMs,
            时间差分钟: result.minutes,
            时间差小时: result.hours,
            显示格式: result.display,
            计算结果: result
          })
          // calculateDispatchedHours最终结果日志已禁用
          return result
        }
      }
      
      // 优先级3：使用已有的 dispatchedHoursToday 字段（仅当有效值时）
      if (personnel.dispatchedHoursToday !== undefined && personnel.dispatchedHoursToday !== null) {
        // 处理时分秒格式
        if (typeof personnel.dispatchedHoursToday === 'string' && personnel.dispatchedHoursToday.includes(':') && personnel.dispatchedHoursToday !== '00:00:00') {
          result.display = personnel.dispatchedHoursToday
          const parts = personnel.dispatchedHoursToday.split(':')
          const hours = parseInt(parts[0]) || 0
          const minutes = parseInt(parts[1]) || 0
          result.minutes = hours * 60 + minutes
          result.hours = result.minutes / 60
          result.source = 'dispatchedHoursToday'
        }
        // 处理数值格式（小时）
        else if (typeof personnel.dispatchedHoursToday === 'number' && personnel.dispatchedHoursToday > 0) {
          result.hours = personnel.dispatchedHoursToday
          result.minutes = result.hours * 60
          result.display = formatMinutesToHMS(result.minutes)
          result.source = 'dispatchedHoursToday-number'
        }
      }
      
      // 优先级4：使用 todayScheduledMinutes 字段
      else if (personnel.todayScheduledMinutes !== undefined && personnel.todayScheduledMinutes !== null) {
        result.minutes = parseFloat(personnel.todayScheduledMinutes) || 0
        result.hours = result.minutes / 60
        result.display = formatMinutesToHMS(result.minutes)
        result.source = 'todayScheduledMinutes'
      }
      
      // 优先级4：通过当日派工记录计算
      else if (personnel.todayDispatchOrders && Array.isArray(personnel.todayDispatchOrders)) {
        personnel.todayDispatchOrders.forEach(order => {
          if (order.planStartTime && order.planEndTime) {
            const start = new Date(order.planStartTime)
            const end = new Date(order.planEndTime)
            const diffMinutes = Math.max(0, (end - start) / (1000 * 60))
            result.minutes += diffMinutes
          } else if (order.estimatedHours) {
            result.minutes += (parseFloat(order.estimatedHours) || 0) * 60
          }
        })
        result.hours = result.minutes / 60
        result.display = formatMinutesToHMS(result.minutes)
        result.source = 'todayDispatchOrders'
      }

      debouncedStatisticsLog(`已排产工时 - ${personnel.personnelName || personnel.nickName}`, result)
      
    } catch (error) {
      // 计算错误日志已禁用
    }

    // FINAL-FALLBACK日志已禁用
    return result
  }

  /**
   * 计算可用工时 - 优化版，避免循环调用
   * @param {Object} personnel - 人员数据
   * @param {Object} precomputedDispatched - 预先计算的已排工时（避免重复计算）
   * @returns {Object} 可用工时信息
   */
  const calculateAvailableHours = (personnel, precomputedDispatched = null) => {
    const result = {
      minutes: 0,
      hours: 0,
      display: '00:00:00',
      source: 'none'
    }

    if (!personnel) return result

    try {
      // 获取考勤时长（总工作时长）
      let attendanceMinutes = 0
      
      // 优先级1：使用 availableWorkHours 字段
      if (personnel.availableWorkHours) {
        if (typeof personnel.availableWorkHours === 'string' && personnel.availableWorkHours.includes(':')) {
          result.display = personnel.availableWorkHours
          const parts = personnel.availableWorkHours.split(':')
          result.minutes = (parseInt(parts[0]) || 0) * 60 + (parseInt(parts[1]) || 0)
          result.hours = result.minutes / 60
          result.source = 'availableWorkHours'
          return result
        }
      }
      
      // 优先级2：计算考勤时长
      if (personnel.attendanceDuration) {
        if (typeof personnel.attendanceDuration === 'string' && personnel.attendanceDuration.includes(':')) {
          const parts = personnel.attendanceDuration.split(':')
          attendanceMinutes = (parseInt(parts[0]) || 0) * 60 + (parseInt(parts[1]) || 0)
        } else if (typeof personnel.attendanceDuration === 'number') {
          attendanceMinutes = personnel.attendanceDuration * 60
        }
      } else if (personnel.scheduleHours) {
        attendanceMinutes = (parseFloat(personnel.scheduleHours) || 8) * 60
      } else if (personnel.workHours) {
        attendanceMinutes = (parseFloat(personnel.workHours) || 8) * 60
      } else {
        // 默认8小时工作制
        attendanceMinutes = 8 * 60
      }
      
      // 使用预计算的已排工时，避免循环调用
      let dispatchedMinutes = 0
      if (precomputedDispatched && precomputedDispatched.minutes !== undefined) {
        dispatchedMinutes = precomputedDispatched.minutes
      } else {
        // 只在必要时计算已排工时
        const dispatched = calculateDispatchedHours(personnel)
        dispatchedMinutes = dispatched.minutes
      }
      
      // 计算可用工时 = 考勤时长 - 已排产工时
      result.minutes = Math.max(0, attendanceMinutes - dispatchedMinutes)
      result.hours = result.minutes / 60
      result.display = formatMinutesToHMS(result.minutes)
      result.source = 'calculated'
      
      debouncedStatisticsLog(`可用工时 - ${personnel.personnelName || personnel.nickName}:`, {
        考勤时长: attendanceMinutes,
        已排产: dispatchedMinutes,
        可用: result.minutes,
        显示: result.display
      })
      
    } catch (error) {
      // 可用工时计算错误日志已禁用
    }

    return result
  }

  /**
   * 计算标准工时
   * @param {Object} personnel - 人员数据
   * @param {Object} equipment - 设备信息
   * @param {Object} task - 任务信息
   * @returns {Object} 标准工时信息
   */
  const calculateStandardTime = (personnel, equipment, task) => {
    const result = {
      manual: 0,      // 手工时间（秒）
      machine: 0,     // 机器时间（秒）
      total: 0,       // 总时间（秒）
      display: '00:00:00',
      source: 'none'
    }

    if (!personnel) return result

    try {
      // 优先级1：使用人员的标准工时缓存
      if (personnel.standardTime) {
        result.manual = personnel.standardTime.manual || 0
        result.machine = personnel.standardTime.machine || 0
        result.total = result.manual + result.machine
        result.display = formatSecondsToHMS(result.total)
        result.source = 'cached'
        return result
      }
      
      // 优先级2：使用设备的标准工时
      if (equipment && equipment.standardTime) {
        result.manual = equipment.standardTime.manual || 0
        result.machine = equipment.standardTime.machine || 0
        result.total = result.manual + result.machine
        result.display = formatSecondsToHMS(result.total)
        result.source = 'equipment'
      }
      
      // 优先级3：使用任务的标准工时
      else if (task) {
        if (task.standardManualTime !== undefined) {
          result.manual = parseFloat(task.standardManualTime) || 0
        }
        if (task.standardMachineTime !== undefined) {
          result.machine = parseFloat(task.standardMachineTime) || 0
        }
        result.total = result.manual + result.machine
        result.display = formatSecondsToHMS(result.total)
        result.source = 'task'
      }
      
      // 优先级4：使用工艺路线的标准工时
      else if (task && task.processStandardTime) {
        result.total = parseFloat(task.processStandardTime) || 0
        result.display = formatSecondsToHMS(result.total)
        result.source = 'process'
      }
      
      debouncedStatisticsLog(`标准工时 - ${personnel.personnelName || personnel.nickName}`, result)
      
    } catch (error) {
      // 标准工时计算错误日志已禁用
    }

    return result
  }

  /**
   * 计算工时利用率 - 优化版，使用预计算数据
   * @param {Object} personnel - 人员数据
   * @param {Object} precomputedDispatched - 预先计算的已排工时
   * @param {Object} precomputedAvailable - 预先计算的可用工时
   * @returns {Object} 利用率信息
   */
  const calculateUtilization = (personnel, precomputedDispatched = null, precomputedAvailable = null) => {
    const result = {
      percentage: 0,
      display: '0%',
      status: 'low',  // low, normal, high, full
      color: '#67c23a'
    }

    if (!personnel) return result

    try {
      // 使用预计算数据，避免重复计算
      const dispatched = precomputedDispatched || calculateDispatchedHours(personnel)
      const available = precomputedAvailable || calculateAvailableHours(personnel, dispatched)
      const totalMinutes = dispatched.minutes + available.minutes

      if (totalMinutes > 0) {
        result.percentage = (dispatched.minutes / totalMinutes) * 100
        result.display = `${result.percentage.toFixed(1)}%`
        
        // 设置状态和颜色
        if (result.percentage >= 100) {
          result.status = 'full'
          result.color = '#f56c6c'  // 红色 - 超负荷
        } else if (result.percentage >= 80) {
          result.status = 'high'
          result.color = '#e6a23c'  // 橙色 - 高负荷
        } else if (result.percentage >= 50) {
          result.status = 'normal'
          result.color = '#409eff'  // 蓝色 - 正常
        } else {
          result.status = 'low'
          result.color = '#67c23a'  // 绿色 - 低负荷
        }
      }
      
      debouncedStatisticsLog(`工时利用率 - ${personnel.personnelName || personnel.nickName}`, result)
      
    } catch (error) {
      // 工时利用率计算错误日志已禁用
    }

    return result
  }

  /**
   * 批量计算所有统计值 - 优化版，一次计算多次使用
   * @param {Object} personnel - 人员数据
   * @param {Object} options - 选项
   * @returns {Object} 所有统计值
   */
  const calculateAllStatistics = (personnel, options = {}) => {
    if (!personnel) {
      return {
        dispatched: { display: '00:00:00' },
        available: { display: '00:00:00' },
        standard: { display: '00:00:00' },
        utilization: { display: '0%' }
      }
    }

    const personnelId = personnel.personnelId || personnel.userId
    const cacheKey = `${personnelId}-${state.updateTrigger}`
    
    // 检查缓存
    if (!options.force && state.statisticsCache.has(cacheKey)) {
      const cached = state.statisticsCache.get(cacheKey)
      debouncedStatisticsLog(`缓存命中 - ${personnel.personnelName || personnel.nickName} 使用缓存统计数据`)
      return cached
    }

    debouncedStatisticsLog(`统计计算开始 - ${personnel.personnelName || personnel.nickName} (ID: ${personnelId})`)

    // 一次性计算所有需要的基础数据，避免重复计算
    const dispatched = calculateDispatchedHours(personnel, options.equipment, options.task)
    const available = calculateAvailableHours(personnel, dispatched) // 传入已计算的dispatched
    const standard = calculateStandardTime(personnel, options.equipment, options.task)
    const utilization = calculateUtilization(personnel, dispatched, available) // 传入预计算数据

    const statistics = {
      dispatched,
      available,
      standard,
      utilization,
      timestamp: Date.now()
    }

    debouncedStatisticsLog(`统计计算完成 - ${personnel.personnelName || personnel.nickName}:`, {
      已排工时: dispatched.display,
      可用工时: available.display,
      标准工时: standard.display,
      利用率: utilization.display
    })

    // 缓存结果
    state.statisticsCache.set(cacheKey, statistics)
    
    // 限制缓存大小
    if (state.statisticsCache.size > 100) {
      const firstKey = state.statisticsCache.keys().next().value
      state.statisticsCache.delete(firstKey)
      dispatchLog.debug('缓存清理 - 删除最老的缓存条目')
    }

    return statistics
  }

  /**
   * 触发统计值更新
   */
  const triggerUpdate = () => {
    state.updateTrigger++
    state.statisticsCache.clear()
  }

  /**
   * 监听数据变化并自动更新
   * @param {Array} personnelList - 人员列表
   * @param {Function} callback - 更新回调
   */
  const watchPersonnelChanges = (personnelList, callback) => {
    if (!Array.isArray(personnelList)) return

    // 创建一个防抖的更新函数
    const debouncedUpdate = debounce(() => {
      triggerUpdate()
      if (callback) callback()
    }, 300)

    // 监听相关字段变化
    personnelList.forEach(personnel => {
      const watchFields = [
        'planStartTime',
        'planEndTime',
        'dispatchQuantity',
        'dispatchedHoursToday',
        'availableWorkHours',
        'attendanceDuration'
      ]

      watchFields.forEach(field => {
        Vue.watch(
          () => personnel[field],
          () => debouncedUpdate(),
          { deep: true }
        )
      })
    })
  }

  // 工具函数
  function formatMinutesToHMS(minutes) {
    if (!minutes || minutes < 0) return '00:00:00'
    
    const hours = Math.floor(minutes / 60)
    const mins = Math.floor(minutes % 60)
    const secs = Math.floor((minutes * 60) % 60)
    
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }

  function formatSecondsToHMS(seconds) {
    if (!seconds || seconds < 0) return '00:00:00'
    
    const hours = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = Math.floor(seconds % 60)
    
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }

  function formatHoursToHMS(hours) {
    if (!hours || hours < 0) return '00:00:00'
    
    const wholeHours = Math.floor(hours)
    const minutes = Math.floor((hours % 1) * 60)
    const seconds = Math.floor(((hours % 1) * 60 % 1) * 60)
    
    return `${String(wholeHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  }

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
            dispatchLog.time('parseDateTime 修复单位数小时', { 
              原始: dateTimeStr, 
              修复后: fixedTimeStr 
            })
          }
        }
        
        return new Date(fixedTimeStr.replace(' ', 'T'))
      }
      
      // 处理仅时间格式 (如 "20:00:00" 或 "08:00:00")
      if (typeof dateTimeStr === 'string' && dateTimeStr.match(/^\d{1,2}:\d{2}:\d{2}$/)) {
        const today = new Date()
        const [hours, minutes, seconds] = dateTimeStr.split(':').map(Number)
        const result = new Date(today.getFullYear(), today.getMonth(), today.getDate(), hours, minutes, seconds)
        dispatchLog.time('parseDateTime 解析仅时间格式', { input: dateTimeStr, result })
        return result
      }
      
      // 尝试直接解析
      return new Date(dateTimeStr)
      
    } catch (error) {
      // parseDateTime解析失败日志已禁用
      return null
    }
  }

  function debounce(func, wait) {
    let timeout
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout)
        func(...args)
      }
      clearTimeout(timeout)
      timeout = setTimeout(later, wait)
    }
  }

  // 返回公开接口
  return {
    // 状态
    state,
    
    // 单项计算方法
    calculateDispatchedHours,
    calculateAvailableHours,
    calculateStandardTime,
    calculateUtilization,
    
    // 批量计算
    calculateAllStatistics,
    
    // 更新控制
    triggerUpdate,
    watchPersonnelChanges,
    
    // 工具函数
    formatMinutesToHMS,
    formatSecondsToHMS
  }
}

/**
 * 创建全局单例
 */
let globalInstance = null

export function getRowStatistics() {
  if (!globalInstance) {
    globalInstance = useRowStatistics()
  }
  return globalInstance
}