import request from '@/utils/request'

// 婚宴预订管理
export const bookingApi = {
  // 创建婚宴预订
  createBooking(data) {
    return request({
      url: '/banquet/booking/create',
      method: 'post',
      data,
    })
  },
  
  // 审批婚宴预订
  approveBooking(bookingId) {
    return request({
      url: `/banquet/booking/${bookingId}/approve`,
      method: 'post',
    })
  },
  
  // 拒绝婚宴预订
  rejectBooking(bookingId, reason) {
    return request({
      url: `/banquet/booking/${bookingId}/reject`,
      method: 'post',
      params: { reason },
    })
  },
  
  // 取消婚宴预订
  cancelBooking(bookingId) {
    return request({
      url: `/banquet/booking/${bookingId}/cancel`,
      method: 'post',
    })
  },
  
  // 查询婚宴预订列表
  getBookingList(params) {
    return request({
      url: '/banquet/booking/list',
      method: 'get',
      params,
    })
  },
}

// 婚宴订单管理
export const banquetOrderApi = {
  // 创建婚宴订单
  createOrder(data) {
    return request({
      url: '/banquet/order/create',
      method: 'post',
      data,
    })
  },
  
  // 支付定金
  payDeposit(orderId, paymentMethod = 'WECHAT') {
    return request({
      url: `/banquet/order/${orderId}/pay-deposit`,
      method: 'post',
      params: { paymentMethod },
    })
  },
  
  // 支付中期款
  payMiddle(orderId, paymentMethod = 'WECHAT') {
    return request({
      url: `/banquet/order/${orderId}/pay-middle`,
      method: 'post',
      params: { paymentMethod },
    })
  },
  
  // 标记婚宴完成
  markBanquetCompleted(orderId) {
    return request({
      url: `/banquet/order/${orderId}/mark-banquet-completed`,
      method: 'post',
    })
  },
  
  // 支付尾款
  payFinal(orderId, paymentMethod = 'WECHAT') {
    return request({
      url: `/banquet/order/${orderId}/pay-final`,
      method: 'post',
      params: { paymentMethod },
    })
  },
  
  // 标记订单完成
  markCompleted(orderId) {
    return request({
      url: `/banquet/order/${orderId}/mark-completed`,
      method: 'post',
    })
  },
  
  // 查询订单列表
  getOrderList(params) {
    return request({
      url: '/banquet/order/list',
      method: 'get',
      params,
    })
  },
  
  // 查询订单详情
  getOrderDetail(orderId) {
    return request({
      url: `/banquet/order/${orderId}`,
      method: 'get',
    })
  },
  
  // 管理员取消订单
  cancelOrder(orderId, reason) {
    return request({
      url: `/banquet/admin/order/${orderId}/cancel`,
      method: 'post',
      params: { reason },
    })
  },
}

// 散客预订管理
export const casualReserveApi = {
  // 创建散客预订
  createReserve(data) {
    return request({
      url: '/banquet/casual/reserve/create',
      method: 'post',
      data,
    })
  },
  
  // 审批散客预订
  approveReserve(reserveId, tableId) {
    return request({
      url: `/banquet/casual/reserve/${reserveId}/approve`,
      method: 'post',
      params: { tableId },
    })
  },
  
  // 拒绝散客预订
  rejectReserve(reserveId, reason) {
    return request({
      url: `/banquet/casual/reserve/${reserveId}/reject`,
      method: 'post',
      params: { reason },
    })
  },
  
  // 取消散客预订
  cancelReserve(reserveId, reason) {
    return request({
      url: `/banquet/casual/reserve/${reserveId}/cancel`,
      method: 'post',
      params: { reason },
    })
  },
  
  // 查询待审批的散客预订
  getPendingReserves() {
    return request({
      url: '/banquet/casual/reserve/pending',
      method: 'get',
    })
  },
  
  // 查询散客预订列表
  getReserveList(params) {
    return request({
      url: '/banquet/casual/reserve/list',
      method: 'get',
      params,
    })
  },
}
