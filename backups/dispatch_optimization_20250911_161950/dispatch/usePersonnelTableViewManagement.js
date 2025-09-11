/**
 * 人员表格视图管理Composable
 * @author: Claude Code Assistant
 * @created: 2025-09-01
 * @description: 统一处理PersonnelTable组件的视图管理功能
 * 
 * 主要功能:
 * - 表格高度计算
 * - 视图模式切换
 * - 位置信息解析
 * - 排班信息解析  
 * - 人员选择操作
 * 
 * @version: v1.0
 */


// 调试开关 - 设为 false 关闭所有调试日志
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

export function usePersonnelTableViewManagement() {

  /**
   * 计算表格高度
   * @param {Object} context 组件上下文
   * @returns {Number} 表格高度
   */
  const calculateTableHeight = (context) => {
    const { viewManagement, defaultHeight } = context
    
    try {
      if (viewManagement?.calculateTableHeight) {
        return viewManagement.calculateTableHeight()
      }
      
      // Fallback逻辑：基于窗口高度计算
      const windowHeight = window.innerHeight
      const headerHeight = 120 // 估算的头部高度
      const toolbarHeight = 60 // 工具栏高度
      const paddingHeight = 40 // 其他边距
      
      const calculatedHeight = windowHeight - headerHeight - toolbarHeight - paddingHeight
      return Math.max(calculatedHeight, defaultHeight || 400)
    } catch (error) {
      debugError('[usePersonnelTableViewManagement] 计算表格高度失败:', error)
      return defaultHeight || 400
    }
  }

  /**
   * 处理视图模式变化
   * @param {String} mode 视图模式 ('table' | 'card')
   * @param {Object} context 组件上下文
   */
  const handleViewModeChange = (mode, context) => {
    const { viewManagement, $emit } = context
    
    try {
      if (viewManagement?.handleViewModeChange) {
        viewManagement.handleViewModeChange(mode)
      }
      
      // 发射模式变化事件
      $emit('view-mode-change', mode)
      
      debugLog(`[usePersonnelTableViewManagement] 视图模式已切换到: ${mode}`)
    } catch (error) {
      debugError('[usePersonnelTableViewManagement] 处理视图模式变化失败:', error)
    }
  }

  /**
   * 解析位置信息
   * @param {String} positionInfo 位置信息字符串
   * @param {Object} context 组件上下文
   * @returns {Object} 解析后的位置信息
   */
  const parsePositionInfo = (positionInfo, context) => {
    const { viewManagement } = context
    
    try {
      if (viewManagement?.parsePositionInfo) {
        return viewManagement.parsePositionInfo(positionInfo)
      }
      
      // Fallback逻辑：基础位置信息解析
      if (!positionInfo || typeof positionInfo !== 'string') {
        return {
          department: '',
          workstation: '',
          position: ''
        }
      }
      
      // 假设格式为 "部门|工位|岗位"
      const parts = positionInfo.split('|')
      return {
        department: parts[0] || '',
        workstation: parts[1] || '',
        position: parts[2] || '',
        raw: positionInfo
      }
    } catch (error) {
      debugError('[usePersonnelTableViewManagement] 解析位置信息失败:', error)
      return {
        department: '',
        workstation: '',
        position: '',
        raw: positionInfo
      }
    }
  }

  /**
   * 解析排班信息
   * @param {String} scheduleInfo 排班信息字符串
   * @param {Object} context 组件上下文
   * @returns {Object} 解析后的排班信息
   */
  const parseScheduleInfo = (scheduleInfo, context) => {
    const { viewManagement } = context
    
    try {
      if (viewManagement?.parseScheduleInfo) {
        return viewManagement.parseScheduleInfo(scheduleInfo)
      }
      
      // Fallback逻辑：基础排班信息解析
      if (!scheduleInfo || typeof scheduleInfo !== 'string') {
        return {
          shift: '',
          startTime: '',
          endTime: '',
          duration: ''
        }
      }
      
      // 假设格式为 "班次|开始时间|结束时间"
      const parts = scheduleInfo.split('|')
      return {
        shift: parts[0] || '',
        startTime: parts[1] || '',
        endTime: parts[2] || '',
        duration: parts[3] || '',
        raw: scheduleInfo
      }
    } catch (error) {
      debugError('[usePersonnelTableViewManagement] 解析排班信息失败:', error)
      return {
        shift: '',
        startTime: '',
        endTime: '',
        duration: '',
        raw: scheduleInfo
      }
    }
  }

  /**
   * 全选操作
   * @param {Array} personnelList 人员列表
   * @param {Object} context 组件上下文
   */
  const selectAll = (personnelList, context) => {
    const { personnelSelection, $refs } = context
    
    try {
      if (personnelSelection?.selectAll) {
        const tableRef = $refs?.personnelTableView?.$refs?.personnelTable
        personnelSelection.selectAll(personnelList, tableRef)
      } else {
        debugWarn('[usePersonnelTableViewManagement] personnelSelection不可用，无法执行全选')
      }
    } catch (error) {
      debugError('[usePersonnelTableViewManagement] 全选操作失败:', error)
    }
  }

  /**
   * 反选操作
   * @param {Array} personnelList 人员列表
   * @param {Object} context 组件上下文
   */
  const invertSelection = (personnelList, context) => {
    const { personnelSelection, $refs } = context
    
    try {
      if (personnelSelection?.invertSelection) {
        const tableRef = $refs?.personnelTableView?.$refs?.personnelTable
        personnelSelection.invertSelection(personnelList, tableRef)
      } else {
        debugWarn('[usePersonnelTableViewManagement] personnelSelection不可用，无法执行反选')
      }
    } catch (error) {
      debugError('[usePersonnelTableViewManagement] 反选操作失败:', error)
    }
  }

  /**
   * 清空选择
   * @param {Object} context 组件上下文
   */
  const clearSelection = (context) => {
    const { personnelSelection, $refs } = context
    
    try {
      if (personnelSelection?.clearSelection) {
        const tableRef = $refs?.personnelTableView?.$refs?.personnelTable
        personnelSelection.clearSelection(tableRef)
      } else {
        debugWarn('[usePersonnelTableViewManagement] personnelSelection不可用，无法清空选择')
      }
    } catch (error) {
      debugError('[usePersonnelTableViewManagement] 清空选择失败:', error)
    }
  }

  /**
   * 条件选择
   * @param {String} condition 选择条件
   * @param {Array} personnelList 人员列表
   * @param {Object} context 组件上下文
   */
  const selectByCondition = (condition, personnelList, context) => {
    const { personnelSelection, $refs } = context
    
    try {
      if (personnelSelection?.selectByCondition) {
        const tableRef = $refs?.personnelTableView?.$refs?.personnelTable
        personnelSelection.selectByCondition(condition, personnelList, tableRef)
      } else {
        debugWarn('[usePersonnelTableViewManagement] personnelSelection不可用，无法执行条件选择')
      }
    } catch (error) {
      debugError('[usePersonnelTableViewManagement] 条件选择失败:', error)
    }
  }

  /**
   * 同步本地选择状态
   * @param {Object} context 组件上下文
   */
  const syncLocalSelectionState = (context) => {
    const { personnelSelection } = context
    
    try {
      if (personnelSelection) {
        // 同步本地状态
        context.internalSelection = personnelSelection.internalSelection || []
        context.selectedPersonnelIds = personnelSelection.selectedPersonnelIds || []
      }
    } catch (error) {
      debugError('[usePersonnelTableViewManagement] 同步本地选择状态失败:', error)
    }
  }

  /**
   * 获取视图配置
   * @param {String} viewMode 视图模式
   * @returns {Object} 视图配置
   */
  const getViewConfig = (viewMode) => {
    const configs = {
      table: {
        enableVirtualScroll: true,
        itemHeight: 54,
        showSelection: true,
        showPagination: true
      },
      card: {
        enableVirtualScroll: false,
        cardHeight: 200,
        cardsPerRow: 4,
        showSelection: true,
        showPagination: false
      }
    }
    
    return configs[viewMode] || configs.table
  }

  /**
   * 响应式更新视图
   * @param {Object} context 组件上下文
   */
  const updateView = (context) => {
    const { $forceUpdate, $nextTick } = context
    
    try {
      if ($nextTick && $forceUpdate) {
        $nextTick(() => {
          $forceUpdate()
        })
      }
    } catch (error) {
      debugError('[usePersonnelTableViewManagement] 响应式更新视图失败:', error)
    }
  }

  /**
   * 创建完整的视图管理器
   * @param {Object} context 组件上下文
   * @returns {Object} 视图管理器对象
   */
  const createViewManager = (context) => {
    return {
      calculateTableHeight: () => calculateTableHeight(context),
      handleViewModeChange: (mode) => handleViewModeChange(mode, context),
      parsePositionInfo: (positionInfo) => parsePositionInfo(positionInfo, context),
      parseScheduleInfo: (scheduleInfo) => parseScheduleInfo(scheduleInfo, context),
      selectAll: (personnelList) => selectAll(personnelList, context),
      invertSelection: (personnelList) => invertSelection(personnelList, context),
      clearSelection: () => clearSelection(context),
      selectByCondition: (condition, personnelList) => selectByCondition(condition, personnelList, context),
      syncLocalSelectionState: () => syncLocalSelectionState(context),
      getViewConfig: getViewConfig,
      updateView: () => updateView(context)
    }
  }

  /**
   * 验证视图管理器配置
   * @param {Object} context 组件上下文
   * @returns {Object} 验证结果
   */
  const validateViewManager = (context) => {
    const validation = {
      valid: true,
      errors: [],
      warnings: []
    }

    // 检查必要的上下文
    const requiredContext = ['$emit']
    const optionalContext = ['viewManagement', 'personnelSelection', '$refs', '$forceUpdate', '$nextTick']

    requiredContext.forEach(key => {
      if (!context[key]) {
        validation.errors.push(`缺少必要的上下文: ${key}`)
        validation.valid = false
      }
    })

    optionalContext.forEach(key => {
      if (!context[key]) {
        validation.warnings.push(`缺少可选上下文: ${key}`)
      }
    })

    return validation
  }

  return {
    // 核心视图管理方法
    calculateTableHeight,
    handleViewModeChange,
    parsePositionInfo,
    parseScheduleInfo,
    selectAll,
    invertSelection,
    clearSelection,
    selectByCondition,
    syncLocalSelectionState,
    getViewConfig,
    updateView,
    
    // 工厂方法
    createViewManager,
    
    // 工具方法
    validateViewManager
  }
}