/**
 * 对话框生命周期管理Composable Hook
 * 从WorkHourDispatchDialog.vue提取的生命周期相关逻辑
 * @author Claude Code Assistant  
 * @date 2025-09-02
 * @version 1.0.0
 */

import { useDataManagement } from '@/composables/dispatch/useDataManagement'
import { usePersonnelSelection } from '@/composables/dispatch/usePersonnelSelection'
import { useWorkHourCalculation } from '@/composables/dispatch/useWorkHourCalculation'
import { useDispatchSubmission } from '@/composables/dispatch/useDispatchSubmission'
import { useCacheManagement } from '@/composables/dispatch/useCacheManagement'
import { getProtaskMachineryList } from '@/api/mes/pro/protask'

/**
 * 对话框生命周期管理Hook
 * @returns {Object} 生命周期管理相关方法
 */

// 调试开关 - 设为 false 关闭所有调试日志
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

export function useDialogLifecycle() {

  /**
   * 初始化所有Composable Hooks
   * @param {Vue} vueContext - Vue组件实例上下文
   * @returns {Object} 初始化后的Hooks实例
   */
  const initializeHooks = (vueContext) => {
    // 初始化数据管理Hook
    const dataManagement = useDataManagement()
    
    // 初始化人员选择Hook  
    const personnelSelection = usePersonnelSelection()
    
    // 🔧 修复：工时计算Hook不再需要传入taskInfo参数
    const workHourCalculation = useWorkHourCalculation()
    
    // 初始化派工提交Hook
    const dispatchSubmission = useDispatchSubmission()
    
    // 初始化缓存管理Hook
    const cacheManagement = useCacheManagement()
    
    // 初始化缓存系统
    cacheManagement.initializeCache()
    
    // 设置到Vue实例
    vueContext.dataManagement = dataManagement
    vueContext.personnelSelection = personnelSelection
    vueContext.workHourCalculation = workHourCalculation
    vueContext.dispatchSubmission = dispatchSubmission
    vueContext.cacheManagement = cacheManagement
    
    debugLog('🔧 [DialogLifecycle] Composable Hooks初始化完成')
    
    return {
      dataManagement,
      personnelSelection,
      workHourCalculation,
      dispatchSubmission,
      cacheManagement
    }
  }

  /**
   * 加载所有数据
   * @param {Vue} vueContext - Vue组件实例上下文
   * @param {Object} taskInfo - 任务信息
   */
  const loadAllData = async (vueContext, taskInfo) => {
    if (vueContext.dataManagement && taskInfo) {
      await vueContext.dataManagement.loadAllData(taskInfo)
      
      // 🔧 Vue 2响应式修复：强制更新组件以确保计算属性重新计算
      vueContext.$forceUpdate()
      
      // 通知子组件数据已更新
      vueContext.$nextTick(() => {
        debugLog('[DialogLifecycle] 数据加载完成，强制更新组件', {
          taskInfo: taskInfo,
          standardTime: vueContext.taskStandardTimeInfo
        })
      })
    }
  }

  /**
   * 加载任务绑定的设备列表
   * @param {Vue} vueContext - Vue组件实例上下文
   * @param {Object} taskInfo - 任务信息
   */
  const loadTaskEquipmentList = async (vueContext, taskInfo) => {
    if (!taskInfo || !taskInfo.taskId) {
      debugLog('[DialogLifecycle] 任务信息不完整，跳过设备列表加载')
      return
    }
    
    vueContext.taskEquipmentLoading = true
    
    try {
      debugLog('[DialogLifecycle] 开始加载任务设备列表，taskId:', taskInfo.taskId)
      
      const response = await getProtaskMachineryList(taskInfo.taskId)
      
      if (response.code === 200 && response.rows) {
        vueContext.taskEquipmentList = response.rows || []
        debugLog('[DialogLifecycle] ✅ 任务设备列表加载成功:', {
          任务ID: taskInfo.taskId,
          设备数量: vueContext.taskEquipmentList.length,
          设备列表: vueContext.taskEquipmentList.map(e => ({ id: e.machineryId, name: e.machineryName }))
        })
      } else {
        debugWarn('[DialogLifecycle] 任务设备列表加载失败:', response.msg)
        vueContext.taskEquipmentList = []
      }
    } catch (error) {
      debugError('[DialogLifecycle] ❌ 加载任务设备列表出错:', error)
      vueContext.taskEquipmentList = []
    } finally {
      vueContext.taskEquipmentLoading = false
    }
  }

  /**
   * 处理visible属性变化的逻辑
   * @param {boolean} newVisible - 新的visible值
   * @param {Vue} vueContext - Vue组件实例上下文
   * @param {Object} taskInfo - 任务信息
   */
  const handleVisibilityChange = async (newVisible, vueContext, taskInfo) => {
    if (newVisible && taskInfo) {
      // 如果Hooks还未初始化，先初始化
      if (!vueContext.dataManagement) {
        initializeHooks(vueContext)
      }
      
      // 加载所有数据
      await loadAllData(vueContext, taskInfo)
      
      // 加载任务设备列表
      await loadTaskEquipmentList(vueContext, taskInfo)
    }
  }

  /**
   * 处理taskInfo属性变化的逻辑
   * @param {Object} newTaskInfo - 新的任务信息
   * @param {Vue} vueContext - Vue组件实例上下文
   * @param {boolean} visible - 当前对话框是否可见
   */
  const handleTaskInfoChange = async (newTaskInfo, vueContext, visible) => {
    if (newTaskInfo && visible) {
      await loadAllData(vueContext, newTaskInfo)
    }
  }

  /**
   * 设置Vue组件的watch监听器
   * @param {Vue} vueContext - Vue组件实例上下文
   */
  const setupWatchers = (vueContext) => {
    // visible属性监听器
    const visibleUnwatch = vueContext.$watch('visible', 
      (newVal) => handleVisibilityChange(newVal, vueContext, vueContext.taskInfo),
      { immediate: true }
    )

    // taskInfo属性监听器
    const taskInfoUnwatch = vueContext.$watch('taskInfo', 
      (newTaskInfo) => handleTaskInfoChange(newTaskInfo, vueContext, vueContext.visible)
    )

    debugLog('🔧 [DialogLifecycle] Watch监听器设置完成')

    // 返回取消监听的方法
    return () => {
      visibleUnwatch && visibleUnwatch()
      taskInfoUnwatch && taskInfoUnwatch()
    }
  }

  /**
   * 执行mounted生命周期逻辑
   * @param {Vue} vueContext - Vue组件实例上下文
   */
  const handleMounted = (vueContext) => {
    // 调试智能工具栏初始状态
    debugLog('🔧 [智能工具栏调试] 组件挂载时初始状态:', {
      selectedPersonnelCount: vueContext.selectedPersonnelList.length,
      selectedPersonnelList: vueContext.selectedPersonnelList,
      note: '工具栏现在根据选中人员直接显示，无需点击切换'
    })
  }

  /**
   * 数据重试加载逻辑
   * @param {Vue} vueContext - Vue组件实例上下文
   */
  const retryLoadData = async (vueContext) => {
    debugLog('🔄 [DialogLifecycle] 开始重试数据加载')
    vueContext.showErrorState = false
    vueContext.errorMessage = ''
    
    try {
      if (vueContext.taskInfo) {
        await loadAllData(vueContext, vueContext.taskInfo)
        await loadTaskEquipmentList(vueContext, vueContext.taskInfo)
        vueContext.$message.success('数据重新加载成功')
      }
    } catch (error) {
      debugError('[DialogLifecycle] 重试加载失败:', error)
      vueContext.showErrorState = true
      vueContext.errorMessage = error.message || '数据加载失败，请稍后重试'
      vueContext.$message.error('数据重新加载失败')
    }
  }

  // 返回公开的方法
  return {
    initializeHooks,
    loadAllData,
    loadTaskEquipmentList,
    handleVisibilityChange,
    handleTaskInfoChange,
    setupWatchers,
    handleMounted,
    retryLoadData
  }
}