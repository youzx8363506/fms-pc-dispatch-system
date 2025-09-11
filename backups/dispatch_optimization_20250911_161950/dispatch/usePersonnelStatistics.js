// usePersonnelStatistics.js - 人员统计计算相关的逻辑

import Vue from 'vue'


// 调试开关 - 只显示已排字段相关日志
const DEBUG_ENABLED = true
const debugLog = (message, ...args) => {
  if (DEBUG_ENABLED && (message.includes('已排工时') || message.includes('已排字段') || message.includes('派工工时'))) {
    // console.log(`[已排字段] ${message}`, ...args)
  }
}
const debugWarn = () => {}
const debugError = () => {}

export function usePersonnelStatistics() {
  
  // 使用Vue.observable创建响应式状态
  const state = Vue.observable({
    statisticsCache: {}, // 统计数据缓存
    calculationTime: 0   // 计算时间戳
  })

  /**
   * 获取可用工时的数值
   * @param {Object} personnel - 人员信息
   * @returns {number} 可用工时（小时）
   */
  const getAvailableWorkHoursNumeric = (personnel) => {
    try {
      if (!personnel) return 0

      // 从人员信息中获取可用工时
      if (personnel.availableWorkHours !== undefined) {
        // 如果已经是数字，直接返回
        if (typeof personnel.availableWorkHours === 'number') {
          return personnel.availableWorkHours
        }
        
        // 如果是字符串，解析数值
        const parsed = parseFloat(personnel.availableWorkHours)
        return isNaN(parsed) ? 0 : parsed
      }

      // 从班次信息计算可用工时
      if (personnel.shiftInfo) {
        // 标准班次通常是8小时
        return 8.0
      }

      // 默认可用工时
      return 8.0
      
    } catch (error) {
      debugError('获取可用工时失败:', error)
      return 0
    }
  }

  /**
   * 获取已派工工时的数值
   * @param {Object} personnel - 人员信息
   * @returns {number} 已派工工时（小时）
   */
  const getDispatchedHoursNumeric = (personnel) => {
    try {
      if (!personnel) return 0

      // 从人员信息中获取已派工工时
      if (personnel.dispatchedHours !== undefined) {
        // 如果已经是数字，直接返回
        if (typeof personnel.dispatchedHours === 'number') {
          return personnel.dispatchedHours
        }
        
        // 如果是字符串，解析数值
        const parsed = parseFloat(personnel.dispatchedHours)
        return isNaN(parsed) ? 0 : parsed
      }

      // 从派工数量和标准工时计算
      if (personnel.dispatchQuantity && personnel.standardTime) {
        const quantity = personnel.dispatchQuantity || 0
        const standardTime = personnel.standardTime || 0
        return quantity * standardTime / 3600 // 转换为小时
      }

      return 0
      
    } catch (error) {
      debugError('获取已派工工时失败:', error)
      return 0
    }
  }

  /**
   * 计算人员工时利用率
   * @param {Object} personnel - 人员信息
   * @returns {number} 利用率（百分比，0-100）
   */
  const calculateUtilizationRate = (personnel) => {
    try {
      const available = getAvailableWorkHoursNumeric(personnel)
      const dispatched = getDispatchedHoursNumeric(personnel)
      
      if (available === 0) return 0
      return Math.min(100, (dispatched / available) * 100)
      
    } catch (error) {
      debugError('计算利用率失败:', error)
      return 0
    }
  }

  /**
   * 计算选中人员的总可用工时
   * @param {Array} selectedList - 选中的人员列表
   * @returns {string} 总可用工时显示文本
   */
  const calculateTotalAvailableHours = (selectedList) => {
    if (!selectedList || selectedList.length === 0) {
      return '0.00h'
    }
    
    const total = selectedList.reduce((sum, personnel) => {
      return sum + getAvailableWorkHoursNumeric(personnel)
    }, 0)
    
    return total.toFixed(2) + 'h'
  }

  /**
   * 计算选中人员的总派工工时
   * @param {Array} selectedList - 选中的人员列表
   * @returns {string} 总派工工时显示文本
   */
  const calculateTotalDispatchedHours = (selectedList) => {
    if (!selectedList || selectedList.length === 0) {
      return '0.00h'
    }
    
    const total = selectedList.reduce((sum, personnel) => {
      return sum + getDispatchedHoursNumeric(personnel)
    }, 0)
    
    return total.toFixed(2) + 'h'
  }

  /**
   * 计算整体工时利用率
   * @param {Array} selectedList - 选中的人员列表
   * @returns {string} 整体利用率显示文本
   */
  const calculateOverallUtilizationRate = (selectedList) => {
    if (!selectedList || selectedList.length === 0) {
      return '0%'
    }
    
    const totalAvailable = selectedList.reduce((sum, personnel) => {
      return sum + getAvailableWorkHoursNumeric(personnel)
    }, 0)
    
    const totalDispatched = selectedList.reduce((sum, personnel) => {
      return sum + getDispatchedHoursNumeric(personnel)
    }, 0)
    
    if (totalAvailable === 0) return '0%'
    return ((totalDispatched / totalAvailable) * 100).toFixed(1) + '%'
  }

  /**
   * 计算人员平均效率
   * @param {Array} selectedList - 选中的人员列表
   * @returns {number} 平均效率（百分比，0-100）
   */
  const calculateAverageEfficiency = (selectedList) => {
    if (!selectedList || selectedList.length === 0) {
      return 0
    }
    
    const totalEfficiency = selectedList.reduce((sum, personnel) => {
      const efficiency = personnel.efficiency || 0
      return sum + efficiency
    }, 0)
    
    return (totalEfficiency / selectedList.length).toFixed(1)
  }

  /**
   * 计算人员技能等级分布
   * @param {Array} selectedList - 选中的人员列表
   * @returns {Object} 技能等级分布统计
   */
  const calculateSkillLevelDistribution = (selectedList) => {
    if (!selectedList || selectedList.length === 0) {
      return {}
    }
    
    const distribution = {}
    selectedList.forEach(personnel => {
      const level = personnel.skillLevel || 1
      distribution[level] = (distribution[level] || 0) + 1
    })
    
    return distribution
  }

  /**
   * 计算班次人员分布
   * @param {Array} selectedList - 选中的人员列表
   * @returns {Object} 班次分布统计
   */
  const calculateShiftDistribution = (selectedList) => {
    if (!selectedList || selectedList.length === 0) {
      return {}
    }
    
    const distribution = {}
    selectedList.forEach(personnel => {
      const shift = personnel.shiftName || '未知班次'
      distribution[shift] = (distribution[shift] || 0) + 1
    })
    
    return distribution
  }

  /**
   * 计算工作站人员分布
   * @param {Array} selectedList - 选中的人员列表
   * @returns {Object} 工作站分布统计
   */
  const calculateWorkstationDistribution = (selectedList) => {
    if (!selectedList || selectedList.length === 0) {
      return {}
    }
    
    const distribution = {}
    selectedList.forEach(personnel => {
      const workstation = personnel.workstationName || `工位${personnel.workstationId}`
      distribution[workstation] = (distribution[workstation] || 0) + 1
    })
    
    return distribution
  }

  /**
   * 生成完整统计报告
   * @param {Array} selectedList - 选中的人员列表
   * @param {Array} totalList - 全部人员列表（可选）
   * @returns {Object} 统计报告
   */
  const generateStatisticsReport = (selectedList, totalList = null) => {
    const report = {
      basic: {
        totalPersonnel: selectedList ? selectedList.length : 0,
        totalAvailableHours: calculateTotalAvailableHours(selectedList),
        totalDispatchedHours: calculateTotalDispatchedHours(selectedList),
        overallUtilizationRate: calculateOverallUtilizationRate(selectedList),
        averageEfficiency: calculateAverageEfficiency(selectedList)
      },
      distribution: {
        skillLevel: calculateSkillLevelDistribution(selectedList),
        shift: calculateShiftDistribution(selectedList),
        workstation: calculateWorkstationDistribution(selectedList)
      },
      timestamp: Date.now()
    }

    // 如果提供了总人员列表，添加对比数据
    if (totalList) {
      report.comparison = {
        selectionRatio: totalList.length > 0 ? 
          ((selectedList ? selectedList.length : 0) / totalList.length * 100).toFixed(1) + '%' : '0%',
        totalPersonnelCount: totalList.length
      }
    }

    return report
  }

  /**
   * 缓存统计结果
   * @param {string} key - 缓存键
   * @param {Object} data - 统计数据
   */
  const cacheStatistics = (key, data) => {
    Vue.set(state.statisticsCache, key, {
      data,
      timestamp: Date.now()
    })
  }

  /**
   * 获取缓存的统计结果
   * @param {string} key - 缓存键
   * @param {number} maxAge - 最大缓存时间（毫秒）
   * @returns {Object|null} 缓存的数据或null
   */
  const getCachedStatistics = (key, maxAge = 30000) => {
    const cached = state.statisticsCache[key]
    if (!cached) return null

    const now = Date.now()
    if (now - cached.timestamp > maxAge) {
      // 缓存过期，清除
      Vue.delete(state.statisticsCache, key)
      return null
    }

    return cached.data
  }

  /**
   * 清理统计缓存
   * @param {string} key - 特定键，不传则清理所有
   */
  const clearStatisticsCache = (key = null) => {
    if (key) {
      Vue.delete(state.statisticsCache, key)
    } else {
      Vue.set(state, 'statisticsCache', {})
    }
  }

  return {
    // 基础数值计算
    getAvailableWorkHoursNumeric,
    getDispatchedHoursNumeric,
    calculateUtilizationRate,
    
    // 汇总统计计算
    calculateTotalAvailableHours,
    calculateTotalDispatchedHours,
    calculateOverallUtilizationRate,
    calculateAverageEfficiency,
    
    // 分布统计计算
    calculateSkillLevelDistribution,
    calculateShiftDistribution,
    calculateWorkstationDistribution,
    
    // 综合报告生成
    generateStatisticsReport,
    
    // 缓存管理
    cacheStatistics,
    getCachedStatistics,
    clearStatisticsCache,
    
    // 响应式状态访问
    get statisticsCache() { return state.statisticsCache }
  }
}