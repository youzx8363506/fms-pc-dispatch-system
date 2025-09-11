import request from '@/utils/request'

// 查询产线列表
export function listLine(query) {
  return request({
    url: '/mes/pro/line/list',
    method: 'get',
    params: query
  })
}

// 查询产线列表
export function listAllLine() {
  return request({
    url: '/mes/pro/line/listAll',
    method: 'get'
  })
}

// 查询产线详细
export function getLine(lineId) {
  return request({
    url: '/mes/pro/line/' + lineId,
    method: 'get'
  })
}

// 新增产线
export function addLine(data) {
  return request({
    url: '/mes/pro/line',
    method: 'post',
    data: data
  })
}

// 修改产线
export function updateLine(data) {
  return request({
    url: '/mes/pro/line',
    method: 'put',
    data: data
  })
}

// 删除产线
export function delLine(lineId) {
  return request({
    url: '/mes/pro/line/' + lineId,
    method: 'delete'
  })
}

// 删除产线下的工作中心
export function delLineWorkstation(workstationId, data) {
  return request({
    url: '/mes/pro/line/workstation/' + workstationId,
    method: 'delete',
    params: data
  })
}

// 产线添加工作中心
export function addLineWorkstation(workstationId, data) {
  return request({
    url: '/mes/pro/line/workstation/' + workstationId,
    method: 'put',
    params: data
  })
}

// 产线添加工作中心
export function driveWorkstationCount(lineId) {
  return request({
    url: '/mes/pro/line/driveWorkstationCount/' + lineId,
    method: 'get'
  })
}
