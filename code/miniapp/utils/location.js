const { get } = require('./request')

const CACHE_KEY = 'today_eat_location'
const CACHE_TTL = 5 * 60 * 1000
const LOCATION_SCOPE = 'scope.userLocation'

function readCache() {
  const cached = tt.getStorageSync(CACHE_KEY)
  if (!cached || !cached.timestamp || !cached.location) {
    return null
  }
  if (Date.now() - cached.timestamp > CACHE_TTL) {
    return null
  }
  return cached.location
}

function saveCache(location) {
  tt.setStorageSync(CACHE_KEY, { location, timestamp: Date.now() })
}

function buildLocationError(error, options) {
  const { fallbackMessage = '定位失败，请重试', permissionDenied = false } = options || {}
  const rawMessage = error && (error.errMsg || error.message)
  const result = new Error(permissionDenied ? fallbackMessage : (rawMessage || fallbackMessage))
  result.rawMessage = rawMessage || ''
  result.permissionDenied = permissionDenied
  return result
}

function toLocationError(error) {
  const rawMessage = String((error && (error.errMsg || error.message)) || '')
  if (/privacy permission is not authorized/i.test(rawMessage)) {
    return buildLocationError(error, { fallbackMessage: '需同意隐私协议后才能使用定位' })
  }
  if (/api scope is not declared in the privacy agreement/i.test(rawMessage)) {
    return buildLocationError(error, { fallbackMessage: '隐私协议未声明定位权限，请在抖音开放平台后台配置' })
  }
  const permissionDenied = /auth deny|auth denied|authorize no response|permission denied|system permission denied|未授权/i.test(rawMessage)
  if (permissionDenied) {
    return buildLocationError(error, {
      fallbackMessage: '未开启定位权限，请在设置中允许获取位置',
      permissionDenied: true
    })
  }
  if (/timeout/i.test(rawMessage)) {
    return buildLocationError(error, { fallbackMessage: '定位超时，请检查定位权限后重试' })
  }
  return buildLocationError(error)
}

function getSetting() {
  return new Promise((resolve, reject) => {
    tt.getSetting({
      success: resolve,
      fail: reject
    })
  })
}

function openMiniProgramSetting() {
  return new Promise((resolve, reject) => {
    tt.openSetting({
      success: resolve,
      fail(error) {
        reject(toLocationError(error))
      }
    })
  })
}

function openSystemSetting() {
  return new Promise((resolve, reject) => {
    const open = tt.openAppAuthorizeSetting || tt.openAppSetting
    if (typeof open !== 'function') {
      reject(new Error('当前抖音版本不支持直接打开系统权限页，请到抖音 App 的系统设置中开启定位'))
      return
    }
    open({
      success: resolve,
      fail: reject
    })
  })
}

function recoverPermission() {
  return getSetting()
    .then((setting) => {
      const authSetting = (setting && setting.authSetting) || {}
      const locationSettingExists = Object.prototype.hasOwnProperty.call(authSetting, LOCATION_SCOPE)
      if (locationSettingExists && typeof tt.openSetting === 'function') {
        return openMiniProgramSetting()
      }
      return openSystemSetting()
    })
    .catch((error) => {
      if (error && error.message) {
        throw error
      }
      return openSystemSetting()
    })
}

/**
 * 获取当前定位：先读缓存，再调用系统定位与后端逆地理。
 * @param {Object} options { force: 是否忽略缓存 }
 */
function locate(options) {
  const { force = false } = options || {}
  return new Promise((resolve, reject) => {
    if (!force) {
      const cached = readCache()
      if (cached) {
        resolve(cached)
        return
      }
    }
    const timer = setTimeout(() => {
      reject(new Error('定位超时，请检查定位权限后重试'))
    }, 15000)
    tt.getLocation({
      type: 'gcj02',
      success(res) {
        get('/api/app/location/reverse', {
          longitude: res.longitude,
          latitude: res.latitude
        })
          .then((data) => {
            clearTimeout(timer)
            const location = {
              longitude: res.longitude,
              latitude: res.latitude,
              city: data.city || '',
              district: data.district || '',
              address: data.address || '',
              adcode: data.adcode || ''
            }
            saveCache(location)
            resolve(location)
          })
          .catch((err) => {
            clearTimeout(timer)
            reject(err)
          })
      },
      fail(error) {
        clearTimeout(timer)
        const locationError = toLocationError(error)
        console.warn('[location] getLocation failed', error)
        reject(locationError)
      }
    })
  })
}

function displayName(location) {
  if (!location) {
    return ''
  }
  const parts = [location.city, location.district].filter(Boolean)
  return parts.join(' · ') || location.address || '定位成功'
}

module.exports = {
  locate,
  displayName,
  recoverPermission
}
