/**
 * 人员数据处理工具函数
 * 从PersonnelTable.vue中提取的纯函数，用于数据处理和格式化
 */

/**
 * 解析岗位信息字符串
 * @param {string} positionInfo - 格式: "1:操作员;2:质检员"
 * @returns {Array} 解析后的岗位数组
 */
export function parsePositionInfo(positionInfo) {
  if (!positionInfo) return []
  
  return positionInfo.split(';').map(item => {
    const [id, name] = item.split(':')
    return { id: parseInt(id), name: name || '未知岗位' }
  }).filter(item => item.name !== '未知岗位')
}

/**
 * 解析排班信息字符串
 * @param {string} scheduleInfo - 格式: "白班(8:00-20:00);夜班(20:00-8:00)"
 * @returns {Array} 解析后的排班数组
 */
export function parseScheduleInfo(scheduleInfo) {
  if (!scheduleInfo) return []
  
  return scheduleInfo.split(';').map(item => {
    const match = item.match(/(.+?)\((.+?)-(.+?)\)/)
    if (match) {
      return {
        name: match[1].trim(),
        startTime: match[2].trim(),
        endTime: match[3].trim()
      }
    }
    return null
  }).filter(item => item !== null)
}

/**
 * 格式化考勤时长为HH:mm:ss格式
 * @param {number|string} duration - 时长（小时数或字符串）
 * @returns {string} 格式化后的时间字符串
 */
export function formatAttendanceToHMS(duration) {
  if (!duration) return '00:00:00'
  
  try {
    // 如果已经是 HH:mm:ss 格式，直接返回
    if (typeof duration === 'string' && duration.match(/^\d{1,2}:\d{2}:\d{2}$/)) {
      return duration
    }
    
    // 如果是 HH:mm 格式，补充秒
    if (typeof duration === 'string' && duration.match(/^\d{1,2}:\d{2}$/)) {
      return `${duration}:00`
    }
    
    // 处理字符串格式 (如 "8.5h", "8.5小时")
    if (typeof duration === 'string') {
      const numMatch = duration.match(/\d+\.?\d*/)
      if (numMatch) {
        duration = parseFloat(numMatch[0])
      } else {
        return '00:00:00'
      }
    }
    
    // 处理数字格式（小时数）
    const hours = parseFloat(duration) || 0
    const totalMinutes = Math.round(hours * 60)
    const h = Math.floor(totalMinutes / 60)
    const m = totalMinutes % 60
    
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:00`
  } catch (error) {
    console.warn('格式化考勤时长失败:', error)
    return '00:00:00'
  }
}

/**
 * 格式化秒数为时分秒显示
 * @param {number} seconds 秒数
 * @returns {string} HH:mm:ss格式
 */
export function formatTimeFromSeconds(seconds) {
  if (!seconds || seconds <= 0) {
    return "00:00:00"
  }
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

/**
 * 获取人员状态类型（用于样式）
 * @param {Object} personnel 人员对象
 * @returns {string} 状态类型
 */
export function getPersonnelStatusType(personnel) {
  if (!personnel) return 'default'
  
  const availableHours = parseFloat(personnel.availableWorkHours) || 0
  if (availableHours >= 8) return 'success'
  if (availableHours >= 4) return 'warning'
  return 'danger'
}

/**
 * 计算利用率
 * @param {number} used 已使用数量
 * @param {number} total 总数量
 * @returns {string} 百分比字符串
 */
export function calculateUtilizationRate(used, total) {
  if (!total || total <= 0) return '0%'
  const rate = Math.round((used / total) * 100)
  return `${rate}%`
}

/**
 * 解析时间字符串为小时数
 * @param {string} timeStr 时间字符串 (HH:mm:ss)
 * @returns {number} 小时数
 */
export function parseTimeToHours(timeStr) {
  if (!timeStr) return 0
  
  const parts = timeStr.split(':')
  if (parts.length >= 2) {
    const hours = parseInt(parts[0]) || 0
    const minutes = parseInt(parts[1]) || 0
    const seconds = parseInt(parts[2]) || 0
    return hours + minutes / 60 + seconds / 3600
  }
  
  return 0
}

/**
 * 格式化人员姓名显示
 * @param {Object} personnel 人员对象
 * @returns {string} 格式化后的姓名
 */
export function formatPersonnelName(personnel) {
  if (!personnel) return '未知'
  return personnel.personnelName || personnel.userName || personnel.nickName || '未知'
}

/**
 * 获取班组信息显示文本
 * @param {Object} personnel 人员对象
 * @returns {string} 班组信息
 */
export function getTeamDisplayText(personnel) {
  if (!personnel) return '未分配'
  return personnel.teamName || personnel.deptName || '未分配'
}

/**
 * 验证时间格式
 * @param {string} timeStr 时间字符串
 * @returns {boolean} 是否为有效时间格式
 */
export function isValidTimeFormat(timeStr) {
  if (!timeStr) return false
  return /^\d{1,2}:\d{2}(:\d{2})?$/.test(timeStr)
}

/**
 * 获取排班状态图标
 * @param {string} status 排班状态
 * @returns {string} 图标类名
 */
export function getScheduleIcon(status) {
  const iconMap = {
    'normal': 'el-icon-check',
    'overtime': 'el-icon-warning',
    'absence': 'el-icon-close',
    'leave': 'el-icon-remove',
    'holiday': 'el-icon-star-off'
  }
  return iconMap[status] || 'el-icon-info'
}

/**
 * 获取排班状态颜色
 * @param {string} status 排班状态
 * @returns {string} 颜色值
 */
export function getScheduleIconColor(status) {
  const colorMap = {
    'normal': '#67C23A',
    'overtime': '#E6A23C', 
    'absence': '#F56C6C',
    'leave': '#909399',
    'holiday': '#409EFF'
  }
  return colorMap[status] || '#C0C4CC'
}