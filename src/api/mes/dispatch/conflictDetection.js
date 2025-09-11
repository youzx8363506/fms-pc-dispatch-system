import request from '@/utils/request'

/**
 * 检测派工时间冲突
 * @param {Object} data 冲突检测参数
 * @returns {Promise}
 */
export function checkDispatchConflict(data) {
  return request({
    url: '/mes/dispatch/personnel/check-conflict',
    method: 'post',
    data: data
  })
}

/**
 * 获取人员可用时间段
 * @param {Object} data 查询参数
 * @returns {Promise}
 */
export function getAvailableTimeSlots(data) {
  return request({
    url: '/mes/dispatch/personnel/available-slots',
    method: 'post',
    data: data
  })
}

/**
 * 批量检测时间冲突
 * @param {Array} timeSlots 时间段列表
 * @returns {Promise}
 */
export function batchCheckConflicts(timeSlots) {
  return request({
    url: '/mes/dispatch/personnel/batch-check',
    method: 'post',
    data: { timeSlots: timeSlots }
  })
}