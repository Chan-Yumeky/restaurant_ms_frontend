<template>
  <div class="tables-page">
    <PageHeader
      title="桌位管理"
      subtitle="按场地查看桌位实时状态，支持手动调整桌态。"
      tag="Operation"
    >
      <template #actions>
        <div class="header-controls">
          <div class="control-item">
            <span class="control-label">筛选状态</span>
            <el-select v-model="selectedStatus" placeholder="筛选状态" class="control-select" @change="handleStatusChange">
              <el-option label="全部" value="" />
              <el-option label="空闲" value="FREE" />
              <el-option label="已预订" value="RESERVED" />
              <el-option label="占用中" value="OCCUPIED" />
              <el-option label="婚宴锁定" value="LOCKED_BY_BANQUET" />
            </el-select>
          </div>
          <div class="control-item">
            <span class="control-label">视图密度</span>
            <el-radio-group v-model="densityMode" size="small">
              <el-radio-button label="comfortable">舒适</el-radio-button>
              <el-radio-button label="compact">紧凑</el-radio-button>
            </el-radio-group>
          </div>
        </div>
      </template>
    </PageHeader>
    <el-card>
      <!-- 按场地分类显示 -->
      <el-tabs v-model="activeTab" type="card">
        <!-- 龙凤厅 -->
        <el-tab-pane label="龙凤厅" name="longfeng">
          <div class="venue-section">
            <div class="venue-header">
              <h3>龙凤厅</h3>
              <div class="venue-stats">
                <el-tag size="small" effect="plain">总桌数 {{ getVenueTables('龙凤厅').length }}</el-tag>
                <el-tag size="small" type="success" effect="plain">空闲 {{ getVenueTablesByStatus('龙凤厅', 'FREE').length }}</el-tag>
                <el-tag size="small" type="warning" effect="plain">已预订 {{ getVenueTablesByStatus('龙凤厅', 'RESERVED').length }}</el-tag>
                <el-tag size="small" type="danger" effect="plain">占用中 {{ getVenueTablesByStatus('龙凤厅', 'OCCUPIED').length }}</el-tag>
                <el-tag size="small" type="info" effect="plain">锁定 {{ getVenueTablesByStatus('龙凤厅', 'LOCKED_BY_BANQUET').length }}</el-tag>
              </div>
            </div>
            <div class="tables-grid">
              <div
                v-for="table in getFilteredVenueTables('龙凤厅')"
                :key="table.id"
                :class="[
                  'table-item',
                  `status-${table.status.toLowerCase()}`,
                  densityMode === 'compact' ? 'compact' : '',
                  isTableFlashing(table.id) ? 'status-flashing' : '',
                ]"
                @click="handleTableClick(table)"
              >
                <div class="table-code">{{ table.code }}</div>
                <div class="table-subtitle">{{ getVenueName(table.venueId) }}</div>
                <div class="table-capacity">{{ table.capacity || 10 }}人位</div>
                <div class="table-status">
                  <span class="status-dot" :class="`dot-${table.status.toLowerCase()}`"></span>
                  <span class="status-pill">{{ getStatusText(table.status) }}</span>
                </div>
              </div>
            </div>
          </div>
        </el-tab-pane>
        
        <!-- 翡翠厅 -->
        <el-tab-pane label="翡翠厅" name="feicui">
          <div class="venue-section">
            <div class="venue-header">
              <h3>翡翠厅</h3>
              <div class="venue-stats">
                <el-tag size="small" effect="plain">总桌数 {{ getVenueTables('翡翠厅').length }}</el-tag>
                <el-tag size="small" type="success" effect="plain">空闲 {{ getVenueTablesByStatus('翡翠厅', 'FREE').length }}</el-tag>
                <el-tag size="small" type="warning" effect="plain">已预订 {{ getVenueTablesByStatus('翡翠厅', 'RESERVED').length }}</el-tag>
                <el-tag size="small" type="danger" effect="plain">占用中 {{ getVenueTablesByStatus('翡翠厅', 'OCCUPIED').length }}</el-tag>
                <el-tag size="small" type="info" effect="plain">锁定 {{ getVenueTablesByStatus('翡翠厅', 'LOCKED_BY_BANQUET').length }}</el-tag>
              </div>
            </div>
            <div class="tables-grid">
              <div
                v-for="table in getFilteredVenueTables('翡翠厅')"
                :key="table.id"
                :class="[
                  'table-item',
                  `status-${table.status.toLowerCase()}`,
                  densityMode === 'compact' ? 'compact' : '',
                  isTableFlashing(table.id) ? 'status-flashing' : '',
                ]"
                @click="handleTableClick(table)"
              >
                <div class="table-code">{{ table.code }}</div>
                <div class="table-subtitle">{{ getVenueName(table.venueId) }}</div>
                <div class="table-capacity">{{ table.capacity || 10 }}人位</div>
                <div class="table-status">
                  <span class="status-dot" :class="`dot-${table.status.toLowerCase()}`"></span>
                  <span class="status-pill">{{ getStatusText(table.status) }}</span>
                </div>
              </div>
            </div>
          </div>
        </el-tab-pane>
        
        <!-- 包间 -->
        <el-tab-pane label="包间" name="private">
          <div class="venue-section">
            <div class="venue-header">
              <h3>包间</h3>
              <div class="venue-stats">
                <el-tag size="small" effect="plain">总桌数 {{ getPrivateRoomTables().length }}</el-tag>
                <el-tag size="small" type="success" effect="plain">空闲 {{ getPrivateRoomTablesByStatus('FREE').length }}</el-tag>
                <el-tag size="small" type="warning" effect="plain">已预订 {{ getPrivateRoomTablesByStatus('RESERVED').length }}</el-tag>
                <el-tag size="small" type="danger" effect="plain">占用中 {{ getPrivateRoomTablesByStatus('OCCUPIED').length }}</el-tag>
                <el-tag size="small" type="info" effect="plain">锁定 {{ getPrivateRoomTablesByStatus('LOCKED_BY_BANQUET').length }}</el-tag>
              </div>
            </div>
            <div class="tables-grid">
              <div
                v-for="table in getFilteredPrivateRoomTables()"
                :key="table.id"
                :class="[
                  'table-item',
                  `status-${table.status.toLowerCase()}`,
                  densityMode === 'compact' ? 'compact' : '',
                  isTableFlashing(table.id) ? 'status-flashing' : '',
                ]"
                @click="handleTableClick(table)"
              >
                <div class="table-code">{{ table.code }}</div>
                <div class="table-subtitle">{{ getVenueName(table.venueId) }}</div>
                <div class="table-capacity">{{ table.capacity || 10 }}人位</div>
                <div class="table-status">
                  <span class="status-dot" :class="`dot-${table.status.toLowerCase()}`"></span>
                  <span class="status-pill">{{ getStatusText(table.status) }}</span>
                </div>
              </div>
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>
      
      <!-- 桌位详情对话框 -->
      <el-dialog
        v-model="dialogVisible"
        :title="`桌位详情 - ${selectedTable?.code}`"
        width="500px"
        append-to-body
        class="table-detail-dialog"
      >
        <template v-if="selectedTable">
          <div class="detail-title">桌位概览</div>
          <div class="detail-summary">
            <div class="summary-card">
              <div class="label">当前状态</div>
              <div class="value">
                <el-tag :type="getStatusTagType(selectedTable.status)">
                  {{ getStatusText(selectedTable.status) }}
                </el-tag>
              </div>
            </div>
            <div class="summary-card">
              <div class="label">可容纳人数</div>
              <div class="value">{{ selectedTable.capacity || 10 }} 人</div>
            </div>
            <div class="summary-card">
              <div class="label">是否可预订</div>
              <div class="value">
                <el-tag :type="selectedTable.bookable ? 'success' : 'info'">
                  {{ selectedTable.bookable ? '可预订' : '不可预订' }}
                </el-tag>
              </div>
            </div>
          </div>
          <div class="detail-title">基础信息</div>
          <el-descriptions :column="2">
            <el-descriptions-item label="桌位编码">{{ selectedTable.code }}</el-descriptions-item>
            <el-descriptions-item label="所属场地">{{ getVenueName(selectedTable.venueId) }}</el-descriptions-item>
          </el-descriptions>
        </template>
        
        <template #footer>
          <el-button @click="dialogVisible = false">关闭</el-button>
          <el-button
            v-if="selectedTable"
            type="primary"
            @click="handleUpdateStatus"
          >
            更新状态
          </el-button>
        </template>
      </el-dialog>
      
      <!-- 更新状态对话框 -->
      <el-dialog
        v-model="statusDialogVisible"
        title="更新桌位状态"
        width="400px"
        append-to-body
      >
        <div class="status-picker">
          <div class="status-picker-title">请选择新的桌位状态</div>
          <div class="status-options">
            <button
              v-for="option in statusOptions"
              :key="option.value"
              type="button"
              class="status-option-card"
              :class="[
                `option-${option.value.toLowerCase()}`,
                statusForm.status === option.value ? 'is-active' : '',
              ]"
              @click="statusForm.status = option.value"
            >
              <span class="status-option-dot" :class="`dot-${option.value.toLowerCase()}`"></span>
              <span class="status-option-text">{{ option.label }}</span>
            </button>
          </div>
        </div>
        
        <template #footer>
          <el-button @click="statusDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="confirmUpdateStatus">确定</el-button>
        </template>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { tableApi, venueApi } from '@/api/operation'
import WebSocketClient from '@/utils/websocket'
import PageHeader from '@/components/PageHeader.vue'

// 数据
const venues = ref([])
const tables = ref([])
const selectedStatus = ref('')
const selectedTable = ref(null)
const dialogVisible = ref(false)
const statusDialogVisible = ref(false)
const activeTab = ref('longfeng')
const densityMode = ref('comfortable')
const statusForm = ref({
  status: '',
})
const statusOptions = [
  { label: '空闲', value: 'FREE' },
  { label: '已预订', value: 'RESERVED' },
  { label: '占用中', value: 'OCCUPIED' },
  { label: '婚宴锁定', value: 'LOCKED_BY_BANQUET' },
]
const tableFlashUntil = ref({})
const FLASH_DURATION_MS = 1000

// WebSocket连接
let wsClient = null

// 获取指定场地的桌位
function getVenueTables(venueName) {
  const venue = venues.value.find(v => v.name === venueName)
  if (!venue) return []
  return tables.value.filter(table => table.venueId === venue.id)
}

// 获取指定场地和状态的桌位
function getVenueTablesByStatus(venueName, status) {
  return getVenueTables(venueName).filter(table => table.status === status)
}

// 获取过滤后的指定场地桌位（考虑状态筛选）
function getFilteredVenueTables(venueName) {
  let result = getVenueTables(venueName)
  if (selectedStatus.value) {
    result = result.filter(table => table.status === selectedStatus.value)
  }
  return result
}

// 获取所有包间桌位（类型为PRIVATE_ROOM的场地）
function getPrivateRoomTables() {
  const privateRoomVenues = venues.value.filter(v => v.type === 'PRIVATE_ROOM')
  const privateRoomVenueIds = privateRoomVenues.map(v => v.id)
  return tables.value.filter(table => privateRoomVenueIds.includes(table.venueId))
}

// 获取包间指定状态的桌位
function getPrivateRoomTablesByStatus(status) {
  return getPrivateRoomTables().filter(table => table.status === status)
}

// 获取过滤后的包间桌位（考虑状态筛选）
function getFilteredPrivateRoomTables() {
  let result = getPrivateRoomTables()
  if (selectedStatus.value) {
    result = result.filter(table => table.status === selectedStatus.value)
  }
  return result
}

// 获取状态文本
function getStatusText(status) {
  const statusMap = {
    FREE: '空闲',
    RESERVED: '已预订',
    OCCUPIED: '占用中',
    LOCKED_BY_BANQUET: '婚宴锁定',
  }
  return statusMap[status] || status
}

// 获取状态标签类型
function getStatusTagType(status) {
  const typeMap = {
    FREE: 'success',
    RESERVED: 'warning',
    OCCUPIED: 'danger',
    LOCKED_BY_BANQUET: 'info',
  }
  return typeMap[status] || ''
}

// 获取场地名称
function getVenueName(venueId) {
  const venue = venues.value.find(v => v.id === venueId)
  return venue ? venue.name : '-'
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

// 加载桌位列表
async function loadTables() {
  try {
    const response = await tableApi.getTableList()
    tables.value = response.data || []
  } catch (error) {
    console.error('加载桌位列表失败:', error)
    ElMessage.error('加载桌位列表失败')
  }
}

// 状态筛选切换
function handleStatusChange() {
  // 状态筛选会自动触发computed更新
}

// 点击桌位
function handleTableClick(table) {
  selectedTable.value = table
  dialogVisible.value = true
}

// 更新状态
function handleUpdateStatus() {
  statusForm.value = {
    status: selectedTable.value.status,
  }
  statusDialogVisible.value = true
}

// 确认更新状态
async function confirmUpdateStatus() {
  if (!statusForm.value.status) {
    ElMessage.warning('请选择新状态')
    return
  }
  if (!selectedTable.value?.id) {
    ElMessage.warning('缺少桌位ID，无法更新状态')
    return
  }
  
  try {
    const status = statusForm.value.status
    // 与后端接口对齐：POST /api/operation/table/status，body 使用 id/status/bookable
    // bookable 规则：空闲可预订，其它状态不可预订
    const payload = {
      id: Number(selectedTable.value.id),
      status,
      bookable: status === 'FREE',
    }

    await tableApi.updateTableStatus({
      ...payload,
    })
    
    ElMessage.success('状态更新成功')
    statusDialogVisible.value = false
    dialogVisible.value = false
    
    // 重新加载桌位列表
    await loadTables()
  } catch (error) {
    console.error('更新状态失败:', error)
    ElMessage.error('更新状态失败')
  }
}

// 初始化WebSocket连接
function initWebSocket() {
  const wsUrl = `ws://localhost:8080/ws/table-status`
  wsClient = new WebSocketClient(wsUrl, {
    reconnectInterval: 3000,
    maxReconnectAttempts: 5,
  })
  
  // 监听桌态变更消息
  wsClient.onMessage = (data) => {
    console.log('收到桌态更新:', data)
    
    // 更新对应桌位的状态
    const tableIndex = tables.value.findIndex(t => t.id === data.tableId)
    if (tableIndex > -1) {
      tables.value[tableIndex].status = data.newStatus
      tableFlashUntil.value[data.tableId] = Date.now()
      ElMessage.info(`桌位 ${data.tableCode} 状态已更新为：${getStatusText(data.newStatus)}`)
    }
  }
  
  wsClient.connect()
}

function isTableFlashing(tableId) {
  const t = tableFlashUntil.value[tableId]
  if (!t) return false
  return Date.now() - t < FLASH_DURATION_MS
}

// 组件挂载
onMounted(async () => {
  await loadVenues()
  await loadTables()
  initWebSocket()
})

// 组件卸载
onUnmounted(() => {
  if (wsClient) {
    wsClient.close()
  }
})
</script>

<style scoped>
.tables-page {
  padding: 0;
}

.header-controls {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 10px;
  border: 1px solid #ebeef5;
  border-radius: 10px;
  background: linear-gradient(180deg, #fff 0%, #fafbfc 100%);
}

.control-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.control-label {
  font-size: 12px;
  color: #909399;
  white-space: nowrap;
}

.control-select {
  width: 130px;
}

.venue-section {
  padding: 20px 0;
}

.venue-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 20px;
  padding-bottom: 10px;
  border-bottom: 1px solid #e4e7ed;
}

.venue-header h3 {
  margin: 0;
  font-size: 18px;
  color: #303133;
}

.venue-stats {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.tables-grid {
  display: grid;
  grid-template-columns: repeat(15, 1fr);
  gap: 12px;
}

.table-item {
  height: 110px;
  border: 1px solid #e4e7ed;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s;
  background-color: white;
  padding: 8px;
}

.table-item.compact {
  height: 92px;
  padding: 6px;
}

.table-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 18px rgba(30, 35, 90, 0.12);
  border-color: rgba(212, 175, 55, 0.45);
}

.table-code {
  font-size: 17px;
  font-weight: 700;
  color: #303133;
  margin-bottom: 2px;
}

.table-item.compact .table-code {
  font-size: 14px;
}

.table-subtitle {
  font-size: 11px;
  color: #909399;
  margin-bottom: 2px;
}

.table-capacity {
  font-size: 12px;
  color: #606266;
  font-weight: 600;
  margin-bottom: 6px;
}

.table-item.compact .table-capacity {
  font-size: 11px;
}

.table-status {
  font-size: 11px;
  color: #909399;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.status-pill {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.82);
  border: 1px solid rgba(0, 0, 0, 0.05);
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.dot-free {
  background: #67c23a;
}

.dot-reserved {
  background: #e6a23c;
}

.dot-occupied {
  background: #f56c6c;
}

.dot-locked_by_banquet {
  background: #909399;
}

.table-item.compact .table-status {
  font-size: 10px;
}

/* 不同状态的颜色 */
.table-item.status-free {
  border-color: #67c23a;
  background: linear-gradient(145deg, #f9fffc 0%, #eef9f1 100%);
}

.table-item.status-reserved {
  border-color: #e6a23c;
  background: linear-gradient(145deg, #fffaf1 0%, #fcf3e5 100%);
}

.table-item.status-occupied {
  border-color: #f56c6c;
  background: linear-gradient(145deg, #fff6f6 0%, #fdecec 100%);
}

.table-item.status-locked_by_banquet {
  border-color: #909399;
  background: linear-gradient(145deg, #fafafa 0%, #f0f1f2 100%);
}

.table-item.status-flashing {
  animation: tableFlash 0.8s ease-out;
}

@keyframes tableFlash {
  0% {
    box-shadow: 0 0 0 0 rgba(212, 175, 55, 0.35);
  }
  65% {
    box-shadow: 0 0 0 4px rgba(212, 175, 55, 0.12);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(212, 175, 55, 0);
  }
}

.detail-title {
  font-size: 13px;
  font-weight: 600;
  color: #606266;
  margin: 4px 0 10px;
}

.status-picker-title {
  font-size: 13px;
  color: #606266;
  font-weight: 600;
  margin-bottom: 10px;
}

.status-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.status-option-card {
  border: 1px solid #e4e7ed;
  border-radius: 10px;
  background: #fff;
  height: 44px;
  padding: 0 12px;
  display: inline-flex;
  align-items: center;
  justify-content: flex-start;
  gap: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.status-option-card:hover {
  border-color: rgba(212, 175, 55, 0.55);
  box-shadow: 0 4px 12px rgba(212, 175, 55, 0.12);
}

.status-option-card.is-active {
  border-color: #d4af37;
  box-shadow: 0 0 0 2px rgba(212, 175, 55, 0.12);
  font-weight: 600;
}

.status-option-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.status-option-text {
  font-size: 13px;
  color: #303133;
}

.detail-summary {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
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
