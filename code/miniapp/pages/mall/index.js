const location = require('../../utils/location')
const { fetchNearbyShops, scanNearbyShops, formatDistance } = require('../../utils/nearby')
const { resolveMediaUrl } = require('../../utils/media')

Page({
  data: {
    locating: true,
    loading: true,
    locationText: '定位中…',
    locationPermissionDenied: false,
    shops: []
  },

  onShow() {
    this.loadShops(false)
  },

  retryLocate() {
    if (this.data.locationPermissionDenied) {
      location
        .recoverPermission()
        .then(() => {
          this.setData({ locating: true, loading: true, locationPermissionDenied: false })
          this.loadShops(true)
        })
        .catch((err) => {
          tt.showModal({
            title: '无法打开位置权限',
            content: (err && err.message) || '请到抖音 App 的系统权限中允许定位后重试',
            showCancel: false
          })
        })
      return
    }
    this.setData({ locating: true, loading: true })
    this.loadShops(true)
  },

  loadShops(force) {
    this.setData({ loading: true })
    location
      .locate({ force })
      .then((loc) => {
        this.setData({
          locating: false,
          locationText: location.displayName(loc),
          locationPermissionDenied: false
        })
        return this.loadNearby(loc)
      })
      .catch((err) => {
        const permissionDenied = Boolean(err && err.permissionDenied)
        this.setData({
          locating: false,
          loading: false,
          locationText: permissionDenied ? '定位权限未开启，点击设置' : '定位失败，点击重试',
          locationPermissionDenied: permissionDenied
        })
        tt.showToast({ title: (err && err.message) || '定位失败', icon: 'none' })
      })
  },

  loadNearby(loc) {
    return fetchNearbyShops(loc)
      .then((shops) => {
        if (shops && shops.length) {
          this.applyShops(shops)
          return
        }
        // 汇总池尚无附近店铺时，扫描一次
        return scanNearbyShops(loc).then((result) => {
          this.applyShops(result.shops || [])
        })
      })
      .catch(() => {
        this.setData({ loading: false })
      })
  },

  applyShops(shops) {
    const list = (shops || []).map((shop) => ({
      ...shop,
      coverUrl: resolveMediaUrl(shop.coverUrl),
      distanceText: formatDistance(shop.distanceMeters)
    }))
    this.setData({ loading: false, shops: list })
  }
})
