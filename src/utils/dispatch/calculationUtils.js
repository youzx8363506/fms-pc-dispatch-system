/**
 * 派工系统计算工具集 - 优化版本
 * 统一计算处理工具，提升计算准确性和性能
 * @author Claude Code Assistant (深度优化版)
 * @date 2025-09-11
 * @version 2.0.0
 */

import moment from 'moment'
import { timeUtils } from './timeUtils'

/**
 * 计算工具集
 */
export const calculationUtils = {
  /**
   * 计算工时总和
   * @param {Array} workOrders - 工单列表
   * @param {string} timeField - 时间字段名
   * @returns {number} 总工时（分钟）
   */
  calculateTotalWorkHours(workOrders, timeField = 'standardTime') {
    if (!Array.isArray(workOrders)) return 0
    
    return workOrders.reduce((total, order) => {
      const time = order[timeField] || 0
      const timeMinutes = typeof time === 'string' 
        ? this.parseTimeString(time) 
        : Number(time) || 0
      return total + timeMinutes
    }, 0)
  },

  /**
   * 计算标准工时
   * @param {number|string} baseTime - 基准时间（分钟或时间字符串）
   * @param {number} quantity - 数量
   * @param {number} efficiency - 效率系数（默认1.0）
   * @returns {number} 计算后的工时（分钟）
   */
  calculateStandardTime(baseTime, quantity = 1, efficiency = 1.0) {
    if (!baseTime || quantity <= 0) return 0
    
    const baseMinutes = typeof baseTime === 'string' 
      ? this.parseTimeString(baseTime)
      : Number(baseTime) || 0
    
    return Math.round((baseMinutes * quantity) / efficiency)
  },

  /**
   * 计算设备利用率
   * @param {number} actualTime - 实际时间（分钟）
   * @param {number} availableTime - 可用时间（分钟）
   * @returns {number} 利用率（百分比，0-100）
   */
  calculateMachineUtilization(actualTime, availableTime) {
    if (!availableTime || availableTime === 0) return 0
    if (!actualTime || actualTime < 0) return 0
    
    const utilization = (actualTime / availableTime) * 100
    return Math.min(100, Math.round(utilization * 10) / 10) // 保留1位小数，最大100%
  },

  /**
   * 计算完工率
   * @param {number} completedQuantity - 完成数量
   * @param {number} totalQuantity - 总数量
   * @returns {number} 完工率（百分比，0-100）
   */
  calculateCompletionRate(completedQuantity, totalQuantity) {
    if (!totalQuantity || totalQuantity === 0) return 0
    if (!completedQuantity || completedQuantity < 0) return 0
    
    const rate = (completedQuantity / totalQuantity) * 100
    return Math.min(100, Math.round(rate * 10) / 10) // 保留1位小数，最大100%
  },

  /**
   * 计算加权平均值
   * @param {Array} items - 项目列表 [{value, weight}]
   * @returns {number} 加权平均值
   */
  calculateWeightedAverage(items) {
    if (!Array.isArray(items) || items.length === 0) return 0
    
    const totalWeight = items.reduce((sum, item) => sum + (item.weight || 0), 0)
    if (totalWeight === 0) return 0
    
    const weightedSum = items.reduce((sum, item) => {
      const value = Number(item.value) || 0
      const weight = Number(item.weight) || 0
      return sum + (value * weight)
    }, 0)
    
    return Math.round((weightedSum / totalWeight) * 100) / 100 // 保留2位小数
  },

  /**
   * 计算工序间隔时间
   * @param {Array} processes - 工序列表
   * @returns {Array} 包含间隔时间的工序列表
   */
  calculateProcessIntervals(processes) {
    if (!Array.isArray(processes) || processes.length === 0) return []
    
    return processes.map((process, index) => {
      if (index === 0) {
        return { ...process, interval: 0, intervalDisplay: '0分钟' }
      }
      
      const prevProcess = processes[index - 1]
      if (!prevProcess.endTime || !process.startTime) {
        return { ...process, interval: 0, intervalDisplay: '时间缺失' }
      }
      
      const interval = timeUtils.calculateDuration(prevProcess.endTime, process.startTime)
      const intervalMinutes = Math.max(0, interval)
      
      return { 
        ...process, 
        interval: intervalMinutes,
        intervalDisplay: this.formatDuration(intervalMinutes)
      }
    })
  },

  /**
   * 计算人员工作负荷
   * @param {Object} personnel - 人员信息
   * @param {Array} assignments - 派工任务列表
   * @returns {Object} 工作负荷分析
   */
  calculatePersonnelWorkload(personnel, assignments = []) {
    if (!personnel) return { totalMinutes: 0, utilization: 0, assignments: 0 }
    
    const totalMinutes = assignments.reduce((sum, assignment) => {
      if (assignment.personnelId === personnel.id) {
        return sum + this.calculateStandardTime(assignment.standardTime, assignment.quantity)
      }
      return sum
    }, 0)
    
    // 假设每天标准工作时间为8小时（480分钟）
    const standardDailyMinutes = 8 * 60
    const utilization = this.calculateMachineUtilization(totalMinutes, standardDailyMinutes)
    
    return {
      totalMinutes,
      totalHours: Math.round((totalMinutes / 60) * 10) / 10,
      utilization,
      assignments: assignments.filter(a => a.personnelId === personnel.id).length,
      status: this.getWorkloadStatus(utilization)
    }
  },

  /**
   * 计算任务优先级评分
   * @param {Object} task - 任务信息
   * @param {Object} criteria - 评分标准
   * @returns {Object} 优先级评分结果
   */
  calculateTaskPriority(task, criteria = {}) {
    if (!task) return { score: 0, level: 'low', factors: {} }
    
    const factors = {
      urgency: this.calculateUrgencyScore(task.dueDate, criteria.urgencyWeight || 0.3),
      importance: this.calculateImportanceScore(task.importance, criteria.importanceWeight || 0.25),
      complexity: this.calculateComplexityScore(task.complexity, criteria.complexityWeight || 0.2),
      resource: this.calculateResourceScore(task.requiredResources, criteria.resourceWeight || 0.25)
    }
    
    const totalScore = Object.values(factors).reduce((sum, score) => sum + score, 0)
    
    return {
      score: Math.round(totalScore * 100) / 100,
      level: this.getPriorityLevel(totalScore),
      factors,
      recommendation: this.getPriorityRecommendation(totalScore, factors)
    }
  },

  /**
   * 计算批次分配方案
   * @param {number} totalQuantity - 总数量
   * @param {Array} resources - 资源列表
   * @param {string} method - 分配方法: 'equal', 'weighted', 'capacity'
   * @returns {Array} 分配方案
   */
  calculateBatchAllocation(totalQuantity, resources, method = 'equal') {
    if (!totalQuantity || !Array.isArray(resources) || resources.length === 0) {
      return []
    }
    
    switch (method) {
      case 'weighted':
        return this.calculateWeightedAllocation(totalQuantity, resources)
      case 'capacity':
        return this.calculateCapacityAllocation(totalQuantity, resources)
      case 'equal':
      default:
        return this.calculateEqualAllocation(totalQuantity, resources)
    }
  },

  /**
   * 解析时间字符串为分钟
   * @param {string} timeString - 时间字符串 (HH:mm:ss 或 HH:mm)
   * @returns {number} 分钟数
   */
  parseTimeString(timeString) {
    if (!timeString || typeof timeString !== 'string') return 0
    
    const parts = timeString.split(':')
    if (parts.length < 2) return 0
    
    const hours = parseInt(parts[0], 10) || 0
    const minutes = parseInt(parts[1], 10) || 0
    
    return hours * 60 + minutes
  },

  /**
   * 格式化持续时间显示
   * @param {number} minutes - 分钟数
   * @returns {string} 格式化后的持续时间
   */
  formatDuration(minutes) {
    if (!minutes || minutes === 0) return '0分钟'
    
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    
    if (hours === 0) return `${mins}分钟`
    if (mins === 0) return `${hours}小时`
    return `${hours}小时${mins}分钟`
  },

  /**
   * 计算紧急程度评分
   * @param {string|Date} dueDate - 截止日期
   * @param {number} weight - 权重
   * @returns {number} 紧急程度评分
   */
  calculateUrgencyScore(dueDate, weight = 1) {
    if (!dueDate) return 0
    
    const due = moment(dueDate)
    const now = moment()
    const diffDays = due.diff(now, 'days')
    
    let score = 0
    if (diffDays < 0) {
      score = 1.0 // 已过期
    } else if (diffDays === 0) {
      score = 0.9 // 今天到期
    } else if (diffDays === 1) {
      score = 0.8 // 明天到期
    } else if (diffDays <= 3) {
      score = 0.6 // 3天内到期
    } else if (diffDays <= 7) {
      score = 0.4 // 一周内到期
    } else {
      score = Math.max(0.1, 1 - (diffDays / 30)) // 根据天数递减
    }
    
    return score * weight
  },

  /**
   * 计算重要性评分
   * @param {string|number} importance - 重要性级别
   * @param {number} weight - 权重
   * @returns {number} 重要性评分
   */
  calculateImportanceScore(importance, weight = 1) {
    const importanceMap = {
      'critical': 1.0,
      'high': 0.8,
      'medium': 0.5,
      'low': 0.2,
      4: 1.0,
      3: 0.8,
      2: 0.5,
      1: 0.2
    }
    
    const score = importanceMap[importance] || 0.5
    return score * weight
  },

  /**
   * 计算复杂度评分
   * @param {string|number} complexity - 复杂度
   * @param {number} weight - 权重
   * @returns {number} 复杂度评分
   */
  calculateComplexityScore(complexity, weight = 1) {
    const complexityMap = {
      'simple': 0.2,
      'medium': 0.5,
      'complex': 0.8,
      'very_complex': 1.0,
      1: 0.2,
      2: 0.5,
      3: 0.8,
      4: 1.0
    }
    
    const score = complexityMap[complexity] || 0.5
    return score * weight
  },

  /**
   * 计算资源需求评分
   * @param {Array|number} requiredResources - 所需资源
   * @param {number} weight - 权重
   * @returns {number} 资源需求评分
   */
  calculateResourceScore(requiredResources, weight = 1) {
    if (typeof requiredResources === 'number') {
      return Math.min(1.0, requiredResources / 10) * weight
    }
    
    if (Array.isArray(requiredResources)) {
      const resourceCount = requiredResources.length
      return Math.min(1.0, resourceCount / 5) * weight
    }
    
    return 0.5 * weight // 默认中等资源需求
  },

  /**
   * 获取优先级等级
   * @param {number} score - 评分
   * @returns {string} 优先级等级
   */
  getPriorityLevel(score) {
    if (score >= 0.8) return 'urgent'
    if (score >= 0.6) return 'high'
    if (score >= 0.4) return 'medium'
    return 'low'
  },

  /**
   * 获取优先级建议
   * @param {number} score - 总评分
   * @param {Object} factors - 评分因子
   * @returns {string} 建议
   */
  getPriorityRecommendation(score, factors) {
    if (score >= 0.8) {
      return '紧急任务，建议立即安排执行'
    } else if (score >= 0.6) {
      return '高优先级任务，建议优先安排'
    } else if (score >= 0.4) {
      return '中等优先级，可按计划安排'
    } else {
      return '低优先级，可延后处理'
    }
  },

  /**
   * 获取工作负荷状态
   * @param {number} utilization - 利用率
   * @returns {string} 状态
   */
  getWorkloadStatus(utilization) {
    if (utilization >= 100) return 'overload'
    if (utilization >= 80) return 'high'
    if (utilization >= 60) return 'medium'
    if (utilization >= 30) return 'low'
    return 'idle'
  },

  /**
   * 平均分配
   * @param {number} totalQuantity - 总数量
   * @param {Array} resources - 资源列表
   * @returns {Array} 分配方案
   */
  calculateEqualAllocation(totalQuantity, resources) {
    const baseAmount = Math.floor(totalQuantity / resources.length)
    const remainder = totalQuantity % resources.length
    
    return resources.map((resource, index) => ({
      resourceId: resource.id || index,
      resourceName: resource.name || `资源${index + 1}`,
      allocatedQuantity: baseAmount + (index < remainder ? 1 : 0),
      percentage: Math.round(((baseAmount + (index < remainder ? 1 : 0)) / totalQuantity) * 100)
    }))
  },

  /**
   * 按权重分配
   * @param {number} totalQuantity - 总数量
   * @param {Array} resources - 资源列表
   * @returns {Array} 分配方案
   */
  calculateWeightedAllocation(totalQuantity, resources) {
    const totalWeight = resources.reduce((sum, resource) => sum + (resource.weight || 1), 0)
    
    return resources.map(resource => {
      const weight = resource.weight || 1
      const allocatedQuantity = Math.round((weight / totalWeight) * totalQuantity)
      
      return {
        resourceId: resource.id,
        resourceName: resource.name,
        weight,
        allocatedQuantity,
        percentage: Math.round((allocatedQuantity / totalQuantity) * 100)
      }
    })
  },

  /**
   * 按产能分配
   * @param {number} totalQuantity - 总数量
   * @param {Array} resources - 资源列表
   * @returns {Array} 分配方案
   */
  calculateCapacityAllocation(totalQuantity, resources) {
    const totalCapacity = resources.reduce((sum, resource) => sum + (resource.capacity || 0), 0)
    if (totalCapacity === 0) return this.calculateEqualAllocation(totalQuantity, resources)
    
    return resources.map(resource => {
      const capacity = resource.capacity || 0
      const allocatedQuantity = Math.min(
        capacity, 
        Math.round((capacity / totalCapacity) * totalQuantity)
      )
      
      return {
        resourceId: resource.id,
        resourceName: resource.name,
        capacity,
        allocatedQuantity,
        utilization: capacity > 0 ? Math.round((allocatedQuantity / capacity) * 100) : 0,
        percentage: Math.round((allocatedQuantity / totalQuantity) * 100)
      }
    })
  }
}

/**
 * 向后兼容的导出方式
 */
export const calculateStandardTime = calculationUtils.calculateStandardTime
export const calculateTotalWorkHours = calculationUtils.calculateTotalWorkHours
export const calculateCompletionRate = calculationUtils.calculateCompletionRate

export default calculationUtils