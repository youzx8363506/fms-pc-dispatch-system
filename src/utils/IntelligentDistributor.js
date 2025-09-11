/**
 * 智能分配算法工具类
 * 用于人员派工的智能分配功能
 * 
 * @author Claude Assistant
 * @date 2025-08-29
 */

class IntelligentDistributor {
  /**
   * 分配策略枚举
   */
  static DistributionStrategy = {
    AVERAGE: 'average',           // 平均分配
    BY_CAPACITY: 'byCapacity',    // 按能力分配
    BY_WORKLOAD: 'byWorkload',    // 按工作负荷分配
    BY_EFFICIENCY: 'byEfficiency', // 按效率分配
    BY_SKILL: 'bySkill',          // 按技能匹配
    LOAD_BALANCE: 'loadBalance'   // 负荷均衡
  }

  /**
   * 执行智能分配
   * @param {Array} tasks - 待分配的任务列表
   * @param {Array} personnel - 可用人员列表
   * @param {String} strategy - 分配策略
   * @param {Object} options - 额外配置选项
   * @returns {Array} 分配结果
   */
  static distribute(tasks, personnel, strategy = 'average', options = {}) {
    console.log(`执行智能分配：策略=${strategy}, 任务数=${tasks.length}, 人员数=${personnel.length}`)
    
    // 验证输入
    if (!tasks || tasks.length === 0) {
      console.warn('智能分配：任务列表为空')
      return []
    }
    
    if (!personnel || personnel.length === 0) {
      console.warn('智能分配：人员列表为空')
      return []
    }
    
    // 根据策略执行分配
    switch (strategy) {
      case this.DistributionStrategy.AVERAGE:
        return this.distributeAverage(tasks, personnel, options)
        
      case this.DistributionStrategy.BY_CAPACITY:
        return this.distributeByCapacity(tasks, personnel, options)
        
      case this.DistributionStrategy.BY_WORKLOAD:
        return this.distributeByWorkload(tasks, personnel, options)
        
      case this.DistributionStrategy.BY_EFFICIENCY:
        return this.distributeByEfficiency(tasks, personnel, options)
        
      case this.DistributionStrategy.BY_SKILL:
        return this.distributeBySkill(tasks, personnel, options)
        
      case this.DistributionStrategy.LOAD_BALANCE:
        return this.distributeLoadBalance(tasks, personnel, options)
        
      default:
        console.warn(`未知的分配策略：${strategy}，使用默认平均分配`)
        return this.distributeAverage(tasks, personnel, options)
    }
  }

  /**
   * 平均分配策略
   * 将任务平均分配给所有人员
   */
  static distributeAverage(tasks, personnel, options) {
    const results = []
    const tasksPerPerson = Math.ceil(tasks.length / personnel.length)
    
    let taskIndex = 0
    personnel.forEach((person, personIndex) => {
      const assignedTasks = []
      const taskCount = Math.min(tasksPerPerson, tasks.length - taskIndex)
      
      for (let i = 0; i < taskCount && taskIndex < tasks.length; i++) {
        assignedTasks.push(tasks[taskIndex])
        taskIndex++
      }
      
      if (assignedTasks.length > 0) {
        results.push({
          personnelId: person.personnelId,
          personnelName: person.personnelName,
          tasks: assignedTasks,
          taskCount: assignedTasks.length,
          totalQuantity: assignedTasks.reduce((sum, task) => sum + (task.planQuantity || 0), 0),
          strategy: 'average',
          matchScore: 80 // 平均分配的默认匹配度
        })
      }
    })
    
    return results
  }

  /**
   * 按能力分配策略
   * 根据人员能力值分配任务，能力强的分配更多任务
   */
  static distributeByCapacity(tasks, personnel, options) {
    const results = []
    
    // 计算总能力值
    const totalCapacity = personnel.reduce((sum, p) => {
      const capacity = this.calculatePersonnelCapacity(p)
      return sum + capacity
    }, 0)
    
    if (totalCapacity === 0) {
      console.warn('所有人员能力值为0，改用平均分配')
      return this.distributeAverage(tasks, personnel, options)
    }
    
    // 按能力比例分配任务
    let taskIndex = 0
    personnel.forEach(person => {
      const capacity = this.calculatePersonnelCapacity(person)
      const taskRatio = capacity / totalCapacity
      const taskCount = Math.round(tasks.length * taskRatio)
      const assignedTasks = []
      
      for (let i = 0; i < taskCount && taskIndex < tasks.length; i++) {
        assignedTasks.push(tasks[taskIndex])
        taskIndex++
      }
      
      if (assignedTasks.length > 0) {
        results.push({
          personnelId: person.personnelId,
          personnelName: person.personnelName,
          tasks: assignedTasks,
          taskCount: assignedTasks.length,
          totalQuantity: assignedTasks.reduce((sum, task) => sum + (task.planQuantity || 0), 0),
          capacity: capacity,
          strategy: 'byCapacity',
          matchScore: Math.min(100, 60 + capacity * 0.4)
        })
      }
    })
    
    // 分配剩余任务给能力最强的人员
    while (taskIndex < tasks.length) {
      const strongestPerson = results.reduce((prev, curr) => 
        (curr.capacity > prev.capacity) ? curr : prev
      )
      strongestPerson.tasks.push(tasks[taskIndex])
      strongestPerson.taskCount++
      taskIndex++
    }
    
    return results
  }

  /**
   * 按工作负荷分配策略
   * 优先分配给当前工作负荷较少的人员
   */
  static distributeByWorkload(tasks, personnel, options) {
    const results = []
    
    // 初始化人员负荷信息
    const personnelWorkload = personnel.map(person => ({
      ...person,
      currentWorkload: this.calculateCurrentWorkload(person),
      assignedTasks: [],
      newWorkload: 0
    }))
    
    // 按当前负荷从低到高排序
    personnelWorkload.sort((a, b) => a.currentWorkload - b.currentWorkload)
    
    // 逐个分配任务，每次分配给负荷最低的人员
    tasks.forEach(task => {
      // 找到负荷最低的人员
      const targetPerson = personnelWorkload.reduce((prev, curr) => {
        const prevTotal = prev.currentWorkload + prev.newWorkload
        const currTotal = curr.currentWorkload + curr.newWorkload
        return prevTotal <= currTotal ? prev : curr
      })
      
      // 分配任务
      targetPerson.assignedTasks.push(task)
      targetPerson.newWorkload += this.calculateTaskWorkload(task)
    })
    
    // 生成分配结果
    personnelWorkload.forEach(person => {
      if (person.assignedTasks.length > 0) {
        results.push({
          personnelId: person.personnelId,
          personnelName: person.personnelName,
          tasks: person.assignedTasks,
          taskCount: person.assignedTasks.length,
          totalQuantity: person.assignedTasks.reduce((sum, task) => sum + (task.planQuantity || 0), 0),
          currentWorkload: person.currentWorkload,
          newWorkload: person.newWorkload,
          totalWorkload: person.currentWorkload + person.newWorkload,
          strategy: 'byWorkload',
          matchScore: Math.max(60, 100 - person.currentWorkload * 10)
        })
      }
    })
    
    return results
  }

  /**
   * 按效率分配策略
   * 根据人员工作效率分配任务，效率高的分配更多任务
   */
  static distributeByEfficiency(tasks, personnel, options) {
    const results = []
    
    // 计算总效率值
    const totalEfficiency = personnel.reduce((sum, p) => 
      sum + (p.workEfficiency || 100), 0
    )
    
    if (totalEfficiency === 0) {
      console.warn('所有人员效率值为0，改用平均分配')
      return this.distributeAverage(tasks, personnel, options)
    }
    
    // 按效率比例分配任务
    let taskIndex = 0
    personnel.forEach(person => {
      const efficiency = person.workEfficiency || 100
      const taskRatio = efficiency / totalEfficiency
      const taskCount = Math.round(tasks.length * taskRatio)
      const assignedTasks = []
      
      for (let i = 0; i < taskCount && taskIndex < tasks.length; i++) {
        assignedTasks.push(tasks[taskIndex])
        taskIndex++
      }
      
      if (assignedTasks.length > 0) {
        results.push({
          personnelId: person.personnelId,
          personnelName: person.personnelName,
          tasks: assignedTasks,
          taskCount: assignedTasks.length,
          totalQuantity: assignedTasks.reduce((sum, task) => sum + (task.planQuantity || 0), 0),
          efficiency: efficiency,
          strategy: 'byEfficiency',
          matchScore: Math.min(100, efficiency * 0.8)
        })
      }
    })
    
    // 分配剩余任务
    while (taskIndex < tasks.length) {
      const mostEfficient = results.reduce((prev, curr) => 
        (curr.efficiency > prev.efficiency) ? curr : prev
      )
      mostEfficient.tasks.push(tasks[taskIndex])
      mostEfficient.taskCount++
      taskIndex++
    }
    
    return results
  }

  /**
   * 按技能匹配分配策略
   * 根据任务要求和人员技能进行最优匹配
   */
  static distributeBySkill(tasks, personnel, options) {
    const results = []
    const assignmentMap = new Map() // 人员ID -> 分配信息
    
    // 初始化分配映射
    personnel.forEach(person => {
      assignmentMap.set(person.personnelId, {
        ...person,
        assignedTasks: [],
        skillMatchScore: 0
      })
    })
    
    // 为每个任务找到最匹配的人员
    tasks.forEach(task => {
      let bestMatch = null
      let bestScore = 0
      
      // 计算每个人员的匹配度
      personnel.forEach(person => {
        const score = this.calculateSkillMatchScore(task, person)
        const assignment = assignmentMap.get(person.personnelId)
        
        // 考虑当前已分配任务数，避免分配过于集中
        const loadFactor = 1 - (assignment.assignedTasks.length / tasks.length) * 0.3
        const adjustedScore = score * loadFactor
        
        if (adjustedScore > bestScore) {
          bestScore = adjustedScore
          bestMatch = person
        }
      })
      
      // 分配给最佳匹配的人员
      if (bestMatch) {
        const assignment = assignmentMap.get(bestMatch.personnelId)
        assignment.assignedTasks.push(task)
        assignment.skillMatchScore += bestScore
      }
    })
    
    // 生成分配结果
    assignmentMap.forEach((assignment, personnelId) => {
      if (assignment.assignedTasks.length > 0) {
        results.push({
          personnelId: personnelId,
          personnelName: assignment.personnelName,
          tasks: assignment.assignedTasks,
          taskCount: assignment.assignedTasks.length,
          totalQuantity: assignment.assignedTasks.reduce((sum, task) => sum + (task.planQuantity || 0), 0),
          averageMatchScore: assignment.skillMatchScore / assignment.assignedTasks.length,
          strategy: 'bySkill',
          matchScore: Math.round(assignment.skillMatchScore / assignment.assignedTasks.length)
        })
      }
    })
    
    return results
  }

  /**
   * 负荷均衡分配策略
   * 综合考虑多个因素，实现最优负荷均衡
   */
  static distributeLoadBalance(tasks, personnel, options) {
    const results = []
    
    // 计算每个人员的综合评分
    const personnelScores = personnel.map(person => ({
      ...person,
      availableCapacity: this.calculateAvailableCapacity(person),
      efficiency: person.workEfficiency || 100,
      currentLoad: this.calculateCurrentWorkload(person),
      assignedTasks: [],
      newLoad: 0
    }))
    
    // 对任务按优先级或重要性排序
    const sortedTasks = [...tasks].sort((a, b) => {
      // 紧急任务优先
      if (a.urgentFlag === 'Y' && b.urgentFlag !== 'Y') return -1
      if (a.urgentFlag !== 'Y' && b.urgentFlag === 'Y') return 1
      // 数量大的任务优先
      return (b.planQuantity || 0) - (a.planQuantity || 0)
    })
    
    // 分配任务
    sortedTasks.forEach(task => {
      // 计算每个人员的综合得分
      const scores = personnelScores.map(person => {
        const capacityScore = person.availableCapacity / 10 // 可用能力
        const efficiencyScore = person.efficiency / 100 // 效率
        const loadScore = Math.max(0, 10 - person.currentLoad - person.newLoad) / 10 // 负荷（反向）
        
        // 综合得分（可调整权重）
        const totalScore = capacityScore * 0.3 + efficiencyScore * 0.4 + loadScore * 0.3
        
        return {
          person,
          score: totalScore
        }
      })
      
      // 选择得分最高的人员
      const best = scores.reduce((prev, curr) => 
        curr.score > prev.score ? curr : prev
      )
      
      // 分配任务
      best.person.assignedTasks.push(task)
      best.person.newLoad += this.calculateTaskWorkload(task)
    })
    
    // 生成分配结果
    personnelScores.forEach(person => {
      if (person.assignedTasks.length > 0) {
        results.push({
          personnelId: person.personnelId,
          personnelName: person.personnelName,
          tasks: person.assignedTasks,
          taskCount: person.assignedTasks.length,
          totalQuantity: person.assignedTasks.reduce((sum, task) => sum + (task.planQuantity || 0), 0),
          finalLoad: person.currentLoad + person.newLoad,
          efficiency: person.efficiency,
          strategy: 'loadBalance',
          matchScore: Math.round(80 + Math.random() * 20) // 负荷均衡的匹配度在80-100之间
        })
      }
    })
    
    return results
  }

  /**
   * 计算人员能力值
   */
  static calculatePersonnelCapacity(person) {
    // 基础能力值
    let capacity = 50
    
    // 工作效率加成
    if (person.workEfficiency) {
      capacity += (person.workEfficiency - 100) * 0.5
    }
    
    // 技能等级加成
    if (person.skillLevel) {
      capacity += person.skillLevel * 10
    }
    
    // 经验加成
    if (person.experienceYears) {
      capacity += person.experienceYears * 5
    }
    
    // 出勤率加成
    if (person.attendanceRate) {
      capacity += person.attendanceRate * 0.2
    }
    
    return Math.max(0, Math.min(100, capacity))
  }

  /**
   * 计算当前工作负荷
   */
  static calculateCurrentWorkload(person) {
    let workload = 0
    
    // 已派工工时
    if (person.dispatchedHours) {
      workload += person.dispatchedHours / 8 * 10 // 8小时为满负荷
    }
    
    // 正在执行的任务数
    if (person.activeTaskCount) {
      workload += person.activeTaskCount * 2
    }
    
    // 待完成任务数
    if (person.pendingTaskCount) {
      workload += person.pendingTaskCount
    }
    
    return Math.min(10, workload) // 最大负荷为10
  }

  /**
   * 计算任务工作负荷
   */
  static calculateTaskWorkload(task) {
    let workload = 1 // 基础负荷
    
    // 根据计划数量计算
    if (task.planQuantity) {
      workload += Math.log10(task.planQuantity + 1)
    }
    
    // 紧急任务加权
    if (task.urgentFlag === 'Y') {
      workload *= 1.5
    }
    
    // 复杂度加权
    if (task.complexity === 'HIGH') {
      workload *= 1.3
    }
    
    return workload
  }

  /**
   * 计算可用能力
   */
  static calculateAvailableCapacity(person) {
    // 总工时
    const totalHours = person.availableHours || 8
    
    // 已用工时
    const usedHours = person.dispatchedHours || 0
    
    // 可用工时
    const availableHours = Math.max(0, totalHours - usedHours)
    
    // 考虑效率
    const efficiency = (person.workEfficiency || 100) / 100
    
    return availableHours * efficiency
  }

  /**
   * 计算技能匹配度
   */
  static calculateSkillMatchScore(task, person) {
    let score = 50 // 基础分
    
    // 工序匹配
    if (task.processCode && person.skillProcesses) {
      if (person.skillProcesses.includes(task.processCode)) {
        score += 30
      }
    }
    
    // 产品类型匹配
    if (task.productType && person.skillProductTypes) {
      if (person.skillProductTypes.includes(task.productType)) {
        score += 20
      }
    }
    
    // 设备操作匹配
    if (task.requiredEquipment && person.certifiedEquipment) {
      if (person.certifiedEquipment.includes(task.requiredEquipment)) {
        score += 20
      }
    }
    
    // 经验加成
    if (person.experienceYears) {
      score += Math.min(10, person.experienceYears * 2)
    }
    
    // 历史完成质量
    if (person.qualityScore) {
      score += (person.qualityScore - 80) * 0.5
    }
    
    return Math.max(0, Math.min(100, score))
  }

  /**
   * 验证分配结果
   */
  static validateDistribution(results, tasks, personnel) {
    // 检查所有任务是否都被分配
    const assignedTaskCount = results.reduce((sum, r) => sum + r.taskCount, 0)
    if (assignedTaskCount !== tasks.length) {
      console.warn(`分配验证失败：任务总数=${tasks.length}, 已分配=${assignedTaskCount}`)
      return false
    }
    
    // 检查是否有重复分配
    const taskIds = new Set()
    for (const result of results) {
      for (const task of result.tasks) {
        if (taskIds.has(task.taskId)) {
          console.warn(`分配验证失败：任务${task.taskId}被重复分配`)
          return false
        }
        taskIds.add(task.taskId)
      }
    }
    
    return true
  }

  /**
   * 获取分配建议
   */
  static getDistributionRecommendation(tasks, personnel) {
    const recommendations = []
    
    // 分析任务特征
    const urgentTaskCount = tasks.filter(t => t.urgentFlag === 'Y').length
    const totalQuantity = tasks.reduce((sum, t) => sum + (t.planQuantity || 0), 0)
    const averageQuantity = totalQuantity / tasks.length
    
    // 分析人员特征
    const totalCapacity = personnel.reduce((sum, p) => 
      sum + this.calculateAvailableCapacity(p), 0
    )
    const averageEfficiency = personnel.reduce((sum, p) => 
      sum + (p.workEfficiency || 100), 0
    ) / personnel.length
    
    // 生成建议
    if (urgentTaskCount > tasks.length * 0.3) {
      recommendations.push({
        strategy: 'byEfficiency',
        reason: '存在较多紧急任务，建议按效率分配以确保及时完成'
      })
    }
    
    if (totalQuantity > totalCapacity * 1.2) {
      recommendations.push({
        strategy: 'loadBalance',
        reason: '任务量较大，建议使用负荷均衡策略避免个别人员过载'
      })
    }
    
    if (averageEfficiency < 90) {
      recommendations.push({
        strategy: 'bySkill',
        reason: '整体效率偏低，建议按技能匹配分配以提高完成质量'
      })
    }
    
    if (recommendations.length === 0) {
      recommendations.push({
        strategy: 'average',
        reason: '任务和人员情况均衡，可以使用平均分配策略'
      })
    }
    
    return recommendations
  }
}

export default IntelligentDistributor