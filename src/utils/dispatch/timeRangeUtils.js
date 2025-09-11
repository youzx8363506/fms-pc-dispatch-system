/**
 * 派工时间段处理工具类
 * 用于处理派工系统中的时间段合并、重叠检测、工时计算等功能
 * @author MES开发团队
 * @date 2025-01-05
 */

/**
 * 合并重叠的时间段
 * @param {Array} timeRanges - [{start: Date, end: Date}, ...]
 * @returns {Array} 合并后的时间段数组
 */
export function mergeOverlappingTimeRanges(timeRanges) {
  if (!timeRanges || timeRanges.length === 0) return []
  
  // 过滤无效时间段
  const validRanges = timeRanges.filter(range => 
    range && range.start && range.end && range.start < range.end
  )
  
  if (validRanges.length === 0) return []
  
  // 按开始时间排序
  const sorted = validRanges.sort((a, b) => 
    new Date(a.start).getTime() - new Date(b.start).getTime()
  )
  
  const merged = [{ 
    start: new Date(sorted[0].start), 
    end: new Date(sorted[0].end),
    ...sorted[0] 
  }]
  
  for (let i = 1; i < sorted.length; i++) {
    const current = sorted[i]
    const last = merged[merged.length - 1]
    
    const currentStart = new Date(current.start).getTime()
    const lastEnd = new Date(last.end).getTime()
    
    // 检查是否重叠（包括相邻的情况）
    if (currentStart <= lastEnd) {
      // 合并时间段，取最大的结束时间
      const currentEnd = new Date(current.end).getTime()
      if (currentEnd > lastEnd) {
        last.end = new Date(currentEnd)
      }
      // 合并其他属性（如taskId列表）
      if (current.taskIds && last.taskIds) {
        last.taskIds = [...new Set([...last.taskIds, ...current.taskIds])]
      } else if (current.taskId && last.taskId) {
        last.taskIds = [...new Set([last.taskId, current.taskId])]
        delete last.taskId
      }
    } else {
      // 不重叠，添加新时间段
      merged.push({ 
        start: new Date(current.start), 
        end: new Date(current.end),
        ...current 
      })
    }
  }
  
  return merged
}

/**
 * 检测时间段是否存在重叠
 * @param {Array} timeRanges - 时间段数组
 * @returns {boolean} 是否存在重叠
 */
export function detectOverlap(timeRanges) {
  if (!timeRanges || timeRanges.length < 2) return false
  
  const sorted = timeRanges.sort((a, b) => 
    new Date(a.start).getTime() - new Date(b.start).getTime()
  )
  
  for (let i = 1; i < sorted.length; i++) {
    const currentStart = new Date(sorted[i].start).getTime()
    const prevEnd = new Date(sorted[i - 1].end).getTime()
    
    if (currentStart < prevEnd) {
      return true
    }
  }
  
  return false
}

/**
 * 计算实际派工工时（处理重叠、跨天等情况）
 * @param {Array} dispatchRecords - 派工记录数组
 * @param {Date|String} targetDate - 目标日期
 * @returns {Object} {totalMinutes, totalHours, display, details, hasOverlap}
 */
export function calculateActualDispatchedHours(dispatchRecords, targetDate) {
  const result = {
    totalMinutes: 0,
    totalHours: 0,
    display: '00:00:00',
    details: [],
    hasOverlap: false,
    originalRecords: dispatchRecords ? dispatchRecords.length : 0,
    mergedRecords: 0
  }
  
  if (!dispatchRecords || dispatchRecords.length === 0) return result
  
  // 1. 提取并验证时间段
  const timeRanges = []
  dispatchRecords.forEach(record => {
    if (record.plan_start_time && record.plan_end_time) {
      let start = new Date(record.plan_start_time)
      let end = new Date(record.plan_end_time)
      
      // 处理跨天情况：如果结束时间小于开始时间，说明跨天了
      if (end <= start) {
        end = new Date(end.getTime() + 24 * 60 * 60 * 1000)
      }
      
      timeRanges.push({
        start: start,
        end: end,
        taskId: record.task_id,
        dispatchId: record.dispatch_id,
        personnelId: record.personnel_id
      })
    }
  })
  
  if (timeRanges.length === 0) return result
  
  // 2. 检测重叠
  result.hasOverlap = detectOverlap(timeRanges)
  
  // 3. 合并重叠时间段
  const merged = mergeOverlappingTimeRanges(timeRanges)
  result.mergedRecords = merged.length
  
  // 4. 计算目标日期内的工时
  const target = new Date(targetDate)
  const dayStart = new Date(target)
  dayStart.setHours(0, 0, 0, 0)
  const dayEnd = new Date(target)
  dayEnd.setHours(23, 59, 59, 999)
  
  merged.forEach(range => {
    // 计算与目标日期的交集
    const effectiveStart = new Date(Math.max(range.start.getTime(), dayStart.getTime()))
    const effectiveEnd = new Date(Math.min(range.end.getTime(), dayEnd.getTime()))
    
    if (effectiveStart < effectiveEnd) {
      const minutes = (effectiveEnd - effectiveStart) / (1000 * 60)
      result.totalMinutes += minutes
      result.details.push({
        start: effectiveStart,
        end: effectiveEnd,
        minutes: Math.round(minutes),
        taskIds: range.taskIds || [range.taskId]
      })
    }
  })
  
  // 5. 格式化输出
  result.totalHours = result.totalMinutes / 60
  result.display = formatMinutesToHMS(result.totalMinutes)
  
  return result
}

/**
 * 格式化分钟数为 HH:MM:SS 格式
 * @param {number} totalMinutes - 总分钟数
 * @returns {string} 格式化的时间字符串
 */
export function formatMinutesToHMS(totalMinutes) {
  if (!totalMinutes || totalMinutes <= 0) return '00:00:00'
  
  const hours = Math.floor(totalMinutes / 60)
  const minutes = Math.floor(totalMinutes % 60)
  const seconds = Math.round((totalMinutes * 60) % 60)
  
  return [hours, minutes, seconds]
    .map(val => String(val).padStart(2, '0'))
    .join(':')
}

/**
 * 格式化秒数为 HH:MM:SS 格式
 * @param {number} totalSeconds - 总秒数
 * @returns {string} 格式化的时间字符串
 */
export function formatSecondsToHMS(totalSeconds) {
  if (!totalSeconds || totalSeconds <= 0) return '00:00:00'
  
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  
  return [hours, minutes, seconds]
    .map(val => String(val).padStart(2, '0'))
    .join(':')
}

/**
 * 计算时间段内的工时（支持跨天）
 * @param {Date|String} startTime - 开始时间
 * @param {Date|String} endTime - 结束时间
 * @param {Date|String} targetDate - 目标日期（可选）
 * @returns {Object} {totalMinutes, totalHours, display}
 */
export function calculateTimeRangeHours(startTime, endTime, targetDate = null) {
  if (!startTime || !endTime) {
    return { totalMinutes: 0, totalHours: 0, display: '00:00:00' }
  }
  
  let start = new Date(startTime)
  let end = new Date(endTime)
  
  // 处理跨天情况
  if (end <= start) {
    end = new Date(end.getTime() + 24 * 60 * 60 * 1000)
  }
  
  // 如果指定了目标日期，计算在该日期内的时间
  if (targetDate) {
    const target = new Date(targetDate)
    const dayStart = new Date(target)
    dayStart.setHours(0, 0, 0, 0)
    const dayEnd = new Date(target)
    dayEnd.setHours(23, 59, 59, 999)
    
    start = new Date(Math.max(start.getTime(), dayStart.getTime()))
    end = new Date(Math.min(end.getTime(), dayEnd.getTime()))
  }
  
  const totalMinutes = Math.max(0, (end - start) / (1000 * 60))
  const totalHours = totalMinutes / 60
  const display = formatMinutesToHMS(totalMinutes)
  
  return { totalMinutes, totalHours, display }
}

/**
 * 获取日期范围工具函数
 */
export function getWeekStart(date) {
  const d = new Date(date)
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1)
  return new Date(d.setDate(diff))
}

export function getWeekEnd(date) {
  const start = getWeekStart(date)
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  end.setHours(23, 59, 59, 999)
  return end
}

export function getMonthStart(date) {
  const d = new Date(date)
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

export function getMonthEnd(date) {
  const d = new Date(date)
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999)
}

/**
 * 判断两个时间段是否重叠
 * @param {Object} range1 - {start: Date, end: Date}
 * @param {Object} range2 - {start: Date, end: Date}
 * @returns {boolean} 是否重叠
 */
export function isTimeRangeOverlap(range1, range2) {
  const start1 = new Date(range1.start).getTime()
  const end1 = new Date(range1.end).getTime()
  const start2 = new Date(range2.start).getTime()
  const end2 = new Date(range2.end).getTime()
  
  return start1 < end2 && start2 < end1
}

/**
 * 计算时间段的重叠部分
 * @param {Object} range1 - {start: Date, end: Date}
 * @param {Object} range2 - {start: Date, end: Date}
 * @returns {Object|null} 重叠部分 {start: Date, end: Date, minutes: number}
 */
export function getTimeRangeOverlap(range1, range2) {
  if (!isTimeRangeOverlap(range1, range2)) return null
  
  const start = new Date(Math.max(
    new Date(range1.start).getTime(),
    new Date(range2.start).getTime()
  ))
  const end = new Date(Math.min(
    new Date(range1.end).getTime(),
    new Date(range2.end).getTime()
  ))
  
  const minutes = (end - start) / (1000 * 60)
  
  return { start, end, minutes }
}