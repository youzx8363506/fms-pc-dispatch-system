import request from '@/utils/request'

// 查询hiprint模板列表
export function listHiprintTemplate(query) {
  return request({
    url: '/print/hiprintTemplate/list',
    method: 'get',
    params: query
  })
}

// 查询hiprint模板详细
export function getHiprintTemplate(templateId) {
  return request({
    url: '/print/hiprintTemplate/' + templateId,
    method: 'get'
  })
}

// 新增hiprint模板
export function addHiprintTemplate(data) {
  return request({
    url: '/print/hiprintTemplate',
    method: 'post',
    data: data
  })
}

// 修改hiprint模板
export function updateHiprintTemplate(data) {
  return request({
    url: '/print/hiprintTemplate',
    method: 'put',
    data: data
  })
}

// 删除hiprint模板
export function delHiprintTemplate(templateIds) {
  return request({
    url: '/print/hiprintTemplate/' + templateIds,
    method: 'delete'
  })
}

// 设为默认模板
export function setDefaultTemplate(templateId, businessType) {
  return request({
    url: '/print/hiprintTemplate/setDefault',
    method: 'post',
    data: {
      templateId: templateId,
      businessType: businessType
    }
  })
}

// 根据业务类型获取默认模板
export function getDefaultTemplate(businessType) {
  return request({
    url: '/print/hiprintTemplate/default/' + businessType,
    method: 'get'
  })
}

// 根据业务类型和业务ID获取hiprint数据
export function getHiprintData(params) {
  return request({
    url: '/print/hiprintTemplate/data',
    method: 'get',
    params: params
  })
}

// 校验模板编码唯一性
export function checkTemplateCodeUnique(templateCode, templateId) {
  const params = {
    templateCode: templateCode
  }
  if (templateId) {
    params.templateId = templateId
  }
  return request({
    url: '/print/hiprintTemplate/checkUnique',
    method: 'get',
    params: params
  })
}

// 获取业务类型列表
export function getBusinessTypes() {
  return request({
    url: '/print/hiprintTemplate/businessTypes',
    method: 'get'
  })
}

// 复制模板
export function copyTemplate(templateId) {
  return request({
    url: '/print/hiprintTemplate/copy/' + templateId,
    method: 'post'
  })
}

// 导入模板
export function importTemplate(data) {
  return request({
    url: '/print/hiprintTemplate/import',
    method: 'post',
    data: data
  })
}

// 导出模板
export function exportTemplate(templateIds) {
  return request({
    url: '/print/hiprintTemplate/export',
    method: 'get',
    params: {
      templateIds: templateIds
    },
    responseType: 'blob'
  })
}

// 预览模板
export function previewTemplate(templateId, businessId) {
  return request({
    url: '/print/hiprintTemplate/preview',
    method: 'get',
    params: {
      templateId: templateId,
      businessId: businessId
    }
  })
}

// 保存模板设计数据
export function saveTemplateDesign(templateId, designData) {
  return request({
    url: '/print/hiprintTemplate/saveDesign',
    method: 'post',
    data: {
      templateId: templateId,
      templateJson: JSON.stringify(designData.template),
      previewImage: designData.previewImage
    }
  })
}

// 获取模板字段配置
export function getTemplateFields(businessType) {
  return request({
    url: '/print/hiprintTemplate/fields/' + businessType,
    method: 'get'
  })
}