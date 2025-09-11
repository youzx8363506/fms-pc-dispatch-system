/**
 * 快捷键处理Composable
 * @author: Claude Code Assistant
 * @created: 2025-09-01
 * @description: 统一处理PersonnelTable组件的快捷键功能
 * 
 * 支持的快捷键:
 * - Ctrl/Cmd + A: 全选可用人员
 * - Ctrl/Cmd + Shift + A: 反选人员
 * - Escape: 清空选择
 * - Ctrl/Cmd + D: 选择可用工时≥8h人员
 * - Ctrl/Cmd + S: 选择高技能人员
 * - Ctrl/Cmd + B: 切换批量模式
 * 
 * @version: v1.0
 */


// 调试开关 - 设为 false 关闭所有调试日志
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

export function useKeyboardShortcuts() {
  
  /**
   * 检查是否在输入框内
   * @returns {boolean} 是否在输入框内
   */
  const isInInputElement = () => {
    const activeElement = document.activeElement
    return activeElement && (activeElement.tagName === 'INPUT' || activeElement.tagName === 'TEXTAREA')
  }

  /**
   * 检查是否为Ctrl或Cmd键
   * @param {KeyboardEvent} event - 键盘事件
   * @returns {boolean} 是否按下Ctrl或Cmd键
   */
  const isCtrlOrCmd = (event) => {
    return event.ctrlKey || event.metaKey
  }

  /**
   * 处理快捷键事件
   * @param {KeyboardEvent} event - 键盘事件
   * @param {Object} context - 组件上下文
   * @param {Function} context.selectAll - 全选方法
   * @param {Function} context.invertSelection - 反选方法
   * @param {Function} context.clearSelection - 清空选择方法
   * @param {Function} context.selectByCondition - 条件选择方法
   * @param {Function} context.$emit - 事件发射器
   * @param {Function} context.$message - 消息提示
   */
  const handleKeydown = (event, context) => {
    // 如果焦点在输入框内，不响应快捷键
    if (isInInputElement()) {
      return
    }

    const ctrlOrCmd = isCtrlOrCmd(event)
    
    try {
      // Ctrl/Cmd + A: 全选
      if (ctrlOrCmd && event.key === 'a' && !event.shiftKey) {
        event.preventDefault()
        context.selectAll()
        context.$message.success('已全选可用人员')
        return true
      }
      
      // Ctrl/Cmd + Shift + A: 反选
      else if (ctrlOrCmd && event.shiftKey && event.key === 'A') {
        event.preventDefault()
        context.invertSelection()
        context.$message.success('已反选人员')
        return true
      }
      
      // Escape: 清空选择
      else if (event.key === 'Escape') {
        event.preventDefault()
        context.clearSelection()
        context.$message.info('已清空选择')
        return true
      }
      
      // Ctrl/Cmd + D: 快速选择可用工时>=8h的人员
      else if (ctrlOrCmd && event.key === 'd') {
        event.preventDefault()
        context.selectByCondition('available')
        context.$message.success('已选择可用工时≥8h的人员')
        return true
      }
      
      // Ctrl/Cmd + S: 快速选择高技能人员
      else if (ctrlOrCmd && event.key === 's' && !event.shiftKey) {
        event.preventDefault()
        context.selectByCondition('skilled')
        context.$message.success('已选择高技能等级人员')
        return true
      }
      
      // Ctrl/Cmd + B: 切换批量模式
      else if (ctrlOrCmd && event.key === 'b') {
        event.preventDefault()
        context.$emit('toggle-batch-mode')
        context.$message.info('批量模式切换')
        return true
      }
      
      return false // 未处理的快捷键
      
    } catch (error) {
      debugError('[useKeyboardShortcuts] 快捷键处理错误:', error)
      return false
    }
  }

  /**
   * 获取快捷键帮助信息
   * @returns {Array} 快捷键帮助列表
   */
  const getShortcutHelp = () => {
    return [
      { key: 'Ctrl/Cmd + A', description: '全选可用人员' },
      { key: 'Ctrl/Cmd + Shift + A', description: '反选人员' },
      { key: 'Escape', description: '清空选择' },
      { key: 'Ctrl/Cmd + D', description: '选择可用工时≥8h人员' },
      { key: 'Ctrl/Cmd + S', description: '选择高技能人员' },
      { key: 'Ctrl/Cmd + B', description: '切换批量模式' }
    ]
  }

  /**
   * 绑定快捷键事件监听器
   * @param {Object} context - 组件上下文
   * @returns {Function} 清理函数
   */
  const bindKeyboardEvents = (context) => {
    const keydownHandler = (event) => handleKeydown(event, context)
    
    document.addEventListener('keydown', keydownHandler)
    
    // 返回清理函数
    return () => {
      document.removeEventListener('keydown', keydownHandler)
    }
  }

  return {
    handleKeydown,
    getShortcutHelp,
    bindKeyboardEvents,
    isInInputElement,
    isCtrlOrCmd
  }
}

// 快捷键常量定义
export const KEYBOARD_SHORTCUTS = {
  SELECT_ALL: 'ctrl+a',
  INVERT_SELECTION: 'ctrl+shift+a', 
  CLEAR_SELECTION: 'escape',
  SELECT_AVAILABLE: 'ctrl+d',
  SELECT_SKILLED: 'ctrl+s',
  TOGGLE_BATCH_MODE: 'ctrl+b'
}