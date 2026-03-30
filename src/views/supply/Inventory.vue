<template>
  <div class="inventory-page">
    <PageHeader
      title="库存管理"
      subtitle="查看原材料库存与预警状态，支持快速切换低库存视图。"
      tag="Supply"
    >
      <template #actions>
        <el-button class="refresh-btn" @click="loadInventory">刷新</el-button>
      </template>
    </PageHeader>

    <el-card>
      <div class="toolbar">
        <div class="toolbar-left">
          <el-tag v-if="showLowStockOnly" type="warning" effect="plain">当前视图：低库存</el-tag>
          <el-tag v-else effect="plain">当前视图：全部库存</el-tag>
          <span class="toolbar-tip">低库存条目 {{ lowStockList.length }} 项</span>
        </div>
        <div class="toolbar-right">
          <el-button class="gold-accent-btn" @click="loadInventory">全部库存</el-button>
          <el-button class="neutral-btn low-stock-btn" @click="loadLowStock">查看低库存</el-button>
        </div>
      </div>
      <el-form :inline="true" class="filter-toolbar" :model="filterForm">
        <el-form-item>
          <el-input
            v-model="filterForm.keyword"
            placeholder="搜索原材料名称"
            clearable
            style="width: 220px"
          />
        </el-form-item>
        <el-form-item>
          <el-select v-model="filterForm.status" style="width: 140px">
            <el-option label="全部状态" value="ALL" />
            <el-option label="正常" value="NORMAL" />
            <el-option label="低库存" value="LOW" />
          </el-select>
        </el-form-item>
      </el-form>

      <!-- 库存列表表格 -->
      <el-table
        :data="filteredInventoryList"
        v-loading="loading"
        border
        stripe
        class="inventory-table"
        :row-style="{ height: '54px' }"
        :header-cell-style="{ background: '#fafbfc', color: '#606266' }"
        :row-class-name="getRowClassName"
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="原材料名称" min-width="180" show-overflow-tooltip />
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
        <el-table-column label="库存状态" width="120">
          <template #default="{ row }">
            <span class="status-dot" :class="isLowStock(row) ? 'dot-danger' : 'dot-success'"></span>
            <el-tag :type="isLowStock(row) ? 'danger' : 'success'" size="small">
              {{ isLowStock(row) ? '低库存' : '正常' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="库存占比" width="180">
          <template #default="{ row }">
            <el-progress
              :percentage="getStockPercentage(row)"
              :color="getStockColor(row)"
              :format="() => `${getStockPercentage(row)}%`"
            />
          </template>
        </el-table-column>
      </el-table>

      <!-- 低库存预警卡片 -->
      <el-card v-if="lowStockList.length > 0" class="warning-card">
        <template #header>
          <div class="warning-header">
            <el-icon class="warning-icon"><Warning /></el-icon>
            <span class="warning-title">低库存预警</span>
          </div>
        </template>
        <div class="warning-list">
          <div v-for="item in displayedLowStockList" :key="item.id" class="warning-item">
            <div class="warning-item-name">{{ item.name }}</div>
            <div class="warning-item-desc">
              当前库存 {{ getCurrentStock(item).toFixed(2) }} {{ item.unit || '' }}，
              低于阈值 {{ item.warningThreshold?.toFixed(2) || '0.00' }} {{ item.unit || '' }}，
              缺口 {{ getShortage(item).toFixed(2) }} {{ item.unit || '' }}
            </div>
          </div>
        </div>
        <div v-if="lowStockList.length > 3" class="warning-more">
          <el-button link type="warning" @click="showAllWarnings = !showAllWarnings">
            {{ showAllWarnings ? '收起' : `查看全部（${lowStockList.length}）` }}
          </el-button>
        </div>
      </el-card>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Warning } from '@element-plus/icons-vue'
import { inventoryApi } from '@/api/supply'
import PageHeader from '@/components/PageHeader.vue'

// 数据
const inventoryList = ref([])
const lowStockList = ref([])
const loading = ref(false)
const showLowStockOnly = ref(false)
const showAllWarnings = ref(false)
const filterForm = ref({
  keyword: '',
  status: 'ALL',
})

const displayedLowStockList = computed(() => {
  if (showAllWarnings.value) return lowStockList.value
  return lowStockList.value.slice(0, 3)
})

const filteredInventoryList = computed(() => {
  const keyword = String(filterForm.value.keyword || '').trim().toLowerCase()
  const status = filterForm.value.status
  return inventoryList.value.filter((item) => {
    const name = String(item.name || '').toLowerCase()
    const matchKeyword = !keyword || name.includes(keyword)
    const low = isLowStock(item)
    const matchStatus = status === 'ALL' || (status === 'LOW' ? low : !low)
    return matchKeyword && matchStatus
  })
})

// 判断是否低库存
function isLowStock(item) {
  return item.stockQuantity <= item.warningThreshold
}

function getCurrentStock(item) {
  return Number(item.currentStock ?? item.stockQuantity ?? 0)
}

function getShortage(item) {
  const threshold = Number(item.warningThreshold || 0)
  return Math.max(0, threshold - getCurrentStock(item))
}

// 获取库存占比（相对于预警阈值的倍数）
function getStockPercentage(item) {
  if (!item.warningThreshold || item.warningThreshold === 0) return 100
  const ratio = (item.stockQuantity / item.warningThreshold) * 100
  return Math.min(100, Math.max(0, Math.round(ratio)))
}

// 获取库存颜色
function getStockColor(item) {
  const percentage = getStockPercentage(item)
  if (percentage <= 50) return '#f56c6c'
  if (percentage <= 80) return '#e6a23c'
  return '#67c23a'
}

// 加载全部库存
async function loadInventory() {
  loading.value = true
  showLowStockOnly.value = false
  try {
    const response = await inventoryApi.getInventoryList()
    inventoryList.value = response.data || []
    // 同时加载低库存列表用于预警显示
    await loadLowStockData()
  } catch (error) {
    console.error('加载库存列表失败:', error)
    ElMessage.error('加载库存列表失败')
  } finally {
    loading.value = false
  }
}

// 加载低库存数据（用于预警卡片）
async function loadLowStockData() {
  try {
    const response = await inventoryApi.getLowStockList()
    lowStockList.value = response.data || []
  } catch (error) {
    console.error('加载低库存列表失败:', error)
  }
}

// 查看低库存
async function loadLowStock() {
  loading.value = true
  showLowStockOnly.value = true
  try {
    const response = await inventoryApi.getLowStockList()
    inventoryList.value = response.data || []
    lowStockList.value = response.data || []
  } catch (error) {
    console.error('加载低库存列表失败:', error)
    ElMessage.error('加载低库存列表失败')
  } finally {
    loading.value = false
  }
}

function getRowClassName({ row }) {
  return isLowStock(row) ? 'row-low-stock' : ''
}

onMounted(() => {
  loadInventory()
})
</script>

<style scoped>
.inventory-page {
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

.filter-toolbar {
  margin-bottom: 12px;
}

.toolbar-left {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.toolbar-tip {
  font-size: 12px;
  color: #909399;
}

.toolbar-right {
  display: flex;
  gap: 10px;
}

.refresh-btn,
.low-stock-btn {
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

.neutral-btn {
  border-color: #dcdfe6;
  color: #606266;
}

.inventory-table {
  font-size: 13px;
}

.inventory-table :deep(.row-low-stock td) {
  background: #fff7f7 !important;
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

.warning-card {
  margin-top: 16px;
  border: 1px solid #f56c6c;
  background: #fffdfd;
}

.warning-header {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.warning-icon {
  color: #f56c6c;
}

.warning-title {
  color: #f56c6c;
  font-weight: 700;
}

.warning-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.warning-item {
  border: 1px solid #fde2e2;
  border-radius: 8px;
  padding: 10px 12px;
  background: #fff7f7;
}

.warning-item-name {
  font-size: 14px;
  font-weight: 700;
  color: #303133;
  margin-bottom: 4px;
}

.warning-item-desc {
  font-size: 12px;
  color: #606266;
}

.warning-more {
  margin-top: 10px;
  text-align: right;
}
</style>
