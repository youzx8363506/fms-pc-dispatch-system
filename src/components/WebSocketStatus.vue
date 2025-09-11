<!--
WebSocket连接状态监控组件
显示hiprint Socket.IO连接状态和提供重连功能
-->
<template>
  <div class="websocket-status">
    <!-- 状态指示器 -->
    <el-popover
      placement="top"
      width="280"
      trigger="hover"
      :disabled="!showDetails"
    >
      <div class="status-details">
        <h4>hiprint打印服务状态</h4>
        <div class="status-info">
          <p><strong>连接状态:</strong> 
            <el-tag :type="statusConfig.type" size="mini">{{ statusConfig.text }}</el-tag>
          </p>
          <p><strong>服务地址:</strong> {{ status.url }}</p>
          <p><strong>重连次数:</strong> {{ status.reconnectAttempts }}/{{ status.maxReconnectAttempts }}</p>
          <div v-if="!status.isConnected && status.reconnectAttempts < status.maxReconnectAttempts">
            <el-button 
              size="mini" 
              type="primary" 
              @click="handleReconnect"
              :loading="reconnecting"
            >
              手动重连
            </el-button>
            <el-button 
              size="mini" 
              @click="handleReset"
            >
              重置状态
            </el-button>
          </div>
        </div>
      </div>
      
      <div slot="reference" class="status-indicator">
        <i :class="statusConfig.icon" :style="{ color: statusConfig.color }"></i>
        <span v-if="showText" class="status-text">{{ statusConfig.text }}</span>
      </div>
    </el-popover>
  </div>
</template>

<script>
export default {
  name: 'WebSocketStatus',
  props: {
    showText: {
      type: Boolean,
      default: false
    },
    showDetails: {
      type: Boolean,
      default: true
    },
    autoCheck: {
      type: Boolean,
      default: true
    }
  },
  data() {
    return {
      status: {
        isConnected: false,
        isConnecting: false,
        reconnectAttempts: 0,
        maxReconnectAttempts: 5,
        url: ''
      },
      reconnecting: false,
      checkTimer: null
    }
  },
  computed: {
    statusConfig() {
      if (this.status.isConnecting || this.reconnecting) {
        return {
          type: 'warning',
          color: '#e6a23c',
          icon: 'el-icon-loading',
          text: '连接中'
        }
      } else if (this.status.isConnected) {
        return {
          type: 'success',
          color: '#67c23a',
          icon: 'el-icon-success',
          text: '已连接'
        }
      } else if (this.status.reconnectAttempts >= this.status.maxReconnectAttempts) {
        return {
          type: 'info',
          color: '#909399',
          icon: 'el-icon-warning',
          text: '离线模式'
        }
      } else {
        return {
          type: 'danger',
          color: '#f56c6c',
          icon: 'el-icon-error',
          text: '连接失败'
        }
      }
    }
  },
  mounted() {
    this.updateStatus()
    if (this.autoCheck) {
      this.startStatusCheck()
    }
  },
  beforeDestroy() {
    this.stopStatusCheck()
  },
  methods: {
    /**
     * 更新连接状态
     */
    updateStatus() {
      if (this.$hiprintStatus) {
        this.status = this.$hiprintStatus()
      }
    },
    
    /**
     * 手动重连
     */
    async handleReconnect() {
      if (this.reconnecting) return
      
      this.reconnecting = true
      try {
        await this.$hiprintConnect()
        this.$message.success('重连成功')
      } catch (error) {
        this.$message.error('重连失败: ' + error.message)
      } finally {
        this.reconnecting = false
        this.updateStatus()
      }
    },
    
    /**
     * 重置连接状态
     */
    handleReset() {
      if (this.$hiprintReset) {
        this.$hiprintReset()
        this.updateStatus()
        this.$message.success('连接状态已重置')
      }
    },
    
    /**
     * 开始状态检查
     */
    startStatusCheck() {
      this.checkTimer = setInterval(() => {
        this.updateStatus()
      }, 2000) // 每2秒检查一次
    },
    
    /**
     * 停止状态检查
     */
    stopStatusCheck() {
      if (this.checkTimer) {
        clearInterval(this.checkTimer)
        this.checkTimer = null
      }
    }
  }
}
</script>

<style scoped>
.websocket-status {
  display: inline-block;
}

.status-indicator {
  display: flex;
  align-items: center;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 4px;
  transition: background-color 0.3s;
}

.status-indicator:hover {
  background-color: #f5f7fa;
}

.status-text {
  margin-left: 4px;
  font-size: 12px;
}

.status-details h4 {
  margin: 0 0 12px 0;
  color: #303133;
  font-size: 14px;
}

.status-info p {
  margin: 8px 0;
  font-size: 12px;
  color: #606266;
}

.status-info .el-button {
  margin-right: 8px;
  margin-top: 8px;
}

/* 图标动画 */
.el-icon-loading {
  animation: rotating 2s linear infinite;
}

@keyframes rotating {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}
</style>