import request from '@/utils/request'

// 财务服务
export const financeApi = {
  // 获取收入统计
  getRevenue(date) {
    return request({
      url: '/finance/revenue',
      method: 'get',
      params: { date },
    })
  },
  
  // 生成日报表
  generateDailyReport(date, laborCost) {
    return request({
      url: '/finance/report/daily',
      method: 'post',
      params: { date, laborCost },
    })
  },
  
  // 查询报表列表
  getReportList(params) {
    return request({
      url: '/finance/report/list',
      method: 'get',
      params,
    })
  },
  
  // 查询报表详情
  getReportDetail(reportId) {
    return request({
      url: `/finance/report/${reportId}`,
      method: 'get',
    })
  },
  
  // 导出单个报表为 Excel
  exportReportExcel(reportId) {
    return request({
      url: `/finance/report/${reportId}/export/excel`,
      method: 'get',
      responseType: 'blob',
    })
  },
  
  // 导出单个报表为 PDF
  exportReportPdf(reportId) {
    return request({
      url: `/finance/report/${reportId}/export/pdf`,
      method: 'get',
      responseType: 'blob',
    })
  },
  
  // 批量导出报表为 Excel
  exportReportsExcel(params) {
    return request({
      url: '/finance/report/export/excel',
      method: 'get',
      params,
      responseType: 'blob',
    })
  },
}
