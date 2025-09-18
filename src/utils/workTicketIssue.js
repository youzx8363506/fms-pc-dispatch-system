/**
 * 工票发放相关工具函数
 * @author Claude
 * @date 2025-01-15
 */

import { issueWorkTicket, batchIssueWorkTickets } from '@/api/mes/dispatch/personnelTaskIntegration'
import store from '@/store'

/**
 * 工票状态常量
 */
export const TICKET_STATUS = {
  DISPATCHED: 'DISPATCHED',    // 已派工
  ISSUED: 'ISSUED',           // 已发放
  IN_PROGRESS: 'IN_PROGRESS', // 执行中
  COMPLETED: 'COMPLETED',     // 已完成
  RECALLED: 'RECALLED'        // 已回收
}

/**
 * 检查工票是否可以发放
 * @param {Object} ticket 工票对象
 * @returns {Object} 检查结果 {canIssue: boolean, reason: string}
 */
export function canIssueTicket(ticket) {
  console.log('🔍 [状态检查] canIssueTicket函数被调用', {
    ticketId: ticket?.ticketId,
    ticketCode: ticket?.ticketCode,
    ticketStatus: ticket?.ticketStatus,
    dispatchStatus: ticket?.dispatchStatus,
    expectedStatus: TICKET_STATUS.RECALLED,
    statusConstants: TICKET_STATUS,
    ticket完整对象: ticket,
    所有属性: Object.keys(ticket || {}),
    状态字段检查: {
      hasTicketStatus: ticket?.hasOwnProperty('ticketStatus'),
      hasDispatchStatus: ticket?.hasOwnProperty('dispatchStatus'),
      ticketStatusType: typeof ticket?.ticketStatus,
      dispatchStatusType: typeof ticket?.dispatchStatus
    },
    调用堆栈信息: new Error().stack
  })

  if (!ticket) {
    return { canIssue: false, reason: '工票信息不存在' }
  }

  // 关键调试：检查票据对象是否存在隐藏的属性覆盖
  console.log('🔍 [深度检查] 工票对象深度属性分析', {
    对象描述符: Object.getOwnPropertyDescriptors(ticket),
    原型链状态属性: {
      ticketStatus在原型: 'ticketStatus' in Object.getPrototypeOf(ticket || {}),
      dispatchStatus在原型: 'dispatchStatus' in Object.getPrototypeOf(ticket || {})
    },
    Vue响应式检查: {
      hasObserver: ticket.__ob__ ? '是Vue响应式对象' : '不是Vue响应式对象',
      deps: ticket.__ob__?.dep?.subs?.length || 0
    },
    可能的数据源污染: {
      有多个状态字段: Object.keys(ticket).filter(k => k.includes('Status')),
      所有Status字段: Object.keys(ticket).filter(k => k.toLowerCase().includes('status')).map(k => ({
        字段名: k,
        值: ticket[k],
        类型: typeof ticket[k]
      }))
    }
  })

  // 检查工票状态 - 与界面显示逻辑保持一致：优先dispatchStatus，备选ticketStatus
  const currentStatus = ticket.dispatchStatus || ticket.ticketStatus
  console.log('📊 [状态检查] 当前工票状态分析（与界面显示逻辑一致）', {
    dispatchStatus: ticket.dispatchStatus,
    ticketStatus: ticket.ticketStatus,
    currentStatus: currentStatus,
    isRecalled: currentStatus === TICKET_STATUS.RECALLED,
    界面显示优先级: 'dispatchStatus || ticketStatus',
    检查逻辑优先级: 'dispatchStatus || ticketStatus',
    TICKET_STATUS常量验证: {
      RECALLED值: TICKET_STATUS.RECALLED,
      当前状态严格相等检查: currentStatus === TICKET_STATUS.RECALLED,
      当前状态类型: typeof currentStatus,
      RECALLED类型: typeof TICKET_STATUS.RECALLED,
      字符串比较: String(currentStatus) === String(TICKET_STATUS.RECALLED)
    },
    可能的隐藏字符检查: {
      currentStatus字符码: currentStatus ? Array.from(currentStatus).map(c => c.charCodeAt(0)) : null,
      RECALLED字符码: Array.from(TICKET_STATUS.RECALLED).map(c => c.charCodeAt(0)),
      去空格比较: currentStatus?.trim() === TICKET_STATUS.RECALLED.trim()
    }
  })

  if (currentStatus !== TICKET_STATUS.RECALLED) {
    const reason = `工票状态为 ${currentStatus}，只有已回收状态的工票才能发放`
    console.error('❌ [状态检查] 状态验证失败', reason)
    return {
      canIssue: false,
      reason: reason
    }
  }

  // 检查必要字段
  if (!ticket.ticketId) {
    return { canIssue: false, reason: '工票ID不存在' }
  }

  if (!ticket.personnelId) {
    return { canIssue: false, reason: '未指定操作人员' }
  }

  return { canIssue: true, reason: '' }
}

/**
 * 批量检查工票是否可以发放
 * @param {Array} tickets 工票列表
 * @returns {Object} 检查结果 {validTickets: Array, invalidTickets: Array}
 */
export function batchCheckTickets(tickets) {
  const validTickets = []
  const invalidTickets = []

  tickets.forEach(ticket => {
    const checkResult = canIssueTicket(ticket)
    if (checkResult.canIssue) {
      validTickets.push(ticket)
    } else {
      invalidTickets.push({
        ...ticket,
        invalidReason: checkResult.reason
      })
    }
  })

  return { validTickets, invalidTickets }
}

/**
 * 发放单个工票
 * @param {Object} ticket 工票对象
 * @param {Object} issueOptions 发放选项
 * @param {String} issueOptions.equipmentCode 设备编号（可选）
 * @param {String} issueOptions.issueRemark 发放备注（可选）
 * @returns {Promise}
 */
export async function issueSingleTicket(ticket, issueOptions = {}) {
  console.log('🎫 [工票发放] 开始单个工票发放流程', {
    ticketId: ticket.ticketId,
    ticketCode: ticket.ticketCode,
    ticketStatus: ticket.ticketStatus,
    dispatchStatus: ticket.dispatchStatus,
    issueOptions,
    函数接收到的完整ticket对象: ticket,
    ticket对象类型: typeof ticket,
    ticket是否为引用: ticket === window.lastTicketRef
  })

  // 在状态检查前，先记录一次ticket对象的快照
  const ticketSnapshot = JSON.parse(JSON.stringify(ticket))
  console.log('📸 [工票发放] 状态检查前的ticket快照', ticketSnapshot)

  // 检查工票是否可以发放
  const checkResult = canIssueTicket(ticket)
  console.log('🔍 [工票发放] 工票状态检查结果', checkResult)

  // 检查状态验证后ticket对象是否被修改
  console.log('🔍 [工票发放] 状态检查后的ticket对象', {
    检查后的ticket: ticket,
    是否与快照相同: JSON.stringify(ticket) === JSON.stringify(ticketSnapshot),
    差异对比: {
      ticketStatus: {
        快照: ticketSnapshot.ticketStatus,
        当前: ticket.ticketStatus,
        是否相同: ticketSnapshot.ticketStatus === ticket.ticketStatus
      },
      dispatchStatus: {
        快照: ticketSnapshot.dispatchStatus,
        当前: ticket.dispatchStatus,
        是否相同: ticketSnapshot.dispatchStatus === ticket.dispatchStatus
      }
    }
  })

  if (!checkResult.canIssue) {
    console.error('❌ [工票发放] 工票状态检查失败', checkResult.reason)
    throw new Error(checkResult.reason)
  }

  // 获取当前用户信息作为操作员
  const userName = store.getters.name || '未知用户'
  const userId = store.getters.userId || 1
  console.log('👤 [工票发放] 获取当前用户信息', { userName, userId })

  // 构建发放数据 - 符合后端WorkTicketIssueRequest格式
  const issueData = {
    ticketId: ticket.ticketId,
    operatorId: userId,
    operatorName: userName,
    equipmentCode: issueOptions.equipmentCode || ticket.equipmentCode || '',
    issueRemark: issueOptions.issueRemark || '工票发放'
    // 后端会自动处理时间戳和操作员记录
  }
  console.log('📦 [工票发放] 构建发放请求数据', issueData)

  try {
    console.log('🚀 [工票发放] 准备调用后端API接口 issueWorkTicket')
    console.log('🔗 [工票发放] API调用详情', {
      函数名: 'issueWorkTicket',
      请求数据: issueData,
      预期URL: '/mes/dispatch/work-ticket/issue',
      请求方法: 'POST'
    })

    const response = await issueWorkTicket(issueData)

    console.log('📥 [工票发放] 后端API响应完整信息', {
      响应对象: response,
      响应类型: typeof response,
      有code字段: response.hasOwnProperty('code'),
      code值: response.code,
      有msg字段: response.hasOwnProperty('msg'),
      msg值: response.msg,
      完整响应: JSON.stringify(response, null, 2)
    })

    if (response.code === 200) {
      console.log('✅ [工票发放] 发放成功', response.msg)
      // 后端返回格式：{code, msg, ticketId, ticketCode, previousStatus, currentStatus, operatorName, equipmentCode}
      const result = {
        success: true,
        ticketId: response.ticketId,
        ticketCode: response.ticketCode,
        previousStatus: response.previousStatus,
        currentStatus: response.currentStatus,
        operatorName: response.operatorName,
        equipmentCode: response.equipmentCode,
        message: response.msg || '工票发放成功'
      }
      console.log('📊 [工票发放] 返回成功结果', result)
      return result
    } else {
      console.error('❌ [工票发放] 后端返回错误', {
        完整响应: response,
        错误码: response.code,
        错误信息: response.msg
      })
      throw new Error(response.msg || '发放失败')
    }
  } catch (error) {
    console.error('💥 [工票发放] 异常捕获', {
      错误对象: error,
      错误类型: error.constructor.name,
      错误消息: error.message,
      错误堆栈: error.stack,
      是否网络错误: error.message?.includes('Network Error'),
      是否404错误: error.message?.includes('404'),
      是否500错误: error.message?.includes('500')
    })

    const errorResult = {
      success: false,
      ticketId: ticket.ticketId,
      ticketCode: ticket.ticketCode,
      message: error.message || '发放失败',
      error: error
    }
    console.log('📊 [工票发放] 返回错误结果', errorResult)
    return errorResult
  }
}

/**
 * 批量发放工票
 * @param {Array} tickets 工票列表
 * @param {Object} issueOptions 发放选项
 * @param {String} issueOptions.equipmentCode 设备编号（可选）
 * @param {String} issueOptions.issueRemark 发放备注（可选）
 * @param {Function} progressCallback 进度回调函数（可选）
 * @returns {Promise}
 */
export async function batchIssueTickets(tickets, issueOptions = {}, progressCallback = null) {
  console.log('🎫📦 [批量发放] 开始批量工票发放流程', {
    totalTickets: tickets?.length || 0,
    issueOptions
  })

  if (!tickets || tickets.length === 0) {
    console.error('❌ [批量发放] 没有选择要发放的工票')
    throw new Error('没有选择要发放的工票')
  }

  // 批量检查工票状态
  console.log('🔍 [批量发放] 开始批量检查工票状态')
  const { validTickets, invalidTickets } = batchCheckTickets(tickets)
  console.log('📊 [批量发放] 工票状态检查完成', {
    validCount: validTickets.length,
    invalidCount: invalidTickets.length,
    validTickets: validTickets.map(t => ({ id: t.ticketId, code: t.ticketCode, status: t.ticketStatus })),
    invalidTickets: invalidTickets.map(t => ({ id: t.ticketId, code: t.ticketCode, reason: t.invalidReason }))
  })

  if (validTickets.length === 0) {
    console.error('❌ [批量发放] 没有可以发放的工票')
    throw new Error('没有可以发放的工票')
  }

  // 获取当前用户信息
  const userName = store.getters.name || '未知用户'
  const userId = store.getters.userId || 1

  // 构建批量发放数据 - 符合后端WorkTicketIssueRequest格式
  const batchIssueData = {
    ticketIds: validTickets.map(ticket => ticket.ticketId),
    operatorId: userId,
    operatorName: userName,
    equipmentCode: issueOptions.equipmentCode || '',
    issueRemark: issueOptions.issueRemark || `批量发放 ${validTickets.length} 张工票`
    // 后端会自动处理时间戳和其他信息
  }

  try {
    // 调用批量发放接口
    const response = await batchIssueWorkTickets(batchIssueData)

    if (response.code === 200) {
      // 后端返回格式：{code, msg, total, successCount, failCount, successList, failList}
      const successResult = {
        success: true,
        totalCount: response.total || tickets.length,
        successCount: response.successCount || 0,
        failedCount: response.failCount || 0,
        successList: response.successList || [],
        failList: response.failList || [],
        validTickets: validTickets,
        invalidTickets: invalidTickets,
        message: response.msg || `批量发放完成: 成功 ${response.successCount} 张，失败 ${response.failCount} 张`
      }

      // 调用进度回调
      if (progressCallback && typeof progressCallback === 'function') {
        progressCallback({
          type: 'completed',
          progress: 100,
          result: successResult
        })
      }

      return successResult
    } else {
      throw new Error(response.msg || '批量发放失败')
    }
  } catch (error) {
    const errorResult = {
      success: false,
      totalCount: tickets.length,
      successCount: 0,
      failedCount: tickets.length,
      successList: [],
      failList: tickets.map(ticket => ({
        ticketId: ticket.ticketId,
        status: 'failed',
        message: error.message || '发放失败'
      })),
      validTickets: [],
      invalidTickets: tickets.map(ticket => ({
        ...ticket,
        invalidReason: error.message || '发放失败'
      })),
      message: error.message || '批量发放失败',
      error: error
    }

    // 调用进度回调
    if (progressCallback && typeof progressCallback === 'function') {
      progressCallback({
        type: 'error',
        progress: 0,
        result: errorResult
      })
    }

    return errorResult
  }
}

/**
 * 格式化发放结果信息
 * @param {Object} result 发放结果
 * @returns {String} 格式化的消息
 */
export function formatIssueResult(result) {
  if (result.success) {
    if (result.successCount === 1) {
      return `工票发放成功`
    } else {
      let message = `批量发放完成: 成功 ${result.successCount} 张`
      if (result.failedCount > 0) {
        message += `, 失败 ${result.failedCount} 张`
      }
      return message
    }
  } else {
    return result.message || '发放失败'
  }
}

/**
 * 验证发放选项
 * @param {Object} options 发放选项
 * @returns {Object} 验证结果 {valid: boolean, message: string}
 */
export function validateIssueOptions(options = {}) {
  // 设备编号格式验证（如果提供）
  if (options.equipmentCode && typeof options.equipmentCode !== 'string') {
    return { valid: false, message: '设备编号必须是字符串类型' }
  }

  // 发放备注长度验证
  if (options.issueRemark && options.issueRemark.length > 200) {
    return { valid: false, message: '发放备注不能超过200个字符' }
  }

  return { valid: true, message: '' }
}

/**
 * 获取发放历史记录（如果需要）
 * @param {String} ticketId 工票ID
 * @returns {Promise}
 */
export async function getIssueHistory(ticketId) {
  // 这里可以调用获取发放历史的接口
  // 目前返回空数组，后续可根据需要实现
  return []
}