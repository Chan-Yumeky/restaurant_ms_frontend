<template>
  <div class="bookings-page">
    <PageHeader
      title="婚宴预订管理"
      subtitle="管理婚宴预订审批与订单创建，默认展示今日及未来预订。"
      tag="Banquet"
    >
      <template #actions>
        <el-button class="gold-accent-btn" @click="handleCreateBooking">创建预订</el-button>
      </template>
    </PageHeader>
    <el-card>
      <!-- 筛选条件 -->
      <el-form :inline="true" :model="searchForm" class="search-form search-toolbar">
        <el-form-item label="场地">
          <el-select v-model="searchForm.venueId" placeholder="全部" clearable style="width: 150px;">
            <el-option
              v-for="venue in venues"
              :key="venue.id"
              :label="venue.name"
              :value="venue.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="全部" clearable style="width: 150px;">
            <el-option label="待审批" value="PENDING" />
            <el-option label="已审批" value="APPROVED" />
            <el-option label="已拒绝" value="REJECTED" />
            <el-option label="已取消" value="CANCELLED" />
            <el-option label="已过期" value="EXPIRED" />
          </el-select>
        </el-form-item>
        <el-form-item label="预订日期">
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
            style="width: 240px;"
            @change="handleDateRangeChange"
          />
        </el-form-item>
        <el-form-item>
          <el-button class="gold-accent-btn search-btn" @click="handleSearch">查询</el-button>
          <el-button class="reset-btn neutral-btn" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
      
      <!-- 预订列表表格 -->
      <el-table :data="bookings" v-loading="loading" border stripe class="bookings-table">
        <el-table-column prop="id" label="预订ID" width="100" show-overflow-tooltip />
        <el-table-column prop="customerName" label="客户姓名" width="120" show-overflow-tooltip />
        <el-table-column prop="customerPhone" label="客户电话" width="130" show-overflow-tooltip />
        <el-table-column label="场地" width="100">
          <template #default="{ row }">
            {{ getVenueName(row.venueId) }}
          </template>
        </el-table-column>
        <el-table-column prop="bookingDate" label="预订日期" width="120" show-overflow-tooltip />
        <el-table-column prop="timeSlot" label="时段" width="100">
          <template #default="{ row }">
            {{ getTimeSlotText(row.timeSlot) }}
          </template>
        </el-table-column>
        <el-table-column prop="guestCount" label="宾客人数" width="100" />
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
        <el-table-column prop="createdAt" label="创建时间" width="180" show-overflow-tooltip>
          <template #default="{ row }">
            {{ formatDateTime(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="250" fixed="right">
          <template #default="{ row }">
            <div class="action-cell">
              <el-button size="small" text @click="handleViewDetail(row)">详情</el-button>
              <el-button
                v-if="row.status === 'PENDING'"
                size="small"
                class="gold-accent-btn primary-action-btn"
                @click="handleApprove(row)"
              >
                审批
              </el-button>
              <el-button
                v-if="row.status === 'APPROVED'"
                size="small"
                class="gold-accent-btn primary-action-btn"
                @click="handleCreateOrderFromBooking(row)"
              >
                创建订单
              </el-button>
              <el-button
                v-if="row.status === 'PENDING'"
                size="small"
                text
                class="warning-text-btn"
                @click="handleReject(row)"
              >
                拒绝
              </el-button>
              <el-button
                v-if="row.status === 'PENDING' || row.status === 'APPROVED'"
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
      
      <!-- 创建预订对话框 -->
      <el-dialog
        v-model="createDialogVisible"
        title="创建婚宴预订"
        width="600px"
        append-to-body
      >
        <el-form :model="bookingForm" :rules="bookingRules" ref="bookingFormRef" label-width="100px">
          <el-form-item label="客户姓名" prop="customerName">
            <el-input v-model="bookingForm.customerName" placeholder="请输入客户姓名" />
          </el-form-item>
          <el-form-item label="客户电话" prop="customerPhone">
            <el-input v-model="bookingForm.customerPhone" placeholder="请输入客户电话" />
          </el-form-item>
          <el-form-item label="预订日期" prop="bookingDate">
            <el-date-picker
              v-model="bookingForm.bookingDate"
              type="date"
              placeholder="选择预订日期"
              format="YYYY-MM-DD"
              value-format="YYYY-MM-DD"
              style="width: 100%;"
            />
          </el-form-item>
          <el-form-item label="时段" prop="timeSlot">
            <el-select v-model="bookingForm.timeSlot" placeholder="选择时段" style="width: 100%;">
              <el-option label="早宴" value="MORNING" />
              <el-option label="午宴" value="AFTERNOON" />
              <el-option label="晚宴" value="EVENING" />
            </el-select>
          </el-form-item>
          <el-form-item label="场地" prop="venueId">
            <el-select v-model="bookingForm.venueId" placeholder="选择场地" style="width: 100%;">
              <el-option
                v-for="venue in venues"
                :key="venue.id"
                :label="venue.name"
                :value="venue.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="宾客人数" prop="guestCount">
            <el-input-number
              v-model="bookingForm.guestCount"
              :min="1"
              placeholder="请输入宾客人数"
              style="width: 100%;"
            />
          </el-form-item>
          <el-form-item label="锁定桌数" prop="reservedTables">
            <el-input-number
              v-model="bookingForm.reservedTables"
              :min="1"
              placeholder="请输入锁定桌数"
              style="width: 100%;"
            />
            <div style="color: #909399; font-size: 12px; margin-top: 6px;">
              用于锁厅/锁桌计算（必须大于0）
            </div>
          </el-form-item>
          <el-form-item label="备注">
            <el-input
              v-model="bookingForm.remark"
              type="textarea"
              :rows="3"
              placeholder="请输入备注信息"
            />
          </el-form-item>
        </el-form>
        
        <template #footer>
          <el-button @click="createDialogVisible = false">取消</el-button>
          <el-button class="gold-accent-btn" @click="confirmCreateBooking">确定</el-button>
        </template>
      </el-dialog>
      
      <!-- 预订详情对话框 -->
      <el-dialog
        v-model="detailDialogVisible"
        :title="`预订详情 - #${selectedBooking?.id}`"
        width="600px"
        append-to-body
      >
        <el-descriptions :column="2" border v-if="selectedBooking">
          <el-descriptions-item label="预订ID">{{ selectedBooking.id }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="getStatusTagType(selectedBooking.status)">
              {{ getStatusText(selectedBooking.status) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="客户姓名">{{ selectedBooking.customerName }}</el-descriptions-item>
          <el-descriptions-item label="客户电话">{{ selectedBooking.customerPhone }}</el-descriptions-item>
          <el-descriptions-item label="场地">{{ getVenueName(selectedBooking.venueId) }}</el-descriptions-item>
          <el-descriptions-item label="预订日期">{{ selectedBooking.bookingDate }}</el-descriptions-item>
          <el-descriptions-item label="时段">{{ getTimeSlotText(selectedBooking.timeSlot) }}</el-descriptions-item>
          <el-descriptions-item label="宾客人数">{{ selectedBooking.guestCount }}人</el-descriptions-item>
          <el-descriptions-item label="创建时间" :span="2">
            {{ formatDateTime(selectedBooking.createdAt) }}
          </el-descriptions-item>
          <el-descriptions-item label="备注" :span="2" v-if="selectedBooking.remark">
            {{ selectedBooking.remark }}
          </el-descriptions-item>
        </el-descriptions>
        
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
import { bookingApi } from '@/api/banquet'
import { venueApi } from '@/api/operation'
import dayjs from 'dayjs'
import { useRouter } from 'vue-router'
import PageHeader from '@/components/PageHeader.vue'

// 数据
const bookings = ref([])
const venues = ref([])
const loading = ref(false)
const selectedBooking = ref(null)
const createDialogVisible = ref(false)
const detailDialogVisible = ref(false)
const dateRange = ref(null)

const searchForm = reactive({
  venueId: null,
  status: '',
  startDate: '',
  endDate: '',
})

const bookingForm = reactive({
  customerName: '',
  customerPhone: '',
  bookingDate: '',
  timeSlot: '',
  venueId: null,
  guestCount: 1,
  reservedTables: 1,
  remark: '',
})

const bookingFormRef = ref(null)

const bookingRules = {
  customerName: [{ required: true, message: '请输入客户姓名', trigger: 'blur' }],
  customerPhone: [
    { required: true, message: '请输入客户电话', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' },
  ],
  bookingDate: [{ required: true, message: '请选择预订日期', trigger: 'change' }],
  timeSlot: [{ required: true, message: '请选择时段', trigger: 'change' }],
  venueId: [{ required: true, message: '请选择场地', trigger: 'change' }],
  guestCount: [{ required: true, message: '请输入宾客人数', trigger: 'blur' }],
  reservedTables: [{ required: true, message: '请输入锁定桌数（必须大于0）', trigger: 'blur' }],
}

// 获取状态文本
function getStatusText(status) {
  const statusMap = {
    PENDING: '待审批',
    APPROVED: '已审批',
    REJECTED: '已拒绝',
    CANCELLED: '已取消',
    EXPIRED: '已过期',
  }
  return statusMap[status] || status
}

// 获取状态标签类型
function getStatusTagType(status) {
  const typeMap = {
    PENDING: 'warning',
    APPROVED: 'success',
    REJECTED: 'danger',
    CANCELLED: 'info',
    EXPIRED: 'info',
  }
  return typeMap[status] || ''
}

function getStatusDotClass(status) {
  const map = {
    PENDING: 'dot-warning',
    APPROVED: 'dot-success',
    REJECTED: 'dot-danger',
    CANCELLED: 'dot-muted',
    EXPIRED: 'dot-muted',
  }
  return map[status] || 'dot-muted'
}

// 获取时段文本
function getTimeSlotText(timeSlot) {
  const timeSlotMap = {
    MORNING: '早宴',
    AFTERNOON: '午宴',
    EVENING: '晚宴',
  }
  return timeSlotMap[timeSlot] || timeSlot
}

// 获取场地名称
function getVenueName(venueId) {
  const venue = venues.value.find(v => v.id === venueId)
  return venue ? venue.name : '-'
}

// 格式化日期时间
function formatDateTime(dateTime) {
  if (!dateTime) return '-'
  return dayjs(dateTime).format('YYYY-MM-DD HH:mm:ss')
}

// 日期范围变化
function handleDateRangeChange(dates) {
  if (dates && dates.length === 2) {
    searchForm.startDate = dates[0]
    searchForm.endDate = dates[1]
  } else {
    searchForm.startDate = ''
    searchForm.endDate = ''
  }
}

// 加载场地列表
async function loadVenues() {
  try {
    const response = await venueApi.getVenueList()
    venues.value = response.data || []
  } catch (error) {
    console.error('加载场地列表失败:', error)
  }
}

// 加载预订列表
async function loadBookings() {
  loading.value = true
  try {
    const params = {}
    if (searchForm.venueId) params.venueId = searchForm.venueId
    if (searchForm.status) params.status = searchForm.status
    // 默认只显示“今天及以后”的预订；只有当用户手动选择了日期范围时，才按用户条件查询（可包含过去日期）
    if (searchForm.startDate || searchForm.endDate) {
      if (searchForm.startDate) params.startDate = searchForm.startDate
      if (searchForm.endDate) params.endDate = searchForm.endDate
    } else {
      params.startDate = dayjs().format('YYYY-MM-DD')
    }
    
    const response = await bookingApi.getBookingList(params)
    bookings.value = response.data || []
  } catch (error) {
    console.error('加载预订列表失败:', error)
    ElMessage.error('加载预订列表失败')
  } finally {
    loading.value = false
  }
}

// 查询
function handleSearch() {
  loadBookings()
}

// 重置
function handleReset() {
  searchForm.venueId = null
  searchForm.status = ''
  searchForm.startDate = ''
  searchForm.endDate = ''
  dateRange.value = null
  loadBookings()
}

// 查看详情
function handleViewDetail(booking) {
  selectedBooking.value = booking
  detailDialogVisible.value = true
}

// 创建预订
function handleCreateBooking() {
  bookingForm.customerName = ''
  bookingForm.customerPhone = ''
  bookingForm.bookingDate = ''
  bookingForm.timeSlot = ''
  bookingForm.venueId = null
  bookingForm.guestCount = 1
  bookingForm.reservedTables = 1
  bookingForm.remark = ''
  createDialogVisible.value = true
}

const router = useRouter()

// 从已审批预订创建订单（跳转到婚宴订单页并自动打开创建弹窗）
function handleCreateOrderFromBooking(booking) {
  router.push({
    path: '/banquet/orders',
    query: {
      createFromBookingId: String(booking.id),
    },
  })
}

// 确认创建预订
async function confirmCreateBooking() {
  if (!bookingFormRef.value) return
  
  await bookingFormRef.value.validate(async (valid) => {
    if (!valid) return
    
    try {
      await bookingApi.createBooking(bookingForm)
      ElMessage.success('预订创建成功')
      createDialogVisible.value = false
      await loadBookings()
    } catch (error) {
      console.error('创建预订失败:', error)
      ElMessage.error('创建预订失败')
    }
  })
}

// 审批预订
async function handleApprove(booking) {
  try {
    await ElMessageBox.confirm('确定要审批该预订吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
    
    await bookingApi.approveBooking(booking.id)
    ElMessage.success('审批成功')
    await loadBookings()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('审批失败:', error)
      ElMessage.error('审批失败')
    }
  }
}

// 拒绝预订
async function handleReject(booking) {
  try {
    const { value: reason } = await ElMessageBox.prompt('请输入拒绝原因', '拒绝预订', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputPlaceholder: '拒绝原因',
    })
    
    await bookingApi.rejectBooking(booking.id, reason)
    ElMessage.success('已拒绝该预订')
    await loadBookings()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('拒绝失败:', error)
      ElMessage.error('拒绝失败')
    }
  }
}

// 取消预订
async function handleCancel(booking) {
  try {
    await ElMessageBox.confirm('确定要取消该预订吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
    
    await bookingApi.cancelBooking(booking.id)
    ElMessage.success('预订已取消')
    await loadBookings()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('取消失败:', error)
      ElMessage.error('取消失败')
    }
  }
}

onMounted(async () => {
  await loadVenues()
  await loadBookings()
})
</script>

<style scoped>
.bookings-page {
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

.bookings-table :deep(.el-table__row) {
  height: 54px;
}

.bookings-table :deep(.el-table__cell) {
  font-size: 13px;
}

.bookings-table :deep(.el-table__header .el-table__cell) {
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

.warning-text-btn {
  color: #e6a23c;
}

.danger-text-btn {
  color: #f56c6c;
}
</style>
