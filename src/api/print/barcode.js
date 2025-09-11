import request from '@/utils/request'

// 标签打印通用接口
export function barcodePrint(data) {
  return request({
    url: '/print/barcodePrint',
    method: 'post',
    data: data
  })
}

// 物料标签打印专用接口
export function itemPrint(itemCode, printerCode, params = {}) {
  return request({
    url: '/print/itemPrint',
    method: 'post',
    params: {
      itemCode: itemCode,
      printerCode: printerCode,
      ...params
    }
  })
}

// 测试打印接口
export function testPrint(printerCode) {
  return request({
    url: '/print/testPrint',
    method: 'post',
    params: {
      printerCode: printerCode
    }
  })
}

// 获取打印服务器状态
export function getServerStatus() {
  return request({
    url: '/print/serverStatus',
    method: 'get'
  })
}

// 获取在线打印客户端列表
export function getOnlineClients() {
  return request({
    url: '/print/onlineClients',
    method: 'get'
  })
}

// hiprint打印接口
export function hiprintPrint(data) {
  console.log('=== hiprintPrint API调用 ===');
  console.log('请求URL：/print/hiprint');
  console.log('请求方法：POST');
  console.log('请求数据：', data);
  
  // 使用原生axios绕过响应拦截器获取完整错误信息
  return request({
    url: '/print/hiprint',
    method: 'post',
    data: data
  }).then(response => {
    console.log('API响应成功：', response);
    return response;
  }).catch(error => {
    console.error('=== API调用失败详细分析 ===');
    console.error('错误对象：', error);
    console.error('错误类型：', typeof error);
    
    // 由于响应拦截器的处理，我们需要检查不同的错误情况
    if (typeof error === 'string' && error === 'error') {
      console.error('这是响应拦截器返回的通用错误，说明后端返回了非200状态码');
      // 尝试直接调用原始axios来获取更多信息
      const axios = require('axios');
      return axios({
        url: process.env.VUE_APP_BASE_API + '/print/hiprint',
        method: 'post',
        data: data,
        headers: {
          'Authorization': 'Bearer ' + require('@/utils/auth').getToken(),
          'Content-Type': 'application/json'
        },
        timeout: 30000
      }).then(rawResponse => {
        console.log('原始请求成功：', rawResponse.data);
        return rawResponse.data;
      }).catch(rawError => {
        console.error('原始请求也失败：', rawError);
        console.error('状态码：', rawError.response?.status);
        console.error('状态文本：', rawError.response?.statusText);
        console.error('响应数据：', rawError.response?.data);
        throw rawError;
      });
    }
    
    throw error;
  });
}

// 兼容旧的printBarcode函数名
export function printBarcode(params) {
  return barcodePrint(params)
}