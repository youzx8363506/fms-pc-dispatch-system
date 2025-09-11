import request from '@/utils/request'

// 查询hiprint打印模板列表
export function listTemplate(query) {
  return request({
    url: '/print/template/list',
    method: 'get',
    params: query
  })
}

// 查询hiprint打印模板详细
export function getTemplate(templateId) {
  return request({
    url: '/print/template/' + templateId,
    method: 'get'
  })
}

// 新增hiprint打印模板
export function addTemplate(data) {
  return request({
    url: '/print/template',
    method: 'post',
    data: data
  })
}

// 修改hiprint打印模板
export function updateTemplate(data) {
  return request({
    url: '/print/template',
    method: 'put',
    data: data
  })
}

// 删除hiprint打印模板
export function delTemplate(templateId) {
  return request({
    url: '/print/template/' + templateId,
    method: 'delete'
  })
}

// 根据模板编码查询模板
export function getTemplateByCode(templateCode) {
  return request({
    url: '/print/template/getByCode/' + templateCode,
    method: 'get'
  })
}

// 根据业务类型查询默认模板
export function getDefaultTemplateByType(businessType) {
  return request({
    url: '/print/template/getDefaultByType/' + businessType,
    method: 'get'
  })
}

// 根据业务类型查询模板列表
export function getTemplateByType(businessType) {
  return request({
    url: '/print/template/getByType/' + businessType,
    method: 'get'
  })
}

// 设置默认模板
export function setDefaultTemplate(templateId) {
  return request({
    url: '/print/template/setDefault/' + templateId,
    method: 'post'
  })
}

// 校验模板编码是否唯一
export function checkTemplateCodeUnique(templateCode) {
  return request({
    url: '/print/template/checkTemplateCodeUnique',
    method: 'get',
    params: { templateCode }
  })
}

// 校验同业务类型下模板名称是否唯一
export function checkTemplateNameUnique(templateName, businessType) {
  return request({
    url: '/print/template/checkTemplateNameUnique',
    method: 'get',
    params: { templateName, businessType }
  })
}

// 获取hiprint打印数据
export function getHiprintData(businessType, businessCode) {
  return request({
    url: '/print/template/getData/' + businessType + '/' + businessCode,
    method: 'get'
  })
}

// 导出hiprint打印模板
export function exportTemplate(query) {
  return request({
    url: '/print/template/export',
    method: 'post',
    data: query
  })
}