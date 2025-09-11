import request from '@/utils/request'

// 查询产品制程列表
export function listRouteproduct(query) {
  return request({
    url: '/mes/pro/routeproduct/list',
    method: 'get',
    params: query
  })
}

// 查询产品制程详细
export function getRouteproduct(recordId) {
  return request({
    url: '/mes/pro/routeproduct/' + recordId,
    method: 'get'
  })
}

// 新增产品制程
export function addRouteproduct(data) {
  return request({
    url: '/mes/pro/routeproduct',
    method: 'post',
    data: data
  })
}

// 修改产品制程
export function updateRouteproduct(data) {
  return request({
    url: '/mes/pro/routeproduct',
    method: 'put',
    data: data
  })
}

// 修改产品制程
export function moveRouteproduct(data) {
  return request({
    url: '/mes/pro/routeproduct/move',
    method: 'put',
    data: data
  })
}

// 删除产品制程
export function delRouteproduct(recordId) {
  return request({
    url: '/mes/pro/routeproduct/' + recordId,
    method: 'delete'
  })
}

// 导出产品制程
export function exportProRouteProduct(query) {
  return request({
    url: '/mes/pro/routeproduct/export',
    method: 'post',
    params: query
  })
}

// 根据物料ID获取关联的工艺路线列表
export function listProRouteProductByItemId(itemId) {
  return request({
    url: '/mes/pro/routeproduct/listByItemId/' + itemId,
    method: 'get'
  })
}

// 批量新增物料工艺路线关联
export function addProRouteProductBatch(data) {
  return request({
    url: '/mes/pro/routeproduct/addBatch',
    method: 'post',
    data: data
  })
}

// 标准化API接口别名（兼容新组件调用）
export const listProRouteProduct = listRouteproduct
export const getProRouteProduct = getRouteproduct
export const addProRouteProduct = addRouteproduct
export const updateProRouteProduct = updateRouteproduct
export const delProRouteProduct = delRouteproduct
export const moveProRouteProduct = moveRouteproduct
