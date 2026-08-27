"use client";

import { FormEvent, useEffect, useMemo, useRef, useState, type ComponentType, type CSSProperties } from "react";

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

type IconProps = { size?: number; className?: string; style?: CSSProperties; fill?: string; strokeWidth?: number };
function symbolIcon(glyph: string) {
  return function SymbolIcon({ size = 16, className = "", style }: IconProps) {
    return <span className={`glyph-icon ${className}`} style={{ width: size, height: size, fontSize: Math.max(11, size * .86), ...style }} aria-hidden="true">{glyph}</span>;
  };
}

function CommentThreadIcon({ size = 17, className = "", style }: IconProps) {
  return <span className={`comment-thread-icon ${className}`} style={{ width: size, height: size, ...style }} aria-hidden="true"><i /><i /><i /></span>;
}

function NotificationIcon({ size = 18, className = "", style }: IconProps) {
  return <span className={`notification-icon ${className}`} style={{ width: size, height: size, ...style }} aria-hidden="true"><i /></span>;
}

const Bell = symbolIcon("♢"), Bookmark = symbolIcon("◇"), Bus = symbolIcon("▰"), Check = symbolIcon("✓"), ChevronRight = symbolIcon("›"),
  CircleHelp = symbolIcon("?"), Club = symbolIcon("◎"), Coffee = symbolIcon("☕"), Compass = symbolIcon("✦"), Crown = symbolIcon("♕"),
  FileCheck2 = symbolIcon("▣"), Heart = symbolIcon("♡"), HomeIcon = symbolIcon("⌂"), ImagePlus = symbolIcon("▧"), LocateFixed = symbolIcon("⌖"),
  LockKeyhole = symbolIcon("◆"), MapIcon = symbolIcon("⌘"), MapPin = symbolIcon("●"), Megaphone = symbolIcon("◁"), Menu = symbolIcon("≡"),
  MessageCircle = symbolIcon("○"), MoreHorizontal = symbolIcon("···"), Newspaper = symbolIcon("▤"), Plus = symbolIcon("＋"), RefreshCw = symbolIcon("↻"),
  Search = symbolIcon("⌕"), Send = symbolIcon("↗"), ShieldCheck = symbolIcon("✓"), Sparkles = symbolIcon("✦"), TentTree = symbolIcon("△"),
  TicketCheck = symbolIcon("◉"), UserRound = symbolIcon("○"), Users = symbolIcon("◎"), UtensilsCrossed = symbolIcon("⊹"), X = symbolIcon("×");

type Channel = "全部" | "园区日常" | "园区新闻" | "园区地图" | "美食推荐" | "恋爱交友" | "社团组织" | "周边旅行" | "园区互助";
type HelpType = "全部互助" | "失物招领" | "二手闲置" | "拼车搭子" | "临时求助";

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
  views?: number;
  visual?: "travel" | "food" | "news" | "club";
  visualEyebrow?: string;
  visualTitle?: string;
  visualMeta?: string;
  official?: boolean;
  helpType?: Exclude<HelpType, "全部互助">;
  ownedByCurrentUser?: boolean;
};

type CommunityComment = {
  id: number;
  postId: number;
  author: string;
  school: string;
  time: string;
  avatar: string;
  avatarTone: string;
  body: string;
  likes: number;
  replyTo?: string;
  authorLiked?: boolean;
  ownedByCurrentUser?: boolean;
};

type CommunityProfile = {
  userId: string;
  email: string;
  displayName: string;
  school: string;
  grade: string;
  bio: string;
  avatar: string;
  avatarTone: string;
  verificationStatus: "unverified" | "pending" | "verified" | "rejected";
  role?: "user" | "admin";
};

type CommunitySnapshot = {
  authenticated: boolean;
  profile: CommunityProfile | null;
  posts: Post[];
  comments: CommunityComment[];
  likeCounts: Record<string, number>;
  commentCounts: Record<string, number>;
  likedPostIds: number[];
  savedPostIds: number[];
  joinedEventIds: number[];
  channelCounts: Record<string, number> & { all: number };
  hotPosts: HotPost[];
};

type HotPost = { id: number; title: string; category: Channel; views: number; likes: number; comments: number; heat: number };

type ChatMessage = { id: number; fromMe?: boolean; body: string; time: string };
type ChatContact = { id: number; name: string; school: string; avatar: string; avatarTone: string; last: string; time: string; unread: number; online?: boolean; messages: ChatMessage[] };
type CampusNotification = { id: number; title: string; body: string; time: string; kind: "互动" | "园区" | "系统" };
type CampusEvent = { id: number; day: string; weekday: string; month: string; category: "市集" | "运动" | "分享" | "公益"; title: string; organizer: string; venue: string; time: string; joined: number; capacity: number; description: string };

const channels: { name: Channel; icon: ComponentType<IconProps> }[] = [
  { name: "全部", icon: HomeIcon },
  { name: "园区日常", icon: Coffee },
  { name: "园区新闻", icon: Newspaper },
  { name: "园区地图", icon: MapIcon },
  { name: "美食推荐", icon: UtensilsCrossed },
  { name: "恋爱交友", icon: Heart },
  { name: "社团组织", icon: Users },
  { name: "周边旅行", icon: TentTree },
  { name: "园区互助", icon: CircleHelp },
];

const helpTypes: HelpType[] = ["全部互助", "失物招领", "二手闲置", "拼车搭子", "临时求助"];

const initialPosts: Post[] = [
  {
    id: 1, author: "周末不宅社", school: "中国传媒大学", time: "12 分钟前", avatar: "周", avatarTone: "mint",
    category: "周边旅行", title: "这个周六一起去分界洲岛吗？还差 2 个搭子 🏝️",
    body: "计划早上从园区拼车出发，下午看日落再回来。已有三位同学，想认识不同学校的新朋友！",
    likes: 86, comments: 24, visual: "travel", visualEyebrow: "周末搭子", visualTitle: "去看一场海岛日落", visualMeta: "分界洲岛 · 周六 08:30",
  },
  {
    id: 2, author: "园区服务中心", school: "官方账号", time: "38 分钟前", avatar: "黎", avatarTone: "teal",
    category: "园区新闻", title: "本周校车时刻表调整：新增晚间 22:10 班次",
    body: "为方便晚间自习同学，8 月 19 日起，教学区至生活区末班车延后。请大家提前 5 分钟候车。",
    likes: 132, comments: 18, visual: "news", visualEyebrow: "园区交通", visualTitle: "晚间班次已更新", visualMeta: "8 月 19 日起执行", official: true,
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
    likes: 63, comments: 31, visual: "club", visualEyebrow: "社团招新", visualTitle: "挥拍，也挥走陌生感", visualMeta: "风雨球场 · 周三 19:30",
  },
  {
    id: 5, author: "夏同学", school: "中央民族大学", time: "3 小时前", avatar: "夏", avatarTone: "rose",
    category: "恋爱交友", title: "想找一起晚饭后散步、交换歌单的朋友",
    body: "研一，慢热但好聊。最近在循环房东的猫和落日飞车，如果你也喜欢散步看海，可以从一杯咖啡开始。",
    likes: 98, comments: 42,
  },
  {
    id: 6, author: "许同学", school: "天津大学", time: "25 分钟前", avatar: "许", avatarTone: "blue",
    category: "园区互助", helpType: "失物招领", title: "共享图书馆捡到一张校园卡，已交到一楼服务台",
    body: "卡面姓名已做遮挡，失主可以带本人有效证件去服务台核对领取。请不要在评论区公开学号或联系方式。",
    likes: 41, comments: 9,
  },
  {
    id: 7, author: "梁同学", school: "北京邮电大学", time: "52 分钟前", avatar: "梁", avatarTone: "sand",
    category: "园区互助", helpType: "二手闲置", title: "出一盏宿舍书桌灯，九成新，35 元可园区面交",
    body: "三档亮度、Type-C 供电，搬宿舍用不上了。生活区或教学区都可以约时间当面确认后再交易。",
    likes: 18, comments: 12,
  },
  {
    id: 8, author: "周末回家", school: "中央民族大学", time: "1 小时前", avatar: "车", avatarTone: "mint",
    category: "园区互助", helpType: "拼车搭子", title: "周五 17:40 从园区去陵水站，还差两位同学",
    body: "18:36 的动车，计划提前约一小时出发，车费大家按平台订单均摊。只在园区公共区域集合。",
    likes: 27, comments: 15,
  },
  {
    id: 9, author: "林同学", school: "中国传媒大学", time: "4 小时前", avatar: "林", avatarTone: "sand",
    category: "园区日常", title: "共享图书馆三楼靠窗的位置，傍晚光线很好",
    body: "最近发现六点前后人不多，既能看到港湾晚霞也很安静。离开座位记得带走水杯和纸巾。",
    likes: 56, comments: 11,
  },
];

const initialComments: CommunityComment[] = [
  { id: 101, postId: 1, author: "江同学", school: "天津大学", time: "8 分钟前", avatar: "江", avatarTone: "blue", body: "我和室友两个人想去，可以一起拼车。方便的话发一下大致预算和返程时间？", likes: 12 },
  { id: 102, postId: 1, author: "周末不宅社", school: "中国传媒大学", time: "5 分钟前", avatar: "周", avatarTone: "mint", body: "可以！往返车费预计人均 55 元左右，晚七点前回园区，我稍后把完整行程放在置顶评论。", likes: 9, replyTo: "江同学", authorLiked: true },
  { id: 201, postId: 2, author: "程同学", school: "北京邮电大学", time: "19 分钟前", avatar: "程", avatarTone: "sand", body: "晚班车周末也有吗？如果周五实验结束得晚，这一班很有用。", likes: 7 },
  { id: 202, postId: 2, author: "园区服务中心", school: "官方账号", time: "13 分钟前", avatar: "黎", avatarTone: "teal", body: "周五、周六均正常运行，法定节假日调整会提前在园区新闻板块通知。", likes: 15, replyTo: "程同学", authorLiked: true },
  { id: 301, postId: 3, author: "唐同学", school: "中央民族大学", time: "34 分钟前", avatar: "唐", avatarTone: "rose", body: "加一点黄灯笼辣椒更香，不过第一次吃建议少放，后劲挺足。", likes: 23 },
  { id: 601, postId: 6, author: "园区服务台", school: "园区公共服务", time: "16 分钟前", avatar: "服", avatarTone: "teal", body: "已登记保管。失主请在今晚 21:30 前到共享图书馆一楼服务台核验领取。", likes: 18, authorLiked: true },
  { id: 701, postId: 7, author: "孟同学", school: "中国传媒大学", time: "31 分钟前", avatar: "孟", avatarTone: "mint", body: "想要，今晚八点教学区可以看看吗？如果没问题就直接带走。", likes: 3 },
  { id: 801, postId: 8, author: "顾同学", school: "北京体育大学", time: "42 分钟前", avatar: "顾", avatarTone: "blue", body: "同一班动车，算我一个。建议在图书馆门口集合，位置更好找。", likes: 6 },
  { id: 901, postId: 9, author: "夏同学", school: "中央民族大学", time: "3 小时前", avatar: "夏", avatarTone: "rose", body: "上周也坐过那里，插座在桌子下方，第一次去的同学可以留意一下。", likes: 8 },
];

const initialChats: ChatContact[] = [
  { id: 1, name: "周末不宅社", school: "中国传媒大学", avatar: "周", avatarTone: "mint", last: "行程表发你啦，集合地点在椰林广场。", time: "刚刚", unread: 2, online: true, messages: [
    { id: 11, body: "你好，看到你收藏了分界洲岛的帖子，要一起吗？", time: "17:42" },
    { id: 12, fromMe: true, body: "想去！可以发一下完整行程吗？", time: "17:46" },
    { id: 13, body: "行程表发你啦，集合地点在椰林广场。", time: "17:48" },
  ] },
  { id: 2, name: "孟同学", school: "中国传媒大学", avatar: "孟", avatarTone: "blue", last: "今晚八点教学区见，可以先验货。", time: "16:21", unread: 1, messages: [
    { id: 21, fromMe: true, body: "书桌灯还在吗？我想今晚看看。", time: "16:17" },
    { id: 22, body: "还在，今晚八点教学区见，可以先验货。", time: "16:21" },
  ] },
  { id: 3, name: "园区服务中心", school: "官方账号", avatar: "黎", avatarTone: "teal", last: "你的校园身份认证已通过。", time: "昨天", unread: 0, messages: [
    { id: 31, body: "你的校园身份认证已通过，认证标识已生效。请继续遵守社区公约。", time: "昨天 14:08" },
  ] },
];

const initialNotifications: CampusNotification[] = [
  { id: 1, title: "夏同学回复了你的帖子", body: "上周也坐过那里，插座在桌子下方……", time: "3 小时前", kind: "互动" },
  { id: 2, title: "你收藏的帖子有新进展", body: "分界洲岛周末搭子还剩 1 个名额。", time: "1 小时前", kind: "互动" },
  { id: 3, title: "园区晚间校车调整", body: "8 月 19 日起新增 22:10 班次。", time: "38 分钟前", kind: "园区" },
  { id: 4, title: "校园身份认证成功", body: "你的认证标识已生效，有效期至 2027 年 8 月。", time: "昨天", kind: "系统" },
];

const campusEvents: CampusEvent[] = [
  { id: 1, day: "21", weekday: "周四", month: "8月", category: "市集", title: "黎安跨校夏夜市集", organizer: "园区学生联合会", venue: "椰林广场", time: "19:00—21:30", joined: 32, capacity: 60, description: "校园手作、旧物交换和社团摊位集中开放。报名后可领取入场提醒，摊主需另行提交摊位申请。" },
  { id: 2, day: "22", weekday: "周五", month: "8月", category: "分享", title: "第一次做校园项目：从想法到落地", organizer: "黎安创新社", venue: "公共教学楼 A203", time: "19:30—21:00", joined: 41, capacity: 48, description: "三位跨校项目负责人分享组队、验证需求和寻找资源的真实经验，现场开放提问。" },
  { id: 3, day: "23", weekday: "周六", month: "8月", category: "运动", title: "跨校羽毛球新手友谊赛", organizer: "黎安羽毛球社", venue: "风雨球场", time: "16:00—18:30", joined: 26, capacity: 32, description: "零基础也可以参加，按水平随机分组。现场提供公共球拍，球鞋和饮用水需自备。" },
  { id: 4, day: "24", weekday: "周日", month: "8月", category: "公益", title: "黎安港海岸净滩行动", organizer: "蓝湾环保志愿队", venue: "园区南门集合", time: "08:00—10:30", joined: 54, capacity: 80, description: "统一乘车前往安全开放海岸线，工具和保险由组织方提供，建议穿长裤和防滑鞋。" },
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
  const [helpFilter, setHelpFilter] = useState<HelpType>("全部互助");
  const [query, setQuery] = useState("");
  const [posts, setPosts] = useState<Post[]>([]);
  const [comments, setComments] = useState<CommunityComment[]>([]);
  const [commentPostId, setCommentPostId] = useState<number | null>(null);
  const [replyTo, setReplyTo] = useState("");
  const [chats, setChats] = useState(initialChats);
  const [activeChatId, setActiveChatId] = useState(1);
  const [readNotifications, setReadNotifications] = useState<number[]>([4]);
  const [profileTab, setProfileTab] = useState<"动态" | "收藏">("动态");
  const [eventFilter, setEventFilter] = useState<"全部" | CampusEvent["category"]>("全部");
  const [joinedEvents, setJoinedEvents] = useState<number[]>([]);
  const [channelCounts, setChannelCounts] = useState<Record<string, number> & { all: number }>({ all: 0 });
  const [hotPosts, setHotPosts] = useState<HotPost[]>([]);
  const [profile, setProfile] = useState<CommunityProfile | null>(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [syncState, setSyncState] = useState<"loading" | "ready" | "error">("loading");
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [liked, setLiked] = useState<number[]>([]);
  const [saved, setSaved] = useState<number[]>([]);
  const [modal, setModal] = useState<"composer" | "comments" | "events" | "inbox" | "notifications" | "platforms" | "profile" | "profileEdit" | "map" | "verify" | "rules" | "report" | "deletion" | null>(null);
  const [reportTarget, setReportTarget] = useState<{ entityType: "post" | "comment"; entityId: number } | null>(null);
  const [mapPoint, setMapPoint] = useState(0);
  const [toast, setToast] = useState("");
  const viewedPostIds = useRef(new Set<number>());

  const visiblePosts = useMemo(() => {
    let result = activeChannel === "全部" ? posts : posts.filter((post) => post.category === activeChannel);
    if (activeChannel === "园区互助" && helpFilter !== "全部互助") result = result.filter((post) => post.helpType === helpFilter);
    const keyword = query.trim().toLowerCase();
    if (keyword) result = result.filter((post) => `${post.title}${post.body}${post.author}${post.school}${post.category}${post.helpType || ""}`.toLowerCase().includes(keyword));
    if (activeTab === "最新") return [...result].sort((a, b) => b.id - a.id);
    if (activeTab === "关注") return result.filter((post) => post.official || [1, 4].includes(post.id));
    return result;
  }, [activeChannel, activeTab, helpFilter, posts, query]);
  const selectedCommentPost = posts.find((post) => post.id === commentPostId);
  const selectedComments = comments.filter((comment) => comment.postId === commentPostId);
  const activeChat = chats.find((chat) => chat.id === activeChatId) || chats[0];
  const unreadNotifications = initialNotifications.filter((item) => !readNotifications.includes(item.id)).length;
  const myPosts = posts.filter((post) => post.ownedByCurrentUser || post.author === profile?.displayName);
  const savedPosts = posts.filter((post) => saved.includes(post.id));
  const visibleEvents = eventFilter === "全部" ? campusEvents : campusEvents.filter((event) => event.category === eventFilter);
  const currentProfile = profile || { displayName: "黎安同学", school: "未填写院校", grade: "", bio: "完成资料后，认识更多园区同学。", avatar: "同", verificationStatus: "unverified" as const };

  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    void loadCommunity();
    const captureInstall = (event: Event) => { event.preventDefault(); setInstallPrompt(event as InstallPromptEvent); };
    window.addEventListener("beforeinstallprompt", captureInstall);
    return () => window.removeEventListener("beforeinstallprompt", captureInstall);
  }, []);

  useEffect(() => {
    if (syncState !== "ready" || posts.length === 0) return;
    const timers = new Map<Element, number>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const id = Number((entry.target as HTMLElement).dataset.postId);
        if (!id || viewedPostIds.current.has(id)) continue;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
          const timer = window.setTimeout(async () => {
            viewedPostIds.current.add(id);
            try {
              const response = await fetch("/api/community", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ action: "view", postId: id }),
              });
              const result = await response.json() as { views?: number };
              if (response.ok && typeof result.views === "number") {
                setPosts((current) => current.map((post) => post.id === id ? { ...post, views: result.views } : post));
              }
            } catch {
              viewedPostIds.current.delete(id);
            }
          }, 1200);
          timers.set(entry.target, timer);
        } else {
          const timer = timers.get(entry.target);
          if (timer) window.clearTimeout(timer);
          timers.delete(entry.target);
        }
      }
    }, { threshold: [0.6] });
    const cards = document.querySelectorAll<HTMLElement>("[data-post-id]");
    cards.forEach((card) => observer.observe(card));
    return () => {
      observer.disconnect();
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [activeChannel, posts, query, syncState]);

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2200);
  }

  async function loadCommunity() {
    try {
      const response = await fetch("/api/community", { cache: "no-store" });
      const data = await response.json() as CommunitySnapshot & { error?: string };
      if (response.status === 401) {
        window.location.href = "/auth?next=%2F";
        return;
      }
      if (!response.ok) throw new Error(data.error || "数据同步失败");
      setPosts(data.posts);
      setComments(data.comments);
      setLiked(data.likedPostIds);
      setSaved(data.savedPostIds);
      setJoinedEvents(data.joinedEventIds);
      setChannelCounts(data.channelCounts);
      setHotPosts(data.hotPosts);
      setProfile(data.profile);
      setAuthenticated(data.authenticated);
      setSyncState("ready");
    } catch {
      setSyncState("error");
    }
  }

  async function apiAction(payload: Record<string, unknown>) {
    const response = await fetch("/api/community", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json() as { error?: string; redirectTo?: string };
    if (response.status === 401) {
      window.location.href = data.redirectTo || "/auth?next=%2F";
      throw new Error("请先登录");
    }
    if (!response.ok) throw new Error(data.error || "操作失败，请稍后重试");
    return data;
  }

  async function toggleLike(id: number) {
    setLiked((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
    try {
      await apiAction({ action: "like", postId: id });
      await loadCommunity();
    } catch (error) {
      await loadCommunity();
      notify(error instanceof Error ? error.message : "点赞失败");
    }
  }

  async function toggleSave(id: number) {
    const adding = !saved.includes(id);
    setSaved((current) => adding ? [...current, id] : current.filter((item) => item !== id));
    try {
      await apiAction({ action: "save", postId: id });
      await loadCommunity();
      notify(adding ? "已同步收藏到个人主页" : "已取消收藏");
    } catch (error) {
      await loadCommunity();
      notify(error instanceof Error ? error.message : "收藏失败");
    }
  }

  function chooseChannel(channel: Channel) {
    setActiveChannel(channel);
    if (channel !== "园区互助") setHelpFilter("全部互助");
    document.querySelector("#feed")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function chooseHelp(type: HelpType) {
    setActiveChannel("园区互助");
    setHelpFilter(type);
    document.querySelector("#feed")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function openComments(postId: number) {
    setCommentPostId(postId);
    setReplyTo("");
    setModal("comments");
  }

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!commentPostId) return;
    const form = event.currentTarget;
    const body = String(new FormData(form).get("comment") || "").trim();
    if (!body) return;
    try {
      await apiAction({ action: "comment", postId: commentPostId, body, replyTo });
      setReplyTo("");
      form.reset();
      await loadCommunity();
      notify("评论已发布并同步");
    } catch (error) {
      notify(error instanceof Error ? error.message : "评论发布失败");
    }
  }

  function openInbox() {
    setChats((current) => current.map((chat) => chat.id === activeChatId ? { ...chat, unread: 0 } : chat));
    setModal("inbox");
  }

  function chooseChat(id: number) {
    setActiveChatId(id);
    setChats((current) => current.map((chat) => chat.id === id ? { ...chat, unread: 0 } : chat));
  }

  function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = String(new FormData(form).get("message") || "").trim();
    if (!body) return;
    setChats((current) => current.map((chat) => chat.id === activeChatId ? { ...chat, last: body, time: "刚刚", messages: [...chat.messages, { id: Date.now(), fromMe: true, body, time: "刚刚" }] } : chat));
    form.reset();
  }

  async function toggleEventRegistration(id: number) {
    const isJoined = joinedEvents.includes(id);
    setJoinedEvents((current) => isJoined ? current.filter((eventId) => eventId !== id) : [...current, id]);
    try {
      await apiAction({ action: "event", eventId: id });
      await loadCommunity();
      notify(isJoined ? "已取消报名" : "报名成功，已同步到账号");
    } catch (error) {
      await loadCommunity();
      notify(error instanceof Error ? error.message : "报名操作失败");
    }
  }

  async function installWebApp() {
    if (!installPrompt) {
      notify("可在浏览器菜单中选择“安装应用”或“添加到主屏幕”");
      return;
    }
    await installPrompt.prompt();
    const result = await installPrompt.userChoice;
    if (result.outcome === "accepted") notify("黎安校际已开始安装");
    setInstallPrompt(null);
  }

  async function publishPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const title = String(data.get("title") || "").trim();
    const body = String(data.get("body") || "").trim();
    const category = String(data.get("category") || "园区日常") as Channel;
    const helpType = String(data.get("helpType") || "临时求助") as Exclude<HelpType, "全部互助">;
    if (!title || !body) return;
    try {
      await apiAction({ action: "post", category, helpType, title, body });
      await loadCommunity();
      setActiveChannel("全部");
      setActiveTab("最新");
      setModal(null);
      notify("发布成功，所有设备均可看到");
    } catch (error) {
      notify(error instanceof Error ? error.message : "发布失败");
    }
  }

  async function deletePost(post: Post) {
    if (!post.ownedByCurrentUser) {
      setReportTarget({ entityType: "post", entityId: post.id });
      setModal("report");
      return;
    }
    if (!window.confirm(`确定删除“${post.title}”吗？删除后普通用户将无法看到。`)) return;
    try {
      await apiAction({ action: "deletePost", postId: post.id });
      await loadCommunity();
      if (commentPostId === post.id) setModal(null);
      notify("帖子已删除");
    } catch (error) {
      notify(error instanceof Error ? error.message : "删除失败");
    }
  }

  async function deleteComment(comment: CommunityComment) {
    if (!comment.ownedByCurrentUser || !window.confirm("确定删除这条评论吗？")) return;
    try {
      await apiAction({ action: "deleteComment", commentId: comment.id });
      await loadCommunity();
      notify("评论已删除");
    } catch (error) {
      notify(error instanceof Error ? error.message : "删除失败");
    }
  }

  function reportComment(comment: CommunityComment) {
    setReportTarget({ entityType: "comment", entityId: comment.id });
    setModal("report");
  }

  async function submitReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reportTarget) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      await apiAction({ action: "report", ...reportTarget, reason: String(data.get("reason") || ""), detail: String(data.get("detail") || "") });
      form.reset();
      setReportTarget(null);
      setModal(null);
      notify("举报已提交，管理员会在后台复核");
    } catch (error) {
      notify(error instanceof Error ? error.message : "举报提交失败");
    }
  }

  async function submitDeletionRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const reason = String(new FormData(form).get("reason") || "");
    try {
      await apiAction({ action: "deletionRequest", reason });
      setModal("profile");
      notify("注销申请已提交，请等待管理员处理");
    } catch (error) {
      notify(error instanceof Error ? error.message : "申请提交失败");
    }
  }

  async function sharePost(post: Post) {
    const text = `${post.title}\n${window.location.origin}`;
    const canShare = typeof navigator.share === "function";
    try {
      if (canShare) await navigator.share({ title: post.title, text: post.body, url: window.location.href });
      else await navigator.clipboard.writeText(text);
      notify(canShare ? "分享面板已打开" : "帖子标题和网址已复制");
    } catch (error) {
      if ((error as { name?: string }).name !== "AbortError") notify("暂时无法分享，请复制浏览器地址");
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>, verification = false) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      await apiAction({
        action: verification ? "verification" : "profile",
        displayName: String(data.get("displayName") || ""),
        school: String(data.get("school") || ""),
        grade: String(data.get("grade") || ""),
        bio: String(data.get("bio") || ""),
      });
      await loadCommunity();
      setModal("profile");
      notify(verification ? "校园资料已免费提交，等待审核" : "个人资料已同步保存");
    } catch (error) {
      notify(error instanceof Error ? error.message : "资料保存失败");
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/auth";
  }

  return (
    <main className="app-shell" id="top">
      <header className="topbar">
        <button className="mobile-menu icon-button" aria-label="打开板块菜单" title="板块菜单"><Menu size={20} /></button>
        <a className="brand" href="#top" aria-label="黎安校际首页">
          <span className="brand-mark" aria-hidden="true"><i className="brand-sun" /><i className="brand-bridge" /><i className="brand-tide tide-one" /><i className="brand-tide tide-two" /></span><span>黎安校际</span>
        </a>
        <label className="search">
          <Search size={17} aria-hidden="true" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="搜索帖子、同学或社团" placeholder="搜索帖子、同学或社团…" />
          {query ? <button className="clear-search" onClick={() => setQuery("")} type="button" aria-label="清空搜索"><X size={15} /></button> : <kbd>⌘ K</kbd>}
        </label>
        <nav className="top-actions" aria-label="账户操作">
          {profile?.role === "admin" && <a className="admin-top-button" href="/admin">管理后台</a>}
          <button className="avatar-button tooltip" data-tip="个人主页" aria-label="打开个人资料" onClick={() => setModal("profile")}>{profile?.avatar || "同"}</button>
        </nav>
      </header>

      <div className="workspace">
        <aside className="sidebar">
          <p className="eyebrow">探索园区</p>
          <nav className="channel-list" aria-label="社区板块">
            {channels.map(({ name, icon: Icon }) => (
              <button className={activeChannel === name ? "channel active" : "channel"} onClick={() => chooseChannel(name)} key={name} aria-current={activeChannel === name ? "page" : undefined}>
                <Icon className="channel-icon" size={17} strokeWidth={2} /><span>{name === "全部" ? "全部动态" : name}</span><small>{formatMetric(name === "全部" ? channelCounts.all : channelCounts[name] || 0)}</small>
              </button>
            ))}
          </nav>
          <div className="campus-card">
            <span className="campus-art"><ShieldCheck size={21} /></span>
            <strong>让园区生活更有连接</strong>
            <p>校园身份审核，共建真实、友善的跨校社区。</p>
            <button onClick={() => setModal("rules")}>查看社区公约 <ChevronRight size={13} /></button>
          </div>
          <p className="side-footer">隐私保护 · 举报中心<br />黎安校际内测版 · 2026</p>
        </aside>

        <section className="feed" id="feed">
          <div className="welcome-panel">
            <div>
              <span className="verified-pill"><TicketCheck size={13} /> 黎安多校学生社区 · 内测中</span>
              <h1>今天园区里，有什么新鲜事？</h1>
              <p>在黎安，连接每一种校园生活。</p>
            </div>
            <div className="welcome-actions"><span className={`sync-status sync-${syncState}`}><i />{syncState === "ready" ? "数据库已同步" : syncState === "error" ? "同步暂时中断" : "正在同步"}</span><button className="primary-button" onClick={() => setModal("composer")}><Plus size={17} /> 发布帖子</button></div>
          </div>

          {!authenticated && syncState === "ready" && <div className="account-banner"><ShieldCheck size={16} /><span><strong>注册登录后进入社区</strong><small>使用手机号和密码即可注册，院校资料可以稍后完善。</small></span><a href="/auth">注册或登录</a></div>}

          <div className="mobile-channel-strip" aria-label="快速选择板块">
            {channels.slice(1).map(({ name }) => <button key={name} onClick={() => chooseChannel(name)} className={activeChannel === name ? "active" : ""}>{name}</button>)}
          </div>

          {activeChannel === "园区互助" && (
            <div className="help-filter-strip" aria-label="筛选互助类型">
              <span className="help-filter-label"><CircleHelp size={15} /> 园区互助</span>
              <div className="help-filter-buttons">{helpTypes.map((type) => <button key={type} className={helpFilter === type ? "active" : ""} onClick={() => setHelpFilter(type)}>{type}</button>)}</div>
            </div>
          )}

          <div className="feed-controls">
            <div className="feed-tabs" role="tablist" aria-label="帖子排序">
              {["推荐", "最新", "关注"].map((tab) => <button key={tab} className={activeTab === tab ? "selected" : ""} onClick={() => setActiveTab(tab)} role="tab" aria-selected={activeTab === tab}>{tab}</button>)}
            </div>
            <span>{visiblePosts.length} 条动态</span>
          </div>

          {query && <div className="results-note"><Search size={14} /> “{query}” 的搜索结果 <button onClick={() => setQuery("")}>清除</button></div>}

          <div className="post-list">
            {visiblePosts.map((post) => (
              <article className="post-card" key={post.id} data-post-id={post.id}>
                <div className="post-header">
                  <span className={`post-avatar ${post.avatarTone}`}>{post.avatar}</span>
                  <div className="post-author"><strong>{post.author} {post.official && <span className="official-check"><Check size={9} /></span>}</strong><small>{post.school} · {post.time}</small></div>
                  {post.helpType && <span className="help-badge">{post.helpType}</span>}
                  <span className={`topic-tag tag-${post.category}`}># {post.category}</span>
                  <button className="more-button" aria-label={post.ownedByCurrentUser ? "删除帖子" : "更多操作"} title={post.ownedByCurrentUser ? "删除帖子" : "更多操作"} onClick={() => void deletePost(post)}><MoreHorizontal size={18} /></button>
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
                    <span className="view-count" title="按登录账号去重的真实浏览人数">◉ {formatMetric(post.views || 0)} 浏览</span>
                    <button className={liked.includes(post.id) ? "liked" : ""} onClick={() => toggleLike(post.id)} aria-label={liked.includes(post.id) ? "取消点赞" : "点赞"}><Heart size={17} fill={liked.includes(post.id) ? "currentColor" : "none"} /> {post.likes + (liked.includes(post.id) ? 1 : 0)}</button>
                    <button onClick={() => openComments(post.id)} aria-label={`查看${post.comments}条评论`}><CommentThreadIcon size={17} /> {post.comments}</button>
                    <button onClick={() => void sharePost(post)} aria-label="分享帖子"><Send size={16} /> 分享</button>
                  </div>
                  <button className={saved.includes(post.id) ? "saved" : ""} onClick={() => toggleSave(post.id)} aria-label={saved.includes(post.id) ? "取消收藏" : "收藏"}><Bookmark size={17} fill={saved.includes(post.id) ? "currentColor" : "none"} /></button>
                </footer>
              </article>
            ))}
            {visiblePosts.length === 0 && <div className="empty-state"><Search size={26} /><h2>{query || activeChannel !== "全部" ? "暂时没找到相关帖子" : "社区还没有帖子"}</h2><p>{query || activeChannel !== "全部" ? "换个关键词，或者去其他板块看看吧。" : "发布第一条园区动态，开启真实的跨校讨论。"}</p><button onClick={() => { if (query || activeChannel !== "全部") { setQuery(""); setActiveChannel("全部"); } else { setModal("composer"); } }}>{query || activeChannel !== "全部" ? "查看全部动态" : "发布第一帖"}</button></div>}
          </div>
        </section>

        <aside className="right-rail">
          <button className="rail-card identity-card" onClick={() => setModal("verify")}>
            <span className="identity-icon"><ShieldCheck size={20} /></span><span><strong>{currentProfile.verificationStatus === "verified" ? "校园身份已认证" : currentProfile.verificationStatus === "pending" ? "校园资料审核中" : "校园资料需更新"}</strong><small>{currentProfile.verificationStatus === "verified" ? "跨校交流更安心" : "点击查看认证进度"}</small></span><ChevronRight size={15} />
          </button>
          <section className="rail-card quick-help-card">
            <div className="section-heading"><h2><CircleHelp size={15} /> 园区互助</h2><button onClick={() => chooseHelp("全部互助")}>查看全部 <ChevronRight size={12} /></button></div>
            <div className="quick-help-grid">
              <button onClick={() => chooseHelp("失物招领")}><span>寻</span>失物招领</button>
              <button onClick={() => chooseHelp("二手闲置")}><span>换</span>二手闲置</button>
              <button onClick={() => chooseHelp("拼车搭子")}><span>行</span>拼车搭子</button>
              <button onClick={() => chooseHelp("临时求助")}><span>帮</span>临时求助</button>
            </div>
          </section>
          <section className="rail-card">
            <div className="section-heading"><h2><Sparkles size={15} /> 园区热榜</h2><button onClick={() => { void loadCommunity(); notify("已读取最新真实数据"); }}><RefreshCw size={12} /> 刷新</button></div>
            <ol className="hot-list">
              {hotPosts.map((post, index) => <li key={post.id} onClick={() => openComments(post.id)}><b>{index + 1}</b><span>{post.title}<small>{formatMetric(post.heat)} 热度 · {formatMetric(post.views)} 浏览 · {post.likes} 赞 · {post.comments} 评</small></span></li>)}
              {hotPosts.length === 0 && <li className="hot-empty"><span>暂时还没有公开帖子<small>发布和真实互动后会自动生成热榜</small></span></li>}
            </ol>
            <p className="hot-method">近 7 天按真实浏览、点赞和评论计算；同一账号浏览仅计 1 次。</p>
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
            <button aria-label="打开活动日历" title="活动日历" onClick={() => setModal("events")}><ChevronRight size={16} /></button>
          </section>
        </aside>
      </div>

      <nav className="mobile-bottom-nav" aria-label="移动端主导航">
        <button className="active" onClick={() => chooseChannel("全部")}><HomeIcon size={19} /><span>首页</span></button>
        <button onClick={() => setModal("map")}><MapIcon size={19} /><span>地图</span></button>
        <button className="mobile-create" onClick={() => setModal("composer")} aria-label="发布帖子"><Plus size={23} /></button>
        <button onClick={() => setModal("events")}><Compass size={19} /><span>活动</span></button>
        <button onClick={() => setModal("profile")}><UserRound size={19} /><span>我的</span></button>
      </nav>

      {modal === "composer" && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setModal(null)}>
          <section className="modal composer-modal" role="dialog" aria-modal="true" aria-labelledby="composer-title" onMouseDown={(event) => event.stopPropagation()}>
            <div className="modal-header"><div><span>发一条校园动态</span><h2 id="composer-title">发布新帖子</h2></div><button onClick={() => setModal(null)} aria-label="关闭"><X size={20} /></button></div>
            <form onSubmit={publishPost}>
              <label>选择板块<select name="category" defaultValue={activeChannel === "全部" ? "园区日常" : activeChannel}>{channels.slice(1).map(({ name }) => <option key={name}>{name}</option>)}</select></label>
              <label>互助类型（选择园区互助时生效）<select name="helpType" defaultValue={helpFilter === "全部互助" ? "临时求助" : helpFilter}>{helpTypes.slice(1).map((type) => <option key={type}>{type}</option>)}</select></label>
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
            <div className="modal-header"><div><span>在黎安不迷路</span><h2 id="map-title">园区探索地图</h2></div><button onClick={() => setModal(null)} aria-label="关闭"><X size={20} /></button></div>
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

      {modal === "comments" && selectedCommentPost && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setModal(null)}>
          <section className="modal comments-modal" role="dialog" aria-modal="true" aria-labelledby="comments-title" onMouseDown={(event) => event.stopPropagation()}>
            <div className="modal-header"><div><span>{selectedCommentPost.comments} 条讨论</span><h2 id="comments-title">评论区</h2></div><button onClick={() => setModal(null)} aria-label="关闭"><X size={20} /></button></div>
            <div className="comment-context"><span># {selectedCommentPost.category}{selectedCommentPost.helpType ? ` · ${selectedCommentPost.helpType}` : ""}</span><strong>{selectedCommentPost.title}</strong><p>{selectedCommentPost.body}</p></div>
            <div className="comment-list">
              {selectedComments.length > 0 ? selectedComments.map((comment) => {
                return <article className="comment-item" key={comment.id}>
                  <span className={`post-avatar ${comment.avatarTone}`}>{comment.avatar}</span>
                  <div className="comment-content">
                    <header><strong>{comment.author}{comment.authorLiked && <span className="author-badge">作者</span>}</strong><small>{comment.school} · {comment.time}</small></header>
                    <p>{comment.replyTo && <span className="reply-target">回复 @{comment.replyTo}：</span>}{comment.body}</p>
                    <footer><button onClick={() => { setReplyTo(comment.author); window.setTimeout(() => document.querySelector<HTMLTextAreaElement>("#comment-input")?.focus(), 0); }}>回复</button>{comment.ownedByCurrentUser ? <button onClick={() => void deleteComment(comment)}>删除</button> : <button onClick={() => reportComment(comment)}>举报</button>}</footer>
                  </div>
                </article>;
              }) : <div className="comment-empty"><CommentThreadIcon size={28} /><strong>还没有同学留言</strong><span>来做第一个认真回复的人吧。</span></div>}
            </div>
            <form className="comment-composer" onSubmit={submitComment}>
              {replyTo && <button type="button" className="replying-to" onClick={() => setReplyTo("")}>回复 @{replyTo} <X size={11} /></button>}
              <div><span className="post-avatar sand">林</span><textarea id="comment-input" name="comment" required maxLength={280} rows={2} placeholder={replyTo ? `回复 @${replyTo}，友善交流…` : "写下你的看法，友善交流…"} /><button type="submit"><Send size={15} /> 发布</button></div>
              <small>请勿公开本人或他人的学号、电话、住址等隐私信息</small>
            </form>
          </section>
        </div>
      )}

      {modal === "events" && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setModal(null)}>
          <section className="modal events-modal" role="dialog" aria-modal="true" aria-labelledby="events-title" onMouseDown={(event) => event.stopPropagation()}>
            <div className="modal-header"><div><span>本周共有 {campusEvents.length} 场跨校活动</span><h2 id="events-title">活动日历</h2></div><button onClick={() => setModal(null)} aria-label="关闭"><X size={20} /></button></div>
            <div className="event-calendar-head">
              <div className="calendar-month"><button onClick={() => notify("已经是当前月份")}>‹</button><strong>2026 年 8 月</strong><button onClick={() => notify("下一月活动正在征集中")}>›</button></div>
              <div className="event-filters">{(["全部", "市集", "运动", "分享", "公益"] as const).map((filter) => <button key={filter} className={eventFilter === filter ? "active" : ""} onClick={() => setEventFilter(filter)}>{filter}</button>)}</div>
            </div>
            <div className="event-list">{visibleEvents.map((event) => {
              const isJoined = joinedEvents.includes(event.id);
              const currentJoined = event.joined + (isJoined ? 1 : 0);
              return <article className="event-item" key={event.id}>
                <div className="event-day"><span>{event.month}</span><strong>{event.day}</strong><small>{event.weekday}</small></div>
                <div className="event-main"><span className={`event-category event-${event.category}`}>{event.category}</span><h3>{event.title}</h3><p>{event.description}</p><div className="event-meta"><span><Users size={13} /> {event.organizer}</span><span><MapPin size={13} /> {event.venue}</span><span><TicketCheck size={13} /> {event.time}</span></div><div className="event-capacity"><span><i style={{ width: `${Math.min(100, currentJoined / event.capacity * 100)}%` }} /></span><small>{currentJoined}/{event.capacity} 人</small></div></div>
                <button className={isJoined ? "joined" : ""} onClick={() => toggleEventRegistration(event.id)}>{isJoined ? <><Check size={13} /> 已报名</> : "立即报名"}</button>
              </article>;
            })}</div>
            <div className="event-footer-note"><ShieldCheck size={14} /><span>仅认证园区学生可报名；活动变更将通过站内通知提醒。</span><button onClick={() => notify("活动发布申请已记录")}>发布活动</button></div>
          </section>
        </div>
      )}

      {modal === "inbox" && activeChat && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setModal(null)}>
          <section className="modal inbox-modal" role="dialog" aria-modal="true" aria-labelledby="inbox-title" onMouseDown={(event) => event.stopPropagation()}>
            <div className="modal-header"><div><span>仅认证同学可发起私信</span><h2 id="inbox-title">消息</h2></div><button onClick={() => setModal(null)} aria-label="关闭"><X size={20} /></button></div>
            <div className="inbox-layout">
              <aside className="conversation-list">
                {chats.map((chat) => <button key={chat.id} className={activeChatId === chat.id ? "active" : ""} onClick={() => chooseChat(chat.id)}><span className={`post-avatar ${chat.avatarTone}`}>{chat.avatar}{chat.online && <i />}</span><span><strong>{chat.name}</strong><small>{chat.last}</small></span><time>{chat.time}</time>{chat.unread > 0 && <b>{chat.unread}</b>}</button>)}
              </aside>
              <section className="chat-panel">
                <header><span className={`post-avatar ${activeChat.avatarTone}`}>{activeChat.avatar}</span><div><strong>{activeChat.name}</strong><small>{activeChat.school}{activeChat.online ? " · 在线" : ""}</small></div><button onClick={() => notify("已开启消息免打扰")}><MoreHorizontal size={18} /></button></header>
                <div className="message-stream">{activeChat.messages.map((message) => <div key={message.id} className={message.fromMe ? "message-row mine" : "message-row"}><span>{message.body}</span><small>{message.time}</small></div>)}</div>
                <form className="message-composer" onSubmit={sendMessage}><input name="message" required maxLength={200} autoComplete="off" placeholder="输入消息，注意保护个人隐私…" /><button type="submit" aria-label="发送消息"><Send size={16} /></button></form>
              </section>
            </div>
          </section>
        </div>
      )}

      {modal === "platforms" && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setModal(null)}>
          <section className="modal platforms-modal" role="dialog" aria-modal="true" aria-labelledby="platforms-title" onMouseDown={(event) => event.stopPropagation()}>
            <div className="modal-header"><div><span>一个社区，三种使用方式</span><h2 id="platforms-title">黎安校际多端入口</h2></div><button onClick={() => setModal(null)} aria-label="关闭"><X size={20} /></button></div>
            <div className="platform-intro"><strong>内容、身份与关系保持一致</strong><p>网页版适合浏览和管理，小程序适合微信内快速使用，App 面向高频消息、活动和地图体验。</p></div>
            <div className="platform-grid">
              <article className="platform-card featured"><span className="platform-symbol web-symbol">WEB</span><div><small>当前版本</small><h3>网页 · Web App</h3><p>电脑与手机浏览器均可使用，也可以安装到桌面或主屏幕。</p></div><button onClick={installWebApp}>{installPrompt ? "立即安装" : "查看安装方式"}</button></article>
              <article className="platform-card"><span className="platform-symbol mini-symbol">微</span><div><small>开发版已创建</small><h3>微信小程序</h3><p>原生小程序项目，包含板块筛选、帖子流、点赞与底部导航。</p></div><button onClick={() => notify("使用微信开发者工具导入 miniprogram 项目即可预览")}>开发版说明</button></article>
              <article className="platform-card"><span className="platform-symbol app-symbol">APP</span><div><small>Expo 测试版</small><h3>iOS · Android App</h3><p>统一移动端首页、活动与个人中心，可继续接入推送和原生地图。</p></div><button onClick={() => notify("App 源码已准备，可用 Expo 在手机上运行")}>测试版说明</button></article>
            </div>
            <div className="platform-footnote"><ShieldCheck size={14} /><span>正式上架前仍需配置微信主体、隐私协议、App 签名与商店开发者账号。</span></div>
          </section>
        </div>
      )}

      {modal === "notifications" && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setModal(null)}>
          <section className="modal notifications-modal" role="dialog" aria-modal="true" aria-labelledby="notifications-title" onMouseDown={(event) => event.stopPropagation()}>
            <div className="modal-header"><div><span>{unreadNotifications ? `${unreadNotifications} 条未读` : "全部已读"}</span><h2 id="notifications-title">通知</h2></div><div className="modal-heading-actions"><button className="mark-read" onClick={() => setReadNotifications(initialNotifications.map((item) => item.id))}>全部已读</button><button onClick={() => setModal(null)} aria-label="关闭"><X size={20} /></button></div></div>
            <div className="notification-list">{initialNotifications.map((item) => { const isRead = readNotifications.includes(item.id); return <button key={item.id} className={isRead ? "read" : ""} onClick={() => setReadNotifications((current) => current.includes(item.id) ? current : [...current, item.id])}><span className={`notification-kind kind-${item.kind}`}>{item.kind.slice(0, 1)}</span><span><strong>{item.title}</strong><p>{item.body}</p><small>{item.time}</small></span>{!isRead && <i />}</button>; })}</div>
          </section>
        </div>
      )}

      {modal === "profile" && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setModal(null)}>
          <section className="modal profile-modal" role="dialog" aria-modal="true" aria-labelledby="profile-title" onMouseDown={(event) => event.stopPropagation()}>
            <div className="modal-header profile-header-actions"><div><span>我的校园主页</span><h2 id="profile-title">个人中心</h2></div><div className="profile-account-actions">{profile?.role === "admin" && <a href="/admin">管理后台</a>}<button onClick={() => setModal("deletion")}>注销账号</button><button className="logout-button" onClick={logout}>退出登录</button><button onClick={() => setModal(null)} aria-label="关闭"><X size={20} /></button></div></div>
            <div className="profile-hero"><span className="profile-avatar">{currentProfile.avatar}<i><Check size={10} /></i></span><div><h3>{currentProfile.displayName} <span>{currentProfile.verificationStatus === "verified" ? "已认证" : currentProfile.verificationStatus === "pending" ? "审核中" : currentProfile.verificationStatus === "rejected" ? "需补充资料" : "已登录"}</span></h3><p>{currentProfile.school}{currentProfile.grade ? ` · ${currentProfile.grade}` : ""}</p><small>{currentProfile.bio || "完善资料，让园区里的同学更了解你。"}</small></div><button onClick={() => setModal("profileEdit")}>编辑资料</button></div>
            <div className="profile-stats"><span><strong>{myPosts.length}</strong>动态</span><span><strong>{myPosts.reduce((sum, post) => sum + post.likes, 0)}</strong>获赞</span><span><strong>{saved.length}</strong>收藏</span><span><strong>{joinedEvents.length}</strong>活动</span></div>
            <div className="profile-tabs">{(["动态", "收藏"] as const).map((tab) => <button key={tab} className={profileTab === tab ? "active" : ""} onClick={() => setProfileTab(tab)}>{tab}</button>)}</div>
            <div className="profile-posts">{(profileTab === "动态" ? myPosts : savedPosts).length ? (profileTab === "动态" ? myPosts : savedPosts).map((post) => <button key={post.id} onClick={() => openComments(post.id)}><span className={`topic-tag tag-${post.category}`}># {post.category}</span><strong>{post.title}</strong><p>{post.body}</p><small>{post.likes + (liked.includes(post.id) ? 1 : 0)} 赞 · {post.comments} 评论</small></button>) : <div className="profile-empty"><Bookmark size={24} /><strong>还没有收藏内容</strong><span>在帖子右下角点收藏，就会出现在这里。</span></div>}</div>
          </section>
        </div>
      )}

      {modal === "profileEdit" && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setModal("profile")}>
          <section className="modal profile-edit-modal" role="dialog" aria-modal="true" aria-labelledby="profile-edit-title" onMouseDown={(event) => event.stopPropagation()}>
            <div className="modal-header"><div><span>资料将同步到你的账号</span><h2 id="profile-edit-title">编辑个人资料</h2></div><button onClick={() => setModal("profile")} aria-label="关闭"><X size={20} /></button></div>
            <form className="profile-form" onSubmit={(event) => saveProfile(event)}>
              <label>显示昵称<input name="displayName" required maxLength={24} defaultValue={currentProfile.displayName} /></label>
              <label>所在院校（选填）<input name="school" maxLength={40} defaultValue={["待完善院校", "未填写院校"].includes(currentProfile.school) ? "" : currentProfile.school} placeholder="例如：中国传媒大学" /></label>
              <label>年级与身份<input name="grade" maxLength={32} defaultValue={currentProfile.grade} placeholder="例如：2025 级研究生" /></label>
              <label>个人介绍<textarea name="bio" maxLength={120} rows={3} defaultValue={currentProfile.bio} placeholder="简单介绍一下自己" /></label>
              <button className="submit-button" type="submit"><Check size={15} /> 保存并同步</button>
            </form>
          </section>
        </div>
      )}

      {modal === "report" && reportTarget && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setModal(null)}>
          <section className="modal profile-edit-modal" role="dialog" aria-modal="true" aria-labelledby="report-title" onMouseDown={(event) => event.stopPropagation()}>
            <div className="modal-header"><div><span>帮助维护社区秩序</span><h2 id="report-title">举报{reportTarget.entityType === "post" ? "帖子" : "评论"}</h2></div><button onClick={() => setModal(null)} aria-label="关闭"><X size={20} /></button></div>
            <form className="profile-form" onSubmit={submitReport}>
              <label>举报原因<select name="reason" required defaultValue=""><option value="" disabled>请选择原因</option><option>垃圾广告</option><option>欺诈风险</option><option>人身攻击</option><option>隐私泄露</option><option>不实信息</option><option>其他</option></select></label>
              <label>补充说明（选填）<textarea name="detail" maxLength={500} rows={4} placeholder="说明具体问题，便于管理员复核" /></label>
              <button className="submit-button" type="submit"><ShieldCheck size={15} /> 提交举报</button>
            </form>
          </section>
        </div>
      )}

      {modal === "deletion" && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setModal("profile")}>
          <section className="modal profile-edit-modal" role="dialog" aria-modal="true" aria-labelledby="deletion-title" onMouseDown={(event) => event.stopPropagation()}>
            <div className="modal-header"><div><span>账号与数据处理</span><h2 id="deletion-title">申请注销账号</h2></div><button onClick={() => setModal("profile")} aria-label="关闭"><X size={20} /></button></div>
            <form className="profile-form" onSubmit={submitDeletionRequest}>
              <p>提交后管理员会核对未完成事项，并停用账号、清理可识别注册资料。公开内容会按社区规则进行匿名化或保留必要记录。</p>
              <label>注销原因（选填）<textarea name="reason" maxLength={300} rows={4} placeholder="可以告诉我们离开的原因" /></label>
              <button className="submit-button" type="submit">确认提交注销申请</button>
            </form>
          </section>
        </div>
      )}

      {modal === "verify" && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setModal(null)}>
          <section className="modal verify-modal" role="dialog" aria-modal="true" aria-labelledby="verify-title" onMouseDown={(event) => event.stopPropagation()}>
            <div className="modal-header"><div><span>真实学生社区</span><h2 id="verify-title">校园身份认证</h2></div><button onClick={() => setModal(null)} aria-label="关闭"><X size={20} /></button></div>
            <div className="verify-hero"><span><ShieldCheck size={26} /></span><div><strong>校园认证完全免费</strong><p>账号登录负责数据归属，校园资料用于后续人工核验。公开页面只展示昵称、院校和你主动填写的介绍。</p></div></div>
            <div className="verify-grid">
              <div className="verify-steps">
                <h3>认证流程</h3>
                <div><span>1</span><p><strong>登录个人账号</strong><small>帖子、评论与收藏都归属到同一账号</small></p></div>
                <div><span>2</span><p><strong>填写校园资料</strong><small>提交院校、年级与公开昵称</small></p></div>
                <div><span>3</span><p><strong>等待人工复核</strong><small>通过后显示校园认证标识</small></p></div>
                <p className="privacy-note"><LockKeyhole size={14} /> 不收费、不自动续费，也不会出售校园资料</p>
              </div>
              <form className="price-box free-verification" onSubmit={(event) => saveProfile(event, true)}>
                <span className="price-badge">免费认证 · 永久有效</span><p>提交校园资料</p><strong>完全免费 <em>无需支付</em></strong>
                <label>显示昵称<input name="displayName" required maxLength={24} defaultValue={currentProfile.displayName} /></label>
                <label>所在院校<input name="school" required maxLength={40} defaultValue={["待完善院校", "未填写院校"].includes(currentProfile.school) ? "" : currentProfile.school} placeholder="填写入驻院校" /></label>
                <label>年级与身份<input name="grade" maxLength={32} defaultValue={currentProfile.grade} placeholder="例如：2025 级本科生" /></label>
                <input name="bio" type="hidden" value={currentProfile.bio} readOnly />
                <button type="submit"><FileCheck2 size={16} /> 免费提交认证</button><small>{currentProfile.verificationStatus === "verified" ? "校园身份已经通过审核" : currentProfile.verificationStatus === "pending" ? "资料已提交，当前正在审核" : "提交后由管理员在后台完成审核"}</small>
              </form>
            </div>
            <div className="org-price"><Crown size={17} /><div><strong>学生与社团功能全部免费</strong><p>发帖、评论、活动报名、社团宣传和基础管理均不收取费用。</p></div><button onClick={() => setModal("rules")}>查看公约</button></div>
          </section>
        </div>
      )}

      {modal === "rules" && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setModal(null)}>
          <section className="modal rules-modal" role="dialog" aria-modal="true" aria-labelledby="rules-title" onMouseDown={(event) => event.stopPropagation()}>
            <div className="modal-header"><div><span>一起维护友善氛围</span><h2 id="rules-title">我们的社区公约</h2></div><button onClick={() => setModal(null)} aria-label="关闭"><X size={20} /></button></div>
            <div className="rules-grid"><div><Heart size={20} /><strong>友善交流</strong><p>尊重每个学校、专业和个体的不同。</p></div><div><ShieldCheck size={20} /><strong>保护隐私</strong><p>不公开他人的联系方式、住址或证件。</p></div><div><CircleHelp size={20} /><strong>真实有用</strong><p>注明信息来源，不传播未经证实的消息。</p></div><div><Megaphone size={20} /><strong>商业透明</strong><p>推广与团购需明确标注，不刷屏、不诱导。</p></div></div>
            <button className="submit-button" onClick={() => setModal(null)}>我知道了</button>
          </section>
        </div>
      )}

      {toast && <div className="toast" role="status"><Check size={15} /> {toast}</div>}
    </main>
  );
}

function formatMetric(value: number) {
  if (value < 1000) return String(value);
  return `${(value / 1000).toFixed(value < 10_000 ? 1 : 0).replace(/\.0$/, "")}k`;
}
