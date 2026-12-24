const location = require('../../utils/location')
const { scanNearbyShops, formatDistance } = require('../../utils/nearby')
const { drawShop, drawCook } = require('../../utils/draw')
const { resolveMediaUrl } = require('../../utils/media')

function normalizeTutorial(item) {
  return {
    ...item,
    coverUrl: resolveMediaUrl(item.coverUrl),
    videoUrl: resolveMediaUrl(item.videoUrl)
  }
}

Page({
  data: {
    mode: 'meal',
    condition: '',
    locating: false,
    location: null,
    locationText: '点击定位',
    locationAddress: '',
    locationPermissionDenied: false,
    drawing: false,
    result: null,
    showPlayer: false,
    playing: null
  },

  onLoad() {
    this.refreshLocation(false)
  },

  switchMode(e) {
    const mode = e.currentTarget.dataset.mode
    this.setData({ mode, result: null, showPlayer: false, playing: null })
    // 做饭抽取不依赖定位，仅点餐模式在首次切换时补充定位
    if (mode === 'meal' && !this.data.location && !this.data.locating) {
      this.refreshLocation(false)
    }
  },

  onConditionInput(e) {
    this.setData({ condition: e.detail.value })
  },

  refreshLocation(force) {
    if (this.data.locating) {
      return
    }
    this.setData({ locating: true })
    location
      .locate({ force })
      .then((result) => {
        this.setData({
          locating: false,
          location: result,
          locationText: location.displayName(result),
          locationAddress: result.address,
          locationPermissionDenied: false
        })
        // 点餐模式定位成功后，静默扫描周边饭店写入汇总池
        if (this.data.mode === 'meal') {
          this.scanNearby(result)
        }
      })
      .catch((err) => {
        const permissionDenied = Boolean(err && err.permissionDenied)
        this.setData({
          locating: false,
          location: null,
          locationText: permissionDenied ? '定位权限未开启 · 点击设置' : '定位失败 · 点击重试',
          locationAddress: '',
          locationPermissionDenied: permissionDenied
        })
        tt.showToast({
          title: (err && err.message) || '定位失败，请点击重试',
          icon: 'none'
        })
      })
  },

  scanNearby(result) {
    scanNearbyShops(result, { silent: true }).catch(() => {
      // 扫描失败不影响定位展示，静默忽略
    })
  },

  chooseLocation() {
    if (this.data.locationPermissionDenied) {
      location
        .recoverPermission()
        .then(() => this.refreshLocation(true))
        .catch((err) => {
          tt.showModal({
            title: '无法打开位置权限',
            content: (err && err.message) || '请到抖音 App 的系统权限中允许定位后重试',
            showCancel: false
          })
        })
      return
    }
    this.refreshLocation(true)
  },

  onDraw() {
    if (this.data.mode === 'meal') {
      if (!this.data.location) {
        tt.showToast({ title: '请先完成定位', icon: 'none' })
        return
      }
      this.doDrawShop()
      return
    }
    this.doDrawCook()
  },

  doDrawShop() {
    if (this.data.drawing) {
      return
    }
    this.setData({ drawing: true, result: null })
    drawShop(this.data.location, (this.data.condition || '').trim())
      .then((data) => {
        const result = data || {}
        if (result.shop) {
          result.shop.coverUrl = resolveMediaUrl(result.shop.coverUrl)
          result.shop.distanceText = result.shop.source === 'custom'
            ? '手动添加'
            : formatDistance(result.shop.distanceMeters)
        }
        this.setData({ drawing: false, result })
        if (!result.shop) {
          tt.showToast({ title: '附近暂无店铺，请稍后再试', icon: 'none' })
        }
      })
      .catch(() => {
        this.setData({ drawing: false })
      })
  },

  doDrawCook() {
    if (this.data.drawing) {
      return
    }
    this.setData({ drawing: true, result: null, showPlayer: false, playing: null })
    drawCook((this.data.condition || '').trim())
      .then((data) => {
        const result = data || {}
        result.tutorials = (result.tutorials || []).map(normalizeTutorial)
        this.setData({ drawing: false, result })
        if (!result.dishId) {
          tt.showToast({ title: '暂无做饭教程，请稍后再试', icon: 'none' })
        }
      })
      .catch(() => {
        this.setData({ drawing: false })
      })
  },

  onPlayTutorial(e) {
    const id = e.currentTarget.dataset.id
    const tutorials = (this.data.result && this.data.result.tutorials) || []
    const item = tutorials.find((t) => t.id == id)
    if (item) {
      this.setData({ playing: item, showPlayer: true })
    }
  },

  closePlayer() {
    this.setData({ showPlayer: false, playing: null })
  },

  noop() {},

  openGroupon() {
    const url = this.data.result && this.data.result.shop && this.data.result.shop.grouponShopUrl
    if (!url) {
      return
    }
    tt.setClipboardData({
      data: url,
      success() {
        tt.showToast({ title: '团购链接已复制', icon: 'none' })
      }
    })
  }
})
