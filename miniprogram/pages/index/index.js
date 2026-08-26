const app = getApp();
const channels = ["全部", "园区日常", "园区新闻", "园区地图", "美食推荐", "恋爱交友", "社团组织", "周边旅行", "园区互助"];

Page({
  data: { channels, activeChannel: "全部", posts: [], visiblePosts: [], loading: true, error: "" },
  onShow() {
    if (!wx.getStorageSync("lian_token")) return wx.reLaunch({ url: "/pages/auth/auth" });
    this.loadFeed();
  },
  onPullDownRefresh() { this.loadFeed(true); },
  async loadFeed(fromPull) {
    try {
      this.setData({ loading: !fromPull, error: "" });
      const result = await app.request({ url: "/api/community" });
      const liked = result.likedPostIds || [];
      const saved = result.savedPostIds || [];
      const posts = (result.posts || []).map((post) => ({ ...post, liked: liked.indexOf(post.id) >= 0, saved: saved.indexOf(post.id) >= 0 }));
      app.globalData.user = result.profile;
      this.setData({ posts, loading: false }, () => this.filterPosts());
    } catch (error) { this.setData({ loading: false, error: error.message }); }
    finally { if (fromPull) wx.stopPullDownRefresh(); }
  },
  chooseChannel(event) { this.setData({ activeChannel: event.currentTarget.dataset.name }, () => this.filterPosts()); },
  filterPosts() {
    const { posts, activeChannel } = this.data;
    this.setData({ visiblePosts: activeChannel === "全部" ? posts : posts.filter((post) => post.category === activeChannel) });
  },
  async toggleAction(event) {
    const postId = Number(event.currentTarget.dataset.id);
    const action = event.currentTarget.dataset.action;
    try {
      const result = await app.request({ method: "POST", url: "/api/community", data: { action, postId } });
      const posts = this.data.posts.map((post) => post.id === postId ? { ...post, [action === "like" ? "liked" : "saved"]: result.active, likes: action === "like" ? Math.max(0, post.likes + (result.active ? 1 : -1)) : post.likes } : post);
      this.setData({ posts }, () => this.filterPosts());
    } catch (error) { wx.showToast({ title: error.message, icon: "none" }); }
  },
  openPost(event) { wx.navigateTo({ url: `/pages/detail/detail?id=${event.currentTarget.dataset.id}` }); },
  retry() { this.loadFeed(); },
  onShareAppMessage() { return { title: "黎安校际｜园区同学都在这里", path: "/pages/index/index" }; }
});
