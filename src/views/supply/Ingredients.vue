<template>
  <div class="ingredients-page">
    <PageHeader
      title="原材料管理"
      subtitle="维护原材料档案，支持库存调整与低库存识别。"
      tag="Supply"
    >
      <template #actions>
        <el-button class="refresh-btn" @click="loadIngredients">刷新</el-button>
      </template>
    </PageHeader>

    <el-card>
      <div class="toolbar">
        <div class="toolbar-left">
          <el-input
            v-model="searchKeyword"
            placeholder="搜索原材料名称"
            clearable
            style="width: 220px"
          />
          <el-select v-model="statusFilter" style="width: 140px">
            <el-option label="全部状态" value="ALL" />
            <el-option label="正常" value="NORMAL" />
            <el-option label="低库存" value="LOW" />
          </el-select>
        </div>
        <div class="toolbar-right">
          <el-button class="gold-accent-btn create-btn" @click="handleCreateIngredient">创建原材料</el-button>
        </div>
      </div>

      <!-- 原材料列表表格 -->
      <el-table
        :data="filteredIngredients"
        v-loading="loading"
        border
        stripe
        class="ingredients-table"
        :row-style="{ height: '54px' }"
        :header-cell-style="{ background: '#fafbfc', color: '#606266' }"
        :row-class-name="getRowClassName"
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="名称" min-width="170" show-overflow-tooltip />
        <el-table-column prop="unit" label="单位" width="100" align="center" />
        <el-table-column prop="stockQuantity" label="库存数量" width="150" align="right">
          <template #default="{ row }">
            <span class="stock-value" :class="{ 'low-stock': isLowStock(row) }">
              {{ row.stockQuantity?.toFixed(2) || '0.00' }} {{ row.unit }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="warningThreshold" label="预警阈值" width="150" align="right">
          <template #default="{ row }">
            {{ row.warningThreshold?.toFixed(2) || '0.00' }} {{ row.unit }}
          </template>
        </el-table-column>
        <el-table-column label="缺口量" width="140" align="right">
          <template #default="{ row }">
            <span :class="getShortage(row) > 0 ? 'shortage-value danger' : 'shortage-value'">
              {{ getShortage(row).toFixed(2) }} {{ row.unit }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="库存状态" width="120" align="center">
          <template #default="{ row }">
            <span class="status-dot" :class="isLowStock(row) ? 'dot-danger' : 'dot-success'"></span>
            <el-tag :type="isLowStock(row) ? 'danger' : 'success'" size="small">
              {{ isLowStock(row) ? '低库存' : '正常' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="180" align="center">
          <template #default="{ row }">
            {{ formatDateTime(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="280" fixed="right" align="center">
          <template #default="{ row }">
            <div class="action-group">
              <el-button size="small" class="gold-accent-btn adjust-btn" @click="handleAdjustStock(row)">调整库存</el-button>
            <el-dropdown trigger="click" @command="(cmd) => handleRowCommand(cmd, row)">
              <el-button size="small" class="more-btn">
                更多
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="edit">编辑</el-dropdown-item>
                  <el-dropdown-item command="delete" divided>删除</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
            </div>
          </template>
        </el-table-column>
      </el-table>
      
      <!-- 创建/编辑对话框 -->
      <el-dialog
        v-model="dialogVisible"
        :title="editingIngredient ? '编辑原材料' : '创建原材料'"
        width="500px"
        append-to-body
        top="10vh"
        class="ingredient-dialog"
      >
        <el-form :model="ingredientForm" :rules="ingredientRules" ref="ingredientFormRef" label-width="100px" class="dialog-form">
          <el-form-item label="名称" prop="name">
            <el-input v-model="ingredientForm.name" placeholder="请输入原材料名称" />
          </el-form-item>
          <el-form-item label="单位" prop="unit">
            <el-input v-model="ingredientForm.unit" placeholder="请输入单位（如：kg、g、个）" />
          </el-form-item>
          <el-form-item label="预警阈值" prop="warningThreshold">
            <el-input-number
              v-model="ingredientForm.warningThreshold"
              :min="0"
              :precision="2"
              placeholder="请输入预警阈值"
              style="width: 100%;"
            />
            <span class="unit-tip">{{ ingredientForm.unit || '单位' }}</span>
          </el-form-item>
          <el-form-item label="初始库存" v-if="!editingIngredient">
            <el-input-number
              v-model="ingredientForm.stockQuantity"
              :min="0"
              :precision="2"
              placeholder="请输入初始库存"
              style="width: 100%;"
            />
            <span class="unit-tip">{{ ingredientForm.unit || '单位' }}</span>
          </el-form-item>
        </el-form>
        
        <template #footer>
          <el-button class="dialog-cancel-btn" @click="dialogVisible = false">取消</el-button>
          <el-button class="gold-accent-btn dialog-primary-btn" @click="confirmSave">确定</el-button>
        </template>
      </el-dialog>
      
      <!-- 调整库存对话框 -->
      <el-dialog
        v-model="adjustDialogVisible"
        title="调整库存"
        width="500px"
        append-to-body
        top="10vh"
        class="adjust-dialog"
      >
        <el-form :model="adjustForm" :rules="adjustRules" ref="adjustFormRef" label-width="100px" class="dialog-form">
          <el-form-item label="原材料">
            <el-input :value="selectedIngredient?.name" disabled />
          </el-form-item>
          <el-form-item label="当前库存">
            <el-input :value="`${selectedIngredient?.stockQuantity?.toFixed(2) || '0.00'} ${selectedIngredient?.unit || ''}`" disabled />
          </el-form-item>
          <el-form-item label="调整类型" prop="type">
            <div class="adjust-type-cards">
              <button
                v-for="option in adjustTypeOptions"
                :key="option.value"
                type="button"
                class="adjust-type-card"
                :class="[
                  `type-${option.value.toLowerCase()}`,
                  adjustForm.type === option.value ? 'is-active' : '',
                ]"
                @click="handleAdjustTypeChange(option.value)"
              >
                {{ option.label }}
              </button>
            </div>
          </el-form-item>
          <el-form-item label="数量" prop="quantity">
            <el-input-number
              v-model="adjustForm.quantity"
              :min="0"
              :precision="2"
              placeholder="请输入数量"
              style="width: 100%;"
            />
            <span class="unit-tip">{{ selectedIngredient?.unit || '单位' }}</span>
            <div v-if="adjustForm.type === 'INVENTORY'" class="inventory-tip">
              提示：盘点时请输入实际库存数量
            </div>
          </el-form-item>
          <el-form-item label="调整后库存">
            <el-input :value="`${getAdjustedStockPreview().toFixed(2)} ${selectedIngredient?.unit || ''}`" disabled />
          </el-form-item>
          <el-form-item label="调整原因">
            <el-input
              v-model="adjustForm.reason"
              type="textarea"
              :rows="2"
              placeholder="请输入调整原因（可选）"
            />
          </el-form-item>
        </el-form>
        
        <template #footer>
          <el-button class="dialog-cancel-btn" @click="adjustDialogVisible = false">取消</el-button>
          <el-button class="gold-accent-btn dialog-primary-btn" @click="confirmAdjust">确定</el-button>
        </template>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ingredientApi } from '@/api/supply'
import dayjs from 'dayjs'
import PageHeader from '@/components/PageHeader.vue'

// 数据
const ingredients = ref([])
const loading = ref(false)
const searchKeyword = ref('')
const statusFilter = ref('ALL')
const dialogVisible = ref(false)
const adjustDialogVisible = ref(false)
const editingIngredient = ref(null)
const selectedIngredient = ref(null)
const ingredientFormRef = ref(null)
const adjustFormRef = ref(null)

const ingredientForm = reactive({
  name: '',
  unit: '',
  warningThreshold: 0,
  stockQuantity: 0,
})

const adjustForm = reactive({
  type: 'IN',
  quantity: 0,
  reason: '',
})
const adjustTypeOptions = [
  { label: '入库', value: 'IN' },
  { label: '出库', value: 'OUT' },
  { label: '盘点', value: 'INVENTORY' },
]

const ingredientRules = {
  name: [{ required: true, message: '请输入原材料名称', trigger: 'blur' }],
  unit: [{ required: true, message: '请输入单位', trigger: 'blur' }],
  warningThreshold: [{ required: true, message: '请输入预警阈值', trigger: 'blur' }],
}

const adjustRules = {
  type: [{ required: true, message: '请选择调整类型', trigger: 'change' }],
  quantity: [{ required: true, message: '请输入数量', trigger: 'blur' }],
}

// 判断是否低库存
function isLowStock(ingredient) {
  return ingredient.stockQuantity <= ingredient.warningThreshold
}

function getShortage(ingredient) {
  const warning = Number(ingredient.warningThreshold || 0)
  const stock = Number(ingredient.stockQuantity || 0)
  return Math.max(0, warning - stock)
}

const filteredIngredients = computed(() => {
  const keyword = String(searchKeyword.value || '').trim().toLowerCase()
  return ingredients.value.filter((item) => {
    const name = String(item.name || '').toLowerCase()
    const byKeyword = !keyword || name.includes(keyword)
    const low = isLowStock(item)
    const byStatus =
      statusFilter.value === 'ALL' ||
      (statusFilter.value === 'LOW' ? low : !low)
    return byKeyword && byStatus
  })
})

// 格式化日期时间
function formatDateTime(dateTime) {
  if (!dateTime) return '-'
  return dayjs(dateTime).format('YYYY-MM-DD HH:mm:ss')
}

// 加载原材料列表
async function loadIngredients() {
  loading.value = true
  try {
    const response = await ingredientApi.getIngredientList()
    ingredients.value = response.data || []
  } catch (error) {
    console.error('加载原材料列表失败:', error)
    ElMessage.error('加载原材料列表失败')
  } finally {
    loading.value = false
  }
}

// 创建原材料
function handleCreateIngredient() {
  editingIngredient.value = null
  ingredientForm.name = ''
  ingredientForm.unit = ''
  ingredientForm.warningThreshold = 0
  ingredientForm.stockQuantity = 0
  dialogVisible.value = true
}

// 编辑原材料
function handleEdit(ingredient) {
  editingIngredient.value = ingredient
  ingredientForm.name = ingredient.name
  ingredientForm.unit = ingredient.unit
  ingredientForm.warningThreshold = ingredient.warningThreshold
  dialogVisible.value = true
}

// 确认保存
async function confirmSave() {
  if (!ingredientFormRef.value) return
  
  await ingredientFormRef.value.validate(async (valid) => {
    if (!valid) return
    
    try {
      if (editingIngredient.value) {
        // 更新（不能修改库存）
        await ingredientApi.updateIngredient(editingIngredient.value.id, {
          name: ingredientForm.name,
          unit: ingredientForm.unit,
          warningThreshold: ingredientForm.warningThreshold,
        })
        ElMessage.success('原材料更新成功')
      } else {
        // 创建
        await ingredientApi.createIngredient(ingredientForm)
        ElMessage.success('原材料创建成功')
      }
      dialogVisible.value = false
      await loadIngredients()
    } catch (error) {
      console.error('保存失败:', error)
      ElMessage.error('保存失败')
    }
  })
}

// 调整库存
function handleAdjustStock(ingredient) {
  selectedIngredient.value = ingredient
  adjustForm.type = 'IN'
  adjustForm.quantity = 0
  adjustForm.reason = ''
  adjustDialogVisible.value = true
}

// 调整类型变化
function handleAdjustTypeChange(type = adjustForm.type) {
  adjustForm.type = type
  adjustForm.quantity = 0
}

function getAdjustedStockPreview() {
  const current = Number(selectedIngredient.value?.stockQuantity || 0)
  const quantity = Number(adjustForm.quantity || 0)
  if (adjustForm.type === 'IN') return current + quantity
  if (adjustForm.type === 'OUT') return Math.max(0, current - quantity)
  if (adjustForm.type === 'INVENTORY') return quantity
  return current
}

// 确认调整
async function confirmAdjust() {
  if (!adjustFormRef.value) return
  
  await adjustFormRef.value.validate(async (valid) => {
    if (!valid) return
    
    try {
      await ingredientApi.adjustStock(
        selectedIngredient.value.id,
        adjustForm.quantity,
        adjustForm.type,
        adjustForm.reason
      )
      ElMessage.success('库存调整成功')
      adjustDialogVisible.value = false
      await loadIngredients()
    } catch (error) {
      console.error('调整库存失败:', error)
      ElMessage.error('调整库存失败')
    }
  })
}

// 删除原材料
async function handleDelete(ingredient) {
  try {
    await ElMessageBox.confirm('确定要删除该原材料吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
    
    await ingredientApi.deleteIngredient(ingredient.id)
    ElMessage.success('删除成功')
    await loadIngredients()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除失败:', error)
      ElMessage.error('删除失败')
    }
  }
}

function handleRowCommand(command, row) {
  if (command === 'edit') {
    handleEdit(row)
    return
  }
  if (command === 'delete') {
    handleDelete(row)
  }
}

function getRowClassName({ row }) {
  return isLowStock(row) ? 'row-low-stock' : ''
}

onMounted(() => {
  loadIngredients()
})
</script>

<style scoped>
.ingredients-page {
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
  min-width: 98px;
  border-radius: 9px;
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

.ingredients-table {
  font-size: 13px;
}

.ingredients-table :deep(.row-low-stock td) {
  background: #fff7f7 !important;
}

.action-group {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.adjust-btn {
  min-width: 78px;
}

.more-btn {
  border-radius: 8px;
  border-color: #dcdfe6;
  color: #606266;
}

.stock-value {
  font-weight: 600;
}

.low-stock {
  color: #f56c6c;
}

.status-dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  margin-right: 6px;
}

.dot-success {
  background: #67c23a;
}

.dot-danger {
  background: #f56c6c;
}

.dialog-form {
  padding-right: 6px;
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

.ingredient-dialog :deep(.el-dialog),
.adjust-dialog :deep(.el-dialog) {
  border-radius: 12px;
  overflow: hidden;
}

.ingredient-dialog :deep(.el-dialog__header),
.adjust-dialog :deep(.el-dialog__header) {
  padding: 14px 18px;
  border-bottom: 1px solid #f0f2f5;
  background: linear-gradient(180deg, #fffdf7 0%, #fff 100%);
}

.ingredient-dialog :deep(.el-dialog__title),
.adjust-dialog :deep(.el-dialog__title) {
  font-weight: 700;
  color: #303133;
}

.ingredient-dialog :deep(.el-dialog__body),
.adjust-dialog :deep(.el-dialog__body) {
  padding: 18px 20px 8px;
}

.unit-tip {
  margin-left: 10px;
  color: #909399;
}

.inventory-tip {
  margin-top: 5px;
  color: #909399;
  font-size: 12px;
}

.adjust-type-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  width: 100%;
}

.adjust-type-card {
  height: 34px;
  border-radius: 8px;
  border: 1px solid #e4e7ed;
  background: #fff;
  color: #606266;
  cursor: pointer;
  transition: all 0.2s ease;
}

.adjust-type-card:hover {
  border-color: #d4af37;
}

.adjust-type-card.is-active {
  border-color: #d4af37;
  background: linear-gradient(180deg, #fffaf0 0%, #fff3dd 100%);
  color: #8f5a06;
  font-weight: 600;
}

.shortage-value {
  font-weight: 600;
  color: #606266;
}

.shortage-value.danger {
  color: #f56c6c;
}
</style>
