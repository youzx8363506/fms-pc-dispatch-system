/**
 * 批量应用处理逻辑Composable Hook
 * 从WorkHourDispatchDialog.vue提取的handleBatchApply方法逻辑
 * @author Claude Code Assistant  
 * @date 2025-09-02
 * @version 1.0.0
 */

import { calculateStandardHours } from '@/utils/dispatch/timeUtils'
import { createForceUpdateKey } from '@/utils/dispatch/batchUtils'

/**
 * 批量应用处理Hook
 * @returns {Object} 批量应用相关方法
 */

// 调试开关 - 设为 false 关闭所有调试日志
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

export function useBatchApplyHandler() {

  /**
   * 应用批量设置到选中人员
   * @param {Object} batchData - 批量数据 {selectedPersonnel, settings}
   * @param {Vue} vueContext - Vue组件实例上下文
   * @returns {Object} 处理结果 {successCount, failedCount}
   */
  const applyBatchSettings = (batchData, vueContext) => {
    const { selectedPersonnel, settings } = batchData
    
    // 记录成功和失败的数量
    let successCount = 0
    let failedCount = 0
    
    // 对每个选中的人员，复用单个派工的逻辑
    selectedPersonnel.forEach(person => {
      try {
        // 找到人员在完整列表中的实际对象
        const targetPerson = vueContext.filteredPersonnelList.find(p => 
          (p.userId || p.personnelId) === (person.userId || person.personnelId)
        )
        
        if (!targetPerson) {
          debugWarn(`[批量设置] 未找到人员: ${person.userId || person.personnelId}`)
          failedCount++
          return
        }
        
        // 1. 设置派工时间（设置到dispatchInfo对象中，与WorkHourEditCell一致）
        if (!targetPerson.dispatchInfo) {
          vueContext.$set(targetPerson, 'dispatchInfo', {})
        }
        // 提取时间部分（HH:mm:ss格式）
        const startTimeOnly = settings.planStartTime.split(' ')[1] || settings.planStartTime
        const endTimeOnly = settings.planEndTime.split(' ')[1] || settings.planEndTime
        
        vueContext.$set(targetPerson.dispatchInfo, 'startTime', startTimeOnly)
        vueContext.$set(targetPerson.dispatchInfo, 'endTime', endTimeOnly)
        
        // 2. 设置派工数量（使用Vue.set确保响应式更新）
        vueContext.$set(targetPerson, 'dispatchQuantity', settings.dispatchQuantity)
        
        // 3. 设置设备（如果指定）
        if (settings.equipmentId) {
          vueContext.$set(targetPerson, 'machineryId', settings.equipmentId)
        }
        
        // 4. 计算工时 - 使用timeUtils中的calculateStandardHours计算标准工时
        const standardHours = calculateStandardHours(settings.planStartTime, settings.planEndTime)
        
        // 5. 调用现有的工时计算逻辑 - 传递计算好的工时字符串
        vueContext.handleWorkHourChange(targetPerson.userId || targetPerson.personnelId, standardHours)
        
        // 6. 如果设置了设备，触发设备变更逻辑（复用单个派工的设备处理）
        if (settings.equipmentId && vueContext.handleEquipmentChange) {
          vueContext.handleEquipmentChange({
            personnel: targetPerson,
            machineryId: settings.equipmentId,
            taskInfo: vueContext.taskInfo
          })
        }
        
        // 7. 触发数据更新（确保界面响应）
        vueContext.$set(vueContext.filteredPersonnelList, 
          vueContext.filteredPersonnelList.findIndex(p => 
            (p.userId || p.personnelId) === (targetPerson.userId || targetPerson.personnelId)
          ),
          targetPerson
        )
        
        successCount++
        
      } catch (error) {
        debugError(`[批量设置] 处理人员 ${person.userId} 时出错:`, error)
        failedCount++
      }
    })
    
    return { successCount, failedCount }
  }

  /**
   * 保存BatchSettingPanel的设置状态
   * @param {Vue} batchPanel - BatchSettingPanel组件引用
   * @returns {Object|null} 保存的设置状态
   */
  const saveBatchPanelState = (batchPanel) => {
    return batchPanel ? JSON.parse(JSON.stringify(batchPanel.batchSettings)) : null
  }

  /**
   * 恢复BatchSettingPanel的设置状态
   * @param {Object} savedBatchSettings - 保存的设置状态
   * @param {Vue} batchPanel - BatchSettingPanel组件引用
   */
  const restoreBatchPanelState = (savedBatchSettings, batchPanel) => {
    if (savedBatchSettings && batchPanel) {
      // 检查设置是否被意外清空
      const currentSettings = batchPanel.batchSettings
      if (!currentSettings.planStartTime || !currentSettings.planEndTime || currentSettings.dispatchQuantity === 0) {
        debugWarn('[BatchApplyHandler] 检测到BatchSettingPanel设置被清空，正在恢复...')
        batchPanel.batchSettings = savedBatchSettings
        batchPanel.$forceUpdate()
      }
    }
  }

  /**
   * 同步BatchSettingPanel的选择状态到主表格
   * @param {Vue} batchPanel - BatchSettingPanel组件引用
   * @param {Vue} vueContext - Vue组件实例上下文
   */
  const synchronizeSelectionState = (batchPanel, vueContext) => {
    if (batchPanel && batchPanel.selectedPersonnelIds && batchPanel.selectedPersonnelIds.length > 0) {
      // 根据ID找到对应的人员对象
      const selectedPersonnelObjects = vueContext.filteredPersonnelList.filter(person => 
        batchPanel.selectedPersonnelIds.includes(person.userId || person.personnelId)
      )
      
      // 更新主对话框的选择状态
      vueContext.selectedPersonnelList = selectedPersonnelObjects
      
      // 同步到PersonnelTable的选择状态
      vueContext.$refs.personnelTable && vueContext.$refs.personnelTable.updateSelection && 
        vueContext.$refs.personnelTable.updateSelection(selectedPersonnelObjects)
      
      debugLog('🎯 [批量操作] 已同步选择状态到主表格:', {
        selectedIds: batchPanel.selectedPersonnelIds,
        selectedPersonnel: selectedPersonnelObjects.length
      })
    }
  }

  /**
   * 显示批量应用操作结果
   * @param {number} successCount - 成功数量
   * @param {number} failedCount - 失败数量
   * @param {Vue} vueContext - Vue组件实例上下文
   */
  const showApplyResult = (successCount, failedCount, vueContext) => {
    if (failedCount === 0) {
      vueContext.$message.success(`成功为 ${successCount} 名人员设置派工信息`)
    } else {
      vueContext.$message.warning(`成功: ${successCount} 人，失败: ${failedCount} 人`)
    }
  }

  /**
   * 执行完整的批量应用流程
   * @param {Object} batchData - 批量数据
   * @param {Vue} vueContext - Vue组件实例上下文
   */
  const executeBatchApply = (batchData, vueContext) => {
    // 🔒 关键修复：在处理前保存BatchSettingPanel的状态
    const batchPanel = vueContext.$refs.batchSettingPanel
    const savedBatchSettings = saveBatchPanelState(batchPanel)
    
    // 执行批量设置应用
    const { successCount, failedCount } = applyBatchSettings(batchData, vueContext)
    
    // 🔒 关键修复：强制恢复BatchSettingPanel的设置状态和同步选择状态
    vueContext.$nextTick(() => {
      restoreBatchPanelState(savedBatchSettings, batchPanel)
      synchronizeSelectionState(batchPanel, vueContext)
    })
    
    // 🔧 修复：更新强制刷新key，确保表格数量等字段正确显示
    vueContext.quickSettingsUpdateKey = createForceUpdateKey()
    
    // 显示操作结果
    showApplyResult(successCount, failedCount, vueContext)
  }

  // 返回公开的方法
  return {
    applyBatchSettings,
    saveBatchPanelState,
    restoreBatchPanelState,
    synchronizeSelectionState,
    showApplyResult,
    executeBatchApply
  }
}