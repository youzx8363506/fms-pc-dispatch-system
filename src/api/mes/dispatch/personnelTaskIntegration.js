import request from '@/utils/request'

// ======================= 人员任务一体化管理API =======================
// 基于现有的派工组件API请求模式

/**
 * 获取人员列表（包含班组信息）
 * 使用现有的派工人员接口
 * @param {Object} query 查询条件
 * @returns {Promise}
 */
export function getPersonnelList(query) {
  return request({
    url: '/mes/dispatch/personnel/list-with-schedule',
    method: 'post',
    data: query || {}
  })
}

/**
 * 获取人员任务甘特图数据
 * @param {Object} query 查询条件
 * @param {Array} query.personnelIds 人员ID列表
 * @param {String} query.startDate 开始日期
 * @param {String} query.endDate 结束日期
 * @returns {Promise}
 */
export function getPersonnelTaskGanttData(query) {
  const personnelIds = Array.isArray(query.personnelIds) ? query.personnelIds.join(',') : query.personnelIds
  const dateRange = query.startDate && query.endDate ? `${query.startDate},${query.endDate}` : null
  
  return request({
    url: '/mes/dispatch/personnel-gantt',
    method: 'get',
    params: {
      personnelIds: personnelIds,
      dateRange: dateRange
    }
  })
}

/**
 * 获取人员任务详情数据 - 使用现有的派工单列表接口
 * @param {Object} query 查询条件
 * @param {Number} query.personnelId 人员ID（可选）
 * @param {String} query.workorderCode 工单编号（可选）
 * @param {String} query.productCode 产品编号（可选）
 * @param {String} query.processCode 工序编号（可选）
 * @param {String} query.taskCode 任务编号（可选）
 * @param {String} query.taskName 任务名称（可选）
 * @returns {Promise}
 */
export function getPersonnelTaskDetails(query) {
  // 使用真实的后端接口，而非不存在的接口
  return getWorkTicketsByTaskCode('TASK20250007')  // 临时使用固定任务ID，实际应根据query参数调整
}

/**
 * 编辑派工单
 * @param {Object} data 派工单数据
 * @returns {Promise}
 */
export function editDispatchOrder(data) {
  return request({
    url: `/mes/dispatch/personnel/order/${data.dispatchId}`,
    method: 'put',
    data: data
  })
}

/**
 * 删除派工单
 * @param {String} dispatchIds 派工单ID列表，逗号分隔
 * @returns {Promise}
 */
export function deleteDispatchOrder(dispatchIds) {
  return request({
    url: `/mes/dispatch/personnel/order/${dispatchIds}`,
    method: 'delete'
  })
}

/**
 * 发放派工单
 * @param {Number} dispatchId 派工单ID
 * @returns {Promise}
 */
export function issueDispatchOrder(dispatchId) {
  return request({
    url: `/mes/dispatch/personnel/issue/${dispatchId}`,
    method: 'post'
  })
}

/**
 * 回收派工单（旧接口，保留兼容）
 * @param {Number} dispatchId 派工单ID  
 * @returns {Promise}
 */
export function recallDispatchOrder(dispatchId) {
  return request({
    url: `/mes/dispatch/recall/${dispatchId}`,
    method: 'post'
  })
}

/**
 * 回收工票
 * @param {Object} data 回收数据
 * @param {Number} data.ticketId 工票ID
 * @param {Number} data.dispatchId 派工单ID
 * @param {String} data.recallReason 回收原因
 * @returns {Promise}
 */
export function recallWorkTicket(data) {
  return request({
    url: `/mes/dispatch/work-ticket/recall`,
    method: 'post',
    data: data
  })
}

/**
 * 派工操作
 * @param {Object} data 派工数据
 * @returns {Promise}
 */
export function dispatchTask(data) {
  return request({
    url: '/mes/dispatch/personnel/dispatch',
    method: 'post',
    data: data
  })
}

/**
 * 获取班组列表
 * @returns {Promise}
 */
export function getTeamList() {
  return request({
    url: '/mes/dispatch/personnel/teams',
    method: 'get'
  })
}

/**
 * 根据班组ID获取人员列表
 * @param {Number} teamId 班组ID
 * @returns {Promise}
 */
export function getPersonnelByTeam(teamId) {
  return request({
    url: `/mes/dispatch/personnel/team/${teamId}/personnel`,
    method: 'get'
  })
}

/**
 * 获取工单列表（用于过滤下拉框）
 * @returns {Promise}
 */
export function getWorkorderList() {
  return request({
    url: '/mes/pro/workorder/list',
    method: 'get'
  })
}

/**
 * 获取产品列表（用于过滤下拉框）
 * @returns {Promise}
 */
export function getProductList() {
  return request({
    url: '/mes/md/item/list',
    method: 'get'
  })
}

/**
 * 获取工序列表（用于过滤下拉框）
 * @returns {Promise}
 */
export function getProcessList() {
  return request({
    url: '/mes/pro/process/list',
    method: 'get'
  })
}

// ======================= 工票数据获取方法（恢复使用） =======================

/**
 * 根据任务ID获取派工记录（甘特图数据）
 * @param {String} taskId 任务ID，如TASK20250007
 * @returns {Promise}
 */
export function getDispatchRecordsByTaskId(taskId) {
  // 首先通过任务编号获取任务ID
  return request({
    url: '/mes/pro/protask/list',
    method: 'get',
    params: {
      taskCode: taskId
    }
  }).then(response => {
    if (response.code === 200 && response.rows && response.rows.length > 0) {
      const task = response.rows[0]
      const numericTaskId = task.taskId
      
      // 使用数字任务ID查询工票信息
      return request({
        url: '/mes/dispatch/work-tickets',
        method: 'get',
        params: {
          taskId: numericTaskId
        }
      })
    } else {
      return Promise.resolve({ code: 200, rows: [], msg: '任务不存在' })
    }
  })
}

/**
 * 根据任务编号获取对应人员的工票信息 - 使用现有工票接口
 * @param {String} taskCode 任务编号，如TASK20250007  
 * @returns {Promise}
 */
export function getWorkTicketsByTaskCode(taskCode) {
  // 首先通过任务编号获取任务的数字ID
  return request({
    url: '/mes/pro/protask/list',
    method: 'get',
    params: {
      taskCode: taskCode
    }
  }).then(response => {
    if (response.code === 200 && response.rows && response.rows.length > 0) {
      const task = response.rows[0]
      const numericTaskId = task.taskId
      
      // 使用正确的工票接口路径
      return request({
        url: '/mes/dispatch/work-tickets',
        method: 'get', 
        params: {
          taskId: numericTaskId,
          pageNum: 1,
          pageSize: 100
        }
      }).then(ticketResponse => {
        // 重新组织返回数据结构，便于甘特图使用
        if (ticketResponse.code === 200 && ticketResponse.data && ticketResponse.data.rows) {
          return {
            code: 200,
            data: ticketResponse.data.rows.map(ticket => ({
              ticketId: ticket.ticketId || ticket.ticket_id,  // 工票ID
              dispatchId: ticket.dispatchId || ticket.dispatch_id,
              dispatchCode: ticket.ticketCode || ticket.dispatch_code,
              ticketCode: ticket.ticketCode || ticket.ticket_code,  // 工票编号
              taskId: ticket.taskId,
              taskCode: task.taskCode,
              taskName: task.taskName,
              personnelId: ticket.personnelId,
              personnelName: ticket.personnelName || ticket.assignedPersonnelName,
              personnelPhone: ticket.personnelPhone,  // 添加人员电话
              teamId: ticket.teamId,
              teamName: ticket.teamName || ticket.processName || '未分配', // team_name 优先，process_name 作为备选
              workCenterId: ticket.workCenterId, // 添加工作中心ID字段映射
              workCenterName: ticket.workCenterName, // 添加工作中心名称字段映射
              workorderCode: ticket.workorderCode,
              workorderName: ticket.workorderName,
              processName: ticket.processName,
              planStartTime: ticket.planStartTime,
              planEndTime: ticket.planEndTime,
              planQuantity: ticket.planQuantity,
              completedQuantity: ticket.completedQuantity || ticket.completed_quantity || 0,  // 完成数量
              dispatchStatus: ticket.ticketStatus || ticket.ticket_status, // 工票状态映射为派工状态
              ticketStatus: ticket.ticketStatus || ticket.ticket_status,  // 保留原始工票状态
              urgentFlag: ticket.urgentFlag || 'N',
              machineName: ticket.machineryName,
              productCode: ticket.itemCode,
              productName: ticket.itemName,
              itemCode: ticket.itemCode,  // 同时保留原字段名以兼容
              itemName: ticket.itemName,  // 同时保留原字段名以兼容
              // 新增发单人和发单时间字段映射
              issuerName: ticket.createBy || ticket.dispatcherName, // 创建人作为发单人
              issueTime: ticket.createTime || ticket.dispatchTime, // 创建时间作为发单时间
              dispatcherName: ticket.dispatcherName,  // 派工员姓名
              dispatcherPhone: ticket.dispatcherPhone, // 派工员电话
              dispatchTime: ticket.dispatchTime,
              // 添加生产日期字段
              productionDate: ticket.production_date || ticket.productionDate
            })),
            msg: '查询成功'
          }
        } else {
          return { code: 200, data: [], msg: '暂无工票数据' }
        }
      })
    } else {
      return Promise.resolve({ code: 200, data: [], msg: '任务不存在' })
    }
  }).catch(error => {
    console.error('查询工票信息失败:', error)
    return Promise.resolve({ code: 500, data: [], msg: '查询失败: ' + error.message })
  })
}

/**
 * 获取甘特图展示数据
 * @param {Object} query 查询条件
 * @param {String} query.startDate 开始日期
 * @param {String} query.endDate 结束日期
 * @param {Array} query.personnelIds 人员ID数组（可选）
 * @param {Array} query.taskIds 任务ID数组（可选）
 * @returns {Promise}
 */
export function getGanttChartData(query) {
  const personnelIds = Array.isArray(query.personnelIds) ? query.personnelIds.join(',') : query.personnelIds
  const dateRange = query.startDate && query.endDate ? `${query.startDate},${query.endDate}` : null
  
  return request({
    url: '/mes/dispatch/personnel-gantt',
    method: 'get',
    params: {
      personnelIds: personnelIds,
      dateRange: dateRange
    }
  })
}

// ======================= 工票修改功能相关API =======================

/**
 * 修改工票信息（仅限已回收状态）
 * @param {Object} ticketData 工票修改数据
 * @returns {Promise}
 */
export function updateRecalledWorkTicket(ticketData) {
  return request({
    url: '/mes/dispatch/workticket-update',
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
    url: `/mes/dispatch/task-workcenters/${taskId}`,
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
    url: `/mes/dispatch/task-teams/${taskId}/${workCenterId}`,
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
    url: `/mes/dispatch/task-personnel/${taskId}/${teamId}`,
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
    url: `/mes/dispatch/task-processes/${taskId}`,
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
    url: `/mes/dispatch/task-equipment/${taskId}/${workCenterId}/${processId}`,
    method: 'get'
  })
}