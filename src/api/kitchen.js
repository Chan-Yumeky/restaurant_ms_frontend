import request from '@/utils/request'

// 后厨服务
export const kitchenApi = {
  // 查询后厨批次列表（推荐）
  getTicketList(params = {}) {
    return request({
      url: '/kitchen/ticket/list',
      method: 'get',
      params,
    })
  },

  // 开始制作批次（ticket）
  startTicket(ticketId) {
    return request({
      url: `/kitchen/ticket/${ticketId}/start`,
      method: 'post',
    })
  },

  // 完成出菜批次（ticket）
  completeTicket(ticketId) {
    return request({
      url: `/kitchen/ticket/${ticketId}/complete`,
      method: 'post',
    })
  },

  // 查询批次操作日志（责任追溯）
  getTicketActions(ticketId) {
    return request({
      url: `/kitchen/ticket/${ticketId}/actions`,
      method: 'get',
    })
  },

  // 查询订单列表
  getOrderList(params) {
    return request({
      url: '/kitchen/order/list',
      method: 'get',
      params,
    })
  },
  
  // 查询订单详情
  getOrderDetail(orderId) {
    return request({
      url: `/kitchen/order/${orderId}`,
      method: 'get',
    })
  },
  
  // 开始制作
  startOrder(orderId) {
    return request({
      url: `/kitchen/order/${orderId}/start`,
      method: 'post',
    })
  },
  
  // 完成出菜
  completeOrder(orderId) {
    return request({
      url: `/kitchen/order/${orderId}/complete`,
      method: 'post',
    })
  },
}
