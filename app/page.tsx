"use client";

import { FormEvent, useMemo, useState, type CSSProperties } from "react";

type IconProps = { size?: number; className?: string; style?: CSSProperties; fill?: string; strokeWidth?: number };
function symbolIcon(glyph: string) {
  return function SymbolIcon({ size = 16, className = "", style }: IconProps) {
    return <span className={`glyph-icon ${className}`} style={{ width: size, height: size, fontSize: Math.max(11, size * .86), ...style }} aria-hidden="true">{glyph}</span>;
  };
}

const Bell = symbolIcon("♢"), Bookmark = symbolIcon("◇"), Bus = symbolIcon("▰"), Check = symbolIcon("✓"), ChevronRight = symbolIcon("›"),
  CircleHelp = symbolIcon("?"), Club = symbolIcon("◎"), Coffee = symbolIcon("☕"), Compass = symbolIcon("✦"), Crown = symbolIcon("♕"),
  FileCheck2 = symbolIcon("▣"), Heart = symbolIcon("♡"), HomeIcon = symbolIcon("⌂"), ImagePlus = symbolIcon("▧"), LocateFixed = symbolIcon("⌖"),
  LockKeyhole = symbolIcon("◆"), Map = symbolIcon("⌘"), MapPin = symbolIcon("●"), Megaphone = symbolIcon("◁"), Menu = symbolIcon("≡"),
  MessageCircle = symbolIcon("○"), MoreHorizontal = symbolIcon("···"), Newspaper = symbolIcon("▤"), Plus = symbolIcon("＋"), RefreshCw = symbolIcon("↻"),
  Search = symbolIcon("⌕"), Send = symbolIcon("↗"), ShieldCheck = symbolIcon("✓"), Sparkles = symbolIcon("✦"), TentTree = symbolIcon("△"),
  TicketCheck = symbolIcon("◉"), UserRound = symbolIcon("○"), Users = symbolIcon("◎"), UtensilsCrossed = symbolIcon("⊹"), X = symbolIcon("×");

type Channel = "全部" | "园区日常" | "园区新闻" | "园区地图" | "美食推荐" | "恋爱交友" | "社团组织" | "周边旅行";

type Post = {
  id: number;
  author: string;
  school: string;
  time: string;
  avatar: string;
  avatarTone: string;
  category: Channel;
  title: string;
  body: string;
  likes: number;
  comments: number;
  visual?: "travel" | "food" | "news" | "club";
  visualEyebrow?: string;
  visualTitle?: string;
  visualMeta?: string;
  official?: boolean;
};

const channels: { name: Channel; count: string; icon: typeof Home }[] = [
  { name: "全部", count: "3.8k", icon: HomeIcon },
  { name: "园区日常", count: "1.2k", icon: Coffee },
  { name: "园区新闻", count: "326", icon: Newspaper },
  { name: "园区地图", count: "18", icon: Map },
  { name: "美食推荐", count: "892", icon: UtensilsCrossed },
  { name: "恋爱交友", count: "668", icon: Heart },
  { name: "社团组织", count: "245", icon: Users },
  { name: "周边旅行", count: "501", icon: TentTree },
];

const initialPosts: Post[] = [
  {
    id: 1, author: "周末不宅社", school: "中国传媒大学", time: "12 分钟前", avatar: "周", avatarTone: "mint",
    category: "周边旅行", title: "这个周六一起去分界洲岛吗？还差 2 个搭子 🏝️",
    body: "计划早上从园区拼车出发，下午看日落再回来。已有三位同学，想认识不同学校的新朋友！",
    likes: 86, comments: 24, visual: "travel", visualEyebrow: "WEEKEND ESCAPE", visualTitle: "去看一场海岛日落", visualMeta: "分界洲岛 · 周六 08:30",
  },
  {
    id: 2, author: "园区服务中心", school: "官方账号", time: "38 分钟前", avatar: "黎", avatarTone: "teal",
    category: "园区新闻", title: "本周校车时刻表调整：新增晚间 22:10 班次",
    body: "为方便晚间自习同学，8 月 19 日起，教学区至生活区末班车延后。请大家提前 5 分钟候车。",
    likes: 132, comments: 18, visual: "news", visualEyebrow: "CAMPUS SHUTTLE", visualTitle: "晚间班次已更新", visualMeta: "8 月 19 日起执行", official: true,
  },
  {
    id: 3, author: "阿黎吃不饱", school: "北京体育大学", time: "1 小时前", avatar: "吃", avatarTone: "sand",
    category: "美食推荐", title: "二食堂这碗陵水酸粉，真的值得专门跑一趟",
    body: "酸甜刚好，鱼饼和鱿鱼干给得很足。学生价 12 元，避开十二点高峰基本不用排队。",
    likes: 214, comments: 47, visual: "food", visualEyebrow: "今日探店", visualTitle: "酸、香、脆，一口到位", visualMeta: "二食堂 1F · 人均 ¥12",
  },
  {
    id: 4, author: "黎安羽毛球社", school: "跨校联合社团", time: "2 小时前", avatar: "羽", avatarTone: "blue",
    category: "社团组织", title: "零基础友好！周三晚羽毛球新手局开放报名",
    body: "我们提供球拍和基础教学，想运动、想认识新朋友都欢迎。限 16 人，场地费 AA。",
    likes: 63, comments: 31, visual: "club", visualEyebrow: "NEW MEMBER NIGHT", visualTitle: "挥拍，也挥走陌生感", visualMeta: "风雨球场 · 周三 19:30",
  },
  {
    id: 5, author: "夏同学", school: "中央民族大学", time: "3 小时前", avatar: "夏", avatarTone: "rose",
    category: "恋爱交友", title: "想找一起晚饭后散步、交换歌单的朋友",
    body: "研一，慢热但好聊。最近在循环房东的猫和落日飞车，如果你也喜欢散步看海，可以从一杯咖啡开始。",
    likes: 98, comments: 42,
  },
];

const points = [
  { name: "共享图书馆", type: "学习", detail: "开放至 23:00 · 当前较空", x: "48%", y: "38%", icon: "书" },
  { name: "二食堂", type: "美食", detail: "营业至 21:30 · 海南粉推荐", x: "25%", y: "67%", icon: "食" },
  { name: "风雨球场", type: "运动", detail: "今日 19:00 后有空场", x: "70%", y: "62%", icon: "动" },
  { name: "校车总站", type: "出行", detail: "下一班 18:20 发车", x: "79%", y: "25%", icon: "车" },
];

export default function Home() {
  const [activeChannel, setActiveChannel] = useState<Channel>("全部");
  const [activeTab, setActiveTab] = useState("推荐");
  const [query, setQuery] = useState("");
  const [posts, setPosts] = useState(initialPosts);
  const [liked, setLiked] = useState<number[]>([]);
  const [saved, setSaved] = useState<number[]>([]);
  const [modal, setModal] = useState<"composer" | "map" | "verify" | "rules" | null>(null);
  const [mapPoint, setMapPoint] = useState(0);
  const [toast, setToast] = useState("");

  const visiblePosts = useMemo(() => {
    let result = activeChannel === "全部" ? posts : posts.filter((post) => post.category === activeChannel);
    const keyword = query.trim().toLowerCase();
    if (keyword) result = result.filter((post) => `${post.title}${post.body}${post.author}${post.school}${post.category}`.toLowerCase().includes(keyword));
    if (activeTab === "最新") return [...result].sort((a, b) => b.id - a.id);
    if (activeTab === "关注") return result.filter((post) => post.official || [1, 4].includes(post.id));
    return result;
  }, [activeChannel, activeTab, posts, query]);

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2200);
  }

  function toggleLike(id: number) {
    setLiked((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  function toggleSave(id: number) {
    const adding = !saved.includes(id);
    setSaved((current) => adding ? [...current, id] : current.filter((item) => item !== id));
    notify(adding ? "已收藏到个人主页" : "已取消收藏");
  }

  function chooseChannel(channel: Channel) {
    setActiveChannel(channel);
    document.querySelector("#feed")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function publishPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const title = String(data.get("title") || "").trim();
    const body = String(data.get("body") || "").trim();
    const category = String(data.get("category") || "园区日常") as Channel;
    if (!title || !body) return;
    setPosts((current) => [{ id: Date.now(), author: "林同学", school: "已认证园区学生", time: "刚刚", avatar: "林", avatarTone: "sand", category, title, body, likes: 0, comments: 0 }, ...current]);
    setActiveChannel("全部");
    setActiveTab("最新");
    setModal(null);
    notify("发布成功，已出现在最新动态");
  }

  return (
    <main className="app-shell" id="top">
      <header className="topbar">
        <button className="mobile-menu icon-button" aria-label="打开板块菜单" title="板块菜单"><Menu size={20} /></button>
        <a className="brand" href="#top" aria-label="椰岛同学会首页">
          <span className="brand-mark">屿</span><span>椰岛同学会</span>
        </a>
        <label className="search">
          <Search size={17} aria-hidden="true" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="搜索帖子、同学或社团" placeholder="搜索帖子、同学或社团…" />
          {query ? <button className="clear-search" onClick={() => setQuery("")} type="button" aria-label="清空搜索"><X size={15} /></button> : <kbd>⌘ K</kbd>}
        </label>
        <nav className="top-actions" aria-label="账户操作">
          <button className="icon-button tooltip" data-tip="私信" aria-label="私信" onClick={() => notify("暂时没有新私信")}><MessageCircle size={19} /></button>
          <button className="icon-button tooltip has-dot" data-tip="通知" aria-label="通知" onClick={() => notify("你有 3 条园区通知")}><Bell size={19} /></button>
          <button className="avatar-button tooltip" data-tip="个人主页" aria-label="打开个人资料" onClick={() => notify("个人主页功能即将开放")}>林</button>
        </nav>
      </header>

      <div className="workspace">
        <aside className="sidebar">
          <p className="eyebrow">探索园区</p>
          <nav className="channel-list" aria-label="社区板块">
            {channels.map(({ name, count, icon: Icon }) => (
              <button className={activeChannel === name ? "channel active" : "channel"} onClick={() => chooseChannel(name)} key={name} aria-current={activeChannel === name ? "page" : undefined}>
                <Icon className="channel-icon" size={17} strokeWidth={2} /><span>{name === "全部" ? "全部动态" : name}</span><small>{count}</small>
              </button>
            ))}
          </nav>
          <div className="campus-card">
            <span className="campus-art"><ShieldCheck size={21} /></span>
            <strong>让园区生活更有连接</strong>
            <p>校园身份审核，共建真实、友善的跨校社区。</p>
            <button onClick={() => setModal("rules")}>查看社区公约 <ChevronRight size={13} /></button>
          </div>
          <p className="side-footer">隐私保护 · 举报中心<br />椰岛同学会 prototype · 2026</p>
        </aside>

        <section className="feed" id="feed">
          <div className="welcome-panel">
            <div>
              <span className="verified-pill"><TicketCheck size={13} /> 仅限园区学生</span>
              <h1>下午好，林同学 <span aria-hidden="true">👋</span></h1>
              <p>看看今天黎安国际教育创新试验区里，大家都在聊什么。</p>
            </div>
            <button className="primary-button" onClick={() => setModal("composer")}><Plus size={17} /> 发布帖子</button>
          </div>

          <div className="mobile-channel-strip" aria-label="快速选择板块">
            {channels.slice(1).map(({ name }) => <button key={name} onClick={() => chooseChannel(name)} className={activeChannel === name ? "active" : ""}>{name}</button>)}
          </div>

          <div className="feed-controls">
            <div className="feed-tabs" role="tablist" aria-label="帖子排序">
              {["推荐", "最新", "关注"].map((tab) => <button key={tab} className={activeTab === tab ? "selected" : ""} onClick={() => setActiveTab(tab)} role="tab" aria-selected={activeTab === tab}>{tab}</button>)}
            </div>
            <span>{visiblePosts.length} 条动态</span>
          </div>

          {query && <div className="results-note"><Search size={14} /> “{query}” 的搜索结果 <button onClick={() => setQuery("")}>清除</button></div>}

          <div className="post-list">
            {visiblePosts.map((post) => (
              <article className="post-card" key={post.id}>
                <div className="post-header">
                  <span className={`post-avatar ${post.avatarTone}`}>{post.avatar}</span>
                  <div className="post-author"><strong>{post.author} {post.official && <span className="official-check"><Check size={9} /></span>}</strong><small>{post.school} · {post.time}</small></div>
                  <span className={`topic-tag tag-${post.category}`}># {post.category}</span>
                  <button className="more-button" aria-label="更多操作" title="更多操作" onClick={() => notify("可以举报、屏蔽或复制链接")}><MoreHorizontal size={18} /></button>
                </div>
                <h2>{post.title}</h2>
                <p>{post.body}</p>
                {post.visual && (
                  <div className={`post-visual ${post.visual}`} role="img" aria-label={`${post.visualTitle}配图`}>
                    <span>{post.visualEyebrow}</span><strong>{post.visualTitle}</strong><small>{post.visualMeta}</small>
                    {post.visual === "travel" && <span className="visual-sun" />}
                    {post.visual === "food" && <UtensilsCrossed className="visual-icon" />}
                    {post.visual === "news" && <Bus className="visual-icon" />}
                    {post.visual === "club" && <Club className="visual-icon" />}
                  </div>
                )}
                <footer>
                  <div>
                    <button className={liked.includes(post.id) ? "liked" : ""} onClick={() => toggleLike(post.id)} aria-label={liked.includes(post.id) ? "取消点赞" : "点赞"}><Heart size={17} fill={liked.includes(post.id) ? "currentColor" : "none"} /> {post.likes + (liked.includes(post.id) ? 1 : 0)}</button>
                    <button onClick={() => notify("评论区将在正式版接入")} aria-label="查看评论"><MessageCircle size={17} /> {post.comments}</button>
                    <button onClick={() => notify("帖子链接已准备好分享")} aria-label="分享帖子"><Send size={16} /> 分享</button>
                  </div>
                  <button className={saved.includes(post.id) ? "saved" : ""} onClick={() => toggleSave(post.id)} aria-label={saved.includes(post.id) ? "取消收藏" : "收藏"}><Bookmark size={17} fill={saved.includes(post.id) ? "currentColor" : "none"} /></button>
                </footer>
              </article>
            ))}
            {visiblePosts.length === 0 && <div className="empty-state"><Search size={26} /><h2>暂时没找到相关帖子</h2><p>换个关键词，或者去其他板块看看吧。</p><button onClick={() => { setQuery(""); setActiveChannel("全部"); }}>查看全部动态</button></div>}
          </div>
        </section>

        <aside className="right-rail">
          <button className="rail-card identity-card" onClick={() => setModal("verify")}>
            <span className="identity-icon"><ShieldCheck size={20} /></span><span><strong>校园身份已认证</strong><small>跨校交流更安心</small></span><ChevronRight size={15} />
          </button>
          <section className="rail-card">
            <div className="section-heading"><h2><Sparkles size={15} /> 园区热榜</h2><button onClick={() => notify("热榜已更新")}><RefreshCw size={12} /> 换一换</button></div>
            <ol className="hot-list">
              <li onClick={() => { setQuery("海南粉"); window.scrollTo({ top: 0, behavior: "smooth" }); }}><b>1</b><span>哪家食堂的海南粉最正宗？<small>2.8k 热度</small></span></li>
              <li onClick={() => { setQuery("羽毛球"); window.scrollTo({ top: 0, behavior: "smooth" }); }}><b>2</b><span>求组队：园区羽毛球新手局<small>1.9k 热度</small></span></li>
              <li onClick={() => { setQuery("校车"); window.scrollTo({ top: 0, behavior: "smooth" }); }}><b>3</b><span>最新校车时刻表更新啦<small>1.2k 热度</small></span></li>
              <li onClick={() => chooseChannel("恋爱交友")}><b>4</b><span>在黎安认识新朋友是什么体验？<small>986 热度</small></span></li>
            </ol>
          </section>
          <section className="rail-card map-card">
            <div className="section-heading"><h2><MapPin size={15} /> 园区地图</h2><button onClick={() => setModal("map")}>展开 <ChevronRight size={12} /></button></div>
            <button className="mini-map" aria-label="打开园区地图" onClick={() => setModal("map")}>
              <span className="road road-a" /><span className="road road-b" />
              <b className="pin p1">食堂</b><b className="pin p2">图书馆</b><b className="pin p3">宿舍</b><LocateFixed className="my-location" size={14} />
            </button>
          </section>
          <section className="rail-card event-card">
            <div className="event-date"><b>21</b><span>AUG</span></div>
            <div><small>本周四 · 19:00</small><strong>跨校夏夜市集</strong><p>椰林广场 · 32 人感兴趣</p></div>
            <button aria-label="关注活动" title="关注活动" onClick={() => notify("已关注跨校夏夜市集")}><Plus size={16} /></button>
          </section>
        </aside>
      </div>

      <nav className="mobile-bottom-nav" aria-label="移动端主导航">
        <button className="active" onClick={() => chooseChannel("全部")}><HomeIcon size={19} /><span>首页</span></button>
        <button onClick={() => setModal("map")}><Map size={19} /><span>地图</span></button>
        <button className="mobile-create" onClick={() => setModal("composer")} aria-label="发布帖子"><Plus size={23} /></button>
        <button onClick={() => setActiveTab("关注")}><Compass size={19} /><span>关注</span></button>
        <button onClick={() => notify("个人主页功能即将开放")}><UserRound size={19} /><span>我的</span></button>
      </nav>

      {modal === "composer" && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setModal(null)}>
          <section className="modal composer-modal" role="dialog" aria-modal="true" aria-labelledby="composer-title" onMouseDown={(event) => event.stopPropagation()}>
            <div className="modal-header"><div><span>SHARE WITH CAMPUS</span><h2 id="composer-title">发布新帖子</h2></div><button onClick={() => setModal(null)} aria-label="关闭"><X size={20} /></button></div>
            <form onSubmit={publishPost}>
              <label>选择板块<select name="category" defaultValue={activeChannel === "全部" ? "园区日常" : activeChannel}>{channels.slice(1).map(({ name }) => <option key={name}>{name}</option>)}</select></label>
              <label>标题<input name="title" required maxLength={42} placeholder="一句话讲清楚你想聊什么" /></label>
              <label>正文<textarea name="body" required maxLength={500} rows={5} placeholder="分享细节，让更多同学参与讨论…" /></label>
              <div className="composer-tools"><button type="button" onClick={() => notify("正式版可上传最多 9 张图片")}><ImagePlus size={17} /> 添加图片</button><span>友善发言，保护个人隐私</span></div>
              <button className="submit-button" type="submit"><Send size={16} /> 确认发布</button>
            </form>
          </section>
        </div>
      )}

      {modal === "map" && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setModal(null)}>
          <section className="modal map-modal" role="dialog" aria-modal="true" aria-labelledby="map-title" onMouseDown={(event) => event.stopPropagation()}>
            <div className="modal-header"><div><span>LI&apos;AN CAMPUS</span><h2 id="map-title">园区探索地图</h2></div><button onClick={() => setModal(null)} aria-label="关闭"><X size={20} /></button></div>
            <div className="map-layout">
              <div className="poi-list">
                <label><Search size={15} /><input placeholder="搜索教学楼、食堂或设施" /></label>
                {points.map((point, index) => <button className={mapPoint === index ? "active" : ""} key={point.name} onClick={() => setMapPoint(index)}><span>{point.icon}</span><span><strong>{point.name}</strong><small>{point.detail}</small></span><ChevronRight size={15} /></button>)}
              </div>
              <div className="full-map">
                <span className="map-water">黎安港</span><span className="map-path path-one" /><span className="map-path path-two" /><span className="map-path path-three" />
                {[0, 1, 2, 3, 4, 5].map((item) => <span className={`map-building building-${item}`} key={item} />)}
                {points.map((point, index) => <button key={point.name} className={mapPoint === index ? "map-pin active" : "map-pin"} style={{ left: point.x, top: point.y }} onClick={() => setMapPoint(index)} aria-label={point.name}><MapPin size={16} /><span>{point.name}</span></button>)}
                <div className="map-detail"><span>{points[mapPoint].icon}</span><div><strong>{points[mapPoint].name}</strong><small>{points[mapPoint].detail}</small></div><button onClick={() => notify("路线已规划，步行约 8 分钟")}><LocateFixed size={14} /> 去这里</button></div>
              </div>
            </div>
          </section>
        </div>
      )}

      {modal === "verify" && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setModal(null)}>
          <section className="modal verify-modal" role="dialog" aria-modal="true" aria-labelledby="verify-title" onMouseDown={(event) => event.stopPropagation()}>
            <div className="modal-header"><div><span>STUDENT VERIFIED</span><h2 id="verify-title">校园身份认证</h2></div><button onClick={() => setModal(null)} aria-label="关闭"><X size={20} /></button></div>
            <div className="verify-hero"><span><ShieldCheck size={26} /></span><div><strong>真实身份，只展示你愿意公开的部分</strong><p>学号和证件照片仅用于审核，其他用户只能看到学校与认证标识。</p></div></div>
            <div className="verify-grid">
              <div className="verify-steps">
                <h3>认证流程</h3>
                <div><span>1</span><p><strong>选择入驻院校</strong><small>填写学校、姓名与学号</small></p></div>
                <div><span>2</span><p><strong>上传在读证明</strong><small>学生证或教务系统截图</small></p></div>
                <div><span>3</span><p><strong>人工复核</strong><small>通常在 24 小时内完成</small></p></div>
                <p className="privacy-note"><LockKeyhole size={14} /> 敏感材料审核后 7 天内自动删除</p>
              </div>
              <div className="price-box">
                <span className="price-badge">学生友好价</span><p>认证服务费</p><strong><small>¥</small> 6 <em>/ 学期</em></strong>
                <ul><li><Check size={13} /> 无广告浏览与发帖</li><li><Check size={13} /> 加入交友与社团板块</li><li><Check size={13} /> 身份徽章与举报优先处理</li></ul>
                <button onClick={() => notify("演示版不收集证件，也不会产生费用")}><FileCheck2 size={16} /> 开始认证</button><small>不自动续费 · 困难学生可申请减免</small>
              </div>
            </div>
            <div className="org-price"><Crown size={17} /><div><strong>社团/学生组织认证：¥19.9 / 月</strong><p>包含官方主页、活动发布、报名管理和数据统计，首月免费。</p></div><button onClick={() => notify("已记录社团认证意向")}>了解更多</button></div>
          </section>
        </div>
      )}

      {modal === "rules" && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setModal(null)}>
          <section className="modal rules-modal" role="dialog" aria-modal="true" aria-labelledby="rules-title" onMouseDown={(event) => event.stopPropagation()}>
            <div className="modal-header"><div><span>COMMUNITY FIRST</span><h2 id="rules-title">我们的社区公约</h2></div><button onClick={() => setModal(null)} aria-label="关闭"><X size={20} /></button></div>
            <div className="rules-grid"><div><Heart size={20} /><strong>友善交流</strong><p>尊重每个学校、专业和个体的不同。</p></div><div><ShieldCheck size={20} /><strong>保护隐私</strong><p>不公开他人的联系方式、住址或证件。</p></div><div><CircleHelp size={20} /><strong>真实有用</strong><p>注明信息来源，不传播未经证实的消息。</p></div><div><Megaphone size={20} /><strong>商业透明</strong><p>推广与团购需明确标注，不刷屏、不诱导。</p></div></div>
            <button className="submit-button" onClick={() => setModal(null)}>我知道了</button>
          </section>
        </div>
      )}

      {toast && <div className="toast" role="status"><Check size={15} /> {toast}</div>}
    </main>
  );
}
