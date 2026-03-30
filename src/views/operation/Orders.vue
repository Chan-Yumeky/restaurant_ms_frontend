<template>
  <div class="orders-page">
    <PageHeader
      title="散客订单管理"
      subtitle="管理散客订单支付、取消与明细查看。"
      tag="Operation"
    >
      <template #actions>
        <el-button class="gold-accent-btn" @click="handleCreateOrder">创建订单</el-button>
      </template>
    </PageHeader>
    <el-card>
      <!-- 筛选条件 -->
      <el-form :inline="true" :model="searchForm" class="search-form search-toolbar">
        <el-form-item label="订单号">
          <el-input
            v-model="searchForm.orderNo"
            placeholder="输入订单号"
            clearable
            style="width: 180px;"
          />
        </el-form-item>
        <el-form-item label="订单状态">
          <el-select v-model="searchForm.status" placeholder="全部" clearable style="width: 150px;">
            <el-option label="待支付" value="PENDING" />
            <el-option label="已支付" value="PAID" />
            <el-option label="已取消" value="CANCELLED" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button class="gold-accent-btn search-btn" @click="handleSearch">查询</el-button>
          <el-button class="reset-btn neutral-btn" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
      
      <!-- 订单表格 -->
      <el-table :data="orders" v-loading="loading" border stripe class="orders-table">
        <el-table-column prop="id" label="订单ID" width="100" show-overflow-tooltip />
        <el-table-column prop="orderNo" label="订单号" width="160" show-overflow-tooltip />
        <el-table-column label="桌位" width="100">
          <template #default="{ row }">
            {{ getTableCode(row.tableId) }}
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <div class="status-cell">
              <span class="status-dot" :class="getStatusDotClass(row.status)" />
              <el-tag :type="getStatusTagType(row.status)">
                {{ getStatusText(row.status) }}
              </el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="totalAmount" label="总金额" width="120">
          <template #default="{ row }">
            ¥{{ row.totalAmount?.toFixed(2) || '0.00' }}
          </template>
        </el-table-column>
        <el-table-column prop="paymentMethod" label="支付方式" width="100">
          <template #default="{ row }">
            <el-tag v-if="row.paymentMethod" :type="getPaymentMethodTagType(row.paymentMethod)" effect="plain">
              {{ getPaymentMethodText(row.paymentMethod) }}
            </el-tag>
            <span v-else class="placeholder-text">/</span>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="180" show-overflow-tooltip>
          <template #default="{ row }">
            {{ formatDateTime(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <div class="action-cell">
              <el-button size="small" text @click="handleViewDetail(row)">详情</el-button>
              <el-button
                v-if="row.status === 'PENDING'"
                size="small"
                class="gold-accent-btn primary-action-btn"
                @click="handlePay(row)"
              >
                支付
              </el-button>
              <el-button
                v-if="row.status === 'PENDING'"
                size="small"
                text
                class="danger-text-btn"
                @click="handleCancel(row)"
              >
                取消
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
      
      <!-- 订单详情对话框 -->
      <el-dialog
        v-model="detailDialogVisible"
        :title="`订单详情 - ${selectedOrder?.orderNo}`"
        width="700px"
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
            <el-descriptions-item label="支付方式">{{ getPaymentMethodText(selectedOrder.paymentMethod) }}</el-descriptions-item>
          </el-descriptions>
        </template>

        <el-divider>订单明细</el-divider>
        <el-table :data="orderItems" border show-summary :summary-method="getDetailSummary">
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
        
        <template #footer>
          <el-button @click="detailDialogVisible = false">关闭</el-button>
        </template>
      </el-dialog>
      
      <!-- 创建订单对话框 -->
      <el-dialog
        v-model="createDialogVisible"
        title="创建订单"
        width="600px"
        append-to-body
      >
        <el-form :model="orderForm" :rules="orderRules" ref="orderFormRef" label-width="100px">
          <el-form-item label="选择桌位" prop="tableId">
            <el-select v-model="orderForm.tableId" placeholder="请选择桌位" style="width: 100%;">
              <el-option
                v-for="table in availableTables"
                :key="table.id"
                :label="`${table.code} (${getStatusText(table.status)})`"
                :value="table.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="订单明细" prop="items">
            <div v-for="(item, index) in orderForm.items" :key="index" class="order-item">
              <el-input
                v-model="item.menuItemId"
                placeholder="菜品ID"
                style="width: 150px; margin-right: 10px;"
              />
              <el-input-number
                v-model="item.quantity"
                :min="1"
                placeholder="数量"
                style="width: 120px; margin-right: 10px;"
              />
              <el-input-number
                v-model="item.price"
                :min="0"
                :precision="2"
                placeholder="单价"
                style="width: 120px; margin-right: 10px;"
              />
              <el-button type="danger" size="small" @click="removeOrderItem(index)">删除</el-button>
            </div>
            <el-button class="gold-accent-btn" size="small" @click="addOrderItem" style="margin-top: 10px;">添加菜品</el-button>
          </el-form-item>
        </el-form>
        
        <template #footer>
          <el-button @click="createDialogVisible = false">取消</el-button>
          <el-button class="gold-accent-btn" @click="confirmCreateOrder">确定</el-button>
        </template>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { orderApi, tableApi } from '@/api/operation'
import dayjs from 'dayjs'
import PageHeader from '@/components/PageHeader.vue'

// 数据
const orders = ref([])
const orderItems = ref([])
const availableTables = ref([])
const tables = ref([])
const loading = ref(false)
const selectedOrder = ref(null)
const detailDialogVisible = ref(false)
const createDialogVisible = ref(false)

const searchForm = reactive({
  orderNo: '',
  status: '',
})

const orderForm = reactive({
  tableId: null,
  items: [
    { menuItemId: null, quantity: 1, price: 0 },
  ],
})

const orderFormRef = ref(null)

const orderRules = {
  tableId: [{ required: true, message: '请选择桌位', trigger: 'change' }],
  items: [{ required: true, message: '请添加订单明细', trigger: 'change' }],
}

// 获取状态文本
function getStatusText(status) {
  const statusMap = {
    PENDING: '待支付',
    PAID: '已支付',
    PREPARING: '已支付',
    COMPLETED: '已支付',
    CANCELLED: '已取消',
  }
  return statusMap[status] || status
}

// 获取状态标签类型
function getStatusTagType(status) {
  const typeMap = {
    PENDING: 'warning',
    PAID: 'success',
    PREPARING: 'success',
    COMPLETED: 'success',
    CANCELLED: 'danger',
  }
  return typeMap[status] || ''
}

function getStatusDotClass(status) {
  const map = {
    PENDING: 'dot-warning',
    PAID: 'dot-success',
    PREPARING: 'dot-success',
    COMPLETED: 'dot-success',
    CANCELLED: 'dot-danger',
  }
  return map[status] || 'dot-muted'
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

function getPaymentMethodTagType(method) {
  const typeMap = {
    WECHAT: 'success',
    ALIPAY: 'primary',
    CASH: 'warning',
  }
  return typeMap[method] || 'info'
}

// 格式化日期时间
function formatDateTime(dateTime) {
  if (!dateTime) return '-'
  return dayjs(dateTime).format('YYYY-MM-DD HH:mm:ss')
}

function getDetailSummary({ columns, data }) {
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

// 获取桌位编码（这里简化处理，实际应该从API获取）
function getTableCode(tableId) {
  const table = tables.value.find(t => t.id === tableId)
  return table ? table.code : `桌位${tableId}`
}

// 加载订单列表
async function loadOrders() {
  loading.value = true
  try {
    const params = {}
    if (searchForm.orderNo?.trim()) params.orderNo = searchForm.orderNo.trim()
    if (searchForm.status) params.status = searchForm.status
    
    const response = await orderApi.getOrderList(params)
    orders.value = (response.data || []).slice().sort((a, b) => {
      const ta = dayjs(a.createdAt).valueOf() || 0
      const tb = dayjs(b.createdAt).valueOf() || 0
      // 最新订单在上方，便于运营快速处理
      return tb - ta
    })
  } catch (error) {
    console.error('加载订单列表失败:', error)
    ElMessage.error('加载订单列表失败')
  } finally {
    loading.value = false
  }
}

// 加载桌位列表（用于展示真实桌号）
async function loadTables() {
  try {
    const response = await tableApi.getTableList()
    tables.value = response.data || []
  } catch (error) {
    console.error('加载桌位列表失败:', error)
  }
}

// 加载可用桌位
async function loadAvailableTables() {
  try {
    const response = await tableApi.getTablesByStatus('FREE')
    availableTables.value = response.data || []
  } catch (error) {
    console.error('加载可用桌位失败:', error)
  }
}

// 查询
function handleSearch() {
  loadOrders()
}

// 重置
function handleReset() {
  searchForm.orderNo = ''
  searchForm.status = ''
  loadOrders()
}

// 查看详情
async function handleViewDetail(order) {
  try {
    const response = await orderApi.getOrderDetail(order.id)
    selectedOrder.value = response.data?.order || order
    orderItems.value = response.data?.items || []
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

// 支付订单
async function handlePay(order) {
  try {
    await ElMessageBox.confirm('确定要支付该订单吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
    
    await orderApi.payOrder(order.id, 'WECHAT')
    ElMessage.success('支付成功')
    await loadOrders()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('支付失败:', error)
      ElMessage.error('支付失败')
    }
  }
}

// 取消订单
async function handleCancel(order) {
  if (order.status !== 'PENDING') {
    ElMessage.warning('仅待支付订单可取消')
    return
  }
  try {
    const { value: reason } = await ElMessageBox.prompt('请输入取消原因', '取消订单', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputPlaceholder: '取消原因',
    })
    
    await orderApi.cancelOrder(order.id, reason)
    ElMessage.success('订单已取消')
    await loadOrders()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('取消订单失败:', error)
      ElMessage.error('取消订单失败')
    }
  }
}

// 创建订单
function handleCreateOrder() {
  orderForm.tableId = null
  orderForm.items = [{ menuItemId: null, quantity: 1, price: 0 }]
  loadAvailableTables()
  createDialogVisible.value = true
}

// 添加订单项
function addOrderItem() {
  orderForm.items.push({ menuItemId: null, quantity: 1, price: 0 })
}

// 删除订单项
function removeOrderItem(index) {
  orderForm.items.splice(index, 1)
}

// 确认创建订单
async function confirmCreateOrder() {
  if (!orderFormRef.value) return
  
  await orderFormRef.value.validate(async (valid) => {
    if (!valid) return
    
    try {
      // 计算小计
      const items = orderForm.items.map(item => ({
        menuItemId: item.menuItemId,
        quantity: item.quantity,
        price: item.price,
      }))
      
      await orderApi.createOrder({
        tableId: orderForm.tableId,
        items,
      })
      
      ElMessage.success('订单创建成功')
      createDialogVisible.value = false
      await loadOrders()
    } catch (error) {
      console.error('创建订单失败:', error)
      ElMessage.error('创建订单失败')
    }
  })
}

onMounted(() => {
  loadTables()
  loadOrders()
})
</script>

<style scoped>
.orders-page {
  padding: 0;
}

.search-form {
  margin-bottom: 20px;
}

.search-toolbar {
  padding: 8px 10px 2px;
  background: #fafbfc;
  border: 1px solid #ebeef5;
  border-radius: 10px;
}

.search-btn,
.reset-btn {
  min-width: 84px;
  height: 32px;
  border-radius: 8px;
  font-weight: 600;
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

.reset-btn {
  border-color: #dcdfe6;
  color: #606266;
}

.neutral-btn {
  border-color: #dcdfe6;
  color: #606266;
}

.orders-table :deep(.el-table__row) {
  height: 54px;
}

.orders-table :deep(.el-table__cell) {
  font-size: 13px;
}

.orders-table :deep(.el-table__header .el-table__cell) {
  font-size: 13px;
  font-weight: 600;
}

.status-cell {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
}

.dot-warning { background: #e6a23c; }
.dot-success { background: #67c23a; }
.dot-primary { background: #409eff; }
.dot-danger { background: #f56c6c; }
.dot-muted { background: #c0c4cc; }

.action-cell {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.primary-action-btn {
  font-weight: 600;
}

.danger-text-btn {
  color: #f56c6c;
}

.placeholder-text {
  color: #c0c4cc;
}

.order-item {
  display: flex;
  align-items: center;
  margin-bottom: 10px;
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
