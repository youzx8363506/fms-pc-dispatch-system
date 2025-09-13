/**
 * 卡片模式事件处理Composable
 * @author: Claude Code Assistant
 * @created: 2025-09-01
 * @description: 统一处理PersonnelTable组件的卡片模式事件功能
 * 
 * 主要功能:
 * - 卡片选择变更处理
 * - 卡片设备变更处理
 * - 卡片标准工时变更处理
 * - 卡片开始/结束时间变更处理
 * - 卡片派工处理
 * - 卡片详情查看
 * - 卡片编辑处理
 * 
 * @version: v1.0
 */


// 引入统一的日志控制系统
import { dispatchLog } from '@/utils/dispatch/monitoringSystem'

export function useCardModeEvents() {

  /**
   * 处理卡片选择变更
   * @param {Object} personnel 人员信息
   * @param {boolean} selected 是否选中
   * @param {Object} context 组件上下文
   */
  const handleCardSelectionChange = (personnel, selected, context) => {
    const {
      internalSelection,
      selectedPersonnelIds,
      personnelSelection,
      $emit
    } = context

    try {
      // 创建卡片处理器上下文
      const cardContext = {
        internalSelection,
        selectedPersonnelIds,
        personnelSelection,
        emitFn: (eventName, data) => $emit(eventName, data)
      }
      
      // 使用现有的卡片模式处理器
      const handlers = context.cardModeHandlers?.createCardHandlers(cardContext)
      if (handlers?.onSelectionChange) {
        handlers.onSelectionChange(personnel, selected)
      } else {
        dispatchLog.warn('卡片选择处理器不存在，使用fallback逻辑')
        
        // Fallback逻辑 - 直接操作选择状态
        if (selected) {
          // 添加到选择列表
          if (!personnelSelection?.isPersonnelSelected?.(personnel)) {
            internalSelection?.push(personnel)
            selectedPersonnelIds?.push(personnel.personnelId)
            dispatchLog.card('添加人员到选择列表', personnel.personnelName || personnel.userName)
          }
        } else {
          // 从选择列表移除
          const selectedIndex = internalSelection?.findIndex(p => 
            (p.personnelId || p.userId) === (personnel.personnelId || personnel.userId)
          )
          if (selectedIndex > -1) {
            internalSelection?.splice(selectedIndex, 1)
            const idIndex = selectedPersonnelIds?.indexOf(personnel.personnelId)
            if (idIndex > -1) {
              selectedPersonnelIds?.splice(idIndex, 1)
            }
            dispatchLog.card('从选择列表移除人员', personnel.personnelName || personnel.userName)
          }
        }
        
        // 🔧 关键修复：同时触发 personnel-selection-change 和 selection-change 事件
        // 确保父组件的 selectedPersonnelList 得到正确更新
        const currentSelection = internalSelection || []
        $emit('personnel-selection-change', [...currentSelection])
        $emit('selection-change', [...currentSelection])
        
        // 发送兼容的卡片选择事件
        $emit('card-selection-change', {
          personnel,
          selected,
          selectedIds: [...(selectedPersonnelIds || [])],
          allSelected: [...currentSelection]
        })
      }
    } catch (error) {
      dispatchLog.error('卡片选择变更处理失败', error)
    }
  }

  /**
   * 处理卡片设备变更
   * @param {Object} personnel 人员信息
   * @param {number} machineryId 设备ID
   * @param {Object} context 组件上下文
   */
  const handleCardEquipmentChange = async (personnel, machineryId, context) => {
    const {
      handleEquipmentChange,
      cardModeHandlers,
      $emit
    } = context

    try {
      // 创建卡片处理器上下文
      const cardContext = {
        equipmentChangeHandler: handleEquipmentChange,
        emitFn: (eventName, data) => $emit(eventName, data)
      }
      
      // 使用现有的卡片模式处理器
      const handlers = cardModeHandlers?.createCardHandlers(cardContext)
      if (handlers?.onEquipmentChange) {
        await handlers.onEquipmentChange(personnel, machineryId)
      } else {
        dispatchLog.warn('卡片设备变更处理器不存在，使用fallback逻辑')
        
        // Fallback逻辑
        if (handleEquipmentChange) {
          await handleEquipmentChange(personnel, machineryId)
        }
        
        $emit('equipment-change', {
          personnel,
          machineryId,
          isCardMode: true
        })
      }
    } catch (error) {
      dispatchLog.error('卡片设备变更处理失败', error)
    }
  }

  /**
   * 处理卡片标准工时变更
   * @param {Object} personnel 人员信息
   * @param {Object} standardTime 标准工时数据
   * @param {Object} context 组件上下文
   */
  const handleStandardTimeChange = (personnel, standardTime, context) => {
    const {
      cardModeHandlers,
      $emit
    } = context

    try {
      // 创建卡片处理器上下文
      const cardContext = {
        emitFn: (eventName, data) => $emit(eventName, data)
      }
      
      // 使用现有的卡片模式处理器
      const handlers = cardModeHandlers?.createCardHandlers(cardContext)
      if (handlers?.onStandardTimeChange) {
        handlers.onStandardTimeChange(personnel, standardTime)
      } else {
        dispatchLog.warn('卡片标准工时变更处理器不存在，使用fallback逻辑')
        
        // Fallback逻辑
        $emit('standard-time-change', {
          personnel,
          standardTime,
          isCardMode: true
        })
      }
    } catch (error) {
      dispatchLog.error('卡片标准工时变更处理失败', error)
    }
  }

  /**
   * 处理卡片开始时间变更
   * @param {Object} personnel 人员信息
   * @param {string} startTime 开始时间
   * @param {Object} context 组件上下文
   */
  const handleStartTimeChange = (personnel, startTime, context) => {
    console.log('🕐 [useCardModeEvents] handleStartTimeChange被调用:', {
      personnel: personnel?.personnelName || personnel?.userName,
      startTime,
      hasCardModeHandlers: !!context?.cardModeHandlers,
      contextKeys: Object.keys(context || {})
    })
    
    const {
      cardModeHandlers,
      $emit
    } = context

    try {
      // 创建卡片处理器上下文
      const cardContext = {
        emitFn: (eventName, data) => $emit(eventName, data)
      }
      
      // 使用现有的卡片模式处理器
      const handlers = cardModeHandlers?.createCardHandlers(cardContext)
      console.log('🕐 [useCardModeEvents] 处理器状态:', {
        hasHandlers: !!handlers,
        hasOnStartTimeChange: !!handlers?.onStartTimeChange
      })
      
      if (handlers?.onStartTimeChange) {
        console.log('🕐 [useCardModeEvents] 使用专用时间变更处理器')
        handlers.onStartTimeChange(personnel, startTime)
      } else {
        console.log('🕐 [useCardModeEvents] 使用fallback逻辑处理开始时间变更')
        dispatchLog.warn('卡片开始时间变更处理器不存在，使用fallback逻辑')
        
        // Fallback逻辑
        $emit('start-time-change', {
          personnel,
          startTime,
          isCardMode: true
        })
      }
    } catch (error) {
      console.error('🕐 [useCardModeEvents] 卡片开始时间变更处理失败:', error)
      dispatchLog.error('卡片开始时间变更处理失败', error)
    }
  }

  /**
   * 处理卡片结束时间变更
   * @param {Object} personnel 人员信息
   * @param {string} endTime 结束时间
   * @param {Object} context 组件上下文
   */
  const handleEndTimeChange = (personnel, endTime, context) => {
    console.log('🕐 [useCardModeEvents] handleEndTimeChange被调用:', {
      personnel: personnel?.personnelName || personnel?.userName,
      endTime,
      hasCardModeHandlers: !!context?.cardModeHandlers,
      contextKeys: Object.keys(context || {})
    })
    
    const {
      cardModeHandlers,
      $emit
    } = context

    try {
      // 创建卡片处理器上下文
      const cardContext = {
        emitFn: (eventName, data) => $emit(eventName, data)
      }
      
      // 使用现有的卡片模式处理器
      const handlers = cardModeHandlers?.createCardHandlers(cardContext)
      console.log('🕐 [useCardModeEvents] 结束时间处理器状态:', {
        hasHandlers: !!handlers,
        hasOnEndTimeChange: !!handlers?.onEndTimeChange
      })
      
      if (handlers?.onEndTimeChange) {
        console.log('🕐 [useCardModeEvents] 使用专用结束时间变更处理器')
        handlers.onEndTimeChange(personnel, endTime)
      } else {
        console.log('🕐 [useCardModeEvents] 使用fallback逻辑处理结束时间变更')
        dispatchLog.warn('卡片结束时间变更处理器不存在，使用fallback逻辑')
        
        // Fallback逻辑
        $emit('end-time-change', {
          personnel,
          endTime,
          isCardMode: true
        })
      }
    } catch (error) {
      console.error('🕐 [useCardModeEvents] 卡片结束时间变更处理失败:', error)
      dispatchLog.error('卡片结束时间变更处理失败', error)
    }
  }

  /**
   * 处理卡片派工
   * @param {Object} personnel 人员信息
   * @param {Object} context 组件上下文
   */
  const handleCardDispatch = (personnel, context) => {
    const {
      cardModeHandlers,
      $emit
    } = context

    try {
      // 创建卡片处理器上下文
      const cardContext = {
        emitFn: (eventName, data) => $emit(eventName, data)
      }
      
      // 使用现有的卡片模式处理器
      const handlers = cardModeHandlers?.createCardHandlers(cardContext)
      if (handlers?.onCardDispatch) {
        handlers.onCardDispatch(personnel)
      } else {
        dispatchLog.warn('卡片派工处理器不存在，使用fallback逻辑')
        
        // Fallback逻辑
        $emit('card-dispatch', {
          personnel,
          isCardMode: true
        })
      }
    } catch (error) {
      dispatchLog.error('卡片派工处理失败', error)
    }
  }

  /**
   * 处理查看详情
   * @param {Object} personnel 人员信息
   * @param {Object} context 组件上下文
   */
  const handleViewDetails = (personnel, context) => {
    const {
      cardModeHandlers,
      $emit
    } = context

    try {
      // 创建卡片处理器上下文
      const cardContext = {
        emitFn: (eventName, data) => $emit(eventName, data)
      }
      
      // 使用现有的卡片模式处理器
      const handlers = cardModeHandlers?.createCardHandlers(cardContext)
      if (handlers?.onViewDetails) {
        handlers.onViewDetails(personnel)
      } else {
        dispatchLog.warn('查看详情处理器不存在，使用fallback逻辑')
        
        // Fallback逻辑
        $emit('view-details', {
          personnel,
          isCardMode: true
        })
      }
    } catch (error) {
      dispatchLog.error('查看详情处理失败', error)
    }
  }

  /**
   * 处理卡片编辑
   * @param {Object} personnel 人员信息
   * @param {Object} context 组件上下文
   */
  const handleCardEdit = (personnel, context) => {
    const {
      cardModeHandlers,
      $emit
    } = context

    try {
      // 创建卡片处理器上下文
      const cardContext = {
        emitFn: (eventName, data) => $emit(eventName, data)
      }
      
      // 使用现有的卡片模式处理器
      const handlers = cardModeHandlers?.createCardHandlers(cardContext)
      if (handlers?.onCardEdit) {
        handlers.onCardEdit(personnel)
      } else {
        dispatchLog.warn('卡片编辑处理器不存在，使用fallback逻辑')
        
        // Fallback逻辑
        $emit('card-edit', {
          personnel,
          isCardMode: true
        })
      }
    } catch (error) {
      dispatchLog.error('卡片编辑处理失败', error)
    }
  }

  /**
   * 创建完整的卡片事件处理器
   * @param {Object} context 组件上下文
   * @returns {Object} 卡片事件处理器对象
   */
  const createCardEventHandlers = (context) => {
    return {
      handleCardSelectionChange: (personnel, selected) => 
        handleCardSelectionChange(personnel, selected, context),
      
      handleCardEquipmentChange: async (personnel, machineryId) => 
        await handleCardEquipmentChange(personnel, machineryId, context),
      
      handleStandardTimeChange: (personnel, standardTime) => 
        handleStandardTimeChange(personnel, standardTime, context),
      
      handleStartTimeChange: (personnel, startTime) => 
        handleStartTimeChange(personnel, startTime, context),
      
      handleEndTimeChange: (personnel, endTime) => 
        handleEndTimeChange(personnel, endTime, context),
      
      handleCardDispatch: (personnel) => 
        handleCardDispatch(personnel, context),
      
      handleViewDetails: (personnel) => 
        handleViewDetails(personnel, context),
      
      handleCardEdit: (personnel) => 
        handleCardEdit(personnel, context)
    }
  }

  /**
   * 验证卡片事件处理器配置
   * @param {Object} context 组件上下文
   * @returns {Object} 验证结果
   */
  const validateCardEventHandlers = (context) => {
    const validation = {
      valid: true,
      errors: [],
      warnings: []
    }

    // 检查必要的上下文
    const requiredContext = ['$emit']
    const optionalContext = ['cardModeHandlers', 'internalSelection', 'selectedPersonnelIds', 'personnelSelection']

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
    // 核心事件处理方法
    handleCardSelectionChange,
    handleCardEquipmentChange,
    handleStandardTimeChange,
    handleStartTimeChange,
    handleEndTimeChange,
    handleCardDispatch,
    handleViewDetails,
    handleCardEdit,
    
    // 工厂方法
    createCardEventHandlers,
    
    // 工具方法
    validateCardEventHandlers
  }
}