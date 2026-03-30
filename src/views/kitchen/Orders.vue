<template>
  <div class="kitchen-orders-page">
    <PageHeader
      title="后厨订单管理"
      subtitle="按批次追踪制作进度，支持开始制作与完成出菜。"
      tag="Kitchen"
    >
      <template #actions>
        <el-button class="neutral-btn" @click="loadOrders">刷新</el-button>
      </template>
    </PageHeader>
    <el-card>
      <!-- 筛选条件 -->
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="订单状态">
          <el-select v-model="searchForm.status" placeholder="全部" clearable style="width: 150px;" @change="handleSearch">
            <el-option label="待制作" value="PENDING" />
            <el-option label="制作中" value="PREPARING" />
            <el-option label="已完成" value="COMPLETED" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button class="gold-accent-btn" @click="handleSearch">查询</el-button>
          <el-button class="neutral-btn" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
      
      <!-- 订单列表表格 -->
      <el-table :data="orders" v-loading="loading" border stripe>
        <el-table-column prop="orderNo" label="订单号" width="150" />
        <el-table-column label="桌位" width="100">
          <template #default="{ row }">
            {{ getTableCode(row.tableId) }}
          </template>
        </el-table-column>
        <el-table-column prop="customerName" label="客户姓名" width="120" />
        <el-table-column prop="totalAmount" label="总金额" width="120">
          <template #default="{ row }">
            ¥{{ row.totalAmount?.toFixed(2) || '0.00' }}
          </template>
        </el-table-column>
        <el-table-column prop="paymentMethod" label="支付方式" width="100">
          <template #default="{ row }">
            {{ getPaymentMethodText(row.paymentMethod) }}
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusTagType(row.status)">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="startedByName" label="开始人" width="120" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.startedByName || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="completedByName" label="完成人" width="120" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.completedByName || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="180">
          <template #default="{ row }">
            {{ formatDateTime(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="250" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click="handleViewDetail(row)">详情</el-button>
            <el-button
              v-if="row.status === 'PENDING'"
              size="small"
              type="primary"
              @click="handleStartOrder(row)"
            >
              开始制作
            </el-button>
            <el-button
              v-if="row.status === 'PREPARING'"
              size="small"
              type="success"
              @click="handleCompleteOrder(row)"
            >
              完成出菜
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      
      <!-- 订单详情对话框 -->
      <el-dialog
        v-model="detailDialogVisible"
        :title="`订单详情 - ${selectedOrder?.orderNo}`"
        width="800px"
        top="8vh"
        append-to-body
      >
        <template v-if="selectedOrder">
          <div class="detail-summary">
            <div class="summary-card">
              <div class="label">订单状态</div>
              <div class="value">
                <el-tag :type="getStatusTagType(selectedOrder.status)">
                  {{ getStatusText(selectedOrder.status) }}
                </el-tag>
              </div>
            </div>
            <div class="summary-card">
              <div class="label">桌位</div>
              <div class="value">{{ getTableCode(selectedOrder.tableId) }}</div>
            </div>
            <div class="summary-card">
              <div class="label">总金额</div>
              <div class="value">¥{{ selectedOrder.totalAmount?.toFixed(2) || '0.00' }}</div>
            </div>
            <div class="summary-card">
              <div class="label">创建时间</div>
              <div class="value">{{ formatDateTime(selectedOrder.createdAt) }}</div>
            </div>
          </div>

          <el-descriptions :column="2" border>
            <el-descriptions-item label="订单号">{{ selectedOrder.orderNo }}</el-descriptions-item>
            <el-descriptions-item label="客户姓名">{{ selectedOrder.customerName || '-' }}</el-descriptions-item>
            <el-descriptions-item label="支付方式">{{ getPaymentMethodText(selectedOrder.paymentMethod) }}</el-descriptions-item>
            <el-descriptions-item label="批次号">#{{ selectedOrder.batchNo ?? '-' }}</el-descriptions-item>
            <el-descriptions-item label="开始人">{{ selectedOrder.startedByName || '-' }}</el-descriptions-item>
            <el-descriptions-item label="完成人">{{ selectedOrder.completedByName || '-' }}</el-descriptions-item>
          </el-descriptions>
        </template>

        <el-divider>订单明细</el-divider>
        <el-table :data="orderItems" border show-summary :summary-method="getItemSummary">
          <el-table-column prop="menuItemName" label="菜品名称" />
          <el-table-column prop="quantity" label="数量" width="80" />
          <el-table-column prop="price" label="单价" width="100" align="right">
            <template #default="{ row }">
              ¥{{ row.price?.toFixed(2) || '0.00' }}
            </template>
          </el-table-column>
          <el-table-column prop="subtotal" label="小计" width="110" align="right">
            <template #default="{ row }">
              <span class="amount-strong">¥{{ row.subtotal?.toFixed(2) || '0.00' }}</span>
            </template>
          </el-table-column>
        </el-table>

        <el-divider>操作记录（责任追溯）</el-divider>
        <el-table :data="ticketActions" border stripe size="small" v-loading="actionsLoading" empty-text="暂无操作记录">
          <el-table-column prop="action" label="动作" width="120">
            <template #default="{ row }">
              {{ getActionText(row.action) }}
            </template>
          </el-table-column>
          <el-table-column prop="operatorName" label="操作人" width="140" show-overflow-tooltip />
          <el-table-column prop="operatorRole" label="角色" width="150" show-overflow-tooltip />
          <el-table-column prop="actionTime" label="操作时间" min-width="180" show-overflow-tooltip>
            <template #default="{ row }">
              {{ formatDateTime(row.actionTime) }}
            </template>
          </el-table-column>
        </el-table>
        
        <template #footer>
          <el-button @click="detailDialogVisible = false">关闭</el-button>
        </template>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { kitchenApi } from '@/api/kitchen'
import { orderApi, tableApi } from '@/api/operation'
import dayjs from 'dayjs'
import PageHeader from '@/components/PageHeader.vue'

// 数据
const orders = ref([])
const orderItems = ref([])
const tables = ref([]) // 桌位列表
const ticketActions = ref([])
const actionsLoading = ref(false)
const loading = ref(false)
const selectedOrder = ref(null)
const detailDialogVisible = ref(false)

const searchForm = reactive({
  status: '',
})

// 获取状态文本
function getStatusText(status) {
  const statusMap = {
    PENDING: '待制作',
    PREPARING: '制作中',
    COMPLETED: '已完成',
  }
  return statusMap[status] || status
}

// 获取状态标签类型
function getStatusTagType(status) {
  const typeMap = {
    PENDING: 'warning',
    PREPARING: 'primary',
    COMPLETED: 'success',
  }
  return typeMap[status] || ''
}

// 获取支付方式文本
function getPaymentMethodText(method) {
  const methodMap = {
    WECHAT: '微信支付',
    ALIPAY: '支付宝',
    CASH: '现金',
  }
  return methodMap[method] || method
}

function getActionText(action) {
  const actionMap = {
    START: '开始制作',
    COMPLETE: '完成出菜',
  }
  return actionMap[action] || action || '-'
}

// 格式化日期时间
function formatDateTime(dateTime) {
  if (!dateTime) return '-'
  return dayjs(dateTime).format('YYYY-MM-DD HH:mm:ss')
}

// 统一取创建时间戳，用于列表排序（越晚越靠前）
function getCreatedTimeMs(order) {
  const time = order?.createdAt ?? order?.ticketCreatedAt ?? order?.updatedAt
  if (!time) return 0
  const ms = dayjs(time).valueOf()
  return Number.isFinite(ms) ? ms : 0
}

function normalizeItemPrice(item) {
  const price = Number(item?.price ?? item?.unitPrice ?? 0) || 0
  const quantity = Number(item?.quantity ?? 0) || 0
  const subtotal = Number(item?.subtotal)
  return {
    ...item,
    price,
    subtotal: Number.isFinite(subtotal) && subtotal > 0 ? subtotal : price * quantity,
  }
}

function normalizeDetailItems(items = []) {
  return items.map(normalizeItemPrice)
}

function enrichTicketItemsWithOrderPrice(ticketItems = [], orderDetailItems = []) {
  const byMenuItemId = new Map()
  const byName = new Map()

  orderDetailItems.forEach((item) => {
    const normalized = normalizeItemPrice(item)
    if (normalized.menuItemId != null && !byMenuItemId.has(normalized.menuItemId)) {
      byMenuItemId.set(normalized.menuItemId, normalized)
    }
    if (normalized.menuItemName && !byName.has(normalized.menuItemName)) {
      byName.set(normalized.menuItemName, normalized)
    }
  })

  return ticketItems.map((ticketItem) => {
    const normalizedTicketItem = normalizeItemPrice(ticketItem)
    const matched =
      byMenuItemId.get(normalizedTicketItem.menuItemId) ||
      byName.get(normalizedTicketItem.menuItemName)

    if (!matched) return normalizedTicketItem

    const mergedPrice = Number(normalizedTicketItem.price) > 0 ? normalizedTicketItem.price : matched.price
    const mergedQuantity = Number(normalizedTicketItem.quantity) || 0
    const mergedSubtotal =
      Number(normalizedTicketItem.subtotal) > 0
        ? normalizedTicketItem.subtotal
        : mergedPrice * mergedQuantity

    return {
      ...normalizedTicketItem,
      price: mergedPrice,
      subtotal: mergedSubtotal,
    }
  })
}

function getItemSummary({ columns, data }) {
  const sums = columns.map((column, index) => {
    if (index === 0) return '合计'
    if (column.property === 'quantity') {
      return data.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)
    }
    if (column.property === 'subtotal') {
      const total = data.reduce((sum, item) => sum + (Number(item.subtotal) || 0), 0)
      return `¥${total.toFixed(2)}`
    }
    return ''
  })
  return sums
}

// 获取桌位编码
function getTableCode(tableId) {
  if (!tableId) return '-'
  const table = tables.value.find(t => t.id === tableId)
  return table ? table.code : `桌位${tableId}`
}

// 加载桌位列表
async function loadTables() {
  try {
    const response = await tableApi.getTableList()
    tables.value = response.data || []
  } catch (error) {
    console.error('加载桌位列表失败:', error)
  }
}

// 加载订单列表
async function loadOrders() {
  loading.value = true
  try {
    const params = {}
    if (searchForm.status) params.status = searchForm.status
    
    const response = await kitchenApi.getTicketList(params)
    const list = response.data || []

    // 统一字段：把 ticket 的字段映射到原页面用到的 order 字段名
    orders.value = list.map(t => ({
      ...t,
      id: t.ticketId ?? t.id,
      status: t.ticketStatus ?? t.status,
      createdAt: t.ticketCreatedAt ?? t.createdAt,
      items: t.items ?? [],
      orderNo: t.orderNo,
      tableId: t.tableId,
      customerName: t.customerName,
      totalAmount: t.totalAmount,
      paymentMethod: t.paymentMethod,
      paymentTime: t.paymentTime,
    }))
      .sort((a, b) => getCreatedTimeMs(b) - getCreatedTimeMs(a))
  } catch (error) {
    console.error('加载订单列表失败:', error)
    ElMessage.error('加载订单列表失败')
  } finally {
    loading.value = false
  }
}

// 查询
function handleSearch() {
  loadOrders()
}

// 重置
function handleReset() {
  searchForm.status = ''
  loadOrders()
}

// 查看详情
async function handleViewDetail(order) {
  try {
    selectedOrder.value = order
    // 以后厨批次明细为主，只从订单详情补齐价格字段
    const ticketItems = normalizeDetailItems(order.items || [])
    const orderId = order.orderId || null
    if (orderId) {
      try {
        const response = await orderApi.getOrderDetail(orderId)
        const detailItems = response?.data?.items || []
        orderItems.value = Array.isArray(detailItems) && detailItems.length > 0
          ? enrichTicketItemsWithOrderPrice(ticketItems, detailItems)
          : ticketItems
      } catch (e) {
        console.warn('读取订单详情失败，展示 ticket 明细:', e)
        orderItems.value = ticketItems
      }
    } else {
      orderItems.value = ticketItems
    }

    await loadTicketActions(order.id)
    detailDialogVisible.value = true
  } catch (error) {
    console.error('加载订单详情失败:', error)
    ElMessage.error('加载订单详情失败')
    // 如果加载失败，至少显示基本信息
    selectedOrder.value = order
    orderItems.value = []
    detailDialogVisible.value = true
  }
}

async function loadTicketActions(ticketId) {
  ticketActions.value = []
  if (!ticketId) return
  actionsLoading.value = true
  try {
    const res = await kitchenApi.getTicketActions(ticketId)
    ticketActions.value = Array.isArray(res?.data) ? res.data : []
  } catch (error) {
    console.warn('加载批次操作记录失败:', error)
    ticketActions.value = []
  } finally {
    actionsLoading.value = false
  }
}

// 开始制作
async function handleStartOrder(order) {
  try {
    await ElMessageBox.confirm('确定要开始制作该订单吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
    
    await kitchenApi.startTicket(order.id)
    ElMessage.success('已开始制作')
    await loadOrders()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('操作失败:', error)
      ElMessage.error('操作失败')
    }
  }
}

// 完成出菜
async function handleCompleteOrder(order) {
  try {
    await ElMessageBox.confirm('确定该订单已完成出菜吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
    
    await kitchenApi.completeTicket(order.id)
    ElMessage.success('订单已完成出菜')
    await loadOrders()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('操作失败:', error)
      ElMessage.error('操作失败')
    }
  }
}

onMounted(async () => {
  await loadTables()
  await loadOrders()
})
</script>

<style scoped>
.kitchen-orders-page {
  padding: 0;
}

.gold-accent-btn {
  border-radius: 8px;
  border: 1px solid rgba(230, 162, 60, 0.45);
  color: #a66a07;
  background: linear-gradient(180deg, #fff9ec 0%, #fff2d8 100%);
  font-weight: 600;
}

.gold-accent-btn:hover,
.gold-accent-btn:focus {
  color: #8f5a06;
  border-color: rgba(230, 162, 60, 0.7);
  background: linear-gradient(180deg, #fff5e2 0%, #ffeac3 100%);
}

.neutral-btn {
  border-radius: 8px;
  border-color: #dcdfe6;
  color: #606266;
}

.search-form {
  margin-bottom: 20px;
}

.detail-summary {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 12px;
}

.summary-card {
  border: 1px solid #ebeef5;
  border-radius: 10px;
  background: #fafbfc;
  padding: 10px 12px;
}

.summary-card .label {
  font-size: 12px;
  color: #909399;
  margin-bottom: 6px;
}

.summary-card .value {
  font-size: 15px;
  font-weight: 700;
  color: #303133;
}

.amount-strong {
  font-weight: 700;
  color: #303133;
}
</style>
