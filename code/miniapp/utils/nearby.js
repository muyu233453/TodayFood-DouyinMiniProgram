const { request } = require('./request')

/**
 * 定位后扫描附近餐饮并写入汇总池。
 * @param {Object} location { longitude, latitude }
 * @param {Object} options { silent }
 */
function scanNearbyShops(location, options) {
  const { silent = false } = options || {}
  const query = 'longitude=' + location.longitude + '&latitude=' + location.latitude
  return request({
    url: '/api/app/shops/scan?' + query,
    method: 'POST',
    silent
  })
}

/**
 * 读取汇总池中附近上架店铺（不触发扫描）。
 */
function fetchNearbyShops(location) {
  return request({
    url: '/api/app/shops/nearby',
    method: 'GET',
    data: {
      longitude: location.longitude,
      latitude: location.latitude
    }
  })
}

function formatDistance(meters) {
  if (meters == null || meters === '') {
    return ''
  }
  if (meters < 1000) {
    return meters + 'm'
  }
  return (meters / 1000).toFixed(1) + 'km'
}

module.exports = {
  scanNearbyShops,
  fetchNearbyShops,
  formatDistance
}