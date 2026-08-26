Page({
  data: { type: "terms" },
  onLoad(options) { this.setData({ type: options.type === "privacy" ? "privacy" : "terms" }); },
  goBack() { wx.navigateBack(); }
});
