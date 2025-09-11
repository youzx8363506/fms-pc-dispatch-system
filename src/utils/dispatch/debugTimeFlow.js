/**
 * 调试时间数据流的工具
 * 用于分析为什么时间更新不能传递到最终提交数据
 */

export function debugTimeFlow(componentName, methodName, data) {
  const timestamp = new Date().toISOString().substring(11, 19);
  const prefix = `[${timestamp}] [${componentName}.${methodName}]`;
  
  // 根据不同的方法输出不同的信息
  switch(methodName) {
    case 'handleStartTimeChange':
    case 'handleEndTimeChange':
      console.log(`${prefix} 时间选择器变化:`, {
        value: data.value,
        personnel: data.personnel ? {
          name: data.personnel.personnelName,
          planStartTime: data.personnel.planStartTime,
          planEndTime: data.personnel.planEndTime
        } : null
      });
      break;
      
    case 'handleDispatchInfoDirectUpdate':
      console.log(`${prefix} 更新dispatchInfo:`, {
        dispatchInfo: data.dispatchInfo,
        personnel_before: data.personnel ? {
          name: data.personnel.personnelName,
          planStartTime: data.personnel.planStartTime,
          planEndTime: data.personnel.planEndTime
        } : null
      });
      break;
      
    case 'handleTimeChange':
      console.log(`${prefix} 时间变化事件:`, {
        type: data.type,
        value: data.value,
        fullDateTime: data.fullDateTime,
        personnel: data.personnel ? {
          name: data.personnel.personnelName,
          planStartTime: data.personnel.planStartTime,
          planEndTime: data.personnel.planEndTime
        } : null
      });
      break;
      
    case 'handleConfirm':
      console.log(`${prefix} 提交前数据检查:`, {
        selectedCount: data.selectedCount,
        personnel: data.personnel ? data.personnel.map(p => ({
          name: p.personnelName || p.nickName,
          planStartTime: p.planStartTime,
          planEndTime: p.planEndTime,
          dispatchQuantity: p.dispatchQuantity
        })) : []
      });
      break;
      
    default:
      console.log(`${prefix}`, data);
  }
}

// 创建一个全局调试开关
window.DEBUG_TIME_FLOW = true;

export function isDebugEnabled() {
  return window.DEBUG_TIME_FLOW === true;
}