<template>
  <div class="order-work-page">
    <PageHeader
      title="批次制作"
      :subtitle="`订单号：${ticketDetail?.orderNo || '-'}`"
      tag="Kitchen"
    >
      <template #actions>
        <el-button type="text" @click="goBack" class="back-btn">
          <el-icon><ArrowLeft /></el-icon>
          返回大屏
        </el-button>
      </template>
    </PageHeader>

    <div class="work-summary" v-if="ticketDetail">
      <div class="summary-item">
        <div class="summary-label">当前状态</div>
        <div class="summary-value">
          <el-tag :type="getStatusTagType(ticketDetail.status)" size="large">
            {{ getStatusText(ticketDetail.status) }}
          </el-tag>
        </div>
      </div>
      <div class="summary-item">
        <div class="summary-label">桌位</div>
        <div class="summary-value">{{ getTableCode(ticketDetail.tableId) }}</div>
      </div>
      <div class="summary-item">
        <div class="summary-label">总金额</div>
        <div class="summary-value">¥{{ ticketDetail.totalAmount?.toFixed(2) || '0.00' }}</div>
      </div>
      <div class="summary-item">
        <div class="summary-label">下单时间</div>
        <div class="summary-value">{{ formatOrderTime(ticketDetail) }}</div>
      </div>
    </div>

    <div class="work-content" v-loading="loading">
      <div class="dishes-section">
        <h3 class="section-title">菜品清单</h3>
        <div class="dishes-list">
          <div
            v-for="item in ticketDetail?.items || []"
            :key="item.id || item.menuItemId"
            class="dish-item"
          >
            <div class="dish-info">
              <div class="dish-name">{{ item.menuItemName || `菜品${item.menuItemId}` }}</div>
              <div class="dish-specs">
                <span class="dish-quantity">数量：{{ item.quantity }}</span>
                <span
                  v-if="item.price !== undefined && item.price !== null"
                  class="dish-price"
                >
                  单价：¥{{ Number(item.price).toFixed(2) }}
                </span>
                <span
                  v-if="item.subtotal !== undefined && item.subtotal !== null"
                  class="dish-subtotal"
                >
                  小计：¥{{ Number(item.subtotal).toFixed(2) }}
                </span>
              </div>
            </div>
            <div class="dish-status">
              <el-tag
                :type="getStatusTagType(ticketDetail?.status)"
                size="large"
              >
                {{ getStatusText(ticketDetail?.status) }}
              </el-tag>
            </div>
          </div>
        </div>
      </div>

      <div class="order-details-section">
        <h3 class="section-title">订单信息</h3>
        <el-descriptions :column="2" border>
          <el-descriptions-item label="订单号">
            {{ ticketDetail?.orderNo || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="桌位">
            {{ getTableCode(ticketDetail?.tableId) }}
          </el-descriptions-item>
          <el-descriptions-item label="客户姓名">
            {{ ticketDetail?.customerName || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="支付方式">
            {{ getPaymentMethodText(ticketDetail?.paymentMethod) }}
          </el-descriptions-item>
          <el-descriptions-item label="总金额">
            ¥{{ ticketDetail?.totalAmount?.toFixed(2) || '0.00' }}
          </el-descriptions-item>
          <el-descriptions-item label="下单时间">
            {{ formatOrderTime(ticketDetail) }}
          </el-descriptions-item>
        </el-descriptions>
      </div>
    </div>

    <!-- 固定底部悬浮大圆按钮：后厨场景优先保证可见性和可点击性 -->
    <div v-if="ticketDetail?.status === 'PENDING' || ticketDetail?.status === 'PREPARING'" class="quick-action-bar">
      <el-button
        v-if="ticketDetail?.status === 'PENDING'"
        type="primary"
        class="quick-action-btn quick-action-btn-round"
        :loading="actionLoading"
        @click="handleStart"
      >
        开始制作
      </el-button>
      <el-button
        v-else
        type="success"
        class="quick-action-btn quick-action-btn-round quick-action-btn-emphasis"
        :loading="actionLoading"
        @click="handleComplete"
      >
        完成出菜
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowLeft } from '@element-plus/icons-vue'
import { kitchenApi } from '@/api/kitchen'
import { tableApi } from '@/api/operation'
import WebSocketClient from '@/utils/websocket'
import dayjs from 'dayjs'
import PageHeader from '@/components/PageHeader.vue'

const route = useRoute()
const router = useRouter()

const ticketId = ref(route.params.id)
const ticketDetail = ref(null)
const tables = ref([])
const loading = ref(false)
const actionLoading = ref(false)

// WebSocket 连接（用于实时更新订单状态）
let wsClient = null

// 工具函数
function getStatusText(status) {
  const statusMap = {
    PENDING: '待制作',
    PREPARING: '制作中',
    COMPLETED: '已完成',
  }
  return statusMap[status] || status
}

function getStatusTagType(status) {
  const typeMap = {
    PENDING: 'warning',
    PREPARING: 'primary',
    COMPLETED: 'success',
  }
  return typeMap[status] || ''
}

// 已移除：菜品没有独立状态，使用订单级别状态

function getPaymentMethodText(method) {
  const methodMap = {
    CASH: '现金',
    WECHAT: '微信支付',
    ALIPAY: '支付宝',
    CARD: '银行卡',
  }
  return methodMap[method] || method || '-'
}

function formatDateTime(dateTime) {
  if (!dateTime) return '-'
  return dayjs(dateTime).format('YYYY-MM-DD HH:mm:ss')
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

// 票据/批次详情（使用 ticket list 兜底匹配 ticketId）
function normalizeTicket(raw) {
  const t = { ...raw }
  t.status = t.ticketStatus || t.status
  t.id = t.ticketId || t.id
  return t
}

function formatOrderTime(ticket) {
  const t = ticket?.ticketCreatedAt || ticket?.createdAt || ticket?.orderCreatedAt || null
  return t ? formatDateTime(t) : '-'
}

async function loadTicketDetail() {
  loading.value = true
  try {
    const statuses = ['PENDING', 'PREPARING', 'COMPLETED']
    const requests = statuses.map(s => kitchenApi.getTicketList({ status: s }))
    const results = await Promise.allSettled(requests)

    const collected = []
    for (const r of results) {
      if (r.status === 'fulfilled') {
        const list = Array.isArray(r.value?.data) ? r.value.data : []
        collected.push(...list)
      }
    }

    const raw = collected.find(t => String(t.ticketId) === String(ticketId.value) || String(t.id) === String(ticketId.value)) || null
    ticketDetail.value = raw ? normalizeTicket(raw) : null
  } catch (e) {
    console.error('加载批次详情失败:', e)
    ElMessage.error('加载批次详情失败')
  } finally {
    loading.value = false
  }
}

// 开始制作
async function handleStart() {
  try {
    await ElMessageBox.confirm(
      `确定开始制作桌位【${getTableCode(ticketDetail.value?.tableId)}】的批次吗？`,
      '提示',
      {
        confirmButtonText: '开始制作',
        cancelButtonText: '取消',
        type: 'warning',
      }
    )
    actionLoading.value = true
    await kitchenApi.startTicket(ticketId.value)
    ElMessage.success('已开始制作')
    await loadTicketDetail()
  } catch (e) {
    if (e !== 'cancel') {
      console.error('开始制作失败:', e)
      ElMessage.error('开始制作失败')
    }
  } finally {
    actionLoading.value = false
  }
}

// 完成出菜
async function handleComplete() {
  try {
    actionLoading.value = true
    await kitchenApi.completeTicket(ticketId.value)
    ElMessage.success('订单已完成出菜')
    // 完成出菜后，自动返回厨房大屏
    goBack()
  } catch (e) {
    console.error('完成出菜失败:', e)
    ElMessage.error('完成出菜失败')
  } finally {
    actionLoading.value = false
  }
}

// 返回大屏
function goBack() {
  router.push('/kitchen/screen')
}

// 初始化 WebSocket（用于实时更新订单状态）
function initWebSocket() {
  const wsUrl = `ws://localhost:8080/ws/kitchen-screen`
  wsClient = new WebSocketClient(wsUrl, {
    reconnectInterval: 3000,
    maxReconnectAttempts: 5,
  })

  wsClient.onMessage = (data) => {
    // 如果收到当前批次的更新，重新加载批次详情
    if (data.ticketId && data.ticketId.toString() === ticketId.value.toString()) {
      console.log('收到当前订单更新:', data)
      loadTicketDetail()
    }
  }

  wsClient.onOpen = () => {
    console.log('专注制作页 WebSocket 连接成功')
  }

  wsClient.connect()
}

onMounted(async () => {
  await loadTables()
  await loadTicketDetail()
  initWebSocket()
})

onUnmounted(() => {
  if (wsClient) {
    wsClient.close()
  }
})
</script>

<style scoped>
.order-work-page {
  padding: 0;
  min-height: calc(100vh - 84px);
  /* 使用全局应用背景，避免本页灰底遮挡顶部金色渐变 */
  background: var(--bg-app, #f5f7fa);
}

.back-btn {
  font-size: 14px;
  color: var(--text-color-regular, #606266);
  padding: 8px 12px;
}

.back-btn:hover {
  color: var(--primary-color, #d4af37);
}

.work-summary {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 14px;
}

.summary-item {
  background: #ffffff;
  border: 1px solid #ebeef5;
  border-radius: 10px;
  padding: 10px 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.summary-label {
  font-size: 12px;
  color: #909399;
  margin-bottom: 6px;
}

.summary-value {
  font-size: 18px;
  font-weight: 700;
  color: #303133;
  line-height: 1.2;
}

.work-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding-bottom: 96px;
}

.dishes-section,
.order-details-section {
  background: #ffffff;
  padding: 20px 24px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
}

.section-title {
  margin: 0 0 16px 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--text-color-primary, #303133);
  padding-bottom: 12px;
  border-bottom: 2px solid var(--primary-color, #d4af37);
}

.dishes-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.dish-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border: 1px solid var(--border-color-light, #ebeef5);
  border-radius: 8px;
  transition: all 0.2s ease;
}

.dish-item:hover {
  box-shadow: 0 2px 8px rgba(212, 175, 55, 0.15);
  transform: translateY(-1px);
}

.dish-info {
  flex: 1;
}

.dish-name {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-color-primary, #303133);
  margin-bottom: 8px;
}

.dish-specs {
  display: flex;
  gap: 16px;
  font-size: 14px;
  color: var(--text-color-regular, #606266);
}

.dish-quantity,
.dish-price,
.dish-subtotal {
  display: inline-block;
}

.dish-status {
  margin-left: 16px;
}

.quick-action-bar {
  position: fixed;
  left: 50%;
  transform: translateX(-50%);
  bottom: 76px;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 40;
}

.quick-action-btn {
  font-size: 32px;
  font-weight: 700;
  letter-spacing: 1px;
}

.quick-action-btn-round {
  width: 200px;
  height: 200px;
  border-radius: 999px;
  padding: 0;
  box-shadow: 0 14px 30px rgba(0, 0, 0, 0.22);
}

.quick-action-btn-emphasis {
  box-shadow: 0 14px 30px rgba(103, 194, 58, 0.4);
}

/* 响应式布局 */
@media (max-width: 768px) {
  .work-summary {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .summary-value {
    font-size: 16px;
  }

  .work-content {
    padding-bottom: 260px;
  }

  .dish-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .dish-status {
    margin-left: 0;
    width: 100%;
    text-align: right;
  }

  .quick-action-bar {
    bottom: 48px;
  }

  .quick-action-btn-round {
    width: 118px;
    height: 118px;
    font-size: 18px;
  }
}
</style>
