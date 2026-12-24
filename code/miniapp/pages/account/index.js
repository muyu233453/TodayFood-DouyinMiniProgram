const auth = require('../../utils/auth')

Page({
  data: {
    user: null,
    profileIncomplete: false
  },

  onShow() {
    const user = auth.getUser()
    this.setData({ user, profileIncomplete: auth.needsProfileSync(user) })
  },

  onLogin() {
    tt.showLoading({ title: '登录中', mask: true })
    auth
      .login({ requestProfile: true })
      .then(() => {
        const user = auth.getUser()
        tt.hideLoading()
        this.setData({ user, profileIncomplete: auth.needsProfileSync(user) })
        tt.showToast({ title: '登录成功', icon: 'none' })
      })
      .catch((err) => {
        tt.hideLoading()
        tt.showToast({ title: (err && err.message) || '登录失败，请重试', icon: 'none' })
      })
  },

  onSyncProfile() {
    tt.showLoading({ title: '同步中', mask: true })
    auth
      .syncProfile()
      .then(() => {
        const user = auth.getUser()
        tt.hideLoading()
        this.setData({ user, profileIncomplete: auth.needsProfileSync(user) })
        tt.showToast({ title: '抖音资料已同步', icon: 'none' })
      })
      .catch((err) => {
        tt.hideLoading()
        tt.showToast({ title: (err && err.message) || '同步失败，请重试', icon: 'none' })
      })
  },

  onLogout() {
    auth.clearAuth()
    this.setData({ user: null, profileIncomplete: false })
    tt.showToast({ title: '已退出登录', icon: 'none' })
  }
})
