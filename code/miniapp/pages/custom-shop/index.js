const { request } = require('../../utils/request')

Page({
  data: {
    shops: [],
    name: '',
    address: '',
    remark: '',
    loading: true
  },

  onShow() {
    this.load()
  },

  onNameInput(e) {
    this.setData({ name: e.detail.value })
  },

  onAddressInput(e) {
    this.setData({ address: e.detail.value })
  },

  onRemarkInput(e) {
    this.setData({ remark: e.detail.value })
  },

  load() {
    this.setData({ loading: true })
    request({ url: '/api/app/custom-shops', method: 'GET' })
      .then((shops) => {
        this.setData({ loading: false, shops: shops || [] })
      })
      .catch(() => {
        this.setData({ loading: false })
      })
  },

  onAdd() {
    const name = (this.data.name || '').trim()
    if (!name) {
      tt.showToast({ title: '请输入店铺名称', icon: 'none' })
      return
    }
    request({
      url: '/api/app/custom-shops',
      method: 'POST',
      data: { name, address: this.data.address, remark: this.data.remark }
    })
      .then(() => {
        tt.showToast({ title: '已添加', icon: 'none' })
        this.setData({ name: '', address: '', remark: '' })
        this.load()
      })
      .catch(() => {})
  },

  onDelete(e) {
    const id = e.currentTarget.dataset.id
    tt.showModal({
      title: '删除',
      content: '确定删除该店铺？',
      success: (res) => {
        if (res.confirm) {
          request({ url: '/api/app/custom-shops/' + id, method: 'DELETE' })
            .then(() => {
              tt.showToast({ title: '已删除', icon: 'none' })
              this.load()
            })
            .catch(() => {})
        }
      }
    })
  }
})
