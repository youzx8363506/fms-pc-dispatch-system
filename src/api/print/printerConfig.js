import request from '@/utils/request'

// 查询打印机配置列表
export function listPrinterConfig(query) {
  return request({
    url: '/print/printerConfig/list',
    method: 'get',
    params: query
  })
}

// 查询打印机配置详细
export function getPrinterConfig(printerId) {
  return request({
    url: '/print/printerConfig/' + printerId,
    method: 'get'
  })
}

// 新增打印机配置
export function addPrinterConfig(data) {
  return request({
    url: '/print/printerConfig',
    method: 'post',
    data: data
  })
}

// 修改打印机配置
export function updatePrinterConfig(data) {
  return request({
    url: '/print/printerConfig',
    method: 'put',
    data: data
  })
}

// 删除打印机配置
export function delPrinterConfig(printerIds) {
  return request({
    url: '/print/printerConfig/' + printerIds,
    method: 'delete'
  })
}

// 根据打印机编码查询配置
export function getPrinterConfigByCode(printerCode) {
  return request({
    url: '/print/printerConfig/code/' + printerCode,
    method: 'get'
  })
}