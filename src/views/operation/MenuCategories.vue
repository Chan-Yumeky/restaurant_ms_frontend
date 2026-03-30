<template>
  <div class="menu-categories-page">
    <PageHeader
      title="分类管理"
      subtitle="维护菜品分类，支持新增、编辑、启停与删除。"
      tag="Operation"
    >
      <template #actions>
        <el-button class="refresh-btn" @click="loadManageCategories">刷新</el-button>
      </template>
    </PageHeader>

    <el-card>
      <div class="toolbar">
        <el-button v-if="canWriteCategory" class="gold-accent-btn" @click="handleCreateCategory">新增分类</el-button>
      </div>

      <el-table
        :data="manageCategories"
        v-loading="loading"
        border
        stripe
        class="category-table"
        :row-style="{ height: '52px' }"
        :header-cell-style="{ background: '#fafbfc', color: '#606266' }"
      >
        <el-table-column prop="name" label="分类名称" min-width="170" />
        <el-table-column prop="code" label="分类编码" min-width="180" />
        <el-table-column prop="sortOrder" label="排序" width="90" align="center" />
        <el-table-column prop="status" label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 'ACTIVE' ? 'success' : 'info'" size="small">
              {{ row.status === 'ACTIVE' ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="updatedAt" label="更新时间" width="180" align="center">
          <template #default="{ row }">
            {{ formatDateTime(row.updatedAt || row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="250" fixed="right" align="center">
          <template #default="{ row }">
            <el-button v-if="canWriteCategory" size="small" class="edit-btn" @click="handleEditCategory(row)">编辑</el-button>
            <el-button v-if="canWriteCategory" size="small" class="status-btn" @click="handleToggleCategoryStatus(row)">
              {{ row.status === 'ACTIVE' ? '禁用' : '启用' }}
            </el-button>
            <el-button v-if="canWriteCategory" link type="danger" @click="handleDeleteCategory(row)">删除</el-button>
            <el-button v-else size="small" class="edit-btn" @click="handleViewCategory(row)">查看</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog
      v-model="categoryFormDialogVisible"
      :title="editingCategory ? '编辑分类' : '新增分类'"
      width="520px"
      append-to-body
      top="10vh"
      class="category-dialog"
    >
      <el-form ref="categoryFormRef" :model="categoryForm" :rules="categoryRules" label-width="88px" class="dialog-form">
        <el-form-item label="分类名称" prop="name">
          <el-input v-model="categoryForm.name" :disabled="!canWriteCategory && !!editingCategory" placeholder="请输入分类名称" />
        </el-form-item>
        <el-form-item label="分类编码" prop="code">
          <el-input v-model="categoryForm.code" :disabled="!canWriteCategory && !!editingCategory" placeholder="请输入唯一编码，如 HOT_DISH" />
        </el-form-item>
        <el-form-item label="排序" prop="sortOrder">
          <el-input-number v-model="categoryForm.sortOrder" :disabled="!canWriteCategory && !!editingCategory" :min="0" :step="1" style="width: 100%" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="categoryForm.status" :disabled="!canWriteCategory && !!editingCategory">
            <el-radio-button label="ACTIVE">启用</el-radio-button>
            <el-radio-button label="INACTIVE">禁用</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="categoryForm.description" :disabled="!canWriteCategory && !!editingCategory" type="textarea" :rows="3" placeholder="可选，填写分类描述" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button class="dialog-cancel-btn" @click="categoryFormDialogVisible = false">{{ canWriteCategory ? '取消' : '关闭' }}</el-button>
        <el-button v-if="canWriteCategory" class="gold-accent-btn dialog-primary-btn" @click="confirmSaveCategory">确定</el-button>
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
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()
const canWriteCategory = ['STORE_MANAGER', 'BOSS'].includes(userStore.getUserRole())
const loading = ref(false)
const manageCategories = ref([])
const categoryFormDialogVisible = ref(false)
const editingCategory = ref(null)
const categoryFormRef = ref(null)

const categoryForm = reactive({
  name: '',
  code: '',
  sortOrder: 0,
  description: '',
  status: 'ACTIVE',
})

const categoryRules = {
  name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }],
  code: [{ required: true, message: '请输入分类编码', trigger: 'blur' }],
}

function formatDateTime(val) {
  if (!val) return '-'
  return dayjs(val).format('YYYY-MM-DD HH:mm:ss')
}

async function loadManageCategories() {
  loading.value = true
  try {
    const res = await menuApi.getManageCategoryList()
    manageCategories.value = res.data || []
  } catch (error) {
    console.error('加载分类管理列表失败:', error)
    ElMessage.error('加载分类管理列表失败')
  } finally {
    loading.value = false
  }
}

function resetCategoryForm() {
  categoryForm.name = ''
  categoryForm.code = ''
  categoryForm.sortOrder = 0
  categoryForm.description = ''
  categoryForm.status = 'ACTIVE'
}

function handleCreateCategory() {
  editingCategory.value = null
  resetCategoryForm()
  categoryFormDialogVisible.value = true
}

function handleEditCategory(row) {
  editingCategory.value = row
  categoryForm.name = row.name || ''
  categoryForm.code = row.code || ''
  categoryForm.sortOrder = Number(row.sortOrder || 0)
  categoryForm.description = row.description || ''
  categoryForm.status = row.status || 'ACTIVE'
  categoryFormDialogVisible.value = true
}

function handleViewCategory(row) {
  handleEditCategory(row)
}

async function confirmSaveCategory() {
  if (!categoryFormRef.value) return
  await categoryFormRef.value.validate(async (valid) => {
    if (!valid) return
    try {
      const payload = {
        name: categoryForm.name,
        code: categoryForm.code,
        sortOrder: categoryForm.sortOrder,
        description: categoryForm.description,
        status: categoryForm.status,
      }
      if (editingCategory.value) {
        await menuApi.updateCategory(editingCategory.value.id, payload)
        ElMessage.success('分类更新成功')
      } else {
        await menuApi.createCategory(payload)
        ElMessage.success('分类创建成功')
      }
      categoryFormDialogVisible.value = false
      await loadManageCategories()
    } catch (error) {
      console.error('保存分类失败:', error)
      ElMessage.error('保存分类失败')
    }
  })
}

async function handleToggleCategoryStatus(row) {
  const nextStatus = row.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
  try {
    await menuApi.updateCategoryStatus(row.id, nextStatus)
    ElMessage.success(nextStatus === 'ACTIVE' ? '分类已启用' : '分类已禁用')
    await loadManageCategories()
  } catch (error) {
    console.error('更新分类状态失败:', error)
    ElMessage.error('更新分类状态失败')
  }
}

async function handleDeleteCategory(row) {
  try {
    await ElMessageBox.confirm(`确定删除分类「${row.name}」吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await menuApi.deleteCategory(row.id)
    ElMessage.success('分类删除成功')
    await loadManageCategories()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除分类失败:', error)
      ElMessage.error('删除分类失败')
    }
  }
}

onMounted(() => {
  loadManageCategories()
})
</script>

<style scoped>
.menu-categories-page {
  padding: 0;
}

.toolbar {
  margin-bottom: 12px;
  display: flex;
  justify-content: flex-end;
}

.refresh-btn {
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

.category-table {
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

.category-dialog :deep(.el-dialog) {
  border-radius: 12px;
  overflow: hidden;
}

.category-dialog :deep(.el-dialog__header) {
  padding: 14px 18px;
  border-bottom: 1px solid #f0f2f5;
  background: linear-gradient(180deg, #fffdf7 0%, #fff 100%);
}

.category-dialog :deep(.el-dialog__title) {
  font-weight: 700;
  color: #303133;
}

.category-dialog :deep(.el-dialog__body) {
  padding: 18px 20px 8px;
}
</style>
