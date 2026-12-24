const { request } = require('./request')

/**
 * 点餐抽取：从附近上架店铺中随机抽取一家。
 * @param {Object} location { longitude, latitude }
 * @param {string} [condition] 自然语言筛选需求（选填）
 */
function drawShop(location, condition) {
  let query = 'longitude=' + location.longitude + '&latitude=' + location.latitude
  if (condition) {
    query += '&condition=' + encodeURIComponent(condition)
  }
  return request({
    url: '/api/app/draw/shop?' + query,
    method: 'POST'
  })
}

/**
 * 做饭抽取：从有可观看教程的菜品中随机抽一道。
 * @param {string} [condition] 自然语言筛选需求（选填）
 */
function drawCook(condition) {
  let url = '/api/app/draw/cook'
  if (condition) {
    url += '?condition=' + encodeURIComponent(condition)
  }
  return request({
    url: url,
    method: 'POST'
  })
}

module.exports = {
  drawShop,
  drawCook
}
