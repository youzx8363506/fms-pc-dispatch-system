# hiprint WebSocket 连接优化使用指南

## 🔧 优化内容

### 1. 重连次数限制
- **最大重连次数**: 5次
- **超过限制**: 自动切换到模拟模式
- **重连间隔**: 递增延迟 (1秒、2秒、3秒...)

### 2. 连接状态管理
- **防重复连接**: 避免多次并发连接请求
- **状态追踪**: 实时监控连接、连接中、断开状态
- **超时处理**: 5秒连接超时自动断开

### 3. 错误处理优化
- **友好提示**: 清晰的中文错误信息和状态显示
- **日志优化**: 使用emoji图标增强可读性
- **静默降级**: 连接失败时自动切换到HTTP模式

## 📱 使用方法

### 在Vue组件中使用

```javascript
export default {
  async mounted() {
    // 方法1: 自动连接（推荐）
    try {
      await this.$hiprintConnect()
      console.log('hiprint连接成功')
    } catch (error) {
      console.log('连接失败，将使用模拟模式')
    }
    
    // 方法2: 检查状态
    const status = this.$hiprintStatus()
    console.log('连接状态:', status)
    
    // 方法3: 打印文档
    await this.$hiprintPrint(printData, template, printerName)
  },
  
  methods: {
    // 手动重置连接（如果需要）
    resetConnection() {
      this.$hiprintReset()
      this.$message.success('连接状态已重置')
    }
  }
}
```

### 添加状态监控组件

```vue
<template>
  <div>
    <!-- 显示连接状态 -->
    <WebSocketStatus :show-text="true" />
    
    <!-- 或者只显示图标 -->
    <WebSocketStatus />
  </div>
</template>

<script>
import WebSocketStatus from '@/components/WebSocketStatus.vue'

export default {
  components: {
    WebSocketStatus
  }
}
</script>
```

## 🎯 API参考

### Vue原型方法

| 方法 | 说明 | 返回值 |
|------|------|--------|
| `this.$hiprintConnect()` | 连接hiprint服务 | Promise<boolean> |
| `this.$hiprintStatus()` | 获取连接状态 | StatusObject |
| `this.$hiprintReset()` | 重置连接状态 | void |
| `this.$hiprintPrint(data, template, printer)` | 执行打印 | Promise |
| `this.$hiprintPreview(template, data)` | 预览打印 | void |

### 状态对象结构

```javascript
{
  isConnected: boolean,        // 是否已连接
  isConnecting: boolean,       // 是否正在连接
  reconnectAttempts: number,   // 当前重连次数
  maxReconnectAttempts: number,// 最大重连次数
  url: string                  // 连接地址
}
```

## ⚠️ 注意事项

### 1. hiprint客户端要求
- 确保hiprint客户端程序运行在localhost:17521端口
- 如果客户端未运行，系统会自动切换到模拟模式

### 2. 重连策略
- 系统会自动重连最多5次
- 每次重连间隔递增（1s, 2s, 3s, 4s, 5s）
- 超过5次后停止尝试，使用模拟模式

### 3. 性能考虑
- 避免频繁调用连接方法
- 使用`ensureConnection()`而不是直接`connect()`
- 在组件销毁时不需要手动断开连接

## 🔍 故障排除

### 常见问题

**Q: WebSocket连接一直失败怎么办？**
A: 
1. 检查hiprint客户端是否运行
2. 确认端口17521未被占用
3. 使用`this.$hiprintReset()`重置连接状态
4. 系统会自动使用模拟模式，不影响其他功能

**Q: 如何知道当前连接状态？**
A: 
1. 使用WebSocketStatus组件显示状态
2. 调用`this.$hiprintStatus()`获取详细状态
3. 查看浏览器控制台的连接日志

**Q: 能否调整重连次数？**
A: 
是的，可以修改hiprint.js中的maxReconnectAttempts属性

## 📋 日志说明

| 前缀 | 说明 |
|------|------|
| ✅ | 连接成功 |
| ⚠️ | 连接警告 |
| 🚫 | 达到重连上限 |
| 🔌 | 连接断开 |
| 📄 | 打印结果 |
| ⏰ | 连接超时 |
| 😱 | 连接异常 |
| 🔄 | 状态重置 |

这些日志帮助开发者快速定位连接问题。