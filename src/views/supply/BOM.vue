<template>
  <div class="bom-page">
    <PageHeader
      title="BOM配方管理"
      subtitle="维护菜品与原材料用量关系，支持按菜品和原材料快速筛选。"
      tag="Supply"
    >
      <template #actions>
        <el-button class="refresh-btn" @click="loadBoms">刷新</el-button>
      </template>
    </PageHeader>

    <el-card>
      <div class="toolbar">
        <div class="toolbar-left">
          <el-form :inline="true" :model="searchForm" class="search-form">
            <el-form-item label="菜品">
              <el-select v-model="searchForm.menuItemId" placeholder="全部" clearable style="width: 200px;" @change="handleSearch">
                <el-option
                  v-for="menuItem in menuItems"
                  :key="menuItem.id"
                  :label="menuItem.name"
                  :value="menuItem.id"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="原材料">
              <el-select v-model="searchForm.ingredientId" placeholder="全部" clearable style="width: 200px;" @change="handleSearch">
                <el-option
                  v-for="ingredient in ingredients"
                  :key="ingredient.id"
                  :label="ingredient.name"
                  :value="ingredient.id"
                />
              </el-select>
            </el-form-item>
            <el-form-item>
              <el-button class="gold-accent-btn" @click="handleSearch">查询</el-button>
              <el-button class="reset-btn" @click="handleReset">重置</el-button>
            </el-form-item>
          </el-form>
        </div>
        <div class="toolbar-right">
          <el-button class="gold-accent-btn create-btn" @click="handleCreateBom">创建配方</el-button>
        </div>
      </div>
      
      <!-- BOM配方列表表格 -->
      <el-table
        :data="filteredBoms"
        v-loading="loading"
        border
        stripe
        class="bom-table"
        :row-style="{ height: '54px' }"
        :header-cell-style="{ background: '#fafbfc', color: '#606266' }"
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column label="菜品" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">
            {{ getMenuItemName(row.menuItemId) }}
          </template>
        </el-table-column>
        <el-table-column label="原材料" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">
            {{ getIngredientName(row.ingredientId) }}
          </template>
        </el-table-column>
        <el-table-column prop="quantity" label="用量" width="140" align="right">
          <template #default="{ row }">
            {{ row.quantity }} {{ getIngredientUnit(row.ingredientId) }}
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="180" align="center">
          <template #default="{ row }">
            {{ formatDateTime(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right" align="center">
          <template #default="{ row }">
            <el-button size="small" class="edit-btn" @click="handleEdit(row)">编辑</el-button>
            <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      
      <!-- 创建/编辑对话框 -->
      <el-dialog
        v-model="dialogVisible"
        :title="editingBom ? '编辑配方' : '创建配方'"
        width="500px"
        append-to-body
        top="10vh"
        class="bom-dialog"
      >
        <el-form :model="bomForm" :rules="bomRules" ref="bomFormRef" label-width="100px" class="dialog-form">
          <el-form-item label="菜品" prop="menuItemId">
            <el-select v-model="bomForm.menuItemId" placeholder="选择菜品" style="width: 100%;" :disabled="!!editingBom">
              <el-option
                v-for="menuItem in menuItems"
                :key="menuItem.id"
                :label="menuItem.name"
                :value="menuItem.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="原材料" prop="ingredientId">
            <el-select v-model="bomForm.ingredientId" placeholder="选择原材料" style="width: 100%;" :disabled="!!editingBom">
              <el-option
                v-for="ingredient in ingredients"
                :key="ingredient.id"
                :label="ingredient.name"
                :value="ingredient.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="用量" prop="quantity">
            <el-input-number
              v-model="bomForm.quantity"
              :min="0"
              :precision="2"
              placeholder="请输入用量"
              style="width: 100%;"
            />
            <span v-if="bomForm.ingredientId" class="unit-tip">
              {{ getIngredientUnit(bomForm.ingredientId) }}
            </span>
          </el-form-item>
        </el-form>
        
        <template #footer>
          <el-button class="dialog-cancel-btn" @click="dialogVisible = false">取消</el-button>
          <el-button class="gold-accent-btn dialog-primary-btn" @click="confirmSave">确定</el-button>
        </template>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { bomApi } from '@/api/supply'
import { ingredientApi } from '@/api/supply'
import { menuApi } from '@/api/operation'
import dayjs from 'dayjs'
import PageHeader from '@/components/PageHeader.vue'

// 数据
const boms = ref([])
const menuItems = ref([])
const ingredients = ref([])
const loading = ref(false)
const dialogVisible = ref(false)
const editingBom = ref(null)
const bomFormRef = ref(null)

const searchForm = reactive({
  menuItemId: null,
  ingredientId: null,
})

const bomForm = reactive({
  menuItemId: null,
  ingredientId: null,
  quantity: 0,
})

const bomRules = {
  menuItemId: [{ required: true, message: '请选择菜品', trigger: 'change' }],
  ingredientId: [{ required: true, message: '请选择原材料', trigger: 'change' }],
  quantity: [{ required: true, message: '请输入用量', trigger: 'blur' }],
}

// 过滤后的BOM列表
const filteredBoms = computed(() => {
  let result = boms.value
  if (searchForm.menuItemId) {
    result = result.filter(bom => bom.menuItemId === searchForm.menuItemId)
  }
  if (searchForm.ingredientId) {
    result = result.filter(bom => bom.ingredientId === searchForm.ingredientId)
  }
  return result
})

// 获取菜品名称
function getMenuItemName(menuItemId) {
  const menuItem = menuItems.value.find(m => m.id === menuItemId)
  return menuItem ? menuItem.name : '-'
}

// 获取原材料名称
function getIngredientName(ingredientId) {
  const ingredient = ingredients.value.find(i => i.id === ingredientId)
  return ingredient ? ingredient.name : '-'
}

// 获取原材料单位
function getIngredientUnit(ingredientId) {
  const ingredient = ingredients.value.find(i => i.id === ingredientId)
  return ingredient ? ingredient.unit : ''
}

// 格式化日期时间
function formatDateTime(dateTime) {
  if (!dateTime) return '-'
  return dayjs(dateTime).format('YYYY-MM-DD HH:mm:ss')
}

// 加载BOM列表
async function loadBoms() {
  loading.value = true
  try {
    const response = await bomApi.getBomList()
    boms.value = response.data || []
  } catch (error) {
    console.error('加载BOM列表失败:', error)
    ElMessage.error('加载BOM列表失败')
  } finally {
    loading.value = false
  }
}

// 加载菜单列表
async function loadMenuItems() {
  try {
    const response = await menuApi.getMenuList()
    menuItems.value = response.data || []
  } catch (error) {
    console.error('加载菜单列表失败:', error)
  }
}

// 加载原材料列表
async function loadIngredients() {
  try {
    const response = await ingredientApi.getIngredientList()
    ingredients.value = response.data || []
  } catch (error) {
    console.error('加载原材料列表失败:', error)
  }
}

// 查询
function handleSearch() {
  // 使用computed过滤，无需额外操作
}

// 重置
function handleReset() {
  searchForm.menuItemId = null
  searchForm.ingredientId = null
}

// 创建配方
function handleCreateBom() {
  editingBom.value = null
  bomForm.menuItemId = null
  bomForm.ingredientId = null
  bomForm.quantity = 0
  dialogVisible.value = true
}

// 编辑配方
function handleEdit(bom) {
  editingBom.value = bom
  bomForm.menuItemId = bom.menuItemId
  bomForm.ingredientId = bom.ingredientId
  bomForm.quantity = bom.quantity
  dialogVisible.value = true
}

// 确认保存
async function confirmSave() {
  if (!bomFormRef.value) return
  
  await bomFormRef.value.validate(async (valid) => {
    if (!valid) return
    
    try {
      if (editingBom.value) {
        // 更新
        await bomApi.updateBom(editingBom.value.id, {
          menuItemId: bomForm.menuItemId,
          ingredientId: bomForm.ingredientId,
          quantity: bomForm.quantity,
        })
        ElMessage.success('配方更新成功')
      } else {
        // 创建
        await bomApi.createBom(bomForm)
        ElMessage.success('配方创建成功')
      }
      dialogVisible.value = false
      await loadBoms()
    } catch (error) {
      console.error('保存失败:', error)
      ElMessage.error('保存失败')
    }
  })
}

// 删除配方
async function handleDelete(bom) {
  try {
    await ElMessageBox.confirm('确定要删除该配方吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
    
    await bomApi.deleteBom(bom.id)
    ElMessage.success('删除成功')
    await loadBoms()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除失败:', error)
      ElMessage.error('删除失败')
    }
  }
}

onMounted(async () => {
  await Promise.all([
    loadMenuItems(),
    loadIngredients(),
    loadBoms(),
  ])
})
</script>

<style scoped>
.bom-page {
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

.search-form :deep(.el-form-item) {
  margin-bottom: 6px;
}

.refresh-btn {
  border-radius: 8px;
}

.create-btn {
  min-width: 96px;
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
  border-radius: 8px;
}

.bom-table {
  font-size: 13px;
}

.edit-btn {
  border-radius: 8px;
}

.dialog-form :deep(.el-form-item) {
  margin-bottom: 18px;
}

.dialog-form :deep(.el-form-item__label) {
  color: #606266;
  font-weight: 600;
}

.unit-tip {
  margin-left: 10px;
  color: #909399;
}

.dialog-cancel-btn,
.dialog-primary-btn {
  min-width: 78px;
  border-radius: 8px;
}

.bom-dialog :deep(.el-dialog) {
  border-radius: 12px;
  overflow: hidden;
}

.bom-dialog :deep(.el-dialog__header) {
  padding: 14px 18px;
  border-bottom: 1px solid #f0f2f5;
  background: linear-gradient(180deg, #fffdf7 0%, #fff 100%);
}

.bom-dialog :deep(.el-dialog__title) {
  font-weight: 700;
  color: #303133;
}

.bom-dialog :deep(.el-dialog__body) {
  padding: 18px 20px 8px;
}
</style>
