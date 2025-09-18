import request from '@/utils/request'

// 增强版批量工作报工
export function enhancedBatchWorkReport(data) {
  return request({
    url: '/mes/dispatch/work-ticket/enhanced-batch-work-report',
    method: 'post',
    data: data
  })
}

// 批量预校验报工数据
export function validateBatchWorkReport(data) {
  return request({
    url: '/mes/dispatch/work-ticket/validate-batch-work-report',
    method: 'post',
    data: data
  })
}

// 获取批量报工统计信息
export function getBatchReportStatistics(params) {
  return request({
    url: '/mes/dispatch/work-ticket/batch-report-statistics',
    method: 'get',
    params
  })
}

// 单个工作报工
export function workReport(data) {
  return request({
    url: '/mes/dispatch/work-ticket/work-report',
    method: 'post',
    data: data
  })
}

// 原有的批量工作报工（保持兼容）
export function batchWorkReport(data) {
  return request({
    url: '/mes/dispatch/work-ticket/batch-work-report',
    method: 'post',
    data: data
  })
}

// 获取工票报工记录
export function getWorkReportHistory(ticketId) {
  return request({
    url: `/mes/dispatch/work-ticket/${ticketId}/report-history`,
    method: 'get'
  })
}