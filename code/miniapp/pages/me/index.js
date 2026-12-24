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

  onAccountTap() {
    if (this.data.user) {
      if (this.data.profileIncomplete) {
        this.doSyncProfile()
        return
      }
      tt.navigateTo({ url: '/pages/account/index' })
    } else {
      this.doLogin()
    }
  },

  doLogin() {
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

  doSyncProfile() {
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

  goCustomShop() {
    if (!this.data.user) {
      tt.showToast({ title: '请先登录', icon: 'none' })
      return
    }
    tt.navigateTo({ url: '/pages/custom-shop/index' })
  },

  goSettings() {
    tt.navigateTo({ url: '/pages/settings/index' })
  }
})
