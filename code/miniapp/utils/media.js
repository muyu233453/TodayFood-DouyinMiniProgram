const { getApiBaseUrl } = require('./config')

const BUCKET_PATH = /\/today-eat\/(.+)$/

/**
 * 把库存的媒体地址转换为当前可访问的地址。
 * 历史数据里存的是 MinIO 直连地址（如 http://127.0.0.1:9002/today-eat/xxx），
 * 手机端无法访问，这里统一改写为后端代理地址。
 */
function resolveMediaUrl(url) {
  const value = String(url || '').trim()
  if (!value) {
    return ''
  }
  const base = getApiBaseUrl()
  const bucketMatch = value.match(BUCKET_PATH)
  if (bucketMatch) {
    return base + '/api/app/files/' + bucketMatch[1]
  }
  if (value.startsWith('/api/')) {
    return base + value
  }
  return value
}

module.exports = {
  resolveMediaUrl
}
