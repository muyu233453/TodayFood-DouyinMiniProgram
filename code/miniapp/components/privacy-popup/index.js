const privacy = require('../../utils/privacy')

Component({
  data: {
    visible: false
  },

  lifetimes: {
    attached() {
      privacy.attachPopup(this)
    },
    detached() {
      privacy.detachPopup(this)
    }
  },

  methods: {
    show() {
      this.setData({ visible: true })
    },

    hide() {
      this.setData({ visible: false })
    },

    handleAgree() {
      privacy.agree()
    },

    handleDisagree() {
      privacy.disagree()
    },

    noop() {}
  }
})
