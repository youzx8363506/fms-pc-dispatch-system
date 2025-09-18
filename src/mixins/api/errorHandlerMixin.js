/**
 * 错误处理Mixin
 * 提供统一的错误分类、处理和恢复策略
 * 兼容Vue 2.6.12 Options API
 */

export default {
  data() {
    return {
      // 错误状态
      errorState: {
        hasError: false,
        errorType: null,
        errorMessage: '',
        errorCode: null,
        canRetry: false,
        retryCount: 0,
        maxRetries: 3
      }
    }
  },

  methods: {
    /**
     * 统一错误处理方法
     * @param {Error} error - 错误对象
     * @param {Object} context - 错误上下文
     */
    handleError(error, context = {}) {
      // 重置错误状态
      this.resetErrorState();

      // 分析错误
      const errorInfo = this.analyzeError(error);
      
      // 更新错误状态
      this.updateErrorState(errorInfo);

      // 应用错误处理策略
      this.applyErrorStrategy(errorInfo, context);

      // 记录错误日志
      this.logError(error, errorInfo, context);
    },

    /**
     * 分析错误类型和严重程度
     */
    analyzeError(error) {
      let errorType = 'UNKNOWN_ERROR';
      let severity = 'medium';
      let canRetry = false;
      let strategy = 'notification';

      // 网络错误
      if (error.code === 'NETWORK_ERROR' || !error.response) {
        errorType = 'NETWORK_ERROR';
        severity = 'high';
        canRetry = true;
        strategy = 'retry';
      }
      // HTTP状态码错误
      else if (error.response) {
        const status = error.response.status;
        
        if (status >= 400 && status < 500) {
          errorType = 'CLIENT_ERROR';
          severity = 'medium';
          canRetry = status === 408 || status === 429; // 超时或限流可重试
          
          if (status === 401) {
            errorType = 'AUTH_ERROR';
            strategy = 'redirect';
          } else if (status === 403) {
            errorType = 'PERMISSION_ERROR';
            strategy = 'notification';
          } else if (status === 404) {
            errorType = 'NOT_FOUND_ERROR';
            strategy = 'fallback';
          }
        }
        else if (status >= 500) {
          errorType = 'SERVER_ERROR';
          severity = 'high';
          canRetry = true;
          strategy = 'retry';
        }
      }
      // 业务逻辑错误
      else if (error.businessCode) {
        errorType = 'BUSINESS_ERROR';
        severity = 'low';
        canRetry = false;
        strategy = 'notification';
      }

      return {
        type: errorType,
        severity,
        canRetry,
        strategy,
        message: this.getErrorMessage(error, errorType),
        code: error.response?.status || error.code || 'UNKNOWN'
      };
    },

    /**
     * 获取用户友好的错误消息
     */
    getErrorMessage(error, errorType) {
      const messageMap = {
        'NETWORK_ERROR': '网络连接异常，请检查网络设置',
        'AUTH_ERROR': '登录已过期，请重新登录',
        'PERMISSION_ERROR': '权限不足，无法执行此操作',
        'NOT_FOUND_ERROR': '请求的资源不存在',
        'SERVER_ERROR': '服务器暂时无法响应，请稍后重试',
        'BUSINESS_ERROR': '操作失败，请检查输入信息',
        'UNKNOWN_ERROR': '操作失败，请稍后重试'
      };

      return messageMap[errorType] || error.message || '未知错误';
    },

    /**
     * 应用错误处理策略
     */
    applyErrorStrategy(errorInfo, context) {
      switch (errorInfo.strategy) {
        case 'retry':
          this.handleRetryStrategy(errorInfo, context);
          break;
        case 'fallback':
          this.handleFallbackStrategy(errorInfo, context);
          break;
        case 'redirect':
          this.handleRedirectStrategy(errorInfo, context);
          break;
        case 'notification':
        default:
          this.handleNotificationStrategy(errorInfo, context);
          break;
      }
    },

    /**
     * 重试策略
     */
    handleRetryStrategy(errorInfo, context) {
      if (this.errorState.retryCount < this.errorState.maxRetries) {
        setTimeout(() => {
          this.errorState.retryCount++;
          // 这里需要根据context重新执行原始操作
          this.$emit('retry-request', context);
        }, Math.pow(2, this.errorState.retryCount) * 1000);
      } else {
        this.handleNotificationStrategy(errorInfo, context);
      }
    },

    /**
     * 降级策略
     */
    handleFallbackStrategy(errorInfo, context) {
      // 显示错误信息但允许继续操作
      this.$message.warning(errorInfo.message);
      
      // 触发降级数据加载
      this.$emit('load-fallback-data', context);
    },

    /**
     * 重定向策略
     */
    handleRedirectStrategy(errorInfo, context) {
      this.$message.error(errorInfo.message);
      
      // 清除本地认证信息
      this.$store.dispatch('user/logout').then(() => {
        this.$router.push('/login');
      });
    },

    /**
     * 通知策略
     */
    handleNotificationStrategy(errorInfo, context) {
      const messageType = errorInfo.severity === 'high' ? 'error' : 'warning';
      this.$message[messageType](errorInfo.message);
    },

    /**
     * 更新错误状态
     */
    updateErrorState(errorInfo) {
      this.errorState = {
        ...this.errorState,
        hasError: true,
        errorType: errorInfo.type,
        errorMessage: errorInfo.message,
        errorCode: errorInfo.code,
        canRetry: errorInfo.canRetry
      };
    },

    /**
     * 重置错误状态
     */
    resetErrorState() {
      this.errorState = {
        hasError: false,
        errorType: null,
        errorMessage: '',
        errorCode: null,
        canRetry: false,
        retryCount: 0,
        maxRetries: 3
      };
    },

    /**
     * 记录错误日志
     */
    logError(originalError, errorInfo, context) {
      const logEntry = {
        timestamp: new Date().toISOString(),
        component: this.$options.name || 'Unknown',
        errorInfo,
        context,
        userAgent: navigator.userAgent,
        url: window.location.href,
        userId: this.$store?.state?.user?.id || 'anonymous'
      };

      // 发送到日志服务
      console.error('[Error Handler]', logEntry);
      
      // 可以添加远程日志上报
      // this.sendErrorLog(logEntry);
    },

    /**
     * 检查是否有活跃错误
     */
    hasActiveError() {
      return this.errorState.hasError;
    },

    /**
     * 获取当前错误信息
     */
    getCurrentError() {
      return this.errorState;
    }
  }
};