import request from '@/utils/request'

// 查询生产任务列表
export function listProtask(query) {
  return request({
    url: '/mes/pro/protask/list',
    method: 'get',
    params: query
  })
}

// 查询生产任务列表
export function listGanttTaskList(query) {
  return request({
    url: '/mes/pro/protask/listGanttTaskList',
    method: 'get',
    params: query
  })
}


// 查询生产任务详细
export function getProtask(taskId) {
  return request({
    url: '/mes/pro/protask/' + taskId,
    method: 'get'
  })
}

// 新增生产任务
export function addProtask(data) {
  return request({
    url: '/mes/pro/protask',
    method: 'post',
    data: data
  })
}

// 修改生产任务
export function updateProtask(data) {
  return request({
    url: '/mes/pro/protask',
    method: 'put',
    data: data
  })
}

// 删除生产任务
export function delProtask(taskId) {
  return request({
    url: '/mes/pro/protask/' + taskId,
    method: 'delete'
  })
}

// 获取生产任务设备列表
export function getProtaskMachineryList(taskId) {
  return request({
    url: '/mes/pro/protask/machineryList/' + taskId,
    method: 'get'
  })
}

// 查询生产任务列表
export function listTaskListByWorkorder(query) {
  return request({
    url: '/mes/pro/protask/listTaskListByWorkorder',
    method: 'get',
    params: query
  })
}

// 查询生产任务详细
export function addProtaskMachinery(data) {
  return request({
    url: '/mes/pro/protask/machinery',
    method: 'post',
    data: data
  })
}

// 修改生产任务设备
export function updateProtaskMachinery(data) {
  return request({
    url: '/mes/pro/protask/machinery',
    method: 'put',
    data: data
  })
}

// 查询生产任务设备详细
export function getProtaskMachinery(id) {
  return request({
    url: '/mes/pro/protask/machinery/' + id,
    method: 'get'
  })
}

// 查询生产任务设备Bom信息
export function getProtaskBoms(id) {
  return request({
    url: '/mes/pro/protask/bomList/' + id,
    method: 'get'
  })
}

// 删除生产任务
export function delProtaskMachinery(ids) {
  return request({
    url: '/mes/pro/protask/machinery/' + ids,
    method: 'delete'
  })
}
