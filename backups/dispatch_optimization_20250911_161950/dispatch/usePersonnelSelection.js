// usePersonnelSelection.js - 人员选择管理相关的逻辑

import Vue from 'vue'

export function usePersonnelSelection() {
  
  // 使用Vue.observable创建响应式状态
  const state = Vue.observable({
    internalSelection: [], // 内部选择列表
    selectedPersonnelIds: [], // 选中人员ID列表
    batchStatistics: {
      totalPersonnel: 0,
      totalAvailableHours: 0,
      totalDispatchedHours: 0,
      avgEfficiency: 0
    }
  })

  /**
   * 检查人员是否可选择
   * @param {Object} row - 人员行数据  
   * @returns {boolean} 是否可选择
   */
  const checkSelectable = (row) => {
    // 已派工的人员不可选
    return !row.dispatchId && row.hasSchedule && getAvailableWorkHoursNumeric(row) > 0
  }

  /**
   * 获取可用工时数值(分钟)
   * @param {Object} personnel - 人员数据
   * @returns {number} 可用工时分钟数
   */
  const getAvailableWorkHoursNumeric = (personnel) => {
    if (!personnel.availableWorkHours) return 0
    
    const timeParts = personnel.availableWorkHours.split(':')
    if (timeParts.length !== 3) return 0
    
    const hours = parseInt(timeParts[0], 10) || 0
    const minutes = parseInt(timeParts[1], 10) || 0
    const seconds = parseInt(timeParts[2], 10) || 0
    
    return hours * 60 + minutes + Math.floor(seconds / 60)
  }

  /**
   * 全选操作
   * @param {Array} personnelList - 人员列表
   * @param {Object} tableRef - 表格引用
   */
  const selectAll = (personnelList, tableRef) => {
    const selectableRows = personnelList.filter(row => checkSelectable(row))
    
    // 清除当前选择
    tableRef.clearSelection()
    
    // 选中所有可选择的行
    selectableRows.forEach(row => {
      tableRef.toggleRowSelection(row, true)
    })
  }

  /**
   * 反选操作
   * @param {Array} personnelList - 人员列表
   * @param {Object} tableRef - 表格引用
   */
  const invertSelection = (personnelList, tableRef) => {
    const currentSelection = tableRef.selection || []
    const currentIds = new Set(currentSelection.map(p => p.personnelId))
    
    // 清除当前选择
    tableRef.clearSelection()
    
    // 选中之前未选中且可选择的人员
    personnelList.forEach(personnel => {
      if (!currentIds.has(personnel.personnelId) && checkSelectable(personnel)) {
        tableRef.toggleRowSelection(personnel, true)
      }
    })
  }

  /**
   * 清除选择
   * @param {Object} tableRef - 表格引用
   */
  const clearSelection = (tableRef) => {
    tableRef.clearSelection()
    Vue.set(state, 'internalSelection', [])
    Vue.set(state, 'selectedPersonnelIds', [])
    resetBatchStatistics()
  }

  /**
   * 根据条件选择人员
   * @param {string} condition - 选择条件
   * @param {Array} personnelList - 人员列表
   * @param {Object} tableRef - 表格引用
   */
  const selectByCondition = (condition, personnelList, tableRef) => {
    clearSelection(tableRef)
    
    const targetPersonnel = personnelList.filter(personnel => {
      if (!checkSelectable(personnel)) return false
      
      switch(condition) {
        case 'available':
          return personnel.status === 'available'
        case 'high-efficiency':
          return (personnel.efficiency || 0) >= 90
        case 'experienced':
          return (personnel.experience || 0) >= 5
        case 'skilled':
          return personnel.skillLevel >= 3
        default:
          return false
      }
    })
    
    // 选中符合条件的人员
    targetPersonnel.forEach(personnel => {
      tableRef.toggleRowSelection(personnel, true)
    })
  }

  /**
   * 处理选择变化
   * @param {Array} selection - 选择的人员列表
   * @param {Function} emit - 事件发射函数
   */
  const handleSelectionChange = (selection, emit) => {
    // 更新内部状态
    Vue.set(state, 'internalSelection', selection)
    Vue.set(state, 'selectedPersonnelIds', selection.map(item => item.personnelId))
    
    // 触发事件
    emit('personnel-selection-change', selection)
    emit('selection-change', selection) // 保留原事件以兼容
    
    // 发送批量选择统计事件
    emit('batch-selection-change', {
      count: selection.length,
      ids: state.selectedPersonnelIds,
      personnel: selection
    })
    
    // 更新批量统计
    updateBatchStatistics(selection)
  }

  /**
   * 处理卡片选择变化
   * @param {Object} personnel - 人员对象
   * @param {boolean} selected - 是否选中
   * @param {Function} isPersonnelSelected - 检查人员是否已选中的函数
   * @param {Function} emit - 事件发射函数
   */
  const handleCardSelectionChange = (personnel, selected, isPersonnelSelected, emit) => {
    if (selected) {
      // 添加到选择列表
      if (!isPersonnelSelected(personnel)) {
        state.internalSelection.push(personnel)
        state.selectedPersonnelIds.push(personnel.personnelId)
      }
    } else {
      // 从选择列表移除
      const index = state.internalSelection.findIndex(p => p.personnelId === personnel.personnelId)
      if (index > -1) {
        state.internalSelection.splice(index, 1)
        const idIndex = state.selectedPersonnelIds.indexOf(personnel.personnelId)
        if (idIndex > -1) {
          state.selectedPersonnelIds.splice(idIndex, 1)
        }
      }
    }
    
    // 发送选择变化事件
    emit('personnel-selection-change', state.internalSelection)
    emit('selection-change', state.internalSelection)
    
    // 更新批量统计
    updateBatchStatistics(state.internalSelection)
  }

  /**
   * 处理行选择变化
   * @param {Object} data - 选择数据
   * @param {Function} emit - 事件发射函数
   */
  const handleRowSelectionChange = (data, emit) => {
    emit('row-selection-change', data)
  }

  /**
   * 更新批量统计信息
   * @param {Array} selection - 选择的人员列表
   */
  const updateBatchStatistics = (selection) => {
    const stats = {
      totalPersonnel: selection.length,
      totalAvailableHours: 0,
      totalDispatchedHours: 0,
      avgEfficiency: 0
    }
    
    if (selection.length > 0) {
      stats.avgEfficiency = (stats.avgEfficiency / selection.length).toFixed(1)
    }
    
    // 更新响应式统计数据
    Vue.set(state, 'batchStatistics', { ...stats })
  }

  /**
   * 重置批量统计信息
   */
  const resetBatchStatistics = () => {
    Vue.set(state, 'batchStatistics', {
      totalPersonnel: 0,
      totalAvailableHours: 0,
      totalDispatchedHours: 0,
      avgEfficiency: 0
    })
  }
  
  /**
   * 安全清理所有状态（用于组件销毁时）
   * 不操作DOM元素，只重置内部状态
   */
  const safeCleanup = () => {
    Vue.set(state, 'internalSelection', [])
    Vue.set(state, 'selectedPersonnelIds', [])
    resetBatchStatistics()
  }


  /**
   * 检查人员是否被选中
   * @param {Object} personnel - 人员对象
   * @returns {boolean} 是否被选中
   */
  const isPersonnelSelected = (personnel) => {
    return state.selectedPersonnelIds.includes(personnel.personnelId)
  }


  /**
   * 批量应用派工信息
   * @param {Object} batchDispatchInfo - 批量派工信息
   * @param {Function} applyCallback - 应用回调函数
   */
  const applyBatchDispatchInfo = (batchDispatchInfo, applyCallback) => {
    if (state.internalSelection.length === 0) {
      return
    }
    
    // 为每个选中的人员应用派工信息
    state.internalSelection.forEach(personnel => {
      if (applyCallback) {
        applyCallback(personnel, { ...batchDispatchInfo })
      }
    })
  }

  return {
    // 响应式状态
    get internalSelection() { return state.internalSelection },
    get selectedPersonnelIds() { return state.selectedPersonnelIds },
    get batchStatistics() { return state.batchStatistics },
    
    // 选择管理方法
    checkSelectable,
    selectAll,
    invertSelection,
    clearSelection,
    selectByCondition,
    getAvailableWorkHoursNumeric,
    
    // 选择状态管理
    handleSelectionChange,
    handlePersonnelSelectionChange: handleSelectionChange, // 添加别名以保持兼容性
    handleCardSelectionChange,
    handleRowSelectionChange,
    isPersonnelSelected,
    
    // 统计管理
    updateBatchStatistics,
    resetBatchStatistics,
    safeCleanup,
    
    // 批量操作
    applyBatchDispatchInfo,
    
    // 计算属性方法
    getSelectionSummary: () => ({
      count: state.internalSelection.length,
      totalAvailableHours: state.batchStatistics.totalAvailableHours,
      totalDispatchedHours: state.batchStatistics.totalDispatchedHours,
      avgEfficiency: state.batchStatistics.avgEfficiency,
      hasSelection: state.internalSelection.length > 0
    })
  }
}