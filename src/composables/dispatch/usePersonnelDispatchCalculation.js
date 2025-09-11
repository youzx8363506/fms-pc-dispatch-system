// usePersonnelDispatchCalculation.js - 人员派工计算相关的逻辑


// 调试开关 - 设为 false 关闭所有调试日志
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

export function usePersonnelDispatchCalculation() {

  /**
   * 获取可用工时（数值格式）
   * @param {Object} personnel - 人员对象
   * @returns {number} 可用工时分钟数
   */
  const getAvailableWorkHoursNumeric = (personnel) => {
    if (!personnel.availableWorkHours) return 0
    
    try {
      if (typeof personnel.availableWorkHours === 'string' && personnel.availableWorkHours.includes(':')) {
        const parts = personnel.availableWorkHours.split(':')
        const hours = parseInt(parts[0]) || 0
        const minutes = parseInt(parts[1]) || 0
        return hours * 60 + minutes
      } else if (typeof personnel.availableWorkHours === 'number') {
        return personnel.availableWorkHours * 60 // 假设是小时数
      }
      
      return 0
    } catch (error) {
      debugError('解析可用工时失败:', personnel.availableWorkHours, error)
      return 0
    }
  }

  /**
   * 获取已派工工时
   * @param {Object} personnel - 人员对象
   * @returns {string} 格式化的已派工工时
   */
  const getDispatchedHours = (personnel) => {
    // 如果有派工信息，计算实际派工工时
    if (personnel.dispatchInfo && personnel.dispatchInfo.startTime && personnel.dispatchInfo.endTime) {
      const startParts = personnel.dispatchInfo.startTime.split(':')
      const endParts = personnel.dispatchInfo.endTime.split(':')
      
      const startMinutes = parseInt(startParts[0]) * 60 + parseInt(startParts[1])
      const endMinutes = parseInt(endParts[0]) * 60 + parseInt(endParts[1])
      
      let duration = endMinutes - startMinutes
      if (duration < 0) {
        duration += 24 * 60 // 跨天处理
      }
      
      const hours = Math.floor(duration / 60)
      const minutes = duration % 60
      
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:00`
    }
    
    return '00:00:00'
  }

  /**
   * 获取已派工工时（数值格式）
   * @param {Object} personnel - 人员对象
   * @returns {number} 已派工工时分钟数
   */
  const getDispatchedHoursNumeric = (personnel) => {
    if (personnel.dispatchInfo && personnel.dispatchInfo.startTime && personnel.dispatchInfo.endTime) {
      const startParts = personnel.dispatchInfo.startTime.split(':')
      const endParts = personnel.dispatchInfo.endTime.split(':')
      
      const startMinutes = parseInt(startParts[0]) * 60 + parseInt(startParts[1])
      const endMinutes = parseInt(endParts[0]) * 60 + parseInt(endParts[1])
      
      let duration = endMinutes - startMinutes
      if (duration < 0) {
        duration += 24 * 60 // 跨天处理
      }
      
      return duration
    }
    
    return 0
  }

  /**
   * 获取最大数量
   * @param {Object} personnel - 人员对象
   * @returns {number} 最大数量
   */
  const getMaxQuantity = (personnel) => {
    return personnel.maxQuantity || 9999
  }

  /**
   * 获取数量值
   * @param {Object} personnel - 人员对象
   * @returns {number} 当前派工数量
   */
  const getQuantityValue = (personnel) => {
    return (personnel.dispatchInfo && personnel.dispatchInfo.assignedQuantity) || 0
  }

  /**
   * 获取利用率
   * @param {Object} personnel - 人员对象
   * @returns {string} 利用率百分比
   */
  const getUtilizationRate = (personnel) => {
    // 获取可用工时（分钟）
    const availableMinutes = getAvailableWorkHoursNumeric(personnel)
    if (!availableMinutes || availableMinutes === 0) {
      return '0%'
    }
    
    // 获取已派工工时（分钟）
    const dispatchedMinutes = getDispatchedHoursNumeric(personnel)
    if (!dispatchedMinutes || dispatchedMinutes === 0) {
      return '0%'
    }
    
    const rate = (dispatchedMinutes / availableMinutes) * 100
    return `${Math.min(rate, 100).toFixed(1)}%`
  }

  /**
   * 获取利用率样式类
   * @param {Object} personnel - 人员对象
   * @returns {string} CSS类名
   */
  const getUtilizationRateClass = (personnel) => {
    const rate = parseFloat(getUtilizationRate(personnel))
    
    if (rate >= 100) {
      return 'over-utilized'
    } else if (rate >= 80) {
      return 'high-utilized'
    } else if (rate >= 50) {
      return 'normal-utilized'
    } else {
      return 'low-utilized'
    }
  }

  /**
   * 获取今日已派工工时
   * @param {Object} personnel - 人员对象
   * @returns {string} 格式化的今日已派工工时
   */
  const getDispatchedHoursToday = (personnel) => {
    let totalMinutes = 0
    
    // 如果人员对象中已经计算好了今日派工工时，直接使用
    if (personnel.dispatchedHoursToday !== undefined) {
      // 如果是时分秒格式字符串，转换为分钟
      if (typeof personnel.dispatchedHoursToday === 'string' && personnel.dispatchedHoursToday.includes(':')) {
        const parts = personnel.dispatchedHoursToday.split(':')
        const hours = parseInt(parts[0]) || 0
        const minutes = parseInt(parts[1]) || 0
        totalMinutes = hours * 60 + minutes
      } else if (typeof personnel.dispatchedHoursToday === 'number') {
        totalMinutes = personnel.dispatchedHoursToday
      }
    } else {
      // 如果没有预计算的数据，使用当前派工信息
      totalMinutes = getDispatchedHoursNumeric(personnel)
    }
    
    return formatMinutesToHMS(totalMinutes)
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
   * 获取排班时间显示
   * @param {Object} personnel - 人员对象
   * @returns {string} 排班时间显示文本
   */
  const getScheduleTimeDisplay = (personnel) => {
    // 提取时间部分，去掉班组名称
    if (personnel.scheduleInfo) {
      const timeMatch = personnel.scheduleInfo.match(/(\d{1,2}:\d{2}-\d{1,2}:\d{2})/)
      
      if (timeMatch) {
        return timeMatch[1]
      }
    }
    
    // 如果没有从scheduleInfo中提取到时间，尝试直接使用shift时间字段
    if (personnel.shiftStartTime && personnel.shiftEndTime) {
      return `${personnel.shiftStartTime}-${personnel.shiftEndTime}`
    }
    
    return '未排班'
  }

  /**
   * 检查是否有时间冲突
   * @param {Object} personnel - 人员对象
   * @returns {boolean} 是否存在时间冲突
   */
  const hasTimeConflict = (personnel) => {
    // 实现时间冲突检测逻辑
    // 这里需要根据具体的业务规则来实现
    // 比如检查派工时间是否与排班时间冲突，是否与其他任务时间重叠等
    
    if (!personnel.dispatchInfo || !personnel.dispatchInfo.startTime || !personnel.dispatchInfo.endTime) {
      return false
    }
    
    // 简单的时间有效性检查
    const startTime = personnel.dispatchInfo.startTime
    const endTime = personnel.dispatchInfo.endTime
    
    if (startTime >= endTime) {
      return true // 开始时间不能晚于或等于结束时间
    }
    
    return false
  }

  /**
   * 生成派工信息的默认值
   * @param {Object} personnel - 人员对象
   * @param {Object} taskInfo - 任务信息
   * @returns {Object} 默认派工信息
   */
  const generateDefaultDispatchInfo = (personnel, taskInfo) => {
    const now = new Date()
    let defaultStartTime = ''
    let defaultEndTime = ''
    
    // 设置默认开始时间
    if (personnel.hasSchedule && personnel.shiftStartTime) {
      // 如果有排班，使用排班的开始时间
      defaultStartTime = personnel.shiftStartTime.toString()
      
      if (personnel.shiftEndTime) {
        // 如果有排班结束时间，计算合理的默认结束时间
        defaultEndTime = personnel.shiftEndTime.toString()
      }
    }
    
    // 如果没有排班时间，使用任务期望时间
    if (!defaultStartTime && taskInfo && taskInfo.expectStartTime) {
      const expectStart = new Date(taskInfo.expectStartTime)
      defaultStartTime = `${expectStart.getHours().toString().padStart(2, '0')}:${expectStart.getMinutes().toString().padStart(2, '0')}`
      
      if (taskInfo.expectEndTime) {
        const expectEnd = new Date(taskInfo.expectEndTime)
        defaultEndTime = `${expectEnd.getHours().toString().padStart(2, '0')}:${expectEnd.getMinutes().toString().padStart(2, '0')}`
      }
    }
    
    // 最后的兜底方案：使用当前时间的整点
    if (!defaultStartTime) {
      let hours = now.getHours()
      let minutes = now.getMinutes()
      
      // 向上取整到半小时
      if (minutes > 30) {
        hours = (hours + 1) % 24
        minutes = 0
      } else {
        minutes = 30
      }
      
      // 工作时间范围限制（8:00-18:00）
      if (hours < 8) {
        hours = 8
      } else if (hours > 18) {
        hours = 8 // 如果已经过了工作时间，设置为明天8点
      }
      
      defaultStartTime = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`
    }
    
    // 设置默认结束时间
    if (!defaultEndTime) {
      // 优先级1：对于有排班的人员，直接使用排班结束时间
      if (personnel.hasSchedule && personnel.shiftEndTime) {
        const shiftEnd = personnel.shiftEndTime.toString()
        defaultEndTime = shiftEnd.includes(':') ? shiftEnd : `${shiftEnd}:00`
      } else {
        // 优先级2：基于标准工时计算结束时间
        let standardSeconds = 0
        
        // 尝试从任务信息获取标准工时
        if (taskInfo) {
          // 优先使用任务的标准工时
          if (taskInfo.totalSeconds) {
            standardSeconds = parseInt(taskInfo.totalSeconds) || 0
          } else if (taskInfo.standardManualTime && taskInfo.standardMachineTime) {
            standardSeconds = (taskInfo.standardManualTime + taskInfo.standardMachineTime) || 0
          }
        }
        
        // 如果没有标准工时数据，使用默认2小时
        if (standardSeconds === 0) {
          standardSeconds = 2 * 3600 // 2小时
        }
        
        // 基于开始时间和标准工时计算结束时间
        const startParts = defaultStartTime.split(':')
        const startHours = parseInt(startParts[0])
        const startMinutes = parseInt(startParts[1])
        const startTotalMinutes = startHours * 60 + startMinutes
        
        const durationMinutes = Math.ceil(standardSeconds / 60)
        const endTotalMinutes = startTotalMinutes + durationMinutes
        
        const endHours = Math.floor(endTotalMinutes / 60) % 24
        const endMinutes = endTotalMinutes % 60
        
        defaultEndTime = `${endHours.toString().padStart(2, '0')}:${endMinutes.toString().padStart(2, '0')}`
      }
    }
    
    return {
      startTime: defaultStartTime,
      endTime: defaultEndTime,
      assignedQuantity: 1,
      selectedEquipmentId: null,
      remark: ''
    }
  }

  return {
    // 工时计算方法
    getAvailableWorkHoursNumeric,
    getDispatchedHours,
    getDispatchedHoursNumeric,
    getDispatchedHoursToday,
    
    // 数量相关方法
    getMaxQuantity,
    getQuantityValue,
    
    // 利用率计算
    getUtilizationRate,
    getUtilizationRateClass,
    
    // 时间显示方法
    getScheduleTimeDisplay,
    formatMinutesToHMS,
    
    // 业务逻辑方法
    hasTimeConflict,
    generateDefaultDispatchInfo
  }
}