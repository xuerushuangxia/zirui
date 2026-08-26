const app = getApp();

Page({
  data: { id: 0, post: null, comments: [], body: "", loading: true, submitting: false },
  onLoad(options) { this.setData({ id: Number(options.id) }); this.load(); },
  async load() {
    try {
      const result = await app.request({ url: "/api/community" });
      const post = (result.posts || []).find((item) => item.id === this.data.id);
      const comments = (result.comments || []).filter((item) => item.postId === this.data.id).reverse();
      this.setData({ post, comments, loading: false });
    } catch (error) { this.setData({ loading: false }); wx.showToast({ title: error.message, icon: "none" }); }
  },
  goBack() { wx.navigateBack(); },
  update(event) { this.setData({ body: event.detail.value }); },
  async comment() {
    if (!this.data.body.trim() || this.data.submitting) return;
    try {
      this.setData({ submitting: true });
      await app.request({ method: "POST", url: "/api/community", data: { action: "comment", postId: this.data.id, body: this.data.body } });
      this.setData({ body: "" });
      await this.load();
      wx.showToast({ title: "评论成功", icon: "success" });
    } catch (error) { wx.showToast({ title: error.message, icon: "none" }); }
    finally { this.setData({ submitting: false }); }
  },
  report(event) {
    const entityType = event.currentTarget.dataset.type;
    const entityId = Number(event.currentTarget.dataset.id);
    const reasons = ["垃圾广告", "欺诈风险", "人身攻击", "隐私泄露", "不实信息", "其他"];
    wx.showActionSheet({ itemList: reasons, success: async (choice) => {
      try {
        await app.request({ method: "POST", url: "/api/community", data: { action: "report", entityType, entityId, reason: reasons[choice.tapIndex] } });
        wx.showToast({ title: "举报已提交", icon: "success" });
      } catch (error) { wx.showToast({ title: error.message, icon: "none" }); }
    } });
  },
  onShareAppMessage() { return { title: this.data.post ? this.data.post.title : "黎安校际", path: `/pages/detail/detail?id=${this.data.id}` }; }
});
