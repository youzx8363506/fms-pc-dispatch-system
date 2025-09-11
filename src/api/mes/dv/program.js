import request from '@/utils/request'

// 查询程序列表
export function listProgram(query) {
  return request({
    url: '/mes/dv/machinery/program/list',
    method: 'get',
    params: query
  })
}

// 查询程序详细
export function getProgram(programId) {
  return request({
    url: '/mes/dv/machinery/program/' + programId,
    method: 'get'
  })
}

// 新增程序
export function addProgram(data) {
  return request({
    url: '/mes/dv/machinery/program',
    method: 'post',
    data: data
  })
}

// 修改程序
export function updateProgram(data) {
  return request({
    url: '/mes/dv/machinery/program',
    method: 'put',
    data: data
  })
}

// 删除程序
export function delProgram(machineryId, query) {
  return request({
    url: '/mes/dv/machinery/program/' + machineryId,
    method: 'delete',
    params: query
  })
}

export function getProgramCon(url) {
  return request({
    url: url,
    method: 'get'
  }, {
    baseURL: ''
  })
}

// 查询程序列表
export function getMachineryPrograms(machineryId, query) {
  return request({
    url: '/mes/dv/machinery/program/list/' + machineryId,
    method: 'get',
    params: query
  })
}
