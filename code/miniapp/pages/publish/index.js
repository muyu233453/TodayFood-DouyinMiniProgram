const { request, getApiBaseUrl } = require('../../utils/request')
const auth = require('../../utils/auth')

function getSelectedFile(result) {
  if (!result) {
    return null
  }
  if (result.tempFilePath) {
    return {
      path: result.tempFilePath,
      size: result.size || 0,
      duration: result.duration || 0
    }
  }
  const files = result.tempFiles || []
  if (!files.length) {
    return null
  }
  return {
    path: files[0].tempFilePath || files[0].path || '',
    size: files[0].size || 0,
    duration: files[0].duration || 0
  }
}

function formatSize(size) {
  const bytes = Number(size || 0)
  if (!bytes) {
    return ''
  }
  if (bytes >= 1024 * 1024) {
    return (bytes / 1024 / 1024).toFixed(1) + 'MB'
  }
  return Math.ceil(bytes / 1024) + 'KB'
}

function pickerError(error, fallback) {
  const raw = (error && (error.errMsg || error.message)) || fallback
  let message = raw
  if (/privacy permission is not authorized/i.test(raw)) {
    message = '需同意隐私协议后才能选择文件'
  } else if (/api scope is not declared in the privacy agreement/i.test(raw)) {
    message = '隐私协议未声明相册/摄像头权限，请在抖音开放平台后台配置'
  } else if (/duration|时长/i.test(raw)) {
    message = '视频时长需小于 60 分钟'
  }
  const result = new Error(message)
  result.cancelled = /cancel/i.test(raw)
  return result
}

/** 视频时长上限：小于 60 分钟（秒） */
const MAX_VIDEO_DURATION = 60 * 60
/** 视频大小上限：2GB */
const MAX_VIDEO_SIZE = 2 * 1024 * 1024 * 1024

/** 依次尝试多种视频选择方式，用户主动取消则立即停止。 */
function runPickAttempts(attempts, onSuccess, onError) {
  let index = 0
  let lastError = null
  function next() {
    if (index >= attempts.length) {
      onError(lastError || new Error('视频选择失败'))
      return
    }
    attempts[index++]()
      .then(onSuccess)
      .catch((err) => {
        if (err && err.cancelled) {
          onError(err)
          return
        }
        console.warn('[publish] 视频选择失败，尝试下一种方式', err && err.message)
        lastError = err
        next()
      })
  }
  next()
}

function pickVideoByChooseVideo(sourceType) {
  return new Promise((resolve, reject) => {
    tt.chooseVideo({
      sourceType,
      compressed: true,
      maxDuration: MAX_VIDEO_DURATION,
      camera: 'back',
      success: (res) => resolve(getSelectedFile(res)),
      fail: (err) => reject(pickerError(err, '视频选择失败'))
    })
  })
}

function pickVideoByChooseMedia(sourceType) {
  return new Promise((resolve, reject) => {
    tt.chooseMedia({
      count: 1,
      mediaType: ['video'],
      sourceType,
      maxDuration: MAX_VIDEO_DURATION,
      camera: 'back',
      success: (res) => resolve(getSelectedFile(res)),
      fail: (err) => reject(pickerError(err, '视频选择失败'))
    })
  })
}

/** 校验所选视频时长与大小，返回错误信息；符合要求返回空字符串。 */
function validateVideo(file) {
  const duration = Number(file.duration || 0)
  if (duration > MAX_VIDEO_DURATION) {
    return '视频时长需小于 60 分钟，当前约 ' + Math.ceil(duration / 60) + ' 分钟'
  }
  if (Number(file.size || 0) > MAX_VIDEO_SIZE) {
    return '视频不能超过 2GB'
  }
  return ''
}

function formatDuration(seconds) {
  const total = Math.round(Number(seconds || 0))
  if (!total) {
    return ''
  }
  const minutes = Math.floor(total / 60)
  const rest = total % 60
  return minutes + ':' + (rest < 10 ? '0' + rest : rest)
}

Page({
  data: {
    title: '',
    dishName: '',
    videoPath: '',
    coverPath: '',
    videoName: '',
    coverName: '',
    selectingVideo: false,
    selectingCover: false,
    uploading: false
  },

  onTitleInput(e) {
    this.setData({ title: e.detail.value })
  },

  onDishInput(e) {
    this.setData({ dishName: e.detail.value })
  },

  chooseVideo() {
    if (this.data.selectingVideo) {
      return
    }
    this.setData({ selectingVideo: true })
    this.pickVideo()
      .then((file) => {
        if (!file || !file.path) {
          throw new Error('未获得可上传的视频文件')
        }
        const invalidReason = validateVideo(file)
        if (invalidReason) {
          throw new Error(invalidReason)
        }
        const metaText = [formatDuration(file.duration), formatSize(file.size)].filter(Boolean).join(' · ')
        this.setData({
          selectingVideo: false,
          videoPath: file.path,
          videoName: metaText ? '已选择视频 · ' + metaText : '已选择视频'
        })
        tt.showToast({ title: '视频已选择', icon: 'none' })
      })
      .catch((err) => {
        this.setData({ selectingVideo: false })
        if (err && err.cancelled) {
          tt.showToast({ title: '已取消选择视频', icon: 'none' })
          return
        }
        tt.showModal({
          title: '无法选择视频',
          content: (err && err.message) || '当前环境无法打开视频选择器，请更新抖音后重试',
          showCancel: false
        })
      })
  },

  chooseCover() {
    if (this.data.selectingCover) {
      return
    }
    this.setData({ selectingCover: true })
    this.pickCover()
      .then((file) => {
        if (!file || !file.path) {
          throw new Error('未获得可上传的封面文件')
        }
        const sizeText = formatSize(file.size)
        this.setData({
          selectingCover: false,
          coverPath: file.path,
          coverName: sizeText ? '已选择封面 · ' + sizeText : '已选择封面'
        })
        tt.showToast({ title: '封面已选择', icon: 'none' })
      })
      .catch((err) => {
        this.setData({ selectingCover: false })
        if (err && err.cancelled) {
          tt.showToast({ title: '已取消选择封面', icon: 'none' })
          return
        }
        tt.showModal({
          title: '无法选择封面',
          content: (err && err.message) || '当前环境无法打开图片选择器，请更新抖音后重试',
          showCancel: false
        })
      })
  },

  pickVideo() {
    const attempts = []
    if (typeof tt.chooseVideo === 'function') {
      attempts.push(() => pickVideoByChooseVideo(['album', 'camera']))
      attempts.push(() => pickVideoByChooseVideo(['album']))
    }
    if (typeof tt.chooseMedia === 'function') {
      attempts.push(() => pickVideoByChooseMedia(['album', 'camera']))
      attempts.push(() => pickVideoByChooseMedia(['album']))
    }
    if (!attempts.length) {
      return Promise.reject(new Error('当前抖音版本不支持视频选择接口'))
    }
    return new Promise((resolve, reject) => runPickAttempts(attempts, resolve, reject)).then((file) => {
      const invalidReason = validateVideo(file || {})
      if (invalidReason) {
        throw new Error(invalidReason)
      }
      return file
    })
  },

  pickCover() {
    return new Promise((resolve, reject) => {
      if (typeof tt.chooseMedia === 'function') {
        tt.chooseMedia({
          count: 1,
          mediaType: ['image'],
          sourceType: ['album', 'camera'],
          sizeType: ['compressed', 'original'],
          camera: 'back',
          success: (res) => resolve(getSelectedFile(res)),
          fail: (err) => reject(pickerError(err, '封面选择失败'))
        })
        return
      }
      if (typeof tt.chooseImage === 'function') {
        tt.chooseImage({
          count: 1,
          sourceType: ['album', 'camera'],
          sizeType: ['compressed', 'original'],
          success: (res) => {
            const paths = res.tempFilePaths || []
            const files = res.tempFiles || []
            resolve(paths.length ? { path: paths[0], size: (files[0] && files[0].size) || 0 } : null)
          },
          fail: (err) => reject(pickerError(err, '封面选择失败'))
        })
        return
      }
      reject(new Error('当前抖音版本不支持图片选择接口'))
    })
  },

  uploadFile(path, scene) {
    return new Promise((resolve, reject) => {
      const token = auth.getToken()
      if (!token) {
        reject(new Error('请先登录后再发布'))
        return
      }
      tt.uploadFile({
        url: getApiBaseUrl() + '/api/app/files/upload?scene=' + scene,
        filePath: path,
        name: 'file',
        header: { Authorization: 'Bearer ' + token },
        success(res) {
          let body = {}
          try {
            body = JSON.parse(res.data)
          } catch (e) {
            body = {}
          }
          if (res.statusCode === 401 || body.code === 40100) {
            auth.clearAuth()
            reject(new Error(body.message || '登录状态已失效，请重新登录'))
            return
          }
          if (res.statusCode >= 200 && res.statusCode < 300 && body.code === 0) {
            resolve(body.data)
          } else {
            reject(new Error(body.message || '上传失败，请稍后重试'))
          }
        },
        fail: (err) => reject(new Error((err && err.errMsg) || '上传失败，请检查网络后重试'))
      })
    })
  },

  submit() {
    const title = (this.data.title || '').trim()
    const dishName = (this.data.dishName || '').trim()
    if (!title) {
      tt.showToast({ title: '请输入标题', icon: 'none' })
      return
    }
    if (!this.data.videoPath) {
      tt.showToast({ title: '请选择视频', icon: 'none' })
      return
    }
    if (!this.data.coverPath) {
      tt.showToast({ title: '请选择封面', icon: 'none' })
      return
    }
    if (!dishName) {
      tt.showToast({ title: '请输入菜名', icon: 'none' })
      return
    }
    if (this.data.uploading) {
      return
    }

    auth
      .ensureLogin()
      .then(() => {
        this.setData({ uploading: true })
        tt.showLoading({ title: '上传中', mask: true })
        return this.uploadFile(this.data.videoPath, 'tutorial_video').then((video) =>
          this.uploadFile(this.data.coverPath, 'tutorial_cover').then((cover) => [video, cover])
        )
      })
      .then(([video, cover]) => {
        return request({
          url: '/api/app/tutorials',
          method: 'POST',
          data: { title, dishName, videoUrl: video.url, coverUrl: cover.url }
        })
      })
      .then(() => {
        tt.hideLoading()
        this.setData({ uploading: false })
        tt.showToast({ title: '已提交审核', icon: 'success' })
        setTimeout(() => tt.navigateBack(), 800)
      })
      .catch((err) => {
        tt.hideLoading()
        this.setData({ uploading: false })
        tt.showToast({ title: (err && err.message) || '发布失败', icon: 'none' })
      })
  }
})
