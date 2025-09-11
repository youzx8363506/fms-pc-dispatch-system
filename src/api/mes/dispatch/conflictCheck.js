import request from '@/utils/request'

/**
 * 派工时间冲突检测API
 */

/**
 * 检测派工时间冲突
 * @param {Object} data 冲突检测请求参数
 * @param {Number} data.personnelId - 人员ID
 * @param {Number} data.taskId - 任务ID
 * @param {String} data.machineryId - 设备ID（空字符串表示手工作业）
 * @param {String} data.planStartTime - 计划开始时间
 * @param {String} data.planEndTime - 计划结束时间
 * @param {Number} data.excludeDispatchId - 排除的派工ID（更新场景）
 * @returns {Promise} 冲突检测结果
 */
export function checkTimeConflict(data) {
  return request({
    url: '/mes/dispatch/personnel/check-conflict',
    method: 'post',
    data: data
  })
}

/**
 * 批量检测派工时间冲突
 * @param {Array} dispatches 多个派工的时间数据
 * @returns {Promise} 批量冲突检测结果
 */
export function batchCheckConflicts(dispatches) {
  const promises = dispatches.map(dispatch => checkTimeConflict(dispatch))
  return Promise.all(promises)
}

/**
 * 格式化冲突检测结果为用户友好的消息
 * @param {Object} result 冲突检测结果
 * @returns {Object} 格式化后的消息对象
 */
export function formatConflictMessage(result) {
  if (!result || !result.hasConflict) {
    return {
      type: 'success',
      title: '无时间冲突',
      message: '选定的时间段可以安排派工'
    }
  }

  const conflicts = result.conflicts || []
  const conflictCount = result.conflictCount || conflicts.length

  // 构建冲突详情消息
  let details = []
  conflicts.forEach((conflict, index) => {
    const overlapInfo = conflict.overlapDetails
    details.push({
      index: index + 1,
      personnel: `${conflict.personnelName}(ID:${conflict.personnelId})`,
      task: `${conflict.taskName}(ID:${conflict.taskId})`,
      equipment: conflict.machineryName || '手工作业',
      time: `${conflict.planStartTime} ~ ${conflict.planEndTime}`,
      overlapType: overlapInfo ? overlapInfo.overlapType : '',
      overlapDuration: overlapInfo ? `${overlapInfo.overlapDuration}分钟` : ''
    })
  })

  // 获取建议
  const suggestions = result.suggestions || []

  return {
    type: 'error',
    title: `发现${conflictCount}个时间冲突`,
    message: '无法在选定时间段安排派工',
    details: details,
    suggestions: suggestions
  }
}

/**
 * 显示冲突检测对话框
 * @param {Object} result 冲突检测结果
 * @param {Object} vm Vue实例
 */
export function showConflictDialog(result, vm) {
  const formatted = formatConflictMessage(result)
  
  if (formatted.type === 'success') {
    vm.$message.success(formatted.message)
    return true
  }

  // 构建详细的冲突信息HTML
  let detailsHtml = '<div class="conflict-details">'
  detailsHtml += '<h4>冲突详情：</h4>'
  
  formatted.details.forEach(detail => {
    detailsHtml += `
      <div class="conflict-item">
        <p><strong>冲突${detail.index}：</strong></p>
        <ul>
          <li>人员：${detail.personnel}</li>
          <li>任务：${detail.task}</li>
          <li>设备：${detail.equipment}</li>
          <li>时间：${detail.time}</li>
          ${detail.overlapType ? `<li>重叠类型：${detail.overlapType}</li>` : ''}
          ${detail.overlapDuration ? `<li>重叠时长：${detail.overlapDuration}</li>` : ''}
        </ul>
      </div>
    `
  })
  
  if (formatted.suggestions && formatted.suggestions.length > 0) {
    detailsHtml += '<h4>优化建议：</h4><ul>'
    formatted.suggestions.forEach(suggestion => {
      detailsHtml += `<li>${suggestion}</li>`
    })
    detailsHtml += '</ul>'
  }
  
  detailsHtml += '</div>'

  // 显示详细的冲突对话框
  vm.$alert(detailsHtml, formatted.title, {
    dangerouslyUseHTMLString: true,
    confirmButtonText: '确定',
    type: 'warning',
    customClass: 'conflict-dialog'
  })

  return false
}

/**
 * 快速冲突检测（用于实时验证）
 * @param {Object} params 检测参数
 * @returns {Promise<Boolean>} 是否有冲突
 */
export async function quickConflictCheck(params) {
  try {
    const response = await checkTimeConflict(params)
    if (response.code === 200) {
      return response.data.hasConflict
    }
    return false
  } catch (error) {
    console.error('快速冲突检测失败:', error)
    return false
  }
}