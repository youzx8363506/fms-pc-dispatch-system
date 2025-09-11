/**
 * 人员数据处理组合函数
 * @description 提供人员信息解析、时间格式转换、状态映射等数据处理功能
 * @author FMS Team
 * @since 2025-09-11
 */

// ===== 调试配置 =====
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

/**
 * 人员数据处理主函数
 * @returns {Object} 包含人员数据处理相关方法的对象
 */
export function usePersonnelDataProcessing() {
  
  /**
   * 解析岗位信息
   * @param {string} positionInfo - 岗位信息字符串，以逗号分隔
   * @returns {Array<string>} 解析后的岗位数组
   * @example 
   * parsePositionInfo("操作员,维修工,质检员") 
   * // returns ["操作员", "维修工", "质检员"]
   */
  const parsePositionInfo = (positionInfo) => {
    if (!positionInfo) return []
    
    try {
      return positionInfo.split(',').map(pos => pos.trim()).filter(pos => pos.length > 0)
    } catch (error) {
      debugError('解析岗位信息失败:', error)
      return []
    }
  }

  /**
   * 解析排班信息
   * @param {string} scheduleInfo - 排班信息字符串，格式："班组名 HH:mm-HH:mm"
   * @returns {Object} 解析后的排班对象，包含teamName和timeRange
   * @example
   * parseScheduleInfo("白班 08:00-17:00")
   * // returns { teamName: "白班", timeRange: "08:00-17:00" }
   */
  const parseScheduleInfo = (scheduleInfo) => {
    if (!scheduleInfo) return { teamName: '', timeRange: '' }
    
    const match = scheduleInfo.match(/(.+?)\s*(\d{1,2}:\d{2}-\d{1,2}:\d{2})/)
    if (match) {
      return {
        teamName: match[1].trim(),
        timeRange: match[2]
      }
    }
    
    return { teamName: scheduleInfo, timeRange: '' }
  }

  /**
   * 时间字符串转分钟
   * @param {string} timeStr - 时间字符串 (HH:mm:ss 或 HH:mm)
   * @returns {number} 分钟数
   */
  const timeToMinutes = (timeStr) => {
    if (!timeStr || typeof timeStr !== 'string') {
      return 0
    }
    
    try {
      const parts = timeStr.split(':')
      const hours = parseInt(parts[0]) || 0
      const minutes = parseInt(parts[1]) || 0
      // 忽略秒数，如果有的话
      
      return hours * 60 + minutes
    } catch (error) {
      debugError('时间字符串解析失败:', timeStr, error)
      return 0
    }
  }

  /**
   * 分钟转时间字符串
   * @param {number} minutes - 分钟数
   * @returns {string} 时间字符串 (HH:mm:ss)
   */
  const minutesToTimeString = (minutes) => {
    if (typeof minutes !== 'number' || minutes < 0) {
      return '00:00:00'
    }
    
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:00`
  }

  /**
   * 格式化考勤时间为HMS格式
   * @param {string|number} duration - 时长
   * @returns {string} HMS格式时间字符串
   */
  const formatAttendanceToHMS = (duration) => {
    if (!duration) return '00:00:00'
    
    try {
      // 处理字符串格式 (如 "8.5h", "8.5小时")
      if (typeof duration === 'string') {
        const numMatch = duration.match(/[\d.]+/)
        if (numMatch) {
          const hours = parseFloat(numMatch[0])
          const totalMinutes = Math.floor(hours * 60)
          return minutesToTimeString(totalMinutes)
        }
      }
      
      // 处理数字格式
      if (typeof duration === 'number') {
        const hours = Math.floor(duration)
        const minutes = Math.floor((duration - hours) * 60)
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:00`
      }
      
      return '00:00:00'
    } catch (error) {
      debugError('格式化考勤时间失败:', duration, error)
      return '00:00:00'
    }
  }

  /**
   * 格式化秒数为HMS格式
   * @param {number} seconds - 秒数
   * @returns {string} HMS格式时间字符串
   */
  const formatSecondsToHMS = (seconds) => {
    if (!seconds || seconds <= 0) {
      return "00:00:00"
    }
    
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  /**
   * 格式化分钟为HMS格式
   * @param {number} totalMinutes - 总分钟数
   * @returns {string} HMS格式时间字符串
   */
  const formatMinutesToHMS = (totalMinutes) => {
    if (!totalMinutes || totalMinutes === 0) {
      return '00:00:00'
    }
    
    const hours = Math.floor(totalMinutes / 60)
    const minutes = totalMinutes % 60
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:00`
  }

  /**
   * 获取人员状态类型映射
   * @param {string} status - 状态值
   * @returns {string} 状态类型
   */
  const getPersonnelStatusType = (status) => {
    const typeMap = {
      'available': 'success',
      'busy': 'warning', 
      'leave': 'info',
      'absent': 'danger',
      'overtime': 'warning'
    }
    return typeMap[status] || 'info'
  }

  /**
   * 获取人员状态文本映射
   * @param {string} status - 状态值
   * @returns {string} 状态文本
   */
  const getPersonnelStatusText = (status) => {
    const textMap = {
      'available': '可用',
      'busy': '忙碌',
      'leave': '请假', 
      'absent': '缺勤',
      'overtime': '加班'
    }
    return textMap[status] || '未知'
  }

  /**
   * 获取排班图标
   * @param {string} status - 排班状态
   * @returns {string} 图标类名
   */
  const getScheduleIcon = (status) => {
    const iconMap = {
      'normal': 'el-icon-time',
      'overtime': 'el-icon-warning',
      'leave': 'el-icon-info',
      'absent': 'el-icon-close',
      'early': 'el-icon-sunrise',
      'night': 'el-icon-moon'
    }
    return iconMap[status] || 'el-icon-time'
  }

  /**
   * 获取排班图标颜色
   * @param {string} status - 排班状态
   * @returns {string} 颜色值
   */
  const getScheduleIconColor = (status) => {
    const colorMap = {
      'normal': '#67C23A',
      'overtime': '#E6A23C', 
      'leave': '#909399',
      'absent': '#F56C6C',
      'early': '#409EFF',
      'night': '#563C93'
    }
    return colorMap[status] || '#67C23A'
  }

  return {
    // 数据解析方法
    parsePositionInfo,
    parseScheduleInfo,
    
    // 时间处理方法
    timeToMinutes,
    minutesToTimeString,
    formatAttendanceToHMS,
    formatSecondsToHMS,
    formatMinutesToHMS,
    
    // 状态映射方法
    getPersonnelStatusType,
    getPersonnelStatusText,
    getScheduleIcon,
    getScheduleIconColor
  }
}