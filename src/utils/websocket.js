/**
 * WebSocket工具类
 * 支持自动重连、心跳检测
 */
class WebSocketClient {
  constructor(url, options = {}) {
    this.url = url
    this.options = {
      reconnectInterval: 3000, // 重连间隔（毫秒）
      maxReconnectAttempts: 5, // 最大重连次数
      heartbeatInterval: 30000, // 心跳间隔（毫秒）
      ...options,
    }
    this.ws = null
    this.reconnectAttempts = 0
    this.heartbeatTimer = null
    this.messageHandlers = []
    this.isManualClose = false
  }
  
  // 连接
  connect() {
    try {
      this.ws = new WebSocket(this.url)
      
      this.ws.onopen = () => {
        console.log('WebSocket连接成功:', this.url)
        this.reconnectAttempts = 0
        this.startHeartbeat()
        this.onOpen()
      }
      
      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          this.onMessage(data)
          // 触发所有消息处理器
          this.messageHandlers.forEach(handler => handler(data))
        } catch (error) {
          console.error('解析WebSocket消息失败:', error)
        }
      }
      
      this.ws.onerror = (error) => {
        console.error('WebSocket错误:', error)
        this.onError(error)
      }
      
      this.ws.onclose = () => {
        console.log('WebSocket连接关闭')
        this.stopHeartbeat()
        this.onClose()
        
        // 如果不是手动关闭，则尝试重连
        if (!this.isManualClose) {
          this.reconnect()
        }
      }
    } catch (error) {
      console.error('WebSocket连接失败:', error)
      this.reconnect()
    }
  }
  
  // 重连
  reconnect() {
    if (this.reconnectAttempts >= this.options.maxReconnectAttempts) {
      console.error('WebSocket重连次数已达上限')
      return
    }
    
    this.reconnectAttempts++
    console.log(`WebSocket重连中... (${this.reconnectAttempts}/${this.options.maxReconnectAttempts})`)
    
    setTimeout(() => {
      this.connect()
    }, this.options.reconnectInterval)
  }
  
  // 心跳检测
  startHeartbeat() {
    this.heartbeatTimer = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'ping' }))
      }
    }, this.options.heartbeatInterval)
  }
  
  stopHeartbeat() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer)
      this.heartbeatTimer = null
    }
  }
  
  // 发送消息
  send(data) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data))
    } else {
      console.warn('WebSocket未连接，无法发送消息')
    }
  }
  
  // 关闭连接
  close() {
    this.isManualClose = true
    if (this.ws) {
      this.ws.close()
    }
  }
  
  // 添加消息处理器
  onMessage(handler) {
    this.messageHandlers.push(handler)
  }
  
  // 移除消息处理器
  offMessage(handler) {
    const index = this.messageHandlers.indexOf(handler)
    if (index > -1) {
      this.messageHandlers.splice(index, 1)
    }
  }
  
  // 生命周期钩子（可被子类重写）
  onOpen() {}
  onMessage(data) {}
  onError(error) {}
  onClose() {}
  
  // 获取连接状态
  getReadyState() {
    return this.ws?.readyState
  }
  
  // 检查是否已连接
  isConnected() {
    return this.ws?.readyState === WebSocket.OPEN
  }
}

export default WebSocketClient
