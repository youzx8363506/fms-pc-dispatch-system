import request from '@/utils/request'

// 获取加工个数
export function getInfo(machineryId) {
  return request({
    url: '/mes/machine/machine/getInfo/' + machineryId,
    method: 'get'
  })
}

// 创建程序
export function createProgram(machineryId) {
  return request({
    url: '/mes/machine/machine/createProgram/' + machineryId,
    method: 'get'
  })
}

// 下发程序
export function sendProgramToCnc(machineryId, query) {
  return request({
    url: '/mes/machine/machine/sendProgramToCnc/' + machineryId,
    method: 'get',
    params: query
  })
}

// 获取加工个数
export function getValue(machineryId, query) {
  return request({
    url: '/mes/machine/machine/getValue/' + machineryId,
    method: 'get',
    params: query
  })
}

// 清零加工个数
export function setValue(machineryId, query) {
  return request({
    url: '/mes/machine/machine/setValue/' + machineryId,
    method: 'put',
    params: query
  })
}

// 执行任务
export function implementTask(machineryId, query) {
  return request({
    url: '/mes/machine/machine/implementTask/' + machineryId,
    method: 'put',
    params: query
  })
}
