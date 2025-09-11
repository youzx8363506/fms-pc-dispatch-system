/**
 * 统一响应数据解析工具
 * @author: Claude Code
 * @created: 2025-08-28
 * @description: 统一处理后端API响应的多种数据格式
 * @version: 1.0.0
 */

/**
 * 统一响应数据解析器
 * 支持多种后端响应数据格式，确保数据解析的兼容性
 * @param {Object} response - 后端响应对象
 * @returns {Array} 解析后的数据数组
 */
export function parseResponseData(response) {
  console.log('[responseParser] 开始解析响应数据:', response)
  
  try {
    // 格式A：直接数组格式 - response: [array]
    if (Array.isArray(response)) {
      console.log('[responseParser] 格式A - 直接数组格式，数据长度:', response.length)
      return response
    }
    
    // 格式B：标准格式 - {code: 200, data: [array]}
    if (response && response.code === 200 && Array.isArray(response.data)) {
      console.log('[responseParser] 格式B - 标准格式，数据长度:', response.data.length)
      return response.data
    }
    
    // 格式C：嵌套格式 - {code: 200, data: {code: 200, data: [array]}}
    if (response && response.code === 200 && response.data && 
        response.data.code === 200 && Array.isArray(response.data.data)) {
      console.log('[responseParser] 格式C - 嵌套格式，数据长度:', response.data.data.length)
      return response.data.data
    }
    
    // 格式D：其他嵌套结构 - {data: {data: [array]}}
    if (response && response.data && response.data.data && 
        Array.isArray(response.data.data)) {
      console.log('[responseParser] 格式D - 其他嵌套结构，数据长度:', response.data.data.length)
      return response.data.data
    }
    
    // 格式E：派工数据对象格式 - {code: 200, data: {personnelList: [], availableEquipment: [], availableTeams: []}}
    if (response && response.code === 200 && response.data && 
        typeof response.data === 'object' && !Array.isArray(response.data)) {
      console.log('[responseParser] 格式E - 派工数据对象格式')
      // 直接返回整个数据对象，让调用方处理具体的数据提取
      return response.data
    }
    
    // 格式F：成功响应但数据为空 - {code: 200, data: null/undefined}
    if (response && response.code === 200 && (response.data === null || response.data === undefined)) {
      console.log('[responseParser] 格式F - 成功响应但数据为空')
      return []
    }
    
    // 格式F：嵌套成功响应但数据为空
    if (response && response.code === 200 && response.data && 
        response.data.code === 200 && (response.data.data === null || response.data.data === undefined)) {
      console.log('[responseParser] 格式F - 嵌套成功响应但数据为空')
      return []
    }
    
    console.warn('[responseParser] 无法解析的响应数据格式:', response)
    return []
    
  } catch (error) {
    console.error('[responseParser] 数据解析异常:', error)
    return []
  }
}

/**
 * 检查响应是否成功
 * @param {Object} response - 后端响应对象
 * @returns {boolean} 是否成功
 */
export function isResponseSuccess(response) {
  // 标准格式检查
  if (response && response.code === 200) {
    return true
  }
  
  // 嵌套格式检查
  if (response && response.code === 200 && response.data && response.data.code === 200) {
    return true
  }
  
  // 直接数组格式默认为成功
  if (Array.isArray(response)) {
    return true
  }
  
  return false
}

/**
 * 获取响应错误信息
 * @param {Object} response - 后端响应对象
 * @returns {string} 错误信息
 */
export function getResponseError(response) {
  if (!response) {
    return '响应数据为空'
  }
  
  // 标准格式错误
  if (response.code && response.code !== 200) {
    return response.msg || response.message || `请求失败，错误码: ${response.code}`
  }
  
  // 嵌套格式错误
  if (response.data && response.data.code && response.data.code !== 200) {
    return response.data.msg || response.data.message || `请求失败，错误码: ${response.data.code}`
  }
  
  return '未知错误'
}

/**
 * 安全的数据解析器 - 带错误处理
 * @param {Object} response - 后端响应对象
 * @param {string} dataType - 数据类型描述（用于日志）
 * @returns {Object} 解析结果对象 {success: boolean, data: Array, error: string}
 */
export function safeParseResponseData(response, dataType = '数据') {
  try {
    if (!isResponseSuccess(response)) {
      const error = getResponseError(response)
      console.error(`[responseParser] ${dataType}请求失败:`, error)
      return {
        success: false,
        data: [],
        error: error
      }
    }
    
    const data = parseResponseData(response)
    console.log(`[responseParser] ${dataType}解析成功，获取到 ${data.length} 条记录`)
    
    return {
      success: true,
      data: data,
      error: null
    }
    
  } catch (error) {
    console.error(`[responseParser] ${dataType}解析异常:`, error)
    return {
      success: false,
      data: [],
      error: error.message || '数据解析异常'
    }
  }
}

/**
 * 验证人员数据格式
 * @param {Object} personnel - 人员数据对象
 * @returns {boolean} 是否为有效的人员数据
 */
export function validatePersonnelData(personnel) {
  return personnel && 
         (typeof personnel.personnelId !== 'undefined' || typeof personnel.userId !== 'undefined') &&
         typeof personnel.personnelName === 'string' &&
         typeof personnel.personnelCode === 'string'
}

/**
 * 验证设备数据格式
 * @param {Object} equipment - 设备数据对象
 * @returns {boolean} 是否为有效的设备数据
 */
export function validateEquipmentData(equipment) {
  return equipment && 
         typeof equipment.machineryId !== 'undefined' &&
         typeof equipment.machineryName === 'string' &&
         typeof equipment.machineryCode === 'string'
}

/**
 * 验证班组数据格式
 * @param {Object} team - 班组数据对象
 * @returns {boolean} 是否为有效的班组数据
 */
export function validateTeamData(team) {
  return team && 
         typeof team.teamId !== 'undefined' &&
         typeof team.teamName === 'string'
}