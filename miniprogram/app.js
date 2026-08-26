const config = require("./config");

App({
  globalData: { apiBase: config.apiBase, user: null },

  request(options) {
    const token = wx.getStorageSync("lian_token");
    return new Promise((resolve, reject) => {
      wx.request({
        url: `${this.globalData.apiBase}${options.url}`,
        method: options.method || "GET",
        data: options.data,
        header: {
          "content-type": "application/json",
          "x-client-type": "miniprogram",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        success: (response) => {
          if (response.statusCode === 401) {
            wx.removeStorageSync("lian_token");
            if (options.auth !== false) wx.reLaunch({ url: "/pages/auth/auth" });
          }
          if (response.statusCode >= 200 && response.statusCode < 300) resolve(response.data);
          else reject(new Error((response.data && response.data.error) || "请求失败，请稍后重试"));
        },
        fail: () => reject(new Error("无法连接服务器，请检查网络"))
      });
    });
  },

  saveSession(result) {
    wx.setStorageSync("lian_token", result.token);
    if (result.expiresAt) wx.setStorageSync("lian_token_expires", result.expiresAt);
  },

  clearSession() {
    wx.removeStorageSync("lian_token");
    wx.removeStorageSync("lian_token_expires");
    this.globalData.user = null;
  }
});
