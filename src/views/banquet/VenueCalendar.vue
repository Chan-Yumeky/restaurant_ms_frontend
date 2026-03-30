<template>
  <div class="venue-calendar-page">
    <PageHeader
      title="锁厅日历"
      subtitle="按场地查看当月婚宴预订与锁厅情况，点击卡片查看详情。"
      tag="Banquet"
    >
      <template #actions>
        <el-select v-model="selectedVenueId" placeholder="选择场地" clearable style="width: 200px;" @change="handleVenueChange">
          <el-option label="全部场地" value="" />
          <el-option
            v-for="venue in venues"
            :key="venue.id"
            :label="venue.name"
            :value="venue.id"
          />
        </el-select>
        <el-button @click="loadData">刷新</el-button>
      </template>
    </PageHeader>
    <el-card>
      
      <!-- 图例说明 -->
      <div class="legend">
        <el-tag type="success" size="small">已审批预订</el-tag>
        <el-tag type="warning" size="small">已锁厅（已付中期款）</el-tag>
        <el-tag type="info" size="small">今日</el-tag>
      </div>
      
      <!-- 日历视图 -->
      <el-calendar v-model="currentDate" class="venue-calendar">
        <template #date-cell="{ data }">
          <div class="calendar-cell">
            <div class="cell-date">{{ data.day.split('-').slice(2).join('-') }}</div>
            <div class="cell-events">
              <div
                v-for="event in getEventsForDate(data.day)"
                :key="event.id"
                :class="['event-item', `event-${event.type}`]"
                @click.stop="handleEventClick(event)"
              >
                <div class="event-venue">{{ event.venueName }}</div>
                <div class="event-time">{{ event.timeSlot }}</div>
                <div class="event-customer">{{ event.customerName }}</div>
              </div>
            </div>
          </div>
        </template>
      </el-calendar>
      
      <!-- 事件详情对话框 -->
      <el-dialog
        v-model="eventDialogVisible"
        :title="`${selectedEvent?.type === 'locked' ? '锁厅详情' : '预订详情'}`"
        width="600px"
        append-to-body
      >
        <el-descriptions :column="2" border v-if="selectedEvent">
          <el-descriptions-item label="类型">
            <el-tag :type="selectedEvent.type === 'locked' ? 'warning' : 'success'">
              {{ selectedEvent.type === 'locked' ? '已锁厅' : '已审批预订' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="场地">{{ selectedEvent.venueName }}</el-descriptions-item>
          <el-descriptions-item label="日期">{{ selectedEvent.date }}</el-descriptions-item>
          <el-descriptions-item label="时段">{{ getTimeSlotText(selectedEvent.timeSlot) }}</el-descriptions-item>
          <el-descriptions-item label="客户姓名">{{ selectedEvent.customerName }}</el-descriptions-item>
          <el-descriptions-item label="客户电话">{{ selectedEvent.customerPhone }}</el-descriptions-item>
          <el-descriptions-item label="宾客人数">{{ selectedEvent.guestCount }}人</el-descriptions-item>
          <el-descriptions-item label="订单号" v-if="selectedEvent.orderNo">
            {{ selectedEvent.orderNo }}
          </el-descriptions-item>
          <el-descriptions-item label="订单状态" v-if="selectedEvent.orderStatus">
            <el-tag :type="getOrderStatusTagType(selectedEvent.orderStatus)">
              {{ getOrderStatusText(selectedEvent.orderStatus) }}
            </el-tag>
          </el-descriptions-item>
        </el-descriptions>
        
        <template #footer>
          <el-button @click="eventDialogVisible = false">关闭</el-button>
        </template>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { bookingApi, banquetOrderApi } from '@/api/banquet'
import { venueApi } from '@/api/operation'
import dayjs from 'dayjs'
import PageHeader from '@/components/PageHeader.vue'

// 数据
const venues = ref([])
const bookings = ref([])
const orders = ref([])
const selectedVenueId = ref('')
const currentDate = ref(new Date())
const eventDialogVisible = ref(false)
const selectedEvent = ref(null)

// 加载场地列表
async function loadVenues() {
  try {
    const response = await venueApi.getVenueList()
    venues.value = response.data || []
  } catch (error) {
    console.error('加载场地列表失败:', error)
  }
}

// 加载预订数据
async function loadBookings() {
  try {
    // 获取当前月份的开始和结束日期
    const startDate = dayjs(currentDate.value).startOf('month').format('YYYY-MM-DD')
    const endDate = dayjs(currentDate.value).endOf('month').format('YYYY-MM-DD')
    
    const params = {
      startDate,
      endDate,
    }
    if (selectedVenueId.value) {
      params.venueId = selectedVenueId.value
    }
    
    const response = await bookingApi.getBookingList(params)
    bookings.value = (response.data || []).filter(b => b.status === 'APPROVED')
  } catch (error) {
    console.error('加载预订列表失败:', error)
    ElMessage.error('加载预订列表失败')
  }
}

// 加载订单数据（已支付中期款的订单表示已锁厅）
async function loadOrders() {
  try {
    // 获取当前月份的开始和结束日期
    const startDate = dayjs(currentDate.value).startOf('month').format('YYYY-MM-DD')
    const endDate = dayjs(currentDate.value).endOf('month').format('YYYY-MM-DD')
    
    const params = {
      status: 'MIDDLE_PAID', // 只查询已支付中期款的订单（已锁厅）
      startDate,
      endDate,
    }
    if (selectedVenueId.value) {
      // 注意：如果后端支持按场地筛选，可以添加此参数
      // params.venueId = selectedVenueId.value
    }
    
    const response = await banquetOrderApi.getOrderList(params)
    orders.value = response.data || []
  } catch (error) {
    console.error('加载订单列表失败:', error)
  }
}

// 获取指定日期的事件
function getEventsForDate(date) {
  const events = []
  
  // 添加已审批的预订
  bookings.value.forEach(booking => {
    if (booking.bookingDate === date) {
      const venue = venues.value.find(v => v.id === booking.venueId)
      events.push({
        id: `booking-${booking.id}`,
        type: 'approved',
        date: booking.bookingDate,
        timeSlot: booking.timeSlot,
        venueName: venue ? venue.name : '-',
        customerName: booking.customerName,
        customerPhone: booking.customerPhone,
        guestCount: booking.guestCount,
        bookingId: booking.id,
      })
    }
  })
  
  // 添加已锁厅的订单（已付中期款）
  orders.value.forEach(order => {
    if (order.bookingDate === date) {
      const venue = venues.value.find(v => v.id === order.venueId)
      events.push({
        id: `order-${order.id}`,
        type: 'locked',
        date: order.bookingDate,
        timeSlot: order.timeSlot,
        venueName: venue ? venue.name : (order.venueName || '-'),
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        guestCount: order.guestCount || 0,
        orderId: order.id,
        orderNo: order.orderNo,
        orderStatus: order.status,
      })
    }
  })
  
  return events
}

// 获取时段文本
function getTimeSlotText(timeSlot) {
  const timeSlotMap = {
    MORNING: '早宴',
    AFTERNOON: '午宴',
    EVENING: '晚宴',
  }
  return timeSlotMap[timeSlot] || timeSlot
}

// 获取订单状态文本
function getOrderStatusText(status) {
  const statusMap = {
    DEPOSIT_PENDING: '待付定金',
    DEPOSIT_PAID: '已付定金',
    MIDDLE_PAID: '已付中期款',
    BANQUET_COMPLETED: '婚宴已完成',
    FULL_PAID: '已付尾款',
    COMPLETED: '订单完成',
    CANCELLED: '已取消',
    EXPIRED: '已过期',
  }
  return statusMap[status] || status
}

// 获取订单状态标签类型
function getOrderStatusTagType(status) {
  const typeMap = {
    DEPOSIT_PENDING: 'warning',
    DEPOSIT_PAID: 'info',
    MIDDLE_PAID: 'warning',
    BANQUET_COMPLETED: 'success',
    FULL_PAID: 'success',
    COMPLETED: 'success',
    CANCELLED: 'danger',
    EXPIRED: 'info',
  }
  return typeMap[status] || ''
}

// 场地变化
function handleVenueChange() {
  loadData()
}

// 加载所有数据
async function loadData() {
  await Promise.all([
    loadBookings(),
    loadOrders(),
  ])
}

// 点击事件
function handleEventClick(event) {
  selectedEvent.value = event
  eventDialogVisible.value = true
}

onMounted(async () => {
  await loadVenues()
  await loadData()
})
</script>

<style scoped>
.venue-calendar-page {
  padding: 0;
}



.legend {
  margin-bottom: 20px;
  display: flex;
  gap: 15px;
  align-items: center;
  flex-wrap: wrap;
}

.legend-note {
  font-size: 12px;
  color: #909399;
  margin-left: 10px;
}

.venue-calendar {
  width: 100%;
}

:deep(.el-calendar__header) {
  padding: 20px;
}

:deep(.el-calendar-table) {
  border-collapse: separate;
  border-spacing: 8px;
}

:deep(.el-calendar-day) {
  padding: 0;
  height: 120px;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  position: relative;
}

.calendar-cell {
  height: 100%;
  padding: 8px;
  display: flex;
  flex-direction: column;
}

.cell-date {
  font-weight: bold;
  font-size: 14px;
  margin-bottom: 5px;
  color: #303133;
}

.cell-events {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.event-item {
  padding: 4px 6px;
  border-radius: 3px;
  font-size: 11px;
  cursor: pointer;
  transition: all 0.2s;
}

.event-item:hover {
  opacity: 0.8;
  transform: scale(1.02);
}

.event-approved {
  background-color: #f0f9ff;
  border-left: 3px solid #67c23a;
  color: #67c23a;
}

.event-locked {
  background-color: #fef0e6;
  border-left: 3px solid #e6a23c;
  color: #e6a23c;
}

.event-venue {
  font-weight: bold;
  margin-bottom: 2px;
}

.event-time {
  font-size: 10px;
  opacity: 0.8;
}

.event-customer {
  font-size: 10px;
  opacity: 0.7;
  margin-top: 2px;
}

/* 今日高亮 */
:deep(.el-calendar-day.is-selected) {
  background-color: #ecf5ff;
}

:deep(.el-calendar-day.is-selected .cell-date) {
  color: #409eff;
  font-weight: bold;
}
</style>
