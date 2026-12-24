const API_BASE_URL_STORAGE_KEY = 'today_eat_api_base_url'
const SIMULATOR_API_BASE_URL = 'http://127.0.0.1:8080'
// 真机与开发电脑需在同一局域网；切换网络后同步修改此地址。
const DEVICE_API_BASE_URL = 'http://10.234.179.197:8080'

function normalizeBaseUrl(value) {
  return String(value || '').trim().replace(/\/+$/, '')
}

function isSimulator() {
  try {
    const systemInfo = tt.getSystemInfoSync()
    const platform = String(systemInfo.platform || '').toLowerCase()
    return !platform || platform === 'devtools' || platform === 'developer'
  } catch (err) {
    return true
  }
}

function getApiBaseUrl() {
  const override = normalizeBaseUrl(tt.getStorageSync(API_BASE_URL_STORAGE_KEY))
  if (override) {
    return override
  }
  return isSimulator() ? SIMULATOR_API_BASE_URL : DEVICE_API_BASE_URL
}

function setApiBaseUrl(value) {
  const normalized = normalizeBaseUrl(value)
  if (normalized) {
    tt.setStorageSync(API_BASE_URL_STORAGE_KEY, normalized)
  } else {
    tt.removeStorageSync(API_BASE_URL_STORAGE_KEY)
  }
}

module.exports = {
  API_BASE_URL_STORAGE_KEY,
  SIMULATOR_API_BASE_URL,
  DEVICE_API_BASE_URL,
  getApiBaseUrl,
  setApiBaseUrl
}
