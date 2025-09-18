/**
 * 派工提交管理 Composable Hook - Vue 2 兼容版本
 * @author: Claude Code
 * @created: 2025-08-28
 * @description: 派工提交相关业务逻辑
 * @version: 2.0.0 - Vue 2兼容版本
 */

import { createPersonnelDispatch, batchCreateDispatch, batchCreatePersonnelDispatch } from '@/api/mes/dispatch/personnelDispatch'

/**
 * 派工提交管理Hook - Vue 2兼容版本
 */

// 调试开关 - 设为 true 启用所有调试日志
const DEBUG_ENABLED = true
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

export function useDispatchSubmission() {
  // ==================== 响应式状态 ====================
  const state = {
    submitting: false,
    lastSubmissionResult: null
  }

  // ==================== 方法 ====================
  
  /**
   * 提交派工
   * @param {Object} dispatchData 派工数据
   * @returns {Promise<Object>} 提交结果
   */
  const submitDispatch = async (dispatchData) => {
    state.submitting = true
    
    try {
      debugLog('[useDispatchSubmission] 开始提交派工:', dispatchData)
      
      // 输出所有人员的派工信息
      console.log('=== 派工人员详细信息 ===')
      console.log(`派工人员总数: ${dispatchData.personnelList.length}`)
      dispatchData.personnelList.forEach((person, index) => {
        console.log(`\n人员${index + 1}:`)
        console.log(`  姓名: ${person.personnelName || person.userName}`)
        console.log(`  ID: ${person.personnelId || person.userId}`)
        console.log(`  开始时间: ${person.planStartTime}`)
        console.log(`  结束时间: ${person.planEndTime}`)
        console.log(`  派工数量 (dispatchQuantity): ${person.dispatchQuantity}`)
        console.log(`  分配数量 (allocatedQuantity): ${person.allocatedQuantity}`)
        // 最终使用数量日志已被注释
        
        // 输出设备信息
        if (person.machineryId || person.equipmentId) {
          console.log(`  设备ID: ${person.machineryId || person.equipmentId}`)
          console.log(`  设备名称: ${person.machineryName || person.equipmentName || '未设置'}`)
          console.log(`  设备编码: ${person.machineryCode || person.equipmentCode || '未设置'}`)
        } else {
          console.log(`  设备: 未分配`)
        }
        
        // 计算该人员的工时
        if (person.planStartTime && person.planEndTime) {
          const startTime = new Date(person.planStartTime)
          const endTime = new Date(person.planEndTime)
          let diffMs = endTime - startTime
          if (diffMs < 0) {
            diffMs += 24 * 60 * 60 * 1000
          }
          const hours = Math.floor(diffMs / (1000 * 60 * 60))
          const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))
//           console.log(`  个人工时: ${hours}小时${minutes}分钟`)
        }
      })
//       console.log('=========================\n')
      
      // 预处理派工数据，转换为后端期望的 PersonnelDispatchParam 格式
      const firstPersonnel = dispatchData.personnelList[0]
      
      // 从人员数据中获取计划时间，如果没有则使用默认值
      let planStartTime = firstPersonnel?.planStartTime
      let planEndTime = firstPersonnel?.planEndTime
      
      // 获取当前日期（本地时间）
      const now = new Date()
      const currentYear = now.getFullYear()
      const currentMonth = String(now.getMonth() + 1).padStart(2, '0')
      const currentDay = String(now.getDate()).padStart(2, '0')
      const todayDate = `${currentYear}-${currentMonth}-${currentDay}`
      
      // 格式化时间，确保是 yyyy-MM-dd HH:mm:ss 格式，并使用当前日期
      const formatDateTime = (dateStr, isEndTime = false, startTimeStr = null) => {
        if (!dateStr) return null
        
        // 提取时间部分（忽略原有日期）
        let timeStr = ''
        
        // 如果包含空格，说明有日期和时间
        if (dateStr.includes(' ')) {
          timeStr = dateStr.split(' ')[1] // 只取时间部分
        }
        // 如果是纯时间格式 HH:mm 或 HH:mm:ss
        else if (/^\d{2}:\d{2}(:\d{2})?$/.test(dateStr)) {
          timeStr = dateStr
        }
        // 尝试从Date对象提取时间
        else {
          try {
            const date = new Date(dateStr)
            const hours = String(date.getHours()).padStart(2, '0')
            const minutes = String(date.getMinutes()).padStart(2, '0')
            const seconds = String(date.getSeconds()).padStart(2, '0')
            timeStr = `${hours}:${minutes}:${seconds}`
          } catch (e) {
            console.error('时间解析失败:', e)
            return null
          }
        }
        
        // 补充秒（如果没有）
        if (/^\d{2}:\d{2}$/.test(timeStr)) {
          timeStr = `${timeStr}:00`
        }
        
        // 判断是否需要使用第二天的日期（简单跨天判断）
        let targetDate = todayDate
        if (isEndTime && startTimeStr) {
          const startHour = parseInt(startTimeStr.split(':')[0])
          const endHour = parseInt(timeStr.split(':')[0])
          
          // 简单跨天判断：如果结束时间小于等于开始时间，则认为是跨天
          if (endHour <= startHour) {
//             console.log(`检测到跨天派工: 开始时间${startTimeStr}(${startHour}点) -> 结束时间${timeStr}(${endHour}点)`)
            // 计算第二天的日期
            const [year, month, day] = todayDate.split('-').map(Number)
            const nextDate = new Date(year, month - 1, day)
            nextDate.setDate(nextDate.getDate() + 1)
            targetDate = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}-${String(nextDate.getDate()).padStart(2, '0')}`
          }
        }
        
        // 使用目标日期 + 提取的时间
        return `${targetDate} ${timeStr}`
      }
      
      // 先格式化开始时间
      planStartTime = formatDateTime(planStartTime, false)
      
      // 提取开始时间的时间部分，用于判断结束时间是否跨天
      const startTimeStr = planStartTime ? planStartTime.substring(11, 19) : null
      
      // 格式化结束时间，传入开始时间用于跨天判断
      planEndTime = formatDateTime(planEndTime, true, startTimeStr)
      
      // 如果人员数据中没有时间，使用默认值
      if (!planStartTime) {
        const now = new Date()
        planStartTime = formatDateTime(now)
      }
      if (!planEndTime) {
        const later = new Date(Date.now() + 8 * 60 * 60 * 1000)
        planEndTime = formatDateTime(later)
      }
      
      // 跨天已经在formatDateTime中处理了，这里只输出日志确认
      if (planStartTime && planEndTime) {
        const startTimeStr = planStartTime.substring(11, 19)
        const endTimeStr = planEndTime.substring(11, 19)
        const startDateStr = planStartTime.substring(0, 10)
        const endDateStr = planEndTime.substring(0, 10)
        
        if (startDateStr !== endDateStr) {
//           console.log(`检测到跨天派工: ${planStartTime} ~ ${planEndTime}`)
        }
      }
      
//       console.log('=== 任务汇总信息 ===')
//       console.log('任务ID:', dispatchData.taskInfo?.taskId)
//       console.log('任务名称:', dispatchData.taskInfo?.taskName)
//       console.log('工单编号:', dispatchData.taskInfo?.workorderCode)
//       console.log('总工时:', dispatchData.totalWorkHours)
//       console.log('主负责人:', firstPersonnel?.personnelName)
//       console.log('主负责人ID:', firstPersonnel?.personnelId)
//       console.log('计划开始时间:', planStartTime)
//       console.log('计划结束时间:', planEndTime)
//       console.log('=========================')
      
      // 根据人员数量决定提交策略
      let response
      
      if (dispatchData.personnelList.length === 1) {
        // 单人派工
        const submissionData = {
          taskId: dispatchData.taskInfo.taskId,
          personnelId: firstPersonnel?.personnelId,
          planStartTime: planStartTime,
          planEndTime: planEndTime,
          dispatchRemark: dispatchData.remark || `工时派工：${dispatchData.totalWorkHours || '00:00:00'}`,
          dispatchType: 'MANUAL',
          generateTicketImmediately: true,
          planQuantity: firstPersonnel?.dispatchQuantity !== undefined ? firstPersonnel.dispatchQuantity : 
                       (firstPersonnel?.allocatedQuantity !== undefined ? firstPersonnel.allocatedQuantity : 0),
          machineryId: firstPersonnel?.machineryId || firstPersonnel?.equipmentId || undefined,
          teamId: firstPersonnel?.teamId || undefined,
          workCenterId: firstPersonnel?.workCenterId || undefined,
          processId: firstPersonnel?.processId || undefined,
          workstationId: dispatchData.taskInfo?.workstationId || undefined
        }
        
        // 删除undefined字段
        if (!submissionData.machineryId) {
          delete submissionData.machineryId
        }
        if (!submissionData.teamId) {
          delete submissionData.teamId
        }
        if (!submissionData.workCenterId) {
          delete submissionData.workCenterId
        }
        if (!submissionData.processId) {
          delete submissionData.processId
        }
        if (!submissionData.workstationId) {
          delete submissionData.workstationId
        }
        
        console.log('=== 单人派工 - 最终提交数据（JSON格式） ===')
        console.log(JSON.stringify(submissionData, null, 2))
        console.log('==========================================')
        
        response = await createPersonnelDispatch(submissionData)
        
        // 输出单人派工的返回数据
        console.log('=== 单人派工API返回数据（原始JSON） ===')
        console.log(JSON.stringify(response, null, 2))
        console.log('===========================================')
        
      } else {
        // 多人派工 - 使用批量接口一次性提交
        console.log('=== 多人派工 - 批量提交 ===')
        console.log(`总人数: ${dispatchData.personnelList.length}`)
        
        // 构建批量提交数据
        const batchSubmissionData = {
          taskId: dispatchData.taskInfo.taskId,
          taskInfo: {
            taskId: dispatchData.taskInfo.taskId,
            taskCode: dispatchData.taskInfo.taskCode,
            taskName: dispatchData.taskInfo.taskName,
            workorderCode: dispatchData.taskInfo.workorderCode,
            workstationId: dispatchData.taskInfo.workstationId
          },
          dispatchList: []
        }
        
        // 处理每个人员的数据
        for (let i = 0; i < dispatchData.personnelList.length; i++) {
          const person = dispatchData.personnelList[i]
//           console.log(`准备第 ${i + 1}/${dispatchData.personnelList.length} 个人员数据: ${person.personnelName || person.userName}`)
          
          // 为每个人员处理时间
          let personStartTime = person.planStartTime
          let personEndTime = person.planEndTime
          
          // 格式化每个人员的时间
          personStartTime = formatDateTime(personStartTime, false)
          personEndTime = formatDateTime(personEndTime, true, personStartTime ? personStartTime.substring(11, 19) : null)
          
          const personData = {
            personnelId: person.personnelId || person.userId,
            personnelName: person.personnelName || person.userName,
            planStartTime: personStartTime,
            planEndTime: personEndTime,
            dispatchRemark: dispatchData.remark || `工时派工：${dispatchData.totalWorkHours || '00:00:00'}`,
            dispatchType: 'MANUAL',
            generateTicketImmediately: true,
            planQuantity: person.dispatchQuantity !== undefined ? person.dispatchQuantity : 
                         (person.allocatedQuantity !== undefined ? person.allocatedQuantity : 1), // 默认值改为1，避免后端拒绝
            machineryId: person.machineryId || person.equipmentId || undefined,
            teamId: person.teamId || undefined,
            workCenterId: person.workCenterId || undefined,
            processId: person.processId || undefined,
            workstationId: dispatchData.taskInfo?.workstationId || undefined
          }
          
          // 删除undefined字段
          if (!personData.machineryId) {
            delete personData.machineryId
          }
          if (!personData.teamId) {
            delete personData.teamId
          }
          if (!personData.workCenterId) {
            delete personData.workCenterId
          }
          if (!personData.processId) {
            delete personData.processId
          }
          if (!personData.workstationId) {
            delete personData.workstationId
          }
          
          batchSubmissionData.dispatchList.push(personData)
        }
        
        console.log('=== 批量提交数据（JSON格式） ===')
        console.log(JSON.stringify(batchSubmissionData, null, 2))
        console.log('==================================')
        
        // 调用批量接口
        response = await batchCreatePersonnelDispatch(batchSubmissionData)
        
        // 输出批量派工的返回数据
        console.log('=== 批量派工API返回数据（原始JSON） ===')
        console.log(JSON.stringify(response, null, 2))
        console.log('==========================================')
        
        if (response.code === 200) {
          console.log('✅ 批量派工成功')
        } else {
          console.log(`⚠️ 批量派工返回: ${response.msg}`)
          
          // 如果有详细错误信息，也输出
          if (response.data && response.data.results) {
//             console.log('=== 批量派工失败详情 ===')
            response.data.results.forEach((r, index) => {
              if (!r.success) {
//                 console.log(`人员${index + 1} - ${r.personnelName}(ID:${r.personnelId}): ${r.error}`)
              }
            })
//             console.log('========================')
          }
        }
      }

      const result = {
        success: response.code === 200,
        data: response.data,
        message: response.code === 200 ? '派工提交成功' : (response.msg || '派工提交失败'),
        code: response.code,
        timestamp: new Date().toISOString()
      }

      state.lastSubmissionResult = result
      
      // 输出最终处理后的结果
//       console.log('=== 派工提交最终结果（处理后） ===')
//       console.log(JSON.stringify(result, null, 2))
//       console.log('====================================')
      
      debugLog('[useDispatchSubmission] 派工提交结果:', result)

      return result
    } catch (error) {
      // 🔧 修复重复日志：统一使用debugError，避免重复输出
      debugError('[useDispatchSubmission] 派工提交异常:', error.message)
      
      // 检查错误对象中是否包含响应数据
      let responseData = null
      if (error.responseData) {
//         console.log('=== 从错误对象中获取的响应数据 ===')
//         console.log(JSON.stringify(error.responseData, null, 2))
//         console.log('===================================')
        responseData = error.responseData
      }
      
      const errorResult = {
        success: false,
        message: error.message || '派工提交异常',
        data: responseData ? responseData.data : null,  // 包含详细错误数据
        code: responseData ? responseData.code : undefined,
        error: error,
        timestamp: new Date().toISOString()
      }
      
      state.lastSubmissionResult = errorResult
      
//       console.log('=== 异常处理结果（包含详细数据） ===')
//       console.log(JSON.stringify(errorResult, null, 2))
//       console.log('====================================')
      
      return errorResult
    } finally {
      state.submitting = false
    }
  }

  /**
   * 验证派工数据
   * @param {Array} personnelList 人员列表
   * @param {Object} taskInfo 任务信息
   * @returns {Object} 验证结果
   */
  const validateDispatchData = (personnelList, taskInfo) => {
    const errors = []

    // 检查任务信息
    if (!taskInfo || !taskInfo.taskId) {
      errors.push('任务信息不完整')
    }

    // 检查人员列表
    if (!personnelList || personnelList.length === 0) {
      errors.push('请至少选择一位人员')
    } else {
      // 🔧 新增：检查派工时间验证（双重保障）
      const now = new Date()
      const timeValidationErrors = []

      personnelList.forEach((person, index) => {
        const personName = person.personnelName || person.userName || `人员${index + 1}`

        // 检查是否设置了开始时间
        if (!person.planStartTime) {
          timeValidationErrors.push(`❌ ${personName}：未设置派工开始时间`)
          return
        }

        // 检查时间是否早于当前时间
        const dispatchStartTime = new Date(person.planStartTime)
        if (now > dispatchStartTime) {
          const formatTime = (date) => date.toLocaleString('zh-CN', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit'
          })

          timeValidationErrors.push(`❌ ${personName}：派工时间 ${formatTime(dispatchStartTime)} < 当前时间 ${formatTime(now)}`)
        }
      })

      if (timeValidationErrors.length > 0) {
        const timeErrorTitle = timeValidationErrors.length === 1 ?
          '⏰ 派工时间不符合规定' :
          `⏰ ${timeValidationErrors.length}个人员的派工时间不符合规定`

        errors.push(`${timeErrorTitle}：\n\n${timeValidationErrors.join('\n')}\n\n💡 解决方法：请将派工时间调整为当前时间或更晚的时间`)
      }

      // 检查每个人员的数量分配（改为检查allocatedQuantity或者默认为有效）
      const invalidPersonnel = personnelList.filter(p =>
        p.allocatedQuantity !== undefined && p.allocatedQuantity <= 0
      )

      if (invalidPersonnel.length > 0) {
        errors.push(`${invalidPersonnel.length}位人员的数量分配无效`)
      }

      // 检查人员重复
      const personnelIds = personnelList.map(p => p.personnelId)
      const uniquePersonnelIds = [...new Set(personnelIds)]
      if (personnelIds.length !== uniquePersonnelIds.length) {
        errors.push('存在重复选择的人员')
      }
    }

    return {
      isValid: errors.length === 0,
      errors: errors,
      personnelCount: personnelList ? personnelList.length : 0
    }
  }

  /**
   * 获取提交历史
   * @returns {Object} 最后一次提交结果
   */
  const getLastSubmissionResult = () => {
    return state.lastSubmissionResult
  }

  /**
   * 清空提交历史
   */
  const clearSubmissionHistory = () => {
    state.lastSubmissionResult = null
    debugLog('[useDispatchSubmission] 提交历史已清空')
  }

  /**
   * 格式化提交数据用于预览
   * @param {Object} dispatchData 派工数据
   * @returns {Object} 格式化后的数据
   */
  const formatSubmissionPreview = (dispatchData) => {
    if (!dispatchData) return null

    return {
      taskInfo: {
        taskId: dispatchData.taskInfo?.taskId,
        taskName: dispatchData.taskInfo?.taskName,
        workorderCode: dispatchData.taskInfo?.workorderCode
      },
      personnelSummary: {
        count: dispatchData.personnelList?.length || 0,
        totalWorkHours: dispatchData.totalWorkHours || '00:00:00',
        personnelNames: dispatchData.personnelList?.map(p => p.personnelName).join(', ')
      },
      submissionTime: new Date().toLocaleString('zh-CN')
    }
  }

  // ==================== 返回公共接口 ====================
  return {
    // 状态访问器 - Vue 2兼容的getter/setter模式
    get submitting() { return state.submitting },
    get lastSubmissionResult() { return state.lastSubmissionResult },
    
    // 方法
    submitDispatch,
    validateDispatchData,
    getLastSubmissionResult,
    clearSubmissionHistory,
    formatSubmissionPreview
  }
}