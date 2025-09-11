/**
 * 派工时间冲突检测混入
 * 为派工相关组件提供时间冲突检测功能
 */
import { checkTimeConflict, showConflictDialog } from '@/api/mes/dispatch/conflictCheck'

export default {
  data() {
    return {
      // 冲突检测状态
      conflictChecking: false,
      lastConflictCheck: null,
      conflictCheckCache: new Map() // 缓存检测结果
    }
  },

  methods: {
    /**
     * 执行冲突检测
     * @param {Object} dispatchData 派工数据
     * @returns {Promise<Boolean>} 是否可以继续派工
     */
    async performConflictCheck(dispatchData) {
      // 构建检测请求参数
      const checkRequest = {
        personnelId: dispatchData.personnelId,
        taskId: dispatchData.taskId,
        machineryId: dispatchData.machineryId || '',
        planStartTime: this.formatDateTime(dispatchData.planStartTime),
        planEndTime: this.formatDateTime(dispatchData.planEndTime),
        excludeDispatchId: dispatchData.dispatchId || null
      }

      // 生成缓存键
      const cacheKey = this.generateCacheKey(checkRequest)
      
      // 检查缓存
      if (this.conflictCheckCache.has(cacheKey)) {
        const cached = this.conflictCheckCache.get(cacheKey)
        const cacheAge = Date.now() - cached.timestamp
        if (cacheAge < 30000) { // 30秒缓存
          console.log('使用缓存的冲突检测结果')
          return !cached.result.hasConflict
        }
      }

      this.conflictChecking = true
      
      try {
        const response = await checkTimeConflict(checkRequest)
        
        if (response.code === 200) {
          const result = response.data
          this.lastConflictCheck = result
          
          // 缓存结果
          this.conflictCheckCache.set(cacheKey, {
            result: result,
            timestamp: Date.now()
          })
          
          // 如果有冲突，显示详细信息
          if (result.hasConflict) {
            showConflictDialog(result, this)
            return false
          }
          
          return true
        } else {
          this.$message.error(response.msg || '冲突检测失败')
          return false
        }
      } catch (error) {
        console.error('冲突检测异常:', error)
        this.$message.error('冲突检测服务异常，请稍后重试')
        return false
      } finally {
        this.conflictChecking = false
      }
    },

    /**
     * 生成缓存键
     */
    generateCacheKey(request) {
      return `${request.personnelId}-${request.taskId}-${request.machineryId}-${request.planStartTime}-${request.planEndTime}`
    },

    /**
     * 清空冲突检测缓存
     */
    clearConflictCache() {
      this.conflictCheckCache.clear()
      this.lastConflictCheck = null
    },

    /**
     * 格式化日期时间
     */
    formatDateTime(dateTime) {
      if (!dateTime) return ''
      
      // 如果已经是字符串格式，直接返回
      if (typeof dateTime === 'string') {
        return dateTime
      }
      
      // 如果是Date对象，格式化
      if (dateTime instanceof Date) {
        const year = dateTime.getFullYear()
        const month = String(dateTime.getMonth() + 1).padStart(2, '0')
        const day = String(dateTime.getDate()).padStart(2, '0')
        const hours = String(dateTime.getHours()).padStart(2, '0')
        const minutes = String(dateTime.getMinutes()).padStart(2, '0')
        const seconds = String(dateTime.getSeconds()).padStart(2, '0')
        return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
      }
      
      return ''
    },

    /**
     * 批量冲突检测
     * @param {Array} dispatchList 派工列表
     * @returns {Promise<Array>} 检测结果列表
     */
    async batchConflictCheck(dispatchList) {
      const results = []
      
      for (const dispatch of dispatchList) {
        const canProceed = await this.performConflictCheck(dispatch)
        results.push({
          dispatch: dispatch,
          canProceed: canProceed,
          hasConflict: !canProceed
        })
      }
      
      return results
    },

    /**
     * 实时冲突检测（防抖）
     */
    realtimeConflictCheck: (function() {
      let timer = null
      return function(dispatchData, callback) {
        if (timer) {
          clearTimeout(timer)
        }
        
        timer = setTimeout(async () => {
          const result = await this.performConflictCheck(dispatchData)
          if (callback) {
            callback(result)
          }
        }, 500) // 500ms防抖
      }
    })(),

    /**
     * 显示最后一次冲突检测结果
     */
    showLastConflictResult() {
      if (this.lastConflictCheck) {
        showConflictDialog(this.lastConflictCheck, this)
      } else {
        this.$message.info('暂无冲突检测记录')
      }
    }
  },

  beforeDestroy() {
    // 组件销毁时清理缓存
    this.clearConflictCache()
  }
}