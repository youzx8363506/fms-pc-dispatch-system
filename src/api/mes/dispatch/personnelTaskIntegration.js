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
 * @param {String} query.workorder_code 工单编号（可选，优先级高）
 * @param {String} query.productCode 产品编号（可选）
 * @param {String} query.processCode 工序编号（可选）
 * @param {String} query.taskCode 任务编号（可选）
 * @param {String} query.taskName 任务名称（可选）
 * @returns {Promise}
 */
export function getPersonnelTaskDetails(query) {
  // 使用真实的后端接口，根据query参数中的taskCode调用
  if (query && query.taskCode) {
    // 传递额外的workorder_code参数
    const extendedQuery = {
      ...query,
      workorder_code: query.workorder_code || query.workorderCode
    }
    return getWorkTicketsByTaskCode(query.taskCode, extendedQuery)
  }
  // 如果没有指定任务编号，返回空数据
  return Promise.resolve({ code: 200, data: [], total: 0 })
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
 * 发放派工单（单个）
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
 * 发放工票（单个）
 * @param {Object} data 发放数据
 * @param {Number} data.ticketId 工票ID
 * @param {Number} data.operatorId 操作员ID
 * @param {String} data.operatorName 操作员姓名
 * @param {String} data.equipmentCode 设备编号
 * @param {String} data.issueRemark 发放备注
 * @returns {Promise}
 */
export function issueWorkTicket(data) {
  return request({
    url: '/mes/dispatch/work-ticket/issue',
    method: 'post',
    data: data
  })
}

/**
 * 批量发放工票
 * @param {Object} data 批量发放数据
 * @param {Array} data.ticketIds 工票ID列表 [123, 124, 125]
 * @param {Number} data.operatorId 操作员ID
 * @param {String} data.operatorName 操作员姓名
 * @param {String} data.equipmentCode 设备编号（可选）
 * @param {String} data.issueRemark 发放备注（可选）
 * @returns {Promise}
 */
export function batchIssueWorkTickets(data) {
  return request({
    url: '/mes/dispatch/work-ticket/batch-issue',
    method: 'post',
    data: data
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

// API调用缓存和防重复调用机制
const apiCallCache = new Map()
const pendingCalls = new Map()

/**
 * 根据任务编号获取对应人员的工票信息 - 使用现有工票接口
 * @param {String} taskCode 任务编号，如TASK20250007
 * @param {Object} extendedQuery 扩展查询参数（可选）
 * @param {String} extendedQuery.workorder_code 工单编号（可选）
 * @returns {Promise}
 */
export function getWorkTicketsByTaskCode(taskCode, extendedQuery = {}) {
  // 生成缓存键
  const cacheKey = `${taskCode}_${JSON.stringify(extendedQuery)}`

  // 检查是否有相同的请求正在进行中
  if (pendingCalls.has(cacheKey)) {
    // console.log('🔄 [API] 检测到重复调用，返回进行中的请求:', cacheKey)
    return pendingCalls.get(cacheKey)
  }

  // 检查缓存（30秒内的数据直接返回）
  const cached = apiCallCache.get(cacheKey)
  if (cached && Date.now() - cached.timestamp < 30000) {
    // console.log('💾 [API] 返回缓存数据:', cacheKey)
    return Promise.resolve(cached.data)
  }

  // console.log('🌐 [API] 发起新的API调用:', cacheKey)

  // 创建API调用Promise并添加缓存机制
  const apiPromise = request({
    url: '/mes/pro/protask/list',
    method: 'get',
    params: {
      taskCode: taskCode
    }
  }).then(response => {
    if (response.code === 200 && response.rows && response.rows.length > 0) {
      const task = response.rows[0]
      const numericTaskId = task.taskId

      // 使用正确的工票接口路径，添加workorder_code参数
      const requestParams = {
        taskId: numericTaskId,
        pageNum: 1,
        pageSize: 100
      }

      // 如果提供了workorder_code，添加到请求参数中
      if (extendedQuery.workorder_code) {
        requestParams.workorder_code = extendedQuery.workorder_code
        // console.log('🔧 [API] 添加workorder_code参数:', extendedQuery.workorder_code)
      }

      return request({
        url: '/mes/dispatch/work-tickets',
        method: 'get',
        params: requestParams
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
  }).then(result => {
    // 成功后缓存结果
    apiCallCache.set(cacheKey, {
      data: result,
      timestamp: Date.now()
    })
    // 清理pendingCalls
    pendingCalls.delete(cacheKey)
    // console.log('✅ [API] 请求完成并缓存:', cacheKey)
    return result
  }).catch(error => {
    // 失败后也要清理pendingCalls
    pendingCalls.delete(cacheKey)
    // console.error('❌ [API] 查询工票信息失败:', error)
    return Promise.resolve({ code: 500, data: [], msg: '查询失败: ' + error.message })
  })

  // 将Promise添加到进行中的调用列表
  pendingCalls.set(cacheKey, apiPromise)

  return apiPromise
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

// ======================= 批量派工功能API =======================

/**
 * 批量创建人员派工单
 * @param {Object} data 批量派工数据
 * @param {Number} data.taskId 任务ID
 * @param {Array} data.dispatchList 派工列表
 * @returns {Promise}
 */
export function batchCreatePersonnelDispatch(data) {
  return request({
    url: '/mes/dispatch/personnel/batch-create',
    method: 'post',
    data: data
  })
}

/**
 * 批量工时派工
 * @param {Object} data 批量工时派工数据
 * @returns {Promise}
 */
export function batchWorkHourDispatch(data) {
  return request({
    url: '/mes/dispatch/batch-work-hour-dispatch',
    method: 'post',
    data: data
  })
}

/**
 * 批量派工确认
 * @param {Object} data 批量确认数据
 * @returns {Promise}
 */
export function batchConfirmDispatch(data) {
  return request({
    url: '/mes/dispatch/work-ticket/batch-confirm-dispatch',
    method: 'post',
    data: data
  })
}

/**
 * 通用批量派工
 * @param {Array} dispatchList 派工列表
 * @returns {Promise}
 */
export function batchDispatch(dispatchList) {
  return request({
    url: '/mes/dispatch/batch-dispatch',
    method: 'post',
    data: dispatchList
  })
}

/**
 * 批量回收工票
 * @param {Object} data 批量回收数据
 * @returns {Promise}
 */
export function batchRecallWorkTickets(data) {
  return request({
    url: '/mes/dispatch/work-ticket/batch-recall',
    method: 'post',
    data: data
  })
}

/**
 * 获取工作中心列表
 * @returns {Promise}
 */
export function getWorkCenterList() {
  return request({
    url: '/mes/dispatch/workcenters',
    method: 'get'
  })
}

/**
 * 根据工作中心获取班组列表
 * @param {Number} workCenterId 工作中心ID
 * @returns {Promise}
 */
export function getTeamsByWorkCenter(workCenterId) {
  return request({
    url: `/mes/dispatch/teams/by-workcenter/${workCenterId}`,
    method: 'get'
  })
}

/**
 * 根据班组获取人员列表
 * @param {Number} teamId 班组ID
 * @returns {Promise}
 */
export function getPersonnelByTeamId(teamId) {
  return request({
    url: `/mes/dispatch/personnel/by-team/${teamId}`,
    method: 'get'
  })
}

/**
 * 获取可用设备列表
 * @param {Number} workCenterId 工作中心ID
 * @returns {Promise}
 */
export function getAvailableEquipment(workCenterId) {
  return request({
    url: `/mes/dispatch/equipment/by-work-center/${workCenterId}`,
    method: 'get'
  })
}