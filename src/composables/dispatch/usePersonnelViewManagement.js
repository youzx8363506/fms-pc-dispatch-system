// usePersonnelViewManagement.js - 人员视图管理相关的逻辑

import Vue from 'vue'


// 调试开关 - 设为 false 关闭所有调试日志
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

export function usePersonnelViewManagement() {
  
  // 使用Vue.observable创建响应式状态
  const state = Vue.observable({
    viewMode: 'table',           // 当前视图模式: 'table' | 'card'
    tableHeight: 400,            // 表格高度
    enableVirtualScroll: false,   // 是否启用虚拟滚动
    itemHeight: 50,              // 行高度
    keyField: 'personnelId',     // 主键字段
    isLoadingMore: false,        // 是否正在加载更多
    hasMoreData: false,          // 是否有更多数据
    loading: false,              // 加载状态
    quickSettingsUpdateKey: 0,   // 快捷设置更新键
    keyboardListeners: []        // 键盘事件监听器
  })

  /**
   * 计算表格高度
   * @param {Object} refs - Vue组件refs
   * @param {Function} emitCallback - 事件回调函数
   */
  const calculateTableHeight = (refs, emitCallback) => {
    Vue.nextTick(() => {
      // 为表格和卡片视图计算合适的高度
      const availableHeight = state.tableHeight || 400
      
      // 如果是表格视图，确保表格正确布局
      if (state.viewMode === 'table' && refs.personnelTableView && refs.personnelTableView.$refs.personnelTable) {
        refs.personnelTableView.$refs.personnelTable.doLayout()
      }
      
      // 触发高度更新事件
      if (emitCallback) {
        emitCallback('table-height-calculated', availableHeight)
      }
    })
  }

  /**
   * 视图模式变化处理
   * @param {string} mode - 视图模式 'table' | 'card'
   * @param {Object} refs - Vue组件refs
   */
  const handleViewModeChange = (mode, refs) => {
    // 防御性编程：确保mode参数有效
    if (!mode || !['table', 'card'].includes(mode)) {
      debugWarn('[usePersonnelViewManagement] handleViewModeChange: 无效的模式参数:', mode)
      return
    }
    
    Vue.set(state, 'viewMode', mode)
    
    // 触发后续处理逻辑
    Vue.nextTick(() => {
      if (mode === 'card') {
        initCardView(refs)
      } else {
        initTableView(refs)
      }
    })
  }

  /**
   * 初始化卡片视图
   * @param {Object} refs - Vue组件refs
   */
  const initCardView = (refs) => {
    // 防御性编程：确保refs存在
    if (!refs) {
      debugWarn('[usePersonnelViewManagement] initCardView: refs参数未提供')
      return
    }
    
    // 卡片视图初始化逻辑
    if (refs.cardContainer) {
      // 刷新卡片容器高度
      calculateTableHeight(refs)
    } else {
      debugWarn('[usePersonnelViewManagement] cardContainer ref不存在，跳过卡片视图初始化')
      // 即使cardContainer不存在，仍然尝试计算高度（使用默认值）
      calculateTableHeight(refs)
    }
  }

  /**
   * 初始化表格视图
   * @param {Object} refs - Vue组件refs
   */
  const initTableView = (refs) => {
    // 防御性编程：确保refs存在
    if (!refs) {
      debugWarn('[usePersonnelViewManagement] initTableView: refs参数未提供')
      return
    }
    
    // 表格视图初始化逻辑
    Vue.nextTick(() => {
      if (refs.personnelTableView && refs.personnelTableView.$refs && refs.personnelTableView.$refs.personnelTable) {
        refs.personnelTableView.$refs.personnelTable.doLayout()
      } else {
        debugWarn('[usePersonnelViewManagement] personnelTableView或personnelTable ref不存在，跳过表格布局初始化')
      }
      calculateTableHeight(refs)
    })
  }

  /**
   * 解析岗位信息字符串
   * @param {string} positionInfo - 格式: "2:项目经理;4:注塑机操作工"
   * @returns {Array} 解析后的岗位数组
   */
  const parsePositionInfo = (positionInfo) => {
    if (!positionInfo) return []
    
    return positionInfo.split(';').map(item => {
      const [id, name] = item.split(':')
      return { id: parseInt(id), name: name || '未知岗位' }
    }).filter(item => item.name !== '未知岗位')
  }

  /**
   * 解析排班信息字符串
   * @param {string} scheduleInfo - 格式: "白班(8:00-20:00);夜班(20:00-8:00)"
   * @returns {Array} 解析后的排班数组
   */
  const parseScheduleInfo = (scheduleInfo) => {
    if (!scheduleInfo) return []
    
    return scheduleInfo.split(';').map(item => {
      const match = item.match(/^(.+)\((.+)-(.+)\)$/)
      if (match) {
        return {
          shiftName: match[1],
          startTime: match[2],
          endTime: match[3]
        }
      }
      return { shiftName: item, startTime: '', endTime: '' }
    }).filter(item => item.shiftName)
  }

  /**
   * 添加键盘事件监听
   * @param {Function} keydownHandler - 键盘按下事件处理函数
   */
  const addKeyboardListeners = (keydownHandler) => {
    if (keydownHandler && typeof keydownHandler === 'function') {
      document.addEventListener('keydown', keydownHandler)
      state.keyboardListeners.push(keydownHandler)
      debugLog('✅ 已添加键盘事件监听')
    }
  }

  /**
   * 移除键盘事件监听
   */
  const removeKeyboardListeners = () => {
    state.keyboardListeners.forEach(handler => {
      document.removeEventListener('keydown', handler)
    })
    Vue.set(state, 'keyboardListeners', [])
    debugLog('✅ 已移除键盘事件监听')
  }

  /**
   * 键盘事件处理
   * @param {Event} event - 键盘事件
   * @param {Object} actions - 操作函数集合
   */
  const handleKeydown = (event, actions = {}) => {
    const { key, ctrlKey, altKey } = event
    
    // Ctrl + A: 全选
    if (ctrlKey && key === 'a' && actions.selectAll) {
      event.preventDefault()
      actions.selectAll()
      debugLog('键盘操作: 全选')
      return
    }
    
    // Ctrl + Shift + A: 反选
    if (ctrlKey && event.shiftKey && key === 'A' && actions.invertSelection) {
      event.preventDefault()
      actions.invertSelection()
      debugLog('键盘操作: 反选')
      return
    }
    
    // Esc: 清空选择
    if (key === 'Escape' && actions.clearSelection) {
      actions.clearSelection()
      debugLog('键盘操作: 清空选择')
      return
    }
    
    // Alt + V: 切换视图模式
    if (altKey && key === 'v' && actions.toggleViewMode) {
      event.preventDefault()
      actions.toggleViewMode()
      debugLog('键盘操作: 切换视图模式')
      return
    }
  }

  /**
   * 处理滚动加载更多
   * @param {Function} loadMoreCallback - 加载更多回调
   */
  const handleLoadMore = async (loadMoreCallback) => {
    if (state.isLoadingMore || !state.hasMoreData) {
      return
    }

    Vue.set(state, 'isLoadingMore', true)
    
    try {
      if (loadMoreCallback) {
        await loadMoreCallback()
      }
    } catch (error) {
      debugError('加载更多数据失败:', error)
    } finally {
      Vue.set(state, 'isLoadingMore', false)
    }
  }

  /**
   * 处理可见范围变化（虚拟滚动）
   * @param {Object} range - 可见范围 {start, end}
   */
  const handleVisibleRangeChange = (range) => {
    debugLog('可见范围变化:', range)
    // 可以在这里处理虚拟滚动相关逻辑
  }

  /**
   * 更新快捷设置
   */
  const updateQuickSettings = () => {
    Vue.set(state, 'quickSettingsUpdateKey', state.quickSettingsUpdateKey + 1)
    debugLog('快捷设置已更新, key:', state.quickSettingsUpdateKey)
  }

  /**
   * 设置加载状态
   * @param {boolean} loading - 是否加载中
   */
  const setLoading = (loading) => {
    Vue.set(state, 'loading', loading)
  }

  /**
   * 设置表格高度
   * @param {number} height - 高度值
   */
  const setTableHeight = (height) => {
    Vue.set(state, 'tableHeight', height)
  }

  /**
   * 设置虚拟滚动相关参数
   * @param {Object} config - 虚拟滚动配置
   */
  const setVirtualScrollConfig = (config) => {
    if (config.enableVirtualScroll !== undefined) {
      Vue.set(state, 'enableVirtualScroll', config.enableVirtualScroll)
    }
    if (config.itemHeight !== undefined) {
      Vue.set(state, 'itemHeight', config.itemHeight)
    }
    if (config.hasMoreData !== undefined) {
      Vue.set(state, 'hasMoreData', config.hasMoreData)
    }
  }

  /**
   * 获取当前视图配置
   * @returns {Object} 视图配置信息
   */
  const getViewConfig = () => {
    return {
      viewMode: state.viewMode,
      tableHeight: state.tableHeight,
      enableVirtualScroll: state.enableVirtualScroll,
      itemHeight: state.itemHeight,
      loading: state.loading,
      hasMoreData: state.hasMoreData,
      isLoadingMore: state.isLoadingMore,
      quickSettingsUpdateKey: state.quickSettingsUpdateKey
    }
  }

  return {
    // 响应式状态
    get viewMode() { return state.viewMode },
    get tableHeight() { return state.tableHeight },
    get enableVirtualScroll() { return state.enableVirtualScroll },
    get itemHeight() { return state.itemHeight },
    get keyField() { return state.keyField },
    get isLoadingMore() { return state.isLoadingMore },
    get hasMoreData() { return state.hasMoreData },
    get loading() { return state.loading },
    get quickSettingsUpdateKey() { return state.quickSettingsUpdateKey },

    // 视图管理方法
    calculateTableHeight,
    handleViewModeChange,
    initCardView,
    initTableView,
    
    // 数据解析方法
    parsePositionInfo,
    parseScheduleInfo,
    
    // 键盘事件管理
    addKeyboardListeners,
    removeKeyboardListeners,
    handleKeydown,
    
    // 滚动和加载管理
    handleLoadMore,
    handleVisibleRangeChange,
    
    // 状态更新方法
    updateQuickSettings,
    setLoading,
    setTableHeight,
    setVirtualScrollConfig,
    
    // 配置获取方法
    getViewConfig
  }
}