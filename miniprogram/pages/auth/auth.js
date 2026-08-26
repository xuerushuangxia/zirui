const app = getApp();
const schools = ["北京体育大学", "北京邮电大学", "中国传媒大学", "中央民族大学", "天津大学", "海南大学", "电子科技大学", "其他院校"];

Page({
  data: { mode: "login", schools, schoolIndex: 0, phone: "", password: "", realName: "", studentId: "", consent: false, submitting: false },
  onLoad() { if (wx.getStorageSync("lian_token")) wx.switchTab({ url: "/pages/index/index" }); },
  setMode(event) { this.setData({ mode: event.currentTarget.dataset.mode }); },
  update(event) { this.setData({ [event.currentTarget.dataset.field]: event.detail.value }); },
  chooseSchool(event) { this.setData({ schoolIndex: Number(event.detail.value) }); },
  toggleConsent(event) { this.setData({ consent: event.detail.value.indexOf("agree") >= 0 }); },
  openLegal(event) { wx.navigateTo({ url: `/pages/legal/legal?type=${event.currentTarget.dataset.type}` }); },
  async submit() {
    if (this.data.submitting) return;
    const registering = this.data.mode === "register";
    if (registering && !this.data.consent) return wx.showToast({ title: "请先同意社区公约和隐私说明", icon: "none" });
    const data = registering ? {
      realName: this.data.realName,
      studentId: this.data.studentId,
      school: this.data.schools[this.data.schoolIndex],
      phone: this.data.phone,
      password: this.data.password,
      consent: this.data.consent
    } : { phone: this.data.phone, password: this.data.password };
    try {
      this.setData({ submitting: true });
      const result = await app.request({ method: "POST", url: registering ? "/api/auth/register" : "/api/auth/login", data, auth: false });
      app.saveSession(result);
      wx.showToast({ title: registering ? "注册成功" : "欢迎回来", icon: "success" });
      setTimeout(() => wx.switchTab({ url: "/pages/index/index" }), 350);
    } catch (error) { wx.showToast({ title: error.message, icon: "none", duration: 2500 }); }
    finally { this.setData({ submitting: false }); }
  }
});
