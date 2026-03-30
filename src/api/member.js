import request from '@/utils/request'

// 会员管理
export const memberApi = {
  // 注册会员
  register(data) {
    const formData = new URLSearchParams()
    if (data.phone) formData.append('phone', data.phone)
    if (data.name) formData.append('name', data.name)
    if (data.birthday) formData.append('birthday', data.birthday)
    
    return request({
      url: '/member/register',
      method: 'post',
      data: formData,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    })
  },
  
  // 根据手机号查询会员
  getMemberByPhone(phone) {
    return request({
      url: `/member/phone/${phone}`,
      method: 'get',
    })
  },
  
  // 根据ID查询会员
  getMemberById(id) {
    return request({
      url: `/member/${id}`,
      method: 'get',
    })
  },
  
  // 查询所有会员
  getMemberList() {
    return request({
      url: '/member/list',
      method: 'get',
    })
  },
  
  // 增加积分
  addPoints(id, points) {
    const formData = new URLSearchParams()
    formData.append('points', points)
    
    return request({
      url: `/member/${id}/points`,
      method: 'post',
      data: formData,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    })
  },
}

// 优惠券管理
export const couponApi = {
  // 查询会员的优惠券列表
  getMemberCoupons(memberId, params) {
    return request({
      url: `/member/coupon/member/${memberId}`,
      method: 'get',
      params,
    })
  },
  
  // 使用优惠券
  useCoupon(couponId, orderId) {
    const formData = new URLSearchParams()
    formData.append('orderId', orderId)
    
    return request({
      url: `/member/coupon/${couponId}/use`,
      method: 'post',
      data: formData,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    })
  },
  
  // 查询所有活跃的库存联动特价券
  getActiveStockCoupons() {
    return request({
      url: '/member/coupon/stock/active',
      method: 'get',
    })
  },
  
  // 手动创建优惠券
  createCoupon(data) {
    const formData = new URLSearchParams()
    if (data.memberId) formData.append('memberId', data.memberId)
    formData.append('type', data.type)
    formData.append('name', data.name)
    if (data.amount) formData.append('amount', data.amount)
    if (data.discount) formData.append('discount', data.discount)
    if (data.minAmount) formData.append('minAmount', data.minAmount)
    formData.append('expireDate', data.expireDate)
    
    return request({
      url: '/member/coupon/create',
      method: 'post',
      data: formData,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    })
  },
}
