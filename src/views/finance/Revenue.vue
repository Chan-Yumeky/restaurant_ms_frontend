<template>
  <div class="revenue-page">
    <PageHeader
      title="收入统计"
      subtitle="按日期查看收入构成、订单概况与支付方式占比。"
      tag="Finance"
    >
      <template #actions>
        <el-button class="refresh-btn" @click="loadRevenue">刷新</el-button>
      </template>
    </PageHeader>
    <el-card>
      <!-- 日期选择 -->
      <el-form :inline="true" :model="searchForm" class="search-form search-toolbar">
        <el-form-item label="查询日期">
          <el-date-picker
            v-model="searchForm.date"
            type="date"
            placeholder="选择日期"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
            style="width: 200px;"
            @change="handleDateChange"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" class="search-btn" @click="handleSearch">查询</el-button>
          <el-button class="today-btn" @click="handleToday">今天</el-button>
        </el-form-item>
      </el-form>

      <div class="date-summary" v-if="revenueData">
        <span>统计日期：{{ searchForm.date || '--' }}</span>
        <span :class="getTrendTextClass(getTrendPercent(revenueData.totalRevenue, compareData.yesterday?.totalRevenue))">
          昨日对比：{{ formatTrendText(getTrendPercent(revenueData.totalRevenue, compareData.yesterday?.totalRevenue)) }}
        </span>
        <span :class="getTrendTextClass(getTrendPercent(revenueData.totalRevenue, compareData.lastWeek?.totalRevenue))">
          上周同日：{{ formatTrendText(getTrendPercent(revenueData.totalRevenue, compareData.lastWeek?.totalRevenue)) }}
        </span>
      </div>
      
      <!-- 收入统计卡片 -->
      <el-row :gutter="20" v-if="revenueData">
        <el-col :span="6">
          <el-card class="revenue-card total-card">
            <div class="revenue-item">
              <div class="trend-badge" :class="getTrendClass(revenueData.totalRevenue, compareData.yesterday?.totalRevenue)">
                {{ getTrendSymbol(revenueData.totalRevenue, compareData.yesterday?.totalRevenue) }}
              </div>
              <div class="revenue-label">总收入</div>
              <div class="revenue-value total">¥{{ revenueData.totalRevenue?.toFixed(2) || '0.00' }}</div>
              <div class="revenue-subtext">{{ getRevenueSubtext(revenueData.totalRevenue) }}</div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="revenue-card">
            <div class="revenue-item">
              <div class="trend-badge" :class="getTrendClass(revenueData.wechatRevenue, compareData.yesterday?.wechatRevenue)">
                {{ getTrendSymbol(revenueData.wechatRevenue, compareData.yesterday?.wechatRevenue) }}
              </div>
              <div class="revenue-label">微信支付</div>
              <div class="revenue-value wechat">¥{{ revenueData.wechatRevenue?.toFixed(2) || '0.00' }}</div>
              <div class="revenue-subtext">{{ getRevenueSubtext(revenueData.wechatRevenue) }}</div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="revenue-card">
            <div class="revenue-item">
              <div class="trend-badge" :class="getTrendClass(revenueData.alipayRevenue, compareData.yesterday?.alipayRevenue)">
                {{ getTrendSymbol(revenueData.alipayRevenue, compareData.yesterday?.alipayRevenue) }}
              </div>
              <div class="revenue-label">支付宝</div>
              <div class="revenue-value alipay">¥{{ revenueData.alipayRevenue?.toFixed(2) || '0.00' }}</div>
              <div class="revenue-subtext">{{ getRevenueSubtext(revenueData.alipayRevenue) }}</div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="revenue-card">
            <div class="revenue-item">
              <div class="trend-badge" :class="getTrendClass(revenueData.cashRevenue, compareData.yesterday?.cashRevenue)">
                {{ getTrendSymbol(revenueData.cashRevenue, compareData.yesterday?.cashRevenue) }}
              </div>
              <div class="revenue-label">现金</div>
              <div class="revenue-value cash">¥{{ revenueData.cashRevenue?.toFixed(2) || '0.00' }}</div>
              <div class="revenue-subtext">{{ getRevenueSubtext(revenueData.cashRevenue) }}</div>
            </div>
          </el-card>
        </el-col>
      </el-row>
      
      <!-- 订单统计 -->
      <el-card class="section-card" v-if="revenueData">
        <template #header>
          <span>订单统计</span>
        </template>
        <div class="order-stats">
          <div class="stat-item">
            <span class="stat-label">订单数量：</span>
            <span class="stat-value">{{ revenueData.orderCount || 0 }} 单</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">平均订单金额：</span>
            <span class="stat-value">
              ¥{{ revenueData.orderCount > 0 ? (revenueData.totalRevenue / revenueData.orderCount).toFixed(2) : '0.00' }}
            </span>
          </div>
        </div>
      </el-card>
      
      <!-- 支付方式占比（简单展示） -->
      <el-card class="section-card" v-if="revenueData && revenueData.totalRevenue > 0">
        <template #header>
          <span>支付方式占比</span>
        </template>
        <div class="payment-ratio">
          <div class="ratio-item">
            <div class="ratio-label">微信支付</div>
            <el-progress
              :percentage="getPaymentPercentage(revenueData.wechatRevenue)"
              :color="'#67c23a'"
            />
            <div class="ratio-value">
              {{ getPaymentPercentage(revenueData.wechatRevenue) }}%
            </div>
          </div>
          <div class="ratio-item">
            <div class="ratio-label">支付宝</div>
            <el-progress
              :percentage="getPaymentPercentage(revenueData.alipayRevenue)"
              :color="'#409eff'"
            />
            <div class="ratio-value">
              {{ getPaymentPercentage(revenueData.alipayRevenue) }}%
            </div>
          </div>
          <div class="ratio-item">
            <div class="ratio-label">现金</div>
            <el-progress
              :percentage="getPaymentPercentage(revenueData.cashRevenue)"
              :color="'#e6a23c'"
            />
            <div class="ratio-value">
              {{ getPaymentPercentage(revenueData.cashRevenue) }}%
            </div>
          </div>
        </div>
      </el-card>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { financeApi } from '@/api/finance'
import dayjs from 'dayjs'
import PageHeader from '@/components/PageHeader.vue'

// 数据
const revenueData = ref(null)
const compareData = ref({
  yesterday: null,
  lastWeek: null,
})
const loading = ref(false)

const searchForm = reactive({
  date: dayjs().format('YYYY-MM-DD'), // 默认今天
})

// 加载收入统计
async function loadRevenue() {
  if (!searchForm.date) {
    ElMessage.warning('请选择查询日期')
    return
  }
  
  loading.value = true
  try {
    const date = dayjs(searchForm.date)
    const yesterday = date.subtract(1, 'day').format('YYYY-MM-DD')
    const lastWeek = date.subtract(7, 'day').format('YYYY-MM-DD')
    const [todayRes, yesterdayRes, lastWeekRes] = await Promise.allSettled([
      financeApi.getRevenue(searchForm.date),
      financeApi.getRevenue(yesterday),
      financeApi.getRevenue(lastWeek),
    ])

    if (todayRes.status === 'fulfilled') {
      revenueData.value = todayRes.value.data
    } else {
      throw todayRes.reason
    }

    compareData.value = {
      yesterday: yesterdayRes.status === 'fulfilled' ? yesterdayRes.value.data : null,
      lastWeek: lastWeekRes.status === 'fulfilled' ? lastWeekRes.value.data : null,
    }
  } catch (error) {
    console.error('加载收入统计失败:', error)
    ElMessage.error('加载收入统计失败')
  } finally {
    loading.value = false
  }
}

function getTrendPercent(current, previous) {
  const c = Number(current || 0)
  const p = Number(previous || 0)
  if (!p) return null
  return ((c - p) / p) * 100
}

function formatTrendText(percent) {
  if (percent === null || Number.isNaN(percent)) return '--'
  const sign = percent > 0 ? '+' : ''
  return `${sign}${percent.toFixed(1)}%`
}

function getTrendClass(current, previous) {
  const p = getTrendPercent(current, previous)
  if (p === null) return 'trend-neutral'
  if (p > 3) return 'trend-up'
  if (p < -3) return 'trend-down'
  return 'trend-neutral'
}

function getTrendSymbol(current, previous) {
  const p = getTrendPercent(current, previous)
  if (p === null) return '·'
  if (p > 3) return '↑'
  if (p < -3) return '↓'
  return '→'
}

function getRevenueSubtext(value) {
  return Number(value || 0) > 0 ? '较昨日对比见右上角' : '暂无收入数据'
}

function getTrendTextClass(percent) {
  if (percent === null || Number.isNaN(percent)) return 'trend-text-neutral'
  if (percent > 3) return 'trend-text-up'
  if (percent < -3) return 'trend-text-down'
  return 'trend-text-neutral'
}

function getPaymentPercentage(amount) {
  const total = Number(revenueData.value?.totalRevenue || 0)
  if (!total) return 0
  return Number(((Number(amount || 0) / total) * 100).toFixed(1))
}

// 日期变化
function handleDateChange() {
  if (searchForm.date) {
    loadRevenue()
  }
}

// 查询
function handleSearch() {
  loadRevenue()
}

// 今天
function handleToday() {
  searchForm.date = dayjs().format('YYYY-MM-DD')
  loadRevenue()
}

onMounted(() => {
  loadRevenue()
})
</script>

<style scoped>
.revenue-page {
  padding: 0;
}

.search-form {
  margin-bottom: 20px;
}

.date-summary {
  margin: 4px 2px 16px;
  display: flex;
  gap: 16px;
  font-size: 12px;
  color: #909399;
}

.trend-text-up {
  color: #67c23a;
}

.trend-text-down {
  color: #f56c6c;
}

.trend-text-neutral {
  color: #909399;
}

.search-toolbar {
  padding: 8px 10px 2px;
  background: #fafbfc;
  border: 1px solid #ebeef5;
  border-radius: 10px;
}

.refresh-btn,
.search-btn,
.today-btn {
  min-width: 84px;
  height: 32px;
  border-radius: 8px;
  font-weight: 600;
}

.today-btn {
  border-color: #dcdfe6;
  color: #606266;
}

.revenue-card {
  text-align: center;
  border-radius: 10px;
}

.total-card {
  border: 1px solid rgba(212, 175, 55, 0.35);
  box-shadow: 0 8px 20px rgba(212, 175, 55, 0.08);
}

.revenue-item {
  padding: 10px 0;
  position: relative;
}

.revenue-label {
  font-size: 14px;
  color: #909399;
  margin-bottom: 10px;
}

.revenue-value {
  font-size: 24px;
  font-weight: bold;
  transition: all 0.3s ease;
}

.revenue-subtext {
  margin-top: 8px;
  font-size: 11px;
  color: #909399;
}

.trend-badge {
  position: absolute;
  right: 0;
  top: 0;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
}

.trend-up {
  color: #67c23a;
  background: rgba(103, 194, 58, 0.12);
}

.trend-down {
  color: #f56c6c;
  background: rgba(245, 108, 108, 0.12);
}

.trend-neutral {
  color: #909399;
  background: rgba(144, 147, 153, 0.12);
}

.revenue-value.total {
  color: #f56c6c;
}

.revenue-value.wechat {
  color: #67c23a;
}

.revenue-value.alipay {
  color: #409eff;
}

.revenue-value.cash {
  color: #e6a23c;
}

.order-stats {
  display: flex;
  gap: 30px;
}

.stat-item {
  display: flex;
  align-items: center;
}

.stat-label {
  font-size: 14px;
  color: #606266;
  margin-right: 10px;
}

.stat-value {
  font-size: 18px;
  font-weight: bold;
  color: #303133;
}

.payment-ratio {
  display: flex;
  flex-direction: column;
  gap: 20px;
  margin-top: 8px;
}

.ratio-item {
  display: flex;
  align-items: center;
  gap: 15px;
}

.ratio-label {
  width: 100px;
  font-size: 14px;
  color: #606266;
}

.ratio-item :deep(.el-progress) {
  flex: 1;
}

.ratio-value {
  width: 60px;
  text-align: right;
  font-size: 14px;
  font-weight: bold;
  color: #303133;
}

.section-card {
  margin-top: 20px;
}
</style>
