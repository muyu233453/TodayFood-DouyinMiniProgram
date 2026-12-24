const { getApiBaseUrl } = require('./config')
const TOKEN_KEY = 'today_eat_token'

/**
 * 统一请求封装：拼接域名、注入令牌、解包统一响应体。
 * @param {Object} options { url, method, data, showLoading }
 */
function request(options) {
  const { url, method = 'GET', data, showLoading = false, silent = false } = options
  const token = tt.getStorageSync(TOKEN_KEY)
  const header = { 'content-type': 'application/json' }
  if (token) {
    header.Authorization = 'Bearer ' + token
  }

  return new Promise((resolve, reject) => {
    if (showLoading) {
      tt.showLoading({ title: '加载中', mask: true })
    }
    tt.request({
      url: getApiBaseUrl() + url,
      method,
      data,
      header,
      success(res) {
        if (res.statusCode === 401) {
          clearAuth()
          reject(new Error('登录状态已失效，请重新登录'))
          return
        }
        const body = res.data || {}
        if (res.statusCode >= 200 && res.statusCode < 300 && body.code === 0) {
          resolve(body.data)
          return
        }
        if (!silent) {
          showError(body.message || '请求失败')
        }
        reject(new Error(body.message || '请求失败'))
      },
      fail(err) {
        if (!silent) {
          showError('网络异常，请稍后重试')
        }
        reject(err)
      },
      complete() {
        if (showLoading) {
          tt.hideLoading()
        }
      }
    })
  })
}

function showError(message) {
  tt.showToast({ title: message, icon: 'none' })
}

function clearAuth() {
  tt.removeStorageSync(TOKEN_KEY)
  tt.removeStorageSync('today_eat_user')
}

module.exports = {
  getApiBaseUrl,
  request,
  get(url, data, showLoading) {
    return request({ url, method: 'GET', data, showLoading })
  },
  post(url, data, showLoading) {
    return request({ url, method: 'POST', data, showLoading })
  },
  put(url, data, showLoading) {
    return request({ url, method: 'PUT', data, showLoading })
  },
  del(url, data, showLoading) {
    return request({ url, method: 'DELETE', data, showLoading })
  }
}
