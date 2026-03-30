import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useUserStore = defineStore('user', () => {
  // 状态
  const token = ref(localStorage.getItem('token') || '')
  const userInfo = ref(JSON.parse(localStorage.getItem('userInfo') || 'null'))
  
  // 登录
  function login(tokenValue, userInfoValue) {
    token.value = tokenValue
    userInfo.value = userInfoValue
    localStorage.setItem('token', tokenValue)
    localStorage.setItem('userInfo', JSON.stringify(userInfoValue))
  }
  
  // 登出
  function logout() {
    token.value = ''
    userInfo.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('userInfo')
  }
  
  // 检查是否已登录
  function isLoggedIn() {
    return !!token.value
  }
  
  // 获取用户角色
  function getUserRole() {
    return userInfo.value?.role || ''
  }
  
  // 检查是否有权限
  function hasPermission(requiredRoles) {
    if (!requiredRoles || requiredRoles.length === 0) return true
    const userRole = getUserRole()
    return requiredRoles.includes(userRole)
  }
  
  return {
    token,
    userInfo,
    login,
    logout,
    isLoggedIn,
    getUserRole,
    hasPermission,
  }
})
