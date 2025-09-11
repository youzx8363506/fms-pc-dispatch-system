/**
 * 派工系统格式化工具集 - 优化版本
 * 统一格式化处理工具，提升数据展示的一致性和可维护性
 * @author Claude Code Assistant (深度优化版)
 * @date 2025-09-11
 * @version 2.0.0
 */

import { parseTime } from '@/utils'

/**
 * 统一格式化工具集
 */
export const formatUtils = {
  /**
   * 格式化工时显示 - 增强版
   * @param {string|number} time - 时间值（字符串格式HH:mm:ss或分钟数）
   * @param {string} format - 格式类型: 'zh' | 'en' | 'decimal' | 'auto'
   * @returns {string} 格式化后的工时字符串
   */
  formatWorkHours(time, format = 'zh') {
    if (!time || time === '00:00:00' || time === 0) {
      return format === 'decimal' ? '0.00' : (format === 'en' ? '0min' : '0分钟')
    }
    
    let minutes = 0
    
    // 处理不同类型的输入
    if (typeof time === 'number') {
      minutes = time
    } else if (typeof time === 'string') {
      const parts = time.split(':')
      if (parts.length >= 2) {
        minutes = parseInt(parts[0]) * 60 + parseInt(parts[1])
      }
    }
    
    if (minutes <= 0) return format === 'decimal' ? '0.00' : (format === 'en' ? '0min' : '0分钟')
    
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    
    switch (format) {
      case 'en':
        if (hours === 0) return `${mins}min`
        if (mins === 0) return `${hours}h`
        return `${hours}h ${mins}min`
      case 'decimal':
        return (minutes / 60).toFixed(2)
      case 'auto':
        // 自动选择最合适的显示格式
        if (minutes < 60) return `${mins}分钟`
        if (mins === 0) return `${hours}小时`
        return hours >= 8 ? `${(minutes/60).toFixed(1)}小时` : `${hours}小时${mins}分钟`
      case 'zh':
      default:
        if (hours === 0) return `${mins}分钟`
        if (mins === 0) return `${hours}小时`
        return `${hours}小时${mins}分钟`
    }
  },

  /**
   * 格式化数量显示 - 增强版
   * @param {number} quantity - 数量
   * @param {string} unit - 单位
   * @param {Object} options - 选项
   * @returns {string} 格式化后的数量字符串
   */
  formatQuantity(quantity, unit = '件', options = {}) {
    if (quantity === null || quantity === undefined || quantity === '') {
      return options.emptyText || '--'
    }
    
    const num = Number(quantity)
    if (isNaN(num)) {
      return options.emptyText || '--'
    }
    
    // 格式化数字
    let formattedNum = num
    
    if (options.decimals !== undefined) {
      formattedNum = num.toFixed(options.decimals)
    } else if (Number.isInteger(num)) {
      formattedNum = num.toString()
    } else {
      formattedNum = num.toFixed(2)
    }
    
    // 添加千分位分隔符
    if (options.useThousandsSeparator !== false && Math.abs(num) >= 1000) {
      formattedNum = Number(formattedNum).toLocaleString('zh-CN')
    }
    
    return `${formattedNum}${unit}`
  },

  /**
   * 格式化人员名称 - 简化版本
   * @param {Object} personnel - 人员对象
   * @returns {string} 格式化后的人员名称
   */
  formatPersonnelName(personnel) {
    if (!personnel) {
      return '未知人员'
    }
    
    const name = personnel.personnelName || personnel.operatorName || personnel.nickName || personnel.name || '未设置'
    const code = personnel.personnelCode || personnel.operatorCode || personnel.userName || personnel.code
    
    // 如果有编号，返回"姓名(编号)"格式，否则只返回姓名
    return code ? `${name}(${code})` : name
  },

  /**
   * 格式化持续时间 - 增强版
   * @param {number} minutes - 持续时间（分钟）
   * @param {string} format - 格式类型: 'zh' | 'en' | 'hm' | 'full'
   * @returns {string} 格式化后的持续时间字符串
   */
  formatDuration(minutes, format = 'zh') {
    if (!minutes || minutes <= 0) {
      return format === 'en' ? '0min' : '0分钟'
    }
    
    const totalMinutes = Math.floor(minutes)
    const hours = Math.floor(totalMinutes / 60)
    const mins = totalMinutes % 60
    
    switch (format) {
      case 'en':
        if (hours === 0) return `${mins}min`
        if (mins === 0) return `${hours}h`
        return `${hours}h ${mins}min`
      case 'hm':
        // HH:mm 格式
        return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`
      case 'full':
        // 完整格式 HH:mm:ss
        return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:00`
      case 'zh':
      default:
        if (hours === 0) return `${mins}分钟`
        if (mins === 0) return `${hours}小时`
        return `${hours}小时${mins}分钟`
    }
  },

  /**
   * 格式化人员显示 - 增强版
   * @param {Object} personnel - 人员对象
   * @param {string} format - 格式类型: 'name' | 'nameCode' | 'full' | 'card'
   * @returns {string|Object} 格式化后的人员信息
   */
  formatPersonnelDisplay(personnel, format = 'nameCode') {
    if (!personnel) {
      return format === 'card' ? {
        name: '未知人员',
        code: '--',
        position: '--',
        team: '--',
        status: '信息缺失'
      } : '未知人员'
    }
    
    const name = personnel.personnelName || personnel.operatorName || personnel.nickName || personnel.name || '未设置'
    const code = personnel.personnelCode || personnel.operatorCode || personnel.userName || personnel.code || '--'
    
    switch (format) {
      case 'name':
        return name
      case 'nameCode':
        return code !== '--' ? `${name}(${code})` : name
      case 'full':
        const position = personnel.positionName || '--'
        const team = personnel.teamName || '无班组'
        return `${name}(${code}) - ${position} - ${team}`
      case 'card':
        return {
          name,
          code,
          position: personnel.positionName || '--',
          team: personnel.teamName || '无班组',
          status: this.formatPersonnelStatus(personnel),
          phone: personnel.phoneNumber ? this.formatPhoneNumber(personnel.phoneNumber) : '--',
          department: personnel.departmentName || '--'
        }
      default:
        return name
    }
  },

  /**
   * 格式化人员状态显示
   * @param {Object} personnel - 人员信息
   * @returns {string} 格式化的状态显示
   */
  formatPersonnelStatus(personnel) {
    if (!personnel) {
      return '信息缺失'
    }
    
    // 判断排班状态
    if (!personnel.hasSchedule) {
      return '无排班'
    }
    
    // 判断工时状态
    if (personnel.workHourInfo) {
      const { availableWorkHours, assignedWorkHours } = personnel.workHourInfo
      
      if (availableWorkHours === '00:00:00') {
        return '工时已满'
      }
      
      if (assignedWorkHours && assignedWorkHours !== '00:00:00') {
        return '部分占用'
      }
    }
    
    return '可派工'
  },

  /**
   * 格式化设备显示
   * @param {Object} machine - 设备对象
   * @param {string} format - 格式类型: 'name' | 'nameCode' | 'full'
   * @returns {string} 格式化后的设备信息
   */
  formatMachineDisplay(machine, format = 'nameCode') {
    if (!machine) return '未知设备'
    
    const name = machine.machineName || machine.name || ''
    const code = machine.machineCode || machine.code || ''
    
    switch (format) {
      case 'name':
        return name
      case 'nameCode':
        return code ? `${name}(${code})` : name
      case 'full':
        const workstation = machine.workstationName || machine.workstation || ''
        return workstation ? `${name}(${code}) - ${workstation}` : `${name}(${code})`
      default:
        return name
    }
  },

  /**
   * 格式化状态显示
   * @param {string} status - 状态值
   * @param {Object} customMap - 自定义状态映射
   * @returns {Object} 包含文本、颜色、图标的状态信息
   */
  formatStatus(status, customMap = {}) {
    const defaultStatusMap = {
      pending: { text: '待派工', color: '#909399', icon: '⏳' },
      processing: { text: '进行中', color: '#409EFF', icon: '▶️' },
      completed: { text: '已完成', color: '#67C23A', icon: '✅' },
      cancelled: { text: '已取消', color: '#F56C6C', icon: '❌' },
      paused: { text: '已暂停', color: '#E6A23C', icon: '⏸️' }
    }
    
    const statusMap = { ...defaultStatusMap, ...customMap }
    const statusInfo = statusMap[status] || { 
      text: status || '未知', 
      color: '#909399', 
      icon: '❓' 
    }
    
    return {
      text: statusInfo.text,
      color: statusInfo.color,
      icon: statusInfo.icon,
      display: `${statusInfo.icon} ${statusInfo.text}`
    }
  }
}

/**
 * 格式化设备状态显示文本
 * @param {string} statusText 状态文本
 * @returns {string} 格式化的状态显示
 */
export function formatEquipmentStatus(statusText) {
  const statusMap = {
    'IDLE': { text: '空闲', color: 'success', icon: '⚪' },
    'RUNNING': { text: '运行中', color: 'primary', icon: '🟢' },
    'FAULT': { text: '故障', color: 'danger', icon: '🔴' },
    'MAINTENANCE': { text: '维护中', color: 'warning', icon: '🟡' },
    'OFFLINE': { text: '离线', color: 'info', icon: '⚫' }
  }
  
  const status = statusMap[statusText] || { text: '未知', color: 'info', icon: '❓' }
  
  return {
    text: status.text,
    color: status.color,
    icon: status.icon,
    display: `${status.icon} ${status.text}`
  }
}

/**
 * 格式化人员状态显示
 * @param {Object} personnel 人员信息
 * @returns {string} 格式化的状态显示
 */
export function formatPersonnelStatus(personnel) {
  if (!personnel) {
    return '信息缺失'
  }
  
  // 判断排班状态
  if (!personnel.hasSchedule) {
    return '无排班'
  }
  
  // 判断工时状态
  if (personnel.workHourInfo) {
    const { availableWorkHours, assignedWorkHours } = personnel.workHourInfo
    
    if (availableWorkHours === '00:00:00') {
      return '工时已满'
    }
    
    if (assignedWorkHours && assignedWorkHours !== '00:00:00') {
      return '部分占用'
    }
  }
  
  return '可派工'
}

/**
 * 格式化工时显示
 * @param {string|number} time 时间值（字符串格式HH:mm:ss或分钟数）
 * @param {Object} options 格式化选项
 * @returns {string} 格式化的时间显示
 */
export function formatWorkHourDisplay(time, options = {}) {
  if (!time || time === '00:00:00' || time === 0) {
    return options.emptyText || '--'
  }
  
  let timeStr = time
  if (typeof time === 'number') {
    // 将分钟数转换为HH:mm:ss格式
    const hours = Math.floor(time / 60)
    const minutes = Math.floor(time % 60)
    const seconds = Math.round((time % 1) * 60)
    timeStr = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  }
  
  // 根据选项决定显示格式
  if (options.showHoursOnly) {
    const parts = timeStr.split(':')
    const totalMinutes = parseInt(parts[0]) * 60 + parseInt(parts[1])
    const hours = (totalMinutes / 60).toFixed(1)
    return `${hours}小时`
  }
  
  if (options.hideSeconds) {
    return timeStr.substring(0, 5) // 只显示HH:mm
  }
  
  return timeStr
}

/**
 * 格式化数量显示
 * @param {number} quantity 数量值
 * @param {string} unit 单位
 * @param {Object} options 格式化选项
 * @returns {string} 格式化的数量显示
 */
export function formatQuantityDisplay(quantity, unit = '个', options = {}) {
  if (quantity === null || quantity === undefined || quantity === '') {
    return options.emptyText || '--'
  }
  
  const num = Number(quantity)
  if (isNaN(num)) {
    return options.emptyText || '--'
  }
  
  // 格式化数字
  let formattedNum = num
  
  if (options.decimals !== undefined) {
    formattedNum = num.toFixed(options.decimals)
  } else if (Number.isInteger(num)) {
    formattedNum = num.toString()
  } else {
    formattedNum = num.toFixed(2)
  }
  
  // 添加千分位分隔符
  if (options.useThousandsSeparator && Math.abs(num) >= 1000) {
    formattedNum = Number(formattedNum).toLocaleString()
  }
  
  return `${formattedNum}${unit}`
}

/**
 * 格式化百分比显示
 * @param {number} value 数值
 * @param {Object} options 格式化选项
 * @returns {string} 格式化的百分比显示
 */
export function formatPercentageDisplay(value, options = {}) {
  if (value === null || value === undefined || isNaN(value)) {
    return options.emptyText || '0%'
  }
  
  const decimals = options.decimals !== undefined ? options.decimals : 1
  const percentage = Number(value).toFixed(decimals)
  
  // 添加颜色标识
  if (options.withColor) {
    const num = Number(percentage)
    let color = 'inherit'
    
    if (num >= 100) {
      color = '#67C23A' // 绿色 - 优秀
    } else if (num >= 80) {
      color = '#409EFF' // 蓝色 - 良好
    } else if (num >= 60) {
      color = '#E6A23C' // 橙色 - 一般
    } else {
      color = '#F56C6C' // 红色 - 较差
    }
    
    return {
      text: `${percentage}%`,
      color,
      style: `color: ${color}`
    }
  }
  
  return `${percentage}%`
}

/**
 * 格式化日期时间显示
 * @param {string|Date} datetime 日期时间
 * @param {string} format 格式化模板
 * @returns {string} 格式化的日期时间显示
 */
export function formatDateTimeDisplay(datetime, format = 'YYYY-MM-DD HH:mm:ss') {
  if (!datetime) {
    return '--'
  }
  
  try {
    return parseTime(datetime, format)
  } catch (error) {
    console.warn('日期格式化失败:', error)
    return String(datetime)
  }
}

/**
 * 格式化人员名称显示 - 向后兼容函数
 * @param {Object} personnel 人员信息
 * @returns {string} 格式化的人员名称
 */
export function formatPersonnelName(personnel) {
  return formatUtils.formatPersonnelName(personnel)
}

/**
 * 格式化持续时间显示 - 向后兼容函数
 * @param {number} minutes 持续时间（分钟）
 * @param {string} format 格式类型
 * @returns {string} 格式化的持续时间
 */
export function formatDuration(minutes, format) {
  return formatUtils.formatDuration(minutes, format)
}

/**
 * 格式化人员信息显示
 * @param {Object} personnel 人员信息
 * @returns {Object} 格式化的人员显示信息
 */
export function formatPersonnelDisplay(personnel) {
  if (!personnel) {
    return {
      name: '未知人员',
      code: '--',
      position: '--',
      team: '--',
      status: '信息缺失'
    }
  }
  
  return {
    name: personnel.personnelName || personnel.nickName || '未设置',
    code: personnel.personnelCode || personnel.userName || '--',
    position: personnel.positionName || '--',
    team: personnel.teamName || '无班组',
    status: formatPersonnelStatus(personnel),
    phone: personnel.phoneNumber ? formatPhoneNumber(personnel.phoneNumber) : '--',
    department: personnel.departmentName || '--'
  }
}

/**
 * 格式化电话号码显示
 * @param {string} phoneNumber 电话号码
 * @returns {string} 格式化的电话号码
 */
export function formatPhoneNumber(phoneNumber) {
  if (!phoneNumber) {
    return '--'
  }
  
  // 移除所有非数字字符
  const digits = phoneNumber.replace(/\D/g, '')
  
  // 中国手机号格式化
  if (digits.length === 11 && digits.startsWith('1')) {
    return `${digits.substr(0, 3)}-${digits.substr(3, 4)}-${digits.substr(7, 4)}`
  }
  
  // 固定电话格式化（区号-号码）
  if (digits.length >= 10 && digits.length <= 12) {
    if (digits.length === 10) {
      return `${digits.substr(0, 3)}-${digits.substr(3, 7)}`
    } else if (digits.length === 11) {
      return `${digits.substr(0, 4)}-${digits.substr(4, 7)}`
    }
  }
  
  return phoneNumber
}

/**
 * 格式化文件大小显示
 * @param {number} bytes 字节数
 * @param {number} decimals 小数位数
 * @returns {string} 格式化的文件大小
 */
export function formatFileSizeDisplay(bytes, decimals = 2) {
  if (bytes === 0) return '0 Bytes'
  
  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB']
  
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i]
}

/**
 * 格式化错误信息显示
 * @param {Error|string} error 错误对象或错误信息
 * @returns {string} 格式化的错误信息
 */
export function formatErrorDisplay(error) {
  if (!error) {
    return '未知错误'
  }
  
  if (typeof error === 'string') {
    return error
  }
  
  if (error instanceof Error) {
    return error.message || error.toString()
  }
  
  if (error.msg) {
    return error.msg
  }
  
  if (error.message) {
    return error.message
  }
  
  return JSON.stringify(error)
}

/**
 * 格式化列表显示（用于多选项显示）
 * @param {Array} list 列表数组
 * @param {string} fieldName 显示字段名
 * @param {Object} options 格式化选项
 * @returns {string} 格式化的列表显示
 */
export function formatListDisplay(list, fieldName = 'name', options = {}) {
  if (!Array.isArray(list) || list.length === 0) {
    return options.emptyText || '无数据'
  }
  
  const maxCount = options.maxCount || 3
  const separator = options.separator || '、'
  
  const displayItems = list.slice(0, maxCount).map(item => {
    return typeof item === 'object' ? item[fieldName] || '未知' : String(item)
  })
  
  let result = displayItems.join(separator)
  
  if (list.length > maxCount) {
    result += `等${list.length}项`
  }
  
  return result
}

/**
 * 格式化工位信息显示
 * @param {Object} workstation 工位信息
 * @returns {Object} 格式化的工位显示信息
 */
export function formatWorkstationDisplay(workstation) {
  if (!workstation) {
    return {
      name: '未指定工位',
      code: '--',
      workshop: '--',
      status: '信息缺失'
    }
  }
  
  return {
    name: workstation.workstationName || '未设置',
    code: workstation.workstationCode || '--',
    workshop: workstation.workshopName || '--',
    status: workstation.enableFlag === 'Y' ? '启用' : '禁用',
    type: workstation.workstationType || '--'
  }
}

/**
 * 格式化任务信息摘要显示
 * @param {Object} task 任务信息
 * @returns {string} 格式化的任务摘要
 */
export function formatTaskSummaryDisplay(task) {
  if (!task) {
    return '任务信息缺失'
  }
  
  const parts = []
  
  if (task.taskName) {
    parts.push(task.taskName)
  }
  
  if (task.quantity && task.unitOfMeasure) {
    parts.push(`${task.quantity}${task.unitOfMeasure}`)
  }
  
  if (task.workstationName) {
    parts.push(`@${task.workstationName}`)
  }
  
  return parts.length > 0 ? parts.join(' - ') : '无任务信息'
}

/**
 * 格式化缓存键显示（调试用）
 * @param {string} key 缓存键
 * @param {number} maxLength 最大显示长度
 * @returns {string} 格式化的缓存键显示
 */
export function formatCacheKeyDisplay(key, maxLength = 50) {
  if (!key || typeof key !== 'string') {
    return '--'
  }
  
  if (key.length <= maxLength) {
    return key
  }
  
  const start = key.substring(0, Math.floor(maxLength / 2))
  const end = key.substring(key.length - Math.floor(maxLength / 2))
  
  return `${start}...${end}`
}