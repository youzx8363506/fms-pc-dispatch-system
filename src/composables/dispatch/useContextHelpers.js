/**
 * Context辅助工具Composable
 * @author: Claude Code Assistant  
 * @created: 2025-09-01
 * @description: 为PersonnelTable组件提供Context创建的辅助工具方法
 * 
 * 主要功能:
 * - 统一管理Vue实例方法的bind操作
 * - 减少重复的this.$emit.bind(this)调用
 * - 为Context创建提供标准化的工具方法
 * - 完全向后兼容，不改变任何现有接口
 * 
 * 安全等级: 最高 (纯工具方法，无业务逻辑)
 * @version: v1.0
 */


// 调试开关 - 设为 false 关闭所有调试日志
const DEBUG_ENABLED = false
const debugLog = DEBUG_ENABLED ? console.log : () => {}
const debugWarn = DEBUG_ENABLED ? console.warn : () => {}
const debugError = DEBUG_ENABLED ? console.error : () => {}

export function useContextHelpers() {

  /**
   * 创建绑定的emit方法 - 避免重复bind操作
   * @param {Object} component Vue组件实例
   * @returns {Function} 绑定后的$emit方法
   */
  const createBoundEmit = (component) => {
    if (!component || typeof component.$emit !== 'function') {
      debugWarn('[useContextHelpers] 无效的组件实例或$emit方法')
      return () => {}
    }
    
    return component.$emit.bind(component)
  }

  /**
   * 创建Vue实例方法集合 - 统一Vue API访问
   * @param {Object} component Vue组件实例
   * @returns {Object} Vue实例方法集合
   */
  const createVueInstanceMethods = (component) => {
    if (!component) {
      debugWarn('[useContextHelpers] 无效的组件实例')
      return {}
    }

    return {
      $set: component.$set,
      $delete: component.$delete, 
      $emit: createBoundEmit(component),
      $message: component.$message,
      $forceUpdate: component.$forceUpdate,
      $nextTick: component.$nextTick,
      $refs: component.$refs
    }
  }

  /**
   * 验证Context辅助工具是否正常工作
   * @param {Object} component Vue组件实例
   * @returns {Boolean} 验证结果
   */
  const validateContextHelpers = (component) => {
    try {
      const boundEmit = createBoundEmit(component)
      const vueInstanceMethods = createVueInstanceMethods(component)
      
      // 检查基础方法是否存在
      const requiredMethods = ['$set', '$delete', '$emit', '$forceUpdate', '$nextTick']
      const hasAllMethods = requiredMethods.every(method => 
        vueInstanceMethods[method] && typeof vueInstanceMethods[method] === 'function'
      )

      if (!hasAllMethods) {
        debugWarn('[useContextHelpers] 部分Vue实例方法不可用')
        return false
      }

      // 检查$emit绑定是否正确
      if (typeof boundEmit !== 'function') {
        debugWarn('[useContextHelpers] $emit绑定失败')
        return false
      }

      return true
    } catch (error) {
      debugError('[useContextHelpers] 验证失败:', error)
      return false
    }
  }

  return {
    // 核心工具方法
    createBoundEmit,
    createVueInstanceMethods,
    
    // 验证方法
    validateContextHelpers
  }
}