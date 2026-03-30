<template>
  <div class="casual-reservations-page">
    <PageHeader
      title="散客预订管理"
      subtitle="管理散客预订审批与桌位分配，默认展示今日及未来预订。"
      tag="Banquet"
    >
      <template #actions>
        <el-button class="gold-accent-btn" @click="handleCreateReserve">创建预订</el-button>
      </template>
    </PageHeader>
    <el-card>
      <!-- 筛选条件 -->
      <el-form :inline="true" :model="searchForm" class="search-form search-toolbar">
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="全部" clearable style="width: 150px;">
            <el-option label="待审批" value="PENDING" />
            <el-option label="已审批" value="APPROVED" />
            <el-option label="已拒绝" value="REJECTED" />
            <el-option label="已取消" value="CANCELLED" />
            <el-option label="已过期" value="EXPIRED" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button class="gold-accent-btn search-btn" @click="handleSearch">查询</el-button>
          <el-button class="reset-btn neutral-btn" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
      
      <!-- 预订列表表格 -->
      <el-table :data="reserves" v-loading="loading" border stripe class="reserves-table">
        <el-table-column prop="id" label="预订ID" width="100" show-overflow-tooltip />
        <el-table-column prop="customerName" label="客户姓名" width="120" show-overflow-tooltip />
        <el-table-column prop="customerPhone" label="客户电话" width="130" show-overflow-tooltip />
        <el-table-column label="桌位" width="100">
          <template #default="{ row }">
            {{ row.tableId ? getTableCode(row.tableId) : '待分配' }}
          </template>
        </el-table-column>
        <el-table-column prop="reserveDate" label="预订日期" width="120" show-overflow-tooltip />
        <el-table-column prop="reserveTime" label="预订时间" width="120">
          <template #default="{ row }">
            {{ row.reserveTime || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="guestCount" label="人数" width="80" />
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
        <el-table-column label="操作" width="300" fixed="right">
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
        title="创建散客预订"
        width="600px"
        append-to-body
      >
        <el-form :model="reserveForm" :rules="reserveRules" ref="reserveFormRef" label-width="100px">
          <el-form-item label="客户姓名" prop="customerName">
            <el-input v-model="reserveForm.customerName" placeholder="请输入客户姓名" />
          </el-form-item>
          <el-form-item label="客户电话" prop="customerPhone">
            <el-input v-model="reserveForm.customerPhone" placeholder="请输入客户电话" />
          </el-form-item>
          <el-form-item label="预订日期" prop="reserveDate">
            <el-date-picker
              v-model="reserveForm.reserveDate"
              type="date"
              placeholder="选择预订日期"
              format="YYYY-MM-DD"
              value-format="YYYY-MM-DD"
              style="width: 100%;"
            />
          </el-form-item>
          <el-form-item label="预订时间" prop="reserveTime">
            <el-time-picker
              v-model="reserveForm.reserveTime"
              placeholder="选择预订时间"
              format="HH:mm"
              value-format="HH:mm"
              style="width: 100%;"
            />
          </el-form-item>
          <el-form-item label="人数" prop="guestCount">
            <el-input-number
              v-model="reserveForm.guestCount"
              :min="1"
              placeholder="请输入人数"
              style="width: 100%;"
            />
          </el-form-item>
          <el-form-item label="备注">
            <el-input
              v-model="reserveForm.remark"
              type="textarea"
              :rows="3"
              placeholder="请输入备注信息"
            />
          </el-form-item>
        </el-form>
        
        <template #footer>
          <el-button @click="createDialogVisible = false">取消</el-button>
          <el-button class="gold-accent-btn" @click="confirmCreateReserve">确定</el-button>
        </template>
      </el-dialog>
      
      <!-- 审批对话框 -->
      <el-dialog
        v-model="approveDialogVisible"
        title="审批散客预订"
        width="500px"
        append-to-body
      >
        <el-form :model="approveForm" label-width="100px">
          <el-form-item label="预订信息">
            <div>
              <div>客户：{{ selectedReserve?.customerName }} ({{ selectedReserve?.customerPhone }})</div>
              <div>日期：{{ selectedReserve?.reserveDate }} {{ selectedReserve?.reserveTime }}</div>
              <div>人数：{{ selectedReserve?.guestCount }}人</div>
            </div>
          </el-form-item>
          <el-form-item label="分配桌位" prop="tableId">
            <el-select v-model="approveForm.tableId" placeholder="选择桌位" style="width: 100%;">
              <el-option
                v-for="table in availableTables"
                :key="table.id"
                :label="`${table.code} (${table.capacity}人)`"
                :value="table.id"
              />
            </el-select>
          </el-form-item>
        </el-form>
        
        <template #footer>
          <el-button @click="approveDialogVisible = false">取消</el-button>
          <el-button class="gold-accent-btn" @click="confirmApprove">确定审批</el-button>
        </template>
      </el-dialog>
      
      <!-- 预订详情对话框 -->
      <el-dialog
        v-model="detailDialogVisible"
        :title="`预订详情 - #${selectedReserve?.id}`"
        width="600px"
        append-to-body
      >
        <el-descriptions :column="2" border v-if="selectedReserve">
          <el-descriptions-item label="预订ID">{{ selectedReserve.id }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="getStatusTagType(selectedReserve.status)">
              {{ getStatusText(selectedReserve.status) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="客户姓名">{{ selectedReserve.customerName }}</el-descriptions-item>
          <el-descriptions-item label="客户电话">{{ selectedReserve.customerPhone }}</el-descriptions-item>
          <el-descriptions-item label="桌位">
            {{ selectedReserve.tableId ? getTableCode(selectedReserve.tableId) : '待分配' }}
          </el-descriptions-item>
          <el-descriptions-item label="预订日期">{{ selectedReserve.reserveDate }}</el-descriptions-item>
          <el-descriptions-item label="预订时间">{{ selectedReserve.reserveTime || '-' }}</el-descriptions-item>
          <el-descriptions-item label="人数">{{ selectedReserve.guestCount }}人</el-descriptions-item>
          <el-descriptions-item label="创建时间" :span="2">
            {{ formatDateTime(selectedReserve.createdAt) }}
          </el-descriptions-item>
          <el-descriptions-item label="备注" :span="2" v-if="selectedReserve.remark">
            {{ selectedReserve.remark }}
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
import { casualReserveApi } from '@/api/banquet'
import { tableApi } from '@/api/operation'
import dayjs from 'dayjs'
import PageHeader from '@/components/PageHeader.vue'

// 数据
const reserves = ref([])
const tables = ref([])
const availableTables = ref([])
const loading = ref(false)
const selectedReserve = ref(null)
const createDialogVisible = ref(false)
const approveDialogVisible = ref(false)
const detailDialogVisible = ref(false)

const searchForm = reactive({
  status: '',
  startDate: '',
  endDate: '',
})

const reserveForm = reactive({
  customerName: '',
  customerPhone: '',
  reserveDate: '',
  reserveTime: '',
  guestCount: 1,
  remark: '',
})

const approveForm = reactive({
  tableId: null,
})

const reserveFormRef = ref(null)

const reserveRules = {
  customerName: [{ required: true, message: '请输入客户姓名', trigger: 'blur' }],
  customerPhone: [
    { required: true, message: '请输入客户电话', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' },
  ],
  reserveDate: [{ required: true, message: '请选择预订日期', trigger: 'change' }],
  reserveTime: [{ required: true, message: '请选择预订时间', trigger: 'change' }],
  guestCount: [{ required: true, message: '请输入人数', trigger: 'blur' }],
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

// 获取桌位编号
function getTableCode(tableId) {
  const table = tables.value.find(t => t.id === tableId)
  return table ? table.code : '-'
}

// 格式化日期时间
function formatDateTime(dateTime) {
  if (!dateTime) return '-'
  return dayjs(dateTime).format('YYYY-MM-DD HH:mm:ss')
}

// 加载桌位列表
async function loadTables() {
  try {
    const response = await tableApi.getTableList()
    tables.value = response.data || []
    // 筛选空闲桌位用于审批时分配
    availableTables.value = tables.value.filter(t => t.status === 'FREE')
  } catch (error) {
    console.error('加载桌位列表失败:', error)
  }
}

// 加载预订列表
async function loadReserves() {
  loading.value = true
  try {
    const params = {}
    if (searchForm.status) params.status = searchForm.status

    // 默认只显示“今天及以后”的预订；只有当用户手动指定日期范围时，才按用户条件查询（可包含过去日期）
    if (searchForm.startDate || searchForm.endDate) {
      if (searchForm.startDate) params.startDate = searchForm.startDate
      if (searchForm.endDate) params.endDate = searchForm.endDate
    } else {
      params.startDate = dayjs().format('YYYY-MM-DD')
    }
    
    const response = await casualReserveApi.getReserveList(params)
    reserves.value = response.data || []
  } catch (error) {
    console.error('加载预订列表失败:', error)
    ElMessage.error('加载预订列表失败')
  } finally {
    loading.value = false
  }
}

// 查询
function handleSearch() {
  loadReserves()
}

// 重置
function handleReset() {
  searchForm.status = ''
  searchForm.startDate = ''
  searchForm.endDate = ''
  loadReserves()
}

// 查看详情
function handleViewDetail(reserve) {
  selectedReserve.value = reserve
  detailDialogVisible.value = true
}

// 创建预订
function handleCreateReserve() {
  reserveForm.customerName = ''
  reserveForm.customerPhone = ''
  reserveForm.reserveDate = ''
  reserveForm.reserveTime = ''
  reserveForm.guestCount = 1
  reserveForm.remark = ''
  createDialogVisible.value = true
}

// 确认创建预订
async function confirmCreateReserve() {
  if (!reserveFormRef.value) return
  
  await reserveFormRef.value.validate(async (valid) => {
    if (!valid) return
    
    try {
      await casualReserveApi.createReserve(reserveForm)
      ElMessage.success('预订创建成功，等待审批')
      createDialogVisible.value = false
      await loadReserves()
    } catch (error) {
      console.error('创建预订失败:', error)
      ElMessage.error('创建预订失败')
    }
  })
}

// 审批预订
async function handleApprove(reserve) {
  selectedReserve.value = reserve
  approveForm.tableId = null
  await loadTables() // 重新加载可用桌位
  approveDialogVisible.value = true
}

// 确认审批
async function confirmApprove() {
  if (!approveForm.tableId) {
    ElMessage.warning('请选择要分配的桌位')
    return
  }
  
  try {
    await casualReserveApi.approveReserve(selectedReserve.value.id, approveForm.tableId)
    ElMessage.success('审批成功，桌位已分配')
    approveDialogVisible.value = false
    await loadReserves()
  } catch (error) {
    console.error('审批失败:', error)
    ElMessage.error('审批失败')
  }
}

// 拒绝预订
async function handleReject(reserve) {
  try {
    const { value: reason } = await ElMessageBox.prompt('请输入拒绝原因', '拒绝预订', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputPlaceholder: '拒绝原因',
    })
    
    await casualReserveApi.rejectReserve(reserve.id, reason)
    ElMessage.success('已拒绝该预订')
    await loadReserves()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('拒绝失败:', error)
      ElMessage.error('拒绝失败')
    }
  }
}

// 取消预订
async function handleCancel(reserve) {
  try {
    const { value: reason } = await ElMessageBox.prompt('请输入取消原因', '取消预订', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputPlaceholder: '取消原因',
    })
    
    await casualReserveApi.cancelReserve(reserve.id, reason)
    ElMessage.success('预订已取消')
    await loadReserves()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('取消失败:', error)
      ElMessage.error('取消失败')
    }
  }
}

onMounted(async () => {
  await loadTables()
  await loadReserves()
})
</script>

<style scoped>
.casual-reservations-page {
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

.reserves-table :deep(.el-table__row) {
  height: 54px;
}

.reserves-table :deep(.el-table__cell) {
  font-size: 13px;
}

.reserves-table :deep(.el-table__header .el-table__cell) {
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
