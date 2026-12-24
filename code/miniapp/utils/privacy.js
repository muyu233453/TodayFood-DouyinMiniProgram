/**
 * 抖音小程序「隐私协议」授权管理。
 * 定位、选择相册/相机、获取用户资料等隐私接口在用户未同意隐私协议时会失败，
 * 需通过 tt.onNeedPrivacyAuthorization 监听并在同意后 resolve 让原接口继续执行。
 */
let resolveQueue = []
let activePopups = []

function isSupported() {
  return typeof tt.onNeedPrivacyAuthorization === 'function'
}

/** 在 App.onLaunch 调用一次，注册隐私授权监听。 */
function init() {
  if (!isSupported()) {
    return false
  }
  tt.onNeedPrivacyAuthorization((resolve, eventInfo) => {
    resolveQueue.push({ resolve, eventInfo: eventInfo || {} })
    notifyPopups()
  })
  return true
}

function notifyPopups() {
  if (!resolveQueue.length) {
    return
  }
  const task = resolveQueue[0]
  activePopups.forEach((popup) => {
    if (popup && typeof popup.show === 'function') {
      popup.show(task.eventInfo)
    }
  })
}

function attachPopup(popup) {
  if (!popup || activePopups.indexOf(popup) >= 0) {
    return
  }
  activePopups.push(popup)
  if (resolveQueue.length) {
    popup.show(resolveQueue[0].eventInfo)
  }
}

function detachPopup(popup) {
  const index = activePopups.indexOf(popup)
  if (index >= 0) {
    activePopups.splice(index, 1)
  }
}

function hidePopups() {
  activePopups.forEach((popup) => {
    if (popup && typeof popup.hide === 'function') {
      popup.hide()
    }
  })
}

function agree() {
  const task = resolveQueue.shift()
  if (task) {
    task.resolve({ event: 'agree', buttonId: 'agree-btn' })
  }
  hidePopups()
}

function disagree() {
  const task = resolveQueue.shift()
  if (task) {
    task.resolve({ event: 'disagree' })
  }
  hidePopups()
}

module.exports = {
  isSupported,
  init,
  attachPopup,
  detachPopup,
  agree,
  disagree
}
