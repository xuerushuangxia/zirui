const channels = ["全部", "园区日常", "园区新闻", "美食推荐", "园区互助", "社团组织", "周边旅行"];

Page({
  data: {
    channels,
    activeChannel: "全部",
    activeTab: "首页",
    liked: [],
    joined: [],
    posts: [
      { id: 1, avatar: "周", author: "周末不宅社", school: "中国传媒大学", time: "12 分钟前", category: "周边旅行", title: "这个周六一起去分界洲岛吗？还差 2 个搭子", body: "早上从园区拼车出发，下午看日落再回来。", likes: 86, comments: 24 },
      { id: 2, avatar: "黎", author: "园区服务中心", school: "官方账号", time: "38 分钟前", category: "园区新闻", title: "本周校车新增晚间 22:10 班次", body: "8 月 19 日起，教学区至生活区末班车延后。", likes: 132, comments: 18, official: true },
      { id: 3, avatar: "吃", author: "阿黎吃不饱", school: "北京体育大学", time: "1 小时前", category: "美食推荐", title: "二食堂这碗陵水酸粉值得专门跑一趟", body: "酸甜刚好，学生价 12 元，避开高峰不用排队。", likes: 214, comments: 47 },
      { id: 4, avatar: "许", author: "许同学", school: "天津大学", time: "25 分钟前", category: "园区互助", title: "图书馆捡到一张校园卡，已交服务台", body: "失主可带有效证件到一楼服务台核对领取。", likes: 41, comments: 9 }
    ],
    filteredPosts: [],
    events: [
      { id: 1, day: "21", category: "市集", title: "黎安跨校夏夜市集", place: "椰林广场", time: "19:00", joined: 32, capacity: 60 },
      { id: 2, day: "23", category: "运动", title: "跨校羽毛球新手友谊赛", place: "风雨球场", time: "16:00", joined: 26, capacity: 32 },
      { id: 3, day: "24", category: "公益", title: "黎安港海岸净滩行动", place: "园区南门集合", time: "08:00", joined: 54, capacity: 80 }
    ]
  },
  onLoad() { this.filterPosts(); },
  onPullDownRefresh() { setTimeout(() => { wx.stopPullDownRefresh(); wx.showToast({ title: "动态已更新", icon: "success" }); }, 500); },
  filterPosts() {
    const { posts, activeChannel } = this.data;
    this.setData({ filteredPosts: activeChannel === "全部" ? posts : posts.filter((post) => post.category === activeChannel) });
  },
  chooseChannel(event) { this.setData({ activeChannel: event.currentTarget.dataset.name }, () => this.filterPosts()); },
  switchTab(event) { this.setData({ activeTab: event.currentTarget.dataset.tab }); },
  toggleLike(event) {
    const id = Number(event.currentTarget.dataset.id);
    const liked = this.data.liked.includes(id) ? this.data.liked.filter((item) => item !== id) : [...this.data.liked, id];
    this.setData({ liked });
  },
  toggleJoin(event) {
    const id = Number(event.currentTarget.dataset.id);
    const joined = this.data.joined.includes(id) ? this.data.joined.filter((item) => item !== id) : [...this.data.joined, id];
    this.setData({ joined });
    wx.showToast({ title: joined.includes(id) ? "报名成功" : "已取消报名", icon: "none" });
  },
  compose() { wx.showModal({ title: "发布帖子", content: "正式版将接入图片、位置与板块选择。", showCancel: false }); },
  openComments(event) { wx.showToast({ title: `${event.currentTarget.dataset.count} 条评论`, icon: "none" }); }
});
