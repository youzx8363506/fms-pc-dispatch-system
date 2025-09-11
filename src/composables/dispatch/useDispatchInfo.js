/**
 * 派工信息管理 Composable Hook - Vue 2 兼容版本
 * @author: Claude Code
 * @created: 2025-08-31
 * @description: 从PersonnelTable.vue中提取派工信息相关的复杂业务逻辑
 * @version: 1.0.0
 */

import Vue from 'vue'


// 调试开关 - 设为 false 关闭所有调试日志
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

export function useDispatchInfo() {
  
  // 使用Vue.observable创建响应式状态
  const state = Vue.observable({
    dispatchInfoCache: {}, // 派工信息缓存
    initialized: false
  })

  /**
   * 获取默认派工信息
   * @param {Object} personnel 人员信息
   * @param {Object} taskInfo 任务信息
   * @returns {Object} 派工信息对象
   */
  const getDispatchInfo = (personnel, taskInfo) => {
    if (!personnel.dispatchInfo) {
      
      // 🔧 设置默认派工时间
      let defaultStartTime = ''
      let defaultEndTime = ''
      
      // 获取当前时间
      const now = new Date()
      
      // 方案1：最优先使用人员的排班时间
      if (personnel.hasSchedule && personnel.shiftStartTime) {
        // 如果有排班，使用排班的开始时间
        // 需要将 "8:00" 格式转换为 "08:00:00" 格式
        const shiftStart = personnel.shiftStartTime.toString()
        const timeParts = shiftStart.split(':')
        const hours = (timeParts[0] || '0').padStart(2, '0')
        const minutes = (timeParts[1] || '0').padStart(2, '0')
        const seconds = timeParts[2] || '00'
        defaultStartTime = `${hours}:${minutes}:${seconds}`
        if (personnel.shiftEndTime) {
          // 如果有排班结束时间，计算合理的默认结束时间
          // 不能直接使用排班结束时间，因为那可能是整个班次的结束时间
          // 应该基于标准工时计算
          defaultEndTime = '' // 稍后基于标准工时计算
        }
      }
      
      // 方案2：使用任务的期望开始/结束时间
      if (!defaultStartTime && taskInfo && taskInfo.expectStartTime) {
        const expectStart = new Date(taskInfo.expectStartTime)
        // 只取时间部分 HH:mm:ss
        defaultStartTime = `${expectStart.getHours().toString().padStart(2, '0')}:${expectStart.getMinutes().toString().padStart(2, '0')}:00`
        
        if (taskInfo.expectEndTime) {
          const expectEnd = new Date(taskInfo.expectEndTime)
          defaultEndTime = `${expectEnd.getHours().toString().padStart(2, '0')}:${expectEnd.getMinutes().toString().padStart(2, '0')}:00`
        }
      }
      
      // 方案3：使用现在时间作为默认开始时间（降级方案）
      if (!defaultStartTime) {
        defaultStartTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:00`
      }
      
      // 根据标准工时和开始时间计算默认结束时间
      if (!defaultEndTime && defaultStartTime) {
        const startParts = defaultStartTime.split(':')
        const startMinutes = parseInt(startParts[0]) * 60 + parseInt(startParts[1])
        
        // 使用合理的默认工时（假设4小时）
        const defaultDurationMinutes = 4 * 60
        const endMinutes = startMinutes + defaultDurationMinutes
        
        // 处理跨日情况
        const endHours = Math.floor((endMinutes % (24 * 60)) / 60)
        const endMins = endMinutes % 60
        
        defaultEndTime = `${endHours.toString().padStart(2, '0')}:${endMins.toString().padStart(2, '0')}:00`
      }
      
      // 🔧 确定默认派工数量
      let defaultQuantity = 0
      
      // 方案1：优先使用任务的剩余数量
      if (taskInfo && taskInfo.remainingQuantity !== undefined && taskInfo.remainingQuantity > 0) {
        defaultQuantity = taskInfo.remainingQuantity
      }
      // 方案2：使用任务的总数量
      else if (taskInfo && taskInfo.quantity !== undefined && taskInfo.quantity > 0) {
        defaultQuantity = taskInfo.quantity
      }
      // 方案3：使用人员本身的派工数量
      else if (personnel.dispatchQuantity !== undefined && personnel.dispatchQuantity > 0) {
        defaultQuantity = personnel.dispatchQuantity
      }
      // 方案4：默认为1（最后的降级方案）
      else {
        defaultQuantity = 1
      }
      
      // 🔧 生成默认派工信息对象
      const dispatchInfo = {
        planStartTime: defaultStartTime,
        planEndTime: defaultEndTime,
        dispatchQuantity: defaultQuantity,
        
        // 其他默认字段
        personnelId: personnel.personnelId,
        personnelName: personnel.personnelName || personnel.userName,
        
        // 工位和岗位信息
        workstationId: personnel.workstationId || null,
        workstationName: personnel.workstationName || '',
        positionInfo: personnel.positionInfo || '',
        
        // 技能信息
        skillLevel: personnel.skillLevel || 1,
        skillLevelText: getSkillLevelText(personnel.skillLevel || 1),
        
        // 排班信息
        hasSchedule: personnel.hasSchedule || false,
        shiftStartTime: personnel.shiftStartTime || '',
        shiftEndTime: personnel.shiftEndTime || '',
        availableWorkHours: personnel.availableWorkHours || '00:00:00',
        
        // 状态字段
        isSelected: false,
        isDispatched: !!personnel.dispatchId,
        dispatchId: personnel.dispatchId || null,
        
        // 计算字段
        standardTime: personnel.standardTime || '00:00:00',
        standardTimeDisplay: personnel.standardTimeDisplay || '0h',
        
        // 元数据
        createTime: new Date().toISOString(),
        updateTime: new Date().toISOString(),
        dataSource: 'auto-generated' // 标记为自动生成
      }
      
      // 缓存派工信息
      state.dispatchInfoCache[personnel.personnelId] = dispatchInfo
      
      return dispatchInfo
    }
    
    return personnel.dispatchInfo
  }

  /**
   * 获取技能等级文本
   * @param {number} skillLevel 技能等级
   * @returns {string} 技能等级文本
   */
  const getSkillLevelText = (skillLevel) => {
    const levelMap = {
      1: '初级',
      2: '中级', 
      3: '高级',
      4: '专家',
      5: '大师'
    }
    return levelMap[skillLevel] || '未知'
  }

  /**
   * 批量初始化派工信息
   * @param {Array} personnelList 人员列表
   * @param {Object} taskInfo 任务信息
   * @param {Function} setFn Vue.set函数
   */
  const batchInitializeDispatchInfo = (personnelList, taskInfo, setFn) => {
    if (!personnelList || !Array.isArray(personnelList)) return

    personnelList.forEach(personnel => {
      if (!personnel.dispatchInfo) {
        const defaultDispatchInfo = getDispatchInfo(personnel, taskInfo)
        setFn(personnel, 'dispatchInfo', defaultDispatchInfo)
      }
    })
    
    state.initialized = true
    debugLog(`BatchDispatchInfo - 已初始化 ${personnelList.length} 个人员的派工信息`)
  }

  /**
   * 更新派工信息
   * @param {string} personnelId 人员ID
   * @param {Object} updates 更新字段
   */
  const updateDispatchInfo = (personnelId, updates) => {
    if (state.dispatchInfoCache[personnelId]) {
      Object.assign(state.dispatchInfoCache[personnelId], updates, {
        updateTime: new Date().toISOString()
      })
    }
  }

  /**
   * 清理派工信息缓存
   */
  const clearCache = () => {
    state.dispatchInfoCache = {}
    state.initialized = false
  }

  /**
   * 获取派工信息统计
   * @param {Array} selectedPersonnelList 选中的人员列表
   * @returns {Object} 统计信息
   */
  const getDispatchStatistics = (selectedPersonnelList) => {
    if (!selectedPersonnelList || !Array.isArray(selectedPersonnelList)) {
      return {
        totalCount: 0,
        totalQuantity: 0,
        totalHours: '00:00:00',
        averageSkillLevel: 0
      }
    }

    let totalQuantity = 0
    let totalMinutes = 0
    let totalSkillLevel = 0

    selectedPersonnelList.forEach(personnel => {
      const dispatchInfo = personnel.dispatchInfo || state.dispatchInfoCache[personnel.personnelId]
      if (dispatchInfo) {
        totalQuantity += dispatchInfo.dispatchQuantity || 0
        totalSkillLevel += dispatchInfo.skillLevel || 1
        
        // 计算工时分钟数
        if (dispatchInfo.planStartTime && dispatchInfo.planEndTime) {
          const startMinutes = timeToMinutes(dispatchInfo.planStartTime)
          const endMinutes = timeToMinutes(dispatchInfo.planEndTime)
          const duration = endMinutes - startMinutes
          if (duration > 0) {
            totalMinutes += duration
          }
        }
      }
    })

    return {
      totalCount: selectedPersonnelList.length,
      totalQuantity,
      totalHours: minutesToTime(totalMinutes),
      averageSkillLevel: selectedPersonnelList.length > 0 ? 
        Math.round((totalSkillLevel / selectedPersonnelList.length) * 10) / 10 : 0
    }
  }

  /**
   * 时间字符串转分钟数
   * @param {string} timeStr HH:mm:ss格式
   * @returns {number} 分钟数
   */
  const timeToMinutes = (timeStr) => {
    if (!timeStr) return 0
    const parts = timeStr.split(':')
    return parseInt(parts[0]) * 60 + parseInt(parts[1])
  }

  /**
   * 分钟数转时间字符串
   * @param {number} minutes 分钟数
   * @returns {string} HH:mm:ss格式
   */
  const minutesToTime = (minutes) => {
    if (minutes <= 0) return '00:00:00'
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:00`
  }

  return {
    // 响应式状态
    get dispatchInfoCache() { return state.dispatchInfoCache },
    get initialized() { return state.initialized },

    // 派工信息管理方法
    getDispatchInfo,
    batchInitializeDispatchInfo,
    updateDispatchInfo,
    clearCache,
    getDispatchStatistics,
    
    // 工具方法
    getSkillLevelText,
    timeToMinutes,
    minutesToTime
  }
}