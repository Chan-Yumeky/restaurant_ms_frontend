<template>
  <div class="reports-page">
    <PageHeader
      title="财务报表"
      subtitle="支持按周期检索经营报表，并可导出 Excel / PDF 用于复盘与归档。"
      tag="Finance"
    >
      <template #actions>
        <el-button class="gold-accent-btn" @click="handleGenerateReport">生成日报表</el-button>
      </template>
    </PageHeader>
    <el-card>
      <!-- 筛选条件 -->
      <el-form :inline="true" :model="searchForm" class="search-form search-toolbar">
        <el-form-item label="报表类型">
          <el-select v-model="searchForm.reportType" placeholder="全部" clearable style="width: 150px;">
            <el-option label="日报表" value="DAILY" />
            <el-option label="周报表" value="WEEKLY" />
            <el-option label="月报表" value="MONTHLY" />
          </el-select>
        </el-form-item>
        <el-form-item label="日期范围">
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
          <el-button class="gold-accent-btn" @click="handleSearch">查询</el-button>
          <el-button class="neutral-btn" @click="handleReset">重置</el-button>
          <el-button class="success-soft-btn" @click="handleExportExcel">批量导出Excel</el-button>
        </el-form-item>
      </el-form>
      
      <!-- 报表列表表格 -->
      <el-table :data="reports" v-loading="loading" border stripe class="reports-table" empty-text="暂无报表数据">
        <el-table-column prop="id" label="报表ID" width="100" show-overflow-tooltip />
        <el-table-column prop="reportType" label="报表类型" width="120">
          <template #default="{ row }">
            <el-tag :type="getReportTypeTagType(row.reportType)" effect="light">
              {{ getReportTypeText(row.reportType) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="reportDate" label="报表日期" width="120" show-overflow-tooltip />
        <el-table-column prop="totalRevenue" label="总收入" width="140" align="right">
          <template #default="{ row }">
            ¥{{ row.totalRevenue?.toFixed(2) || '0.00' }}
          </template>
        </el-table-column>
        <el-table-column prop="orderCount" label="订单数" width="100" align="right" />
        <el-table-column prop="laborCost" label="人工成本" width="140" align="right">
          <template #default="{ row }">
            ¥{{ row.laborCost?.toFixed(2) || '0.00' }}
          </template>
        </el-table-column>
        <el-table-column prop="profit" label="利润" width="140" align="right">
          <template #default="{ row }">
            <span :class="getProfitClass(row.profit)">¥{{ row.profit?.toFixed(2) || '0.00' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="180" show-overflow-tooltip>
          <template #default="{ row }">
            {{ formatDateTime(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <div class="action-cell">
              <el-button size="small" class="neutral-btn" @click="handleViewDetail(row)">详情</el-button>
              <el-button size="small" class="success-soft-btn" @click="handleExportExcelSingle(row)">导出Excel</el-button>
              <el-button size="small" class="gold-accent-btn" @click="handleExportPdf(row)">导出PDF</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
      
      <!-- 报表详情对话框 -->
      <el-dialog
        v-model="detailDialogVisible"
        :title="`报表详情 - ${getReportTypeText(selectedReport?.reportType)}`"
        width="800px"
        top="8vh"
        append-to-body
      >
        <template v-if="selectedReport">
          <div class="detail-summary">
            <div class="summary-card">
              <div class="label">报表类型</div>
              <div class="value">
                <el-tag :type="getReportTypeTagType(selectedReport.reportType)" effect="light">
                  {{ getReportTypeText(selectedReport.reportType) }}
                </el-tag>
              </div>
            </div>
            <div class="summary-card">
              <div class="label">报表日期</div>
              <div class="value">{{ selectedReport.reportDate || '-' }}</div>
            </div>
            <div class="summary-card">
              <div class="label">订单数量</div>
              <div class="value">{{ selectedReport.orderCount ?? 0 }} 单</div>
            </div>
            <div class="summary-card">
              <div class="label">利润</div>
              <div class="value" :class="getProfitClass(selectedReport.profit)">
                ¥{{ selectedReport.profit?.toFixed(2) || '0.00' }}
              </div>
            </div>
          </div>

          <el-descriptions :column="2" border>
            <el-descriptions-item label="报表ID">{{ selectedReport.id }}</el-descriptions-item>
            <el-descriptions-item label="创建时间">
              {{ formatDateTime(selectedReport.createdAt) }}
            </el-descriptions-item>
            <el-descriptions-item label="总收入">¥{{ selectedReport.totalRevenue?.toFixed(2) || '0.00' }}</el-descriptions-item>
            <el-descriptions-item label="人工成本">¥{{ selectedReport.laborCost?.toFixed(2) || '0.00' }}</el-descriptions-item>
          </el-descriptions>

          <el-divider>收入明细</el-divider>
          <el-descriptions :column="3" border>
            <el-descriptions-item label="微信支付">
              ¥{{ selectedReport.wechatRevenue?.toFixed(2) || '0.00' }}
            </el-descriptions-item>
            <el-descriptions-item label="支付宝">
              ¥{{ selectedReport.alipayRevenue?.toFixed(2) || '0.00' }}
            </el-descriptions-item>
            <el-descriptions-item label="现金">
              ¥{{ selectedReport.cashRevenue?.toFixed(2) || '0.00' }}
            </el-descriptions-item>
          </el-descriptions>
        </template>
        
        <template #footer>
          <el-button @click="detailDialogVisible = false">关闭</el-button>
          <el-button class="success-soft-btn" @click="handleExportExcelSingle(selectedReport)">导出Excel</el-button>
          <el-button class="gold-accent-btn" @click="handleExportPdf(selectedReport)">导出PDF</el-button>
        </template>
      </el-dialog>
      
      <!-- 生成报表对话框 -->
      <el-dialog
        v-model="generateDialogVisible"
        title="生成日报表"
        width="500px"
        append-to-body
      >
        <el-form :model="generateForm" label-width="100px">
          <el-form-item label="报表日期" required>
            <el-date-picker
              v-model="generateForm.date"
              type="date"
              placeholder="选择日期"
              format="YYYY-MM-DD"
              value-format="YYYY-MM-DD"
              style="width: 100%;"
            />
          </el-form-item>
          <el-form-item label="人工成本">
            <el-input-number
              v-model="generateForm.laborCost"
              :min="0"
              :precision="2"
              placeholder="请输入人工成本"
              style="width: 100%;"
            />
          </el-form-item>
        </el-form>
        
        <template #footer>
          <el-button @click="generateDialogVisible = false">取消</el-button>
          <el-button class="gold-accent-btn" @click="confirmGenerateReport">确定</el-button>
        </template>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { financeApi } from '@/api/finance'
import dayjs from 'dayjs'
import PageHeader from '@/components/PageHeader.vue'

// 数据
const reports = ref([])
const loading = ref(false)
const selectedReport = ref(null)
const detailDialogVisible = ref(false)
const generateDialogVisible = ref(false)
const dateRange = ref(null)

const searchForm = reactive({
  reportType: '',
  startDate: '',
  endDate: '',
})

const generateForm = reactive({
  date: dayjs().format('YYYY-MM-DD'),
  laborCost: 0,
})

// 获取报表类型文本
function getReportTypeText(type) {
  const typeMap = {
    DAILY: '日报表',
    WEEKLY: '周报表',
    MONTHLY: '月报表',
  }
  return typeMap[type] || type
}

function getReportTypeTagType(type) {
  const typeMap = {
    DAILY: 'success',
    WEEKLY: 'warning',
    MONTHLY: 'info',
  }
  return typeMap[type] || 'info'
}

function getProfitClass(value) {
  if (value > 0) return 'profit-positive'
  if (value < 0) return 'profit-negative'
  return 'profit-neutral'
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

// 加载报表列表
async function loadReports() {
  loading.value = true
  try {
    const params = {}
    if (searchForm.reportType) params.reportType = searchForm.reportType
    if (searchForm.startDate) params.startDate = searchForm.startDate
    if (searchForm.endDate) params.endDate = searchForm.endDate
    
    const response = await financeApi.getReportList(params)
    reports.value = response.data || []
  } catch (error) {
    console.error('加载报表列表失败:', error)
    ElMessage.error('加载报表列表失败')
  } finally {
    loading.value = false
  }
}

// 查询
function handleSearch() {
  loadReports()
}

// 重置
function handleReset() {
  searchForm.reportType = ''
  searchForm.startDate = ''
  searchForm.endDate = ''
  dateRange.value = null
  loadReports()
}

// 查看详情
async function handleViewDetail(report) {
  try {
    const response = await financeApi.getReportDetail(report.id)
    selectedReport.value = response.data
    detailDialogVisible.value = true
  } catch (error) {
    console.error('加载报表详情失败:', error)
    ElMessage.error('加载报表详情失败')
    // 如果加载失败，至少显示基本信息
    selectedReport.value = report
    detailDialogVisible.value = true
  }
}

// 生成报表
function handleGenerateReport() {
  generateForm.date = dayjs().format('YYYY-MM-DD')
  generateForm.laborCost = 0
  generateDialogVisible.value = true
}

// 确认生成报表
async function confirmGenerateReport() {
  if (!generateForm.date) {
    ElMessage.warning('请选择报表日期')
    return
  }
  
  try {
    await financeApi.generateDailyReport(generateForm.date, generateForm.laborCost)
    ElMessage.success('报表生成成功')
    generateDialogVisible.value = false
    await loadReports()
  } catch (error) {
    console.error('生成报表失败:', error)
    ElMessage.error('生成报表失败')
  }
}

// 导出单个报表Excel
async function handleExportExcelSingle(report) {
  try {
    const response = await financeApi.exportReportExcel(report.id)
    // 创建下载链接
    const blob = new Blob([response], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `报表_${report.reportDate}_${report.id}.xlsx`
    link.click()
    window.URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
  } catch (error) {
    console.error('导出失败:', error)
    ElMessage.error('导出失败')
  }
}

// 导出PDF
async function handleExportPdf(report) {
  try {
    const response = await financeApi.exportReportPdf(report.id)
    // 创建下载链接
    const blob = new Blob([response], { type: 'application/pdf' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `报表_${report.reportDate}_${report.id}.pdf`
    link.click()
    window.URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
  } catch (error) {
    console.error('导出失败:', error)
    ElMessage.error('导出失败')
  }
}

// 批量导出Excel
async function handleExportExcel() {
  try {
    const params = {}
    if (searchForm.reportType) params.reportType = searchForm.reportType
    if (searchForm.startDate) params.startDate = searchForm.startDate
    if (searchForm.endDate) params.endDate = searchForm.endDate
    
    const response = await financeApi.exportReportsExcel(params)
    // 创建下载链接
    const blob = new Blob([response], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    const dateStr = searchForm.startDate && searchForm.endDate 
      ? `${searchForm.startDate}_${searchForm.endDate}`
      : dayjs().format('YYYY-MM-DD')
    link.download = `报表_${dateStr}.xlsx`
    link.click()
    window.URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
  } catch (error) {
    console.error('导出失败:', error)
    ElMessage.error('导出失败')
  }
}

onMounted(() => {
  loadReports()
})
</script>

<style scoped>
.reports-page {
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

.reports-table :deep(.el-table__row) {
  height: 54px;
}

.reports-table :deep(.el-table__cell) {
  font-size: 13px;
}

.reports-table :deep(.el-table__header .el-table__cell) {
  font-size: 13px;
  font-weight: 600;
}

.action-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.detail-summary {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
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
  border-radius: 8px;
  border-color: #dcdfe6;
  color: #606266;
}

.success-soft-btn {
  border-radius: 8px;
  border: 1px solid rgba(103, 194, 58, 0.35);
  color: #4f8f26;
  background: linear-gradient(180deg, #f7fff2 0%, #effbe5 100%);
  font-weight: 600;
}

.profit-positive {
  color: #67c23a;
  font-weight: 700;
}

.profit-negative {
  color: #f56c6c;
  font-weight: 700;
}

.profit-neutral {
  color: #909399;
  font-weight: 700;
}
</style>
