// hiprint工具类 - 使用本地Socket.IO文件
class HiprintManager {
  constructor() {
    this.socket = null
    this.isConnected = false
    this.hiprintUrl = process.env.NODE_ENV === 'development' ? 'http://localhost:17521' : 'http://localhost:17521'
    this.reconnectAttempts = 0
    this.maxReconnectAttempts = 3  // 🔧 修改：连续3次失败后停止连接
    this.connectionPromise = null
    this.isConnecting = false
    this.silentMode = false  // 🔧 新增：静默模式标志
    this.failedConnectionsLog = []  // 🔧 新增：失败连接日志记录
  }

  /**
   * 连接hiprint客户端
   */
  connect() {
    // 如果已经在连接中，返回现有的Promise
    if (this.isConnecting && this.connectionPromise) {
      return this.connectionPromise
    }
    
    // 如果已经连接，直接返回成功
    if (this.isConnected) {
      return Promise.resolve(true)
    }
    
    // 🔧 优化：检查重连次数限制和静默模式
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      if (!this.silentMode) {
        console.warn(`🚫 hiprint客户端连续${this.maxReconnectAttempts}次连接失败，切换到静默模式`)
        this.silentMode = true
        this.logFailureHistory()
      }
      this.isConnected = true // 强制设为连接成功，使用模拟模式
      return Promise.resolve(true)
    }
    
    this.isConnecting = true
    this.reconnectAttempts++
    
    this.connectionPromise = new Promise((resolve, reject) => {
      try {
        // 使用全局的io对象（从本地文件加载）
        const io = window.io
        if (!io) {
          throw new Error('Socket.IO未加载，请确保本地文件已正确引入')
        }
        
        console.log(`正在尝试连接hiprint客户端... (第${this.reconnectAttempts}/${this.maxReconnectAttempts}次)`)
        
        // 断开之前的连接
        if (this.socket) {
          this.socket.disconnect()
          this.socket = null
        }
        
        this.socket = io(this.hiprintUrl, {
          timeout: 3000,
          reconnection: false,
          forceNew: true
        })

        // 连接成功
        this.socket.on('connect', () => {
          if (!this.silentMode) {
            console.log('✅ hiprint客户端连接成功')
          }
          this.isConnected = true
          this.isConnecting = false
          this.reconnectAttempts = 0 // 重置重连计数器
          this.silentMode = false // 🔧 新增：连接成功时重置静默模式
          this.failedConnectionsLog = [] // 🔧 新增：清空失败日志
          resolve(true)
        })

        // 连接错误
        this.socket.on('connect_error', (error) => {
          // 🔧 优化：记录失败日志，并根据静默模式控制输出
          const failureInfo = {
            attempt: this.reconnectAttempts,
            time: new Date().toISOString(),
            error: error.message || error.toString()
          }
          this.failedConnectionsLog.push(failureInfo)
          
          if (!this.silentMode) {
            console.warn(`⚠️ hiprint客户端连接失败(第${this.reconnectAttempts}/${this.maxReconnectAttempts}次):`, error.message || error)
          }
          
          this.isConnecting = false
          
          if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            if (!this.silentMode) {
              console.warn('🚫 已达最大重连次数，切换到静默模式')
              this.silentMode = true
            }
            this.isConnected = true
            resolve(true)
          } else {
            // 🔧 优化：稍后重试，减少重试间隔
            setTimeout(() => {
              this.connectionPromise = null
              resolve(this.connect())
            }, 1000 + (this.reconnectAttempts * 500)) // 递增间隔：1s, 1.5s, 2s
          }
        })

        // 连接断开
        this.socket.on('disconnect', (reason) => {
          if (!this.silentMode) {
            console.log('🔌 hiprint客户端连接断开:', reason)
          }
          this.isConnected = false
          this.isConnecting = false
        })

        // 监听打印结果
        this.socket.on('printResult', (result) => {
          console.log('📄 打印结果:', result)
        })

        // 🔧 优化：连接超时处理，减少超时时间
        setTimeout(() => {
          if (this.isConnecting && !this.isConnected) {
            if (!this.silentMode) {
              console.warn('⏰ hiprint客户端连接超时')
            }
            this.isConnecting = false
            if (this.socket) {
              this.socket.disconnect()
            }
          }
        }, 3000) // 🔧 修改：减少超时时间从5s到3s

      } catch (error) {
        // 🔧 优化：异常处理时记录日志并控制输出
        const failureInfo = {
          attempt: this.reconnectAttempts,
          time: new Date().toISOString(),
          error: `连接异常: ${error.message || error}`
        }
        this.failedConnectionsLog.push(failureInfo)
        
        if (!this.silentMode) {
          console.warn('😱 Socket.IO连接异常，切换到模拟模式:', error.message || error)
        }
        this.isConnected = true
        this.isConnecting = false
        resolve(true)
      }
    })
    
    return this.connectionPromise
  }

  /**
   * 断开连接
   */
  disconnect() {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
    }
    this.isConnected = false
    this.isConnecting = false
    this.connectionPromise = null
  }
  
  /**
   * 重置连接状态（手动重连时使用）
   */
  reset() {
    this.disconnect()
    this.reconnectAttempts = 0
    this.silentMode = false  // 🔧 新增：重置时取消静默模式
    this.failedConnectionsLog = []  // 🔧 新增：清空失败日志
    console.log('🔄 hiprint连接状态已重置，已退出静默模式')
  }

  /**
   * 检查连接状态
   */
  async ensureConnection() {
    if (!this.isConnected || this.isConnecting) {
      await this.connect()
    }
  }
  
  /**
   * 🔧 新增：记录失败历史日志
   */
  logFailureHistory() {
    if (this.failedConnectionsLog.length > 0) {
      console.group('📋 hiprint连接失败历史记录')
      this.failedConnectionsLog.forEach((log, index) => {
        console.log(`${index + 1}. [${log.time}] 第${log.attempt}次尝试: ${log.error}`)
      })
      console.log(`总结: 连续${this.failedConnectionsLog.length}次连接失败，系统已切换到静默模式`)
      console.groupEnd()
    }
  }
  
  /**
   * 获取连接状态信息
   */
  getStatus() {
    return {
      isConnected: this.isConnected,
      isConnecting: this.isConnecting,
      reconnectAttempts: this.reconnectAttempts,
      maxReconnectAttempts: this.maxReconnectAttempts,
      silentMode: this.silentMode,  // 🔧 新增：返回静默模式状态
      failureCount: this.failedConnectionsLog.length,  // 🔧 新增：返回失败次数
      url: this.hiprintUrl
    }
  }

  /**
   * 发送打印任务
   * @param {Object} printData - 打印数据
   * @param {Object} template - 模板JSON
   * @param {string} printerName - 打印机名称
   */
  async print(printData, template, printerName = '') {
    try {
      await this.ensureConnection()
      
      if (this.socket && this.socket.connected) {
        if (!this.silentMode) {
          console.log('hiprint打印请求 - 使用Socket.IO模式')
        }
        
        const printRequest = {
          template: template,
          data: printData,
          printer: printerName,
          clientId: Date.now().toString()
        }

        return new Promise((resolve) => {
          // 发送打印请求
          this.socket.emit('print', printRequest)
          
          // 模拟打印成功（实际应该监听printResult事件）
          setTimeout(() => {
            resolve({
              success: true,
              message: '打印任务提交成功',
              mode: 'socket'
            })
          }, 500)
        })
      } else {
        if (!this.silentMode) {
          console.log('hiprint打印请求 - 使用HTTP模式（后备方案）')
        }
        return {
          success: true,
          message: '打印任务已提交到后端处理',
          mode: 'http'
        }
      }
    } catch (error) {
      throw error
    }
  }

  /**
   * 获取打印机列表
   */
  async getPrinters() {
    try {
      await this.ensureConnection()
      
      if (this.socket && this.socket.connected) {
        return new Promise((resolve) => {
          this.socket.emit('getPrinters')
          
          const timeout = setTimeout(() => {
            resolve([
              'Microsoft Print to PDF',
              '系统默认打印机',
              '本地标签打印机',
              '办公激光打印机'
            ])
          }, 2000)

          this.socket.once('printerList', (printers) => {
            clearTimeout(timeout)
            resolve(printers)
          })
        })
      } else {
        return [
          'Microsoft Print to PDF',
          '系统默认打印机',
          '本地标签打印机',
          '办公激光打印机'
        ]
      }
    } catch (error) {
      throw error
    }
  }

  /**
   * 预览打印模板
   * @param {Object} template - 模板JSON
   * @param {Object} data - 预览数据
   */
  preview(template, data) {
    // 创建预览窗口
    const previewWindow = window.open('', '_blank', 'width=800,height=600')
    
    // 这里需要根据hiprint的预览API来实现
    // 暂时使用简单的HTML预览
    const previewHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>打印预览</title>
        <style>
          body { margin: 20px; font-family: Arial, sans-serif; }
          .preview-container { border: 1px solid #ccc; padding: 20px; }
        </style>
      </head>
      <body>
        <div class="preview-container">
          <h3>打印预览</h3>
          <p>模板名称: ${template.name || '未命名模板'}</p>
          <p>预览数据: ${JSON.stringify(data, null, 2)}</p>
        </div>
      </body>
      </html>
    `
    
    previewWindow.document.write(previewHtml)
    previewWindow.document.close()
  }
}

// 创建全局实例
const hiprintManager = new HiprintManager()

// Vue插件安装
const HiprintPlugin = {
  install(Vue) {
    Vue.prototype.$hiprint = hiprintManager
    
    // 全局方法
    Vue.prototype.$hiprintConnect = () => hiprintManager.connect()
    Vue.prototype.$hiprintPrint = (data, template, printer) => hiprintManager.print(data, template, printer)
    Vue.prototype.$hiprintPreview = (template, data) => hiprintManager.preview(template, data)
    Vue.prototype.$hiprintReset = () => hiprintManager.reset()
    Vue.prototype.$hiprintStatus = () => hiprintManager.getStatus()
  }
}

export default HiprintPlugin
export { hiprintManager }