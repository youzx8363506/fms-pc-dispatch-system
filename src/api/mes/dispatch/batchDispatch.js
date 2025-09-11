import request from '@/utils/request'

/**
 * 批量派工API接口
 * 
 * Phase 1: 基础批量操作
 * 提供批量派工相关的API接口
 * 
 * 作者: Claude Code Assistant
 * 创建时间: 2025-08-29
 * 版本: v1.0
 */

// API基础路径
const BASE_URL = '/mes/dispatch'

/**
 * 批量创建派工单
 * @param {Array} dispatchList - 派工单列表
 * @returns {Promise}
 */
export function batchCreateDispatch(dispatchList) {
  return request({
    url: `${BASE_URL}/batch/create`,
    method: 'post',
    data: {
      dispatchList,
      createTime: new Date().toISOString()
    }
  })
}

/**
 * 批量更新派工单
 * @param {Array} dispatchIds - 派工单ID列表
 * @param {Object} updateData - 更新数据
 * @returns {Promise}
 */
export function batchUpdateDispatch(dispatchIds, updateData) {
  return request({
    url: `${BASE_URL}/batch/update`,
    method: 'put',
    data: {
      dispatchIds,
      updateData,
      updateTime: new Date().toISOString()
    }
  })
}

/**
 * 批量删除派工单
 * @param {Array} dispatchIds - 派工单ID列表
 * @returns {Promise}
 */
export function batchDeleteDispatch(dispatchIds) {
  return request({
    url: `${BASE_URL}/batch/delete`,
    method: 'delete',
    data: {
      dispatchIds
    }
  })
}

/**
 * 批量提交派工单
 * @param {Object} batchData - 批量派工数据
 * @param {Number} batchData.taskId - 任务ID
 * @param {Array} batchData.personnelList - 人员列表
 * @param {Object} batchData.dispatchSettings - 派工设置
 * @returns {Promise}
 */
export function batchSubmitDispatch(batchData) {
  return request({
    url: `${BASE_URL}/batch/submit`,
    method: 'post',
    data: batchData
  })
}

/**
 * 批量派工预检查
 * 检查人员是否满足批量派工条件
 * @param {Object} checkData - 检查数据
 * @returns {Promise}
 */
export function batchDispatchPreCheck(checkData) {
  return request({
    url: `${BASE_URL}/batch/pre-check`,
    method: 'post',
    data: checkData
  })
}

/**
 * 获取批量派工模板
 * @param {String} templateType - 模板类型
 * @returns {Promise}
 */
export function getBatchDispatchTemplate(templateType) {
  return request({
    url: `${BASE_URL}/batch/template`,
    method: 'get',
    params: {
      templateType
    }
  })
}

/**
 * 保存批量派工模板
 * @param {Object} template - 模板数据
 * @returns {Promise}
 */
export function saveBatchDispatchTemplate(template) {
  return request({
    url: `${BASE_URL}/batch/template`,
    method: 'post',
    data: template
  })
}

/**
 * 批量生成工票
 * @param {Array} dispatchIds - 派工单ID列表
 * @returns {Promise}
 */
export function batchGenerateWorkTickets(dispatchIds) {
  return request({
    url: `${BASE_URL}/batch/generate-tickets`,
    method: 'post',
    data: {
      dispatchIds
    }
  })
}

/**
 * 批量分配设备
 * @param {Array} dispatchIds - 派工单ID列表
 * @param {Number} equipmentId - 设备ID
 * @returns {Promise}
 */
export function batchAssignEquipment(dispatchIds, equipmentId) {
  return request({
    url: `${BASE_URL}/batch/assign-equipment`,
    method: 'post',
    data: {
      dispatchIds,
      equipmentId
    }
  })
}

/**
 * 批量设置优先级
 * @param {Array} dispatchIds - 派工单ID列表
 * @param {Number} priority - 优先级
 * @returns {Promise}
 */
export function batchSetPriority(dispatchIds, priority) {
  return request({
    url: `${BASE_URL}/batch/set-priority`,
    method: 'put',
    data: {
      dispatchIds,
      priority
    }
  })
}

/**
 * 批量派工统计
 * 获取批量派工的统计信息
 * @param {Object} params - 查询参数
 * @returns {Promise}
 */
export function getBatchDispatchStatistics(params) {
  return request({
    url: `${BASE_URL}/batch/statistics`,
    method: 'get',
    params
  })
}

/**
 * 批量派工验证
 * 验证批量派工的合理性
 * @param {Object} validationData - 验证数据
 * @returns {Promise}
 */
export function validateBatchDispatch(validationData) {
  return request({
    url: `${BASE_URL}/batch/validate`,
    method: 'post',
    data: validationData
  })
}

/**
 * 批量派工回滚
 * 回滚批量派工操作
 * @param {String} batchId - 批次ID
 * @returns {Promise}
 */
export function rollbackBatchDispatch(batchId) {
  return request({
    url: `${BASE_URL}/batch/rollback/${batchId}`,
    method: 'post'
  })
}

/**
 * 导出批量派工数据
 * @param {Object} exportParams - 导出参数
 * @returns {Promise}
 */
export function exportBatchDispatchData(exportParams) {
  return request({
    url: `${BASE_URL}/batch/export`,
    method: 'post',
    data: exportParams,
    responseType: 'blob'
  })
}

/**
 * 获取批量派工历史
 * @param {Object} params - 查询参数
 * @returns {Promise}
 */
export function getBatchDispatchHistory(params) {
  return request({
    url: `${BASE_URL}/batch/history`,
    method: 'get',
    params
  })
}