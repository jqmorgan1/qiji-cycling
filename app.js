// 骑迹 QÍJÌ — 全局入口（含本地档案、徽章墙持久化与微信云开发初始化）
const cloudUtil = require('./utils/cloud');
const cityPack = require('./config/city-pack');

const DEFAULT_RIDER = {
  name: 'Alex Chen',
  avatarUrl: '',
  memberNo: 'No. 008',
  club: cityPack.defaultClub || '上海前滩核心车队',
  bike: 'Tarmac SL8 · 28c',
  role: '车友',
  tier: 'CAT 2 · 黄金进阶',
  elo: 1842,
  ftp: 268,
  weightKg: 70,
  wkg: '3.83',
  weeklyKm: 186,
  streakDays: 19,
  credit: 99.4
};

const DEFAULT_BADGES = [
  { name: '前滩晨骑破风者', date: '12月01日', loc: '上海前滩' },
  { name: '滴水湖百公里认证', date: '11月28日', loc: '临港滴水湖' }
];

const DEFAULT_LATEST_RIDE = {
  title: '前滩滨江晨骑',
  date: '周日',
  location: '前滩滨江',
  distanceKm: 68.4,
  avgSpeed: 36.6,
  np: 254,
  oneLiner: '42km 顶风拉断集团，末段保住 88 踏频更稳。'
};

App({
  onLaunch() {
    cloudUtil.initCloud();
    try {
      const saved = wx.getStorageSync('qiji_rider_profile');
      if (saved && saved.name) {
        this.globalData.rider = Object.assign({}, DEFAULT_RIDER, saved);
      }
      const savedBadges = wx.getStorageSync('qiji_badges');
      if (Array.isArray(savedBadges) && savedBadges.length) {
        this.globalData.badges = savedBadges;
      }
      const savedRide = wx.getStorageSync('qiji_latest_ride');
      if (savedRide && savedRide.oneLiner) {
        this.globalData.latestRide = Object.assign({}, DEFAULT_LATEST_RIDE, savedRide);
      }
      const savedSnaps = wx.getStorageSync('qiji_recent_snaps');
      if (Array.isArray(savedSnaps)) {
        this.globalData.recentSnaps = savedSnaps;
      }
    } catch (e) {}
  },

  addSnapRecord(snap) {
    if (!snap) return;
    const list = this.globalData.recentSnaps || [];
    list.unshift(snap);
    this.globalData.recentSnaps = list.slice(0, 12);
    try { wx.setStorageSync('qiji_recent_snaps', this.globalData.recentSnaps); } catch (e) {}
  },

  updateLatestRide(ride) {
    if (!ride) return;
    const merged = Object.assign({}, this.globalData.latestRide || DEFAULT_LATEST_RIDE, ride);
    this.globalData.latestRide = merged;
    try { wx.setStorageSync('qiji_latest_ride', merged); } catch (e) {}
  },

  addBadge(badgeName, loc) {
    const today = new Date();
    const dateStr = `${today.getMonth() + 1}月${today.getDate()}日`;
    const list = this.globalData.badges || [];
    if (!list.some(b => b.name === badgeName && b.date === dateStr)) {
      list.unshift({ name: badgeName, date: dateStr, loc: loc || '上海前滩' });
      this.globalData.badges = list.slice(0, 24);
      try { wx.setStorageSync('qiji_badges', this.globalData.badges); } catch (e) {}
    }
  },

  globalData: {
    rider: Object.assign({}, DEFAULT_RIDER),
    badges: DEFAULT_BADGES.slice(),
    latestRide: Object.assign({}, DEFAULT_LATEST_RIDE),
    recentSnaps: [],
    weather: {
      tempC: 12,
      dirText: '东北风',
      level: 2,
      strategy: '先向北顶风',
      strategySub: '回程顺风省力',
      clothing: '长袖 + 马甲',
      feels: '江边体感 10°C'
    }
  }
});
