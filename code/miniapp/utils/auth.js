const { request } = require('./request')

const TOKEN_KEY = 'today_eat_token'
const USER_KEY = 'today_eat_user'
let loginTask = null
let activeLoginRequestsProfile = false

function getToken() {
  return tt.getStorageSync(TOKEN_KEY) || ''
}

function setToken(token) {
  tt.setStorageSync(TOKEN_KEY, token)
}

function getUser() {
  return tt.getStorageSync(USER_KEY) || null
}

function isLoggedIn() {
  return Boolean(getToken() && getUser())
}

function needsProfileSync(user) {
  const current = user || getUser()
  return Boolean(current && !current.avatarUrl && /^用户/.test(current.nickname || ''))
}

function setUser(user) {
  tt.setStorageSync(USER_KEY, user)
}

function clearAuth() {
  tt.removeStorageSync(TOKEN_KEY)
  tt.removeStorageSync(USER_KEY)
}

function pickProfile(res) {
  const info = (res && res.userInfo) || {}
  const nickname = String(info.nickName || info.nickname || '').trim()
  const avatarUrl = String(info.avatarUrl || '').trim()
  return nickname || avatarUrl ? { nickname, avatarUrl } : null
}

function requestUserProfile() {
  return new Promise((resolve) => {
    // 优先使用 tt.getUserProfile（tt.getUserInfo 已逐步废弃，真机常返回空资料）
    if (typeof tt.getUserProfile === 'function') {
      tt.getUserProfile({
        desc: '用于展示你的抖音昵称和头像',
        success(res) {
          resolve(pickProfile(res))
        },
        fail(err) {
          console.warn('[auth] getUserProfile failed', err)
          resolve(null)
        }
      })
      return
    }
    if (typeof tt.getUserInfo === 'function') {
      tt.getUserInfo({
        withCredentials: false,
        success(res) {
          resolve(pickProfile(res))
        },
        fail(err) {
          console.warn('[auth] getUserInfo failed', err)
          resolve(null)
        }
      })
      return
    }
    resolve(null)
  })
}

function toStoredUser(data) {
  return {
    id: data.userId,
    nickname: data.nickname,
    avatarUrl: data.avatarUrl || '',
    avatarCode: data.avatarCode || ''
  }
}

/**
 * 登录：用当前抖音账号的 code 换取会话，并在用户主动登录时同步昵称头像。
 * @param {Object} options { requestProfile, silent }
 */
function login(options) {
  const { requestProfile = true, silent = false } = options || {}
  if (loginTask) {
    if (requestProfile && !activeLoginRequestsProfile) {
      return loginTask.catch(() => null).then(() => login({ requestProfile: true, silent }))
    }
    return loginTask
  }

  activeLoginRequestsProfile = requestProfile
  const profileTask = requestProfile ? requestUserProfile() : Promise.resolve(null)
  const codeTask = new Promise((resolve, reject) => {
    tt.login({
      success(res) {
        const code = res && res.code
        if (!code) {
          reject(new Error('获取登录凭证失败，请重试'))
          return
        }
        resolve(code)
      },
      fail(err) {
        reject(new Error((err && err.errMsg) || '抖音登录授权已取消'))
      }
    })
  })

  loginTask = Promise.all([codeTask, profileTask])
    .then(([code, profile]) => {
      return request({
        url: '/api/app/auth/login',
        method: 'POST',
        silent,
        data: {
          code,
          nickname: (profile && profile.nickname) || '',
          avatarUrl: (profile && profile.avatarUrl) || ''
        }
      })
    })
    .then((data) => {
      setToken(data.token)
      setUser(toStoredUser(data))
      return data
    })

  return loginTask.then(
    (result) => {
      loginTask = null
      activeLoginRequestsProfile = false
      return result
    },
    (error) => {
      loginTask = null
      activeLoginRequestsProfile = false
      throw error
    }
  )
}

function ensureLogin() {
  if (isLoggedIn()) {
    return Promise.resolve({ token: getToken(), user: getUser() })
  }
  return login()
}

function syncSession() {
  return login({ requestProfile: false, silent: true })
}

function syncProfile() {
  return login({ requestProfile: true, silent: false })
}

module.exports = {
  getToken,
  setToken,
  getUser,
  setUser,
  clearAuth,
  login,
  isLoggedIn,
  needsProfileSync,
  ensureLogin,
  syncSession,
  syncProfile
}
