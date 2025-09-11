/**
 * 派工业务逻辑工具函数
 * 从WorkHourDispatchDialog.vue优化拆分而来，严格保护关键字段
 * @author Claude Code Assistant  
 * @date 2025-09-01
 */

/**
 * 格式化人员数据 (严格保护关键字段)
 * ⚠️ 关键原则：只添加计算字段，绝不重写原始字段
 * @param {Object} personnel 原始人员数据
 * @returns {Object} 格式化后的人员数据
 */
export function formatPersonnelData(personnel) {
  if (!personnel) return {};
  
  try {
    // 🔒 严格保护：返回完整的原始数据 + 只添加计算字段
    return {
      ...personnel,
      
      // 🔒 关键：严格保持所有后端字段不变
      // hasSchedule: 保持后端原值 - 绝不重写
      // personnelId: 保持后端原值 - 绝不重写
      // workstationId: 保持后端原值 - 绝不重写
      // attendanceDuration: 保持后端原值 - 绝不重写
      
      // ✅ 只添加显示用的计算字段
      displayName: personnel.personnelName || personnel.personnelCode || personnel.userName || '未知',
      attendanceDisplay: formatAttendanceTime(personnel.attendanceDuration),
      scheduleStatusDisplay: getScheduleStatusDisplay(personnel),
      
      // 添加验证状态，不影响原始数据
      validationErrors: validatePersonnelData(personnel),
      canDispatch: isPersonnelDispatchable(personnel)
    };
  } catch (error) {
    console.warn('[dispatchUtils] formatPersonnelData error:', error);
    // 错误时返回原始数据，确保不丢失信息
    return personnel;
  }
}

/**
 * 格式化考勤时长显示
 * @param {string} attendanceDuration 考勤时长字符串 如 "12:00:00"
 * @returns {string} 格式化的显示文本
 */
export function formatAttendanceTime(attendanceDuration) {
  if (!attendanceDuration) return '无考勤数据';
  
  // 保持原有的时间格式显示逻辑
  if (attendanceDuration === '00:00:00') return '无工时';
  
  return attendanceDuration; // 保持原始格式
}

/**
 * 获取排班状态显示文本
 * @param {Object} personnel 人员数据
 * @returns {string} 排班状态显示
 */
export function getScheduleStatusDisplay(personnel) {
  if (!personnel) return '未知';
  
  // 基于原有逻辑判断排班状态
  if (personnel.hasSchedule === true || personnel.hasSchedule === 1) {
    return personnel.scheduleDisplay || '已排班';
  }
  
  if (personnel.hasSchedule === false || personnel.hasSchedule === 0) {
    return '无排班';
  }
  
  // 兼容字符串格式
  if (personnel.scheduleDisplay) {
    return personnel.scheduleDisplay === '无排班' ? '无排班' : '已排班';
  }
  
  return '未知';
}

/**
 * 验证人员数据完整性
 * @param {Object} personnel 人员数据
 * @returns {Array} 验证错误列表
 */
export function validatePersonnelData(personnel) {
  const errors = [];
  
  if (!personnel) {
    errors.push('人员数据为空');
    return errors;
  }
  
  // 验证必要字段
  if (!personnel.personnelId && !personnel.userId) {
    errors.push('缺少人员ID');
  }
  
  if (!personnel.personnelName && !personnel.personnelCode && !personnel.userName) {
    errors.push('缺少人员姓名');
  }
  
  // 排班相关验证（保持宽松，不影响显示）
  if (personnel.hasSchedule === undefined || personnel.hasSchedule === null) {
    // 只记录警告，不阻止显示
    console.warn('[dispatchUtils] 人员排班状态字段缺失:', personnel.personnelId);
  }
  
  return errors;
}

/**
 * 判断人员是否可派工
 * @param {Object} personnel 人员数据  
 * @returns {boolean} 是否可派工
 */
export function isPersonnelDispatchable(personnel) {
  if (!personnel) return false;
  
  // 基础数据检查
  const hasBasicInfo = personnel.personnelId || personnel.userId;
  const hasName = personnel.personnelName || personnel.personnelCode || personnel.userName;
  
  // 🔒 关键：保持宽松策略，避免过度限制
  // 不强制要求排班信息，让用户和系统决定
  return hasBasicInfo && hasName;
}

/**
 * 过滤可选择的人员 (保持原有业务逻辑)
 * @param {Array} personnelList 人员列表
 * @returns {Array} 过滤后的人员列表  
 */
export function filterSelectablePersonnel(personnelList) {
  if (!Array.isArray(personnelList)) return [];
  
  // 基于原有逻辑：只选中有排班的人员
  return personnelList.filter(person => {
    if (!person) return false;
    
    // 检查是否有排班信息 (保持原有判断逻辑)
    const hasSchedule = person.scheduleDisplay && person.scheduleDisplay !== '无排班';
    return hasSchedule;
  });
}

/**
 * 批量应用派工设置 (保持完整的原有逻辑)
 * @param {Array} targetPersonnel 目标人员列表
 * @param {Object} settings 派工设置
 * @returns {Object} 处理结果
 */
export function applyBatchDispatchSettings(targetPersonnel, settings) {
  if (!Array.isArray(targetPersonnel) || !settings) {
    return { successCount: 0, failedCount: 0, errors: ['参数无效'] };
  }
  
  let successCount = 0;
  let failedCount = 0;
  const errors = [];
  
  targetPersonnel.forEach((person, index) => {
    try {
      if (!person) {
        throw new Error('人员数据为空');
      }
      
      // 🔒 保持原有逻辑：完整的派工设置处理
      // 1. 设置派工时间
      if (settings.planStartTime && settings.planEndTime) {
        person.planStartTime = settings.planStartTime;
        person.planEndTime = settings.planEndTime;
      }
      
      // 2. 设置派工数量
      if (settings.dispatchQuantity !== undefined) {
        person.dispatchQuantity = settings.dispatchQuantity;
      }
      
      // 3. 设置设备（如果指定）
      if (settings.equipmentId) {
        person.machineryId = settings.equipmentId;
      }
      
      successCount++;
      
    } catch (error) {
      console.error(`[applyBatchDispatchSettings] 处理人员 ${person?.userId || person?.personnelId} 时出错:`, error);
      errors.push(`人员${index + 1}: ${error.message}`);
      failedCount++;
    }
  });
  
  return {
    successCount,
    failedCount,
    errors,
    totalCount: targetPersonnel.length
  };
}

/**
 * 验证派工数据完整性
 * @param {Array} selectedPersonnelList 选中的人员列表
 * @param {Object} taskInfo 任务信息
 * @returns {boolean} 验证是否通过
 */
export function validateDispatchData(selectedPersonnelList, taskInfo) {
  try {
    // 基本验证
    if (!Array.isArray(selectedPersonnelList) || selectedPersonnelList.length === 0) {
      console.warn('[validateDispatchData] 未选择人员');
      return false;
    }
    
    if (!taskInfo || !taskInfo.taskId) {
      console.warn('[validateDispatchData] 任务信息不完整');
      return false;
    }
    
    // 验证每个选中人员的数据完整性
    for (const person of selectedPersonnelList) {
      if (!person.personnelId && !person.userId) {
        console.warn('[validateDispatchData] 人员ID缺失:', person);
        return false;
      }
      
      // 可选：验证派工时间（如果有设置）
      if (person.planStartTime && person.planEndTime) {
        const startTime = new Date(`2000-01-01 ${person.planStartTime}`);
        const endTime = new Date(`2000-01-01 ${person.planEndTime}`);
        if (startTime >= endTime) {
          console.warn('[validateDispatchData] 时间设置无效:', person);
          return false;
        }
      }
    }
    
    return true;
    
  } catch (error) {
    console.error('[validateDispatchData] 验证过程出错:', error);
    return false;
  }
}

/**
 * 处理派工结果数据
 * @param {Object} result API返回结果
 * @returns {Object} 处理后的结果
 */
export function processDispatchResult(result) {
  if (!result) return null;
  
  try {
    return {
      success: result.code === 200,
      message: result.msg || result.message || '操作完成',
      data: result.data,
      
      // 添加统计信息（如果有）
      statistics: {
        totalCount: result.totalCount || 0,
        successCount: result.successCount || 0,
        failedCount: result.failedCount || 0
      }
    };
  } catch (error) {
    console.error('[processDispatchResult] 处理结果时出错:', error);
    return {
      success: false,
      message: '结果处理失败',
      data: null,
      statistics: { totalCount: 0, successCount: 0, failedCount: 0 }
    };
  }
}

/**
 * 计算工时利用率
 * @param {number} totalAvailableMinutes 总可用分钟数
 * @param {number} totalDispatchedMinutes 总派工分钟数  
 * @returns {string} 利用率百分比字符串
 */
export function calculateUtilizationRate(totalAvailableMinutes, totalDispatchedMinutes) {
  if (!totalAvailableMinutes || totalAvailableMinutes <= 0) return '0%';
  
  const rate = (totalDispatchedMinutes / totalAvailableMinutes) * 100;
  return `${Math.round(rate)}%`;
}

// 导出所有派工工具函数的集合
export default {
  formatPersonnelData,
  formatAttendanceTime,
  getScheduleStatusDisplay,
  validatePersonnelData,
  isPersonnelDispatchable,
  filterSelectablePersonnel,
  applyBatchDispatchSettings,
  validateDispatchData,
  processDispatchResult,
  calculateUtilizationRate
};