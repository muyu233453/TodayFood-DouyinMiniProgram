const auth = require('./utils/auth')
const privacy = require('./utils/privacy')

App({
  globalData: {
    token: '',
    user: null,
    systemInfo: null
  },

  onLaunch() {
    privacy.init()
    const token = tt.getStorageSync('today_eat_token')
    if (token) {
      this.globalData.token = token
    }
    try {
      this.globalData.systemInfo = tt.getSystemInfoSync()
    } catch (err) {
      // 获取系统信息失败不影响启动
    }
    // 静默校验当前抖音账号，避免继续使用旧账号缓存令牌。
    auth.syncSession().catch(() => {
      // 离线时保留本地会话，用户主动操作时会再次校验。
    })
  }
})
