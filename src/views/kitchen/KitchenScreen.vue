<template>
  <div class="kitchen-screen">
    <PageHeader
      title="厨房大屏"
      subtitle="按下单时间排序，实时掌握菜品制作进度"
      tag="后厨视图"
    >
      <template #actions>
        <el-button class="refresh-btn" type="warning" plain @click="reloadAll" :loading="loading">
          刷新
        </el-button>
      </template>
    </PageHeader>

    <el-row :gutter="20" class="columns-row">
      <!-- 待制作 -->
      <el-col :span="8">
        <div class="column">
          <div class="column-header waiting">
            <span class="column-title">待制作</span>
            <span class="column-count">{{ waitingOrders.length }} 单</span>
          </div>
          <div class="column-body">
            <transition-group name="order-list" tag="div">
              <div
                v-for="order in waitingOrders"
                :key="order.id"
                class="order-card"
                :class="{ 'status-changed': isOrderFlashing(order.id), 'order-card-urgent': isUrgentOrder(order) }"
              >
                <div class="order-main">
                  <div class="order-table">
                    桌位：{{ order.tableCode || getTableCode(order.tableId) }}
                  </div>
                  <div class="order-no">{{ order.orderNo }}</div>
                  <div class="order-meta">
                    <span>金额：¥{{ order.totalAmount?.toFixed(2) || '0.00' }}</span>
                    <span>下单：{{ formatOrderTime(order) }}</span>
                    <span>已等待：{{ getElapsedText(order) }}</span>
                    <span>开始人：{{ order.startedByName || '-' }}</span>
                  </div>
                </div>
                <div class="order-actions">
                  <el-button size="small" text class="action-secondary" @click="handleView(order)">详情</el-button>
                  <el-button class="action-main" type="warning" @click="handleStart(order)">
                    <el-icon style="margin-right:6px;"><VideoPlay /></el-icon>开始制作
                  </el-button>
                </div>
              </div>
            </transition-group>
            <div v-if="!waitingOrders.length && !loading" class="empty-hint">
              当前没有待制作的订单
            </div>
          </div>
        </div>
      </el-col>

      <!-- 制作中 -->
      <el-col :span="8">
        <div class="column">
          <div class="column-header preparing">
            <span class="column-title">制作中</span>
            <span class="column-count">{{ preparingOrders.length }} 单</span>
          </div>
          <div class="column-body">
            <transition-group name="order-list" tag="div">
              <div
                v-for="order in preparingOrders"
                :key="order.id"
                class="order-card"
                :class="{ 'status-changed': isOrderFlashing(order.id) }"
              >
                <div class="order-main">
                  <div class="order-table">
                    桌位：{{ order.tableCode || getTableCode(order.tableId) }}
                  </div>
                  <div class="order-no">{{ order.orderNo }}</div>
                  <div class="order-meta">
                    <span>金额：¥{{ order.totalAmount?.toFixed(2) || '0.00' }}</span>
                    <span>下单：{{ formatOrderTime(order) }}</span>
                    <span>制作中：{{ getElapsedText(order) }}</span>
                    <span>开始人：{{ order.startedByName || '-' }}</span>
                  </div>
                </div>
                <div class="order-actions">
                  <el-button size="small" text class="action-secondary" @click="handleView(order)">详情</el-button>
                  <el-button class="action-main" type="success" @click="handleComplete(order)">
                    <el-icon style="margin-right:6px;"><Check /></el-icon>完成出菜
                  </el-button>
                </div>
              </div>
            </transition-group>
            <div v-if="!preparingOrders.length && !loading" class="empty-hint">
              当前没有制作中的订单
            </div>
          </div>
        </div>
      </el-col>

      <!-- 已完成（当班） -->
      <el-col :span="8">
        <div class="column">
          <div class="column-header completed">
            <span class="column-title">已完成</span>
            <span class="column-count">{{ completedOrders.length }} 单</span>
          </div>
          <div class="column-body">
            <transition-group name="order-list" tag="div">
              <div
                v-for="order in completedOrders"
                :key="order.id"
                class="order-card"
                :class="{ 'status-changed': isOrderFlashing(order.id) }"
              >
                <div class="order-main">
                  <div class="order-table">
                    桌位：{{ order.tableCode || getTableCode(order.tableId) }}
                  </div>
                  <div class="order-no">{{ order.orderNo }}</div>
                  <div class="order-meta">
                    <span>金额：¥{{ order.totalAmount?.toFixed(2) || '0.00' }}</span>
                    <span>下单：{{ formatOrderTime(order) }}</span>
                    <span>总耗时：{{ getElapsedText(order) }}</span>
                    <span>完成人：{{ order.completedByName || '-' }}</span>
                  </div>
                </div>
                <div class="order-actions">
                  <el-button size="small" text class="action-secondary" @click="handleView(order)">详情</el-button>
                </div>
              </div>
            </transition-group>
            <div v-if="!completedOrders.length && !loading" class="empty-hint">
              当前暂无已完成订单
            </div>
          </div>
        </div>
      </el-col>
    </el-row>

    <!-- 预留：订单详情/制作页入口（当前仅查看信息） -->
    <el-dialog
      v-model="detailVisible"
      :title="`订单详情 - ${currentOrder?.orderNo || ''}`"
      width="860px"
      append-to-body
    >
      <el-descriptions v-if="currentOrder" :column="2" border>
        <el-descriptions-item label="订单号">
          {{ currentOrder.orderNo }}
        </el-descriptions-item>
        <el-descriptions-item label="桌位">
          {{ getTableCode(currentOrder.tableId) }}
        </el-descriptions-item>
        <el-descriptions-item label="客户姓名">
          {{ currentOrder.customerName || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="总金额">
          ¥{{ currentOrder.totalAmount?.toFixed(2) || '0.00' }}
        </el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="getStatusTagType(currentOrder.status)">
            {{ getStatusText(currentOrder.status) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="下单时间" :span="2">
          {{ formatOrderTime(currentOrder) }}
        </el-descriptions-item>
        <el-descriptions-item label="开始人">
          {{ currentOrder.startedByName || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="完成人">
          {{ currentOrder.completedByName || '-' }}
        </el-descriptions-item>
      </el-descriptions>

      <el-divider>菜品明细</el-divider>
      <el-table
        :data="currentOrder?.items || []"
        border
        stripe
        size="small"
        class="detail-items-table"
        empty-text="暂无菜品数据"
      >
        <el-table-column label="菜品名称" min-width="220">
          <template #default="{ row }">
            {{ row.menuItemName || `菜品${row.menuItemId || '-'}` }}
          </template>
        </el-table-column>
        <el-table-column prop="quantity" label="数量" width="90" align="center" />
      </el-table>

      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { kitchenApi } from '@/api/kitchen'
import { tableApi } from '@/api/operation'
import WebSocketClient from '@/utils/websocket'
import dayjs from 'dayjs'
import PageHeader from '@/components/PageHeader.vue'
import { Check, VideoPlay } from '@element-plus/icons-vue'

const router = useRouter()

// 数据
const allOrders = ref([])
const tables = ref([])
const loading = ref(false)

const detailVisible = ref(false)
const currentOrder = ref(null)

// WebSocket 连接
let wsClient = null

// 记录最近一次更新过的订单，用于给“刚变化的卡片”做短暂高亮提示
const orderFlashUntil = ref({})
const FLASH_DURATION_MS = 1200

// 规范化状态枚举，兼容后端/小程序的不同取值
function normalizeStatus(status) {
  const s = String(status || '').toUpperCase()
  // 后端实际状态：PENDING/PAID/PREPARING/COMPLETED/CANCELLED
  // 业务含义：PENDING 落在“待制作”列；PAID 为最终状态，不进入三列流程
  if (['PENDING', 'NEW', 'CREATED'].includes(s)) return 'PENDING'
  if (['PAID_SUCCESS', 'PAID'].includes(s)) return 'PAID'
  if (['COOKING', 'IN_PROGRESS', 'PREPARING'].includes(s)) return 'PREPARING'
  if (['DONE', 'FINISHED', 'COMPLETED'].includes(s)) return 'COMPLETED'
  if (['CANCELLED', 'CANCELED'].includes(s)) return 'CANCELLED'
  return status || 'PAID'
}

// 规范化推送过来的订单结构（填补 id、状态、时间等）
function normalizeIncomingOrder(data) {
  const incoming = { ...data }
  // ticket 列表接口返回字段名为 ticketStatus
  if (!incoming.status && incoming.ticketStatus) incoming.status = incoming.ticketStatus
  // ticketId 作为大屏展示/去重的主键
  if (!incoming.id && incoming.ticketId) incoming.id = incoming.ticketId
  // 兼容旧接口（orderId 也能被当作主键）
  if (!incoming.id && incoming.orderId) incoming.id = incoming.orderId
  incoming.status = normalizeStatus(incoming.status)
  // 统一落到 createdAt，便于后续排序/展示
  const t = getOrderTime(incoming)
  if (t && !incoming.createdAt) incoming.createdAt = t
  return incoming
}

// 计算属性：三列数据（按创建时间正序）
const waitingOrders = computed(() =>
  allOrders.value
    .filter(o => o.status !== 'CANCELLED' && o.status === 'PENDING')
    .sort((a, b) => {
      const ta = getOrderTime(a)
      const tb = getOrderTime(b)
      return new Date(ta || 0) - new Date(tb || 0)
    })
)

const preparingOrders = computed(() =>
  allOrders.value
    .filter(o => o.status !== 'CANCELLED' && o.status === 'PREPARING')
    .sort((a, b) => {
      const ta = getOrderTime(a)
      const tb = getOrderTime(b)
      return new Date(ta || 0) - new Date(tb || 0)
    })
)

const completedOrders = computed(() =>
  allOrders.value
    .filter(o => o.status === 'COMPLETED') // 取消单不进入已完成列
    .sort((a, b) => {
      const ta = getOrderTime(a)
      const tb = getOrderTime(b)
      // 已完成列：越晚完成/下单的越靠上（倒序）
      return new Date(tb || 0) - new Date(ta || 0)
    })
)

// 公共工具函数（与 Orders.vue 保持一致风格）
function getStatusText(status) {
  const statusMap = {
    PENDING: '待制作',
    PREPARING: '制作中',
    COMPLETED: '已完成',
    PAID: '已支付',
    CANCELLED: '已取消',
  }
  return statusMap[status] || status
}

function getStatusTagType(status) {
  const typeMap = {
    PENDING: 'warning',
    PREPARING: 'primary',
    COMPLETED: 'success',
    PAID: 'info',
    CANCELLED: 'danger',
  }
  return typeMap[status] || ''
}

function formatDateTime(dateTime) {
  if (!dateTime) return '-'
  return dayjs(dateTime).format('YYYY-MM-DD HH:mm:ss')
}

// 兼容不同后端字段的下单时间
function getOrderTime(order) {
  // ticket 列表/推送可能用 ticketCreatedAt 或 createdAt
  return order?.ticketCreatedAt || order?.createdAt || order?.createTime || order?.orderTime || order?.paidAt || order?.updatedAt || null
}

function formatOrderTime(order) {
  const t = getOrderTime(order)
  return t ? formatDateTime(t) : '-'
}

function getElapsedText(order) {
  const t = getOrderTime(order)
  if (!t) return '-'
  const mins = Math.max(0, dayjs().diff(dayjs(t), 'minute'))
  if (mins < 1) return '刚刚'
  if (mins < 60) return `${mins} 分钟`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m ? `${h} 小时 ${m} 分` : `${h} 小时`
}

function isUrgentOrder(order) {
  const t = getOrderTime(order)
  if (!t) return false
  // 超过 20 分钟仍未开始制作，标记为急单
  return order?.status === 'PENDING' && dayjs().diff(dayjs(t), 'minute') >= 20
}

function getTableCode(tableId) {
  if (!tableId) return '-'
  const table = tables.value.find(t => t.id === tableId)
  return table ? table.code : `桌位${tableId}`
}

// 加载桌位
async function loadTables() {
  try {
    const res = await tableApi.getTableList()
    tables.value = res.data || []
  } catch (e) {
    console.error('加载桌位失败:', e)
  }
}

// 判断订单是否是当日的
function isTodayOrder(order) {
  const t = getOrderTime(order)
  // 如果没有时间字段，假设是当日（避免 HTTP 接口返回的数据因缺时间被过滤）
  if (!t) return true
  const orderDate = dayjs(t)
  const today = dayjs()
  return orderDate.isSame(today, 'day')
}

// 需要在首次加载中包含到的后端状态（避免“只支付后才出现”）
const INITIAL_BACKEND_STATUSES = ['PENDING', 'PREPARING', 'COMPLETED']

// 加载订单（一次拿三种状态，只显示当日订单）
async function loadOrders() {
  loading.value = true
  try {
    // 并行请求多个状态（ticket），只显示当日订单/批次
    const requests = INITIAL_BACKEND_STATUSES.map(s => kitchenApi.getTicketList({ status: s }))
    const results = await Promise.allSettled(requests)

    // 汇总、归一、去重、只保留当日
    const collected = []
    for (const r of results) {
      if (r.status === 'fulfilled') {
        const list = Array.isArray(r.value?.data) ? r.value.data : []
        list.forEach(o => collected.push(normalizeIncomingOrder(o)))
      }
    }
    
    // 合并策略：保留已有的订单（WebSocket 推送的），用 HTTP 返回的数据更新它们
    const byId = new Map()
    // 先保留已有的订单（避免刷新时丢失 WebSocket 推送的订单）
    for (const o of allOrders.value) {
      if (!o) continue
      const id = o.id || o.ticketId || o.orderId
      if (!id) continue
      byId.set(id, { ...o })
    }
    // 再用 HTTP 返回的数据更新/新增
    for (const o of collected) {
      if (!o) continue
      const id = o.id || o.ticketId || o.orderId
      if (!id) continue
      if (!isTodayOrder(o)) continue
      const prev = byId.get(id) || {}
      byId.set(id, { ...prev, ...o })
    }
    allOrders.value = Array.from(byId.values())
  } catch (e) {
    console.error('加载厨房订单失败:', e)
    ElMessage.error('加载厨房订单失败')
  } finally {
    loading.value = false
  }
}

async function reloadAll() {
  await loadOrders()
}

// 操作：开始制作 / 完成出菜
async function handleStart(order) {
  try {
    await ElMessageBox.confirm(`确定开始制作桌位【${getTableCode(order.tableId)}】的订单吗？`, '提示', {
      confirmButtonText: '开始制作',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await kitchenApi.startTicket(order.id)
    ElMessage.success('已开始制作')
    await loadOrders()
    // 开始制作后，直接进入专注制作页
    router.push(`/kitchen/order/${order.id}/work`)
  } catch (e) {
    if (e !== 'cancel') {
      console.error('开始制作失败:', e)
      ElMessage.error('开始制作失败')
    }
  }
}

async function handleComplete(order) {
  try {
    await ElMessageBox.confirm(`确认该订单已完成出菜吗？`, '提示', {
      confirmButtonText: '完成出菜',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await kitchenApi.completeTicket(order.id)
    ElMessage.success('订单已完成出菜')
    await loadOrders()
  } catch (e) {
    if (e !== 'cancel') {
      console.error('完成出菜失败:', e)
      ElMessage.error('完成出菜失败')
    }
  }
}

async function fetchTicketDetailById(id) {
  const requests = INITIAL_BACKEND_STATUSES.map(s => kitchenApi.getTicketList({ status: s }))
  const results = await Promise.allSettled(requests)
  const collected = []
  for (const r of results) {
    if (r.status === 'fulfilled') {
      const list = Array.isArray(r.value?.data) ? r.value.data : []
      collected.push(...list)
    }
  }
  const raw = collected.find(t => t.ticketId === id || t.id === id) || null
  return raw ? normalizeIncomingOrder(raw) : null
}

// 查看详情：优先使用最新 ticket 数据，保证能看到菜品明细
async function handleView(order) {
  let latest = null
  try {
    latest = await fetchTicketDetailById(order.id)
  } catch (e) {
    console.warn('加载详情失败，使用当前卡片数据兜底:', e)
  }
  currentOrder.value = latest || order
  detailVisible.value = true
}

function isOrderFlashing(orderId) {
  const t = orderFlashUntil.value[orderId]
  if (!t) return false
  return Date.now() - t < FLASH_DURATION_MS
}

// 按 tickets 快照覆盖刷新（与文档对齐：收到任意相关消息时，用 tickets 快照作为渲染准数据）
function applyTicketsSnapshot(message) {
  const orderId = message?.orderId
  const tickets = Array.isArray(message?.tickets) ? message.tickets : null
  if (!tickets) return false

  const normalizedTickets = tickets
    .map((t) =>
      normalizeIncomingOrder({
        ...t,
        orderId: orderId ?? t.orderId,
        orderNo: message?.orderNo ?? t.orderNo,
        tableId: message?.tableId ?? t.tableId,
        totalAmount: message?.totalAmount ?? t.totalAmount,
        customerName: message?.customerName ?? t.customerName,
        remark: message?.remark ?? t.remark,
      })
    )
    .filter(Boolean)

  // 覆盖刷新：同一个 orderId 下的 tickets 以快照为准
  if (orderId != null) {
    allOrders.value = allOrders.value.filter((o) => (o.orderId ?? o.orderID) !== orderId)
  }

  allOrders.value = [...allOrders.value, ...normalizedTickets]

  // 高亮快照里涉及到的 ticket 卡片（可选：让后厨更快看到变化）
  normalizedTickets.forEach((t) => {
    if (t?.id != null) orderFlashUntil.value[t.id] = Date.now()
  })

  return true
}

// 初始化 WebSocket 连接
function initWebSocket() {
  const wsUrl = `ws://localhost:8080/ws/kitchen-screen`
  wsClient = new WebSocketClient(wsUrl, {
    reconnectInterval: 3000,
    maxReconnectAttempts: 5,
  })

  // 监听订单更新消息
  wsClient.onMessage = (data) => {
    console.log('收到厨房订单更新:', data)

    // 文档要求：收到任意相关消息时，用 tickets 快照覆盖刷新（避免 STATUS_CHANGED 字段缺失导致渲染错误）
    const applied = applyTicketsSnapshot(data)
    if (applied) return

    // 兜底：如果没有 tickets 字段，就退回旧逻辑做最小更新
    const normalized = normalizeIncomingOrder(data)
    const id = normalized.id || normalized.orderId
    if (!id) return

    const idx = allOrders.value.findIndex((o) => (o.id || o.ticketId || o.orderId) === id)
    if (idx > -1) {
      allOrders.value[idx] = { ...allOrders.value[idx], ...normalized }
    } else {
      allOrders.value.push(normalized)
    }

    orderFlashUntil.value[id] = Date.now()
  }

  wsClient.onOpen = () => {
    console.log('厨房大屏 WebSocket 连接成功')
  }

  wsClient.onError = (error) => {
    console.error('厨房大屏 WebSocket 错误:', error)
  }

  wsClient.connect()
}

// 加载单个订单详情（用于 WebSocket 更新）
async function loadOrderDetail(orderId) {
  try {
    // 兼容 ticket 详情：没有单独 ticketDetail 接口时，兜底拉取 ticket 列表后匹配
    const normalized = await fetchTicketDetailById(orderId)
    if (!normalized) return
    if (!isTodayOrder(normalized)) return

    const idx = allOrders.value.findIndex(o => (o.id || o.ticketId || o.orderId) === orderId)
    if (idx > -1) {
      allOrders.value[idx] = { ...allOrders.value[idx], ...normalized }
    } else {
      allOrders.value.push(normalized)
    }
  } catch (e) {
    console.error('加载订单详情失败:', e)
  }
}

onMounted(async () => {
  await loadTables()
  await loadOrders()
  initWebSocket()
})

onUnmounted(() => {
  if (wsClient) {
    wsClient.close()
  }
})
</script>

<style scoped>
.kitchen-screen {
  padding: 0;
}

.columns-row {
  min-height: 400px;
}

.column {
  background: var(--bg-card, #ffffff);
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
  display: flex;
  flex-direction: column;
  height: 100%;
}

.column-header {
  padding: 12px 16px;
  border-bottom: 1px solid var(--border-color-light, #ebeef5);
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 500;
}

.column-header.waiting {
  border-top-left-radius: 8px;
  border-top-right-radius: 8px;
  background: rgba(250, 190, 88, 0.12);
}

.column-header.preparing {
  border-top-left-radius: 8px;
  border-top-right-radius: 8px;
  background: rgba(64, 158, 255, 0.12);
}

.column-header.completed {
  border-top-left-radius: 8px;
  border-top-right-radius: 8px;
  background: rgba(103, 194, 58, 0.12);
}

.column-title {
  font-size: 14px;
}

.column-count {
  font-size: 12px;
  color: var(--text-color-secondary, #909399);
}

.column-body {
  padding: 12px;
  max-height: 1000px;
  overflow-y: auto;
}

.order-card {
  border-radius: 10px;
  border: 1px solid var(--border-color-light, #ebeef5);
  padding: 10px 12px;
  margin-bottom: 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: all 0.2s ease;
  background: #ffffff;
}

.order-card-urgent {
  border-color: #e6a23c;
  box-shadow: 0 0 0 1px rgba(230, 162, 60, 0.25);
}

.order-card:hover {
  box-shadow: 0 4px 12px rgba(212, 175, 55, 0.15);
  transform: translateY(-1px);
}

.order-main {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.order-table {
  font-size: 14px;
  font-weight: 600;
  color: var(--primary-color, #d4af37);
}

.order-no {
  font-size: 12px;
  color: var(--text-color-secondary, #909399);
}

.order-meta {
  font-size: 12px;
  color: var(--text-color-regular, #606266);
  display: flex;
  flex-direction: column;
}

.order-actions {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  min-width: 140px;
}

.action-secondary {
  color: var(--text-color-secondary, #909399);
}

.action-main {
  font-weight: 700;
  border-radius: 10px;
  height: 36px;
  padding: 0 14px;
}

.detail-items-table {
  margin-top: 8px;
}

.refresh-btn {
  height: 34px;
  padding: 0 14px;
  border-radius: 9px;
  font-weight: 600;
}

.empty-hint {
  margin-top: 40px;
  text-align: center;
  font-size: 12px;
  color: var(--text-color-secondary, #909399);
}

/* 订单列表过渡动画 */
.order-list-enter-active,
.order-list-leave-active {
  transition: all 0.3s ease;
}

.order-list-enter-from {
  opacity: 0;
  transform: translateY(-10px) scale(0.95);
}

.order-list-leave-to {
  opacity: 0;
  transform: translateX(20px) scale(0.95);
}

.order-list-move {
  transition: transform 0.3s ease;
}

/* 订单状态变化时的闪烁效果 */
.order-card.status-changed {
  animation: statusChange 0.6s ease-out;
}

@keyframes statusChange {
  0%, 100% {
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }
  50% {
    box-shadow: 0 0 0 2px rgba(212, 175, 55, 0.25), 0 10px 24px rgba(212, 175, 55, 0.25);
  }
}

/* 恢复到初始高度策略，无需额外响应式覆盖 */
</style>

