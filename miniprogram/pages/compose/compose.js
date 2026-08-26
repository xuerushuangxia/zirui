const app = getApp();
const categories = ["园区日常", "园区新闻", "园区地图", "美食推荐", "恋爱交友", "社团组织", "周边旅行", "园区互助"];
const helpTypes = ["失物招领", "二手闲置", "拼车搭子", "临时求助"];

Page({
  data: { categories, helpTypes, categoryIndex: 0, helpTypeIndex: 0, title: "", body: "", submitting: false },
  onShow() { if (!wx.getStorageSync("lian_token")) wx.reLaunch({ url: "/pages/auth/auth" }); },
  chooseCategory(event) { this.setData({ categoryIndex: Number(event.detail.value) }); },
  chooseHelpType(event) { this.setData({ helpTypeIndex: Number(event.detail.value) }); },
  update(event) { this.setData({ [event.currentTarget.dataset.field]: event.detail.value }); },
  async submit() {
    if (this.data.submitting) return;
    const category = this.data.categories[this.data.categoryIndex];
    if (!this.data.title.trim() || !this.data.body.trim()) return wx.showToast({ title: "请填写标题和内容", icon: "none" });
    try {
      this.setData({ submitting: true });
      await app.request({ method: "POST", url: "/api/community", data: { action: "post", category, helpType: category === "园区互助" ? this.data.helpTypes[this.data.helpTypeIndex] : "", title: this.data.title, body: this.data.body } });
      this.setData({ title: "", body: "", categoryIndex: 0, helpTypeIndex: 0 });
      wx.showToast({ title: "发布成功", icon: "success" });
      setTimeout(() => wx.switchTab({ url: "/pages/index/index" }), 350);
    } catch (error) { wx.showToast({ title: error.message, icon: "none" }); }
    finally { this.setData({ submitting: false }); }
  }
});
