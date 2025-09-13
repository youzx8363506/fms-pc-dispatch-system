/**
 * 时间处理工具函数
 * 从WorkHourDispatchDialog.vue优化拆分而来，修复时间精度问题
 * @author Claude Code Assistant
 * @date 2025-09-01
 */

/**
 * 时间字符串转换为分钟数 (修复精度问题)
 * @param {string} timeStr - 时间字符串 如 "12:30:45" 或 "08:00:00"
 * @returns {number} 分钟数
 */
export function timeToMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return 0;
  
  const parts = timeStr.split(':');
  if (parts.length < 2) return 0;
  
  const hours = parseInt(parts[0]) || 0;
  const minutes = parseInt(parts[1]) || 0;
  const seconds = parseInt(parts[2]) || 0;
  
  // ✅ 修复：正确处理秒数，避免精度问题
  // 使用Math.round确保秒数正确转换为分钟
  return hours * 60 + minutes + Math.round(seconds / 60);
}

/**
 * 分钟数转换为时间字符串
 * @param {number} minutes - 分钟数
 * @returns {string} 时间字符串 HH:mm:ss格式
 */
export function minutesToTimeString(minutes) {
  if (!minutes || minutes <= 0) return "00:00:00";
  
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  const secs = 0; // 转换回去时秒数为0
  
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * 格式化秒数为时间显示 (从原组件提取)
 * @param {number} seconds - 秒数
 * @returns {string} 格式化的时间字符串 HH:mm:ss
 */
export function formatTimeFromSeconds(seconds) {
  if (!seconds || seconds <= 0) {
    return "00:00:00";
  }
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * 格式化Date对象为时间字符串 (从原组件提取)
 * @param {Date} date - Date对象
 * @returns {string} HH:mm:ss格式的时间字符串
 */
export function formatTimeOnly(date) {
  if (!date || !(date instanceof Date)) return "00:00:00";
  
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

/**
 * 解析时间字符串为Date对象
 * @param {string} timeStr - 时间字符串 HH:mm:ss
 * @returns {Date} Date对象 (今天的日期+指定时间)
 */
export function parseTimeString(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return new Date();
  
  const today = new Date().toLocaleDateString('en-CA'); // 🔧 修复时区问题：使用本地日期
  return new Date(`${today} ${timeStr}`);
}

/**
 * 计算两个时间字符串之间的分钟差
 * @param {string} startTime - 开始时间 HH:mm:ss
 * @param {string} endTime - 结束时间 HH:mm:ss  
 * @returns {number} 分钟差
 */
export function calculateTimeDifference(startTime, endTime) {
  if (!startTime || !endTime) return 0;
  
  const startMinutes = timeToMinutes(startTime);
  const endMinutes = timeToMinutes(endTime);
  
  return Math.max(0, endMinutes - startMinutes);
}

/**
 * 验证时间字符串格式是否正确
 * @param {string} timeStr - 时间字符串
 * @returns {boolean} 是否为有效格式
 */
export function isValidTimeFormat(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return false;
  
  const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/;
  return timeRegex.test(timeStr);
}

/**
 * 时间字符串加减运算
 * @param {string} timeStr - 基础时间字符串
 * @param {number} hoursToAdd - 要加的小时数(可以为负数)
 * @returns {string} 计算后的时间字符串
 */
export function addHoursToTime(timeStr, hoursToAdd) {
  if (!timeStr || !hoursToAdd) return timeStr;
  
  const date = parseTimeString(timeStr);
  date.setHours(date.getHours() + hoursToAdd);
  return formatTimeOnly(date);
}

/**
 * 标准化日期时间字符串
 * @param {string|Date} dateTime - 日期时间字符串或Date对象
 * @returns {string|null} 标准化后的日期时间字符串 YYYY-MM-DD HH:mm:ss 格式，无效时返回null
 */
export function normalizeDateTime(dateTime) {
  if (!dateTime) return null;
  
  let date;
  if (dateTime instanceof Date) {
    date = dateTime;
  } else if (typeof dateTime === 'string') {
    // 处理各种可能的时间格式
    date = new Date(dateTime);
  } else {
    return null;
  }
  
  // 检查日期是否有效
  if (isNaN(date.getTime())) {
    return null;
  }
  
  // 格式化为标准格式 YYYY-MM-DD HH:mm:ss
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

/**
 * 计算两个时间之间的工时
 * @param {string} startTime - 开始时间
 * @param {string} endTime - 结束时间
 * @returns {string} 工时字符串 HH:mm:ss 格式，无效时返回 '-'
 */
export function calculateWorkHours(startTime, endTime) {
  if (!startTime || !endTime) return '-';
  
  try {
    const start = new Date(startTime);
    const end = new Date(endTime);
    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return '-';
    }
    
    if (end <= start) {
      return '00:00:00';
    }
    
    const diffMs = end - start;
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  } catch (error) {
    console.error('计算工时出错:', error);
    return '-';
  }
}

// 导出所有时间工具函数的集合
export default {
  timeToMinutes,
  minutesToTimeString,
  formatTimeFromSeconds,
  formatTimeOnly,
  parseTimeString,
  calculateTimeDifference,
  isValidTimeFormat,
  addHoursToTime,
  normalizeDateTime,
  calculateWorkHours
};