<template>
  <div class="dashboard">
    <PageHeader
      title="运营总览仪表盘"
      subtitle="从桌位、订单、会员三个维度快速掌握当日经营情况"
      tag="概览"
    />
    <!-- 第一行：核心指标 -->
    <el-row :gutter="20" class="stats-row">
      <el-col :span="6" v-for="stat in primaryStats" :key="stat.title">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-header">
            <div class="stat-title-row">
              <span class="stat-label">{{ stat.title }}</span>
              <span v-if="stat.unit" class="stat-unit">{{ stat.unit }}</span>
              <el-tooltip
                :content="stat.tooltip"
                placement="top"
                effect="dark"
              >
                <el-icon class="info-icon"><QuestionFilled /></el-icon>
              </el-tooltip>
            </div>
            <div
              class="trend-badge"
              :class="{
                'trend-positive': stat.change !== undefined && stat.change > 5,
                'trend-neutral': stat.change === undefined || (stat.change <= 5 && stat.change >= -5),
                'trend-negative': stat.change !== undefined && stat.change < -5
              }"
            ></div>
          </div>
          <div class="stat-main">
            <div class="stat-value">{{ formatValue(stat.value, stat.type) }}</div>
            <div class="stat-subtext">{{ stat.subtitle || '当前区间统计值' }}</div>
          </div>
          <div
            class="stat-trend"
            v-if="stat.change !== undefined"
          >
            <span class="trend-label">较上一区间</span>
            <span
              class="trend-value"
              :class="stat.change >= 0 ? 'trend-up' : 'trend-down'"
            >
              {{ Math.abs(stat.change).toFixed(2) }}%
              <el-icon class="trend-icon">
                <component :is="stat.change >= 0 ? 'ArrowUp' : 'ArrowDown'" />
              </el-icon>
            </span>
          </div>
        </el-card>
      </el-col>
    </el-row>
    
    <!-- 第二行：会员和收入相关指标 -->
    <el-row :gutter="20" class="stats-row" style="margin-top: 20px;">
      <el-col :span="6" v-for="stat in memberStats" :key="stat.title">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-header">
            <div class="stat-title-row">
              <span class="stat-label">{{ stat.title }}</span>
              <span v-if="stat.unit" class="stat-unit">{{ stat.unit }}</span>
              <el-tooltip
                :content="stat.tooltip"
                placement="top"
                effect="dark"
              >
                <el-icon class="info-icon"><QuestionFilled /></el-icon>
              </el-tooltip>
            </div>
            <div
              class="trend-badge"
              :class="{
                'trend-positive': stat.change !== undefined && stat.change > 5,
                'trend-neutral': stat.change === undefined || (stat.change <= 5 && stat.change >= -5),
                'trend-negative': stat.change !== undefined && stat.change < -5
              }"
            ></div>
          </div>
          <div class="stat-main">
            <div class="stat-value">{{ formatValue(stat.value, stat.type) }}</div>
            <div class="stat-subtext">{{ stat.subtitle || '今日累计' }}</div>
          </div>
          <div class="stat-trend" v-if="stat.change !== undefined">
            <span class="trend-label">较上一区间</span>
            <span
              class="trend-value"
              :class="stat.change >= 0 ? 'trend-up' : 'trend-down'"
            >
              {{ Math.abs(stat.change).toFixed(2) }}%
              <el-icon class="trend-icon">
                <component :is="stat.change >= 0 ? 'ArrowUp' : 'ArrowDown'" />
              </el-icon>
            </span>
          </div>
        </el-card>
      </el-col>
    </el-row>
    
    <!-- 图表区域：参考落地产品布局 -->
    <el-row :gutter="20" style="margin-top: 20px;">
      <!-- 账单金额分析（堆叠面积图） -->
      <el-col :span="12">
        <el-card class="chart-card" shadow="hover">
          <template #header>
            <div class="chart-header">
              <div class="chart-header-left">
                <span class="chart-title">账单金额分析</span>
                <span class="chart-subtitle">近 7 日会员与非会员账单金额走势</span>
              </div>
              <div class="chart-header-right">
                <span class="chart-range-tag">最近 7 天</span>
              </div>
            </div>
          </template>
          <div class="chart-body">
            <LineChart
              :width="'100%'"
              :height="'280px'"
              :option="billAmountChartOption"
            />
          </div>
        </el-card>
      </el-col>
      
      <!-- 消费笔数分析（堆叠面积图） -->
      <el-col :span="12">
        <el-card class="chart-card" shadow="hover">
          <template #header>
            <div class="chart-header">
              <div class="chart-header-left">
                <span class="chart-title">消费笔数分析</span>
                <span class="chart-subtitle">近 7 日会员与非会员消费笔数走势</span>
              </div>
              <div class="chart-header-right">
                <span class="chart-range-tag">最近 7 天</span>
              </div>
            </div>
          </template>
          <LineChart
            :width="'100%'"
            :height="'300px'"
            :option="orderCountChartOption"
          />
        </el-card>
      </el-col>
    </el-row>
    
    <el-row :gutter="20" style="margin-top: 20px;">
      <!-- 客单价分析（折线图） -->
      <el-col :span="12">
        <el-card class="chart-card" shadow="hover">
          <template #header>
            <div class="chart-header">
              <div class="chart-header-left">
                <span class="chart-title">客单价分析</span>
                <span class="chart-subtitle">近 7 日会员与非会员客单价走势</span>
              </div>
              <div class="chart-header-right">
                <span class="chart-range-tag">最近 7 天</span>
              </div>
            </div>
          </template>
          <LineChart
            :width="'100%'"
            :height="'300px'"
            :option="avgPriceChartOption"
          />
        </el-card>
      </el-col>
      
      <!-- 新增会员分析（折线图） -->
      <el-col :span="12">
        <el-card class="chart-card" shadow="hover">
          <template #header>
            <div class="chart-header">
              <div class="chart-header-left">
                <span class="chart-title">新增会员分析</span>
                <span class="chart-subtitle">近 7 日每日新增会员数量</span>
              </div>
              <div class="chart-header-right">
                <span class="chart-range-tag">最近 7 天</span>
              </div>
            </div>
          </template>
          <LineChart
            :width="'100%'"
            :height="'300px'"
            :option="newMemberChartOption"
          />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { dashboardApi, orderApi } from '@/api/operation'
import { memberApi } from '@/api/member'
import { ElMessage } from 'element-plus'
import { QuestionFilled, ArrowUp, ArrowDown } from '@element-plus/icons-vue'
import LineChart from '@/components/Charts/LineChart.vue'
import PageHeader from '@/components/PageHeader.vue'
import dayjs from 'dayjs'
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()

// 第一行：核心指标
const primaryStats = ref([
  { 
    title: '总桌数', 
    value: 0, 
    unit: '(张)',
    subtitle: '门店当前配置的桌位总数量',
    type: 'number',
    change: undefined,
    tooltip: '统计时间段内，系统中所有桌位的总数。'
  },
  { 
    title: '空闲桌位', 
    value: 0, 
    unit: '(张)',
    subtitle: '当前处于空闲状态的桌位',
    type: 'number',
    change: undefined,
    tooltip: '统计时间段内，当前处于空闲状态的桌位数量。'
  },
  { 
    title: '今日订单', 
    value: 0, 
    unit: '(单)',
    subtitle: '今日已完成或已支付的订单数',
    type: 'number',
    change: undefined,
    tooltip: '统计时间段内，今日完成的订单总数。'
  },
  { 
    title: '今日收入', 
    value: 0, 
    unit: '(元)',
    subtitle: '今日已结账订单的总金额',
    type: 'currency',
    change: undefined,
    tooltip: '统计时间段内，今日所有订单的总收入金额。'
  },
])

// 第二行：会员和收入相关指标
const memberStats = ref([
  { 
    title: '新增会员数', 
    value: 0, 
    unit: '(人)',
    subtitle: '今日新注册会员人数',
    type: 'number',
    change: undefined,
    tooltip: '统计时间段内，今日新注册的会员数量。'
  },
  { 
    title: '会员账单金额', 
    value: 0, 
    unit: '(元)',
    subtitle: '今日会员订单总金额',
    type: 'currency',
    change: undefined,
    tooltip: '统计时间段内，今日会员订单的总金额。'
  },
  { 
    title: '非会员账单金额', 
    value: 0, 
    unit: '(元)',
    subtitle: '今日非会员订单总金额',
    type: 'currency',
    change: undefined,
    tooltip: '统计时间段内，今日非会员订单的总金额。'
  },
  { 
    title: '会员消费笔数', 
    value: 0, 
    unit: '(笔)',
    subtitle: '今日会员完成订单数量',
    type: 'number',
    change: undefined,
    tooltip: '统计时间段内，今日会员完成的订单数量。'
  },
])

// 格式化数值显示
function formatValue(value, type) {
  if (type === 'currency') {
    return typeof value === 'number' ? `¥${value.toFixed(2)}` : value
  }
  if (type === 'percentage') {
    return typeof value === 'number' ? `${value.toFixed(1)}%` : value
  }
  return typeof value === 'number' ? value.toLocaleString() : value
}

// 检查是否有订单管理权限
const hasOrderPermission = computed(() => {
  const userRole = userStore.getUserRole()
  // 订单列表接口需要 FLOOR_MANAGER、STORE_MANAGER、BOSS 或 FINANCE_MANAGER 权限
  // 财务主管需要对账，需要查看订单信息
  // 后厨主管有专门的后厨订单接口，不需要运营订单接口
  return ['FLOOR_MANAGER', 'STORE_MANAGER', 'BOSS', 'FINANCE_MANAGER'].includes(userRole)
})

// 检查是否是后厨主管
const isKitchenManager = computed(() => {
  return userStore.getUserRole() === 'KITCHEN_MANAGER'
})

onMounted(async () => {
  try {
    // 传递用户角色，让 dashboardApi 根据权限决定是否加载订单数据
    const userRole = userStore.getUserRole()
    const response = await dashboardApi.getDashboardData(userRole)
    const data = response.data
    
    if (data) {
      // 更新第一行核心指标
      primaryStats.value[0].value = data.totalTables || 0
      primaryStats.value[1].value = data.freeTables || 0
      primaryStats.value[2].value = data.todayOrders || 0
      primaryStats.value[3].value = data.todayRevenue || 0
      
      // 获取今日订单数据（用于计算会员相关指标）
      const today = new Date().toISOString().split('T')[0]
      let todayOrders = []
      let memberPhones = new Set() // 用于存储会员手机号
      
      // 获取所有会员（用于判断订单是否为会员订单）
      try {
        const membersResponse = await memberApi.getMemberList()
        const members = membersResponse.data || []
        // 构建会员手机号集合
        members.forEach(member => {
          if (member.phone) {
            memberPhones.add(member.phone)
          }
        })
      } catch (error) {
        console.warn('获取会员列表失败:', error)
      }
      
      // 只有有订单权限的用户才加载订单相关数据
      if (hasOrderPermission.value) {
        try {
          // 获取今日订单
          const ordersResponse = await orderApi.getOrderList({
            startDate: today,
            endDate: today,
          })
          todayOrders = ordersResponse.data || []
          
          // 计算会员相关指标
          const memberOrders = todayOrders.filter(order => 
            order.customerPhone && memberPhones.has(order.customerPhone)
          )
          const nonMemberOrders = todayOrders.filter(order => 
            !order.customerPhone || !memberPhones.has(order.customerPhone)
          )
          
          // 会员账单金额（已支付的会员订单）
          const memberRevenue = memberOrders
            .filter(order => order.status === 'PAID' || order.status === 'COMPLETED')
            .reduce((sum, order) => sum + (order.totalAmount || 0), 0)
          
          // 非会员账单金额（已支付的非会员订单）
          const nonMemberRevenue = nonMemberOrders
            .filter(order => order.status === 'PAID' || order.status === 'COMPLETED')
            .reduce((sum, order) => sum + (order.totalAmount || 0), 0)
          
          // 更新第二行会员相关指标
          memberStats.value[1].value = memberRevenue
          memberStats.value[2].value = nonMemberRevenue
          memberStats.value[3].value = memberOrders.length
          
          // 加载图表数据
          await loadChartData(today, todayOrders, memberPhones)
        } catch (error) {
          // 403 错误不显示警告，因为可能是权限问题
          if (error.response?.status !== 403) {
            console.warn('获取订单数据失败:', error)
          }
        }
      } else {
        // 没有订单权限的用户，只显示基础数据
        memberStats.value[1].value = 0
        memberStats.value[2].value = 0
        memberStats.value[3].value = 0
      }
      
      // 统计今日新增会员数（所有角色都可以访问）
      try {
        const membersResponse = await memberApi.getMemberList()
        const members = membersResponse.data || []
        const todayStart = new Date(today + 'T00:00:00')
        const todayEnd = new Date(today + 'T23:59:59')
        
        const newMembers = members.filter(member => {
          if (!member.createdAt) return false
          const createdAt = new Date(member.createdAt)
          return createdAt >= todayStart && createdAt <= todayEnd
        })
        
        memberStats.value[0].value = newMembers.length
      } catch (error) {
        console.warn('统计新增会员数失败:', error)
      }
      
      // TODO: 后续可以从API获取环比数据
      // 示例：primaryStats.value[0].change = 5.23 // 表示增长5.23%
    }
  } catch (error) {
    console.error('获取仪表盘数据失败:', error)
    ElMessage.warning('获取数据失败，请稍后重试')
  }
})

// 图表数据
const chartData = ref({
  dates: [],
  memberRevenue: [],
  nonMemberRevenue: [],
  memberOrders: [],
  nonMemberOrders: [],
  memberAvgPrice: [],
  nonMemberAvgPrice: [],
  newMembers: []
})

// 加载图表数据（最近7天）
async function loadChartData(today, todayOrders, memberPhones) {
  // 如果没有订单权限，不加载图表数据
  if (!hasOrderPermission.value) {
    return
  }
  
  try {
    // 生成最近7天的日期
    const dates = []
    for (let i = 6; i >= 0; i--) {
      const date = dayjs(today).subtract(i, 'day').format('YYYY-MM-DD')
      dates.push(date)
    }
    chartData.value.dates = dates.map(d => dayjs(d).format('MM-DD'))
    
    // 获取最近7天的订单数据
    const startDate = dates[0]
    const endDate = dates[dates.length - 1]
    
    const ordersResponse = await orderApi.getOrderList({
      startDate,
      endDate,
    })
    const allOrders = ordersResponse.data || []
    
    // 按日期分组统计
    const dailyStats = dates.map(date => {
      const dayOrders = allOrders.filter(order => {
        const orderDate = dayjs(order.createdAt).format('YYYY-MM-DD')
        return orderDate === date
      })
      
      const memberOrders = dayOrders.filter(order => 
        order.customerPhone && memberPhones.has(order.customerPhone)
      )
      const nonMemberOrders = dayOrders.filter(order => 
        !order.customerPhone || !memberPhones.has(order.customerPhone)
      )
      
      const paidMemberOrders = memberOrders.filter(o => 
        o.status === 'PAID' || o.status === 'COMPLETED'
      )
      const paidNonMemberOrders = nonMemberOrders.filter(o => 
        o.status === 'PAID' || o.status === 'COMPLETED'
      )
      
      const memberRevenue = paidMemberOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0)
      const nonMemberRevenue = paidNonMemberOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0)
      
      const memberAvgPrice = paidMemberOrders.length > 0 
        ? memberRevenue / paidMemberOrders.length 
        : 0
      const nonMemberAvgPrice = paidNonMemberOrders.length > 0 
        ? nonMemberRevenue / paidNonMemberOrders.length 
        : 0
      
      return {
        memberRevenue,
        nonMemberRevenue,
        memberOrders: paidMemberOrders.length,
        nonMemberOrders: paidNonMemberOrders.length,
        memberAvgPrice,
        nonMemberAvgPrice
      }
    })
    
    chartData.value.memberRevenue = dailyStats.map(s => s.memberRevenue)
    chartData.value.nonMemberRevenue = dailyStats.map(s => s.nonMemberRevenue)
    chartData.value.memberOrders = dailyStats.map(s => s.memberOrders)
    chartData.value.nonMemberOrders = dailyStats.map(s => s.nonMemberOrders)
    chartData.value.memberAvgPrice = dailyStats.map(s => s.memberAvgPrice)
    chartData.value.nonMemberAvgPrice = dailyStats.map(s => s.nonMemberAvgPrice)
    
    // 获取最近7天的新增会员数
    try {
      const membersResponse = await memberApi.getMemberList()
      const members = membersResponse.data || []
      
      chartData.value.newMembers = dates.map(date => {
        const dateStart = new Date(date + 'T00:00:00')
        const dateEnd = new Date(date + 'T23:59:59')
        return members.filter(member => {
          if (!member.createdAt) return false
          const createdAt = new Date(member.createdAt)
          return createdAt >= dateStart && createdAt <= dateEnd
        }).length
      })
    } catch (error) {
      console.warn('获取会员数据失败:', error)
      chartData.value.newMembers = dates.map(() => 0)
    }
  } catch (error) {
    // 403 错误不显示警告，因为可能是权限问题
    if (error.response?.status !== 403) {
      console.warn('加载图表数据失败:', error)
    }
  }
}

// 账单金额分析图表配置（堆叠面积图）
const billAmountChartOption = computed(() => {
  const maxValue = Math.max(
    ...chartData.value.memberRevenue,
    ...chartData.value.nonMemberRevenue,
    1 // 至少为 1，后面再统一放大
  )
  // 对齐落地产品的“金额”量级：按 2 万为粒度向上取整，最小上限 50000
  const base = 20000
  const yMax = Math.max(base * 2.5, Math.ceil(maxValue / base) * base)
  
  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { 
        type: 'cross',
        label: { backgroundColor: '#6a7985' }
      },
      formatter: (params) => {
        let result = `${params[0].axisValue}<br/>`
        params.forEach(item => {
          result += `${item.marker}${item.seriesName}: ¥${item.value.toFixed(2)}<br/>`
        })
        return result
      }
    },
    legend: {
      data: ['会员账单金额', '非会员账单金额'],
      bottom: 10,
      itemGap: 20,
      textStyle: { fontSize: 12 }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '15%',
      top: '10%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: chartData.value.dates,
      axisLine: { lineStyle: { color: '#e0e0e0' } },
      axisLabel: { color: '#666', fontSize: 11 }
    },
    yAxis: {
      type: 'value',
      min: 0,
      max: yMax,
      splitNumber: 5,
      axisLabel: {
        color: '#666',
        fontSize: 11,
        formatter: (value) => {
          if (value >= 10000) return `${(value / 10000).toFixed(1)}万`
          if (value >= 1000) return `${(value / 1000).toFixed(0)}k`
          return value
        }
      },
      axisLine: { lineStyle: { color: '#e0e0e0' } },
      splitLine: { 
        lineStyle: { 
          color: '#f0f0f0',
          type: 'dashed'
        }
      }
    },
    series: [
      {
        name: '会员账单金额',
        type: 'line',
        stack: 'Total',
        smooth: true,
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(84, 112, 198, 0.4)' },
              { offset: 1, color: 'rgba(84, 112, 198, 0.1)' }
            ]
          }
        },
        data: chartData.value.memberRevenue,
        itemStyle: { color: '#5470c6' },
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: { width: 2 }
      },
      {
        name: '非会员账单金额',
        type: 'line',
        stack: 'Total',
        smooth: true,
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(145, 204, 117, 0.4)' },
              { offset: 1, color: 'rgba(145, 204, 117, 0.1)' }
            ]
          }
        },
        data: chartData.value.nonMemberRevenue,
        itemStyle: { color: '#91cc75' },
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: { width: 2 }
      }
    ]
  }
})

// 消费笔数分析图表配置（堆叠面积图）
const orderCountChartOption = computed(() => {
  const maxValue = Math.max(
    ...chartData.value.memberOrders,
    ...chartData.value.nonMemberOrders,
    20 // 对于大型酒楼，默认笔数范围略放大
  )
  const yMax = Math.ceil(maxValue / 10) * 10 || 50 // 向上取整到十位
  
  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { 
        type: 'cross',
        label: { backgroundColor: '#6a7985' }
      },
      formatter: (params) => {
        let result = `${params[0].axisValue}<br/>`
        params.forEach(item => {
          result += `${item.marker}${item.seriesName}: ${item.value}笔<br/>`
        })
        return result
      }
    },
    legend: {
      data: ['会员消费笔数', '非会员消费笔数'],
      bottom: 10,
      itemGap: 20,
      textStyle: { fontSize: 12 }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '15%',
      top: '10%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: chartData.value.dates,
      axisLine: { lineStyle: { color: '#e0e0e0' } },
      axisLabel: { color: '#666', fontSize: 11 }
    },
    yAxis: {
      type: 'value',
      min: 0,
      max: yMax,
      splitNumber: 5,
      axisLabel: {
        color: '#666',
        fontSize: 11
      },
      axisLine: { lineStyle: { color: '#e0e0e0' } },
      splitLine: { 
        lineStyle: { 
          color: '#f0f0f0',
          type: 'dashed'
        }
      }
    },
    series: [
      {
        name: '会员消费笔数',
        type: 'line',
        stack: 'Total',
        smooth: true,
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(84, 112, 198, 0.4)' },
              { offset: 1, color: 'rgba(84, 112, 198, 0.1)' }
            ]
          }
        },
        data: chartData.value.memberOrders,
        itemStyle: { color: '#5470c6' },
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: { width: 2 }
      },
      {
        name: '非会员消费笔数',
        type: 'line',
        stack: 'Total',
        smooth: true,
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(145, 204, 117, 0.4)' },
              { offset: 1, color: 'rgba(145, 204, 117, 0.1)' }
            ]
          }
        },
        data: chartData.value.nonMemberOrders,
        itemStyle: { color: '#91cc75' },
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: { width: 2 }
      }
    ]
  }
})

// 客单价分析图表配置（折线图）
const avgPriceChartOption = computed(() => {
  const maxValue = Math.max(
    ...chartData.value.memberAvgPrice,
    ...chartData.value.nonMemberAvgPrice,
    200 // 对于大型酒楼，客单价默认范围适当放大
  )
  const yMax = Math.ceil(maxValue / 50) * 50 || 1000 // 向上取整到50
  
  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { 
        type: 'cross',
        label: { backgroundColor: '#6a7985' }
      },
      formatter: (params) => {
        let result = `${params[0].axisValue}<br/>`
        params.forEach(item => {
          result += `${item.marker}${item.seriesName}: ¥${item.value.toFixed(2)}<br/>`
        })
        return result
      }
    },
    legend: {
      data: ['会员客单价', '非会员客单价'],
      bottom: 10,
      itemGap: 20,
      textStyle: { fontSize: 12 }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '15%',
      top: '10%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: chartData.value.dates,
      axisLine: { lineStyle: { color: '#e0e0e0' } },
      axisLabel: { color: '#666', fontSize: 11 }
    },
    yAxis: {
      type: 'value',
      min: 0,
      max: yMax,
      splitNumber: 5,
      axisLabel: {
        color: '#666',
        fontSize: 11,
        formatter: (value) => `¥${value}`
      },
      axisLine: { lineStyle: { color: '#e0e0e0' } },
      splitLine: { 
        lineStyle: { 
          color: '#f0f0f0',
          type: 'dashed'
        }
      }
    },
    series: [
      {
        name: '会员客单价',
        type: 'line',
        data: chartData.value.memberAvgPrice,
        itemStyle: { color: '#3b82f6' },
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: { width: 2 },
        smooth: true
      },
      {
        name: '非会员客单价',
        type: 'line',
        data: chartData.value.nonMemberAvgPrice,
        itemStyle: { color: '#06b6d4' },
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: { width: 2 },
        smooth: true
      }
    ]
  }
})

// 新增会员分析图表配置（折线图）
const newMemberChartOption = computed(() => {
  const maxValue = Math.max(...chartData.value.newMembers, 1)
  // 参考截图：人数级别在几百左右，上限按 50 为粒度向上取整，最小上限 100
  const base = 50
  const yMax = Math.max(100, Math.ceil(maxValue / base) * base)
  
  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { 
        type: 'cross',
        label: { backgroundColor: '#6a7985' }
      },
      formatter: (params) => {
        const item = params[0]
        return `${item.axisValue}<br/>${item.marker}${item.seriesName}: ${item.value}人`
      }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '10%',
      top: '10%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: chartData.value.dates,
      axisLine: { lineStyle: { color: '#e0e0e0' } },
      axisLabel: { color: '#666', fontSize: 11 }
    },
    yAxis: {
      type: 'value',
      name: '人数(人)',
      min: 0,
      max: yMax,
      splitNumber: 5,
      axisLabel: {
        color: '#666',
        fontSize: 11
      },
      nameTextStyle: {
        color: '#666',
        fontSize: 12
      },
      axisLine: { lineStyle: { color: '#e0e0e0' } },
      splitLine: { 
        lineStyle: { 
          color: '#f0f0f0',
          type: 'dashed'
        }
      }
    },
    series: [
      {
        name: '新增会员数',
        type: 'line',
        data: chartData.value.newMembers,
        itemStyle: { color: '#3b82f6' },
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: { width: 2 },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(84, 112, 198, 0.3)' },
              { offset: 1, color: 'rgba(84, 112, 198, 0.1)' }
            ]
          }
        },
        smooth: true
      }
    ]
  }
})
</script>

<style scoped>
.dashboard {
  padding: 0;
}

.stats-row {
  margin-bottom: 0;
}

.stat-card {
  margin-bottom: 20px;
  border-radius: 12px;
  border: 1px solid #e4e7ed;
  background: #ffffff;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.04);
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
}

.stat-card:hover {
  transform: translateY(-1px);
  box-shadow: 0 14px 28px rgba(0, 0, 0, 0.08);
  border-color: rgba(212, 175, 55, 0.7);
}

.stat-card :deep(.el-card__body) {
  padding: 20px;
}

.stat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.stat-title-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.stat-label {
  font-size: 14px;
  color: #606266;
  font-weight: 500;
}

.stat-unit {
  font-size: 12px;
  color: #a0a3aa;
}

.info-icon {
  font-size: 14px;
  color: #c0c4cc;
  cursor: pointer;
  transition: color 0.3s;
}

.info-icon:hover {
  color: #d4af37;
}

.trend-badge {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background-color: #dcdfe6;
}

.trend-positive {
  background-color: #67c23a;
}

.trend-neutral {
  background-color: #e6a23c;
}

.trend-negative {
  background-color: #f56c6c;
}

.stat-main {
  padding-top: 4px;
  padding-bottom: 6px;
  border-top: 1px dashed #f0f0f0;
}

.stat-value {
  font-size: 32px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 12px;
  line-height: 1.2;
  letter-spacing: -0.5px;
}

.stat-subtext {
  font-size: 12px;
  color: #a0a3aa;
}

.stat-trend {
  display: flex;
  align-items: center;
  font-size: 12px;
  margin-top: 8px;
}

.trend-label {
  color: #909399;
  margin-right: 6px;
}

.trend-value {
  display: inline-flex;
  align-items: center;
  font-weight: 500;
  font-size: 13px;
}

.trend-up {
  color: var(--trend-up);
}

.trend-down {
  color: var(--trend-down);
}

.trend-icon {
  font-size: 12px;
  margin-left: 4px;
}

.chart-card {
  border-radius: 12px;
  border: 1px solid #e4e7ed;
  background: #ffffff;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.04);
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
}

.chart-card:hover {
  transform: translateY(-1px);
  box-shadow: 0 14px 28px rgba(0, 0, 0, 0.08);
  border-color: rgba(212, 175, 55, 0.7);
}

.chart-card :deep(.el-card__header) {
  border-bottom: 1px solid #f0f0f0;
  padding: 16px 20px;
  font-weight: 500;
  color: #303133;
  font-size: 15px;
}

.chart-card :deep(.el-card__body) {
  padding: 20px;
}

.chart-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.chart-header-left {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.chart-title {
  font-size: 15px;
  font-weight: 500;
  color: #303133;
}

.chart-subtitle {
  font-size: 12px;
  color: #a0a3aa;
}

.chart-header-right {
  font-size: 11px;
  color: #909399;
}

.chart-range-tag {
  padding: 2px 8px;
  border-radius: 999px;
  background: #fdfaf3;
  border: 1px solid rgba(212, 175, 55, 0.5);
  color: #8c6b10;
}

.chart-body {
  display: flex;
  flex-direction: column;
}
</style>
