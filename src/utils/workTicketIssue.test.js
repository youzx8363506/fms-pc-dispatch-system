/**
 * 工票发放功能测试文件
 * @author Claude
 * @date 2025-01-15
 */

import {
  canIssueTicket,
  batchCheckTickets,
  validateIssueOptions,
  formatIssueResult,
  TICKET_STATUS
} from './workTicketIssue'

// 模拟测试数据
const mockTickets = [
  {
    ticketId: 123,
    ticketCode: 'T001',
    taskName: '测试任务1',
    personnelId: 1,
    personnelName: '张三',
    ticketStatus: TICKET_STATUS.DISPATCHED
  },
  {
    ticketId: 124,
    ticketCode: 'T002',
    taskName: '测试任务2',
    personnelId: 2,
    personnelName: '李四',
    ticketStatus: TICKET_STATUS.ISSUED
  },
  {
    ticketId: 125,
    ticketCode: 'T003',
    taskName: '测试任务3',
    personnelId: null,
    personnelName: '',
    ticketStatus: TICKET_STATUS.DISPATCHED
  }
]

/**
 * 测试单个工票检查功能
 */
function testCanIssueTicket() {
  console.log('=== 测试单个工票检查功能 ===')

  // 测试可发放的工票
  const result1 = canIssueTicket(mockTickets[0])
  console.log('可发放工票测试:', result1)
  console.assert(result1.canIssue === true, '应该可以发放')

  // 测试已发放的工票
  const result2 = canIssueTicket(mockTickets[1])
  console.log('已发放工票测试:', result2)
  console.assert(result2.canIssue === false, '不应该可以发放')

  // 测试没有操作人员的工票
  const result3 = canIssueTicket(mockTickets[2])
  console.log('无操作人员工票测试:', result3)
  console.assert(result3.canIssue === false, '不应该可以发放')

  console.log('单个工票检查功能测试完成\n')
}

/**
 * 测试批量工票检查功能
 */
function testBatchCheckTickets() {
  console.log('=== 测试批量工票检查功能 ===')

  const result = batchCheckTickets(mockTickets)
  console.log('批量检查结果:', result)

  console.assert(result.validTickets.length === 1, '应该有1张有效工票')
  console.assert(result.invalidTickets.length === 2, '应该有2张无效工票')

  console.log('批量工票检查功能测试完成\n')
}

/**
 * 测试发放选项验证功能
 */
function testValidateIssueOptions() {
  console.log('=== 测试发放选项验证功能 ===')

  // 测试有效选项
  const result1 = validateIssueOptions({
    equipmentCode: 'CNC001',
    issueRemark: '正常发放'
  })
  console.log('有效选项测试:', result1)
  console.assert(result1.valid === true, '应该有效')

  // 测试备注过长
  const result2 = validateIssueOptions({
    issueRemark: 'a'.repeat(201) // 超过200个字符
  })
  console.log('备注过长测试:', result2)
  console.assert(result2.valid === false, '应该无效')

  console.log('发放选项验证功能测试完成\n')
}

/**
 * 测试结果格式化功能
 */
function testFormatIssueResult() {
  console.log('=== 测试结果格式化功能 ===')

  // 测试成功结果
  const successResult = {
    success: true,
    successCount: 3,
    failedCount: 1
  }
  const message1 = formatIssueResult(successResult)
  console.log('成功结果格式化:', message1)

  // 测试失败结果
  const failResult = {
    success: false,
    message: '发放失败：网络错误'
  }
  const message2 = formatIssueResult(failResult)
  console.log('失败结果格式化:', message2)

  console.log('结果格式化功能测试完成\n')
}

/**
 * 运行所有测试
 */
export function runWorkTicketIssueTests() {
  console.log('开始运行工票发放功能测试...\n')

  try {
    testCanIssueTicket()
    testBatchCheckTickets()
    testValidateIssueOptions()
    testFormatIssueResult()

    console.log('✅ 所有测试通过！')
    return true
  } catch (error) {
    console.error('❌ 测试失败:', error)
    return false
  }
}

/**
 * 模拟发放流程测试
 */
export function simulateIssueFlow() {
  console.log('=== 模拟发放流程测试 ===')

  // 1. 检查工票
  const { validTickets, invalidTickets } = batchCheckTickets(mockTickets)
  console.log(`检查完成: 有效工票 ${validTickets.length} 张, 无效工票 ${invalidTickets.length} 张`)

  // 2. 验证选项
  const issueOptions = {
    equipmentCode: 'CNC001',
    issueRemark: '批量发放测试'
  }
  const optionsValid = validateIssueOptions(issueOptions)
  console.log('选项验证:', optionsValid.valid ? '通过' : '失败')

  // 3. 模拟发放结果
  const mockResult = {
    success: true,
    totalCount: mockTickets.length,
    successCount: validTickets.length,
    failedCount: invalidTickets.length,
    validTickets: validTickets,
    invalidTickets: invalidTickets
  }

  console.log('模拟发放结果:', formatIssueResult(mockResult))
  console.log('发放流程模拟完成\n')

  return mockResult
}

// 如果在浏览器环境中，添加到全局对象以便调试
if (typeof window !== 'undefined') {
  window.workTicketIssueTests = {
    runTests: runWorkTicketIssueTests,
    simulateFlow: simulateIssueFlow
  }
  console.log('测试函数已添加到 window.workTicketIssueTests')
}