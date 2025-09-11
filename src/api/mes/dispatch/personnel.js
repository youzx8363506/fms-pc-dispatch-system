import request from '@/utils/request'

/**
 * 查询人员已排工时
 * @param {Object} params 查询参数 
 * @param {String} params.personnelIds 人员ID列表，逗号分隔
 * @param {String} params.date 查询日期 (YYYY-MM-DD)
 * @param {Number} [params.excludeTaskId] 排除的任务ID（可选）
 * @returns {Promise}
 */
export function getPersonnelDispatchedHours(params) {
  return request({
    url: '/mes/dispatch/personnel/dispatched-hours',
    method: 'get',
    params: params
  })
}

/**
 * 查询人员派工明细
 * @param {Number} personnelId 人员ID
 * @param {String} date 日期
 * @returns {Promise}
 */
export function getPersonnelDispatchDetails(personnelId, date) {
  return request({
    url: '/mes/dispatch/personnel/details',
    method: 'get',
    params: {
      personnelId: personnelId,
      date: date
    }
  })
}

/**
 * 修改工票信息（仅限已回收状态）
 * @param {Object} ticketData 工票修改数据
 * @returns {Promise}
 */
export function updateRecalledWorkTicket(ticketData) {
  return request({
    url: '/mes/dispatch/personnel/workticket/update',
    method: 'put',
    data: ticketData
  })
}

/**
 * 根据任务ID获取工作中心列表（任务约束）
 * @param {Number} taskId 任务ID
 * @returns {Promise}
 */
export function getWorkCentersByTaskId(taskId) {
  return request({
    url: `/mes/dispatch/personnel/task/${taskId}/workcenters`,
    method: 'get'
  })
}

/**
 * 根据任务ID和工作中心ID获取班组列表（任务约束）
 * @param {Number} taskId 任务ID
 * @param {Number} workCenterId 工作中心ID
 * @returns {Promise}
 */
export function getTeamsByTaskAndWorkCenter(taskId, workCenterId) {
  return request({
    url: `/mes/dispatch/personnel/task/${taskId}/workcenter/${workCenterId}/teams`,
    method: 'get'
  })
}

/**
 * 根据任务ID和班组ID获取人员列表（任务约束）
 * @param {Number} taskId 任务ID
 * @param {Number} teamId 班组ID
 * @returns {Promise}
 */
export function getPersonnelByTaskAndTeam(taskId, teamId) {
  return request({
    url: `/mes/dispatch/personnel/task/${taskId}/team/${teamId}/personnel`,
    method: 'get'
  })
}

/**
 * 根据任务ID获取工序列表（任务约束）
 * @param {Number} taskId 任务ID
 * @returns {Promise}
 */
export function getProcessesByTaskId(taskId) {
  return request({
    url: `/mes/dispatch/personnel/task/${taskId}/processes`,
    method: 'get'
  })
}

/**
 * 根据任务ID获取设备列表（任务约束）
 * @param {Number} taskId 任务ID
 * @param {Number} workCenterId 工作中心ID
 * @param {Number} processId 工序ID
 * @returns {Promise}
 */
export function getEquipmentByTaskAndProcess(taskId, workCenterId, processId) {
  return request({
    url: `/mes/dispatch/personnel/task/${taskId}/workcenter/${workCenterId}/process/${processId}/equipment`,
    method: 'get'
  })
}

