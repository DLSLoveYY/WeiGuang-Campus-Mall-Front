import request from '@/utils/request'

/**
 * AI 客服对话
 * @param {string} message 用户最新一条消息
 * @param {Array<{role:'user'|'bot',content:string}>} history 最近几轮对话（会在后端截断到 8 条）
 */
export const aiSupportChatApi = (message, history = []) => {
  return request.post('/api/ai/support/chat', { message, history }, { timeout: 35000 }).then(res => res.data)
}

/**
 * 一键生成商品描述
 * @param {object} payload 包含 title / category / conditionLevel / price / originalPrice / deliveryMethods / extra
 */
export const aiGoodsDescribeApi = (payload) => {
  return request.post('/api/ai/goods/describe', payload, { timeout: 35000 }).then(res => res.data)
}

export default {
  aiSupportChatApi,
  aiGoodsDescribeApi
}
