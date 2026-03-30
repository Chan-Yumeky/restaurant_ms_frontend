<template>
  <div class="member-list-page">
    <PageHeader
      title="会员列表"
      subtitle="查看会员档案、等级与消费数据，支持注册与积分调整。"
      tag="Member"
    >
      <template #actions>
        <el-button class="refresh-btn" @click="loadMembers">刷新</el-button>
      </template>
    </PageHeader>

    <el-card>
      <div class="toolbar">
        <div class="toolbar-left">
          <el-form :inline="true" :model="searchForm" class="search-form">
            <el-form-item label="手机号">
              <el-input
                v-model="searchForm.phone"
                placeholder="请输入手机号"
                style="width: 220px;"
                clearable
                @keyup.enter="handleSearch"
              />
            </el-form-item>
            <el-form-item>
              <el-button class="gold-accent-btn" @click="handleSearch">查询</el-button>
              <el-button class="reset-btn" @click="handleReset">重置</el-button>
            </el-form-item>
          </el-form>
        </div>
        <div class="toolbar-right">
          <el-button class="gold-accent-btn create-btn" @click="handleRegister">注册会员</el-button>
        </div>
      </div>
      
      <!-- 会员列表表格 -->
      <el-table
        :data="filteredMembers"
        v-loading="loading"
        border
        stripe
        class="member-table"
        :row-style="{ height: '54px' }"
        :header-cell-style="{ background: '#fafbfc', color: '#606266' }"
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="phone" label="手机号" width="140" />
        <el-table-column prop="name" label="姓名" min-width="120" show-overflow-tooltip />
        <el-table-column prop="birthday" label="生日" width="120" align="center" />
        <el-table-column prop="level" label="会员等级" width="100">
          <template #default="{ row }">
            <el-tag :type="getLevelTagType(row.level)" size="small">
              {{ getLevelText(row.level) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="points" label="积分" width="100" align="right" />
        <el-table-column prop="totalConsumption" label="累计消费" width="130" align="right">
          <template #default="{ row }">
            ¥{{ row.totalConsumption?.toFixed(2) || '0.00' }}
          </template>
        </el-table-column>
        <el-table-column prop="orderCount" label="订单数" width="100" align="right" />
        <el-table-column prop="createdAt" label="注册时间" width="180" align="center">
          <template #default="{ row }">
            {{ formatDateTime(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right" align="center">
          <template #default="{ row }">
            <el-button size="small" class="detail-btn" @click="handleViewDetail(row)">详情</el-button>
            <el-button size="small" class="gold-accent-btn points-btn" @click="handleAddPoints(row)">增加积分</el-button>
          </template>
        </el-table-column>
      </el-table>
      
      <!-- 注册会员对话框 -->
      <el-dialog
        v-model="registerDialogVisible"
        title="注册会员"
        width="500px"
        append-to-body
        top="10vh"
        class="member-dialog"
      >
        <el-form :model="registerForm" :rules="registerRules" ref="registerFormRef" label-width="100px" class="dialog-form">
          <el-form-item label="手机号" prop="phone">
            <el-input v-model="registerForm.phone" placeholder="请输入手机号" />
          </el-form-item>
          <el-form-item label="姓名">
            <el-input v-model="registerForm.name" placeholder="请输入姓名（可选）" />
          </el-form-item>
          <el-form-item label="生日">
            <el-date-picker
              v-model="registerForm.birthday"
              type="date"
              placeholder="选择生日（可选）"
              format="YYYY-MM-DD"
              value-format="YYYY-MM-DD"
              style="width: 100%;"
            />
          </el-form-item>
        </el-form>
        
        <template #footer>
          <el-button class="dialog-cancel-btn" @click="registerDialogVisible = false">取消</el-button>
          <el-button class="gold-accent-btn dialog-primary-btn" @click="confirmRegister">确定</el-button>
        </template>
      </el-dialog>
      
      <!-- 会员详情对话框 -->
      <el-dialog
        v-model="detailDialogVisible"
        :title="`会员详情 - ${selectedMember?.phone}`"
        width="600px"
        append-to-body
        top="10vh"
        class="member-dialog"
      >
        <el-descriptions :column="2" border v-if="selectedMember">
          <el-descriptions-item label="会员ID">{{ selectedMember.id }}</el-descriptions-item>
          <el-descriptions-item label="手机号">{{ selectedMember.phone }}</el-descriptions-item>
          <el-descriptions-item label="姓名">{{ selectedMember.name || '-' }}</el-descriptions-item>
          <el-descriptions-item label="生日">{{ selectedMember.birthday || '-' }}</el-descriptions-item>
          <el-descriptions-item label="会员等级">
            <el-tag :type="getLevelTagType(selectedMember.level)" size="small">
              {{ getLevelText(selectedMember.level) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="积分">{{ selectedMember.points || 0 }}</el-descriptions-item>
          <el-descriptions-item label="累计消费">
            ¥{{ selectedMember.totalConsumption?.toFixed(2) || '0.00' }}
          </el-descriptions-item>
          <el-descriptions-item label="订单数">{{ selectedMember.orderCount || 0 }} 单</el-descriptions-item>
          <el-descriptions-item label="注册时间" :span="2">
            {{ formatDateTime(selectedMember.createdAt) }}
          </el-descriptions-item>
        </el-descriptions>
        
        <template #footer>
          <el-button @click="detailDialogVisible = false">关闭</el-button>
        </template>
      </el-dialog>
      
      <!-- 增加积分对话框 -->
      <el-dialog
        v-model="pointsDialogVisible"
        title="增加积分"
        width="400px"
        append-to-body
        top="10vh"
        class="member-dialog"
      >
        <el-form :model="pointsForm" :rules="pointsRules" ref="pointsFormRef" label-width="100px" class="dialog-form">
          <el-form-item label="会员">
            <el-input :value="selectedMember?.phone" disabled />
          </el-form-item>
          <el-form-item label="当前积分">
            <el-input :value="selectedMember?.points || 0" disabled />
          </el-form-item>
          <el-form-item label="增加积分" prop="points">
            <el-input-number
              v-model="pointsForm.points"
              :min="1"
              placeholder="请输入积分数量"
              style="width: 100%;"
            />
          </el-form-item>
        </el-form>
        
        <template #footer>
          <el-button class="dialog-cancel-btn" @click="pointsDialogVisible = false">取消</el-button>
          <el-button class="gold-accent-btn dialog-primary-btn" @click="confirmAddPoints">确定</el-button>
        </template>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { memberApi } from '@/api/member'
import dayjs from 'dayjs'
import PageHeader from '@/components/PageHeader.vue'

// 数据
const members = ref([])
const loading = ref(false)
const selectedMember = ref(null)
const registerDialogVisible = ref(false)
const detailDialogVisible = ref(false)
const pointsDialogVisible = ref(false)
const registerFormRef = ref(null)
const pointsFormRef = ref(null)

const searchForm = reactive({
  phone: '',
})

const registerForm = reactive({
  phone: '',
  name: '',
  birthday: '',
})

const pointsForm = reactive({
  points: 1,
})

const registerRules = {
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' },
  ],
}

const pointsRules = {
  points: [{ required: true, message: '请输入积分数量', trigger: 'blur' }],
}

// 过滤后的会员列表
const filteredMembers = computed(() => {
  if (!searchForm.phone) return members.value
  return members.value.filter(member => 
    member.phone.includes(searchForm.phone)
  )
})

// 获取会员等级文本
function getLevelText(level) {
  const levelMap = {
    NORMAL: '普通会员',
    VIP: 'VIP会员',
    SVIP: 'SVIP会员',
  }
  return levelMap[level] || level
}

// 获取会员等级标签类型
function getLevelTagType(level) {
  const typeMap = {
    NORMAL: '',
    VIP: 'success',
    SVIP: 'warning',
  }
  return typeMap[level] || ''
}

// 格式化日期时间
function formatDateTime(dateTime) {
  if (!dateTime) return '-'
  return dayjs(dateTime).format('YYYY-MM-DD HH:mm:ss')
}

// 加载会员列表
async function loadMembers() {
  loading.value = true
  try {
    const response = await memberApi.getMemberList()
    members.value = response.data || []
  } catch (error) {
    console.error('加载会员列表失败:', error)
    ElMessage.error('加载会员列表失败')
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
  searchForm.phone = ''
}

// 注册会员
function handleRegister() {
  registerForm.phone = ''
  registerForm.name = ''
  registerForm.birthday = ''
  registerDialogVisible.value = true
}

// 确认注册
async function confirmRegister() {
  if (!registerFormRef.value) return
  
  await registerFormRef.value.validate(async (valid) => {
    if (!valid) return
    
    try {
      await memberApi.register(registerForm)
      ElMessage.success('会员注册成功')
      registerDialogVisible.value = false
      await loadMembers()
    } catch (error) {
      console.error('注册失败:', error)
      ElMessage.error('注册失败')
    }
  })
}

// 查看详情
async function handleViewDetail(member) {
  try {
    const response = await memberApi.getMemberById(member.id)
    selectedMember.value = response.data
    detailDialogVisible.value = true
  } catch (error) {
    console.error('加载会员详情失败:', error)
    ElMessage.error('加载会员详情失败')
    // 如果加载失败，至少显示基本信息
    selectedMember.value = member
    detailDialogVisible.value = true
  }
}

// 增加积分
function handleAddPoints(member) {
  selectedMember.value = member
  pointsForm.points = 1
  pointsDialogVisible.value = true
}

// 确认增加积分
async function confirmAddPoints() {
  if (!pointsFormRef.value) return
  
  await pointsFormRef.value.validate(async (valid) => {
    if (!valid) return
    
    try {
      await memberApi.addPoints(selectedMember.value.id, pointsForm.points)
      ElMessage.success('积分增加成功')
      pointsDialogVisible.value = false
      await loadMembers()
    } catch (error) {
      console.error('增加积分失败:', error)
      ElMessage.error('增加积分失败')
    }
  })
}

onMounted(() => {
  loadMembers()
})
</script>

<style scoped>
.member-list-page {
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
  min-width: 96px;
}

.reset-btn {
  border-radius: 8px;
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

.member-table {
  font-size: 13px;
}

.detail-btn {
  border-radius: 8px;
}

.points-btn {
  min-width: 84px;
}

.dialog-form :deep(.el-form-item) {
  margin-bottom: 18px;
}

.dialog-form :deep(.el-form-item__label) {
  color: #606266;
  font-weight: 600;
}

.dialog-cancel-btn,
.dialog-primary-btn {
  min-width: 78px;
  border-radius: 8px;
}

.member-dialog :deep(.el-dialog) {
  border-radius: 12px;
  overflow: hidden;
}

.member-dialog :deep(.el-dialog__header) {
  padding: 14px 18px;
  border-bottom: 1px solid #f0f2f5;
  background: linear-gradient(180deg, #fffdf7 0%, #fff 100%);
}

.member-dialog :deep(.el-dialog__title) {
  font-weight: 700;
  color: #303133;
}

.member-dialog :deep(.el-dialog__body) {
  padding: 18px 20px 8px;
}
</style>
