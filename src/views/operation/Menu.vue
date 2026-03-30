<template>
  <div class="menu-page">
    <PageHeader
      title="菜品管理"
      subtitle="维护菜品信息、分类与上下架状态，支持供运营与配方管理使用。"
      tag="Operation"
    >
      <template #actions>
        <el-button class="refresh-btn" @click="loadMenus">刷新</el-button>
      </template>
    </PageHeader>

    <el-card>
      <div class="toolbar">
        <div class="toolbar-left">
          <el-input
            v-model="searchForm.keyword"
            placeholder="搜索菜品名称"
            clearable
            style="width: 220px"
            @keyup.enter="loadMenus"
          />
          <el-select v-model="searchForm.categoryId" clearable placeholder="全部分类" style="width: 170px" @change="loadMenus">
            <el-option v-for="c in categories" :key="c.id" :label="c.name" :value="c.id" />
          </el-select>
          <el-select v-model="searchForm.status" clearable placeholder="全部状态" style="width: 140px" @change="loadMenus">
            <el-option label="上架" value="ACTIVE" />
            <el-option label="下架" value="INACTIVE" />
          </el-select>
          <el-button class="gold-accent-btn" @click="loadMenus">查询</el-button>
          <el-button class="reset-btn" @click="handleReset">重置</el-button>
        </div>
        <div class="toolbar-right">
          <el-button class="reset-btn" @click="goCategoryPage">分类管理</el-button>
          <el-button v-if="canWriteMenu" class="gold-accent-btn create-btn" @click="handleCreate">新增菜品</el-button>
        </div>
      </div>

      <el-table
        :data="menuList"
        v-loading="loading"
        border
        stripe
        class="menu-table"
        :row-style="{ height: '54px' }"
        :header-cell-style="{ background: '#fafbfc', color: '#606266' }"
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="菜品名称" min-width="180" show-overflow-tooltip />
        <el-table-column label="分类" min-width="130">
          <template #default="{ row }">
            {{ row.categoryName || getCategoryName(row.categoryId) }}
          </template>
        </el-table-column>
        <el-table-column prop="price" label="价格" width="120" align="right">
          <template #default="{ row }">
            ¥{{ Number(row.price || 0).toFixed(2) }}
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="120" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 'ACTIVE' ? 'success' : 'info'" size="small">
              {{ row.status === 'ACTIVE' ? '上架' : '下架' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="updatedAt" label="更新时间" width="180" align="center">
          <template #default="{ row }">
            {{ formatDateTime(row.updatedAt || row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="280" fixed="right" align="center">
          <template #default="{ row }">
            <el-button v-if="canWriteMenu" size="small" class="edit-btn" @click="handleEdit(row)">编辑</el-button>
            <el-button
              v-if="canWriteMenu"
              size="small"
              class="status-btn"
              @click="handleToggleStatus(row)"
            >
              {{ row.status === 'ACTIVE' ? '下架' : '上架' }}
            </el-button>
            <el-button v-if="canWriteMenu" link type="danger" @click="handleDelete(row)">删除</el-button>
            <el-button v-else size="small" class="edit-btn" @click="handleViewOnly(row)">查看</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog
      v-model="dialogVisible"
      :title="editingMenu ? '编辑菜品' : '新增菜品'"
      width="560px"
      append-to-body
      top="10vh"
      class="menu-dialog"
    >
      <el-form ref="menuFormRef" :model="menuForm" :rules="menuRules" label-width="92px" class="dialog-form">
        <el-form-item label="菜品名称" prop="name">
          <el-input v-model="menuForm.name" :disabled="!canWriteMenu && !!editingMenu" placeholder="请输入菜品名称" />
        </el-form-item>
        <el-form-item label="价格" prop="price">
          <el-input-number v-model="menuForm.price" :disabled="!canWriteMenu && !!editingMenu" :min="0.01" :precision="2" style="width: 100%" />
        </el-form-item>
        <el-form-item label="分类" prop="categoryId">
          <el-select v-model="menuForm.categoryId" :disabled="!canWriteMenu && !!editingMenu" clearable placeholder="请选择分类" style="width: 100%">
            <el-option v-for="c in categories" :key="c.id" :label="c.name" :value="c.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="menuForm.description" :disabled="!canWriteMenu && !!editingMenu" type="textarea" :rows="3" placeholder="可选，填写菜品描述" />
        </el-form-item>
        <el-form-item label="图片链接">
          <el-input v-model="menuForm.imageUrl" :disabled="!canWriteMenu && !!editingMenu" placeholder="可选，填写图片 URL" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="menuForm.status" :disabled="!canWriteMenu && !!editingMenu">
            <el-radio-button label="ACTIVE">上架</el-radio-button>
            <el-radio-button label="INACTIVE">下架</el-radio-button>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button class="dialog-cancel-btn" @click="dialogVisible = false">{{ canWriteMenu ? '取消' : '关闭' }}</el-button>
        <el-button v-if="canWriteMenu" class="gold-accent-btn dialog-primary-btn" @click="confirmSave">确定</el-button>
      </template>
    </el-dialog>

  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import dayjs from 'dayjs'
import PageHeader from '@/components/PageHeader.vue'
import { menuApi } from '@/api/operation'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()
const canWriteMenu = ['STORE_MANAGER', 'BOSS'].includes(userStore.getUserRole())
const loading = ref(false)
const menuList = ref([])
const categories = ref([])
const dialogVisible = ref(false)
const editingMenu = ref(null)
const menuFormRef = ref(null)

const searchForm = reactive({
  keyword: '',
  categoryId: null,
  status: null,
})

const menuForm = reactive({
  name: '',
  price: 0,
  categoryId: null,
  description: '',
  imageUrl: '',
  status: 'ACTIVE',
})

const menuRules = {
  name: [{ required: true, message: '请输入菜品名称', trigger: 'blur' }],
  price: [{ required: true, message: '请输入价格', trigger: 'blur' }],
}

function formatDateTime(val) {
  if (!val) return '-'
  return dayjs(val).format('YYYY-MM-DD HH:mm:ss')
}

function getCategoryName(categoryId) {
  const category = categories.value.find((c) => c.id === categoryId)
  return category ? category.name : '-'
}

async function loadCategories() {
  try {
    const res = await menuApi.getCategoryList()
    categories.value = res.data || []
  } catch (error) {
    console.error('加载分类失败:', error)
  }
}

async function loadMenus() {
  loading.value = true
  try {
    const params = {}
    if (searchForm.keyword) params.keyword = searchForm.keyword
    if (searchForm.categoryId) params.categoryId = searchForm.categoryId
    if (searchForm.status) params.status = searchForm.status
    const res = await menuApi.getManageMenuList(params)
    menuList.value = res.data || []
  } catch (error) {
    console.error('加载菜品失败:', error)
    ElMessage.error('加载菜品失败')
  } finally {
    loading.value = false
  }
}

function resetForm() {
  menuForm.name = ''
  menuForm.price = 0
  menuForm.categoryId = null
  menuForm.description = ''
  menuForm.imageUrl = ''
  menuForm.status = 'ACTIVE'
}

function handleCreate() {
  editingMenu.value = null
  resetForm()
  dialogVisible.value = true
}

function handleEdit(row) {
  editingMenu.value = row
  menuForm.name = row.name || ''
  menuForm.price = Number(row.price || 0)
  menuForm.categoryId = row.categoryId ?? null
  menuForm.description = row.description || ''
  menuForm.imageUrl = row.imageUrl || ''
  menuForm.status = row.status || 'ACTIVE'
  dialogVisible.value = true
}

function handleViewOnly(row) {
  handleEdit(row)
}

async function confirmSave() {
  if (!menuFormRef.value) return
  await menuFormRef.value.validate(async (valid) => {
    if (!valid) return
    try {
      const payload = {
        name: menuForm.name,
        price: menuForm.price,
        categoryId: menuForm.categoryId,
        description: menuForm.description,
        imageUrl: menuForm.imageUrl,
        status: menuForm.status,
      }
      if (editingMenu.value) {
        await menuApi.updateMenu(editingMenu.value.id, payload)
        ElMessage.success('菜品更新成功')
      } else {
        await menuApi.createMenu(payload)
        ElMessage.success('菜品创建成功')
      }
      dialogVisible.value = false
      await loadMenus()
    } catch (error) {
      console.error('保存菜品失败:', error)
      ElMessage.error('保存菜品失败')
    }
  })
}

async function handleToggleStatus(row) {
  const nextStatus = row.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
  try {
    await menuApi.updateMenuStatus(row.id, nextStatus)
    ElMessage.success(nextStatus === 'ACTIVE' ? '已上架' : '已下架')
    await loadMenus()
  } catch (error) {
    console.error('更新状态失败:', error)
    ElMessage.error('更新状态失败')
  }
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`确定删除菜品「${row.name}」吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await menuApi.deleteMenu(row.id)
    ElMessage.success('删除成功')
    await loadMenus()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除菜品失败:', error)
      ElMessage.error('删除菜品失败')
    }
  }
}

function handleReset() {
  searchForm.keyword = ''
  searchForm.categoryId = null
  searchForm.status = null
  loadMenus()
}

function goCategoryPage() {
  router.push('/operation/menu-categories')
}

onMounted(async () => {
  await loadCategories()
  await loadMenus()
})
</script>

<style scoped>
.menu-page {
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
  gap: 10px;
  flex-wrap: wrap;
}

.toolbar-right {
  display: inline-flex;
  align-items: center;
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

.menu-table {
  font-size: 13px;
}

.edit-btn,
.status-btn {
  border-radius: 8px;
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

.menu-dialog :deep(.el-dialog) {
  border-radius: 12px;
  overflow: hidden;
}

.menu-dialog :deep(.el-dialog__header) {
  padding: 14px 18px;
  border-bottom: 1px solid #f0f2f5;
  background: linear-gradient(180deg, #fffdf7 0%, #fff 100%);
}

.menu-dialog :deep(.el-dialog__title) {
  font-weight: 700;
  color: #303133;
}

.menu-dialog :deep(.el-dialog__body) {
  padding: 18px 20px 8px;
}
</style>
