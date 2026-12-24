const { request } = require('../../utils/request')
const auth = require('../../utils/auth')
const { resolveMediaUrl } = require('../../utils/media')

Page({
  data: {
    list: [],
    keyword: '',
    page: 1,
    pageSize: 10,
    loading: false,
    finished: false,
    showPlayer: false,
    playing: null
  },

  onShow() {
    this.refresh()
  },

  refresh() {
    this.setData({ page: 1, list: [], finished: false, showPlayer: false, playing: null })
    this.load()
  },

  load() {
    if (this.data.loading || this.data.finished) {
      return
    }
    this.setData({ loading: true })
    const { page, pageSize, keyword } = this.data
    request({ url: '/api/app/tutorials', method: 'GET', data: { page, pageSize, keyword } })
      .then((res) => {
        const records = ((res && res.records) || []).map((item) => ({
          ...item,
          coverUrl: resolveMediaUrl(item.coverUrl),
          videoUrl: resolveMediaUrl(item.videoUrl)
        }))
        this.setData({
          loading: false,
          list: this.data.list.concat(records),
          finished: records.length < pageSize
        })
      })
      .catch(() => {
        this.setData({ loading: false })
      })
  },

  onSearchInput(e) {
    const keyword = e.detail.value.trim()
    this.setData({ keyword })
    if (this.searchTimer) {
      clearTimeout(this.searchTimer)
    }
    this.searchTimer = setTimeout(() => this.refresh(), 300)
  },

  onReachBottom() {
    this.setData({ page: this.data.page + 1 })
    this.load()
  },

  onPlay(e) {
    const id = e.currentTarget.dataset.id
    const item = this.data.list.find((t) => t.id === id)
    if (item) {
      this.setData({ playing: item, showPlayer: true })
    }
  },

  closePlayer() {
    this.setData({ showPlayer: false, playing: null })
  },

  noop() {},

  goPublish() {
    if (auth.isLoggedIn()) {
      tt.navigateTo({ url: '/pages/publish/index' })
      return
    }
    tt.showLoading({ title: '登录中', mask: true })
    auth
      .ensureLogin()
      .then(() => {
        tt.hideLoading()
        tt.navigateTo({ url: '/pages/publish/index' })
      })
      .catch(() => {
        tt.hideLoading()
        tt.showToast({ title: '登录后才能发布教程视频', icon: 'none' })
      })
  }
})
