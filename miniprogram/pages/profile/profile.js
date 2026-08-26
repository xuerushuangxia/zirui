const app = getApp();

Page({
  data: { user: null, displayName: "", school: "", grade: "", bio: "", loading: true, saving: false },
  onShow() {
    if (!wx.getStorageSync("lian_token")) return wx.reLaunch({ url: "/pages/auth/auth" });
    this.load();
  },
  async load() {
    try {
      const result = await app.request({ url: "/api/auth/me" });
      const user = result.user;
      if (!user) return wx.reLaunch({ url: "/pages/auth/auth" });
      app.globalData.user = user;
      this.setData({ user, displayName: user.displayName, school: user.school, grade: user.grade, bio: user.bio, loading: false });
    } catch (error) { this.setData({ loading: false }); wx.showToast({ title: error.message, icon: "none" }); }
  },
  update(event) { this.setData({ [event.currentTarget.dataset.field]: event.detail.value }); },
  async save() {
    if (this.data.saving) return;
    try {
      this.setData({ saving: true });
      await app.request({ method: "POST", url: "/api/community", data: { action: "profile", displayName: this.data.displayName, school: this.data.school, grade: this.data.grade, bio: this.data.bio } });
      wx.showToast({ title: "资料已保存", icon: "success" });
      this.load();
    } catch (error) { wx.showToast({ title: error.message, icon: "none" }); }
    finally { this.setData({ saving: false }); }
  },
  copyAdmin() { wx.setClipboardData({ data: `${app.globalData.apiBase}/admin`, success: () => wx.showToast({ title: "后台地址已复制", icon: "success" }) }); },
  requestDeletion() {
    wx.showModal({ title: "申请注销账号", editable: true, placeholderText: "可填写注销原因", content: "", confirmText: "提交申请", confirmColor: "#c34b59", success: async (result) => {
      if (!result.confirm) return;
      try {
        await app.request({ method: "POST", url: "/api/community", data: { action: "deletionRequest", reason: result.content || "" } });
        wx.showToast({ title: "注销申请已提交", icon: "success" });
      } catch (error) { wx.showToast({ title: error.message, icon: "none" }); }
    } });
  },
  async logout() {
    try { await app.request({ method: "POST", url: "/api/auth/logout" }); } catch (_) {}
    app.clearSession();
    wx.reLaunch({ url: "/pages/auth/auth" });
  }
});
