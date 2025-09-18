import request from '@/utils/request'

/**
 * 人员任务派工相关API接口
 */

// ======================= 查询条件相关 =======================

/**
 * 获取车间列表
 */
export function getWorkshopList() {
  return request({
    url: '/mes/md/workshop/listAll',
    method: 'get'
  })
}

/**
 * 获取工作中心列表（实际获取工位列表）
 * @param {number} workshopId 车间ID
 */
export function getWorkCenterList(workshopId) {
  const params = workshopId ? { workshopId } : {}
  return request({
    url: '/mes/md/workstation/list',
    method: 'get',
    params
  })
}

/**
 * 获取工位列表
 */
export function getWorkstationList() {
  return request({
    url: '/mes/dispatch/workstations',
    method: 'get'
  })
}

/**
 * 获取人员列表
 */
export function getPersonnelList() {
  return request({
    url: '/mes/dispatch/personnel',
    method: 'get'
  })
}

// ======================= 生产排产任务相关 =======================

/**
 * 获取生产排产任务列表
 * @param {Object} params 查询参数
 */
export function getProductionScheduleTasks(params) {
  return request({
    url: '/mes/dispatch/schedule-tasks',
    method: 'get',
    params
  })
}

/**
 * 获取任务详情
 * @param {number} taskId 任务ID
 */
export function getTaskDetail(taskId) {
  return request({
    url: `/mes/dispatch/schedule-tasks/${taskId}`,
    method: 'get'
  })
}

// ======================= 人员甘特图相关 =======================

/**
 * 获取人员甘特图数据
 * @param {Object} params 查询参数
 */
export function getPersonnelGanttData(params) {
  return request({
    url: '/mes/dispatch/personnel-gantt',
    method: 'get',
    params
  })
}

/**
 * 获取人员当前任务
 * @param {number} personnelId 人员ID
 */
export function getPersonnelTasks(personnelId) {
  return request({
    url: `/mes/dispatch/personnel/${personnelId}/tasks`,
    method: 'get'
  })
}

/**
 * 获取人员工作统计
 * @param {number} personnelId 人员ID
 */
export function getPersonnelStatistics(personnelId) {
  return request({
    url: `/mes/dispatch/personnel/${personnelId}/statistics`,
    method: 'get'
  })
}

// ======================= 工票相关 =======================

/**
 * 获取工票列表
 * @param {Object} params 查询参数
 */
export function getWorkTicketList(params) {
  return request({
    url: '/mes/dispatch/work-tickets',
    method: 'get',
    params
  })
}

/**
 * 获取工票详情
 * @param {number} ticketId 工票ID
 */
export function getWorkTicketDetail(ticketId) {
  return request({
    url: `/mes/dispatch/work-tickets/${ticketId}`,
    method: 'get'
  })
}

/**
 * 获取工票操作记录
 * @param {number} ticketId 工票ID
 */
export function getWorkTicketOperationLog(ticketId) {
  return request({
    url: `/mes/dispatch/work-tickets/${ticketId}/logs`,
    method: 'get'
  })
}

// ======================= 岗位-人员关联查询相关 =======================

/**
 * 根据工作中心查询关联岗位
 * @param {number} workCenterId 工作中心ID
 */
export function getPositionsByWorkCenter(workCenterId) {
  return request({
    url: `/mes/dispatch/positions/by-work-center/${workCenterId}`,
    method: 'get'
  })
}

/**
 * 根据岗位查询绑定人员
 * @param {string} positionIds 岗位ID列表，逗号分隔
 */
export function getPersonnelByPositions(positionIds) {
  return request({
    url: '/mes/dispatch/personnel/by-positions',
    method: 'get',
    params: { positionIds }
  })
}

/**
 * 查询人员工时统计
 * @param {string} personnelIds 人员ID列表，逗号分隔
 * @param {string} date 统计日期
 */
export function getPersonnelWorkHourStats(personnelIds, date = null) {
  const params = { personnelIds }
  if (date) {
    params.date = date
  }
  return request({
    url: '/mes/dispatch/personnel/work-hour-stats',
    method: 'get',
    params
  })
}

/**
 * 查询工作中心可用设备（已废弃，请使用 getEquipmentByWorkstation）
 * @param {number} workCenterId 工作中心ID
 * @param {string} startTime 开始时间
 * @param {string} endTime 结束时间
 * @deprecated 请使用 getEquipmentByWorkstation 方法
 */
export function getAvailableEquipmentByWorkCenter(workCenterId, startTime, endTime) {
  return request({
    url: `/mes/dispatch/equipment/by-work-center/${workCenterId}`,
    method: 'get',
    params: { startTime, endTime }
  })
}

/**
 * 获取人员工时派工数据（完整数据）
 * @param {number} taskId 任务ID
 */
export function getWorkHourDispatchData(taskId) {
  return request({
    url: '/mes/dispatch/work-hour-dispatch-data',
    method: 'get',
    params: { taskId }
  })
}

// ======================= 派工操作相关 =======================

/**
 * 执行任务派工（保留原接口）
 * @param {Object} dispatchData 派工数据
 */
export function dispatchTask(dispatchData) {
  return request({
    url: '/mes/dispatch/dispatch-task',
    method: 'post',
    data: dispatchData
  })
}

/**
 * 执行人员派工（新接口，支持电话号码）
 * @param {Object} dispatchData 派工数据
 */
export function dispatchTasks(dispatchData) {
  return request({
    url: '/mes/dispatch/personnel',
    method: 'post',
    data: dispatchData
  })
}

/**
 * 批量工时派工（新增）
 * @param {Object} batchDispatchData 批量派工数据
 */
export function batchWorkHourDispatch(batchDispatchData) {
  return request({
    url: '/mes/dispatch/batch-work-hour-dispatch',
    method: 'post',
    data: batchDispatchData
  })
}

/**
 * 批量派工
 * @param {Array} dispatchList 派工数据列表
 */
export function batchDispatchTasks(dispatchList) {
  return request({
    url: '/mes/dispatch/batch-dispatch',
    method: 'post',
    data: { dispatchList }
  })
}

/**
 * 取消派工
 * @param {number} ticketId 工票ID
 */
export function cancelDispatch(ticketId) {
  return request({
    url: `/mes/dispatch/cancel-dispatch/${ticketId}`,
    method: 'put'
  })
}

// ======================= 工票操作相关 =======================

/**
 * 发放工票
 * @param {number} ticketId 工票ID
 */
export function issueWorkTicket(ticketId) {
  return request({
    url: `/mes/dispatch/work-tickets/${ticketId}/issue`,
    method: 'put'
  })
}

/**
 * 回收工票
 * @param {number} ticketId 工票ID
 */
export function recallWorkTicket(ticketId) {
  return request({
    url: `/mes/dispatch/work-tickets/${ticketId}/recall`,
    method: 'put'
  })
}

/**
 * 开始工票
 * @param {number} ticketId 工票ID
 */
export function startWorkTicket(ticketId) {
  return request({
    url: `/mes/dispatch/work-tickets/${ticketId}/start`,
    method: 'put'
  })
}

/**
 * 完成工票
 * @param {number} ticketId 工票ID
 * @param {Object} completionData 完成数据
 */
export function completeWorkTicket(ticketId, completionData) {
  return request({
    url: `/mes/dispatch/work-tickets/${ticketId}/complete`,
    method: 'put',
    data: completionData
  })
}

/**
 * 暂停工票
 * @param {number} ticketId 工票ID
 * @param {string} reason 暂停原因
 */
export function pauseWorkTicket(ticketId, reason) {
  return request({
    url: `/mes/dispatch/work-tickets/${ticketId}/pause`,
    method: 'put',
    data: { reason }
  })
}

/**
 * 恢复工票
 * @param {number} ticketId 工票ID
 */
export function resumeWorkTicket(ticketId) {
  return request({
    url: `/mes/dispatch/work-tickets/${ticketId}/resume`,
    method: 'put'
  })
}

/**
 * 修改已回收工票
 * @param {Object} ticketData 工票修改数据
 */
export function updateRecalledWorkTicket(ticketData) {
  return request({
    url: '/mes/dispatch/workticket-update',
    method: 'put',
    data: ticketData
  })
}

/**
 * 重新发放已回收工票（保留原记录，插入新记录）
 * @param {Object} ticketData 工票修改数据
 */
export function reissueRecalledWorkTicket(ticketData) {
  return request({
    url: '/mes/dispatch/workticket-reissue',
    method: 'post',
    data: ticketData
  })
}

/**
 * 删除工票
 * @param {Number} ticketId 工票ID
 * @param {String} reason 删除原因
 */
export function deleteWorkTicket(ticketId, reason) {
  return request({
    url: `/mes/dispatch/workticket/${ticketId}`,
    method: 'delete',
    params: { reason: reason }
  })
}

// ======================= 批量操作相关 =======================

/**
 * 批量发放工票
 * @param {Array} ticketIds 工票ID列表
 */
export function batchIssueWorkTickets(ticketIds) {
  return request({
    url: '/mes/dispatch/work-tickets/batch-issue',
    method: 'put',
    data: { ticketIds }
  })
}

/**
 * 批量回收工票
 * @param {Array} ticketIds 工票ID列表
 */
export function batchRecallWorkTickets(ticketIds) {
  return request({
    url: '/mes/dispatch/work-tickets/batch-recall',
    method: 'put',
    data: { ticketIds }
  })
}

// ======================= 统计分析相关 =======================

/**
 * 获取派工统计数据
 * @param {Object} params 查询参数
 */
export function getDispatchStatistics(params) {
  return request({
    url: '/mes/dispatch/statistics',
    method: 'get',
    params
  })
}

/**
 * 获取人员工作负荷统计
 * @param {Object} params 查询参数
 */
export function getPersonnelWorkloadStatistics(params) {
  return request({
    url: '/mes/dispatch/personnel-workload',
    method: 'get',
    params
  })
}

/**
 * 获取工位利用率统计
 * @param {Object} params 查询参数
 */
export function getWorkstationUtilizationStatistics(params) {
  return request({
    url: '/mes/dispatch/workstation-utilization',
    method: 'get',
    params
  })
}

// ======================= 数据导出相关 =======================

/**
 * 导出工票数据
 * @param {Object} params 查询参数
 */
export function exportWorkTickets(params) {
  return request({
    url: '/mes/dispatch/export/work-tickets',
    method: 'get',
    params,
    responseType: 'blob'
  })
}

/**
 * 导出派工统计报告
 * @param {Object} params 查询参数
 */
export function exportDispatchReport(params) {
  return request({
    url: '/mes/dispatch/export/dispatch-report',
    method: 'get',
    params,
    responseType: 'blob'
  })
}

/**
 * 导出人员工作报告
 * @param {Object} params 查询参数
 */
export function exportPersonnelWorkReport(params) {
  return request({
    url: '/mes/dispatch/export/personnel-work-report',
    method: 'get',
    params,
    responseType: 'blob'
  })
}

// ======================= 实时数据相关 =======================

/**
 * 获取实时派工状态
 */
export function getRealTimeDispatchStatus() {
  return request({
    url: '/mes/dispatch/realtime/status',
    method: 'get'
  })
}

/**
 * 获取实时设备状态
 */
export function getRealTimeEquipmentStatus() {
  return request({
    url: '/mes/dispatch/realtime/equipment',
    method: 'get'
  })
}

/**
 * 获取实时人员状态
 */
export function getRealTimePersonnelStatus() {
  return request({
    url: '/mes/dispatch/realtime/personnel',
    method: 'get'
  })
}

// ======================= 设备管理相关 =======================

/**
 * 根据工位ID获取可用设备列表
 * @param {number} workstationId 工位ID
 */
export function getEquipmentByWorkstation(workstationId) {
  return request({
    url: '/mes/md/workstationmachine/list',
    method: 'get',
    params: { workstationId }
  })
}

/**
 * 根据工位ID和工序ID获取设备及其标准工时信息
 * @param {number} workstationId 工位ID
 * @param {number} processId 工序ID
 */
export function getEquipmentWithStandardTime(workstationId, processId) {
  return request({
    url: '/mes/md/workstationmachine/with-standard-time',
    method: 'get',
    params: { workstationId, processId }
  })
}

/**
 * 获取工位设备映射关系
 * @param {Array} workstationIds 工位ID列表
 */
export function getWorkstationEquipmentMapping(workstationIds) {
  // 使用Promise.all批量调用单个工位设备接口
  const promises = workstationIds.map(workstationId => 
    getEquipmentByWorkstation(workstationId).then(result => ({
      workstationId,
      equipment: result.rows || []
    })).catch(error => ({
      workstationId,
      equipment: [],
      error: error.message
    }))
  )
  return Promise.all(promises)
}

/**
 * 获取设备程序列表
 * @param {number} machineryId 设备ID
 * @param {number} processId 工序ID
 */
export function getEquipmentPrograms(machineryId, processId) {
  return request({
    url: `/mes/dv/machinery/program/list/${machineryId}`,
    method: 'get',
    params: { processId }
  })
}

// ======================= 标准工时计算相关 =======================

/**
 * 重新计算标准工时（支持设备切换）
 * @param {Object} params 包含taskId和machineryId的参数
 */
export function calculateStandardTime(params) {
  return request({
    url: '/mes/dispatch/calculate-standard-time',
    method: 'post',
    data: params
  })
}

/**
 * 根据设备和工序计算标准工时
 * @param {Object} params 包含taskId、machineryId、processId的参数
 */
export function calculateStandardTimeByEquipment(params) {
  return request({
    url: '/mes/dispatch/calculate-standard-time',
    method: 'post',
    data: params
  })
}

// ======================= 系统配置相关 =======================

/**
 * 获取派工配置
 */
export function getDispatchConfig() {
  return request({
    url: '/mes/dispatch/config',
    method: 'get'
  })
}

/**
 * 更新派工配置
 * @param {Object} config 配置数据
 */
export function updateDispatchConfig(config) {
  return request({
    url: '/mes/dispatch/config',
    method: 'put',
    data: config
  })
}

// ======================= 排班信息集成相关 =======================

/**
 * 获取人员列表（包含排班信息）
 * @param {Object} query 查询参数
 */
export function getPersonnelListWithSchedule(query) {
  return request({
    url: '/mes/dispatch/personnel/list-with-schedule',
    method: 'post',
    data: query
  })
}

/**
 * 获取人员排班详情
 * @param {number} personnelId 人员ID
 */
export function getPersonnelScheduleDetail(personnelId) {
  return request({
    url: `/mes/dispatch/personnel/${personnelId}/schedule-detail`,
    method: 'get'
  })
}

// ======================= 工位设备数据相关 =======================

/**
 * 批量获取多个工位的设备数据
 * @param {Array} workstationIds 工位ID数组
 */
export function getBatchWorkstationEquipment(workstationIds) {
  // 复用getWorkstationEquipmentMapping实现批量获取
  return getWorkstationEquipmentMapping(workstationIds)
}

// ======================= 任务简化相关数据获取 =======================

/**
 * 获取任务简化相关数据（人员、班组、工位、设备）
 * @param {number} taskId 任务ID
 */
export function getSimpleTaskRelatedData(taskId) {
  return request({
    url: `/mes/dispatch/task-simple-data/${taskId}`,
    method: 'get'
  })
}

// ======================= 派工确认相关接口 =======================

/**
 * 派工确认接口
 * @param {Object} confirmData 派工确认数据
 */
export function confirmDispatch(confirmData) {
  return request({
    url: '/mes/dispatch/work-ticket/confirm-dispatch',
    method: 'post',
    data: confirmData
  })
}

/**
 * 批量派工确认接口
 * @param {Object} batchConfirmData 批量派工确认数据
 */
export function batchConfirmDispatch(batchConfirmData) {
  return request({
    url: '/mes/dispatch/work-ticket/batch-confirm-dispatch',
    method: 'post',
    data: batchConfirmData
  })
}

// ======================= 工作报工相关接口 =======================

/**
 * 工作报工接口
 * @param {Object} reportData 报工数据
 */
export function workReport(reportData) {
  return request({
    url: '/mes/dispatch/work-ticket/work-report',
    method: 'post',
    data: reportData
  })
}

/**
 * 批量工作报工接口
 * @param {Array} reportRequests 批量报工数据
 */
export function batchWorkReport(reportRequests) {
  return request({
    url: '/mes/dispatch/work-ticket/batch-work-report',
    method: 'post',
    data: reportRequests
  })
}

/**
 * 增强版批量工作报工接口
 * @param {Object} batchRequest 批量报工请求对象
 */
export function enhancedBatchWorkReport(batchRequest) {
  return request({
    url: '/mes/dispatch/work-ticket/enhanced-batch-work-report',
    method: 'post',
    data: batchRequest
  })
}

/**
 * 获取工作报工历史
 * @param {number} ticketId 工票ID
 */
export function getWorkReportHistory(ticketId) {
  return request({
    url: `/mes/dispatch/work-ticket/${ticketId}/report-history`,
    method: 'get'
  })
}