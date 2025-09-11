import request from '@/utils/request'

// 查询待派工任务列表
export function getPendingTasks(query) {
  return request({
    url: '/mes/dispatch/personnel/pending-tasks',
    method: 'get',
    params: query
  })
}

// 根据工作中心获取班组列表
export function getTeamsByWorkCenter(workcenterId) {
  return request({
    url: '/mes/dispatch/personnel/teams/by-workcenter/' + workcenterId,
    method: 'get'
  })
}

// 根据班组获取人员列表
export function getPersonnelByTeam(teamId) {
  return request({
    url: '/mes/dispatch/personnel/personnel/by-team/' + teamId,
    method: 'get'
  })
}

// 获取人员能力扩展信息详细信息
export function getPersonnelCapacity(personnelId) {
  return request({
    url: '/mes/dispatch/personnel/capacity/' + personnelId,
    method: 'get'
  })
}

// 新增人员能力扩展信息
export function addPersonnelCapacity(data) {
  return request({
    url: '/mes/dispatch/personnel/capacity',
    method: 'post',
    data: data
  })
}

// 修改人员能力扩展信息
export function updatePersonnelCapacity(data) {
  return request({
    url: '/mes/dispatch/personnel/capacity',
    method: 'put',
    data: data
  })
}

// 删除人员能力扩展信息
export function delPersonnelCapacity(personnelIds) {
  return request({
    url: '/mes/dispatch/personnel/capacity/' + personnelIds,
    method: 'delete'
  })
}

// 创建人员派工
export function createPersonnelDispatch(data) {
  return request({
    url: '/mes/dispatch/personnel',
    method: 'post',
    data: data
  })
}

// 批量创建派工（旧接口，后端未实现）
export function batchCreateDispatch(data) {
  return request({
    url: '/mes/dispatch/personnel/batch',
    method: 'post',
    data: data
  })
}

// 批量创建派工（新接口）
export function batchCreatePersonnelDispatch(data) {
  return request({
    url: '/mes/dispatch/personnel/batch-create',
    method: 'post',
    data: data
  })
}

// 取消派工
export function cancelDispatch(dispatchId) {
  return request({
    url: '/mes/dispatch/personnel/cancel/' + dispatchId,
    method: 'post'
  })
}

// 修改派工单
export function updateDispatch(data) {
  return request({
    url: '/mes/dispatch/personnel/' + data.dispatchId,
    method: 'put',
    data: data
  })
}

// 查询派工单列表 - 已删除不存在的接口
// 使用工票查询接口替代：/mes/dispatch/work-tickets

// 获取派工单详细信息
export function getDispatchOrder(dispatchId) {
  return request({
    url: '/mes/dispatch/personnel/order/' + dispatchId,
    method: 'get'
  })
}

// 删除派工单
export function delDispatchOrder(dispatchIds) {
  return request({
    url: '/mes/dispatch/personnel/order/' + dispatchIds,
    method: 'delete'
  })
}

// 生成工票
export function generateWorkTicket(dispatchId) {
  return request({
    url: '/mes/dispatch/personnel/ticket/' + dispatchId,
    method: 'get'
  })
}

// 回收工票
export function recallWorkTicket(dispatchId) {
  return request({
    url: '/mes/dispatch/personnel/recall/' + dispatchId,
    method: 'post'
  })
}

// 查询工票信息
export function getWorkTicket(dispatchId) {
  return request({
    url: '/mes/dispatch/personnel/ticket/' + dispatchId,
    method: 'get'
  })
}

// 查询工票列表
export function listWorkTicket(query) {
  return request({
    url: '/mes/dispatch/personnel/tickets',
    method: 'get',
    params: query
  })
}

// 人员能力评估
export function evaluatePersonnelCapacity(data) {
  return request({
    url: '/mes/dispatch/personnel/evaluate',
    method: 'post',
    data: data
  })
}

// 获取推荐人员列表
export function getRecommendedPersonnel(taskId) {
  return request({
    url: '/mes/dispatch/personnel/recommend/' + taskId,
    method: 'get'
  })
}

// 查询派工历史
export function getDispatchHistory(personnelId, limit) {
  return request({
    url: '/mes/dispatch/personnel/history/' + personnelId,
    method: 'get',
    params: { limit: limit }
  })
}

// 查询派工统计
export function getDispatchStatistics(query) {
  return request({
    url: '/mes/dispatch/personnel/statistics',
    method: 'get',
    params: query
  })
}

// 获取车间列表
export function getWorkshops() {
  return request({
    url: '/mes/dispatch/personnel/workshops',
    method: 'get'
  })
}

// 获取工作中心列表
export function getWorkcenters(workshopId) {
  return request({
    url: '/mes/dispatch/personnel/workcenters',
    method: 'get',
    params: { workshopId: workshopId }
  })
}

// 获取任务详细信息
export function getTaskDetail(taskId) {
  return request({
    url: '/mes/dispatch/personnel/task/' + taskId,
    method: 'get'
  })
}

// 检查任务是否可派工
export function checkTaskDispatchable(taskId) {
  return request({
    url: '/mes/dispatch/personnel/check/' + taskId,
    method: 'get'
  })
}

// 导出派工数据
export function exportPersonnelDispatch(query) {
  return request({
    url: '/mes/dispatch/personnel/export',
    method: 'post',
    data: query
  })
}

// 获取人员当日已排产工时
export function getPersonnelDispatchedHoursToday(personnelIds, date) {
  return request({
    url: '/mes/dispatch/personnel/dispatched-hours-today',
    method: 'get',
    params: { 
      personnelIds: personnelIds.join(','),
      date: date || new Date().toISOString().split('T')[0] // 默认今日
    }
  })
}

// 根据工作中心ID获取人员列表（包含排班信息）
export function getPersonnelByWorkstationId(workstationId) {
  return request({
    url: '/mes/dispatch/personnel/list-with-schedule',
    method: 'post',
    data: {
      workCenterId: workstationId  // 这里假设工位ID等同于工作中心ID
    }
  })
}

// 根据工作中心ID获取设备列表
export function getEquipmentByWorkstationId(workstationId) {
  return request({
    url: '/mes/dispatch/equipment/by-work-center/' + workstationId,
    method: 'get'
  })
}

// 获取班组排班信息（使用人员列表接口包含排班信息）
export function getTeamSchedule(workstationId) {
  return request({
    url: '/mes/dispatch/personnel/list-with-schedule',
    method: 'post',
    data: {
      workCenterId: workstationId,
      includeSchedule: true
    }
  })
}

// 获取人员近期派工信息（今天和昨天）
export function getPersonnelRecentDispatches(personnelId, days = 2) {
  return request({
    url: `/mes/dispatch/personnel/${personnelId}/recent-dispatches`,
    method: 'get',
    params: { days }
  })
}

// 获取人员派工历史
export function getPersonnelDispatchHistory(personnelId, pageSize = 10) {
  return request({
    url: `/mes/dispatch/personnel/${personnelId}/dispatch-history`,
    method: 'get',
    params: { pageSize }
  })
}

// ======================= 排班明细增强功能接口 =======================

// 获取派工单详情（用于编辑）
export function getDispatchOrderDetail(dispatchId) {
  return request({
    url: `/mes/dispatch/order/${dispatchId}/detail`,
    method: 'get'
  })
}

// 编辑派工单
export function editDispatchOrder(data) {
  return request({
    url: `/mes/dispatch/order/${data.dispatchId}`,
    method: 'put',
    data: data
  })
}

// 删除派工单（支持批量）
export function removeDispatchOrders(dispatchIds) {
  return request({
    url: `/mes/dispatch/order/${dispatchIds}`,
    method: 'delete'
  })
}

