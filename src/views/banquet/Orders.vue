<template>
  <div class="orders-page">
    <PageHeader
      title="婚宴订单管理"
      subtitle="仅支持从婚宴预订审批后跳转创建，统一跟踪支付与履约进度。"
      tag="Banquet"
    />
    <el-card>
      <!-- 筛选条件 -->
      <el-form :inline="true" :model="searchForm" class="search-form search-toolbar">
        <el-form-item label="订单状态">
          <el-select v-model="searchForm.status" placeholder="全部" clearable style="width: 150px;">
            <el-option label="待付定金" value="DEPOSIT_PENDING" />
            <el-option label="已付定金" value="DEPOSIT_PAID" />
            <el-option label="已付中期款" value="MIDDLE_PAID" />
            <el-option label="婚宴已完成" value="BANQUET_COMPLETED" />
            <el-option label="已付尾款" value="FULL_PAID" />
            <el-option label="订单完成" value="COMPLETED" />
            <el-option label="已取消" value="CANCELLED" />
            <el-option label="已过期" value="EXPIRED" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button class="gold-accent-btn search-btn" @click="handleSearch">
            <el-icon><Search /></el-icon>
            查询
          </el-button>
          <el-button class="reset-btn neutral-btn" @click="handleReset">
            <el-icon><RefreshRight /></el-icon>
            重置
          </el-button>
        </el-form-item>
      </el-form>
      
      <!-- 订单列表表格 -->
      <el-table :data="orders" v-loading="loading" border stripe class="orders-table">
        <el-table-column prop="orderNo" label="订单号" width="170" show-overflow-tooltip />
        <el-table-column prop="customerName" label="客户姓名" width="120" show-overflow-tooltip />
        <el-table-column prop="customerPhone" label="客户电话" width="140" show-overflow-tooltip />
        <el-table-column prop="fullAmount" label="总金额" width="120">
          <template #default="{ row }">
            ¥{{ row.fullAmount?.toFixed(2) || '0.00' }}
          </template>
        </el-table-column>
        <el-table-column label="支付进度" width="200">
          <template #default="{ row }">
            <div class="payment-progress">
              <div class="payment-total">
                已付 ¥{{ getPaidAmount(row).toFixed(2) }} / ¥{{ (row.fullAmount || 0).toFixed(2) }}
              </div>
              <el-progress
                :percentage="getPaymentPercent(row)"
                :stroke-width="8"
                :show-text="false"
                status="success"
              />
              <div class="payment-stages">
                定: ¥{{ row.paidDeposit?.toFixed(2) || '0.00' }}
                / 中: ¥{{ row.paidMiddle?.toFixed(2) || '0.00' }}
                / 尾: ¥{{ row.paidFinal?.toFixed(2) || '0.00' }}
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="120">
          <template #default="{ row }">
            <div class="status-cell">
              <span class="status-dot" :class="getStatusDotClass(row.status)" />
              <el-tag :type="getStatusTagType(row.status)">
                {{ getStatusText(row.status) }}
              </el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="180" show-overflow-tooltip>
          <template #default="{ row }">
            {{ formatDateTime(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="260" fixed="right">
          <template #default="{ row }">
            <div class="action-cell">
              <el-button size="small" text @click="handleViewDetail(row)">详情</el-button>
              <el-button
                v-if="getPrimaryAction(row)"
                size="small"
                :type="getPrimaryAction(row).type"
                class="primary-action-btn"
                @click="handlePrimaryAction(row)"
              >
                {{ getPrimaryAction(row).label }}
              </el-button>
              <span v-else class="primary-action-placeholder" />
              <el-button
                v-if="['DEPOSIT_PENDING', 'DEPOSIT_PAID', 'MIDDLE_PAID'].includes(row.status)"
                size="small"
                text
                class="danger-text-btn"
                @click="handleCancel(row)"
              >
                取消订单
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
      
      <!-- 订单详情对话框 -->
      <el-dialog
        v-model="detailDialogVisible"
        :title="`订单详情 - ${selectedOrder?.orderNo}`"
        width="800px"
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
              <div class="label">总金额</div>
              <div class="value">¥{{ selectedOrder.fullAmount?.toFixed(2) || '0.00' }}</div>
            </div>
            <div class="summary-card">
              <div class="label">已付金额</div>
              <div class="value">¥{{ getPaidAmount(selectedOrder).toFixed(2) }}</div>
            </div>
            <div class="summary-card">
              <div class="label">中期款截止</div>
              <div class="value">{{ selectedOrder.middlePaymentDeadline || '-' }}</div>
            </div>
          </div>

          <el-descriptions :column="2" border>
            <el-descriptions-item label="订单号">{{ selectedOrder.orderNo }}</el-descriptions-item>
            <el-descriptions-item label="创建时间">
              {{ formatDateTime(selectedOrder.createdAt) }}
            </el-descriptions-item>
            <el-descriptions-item label="客户姓名">{{ selectedOrder.customerName }}</el-descriptions-item>
            <el-descriptions-item label="客户电话">{{ selectedOrder.customerPhone }}</el-descriptions-item>
            <el-descriptions-item label="定金">
              ¥{{ selectedOrder.paidDeposit?.toFixed(2) || '0.00' }} / ¥{{ selectedOrder.depositAmount?.toFixed(2) || '0.00' }}
            </el-descriptions-item>
            <el-descriptions-item label="中期款">
              ¥{{ selectedOrder.paidMiddle?.toFixed(2) || '0.00' }} / ¥{{ selectedOrder.middleAmount?.toFixed(2) || '0.00' }}
            </el-descriptions-item>
            <el-descriptions-item label="尾款" :span="2">
              ¥{{ selectedOrder.paidFinal?.toFixed(2) || '0.00' }} / ¥{{ selectedOrder.finalAmount?.toFixed(2) || '0.00' }}
            </el-descriptions-item>
          </el-descriptions>
        </template>
        
        <el-divider>订单明细</el-divider>
        <el-table :data="orderItems" border show-summary :summary-method="getDetailSummary">
          <el-table-column prop="itemName" label="费用名称" />
          <el-table-column prop="itemType" label="费用类型" width="120">
            <template #default="{ row }">
              {{ getItemTypeText(row.itemType) }}
            </template>
          </el-table-column>
          <el-table-column prop="quantity" label="数量" width="80" />
          <el-table-column prop="unitPrice" label="单价" width="100">
            <template #default="{ row }">
              <span class="amount-text">¥{{ row.unitPrice?.toFixed(2) || '0.00' }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="subtotal" label="小计" width="100">
            <template #default="{ row }">
              <span class="amount-text amount-strong">¥{{ row.subtotal?.toFixed(2) || '0.00' }}</span>
            </template>
          </el-table-column>
        </el-table>
        
        <template #footer>
          <el-button @click="detailDialogVisible = false">关闭</el-button>
        </template>
      </el-dialog>
      
      <!-- 支付对话框 -->
      <el-dialog
        v-model="paymentDialogVisible"
        :title="paymentTitle"
        width="400px"
        append-to-body
      >
        <el-form :model="paymentForm" label-width="100px">
          <el-form-item label="支付方式">
            <el-select v-model="paymentForm.paymentMethod" placeholder="选择支付方式" style="width: 100%;">
              <el-option label="微信支付" value="WECHAT" />
              <el-option label="支付宝" value="ALIPAY" />
              <el-option label="现金" value="CASH" />
            </el-select>
          </el-form-item>
        </el-form>
        
        <template #footer>
          <el-button @click="paymentDialogVisible = false">取消</el-button>
          <el-button class="gold-accent-btn" @click="confirmPayment">确定支付</el-button>
        </template>
      </el-dialog>

      <!-- 创建订单对话框（从预订创建） -->
      <el-dialog
        v-model="createDialogVisible"
        title="创建婚宴订单"
        width="980px"
        top="8vh"
        align-center
        destroy-on-close
        append-to-body
      >
        <el-form :model="createForm" :rules="createRules" ref="createFormRef" label-width="120px" class="create-order-form">
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="预订ID" prop="bookingId">
                <el-input v-model="createForm.bookingId" disabled />
                <div style="color:#909399; font-size:12px; margin-top:6px;">
                  仅支持从「预订管理 → 创建订单」跳转进入，预订ID会自动带入并锁定不可修改
                </div>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="中期款截止" prop="middlePaymentDeadline">
                <el-date-picker
                  v-model="createForm.middlePaymentDeadline"
                  type="date"
                  placeholder="选择截止日期"
                  format="YYYY-MM-DD"
                  value-format="YYYY-MM-DD"
                  style="width: 100%;"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="定金金额" prop="depositAmount">
                <el-input-number v-model="createForm.depositAmount" :min="0" :precision="2" style="width: 100%;" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="中期款金额" prop="middleAmount">
                <el-input-number v-model="createForm.middleAmount" :min="0" :precision="2" style="width: 100%;" />
              </el-form-item>
            </el-col>
          </el-row>

          <div class="create-order-items-header">
            <div class="title">费用明细</div>
            <el-button class="gold-accent-btn" plain @click="handleAddCreateItem">新增一行</el-button>
          </div>

          <el-table :data="createForm.items" border stripe class="create-order-items-table">
            <el-table-column label="费用类型" width="160">
              <template #default="{ row }">
                <el-select v-model="row.itemType" placeholder="选择类型" style="width: 100%;">
                  <el-option label="主桌宴席费" value="MAIN_TABLE" />
                  <el-option label="宾客宴席费" value="GUEST_TABLE" />
                  <el-option label="场地费" value="VENUE" />
                  <el-option label="酒水费" value="BEVERAGE" />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="费用名称" min-width="220">
              <template #default="{ row }">
                <el-input v-model="row.itemName" placeholder="例如：宾客宴席费（20桌）" />
              </template>
            </el-table-column>
            <el-table-column label="数量" width="140" align="center">
              <template #default="{ row }">
                <el-input-number v-model="row.quantity" :min="1" controls-position="right" style="width: 120px;" />
              </template>
            </el-table-column>
            <el-table-column label="单价(¥)" width="160" align="center">
              <template #default="{ row }">
                <el-input-number v-model="row.unitPrice" :min="0" :precision="2" controls-position="right" style="width: 140px;" />
              </template>
            </el-table-column>
            <el-table-column label="备注" min-width="180">
              <template #default="{ row }">
                <el-input v-model="row.remark" placeholder="可选" />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="100" align="center" fixed="right">
              <template #default="{ $index }">
                <el-button
                  type="danger"
                  link
                  :disabled="createForm.items.length <= 1"
                  @click="handleRemoveCreateItem($index)"
                >
                  删除
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-form>

        <template #footer>
          <el-button @click="createDialogVisible = false">取消</el-button>
          <el-button class="gold-accent-btn" @click="confirmCreateOrder">创建</el-button>
        </template>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { banquetOrderApi } from '@/api/banquet'
import dayjs from 'dayjs'
import { useRoute, useRouter } from 'vue-router'
import PageHeader from '@/components/PageHeader.vue'
import { RefreshRight, Search } from '@element-plus/icons-vue'

// 数据
const orders = ref([])
const orderItems = ref([])
const loading = ref(false)
const selectedOrder = ref(null)
const detailDialogVisible = ref(false)
const paymentDialogVisible = ref(false)
const paymentTitle = ref('')
const currentPaymentAction = ref(null)
const createDialogVisible = ref(false)
const createFormRef = ref(null)

const createForm = reactive({
  bookingId: '',
  depositAmount: 0,
  middleAmount: 0,
  middlePaymentDeadline: '',
  items: [
    { itemType: 'MAIN_TABLE', itemName: '', quantity: 1, unitPrice: 0, remark: '' },
  ],
})

const createRules = {
  bookingId: [{ required: true, message: '缺少预订ID，请从预订管理跳转创建', trigger: 'blur' }],
  middlePaymentDeadline: [{ required: true, message: '请选择中期款截止日期', trigger: 'change' }],
}

const route = useRoute()
const router = useRouter()

const searchForm = reactive({
  status: '',
})

const paymentForm = reactive({
  paymentMethod: 'WECHAT',
})

// 获取状态文本
function getStatusText(status) {
  const statusMap = {
    DEPOSIT_PENDING: '待付定金',
    DEPOSIT_PAID: '已付定金',
    MIDDLE_PAID: '已付中期款',
    BANQUET_COMPLETED: '婚宴已完成',
    FULL_PAID: '已付尾款',
    COMPLETED: '订单完成',
    CANCELLED: '已取消',
    EXPIRED: '已过期',
  }
  return statusMap[status] || status
}

// 获取状态标签类型
function getStatusTagType(status) {
  const typeMap = {
    DEPOSIT_PENDING: 'warning',
    DEPOSIT_PAID: 'info',
    MIDDLE_PAID: 'primary',
    BANQUET_COMPLETED: 'success',
    FULL_PAID: 'success',
    COMPLETED: 'success',
    CANCELLED: 'danger',
    EXPIRED: 'info',
  }
  return typeMap[status] || ''
}

function getStatusDotClass(status) {
  const map = {
    DEPOSIT_PENDING: 'dot-warning',
    DEPOSIT_PAID: 'dot-info',
    MIDDLE_PAID: 'dot-primary',
    BANQUET_COMPLETED: 'dot-success',
    FULL_PAID: 'dot-success',
    COMPLETED: 'dot-success',
    CANCELLED: 'dot-danger',
    EXPIRED: 'dot-muted',
  }
  return map[status] || 'dot-muted'
}

// 获取费用类型文本
function getItemTypeText(itemType) {
  const typeMap = {
    MAIN_TABLE: '主桌宴席费',
    GUEST_TABLE: '宾客宴席费',
    VENUE: '场地费',
    BEVERAGE: '酒水费',
  }
  return typeMap[itemType] || itemType
}

// 格式化日期时间
function formatDateTime(dateTime) {
  if (!dateTime) return '-'
  return dayjs(dateTime).format('YYYY-MM-DD HH:mm:ss')
}

function getPaidAmount(order) {
  return (order.paidDeposit || 0) + (order.paidMiddle || 0) + (order.paidFinal || 0)
}

function getPaymentPercent(order) {
  const full = Number(order.fullAmount || 0)
  if (!full) return 0
  return Math.min(100, Math.round((getPaidAmount(order) / full) * 100))
}

function getPrimaryAction(order) {
  switch (order.status) {
    case 'DEPOSIT_PENDING':
      return { label: '支付定金', type: 'primary', action: 'payDeposit' }
    case 'DEPOSIT_PAID':
      return { label: '支付中期款', type: 'primary', action: 'payMiddle' }
    case 'MIDDLE_PAID':
      return { label: '标记婚宴完成', type: 'success', action: 'markBanquetCompleted' }
    case 'BANQUET_COMPLETED':
      return { label: '支付尾款', type: 'primary', action: 'payFinal' }
    case 'FULL_PAID':
      return { label: '标记完成', type: 'success', action: 'markCompleted' }
    default:
      return null
  }
}

function getDetailSummary({ columns, data }) {
  const sums = []
  columns.forEach((column, index) => {
    if (index === 0) {
      sums[index] = '合计'
      return
    }
    if (column.property === 'quantity') {
      const totalQty = data.reduce((sum, item) => sum + Number(item.quantity || 0), 0)
      sums[index] = totalQty
      return
    }
    if (column.property === 'subtotal') {
      const totalAmount = data.reduce((sum, item) => sum + Number(item.subtotal || 0), 0)
      sums[index] = `¥${totalAmount.toFixed(2)}`
      return
    }
    sums[index] = ''
  })
  return sums
}

function handlePrimaryAction(order) {
  const action = getPrimaryAction(order)?.action
  if (!action) return
  if (action === 'payDeposit') return handlePayDeposit(order)
  if (action === 'payMiddle') return handlePayMiddle(order)
  if (action === 'markBanquetCompleted') return handleMarkBanquetCompleted(order)
  if (action === 'payFinal') return handlePayFinal(order)
  if (action === 'markCompleted') return handleMarkCompleted(order)
}

// 加载订单列表
async function loadOrders() {
  loading.value = true
  try {
    const params = {}
    if (searchForm.status) params.status = searchForm.status
    
    const response = await banquetOrderApi.getOrderList(params)
    orders.value = response.data || []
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

function resetCreateForm() {
  createForm.bookingId = ''
  createForm.depositAmount = 0
  createForm.middleAmount = 0
  createForm.middlePaymentDeadline = ''
  createForm.items = [{ itemType: 'MAIN_TABLE', itemName: '', quantity: 1, unitPrice: 0, remark: '' }]
}

function handleAddCreateItem() {
  createForm.items.push({ itemType: 'GUEST_TABLE', itemName: '', quantity: 1, unitPrice: 0, remark: '' })
}

function handleRemoveCreateItem(idx) {
  createForm.items.splice(idx, 1)
}

async function confirmCreateOrder() {
  if (!createFormRef.value) return
  await createFormRef.value.validate(async (valid) => {
    if (!valid) return
    try {
      await banquetOrderApi.createOrder({
        bookingId: Number(createForm.bookingId),
        depositAmount: createForm.depositAmount,
        middleAmount: createForm.middleAmount,
        middlePaymentDeadline: createForm.middlePaymentDeadline,
        items: createForm.items.map(i => ({
          itemType: i.itemType,
          itemName: i.itemName,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          remark: i.remark,
        })),
      })
      ElMessage.success('婚宴订单创建成功')
      createDialogVisible.value = false
      // 清理 query，避免刷新页面重复弹出
      if (route.query?.createFromBookingId) {
        router.replace({ path: route.path, query: {} })
      }
      await loadOrders()
    } catch (error) {
      console.error('创建婚宴订单失败:', error)
      ElMessage.error('创建婚宴订单失败')
    }
  })
}

// 查看详情
async function handleViewDetail(order) {
  try {
    const response = await banquetOrderApi.getOrderDetail(order.id)
    selectedOrder.value = response.data
    orderItems.value = response.data?.items || []
    detailDialogVisible.value = true
  } catch (error) {
    console.error('加载订单详情失败:', error)
    ElMessage.error('加载订单详情失败')
  }
}

// 支付定金
function handlePayDeposit(order) {
  selectedOrder.value = order
  paymentTitle.value = `支付定金 - ¥${order.depositAmount?.toFixed(2) || '0.00'}`
  currentPaymentAction.value = 'deposit'
  paymentForm.paymentMethod = 'WECHAT'
  paymentDialogVisible.value = true
}

// 支付中期款
function handlePayMiddle(order) {
  selectedOrder.value = order
  paymentTitle.value = `支付中期款 - ¥${order.middleAmount?.toFixed(2) || '0.00'}`
  currentPaymentAction.value = 'middle'
  paymentForm.paymentMethod = 'WECHAT'
  paymentDialogVisible.value = true
}

// 支付尾款
function handlePayFinal(order) {
  selectedOrder.value = order
  paymentTitle.value = `支付尾款 - ¥${order.finalAmount?.toFixed(2) || '0.00'}`
  currentPaymentAction.value = 'final'
  paymentForm.paymentMethod = 'WECHAT'
  paymentDialogVisible.value = true
}

// 确认支付
async function confirmPayment() {
  if (!selectedOrder.value) return
  
  try {
    if (currentPaymentAction.value === 'deposit') {
      await banquetOrderApi.payDeposit(selectedOrder.value.id, paymentForm.paymentMethod)
      ElMessage.success('定金支付成功')
    } else if (currentPaymentAction.value === 'middle') {
      await banquetOrderApi.payMiddle(selectedOrder.value.id, paymentForm.paymentMethod)
      ElMessage.success('中期款支付成功，已自动锁厅')
    } else if (currentPaymentAction.value === 'final') {
      await banquetOrderApi.payFinal(selectedOrder.value.id, paymentForm.paymentMethod)
      ElMessage.success('尾款支付成功')
    }
    
    paymentDialogVisible.value = false
    await loadOrders()
  } catch (error) {
    console.error('支付失败:', error)
    ElMessage.error('支付失败')
  }
}

// 标记婚宴完成
async function handleMarkBanquetCompleted(order) {
  try {
    await ElMessageBox.confirm('确定要标记婚宴已完成吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
    
    await banquetOrderApi.markBanquetCompleted(order.id)
    ElMessage.success('已标记婚宴完成')
    await loadOrders()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('操作失败:', error)
      ElMessage.error('操作失败')
    }
  }
}

// 标记订单完成
async function handleMarkCompleted(order) {
  try {
    await ElMessageBox.confirm('确定要标记订单完成吗？完成后将自动解锁桌位。', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
    
    await banquetOrderApi.markCompleted(order.id)
    ElMessage.success('订单已完成，桌位已解锁')
    await loadOrders()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('操作失败:', error)
      ElMessage.error('操作失败')
    }
  }
}

// 取消订单
async function handleCancel(order) {
  try {
    const { value: reason } = await ElMessageBox.prompt('请输入取消原因', '取消订单', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputPlaceholder: '取消原因',
    })
    
    await banquetOrderApi.cancelOrder(order.id, reason)
    ElMessage.success('订单已取消')
    await loadOrders()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('取消失败:', error)
      ElMessage.error('取消失败')
    }
  }
}

onMounted(() => {
  loadOrders()
  // 从“预订管理 -> 创建订单”跳转过来时，自动打开创建弹窗并预填 bookingId
  const bookingId = route.query?.createFromBookingId
  if (bookingId) {
    resetCreateForm()
    createForm.bookingId = String(bookingId)
    createDialogVisible.value = true
  }
})
</script>

<style scoped>
.orders-page {
  padding: 0;
}

.create-order-form :deep(.el-form-item) {
  margin-bottom: 14px;
}

.create-order-items-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 6px 0 10px;
}

.create-order-items-header .title {
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.create-order-items-table :deep(.el-input__wrapper),
.create-order-items-table :deep(.el-select__wrapper) {
  width: 100%;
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

.search-btn :deep(.el-icon),
.reset-btn :deep(.el-icon) {
  margin-right: 4px;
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

.payment-progress {
  font-size: 12px;
  line-height: 1.5;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.payment-total {
  color: #303133;
  font-weight: 700;
  font-size: 13px;
}

.payment-stages {
  color: #a0a4ad;
  font-size: 11px;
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
.dot-info { background: #909399; }
.dot-primary { background: #409eff; }
.dot-success { background: #67c23a; }
.dot-danger { background: #f56c6c; }
.dot-muted { background: #c0c4cc; }

.action-cell {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 8px;
}

.primary-action-btn {
  min-width: 96px;
  font-weight: 600;
}

.primary-action-placeholder {
  display: inline-block;
  min-width: 96px;
  height: 24px;
}

.danger-text-btn {
  color: #f56c6c;
}

.amount-text {
  display: inline-block;
  width: 100%;
  text-align: right;
}

.amount-strong {
  font-weight: 700;
  color: #303133;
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
  font-size: 16px;
  font-weight: 700;
  color: #303133;
}
</style>
