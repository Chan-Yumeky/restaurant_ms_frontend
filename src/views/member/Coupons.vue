<template>
  <div class="coupons-page">
    <PageHeader
      title="优惠券管理"
      subtitle="查看会员券与通用券状态，支持快速筛选和新券创建。"
      tag="Member"
    >
      <template #actions>
        <el-button class="refresh-btn" @click="loadCoupons">刷新</el-button>
      </template>
    </PageHeader>

    <el-card>
      <div class="toolbar">
        <div class="toolbar-left">
          <el-form :inline="true" :model="searchForm" class="search-form">
            <el-form-item label="会员">
              <el-select v-model="searchForm.memberId" placeholder="全部" clearable filterable style="width: 220px;" @change="handleSearch">
                <el-option
                  v-for="member in members"
                  :key="member.id"
                  :label="`${member.phone}${member.name ? ' - ' + member.name : ''}`"
                  :value="member.id"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="状态">
              <el-select v-model="searchForm.status" placeholder="全部" clearable style="width: 140px;" @change="handleSearch">
                <el-option label="未使用" value="UNUSED" />
                <el-option label="已使用" value="USED" />
                <el-option label="已过期" value="EXPIRED" />
              </el-select>
            </el-form-item>
            <el-form-item label="类型">
              <el-select v-model="searchForm.type" placeholder="全部" clearable style="width: 160px;" @change="handleSearch">
                <el-option label="生日券" value="BIRTHDAY" />
                <el-option label="宴会后券" value="BANQUET" />
                <el-option label="库存联动特价券" value="STOCK" />
              </el-select>
            </el-form-item>
            <el-form-item>
              <el-button class="gold-accent-btn" @click="handleSearch">查询</el-button>
              <el-button class="reset-btn" @click="handleReset">重置</el-button>
              <el-button class="stock-btn" @click="loadActiveStockCoupons">库存联动特价券</el-button>
            </el-form-item>
          </el-form>
        </div>
        <div class="toolbar-right">
          <el-button class="gold-accent-btn create-btn" @click="handleCreateCoupon">创建优惠券</el-button>
        </div>
      </div>
      
      <!-- 优惠券列表表格 -->
      <el-table
        :data="filteredCoupons"
        v-loading="loading"
        border
        stripe
        class="coupon-table"
        :row-style="{ height: '54px' }"
        :header-cell-style="{ background: '#fafbfc', color: '#606266' }"
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column label="会员" min-width="170" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.memberId ? getMemberPhone(row.memberId) : '通用券' }}
          </template>
        </el-table-column>
        <el-table-column prop="type" label="类型" width="130" align="center">
          <template #default="{ row }">
            {{ getCouponTypeText(row.type) }}
          </template>
        </el-table-column>
        <el-table-column prop="name" label="名称" min-width="160" show-overflow-tooltip />
        <el-table-column label="优惠内容" width="170" align="right">
          <template #default="{ row }">
            <span v-if="row.amount">满减 ¥{{ row.amount?.toFixed(2) }}</span>
            <span v-else-if="row.discount">折扣 {{ (row.discount * 10).toFixed(1) }}折</span>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="minAmount" label="最低消费" width="130" align="right">
          <template #default="{ row }">
            {{ row.minAmount ? `¥${row.minAmount.toFixed(2)}` : '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="110" align="center">
          <template #default="{ row }">
            <el-tag :type="getStatusTagType(row.status)">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="expireDate" label="过期日期" width="120" align="center" />
        <el-table-column prop="usedAt" label="使用时间" width="180" align="center">
          <template #default="{ row }">
            {{ row.usedAt ? formatDateTime(row.usedAt) : '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="180" align="center">
          <template #default="{ row }">
            {{ formatDateTime(row.createdAt) }}
          </template>
        </el-table-column>
      </el-table>
      
      <!-- 创建优惠券对话框 -->
      <el-dialog
        v-model="createDialogVisible"
        title="创建优惠券"
        width="600px"
        append-to-body
        top="10vh"
        class="coupon-dialog"
      >
        <el-form :model="couponForm" :rules="couponRules" ref="couponFormRef" label-width="120px" class="dialog-form">
          <el-form-item label="会员" prop="memberId">
            <el-select v-model="couponForm.memberId" placeholder="选择会员（留空为通用券）" clearable filterable style="width: 100%;">
              <el-option
                v-for="member in members"
                :key="member.id"
                :label="`${member.phone}${member.name ? ' - ' + member.name : ''}`"
                :value="member.id"
              />
            </el-select>
            <div class="form-tip">
              留空表示创建库存联动特价券（通用券）
            </div>
          </el-form-item>
          <el-form-item label="类型" prop="type">
            <el-select v-model="couponForm.type" placeholder="选择类型" style="width: 100%;">
              <el-option label="生日券" value="BIRTHDAY" />
              <el-option label="宴会后券" value="BANQUET" />
              <el-option label="库存联动特价券" value="STOCK" />
            </el-select>
          </el-form-item>
          <el-form-item label="名称" prop="name">
            <el-input v-model="couponForm.name" placeholder="请输入优惠券名称" />
          </el-form-item>
          <el-form-item label="优惠方式">
            <el-radio-group v-model="couponForm.couponType">
              <el-radio label="amount">满减</el-radio>
              <el-radio label="discount">折扣</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="优惠金额" v-if="couponForm.couponType === 'amount'">
            <el-input-number
              v-model="couponForm.amount"
              :min="0"
              :precision="2"
              placeholder="请输入优惠金额"
              style="width: 100%;"
            />
          </el-form-item>
          <el-form-item label="折扣率" v-if="couponForm.couponType === 'discount'">
            <el-input-number
              v-model="couponForm.discount"
              :min="0"
              :max="1"
              :step="0.1"
              :precision="2"
              placeholder="请输入折扣率（0.8表示8折）"
              style="width: 100%;"
            />
          </el-form-item>
          <el-form-item label="最低消费">
            <el-input-number
              v-model="couponForm.minAmount"
              :min="0"
              :precision="2"
              placeholder="请输入最低消费金额（可选）"
              style="width: 100%;"
            />
          </el-form-item>
          <el-form-item label="过期日期" prop="expireDate">
            <el-date-picker
              v-model="couponForm.expireDate"
              type="date"
              placeholder="选择过期日期"
              format="YYYY-MM-DD"
              value-format="YYYY-MM-DD"
              style="width: 100%;"
            />
          </el-form-item>
        </el-form>
        
        <template #footer>
          <el-button class="dialog-cancel-btn" @click="createDialogVisible = false">取消</el-button>
          <el-button class="gold-accent-btn dialog-primary-btn" @click="confirmCreateCoupon">确定</el-button>
        </template>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { couponApi } from '@/api/member'
import { memberApi } from '@/api/member'
import dayjs from 'dayjs'
import PageHeader from '@/components/PageHeader.vue'

// 数据
const coupons = ref([])
const members = ref([])
const loading = ref(false)
const createDialogVisible = ref(false)
const couponFormRef = ref(null)

const searchForm = reactive({
  memberId: null,
  status: '',
  type: '',
})

const couponForm = reactive({
  memberId: null,
  type: 'BIRTHDAY',
  name: '',
  couponType: 'amount', // amount 或 discount
  amount: 0,
  discount: 0.8,
  minAmount: 0,
  expireDate: '',
})

const couponRules = {
  type: [{ required: true, message: '请选择类型', trigger: 'change' }],
  name: [{ required: true, message: '请输入名称', trigger: 'blur' }],
  expireDate: [{ required: true, message: '请选择过期日期', trigger: 'change' }],
}

// 过滤后的优惠券列表
const filteredCoupons = computed(() => {
  let result = coupons.value
  if (searchForm.memberId) {
    result = result.filter(coupon => coupon.memberId === searchForm.memberId)
  }
  if (searchForm.status) {
    result = result.filter(coupon => coupon.status === searchForm.status)
  }
  if (searchForm.type) {
    result = result.filter(coupon => coupon.type === searchForm.type)
  }
  return result
})

// 获取会员手机号
function getMemberPhone(memberId) {
  const member = members.value.find(m => m.id === memberId)
  return member ? member.phone : '-'
}

// 获取优惠券类型文本
function getCouponTypeText(type) {
  const typeMap = {
    BIRTHDAY: '生日券',
    BANQUET: '宴会后券',
    STOCK: '库存联动特价券',
  }
  return typeMap[type] || type
}

// 获取状态文本
function getStatusText(status) {
  const statusMap = {
    UNUSED: '未使用',
    USED: '已使用',
    EXPIRED: '已过期',
  }
  return statusMap[status] || status
}

// 获取状态标签类型
function getStatusTagType(status) {
  const typeMap = {
    UNUSED: 'success',
    USED: 'info',
    EXPIRED: 'danger',
  }
  return typeMap[status] || ''
}

// 格式化日期时间
function formatDateTime(dateTime) {
  if (!dateTime) return '-'
  return dayjs(dateTime).format('YYYY-MM-DD HH:mm:ss')
}

// 加载会员列表
async function loadMembers() {
  try {
    const response = await memberApi.getMemberList()
    members.value = response.data || []
  } catch (error) {
    console.error('加载会员列表失败:', error)
  }
}

// 加载优惠券列表（从所有会员的优惠券中汇总）
async function loadCoupons() {
  loading.value = true
  try {
    // 由于没有统一的优惠券列表接口，我们需要从所有会员的优惠券中汇总
    // 这里先加载所有会员，然后获取每个会员的优惠券
    const allCoupons = []
    
    // 先加载所有会员
    const membersResponse = await memberApi.getMemberList()
    const allMembers = membersResponse.data || []
    
    // 获取每个会员的优惠券
    for (const member of allMembers) {
      try {
        const couponsResponse = await couponApi.getMemberCoupons(member.id)
        const memberCoupons = couponsResponse.data || []
        allCoupons.push(...memberCoupons)
      } catch (error) {
        // 忽略单个会员加载失败
        console.warn(`加载会员 ${member.id} 的优惠券失败:`, error)
      }
    }
    
    // 加载库存联动特价券
    try {
      const stockCouponsResponse = await couponApi.getActiveStockCoupons()
      const stockCoupons = stockCouponsResponse.data || []
      allCoupons.push(...stockCoupons)
    } catch (error) {
      console.warn('加载库存联动特价券失败:', error)
    }
    
    coupons.value = allCoupons
  } catch (error) {
    console.error('加载优惠券列表失败:', error)
    ElMessage.error('加载优惠券列表失败')
  } finally {
    loading.value = false
  }
}

// 查询
function handleSearch() {
  // 使用computed过滤，无需额外操作
}

// 重置
function handleReset() {
  searchForm.memberId = null
  searchForm.status = ''
  searchForm.type = ''
}

// 创建优惠券
function handleCreateCoupon() {
  couponForm.memberId = null
  couponForm.type = 'BIRTHDAY'
  couponForm.name = ''
  couponForm.couponType = 'amount'
  couponForm.amount = 0
  couponForm.discount = 0.8
  couponForm.minAmount = 0
  couponForm.expireDate = ''
  createDialogVisible.value = true
}

// 确认创建优惠券
async function confirmCreateCoupon() {
  if (!couponFormRef.value) return
  
  await couponFormRef.value.validate(async (valid) => {
    if (!valid) return
    
    // 验证优惠方式
    if (couponForm.couponType === 'amount' && !couponForm.amount) {
      ElMessage.warning('请输入优惠金额')
      return
    }
    if (couponForm.couponType === 'discount' && !couponForm.discount) {
      ElMessage.warning('请输入折扣率')
      return
    }
    
    try {
      const data = {
        memberId: couponForm.memberId || null,
        type: couponForm.type,
        name: couponForm.name,
        amount: couponForm.couponType === 'amount' ? couponForm.amount : null,
        discount: couponForm.couponType === 'discount' ? couponForm.discount : null,
        minAmount: couponForm.minAmount || null,
        expireDate: couponForm.expireDate,
      }
      
      await couponApi.createCoupon(data)
      ElMessage.success('优惠券创建成功')
      createDialogVisible.value = false
      await loadCoupons()
    } catch (error) {
      console.error('创建优惠券失败:', error)
      ElMessage.error('创建优惠券失败')
    }
  })
}

// 查看库存联动特价券
async function loadActiveStockCoupons() {
  loading.value = true
  try {
    const response = await couponApi.getActiveStockCoupons()
    coupons.value = response.data || []
    // 重置筛选条件
    searchForm.memberId = null
    searchForm.status = ''
    searchForm.type = 'STOCK'
  } catch (error) {
    console.error('加载库存联动特价券失败:', error)
    ElMessage.error('加载库存联动特价券失败')
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await loadMembers()
  await loadCoupons()
})
</script>

<style scoped>
.coupons-page {
  padding: 0;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  padding: 8px 10px;
  margin-bottom: 14px;
  background: #fafbfc;
  border: 1px solid #ebeef5;
  border-radius: 10px;
}

.toolbar-left {
  display: inline-flex;
  align-items: center;
}

.toolbar-right {
  display: inline-flex;
  align-items: center;
}

.search-form {
  margin-bottom: 0;
}

.refresh-btn {
  border-radius: 8px;
}

.create-btn {
  min-width: 102px;
}

.reset-btn {
  border-radius: 8px;
}

.stock-btn {
  border-radius: 8px;
  border: 1px solid rgba(103, 194, 58, 0.35);
  color: #4f8f26;
  background: linear-gradient(180deg, #f7fff2 0%, #effbe5 100%);
  font-weight: 600;
}

.stock-btn:hover,
.stock-btn:focus {
  color: #40741f;
  border-color: rgba(103, 194, 58, 0.55);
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

.coupon-table {
  font-size: 13px;
}

.dialog-form :deep(.el-form-item) {
  margin-bottom: 18px;
}

.dialog-form :deep(.el-form-item__label) {
  color: #606266;
  font-weight: 600;
}

.form-tip {
  margin-top: 5px;
  color: #909399;
  font-size: 12px;
}

.dialog-cancel-btn,
.dialog-primary-btn {
  min-width: 78px;
  border-radius: 8px;
}

.coupon-dialog :deep(.el-dialog) {
  border-radius: 12px;
  overflow: hidden;
}

.coupon-dialog :deep(.el-dialog__header) {
  padding: 14px 18px;
  border-bottom: 1px solid #f0f2f5;
  background: linear-gradient(180deg, #fffdf7 0%, #fff 100%);
}

.coupon-dialog :deep(.el-dialog__title) {
  font-weight: 700;
  color: #303133;
}

.coupon-dialog :deep(.el-dialog__body) {
  padding: 18px 20px 8px;
}
</style>
