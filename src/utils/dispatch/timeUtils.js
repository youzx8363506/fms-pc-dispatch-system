/**
 * 派工系统时间处理工具集 - 优化版本
 * 统一时间处理工具，减少重复代码，提升性能和可维护性
 * @author Claude Code Assistant (深度优化版)
 * @date 2025-09-11
 * @version 2.0.0
 */

import moment from 'moment'

/**
 * 时间处理工具集 - 基于moment.js的统一时间处理
 */
export const timeUtils = {
  /**
   * 格式化时间 - 通用格式化方法
   * @param {string|Date} time - 时间
   * @param {string} format - 格式化模板
   * @returns {string} 格式化后的时间字符串
   */
  formatTime(time, format = 'YYYY-MM-DD HH:mm:ss') {
    if (!time) return ''
    return moment(time).format(format)
  },

  /**
   * 获取当前班次信息 - 增强版
   * @param {Date|string} currentTime - 当前时间，默认为系统当前时间
   * @returns {Object} 班次信息
   */
  getCurrentShift(currentTime = new Date()) {
    const time = moment(currentTime)
    const hour = time.hour()
    
    // 定义班次时间段
    const shifts = [
      { name: '夜班', code: 'night', start: 0, end: 8, label: '00:00-08:00' },
      { name: '白班', code: 'day', start: 8, end: 16, label: '08:00-16:00' },
      { name: '中班', code: 'evening', start: 16, end: 24, label: '16:00-24:00' }
    ]
    
    const currentShift = shifts.find(shift => 
      hour >= shift.start && hour < shift.end
    )
    
    return currentShift || shifts[0] // 默认返回夜班
  },

  /**
   * 计算时间差（分钟）- 优化版
   * @param {string|Date} startTime - 开始时间
   * @param {string|Date} endTime - 结束时间
   * @returns {number} 时间差（分钟）
   */
  calculateDuration(startTime, endTime) {
    if (!startTime || !endTime) return 0
    return moment(endTime).diff(moment(startTime), 'minutes')
  },

  /**
   * 时间范围验证 - 增强版
   * @param {string|Date} startTime - 开始时间
   * @param {string|Date} endTime - 结束时间
   * @returns {Object} 验证结果
   */
  validateTimeRange(startTime, endTime) {
    if (!startTime || !endTime) {
      return { valid: false, message: '开始时间和结束时间不能为空' }
    }
    
    const start = moment(startTime)
    const end = moment(endTime)
    
    if (!start.isValid() || !end.isValid()) {
      return { valid: false, message: '时间格式不正确' }
    }
    
    if (start.isSameOrAfter(end)) {
      return { valid: false, message: '开始时间必须早于结束时间' }
    }
    
    // 检查时间范围是否合理（不超过24小时）
    const duration = end.diff(start, 'hours')
    if (duration > 24) {
      return { valid: false, message: '时间跨度不能超过24小时' }
    }
    
    return { valid: true, message: '' }
  },

  /**
   * 生成时间选择器选项
   * @param {number} interval - 时间间隔（分钟），默认30分钟
   * @returns {Array} 时间选项列表
   */
  generateTimeOptions(interval = 30) {
    const options = []
    const start = moment().startOf('day')
    
    for (let i = 0; i < 24 * 60; i += interval) {
      const time = moment(start).add(i, 'minutes')
      options.push({
        value: time.format('HH:mm'),
        label: time.format('HH:mm'),
        minutes: i
      })
    }
    
    return options
  }
}

/**
 * 将Date对象格式化为YYYY-MM-DD HH:mm:ss格式 - 向后兼容方法
 * @param {Date} date - 要格式化的日期对象
 * @returns {string} 格式化后的日期时间字符串
 */
export function formatDateTime(date) {
  return timeUtils.formatTime(date, 'YYYY-MM-DD HH:mm:ss')
}

/**
 * 将Date对象格式化为HH:mm:ss格式 - 向后兼容方法
 * @param {Date} date - 要格式化的日期对象
 * @returns {string} 格式化后的时间字符串
 */
export function formatTimeOnly(date) {
  return timeUtils.formatTime(date, 'HH:mm:ss')
}

/**
 * 计算两个时间之间的标准工时 - 向后兼容方法
 * @param {string|Date} startTime - 开始时间
 * @param {string|Date} endTime - 结束时间
 * @returns {string} 标准工时 (小时，保留2位小数)
 */
export function calculateStandardHours(startTime, endTime) {
  const minutes = timeUtils.calculateDuration(startTime, endTime)
  const hours = minutes / 60
  return Math.max(0, hours).toFixed(2)
}

/**
 * 获取当前班次信息 - 向后兼容方法
 * @returns {Object} 班次信息对象
 */
export function getCurrentShift() {
  const shiftInfo = timeUtils.getCurrentShift()
  const today = new Date()
  const todayStr = today.toLocaleDateString('en-CA') // 🔧 修复时区问题：使用本地日期
  
  return {
    shiftName: shiftInfo.name,
    startTime: new Date(`${todayStr} ${shiftInfo.start.toString().padStart(2, '0')}:00:00`),
    endTime: new Date(`${todayStr} ${shiftInfo.end.toString().padStart(2, '0')}:00:00`)
  }
}

/**
 * 生成快捷时间设置
 * @param {string} type - 时间类型: 'now'|'nextHour'|'tomorrow8am'|'tomorrow2pm'|'nextMonday'
 * @returns {Object} 包含startTime和endTime的对象
 */
export function generateQuickTimeSettings(type) {
  const now = new Date();
  let startTime = new Date();
  let endTime = new Date();
  
  switch(type) {
    case 'now':
      // 当前时间
      startTime = now;
      endTime = new Date(now.getTime() + 8 * 60 * 60 * 1000); // 8小时后
      break;
      
    case 'nextHour':
      // 下一小时
      startTime = new Date(now.getTime() + 60 * 60 * 1000);
      startTime.setMinutes(0, 0, 0);
      endTime = new Date(startTime.getTime() + 8 * 60 * 60 * 1000);
      break;
      
    case 'tomorrow8am':
      // 明天8点
      startTime = new Date(now);
      startTime.setDate(startTime.getDate() + 1);
      startTime.setHours(8, 0, 0, 0);
      endTime = new Date(startTime.getTime() + 8 * 60 * 60 * 1000);
      break;
      
    case 'tomorrow2pm':
      // 明天14点
      startTime = new Date(now);
      startTime.setDate(startTime.getDate() + 1);
      startTime.setHours(14, 0, 0, 0);
      endTime = new Date(startTime.getTime() + 8 * 60 * 60 * 1000);
      break;
      
    case 'nextMonday':
      // 下周一
      startTime = new Date(now);
      const daysUntilMonday = (8 - now.getDay()) % 7 || 7;
      startTime.setDate(startTime.getDate() + daysUntilMonday);
      startTime.setHours(8, 0, 0, 0);
      endTime = new Date(startTime.getTime() + 8 * 60 * 60 * 1000);
      break;
      
    default:
      // 默认当前时间
      startTime = now;
      endTime = new Date(now.getTime() + 8 * 60 * 60 * 1000);
      break;
  }
  
  return {
    startTime: formatTimeOnly(startTime),
    endTime: formatTimeOnly(endTime),
    startTimeDate: startTime,
    endTimeDate: endTime
  };
}

/**
 * 根据开始时间自动计算结束时间 (默认8小时工作时间)
 * @param {string} startTimeStr - 开始时间字符串 (HH:mm:ss格式)
 * @param {number} workHours - 工作小时数，默认8小时
 * @returns {string} 结束时间字符串 (HH:mm:ss格式)
 */
export function calculateEndTime(startTimeStr, workHours = 8) {
  if (!startTimeStr) return '';
  
  try {
    const today = new Date().toLocaleDateString('en-CA'); // 🔧 修复时区问题：使用本地日期
    const startTime = new Date(`${today} ${startTimeStr}`);
    
    if (isNaN(startTime.getTime())) {
      return '';
    }
    
    const endTime = new Date(startTime.getTime() + workHours * 60 * 60 * 1000);
    return formatTimeOnly(endTime);
  } catch (error) {
    console.warn('calculateEndTime error:', error);
    return '';
  }
}

/**
 * 将时间字符串转换为分钟数
 * @param {string} timeString - 时间字符串 (HH:mm:ss格式)
 * @returns {number} 分钟数
 */
export function timeToMinutes(timeString) {
  if (!timeString) return 0;
  
  // 如果传入的不是字符串，尝试转换或返回0
  if (typeof timeString !== 'string') {
    console.warn('timeToMinutes: 期望字符串参数，收到:', typeof timeString, timeString);
    return 0;
  }
  
  try {
    const parts = timeString.split(':');
    const hours = parseInt(parts[0], 10) || 0;
    const minutes = parseInt(parts[1], 10) || 0;
    return hours * 60 + minutes;
  } catch (error) {
    console.warn('timeToMinutes error:', error);
    return 0;
  }
}

/**
 * 将分钟数转换为时间字符串
 * @param {number} minutes - 分钟数
 * @returns {string} 时间字符串 (HH:mm:ss格式)
 */
export function minutesToTimeString(minutes) {
  if (!minutes || minutes < 0) return '00:00:00';
  
  const hours = Math.floor(minutes / 60);
  const mins = Math.floor(minutes % 60);
  
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:00`;
}

/**
 * 验证时间格式是否有效
 * @param {string} timeString - 时间字符串
 * @returns {boolean} 是否为有效的时间格式
 */
export function isValidTimeFormat(timeString) {
  if (!timeString || typeof timeString !== 'string') {
    return false;
  }
  
  // 支持的时间格式: HH:mm, HH:mm:ss
  const timeRegex = /^([0-1]?[0-9]|2[0-3]):([0-5]?[0-9])(:([0-5]?[0-9]))?$/;
  
  if (!timeRegex.test(timeString)) {
    return false;
  }
  
  try {
    const today = new Date().toLocaleDateString('en-CA'); // 🔧 修复时区问题：使用本地日期
    const testTime = new Date(`${today} ${timeString}`);
    return !isNaN(testTime.getTime());
  } catch (error) {
    return false;
  }
}

/**
 * 计算时间持续时间（分钟）
 * @param {string} startTime - 开始时间
 * @param {string} endTime - 结束时间
 * @returns {number} 持续时间（分钟）
 */
export function calculateTimeDuration(startTime, endTime) {
  if (!isValidTimeFormat(startTime) || !isValidTimeFormat(endTime)) {
    return 0;
  }
  
  const startMinutes = timeToMinutes(startTime);
  const endMinutes = timeToMinutes(endTime);
  
  // 处理跨天的情况
  if (endMinutes < startMinutes) {
    return (24 * 60) - startMinutes + endMinutes;
  }
  
  return endMinutes - startMinutes;
}

/**
 * 格式化时间持续时间显示
 * @param {number} minutes - 分钟数
 * @returns {string} 格式化后的持续时间字符串
 */
export function formatDurationDisplay(minutes) {
  if (!minutes || minutes <= 0) return '0分钟';
  
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  
  if (hours === 0) {
    return `${mins}分钟`;
  } else if (mins === 0) {
    return `${hours}小时`;
  } else {
    return `${hours}小时${mins}分钟`;
  }
}

/**
 * 计算可用工作时间
 * @param {string} startTime - 开始时间
 * @param {string} endTime - 结束时间
 * @param {Array} breaks - 休息时间段数组
 * @returns {number} 可用工作时间（分钟）
 */
export function calculateAvailableWorkHours(startTime, endTime, breaks = []) {
  const totalMinutes = calculateTimeDuration(startTime, endTime);
  
  if (breaks.length === 0) {
    return totalMinutes;
  }
  
  let breakMinutes = 0;
  breaks.forEach(breakPeriod => {
    if (breakPeriod.start && breakPeriod.end) {
      breakMinutes += calculateTimeDuration(breakPeriod.start, breakPeriod.end);
    }
  });
  
  return Math.max(0, totalMinutes - breakMinutes);
}

/**
 * 检测时间冲突
 * @param {Array} timeSlots - 时间段数组
 * @returns {boolean} 是否存在冲突
 */
export function detectTimeConflict(timeSlots) {
  if (!Array.isArray(timeSlots) || timeSlots.length < 2) {
    return false;
  }
  
  // 将时间段转换为分钟数进行比较
  const minuteSlots = timeSlots.map(slot => ({
    start: timeToMinutes(slot.startTime),
    end: timeToMinutes(slot.endTime),
    ...slot
  })).sort((a, b) => a.start - b.start);
  
  for (let i = 0; i < minuteSlots.length - 1; i++) {
    const current = minuteSlots[i];
    const next = minuteSlots[i + 1];
    
    // 检查是否有重叠
    if (current.end > next.start) {
      return true;
    }
  }
  
  return false;
}

/**
 * 计算排班持续时间
 * @param {string} startTime - 开始时间
 * @param {string} endTime - 结束时间
 * @param {Object} options - 选项
 * @returns {Object} 排班时间信息
 */
export function calculateScheduleDuration(startTime, endTime, options = {}) {
  const duration = calculateTimeDuration(startTime, endTime);
  const hours = Math.floor(duration / 60);
  const minutes = duration % 60;
  
  return {
    duration,
    hours,
    minutes,
    formatted: formatDurationDisplay(duration),
    isValid: duration > 0,
    isOvernight: timeToMinutes(endTime) < timeToMinutes(startTime)
  };
}

/**
 * 生成时间选项
 * @param {number} interval - 时间间隔（分钟）
 * @returns {Array} 时间选项数组
 */
export function generateTimeOptions(interval = 30) {
  const options = [];
  const totalMinutes = 24 * 60;
  
  for (let minutes = 0; minutes < totalMinutes; minutes += interval) {
    const timeString = minutesToTimeString(minutes);
    options.push({
      value: timeString,
      label: timeString.substring(0, 5) // 显示 HH:mm 格式
    });
  }
  
  return options;
}

/**
 * 获取当前时间字符串
 * @param {boolean} includeSeconds - 是否包含秒
 * @returns {string} 当前时间字符串
 */
export function getCurrentTimeString(includeSeconds = true) {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  
  if (includeSeconds) {
    const seconds = String(now.getSeconds()).padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  }
  
  return `${hours}:${minutes}`;
}