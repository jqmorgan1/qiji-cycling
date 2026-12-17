const weatherUtil = require('../../utils/weather');
const llm = require('../../utils/llm');
const gov = require('../../utils/governance');
const vault = require('../../utils/vault');

const INTENTS = {
  chill: { title: '周六 06:30 · 前滩稳态微局', sub: '32 km/h 严禁拉扯 · 苏瑾担保领骑', icebreaker: '本局 4 位骑 SL8，苏瑾和你上周刚刷过滴水湖，周六刚好聊聊逆风配速。', route: 'qiantan' },
  fast:  { title: '周日 06:00 · 滴水湖破风微局', sub: '37 km/h 轮转破风 · 陈默担保领骑', icebreaker: '全队功体比误差在 4% 以内，林骁刚换了 50mm 碳刀，周日看他带风。', route: 'dishui' },
  night: { title: '周三 19:30 · 滨江恢复咖啡局', sub: '28 km/h 轻松聊 · 姐妹友好', icebreaker: '本局 3 位同住前滩太古里附近，骑完直奔江边 Seesaw 喝无因美式。', route: 'qiantan' }
};

Page({
  data: {
    intentId: 'chill',
    squad: INTENTS.chill,
    signed: false,
    quickInput: '',
    routeId: 'qiantan',
    routeTabs: Object.keys(weatherUtil.CLASSIC_ROUTES).map(k => ({
      id: k,
      label: weatherUtil.CLASSIC_ROUTES[k].shortName || weatherUtil.CLASSIC_ROUTES[k].name.slice(0, 4)
    })),
    currentRoute: weatherUtil.CLASSIC_ROUTES.qiantan,
    mapCenter: weatherUtil.CLASSIC_ROUTES.qiantan.center,
    polyline: [],
    poiFilter: 'coffee',
    markers: [],
    showGovDrawer: false,
    showAlbumDrawer: false,
    albumItems: [],
    govTab: 'vote',
    govState: gov.loadState(),
    voteWeight: 1,
    nextRankGap: 82,
    pendingCount: 3,
    activeVoteItem: null,
    swipeX: 0,
    swipeY: 0,
    swipeRot: 0,
    swipeOpacity: 1,
    swipeHint: '',
    swipeAnimating: false
  },

  onLoad() {
    this.applyRoute('qiantan');
    this.applyPoi('coffee');
    this.refreshGovState();
  },

  onShow() {
    this.refreshGovState();
  },

  refreshGovState() {
    const st = gov.loadState();
    const unvoted = (st.pendingReports || []).filter(x => !x.voted && !x.resolved);
    this.setData({
      govState: st,
      voteWeight: gov.getVoteWeight(st.reputation),
      nextRankGap: Math.max(0, 200 - st.reputation),
      pendingCount: unvoted.length,
      activeVoteItem: unvoted[0] || null
    });
  },

  noop() {},

  onIntentTap(e) {
    const id = e.currentTarget.dataset.id;
    const d = INTENTS[id];
    if (!d) return;
    this.setData({ intentId: id, squad: d, signed: false });
    this.applyRoute(d.route);
  },

  onQuickInput(e) { this.setData({ quickInput: e.detail.value }); },

  onQuickMatch() {
    const txt = (this.data.quickInput || '').trim();
    if (!txt) return;
    wx.showLoading({ title: '匹配队友中...' });
    llm.parseNaturalRide(txt)
      .then(p => {
        wx.hideLoading();
        this.setData({
          quickInput: '',
          squad: {
            title: p.title || txt.slice(0, 18),
            sub: (p.pace || '32 km/h 稳态') + ' · 熟人链担保',
            icebreaker: '已按你的意图撮合 4 位前滩 0 爽约同频队友，并生成本场安全契约。'
          }
        });
        if (p.routeId && weatherUtil.CLASSIC_ROUTES[p.routeId]) this.applyRoute(p.routeId);
        wx.showToast({ title: '已自动成团', icon: 'success' });
      })
      .catch(() => {
        wx.hideLoading();
        this.setData({
          quickInput: '',
          squad: { title: txt.slice(0, 18), sub: '已匹配 4 位前滩 0 爽约队友', icebreaker: '已生成 6 人临时微局与本场安全存证。' }
        });
      });
  },

  onOpenContract() {
    const st = gov.loadState();
    wx.showModal({
      title: '🛡 信誉履约契约（链式存证）',
      content: `当前社区信誉：${st.reputation} 分\n• 质押 30 信誉分锁位：准时 GPS 签到+队友互签，履约奖励 +3 分。\n• 无故爽约：扣 30 信誉分并进入 30 天冷静期，0 资金更纯粹。\n• 全队哨兵守护：异常停留超 5 分钟自动向最近 3 位队友与技师发定位。\n\n存证哈希：0x8F4A...29C1`,
      confirmText: this.data.signed ? '已签章' : '立即签章锁位',
      confirmColor: '#b8965a',
      success: res => { if (res.confirm && !this.data.signed) this.onToggleSign(); }
    });
  },

  onToggleSign() {
    const next = !this.data.signed;
    this.setData({ signed: next });
    vault.record('trust_consensus', {
      action: next ? 'pledge_sign' : 'pledge_cancel',
      squadTitle: this.data.squad.title,
      routeId: this.data.routeId,
      pledgePoints: 30
    }, { trustLevel: 'L2_LIVE_VERIFIED' });
    wx.showToast({ title: next ? '已质押 30 信誉分锁位 · 安全存证生效' : '已取消锁位，信誉分已解冻', icon: 'none' });
  },

  onOpenMicroChat() {
    wx.showActionSheet({
      itemList: [
        '广播：已到集合点 ☕',
        '广播：路上晚到 5 分钟',
        '急救广播：爆胎需队友协助 🔧',
        '给陈默签发「破风致谢章」🏅',
        '给苏瑾签发「0掉队领骑章」🏅'
      ],
      success: res => {
        const idx = res.tapIndex;
        if (idx <= 2) {
          wx.showToast({ title: '已同步至微局 6 位队友', icon: 'success' });
        } else {
          vault.record('trust_consensus', {
            action: 'peer_endorse',
            target: idx === 3 ? '陈默' : '苏瑾',
            badge: idx === 3 ? '破风致谢章' : '0掉队领骑章'
          }, { trustLevel: 'L2_LIVE_VERIFIED' });
          wx.showToast({ title: '已写入对方不可篡改履历', icon: 'success' });
        }
      }
    });
  },

  applyRoute(id) {
    const r = weatherUtil.CLASSIC_ROUTES[id] || weatherUtil.CLASSIC_ROUTES.qiantan;
    this.setData({
      routeId: id, currentRoute: r, mapCenter: r.center,
      polyline: [{ points: r.points, color: '#b8965a', width: 6, borderColor: '#1a1916', borderWidth: 2 }]
    });
  },

  applyPoi(type) {
    const list = (weatherUtil.SURVIVAL_POIS || []).filter(p => p.type === type);
    const markers = list.map((p, idx) => ({
      id: Number(p.id) || (idx + 1),
      latitude: p.latitude,
      longitude: p.longitude,
      width: 24,
      height: 24,
      callout: {
        content: p.title,
        color: '#f7f4ee',
        bgColor: '#1a1916',
        fontSize: 13,
        padding: 8,
        borderRadius: 10,
        display: 'ALWAYS'
      }
    }));
    this.setData({ poiFilter: type, markers });
  },

  onRouteTap(e) { this.applyRoute(e.currentTarget.dataset.id); },
  onPoiTap(e) { this.applyPoi(e.currentTarget.dataset.poi); },

  onOpenAlbum() {
    const app = getApp();
    const realSnaps = (app && app.globalData && app.globalData.recentSnaps) || [];
    const curated = [
      { id: 'c1', title: '前滩滨江晨光破风', loc: '上海前滩滨江', badge: '滨江追光骑士 · L2 核证', hashShort: '0x7A91...3D5F', date: '周日 06:48', photographer: '林骁 · 跟拍' },
      { id: 'c2', title: '滴水湖东岸 37km/h 轮转', loc: '临港滴水湖', badge: '百公里破风认证', hashShort: '0x3F82...C62B', date: '上周六', photographer: '陈默 · 领骑' },
      { id: 'c3', title: '彩虹桥日出剪影', loc: '青浦淀山湖', badge: '晨光真迹 #0011', hashShort: '0x9B4C...1E08', date: '12月01日', photographer: '苏瑾 · 跟拍' }
    ];
    this.setData({
      albumItems: realSnaps.concat(curated),
      showAlbumDrawer: true
    });
  },

  onCloseAlbum() {
    this.setData({ showAlbumDrawer: false });
  },

  onEndorsePhoto(e) {
    const { title, photographer } = e.currentTarget.dataset;
    vault.record('trust_consensus', {
      action: 'photo_endorse',
      target: photographer,
      title
    }, { trustLevel: 'L2_LIVE_VERIFIED' });
    wx.showToast({ title: `已向 ${photographer} 签发致谢章`, icon: 'success' });
  },

  onGoSnapFromAlbum() {
    this.setData({ showAlbumDrawer: false });
    wx.switchTab({ url: '/pages/lab/lab' });
  },

  onOpenGovDrawer() {
    this.refreshGovState();
    this.setData({ showGovDrawer: true });
  },

  onCloseGovDrawer() {
    this.setData({ showGovDrawer: false });
  },

  onGovTabTap(e) {
    this.setData({ govTab: e.currentTarget.dataset.tab });
  },

  /* Tinder 式跟手阻尼滑动：右滑确真 / 左滑存疑 / 上滑已修复 */
  onSwipeStart(e) {
    if (!e.touches || !e.touches[0]) return;
    this._touchStartX = e.touches[0].clientX;
    this._touchStartY = e.touches[0].clientY;
    this.setData({ swipeAnimating: false });
  },

  onSwipeMove(e) {
    if (!e.touches || !e.touches[0]) return;
    const dx = e.touches[0].clientX - (this._touchStartX || 0);
    const dy = e.touches[0].clientY - (this._touchStartY || 0);
    const rot = Math.max(-16, Math.min(16, dx * 0.08));
    const item = this.data.activeVoteItem;
    let hint = '';
    if (dx > 28) hint = 'right';
    else if (dx < -28) hint = 'left';
    else if (dy < -36 && item && item.type === '道路隐患') hint = 'up';

    this.setData({
      swipeX: Math.round(dx),
      swipeY: Math.round(dy * 0.45),
      swipeRot: Math.round(rot * 10) / 10,
      swipeHint: hint
    });
  },

  onSwipeEnd() {
    const dx = this.data.swipeX || 0;
    const dy = this.data.swipeY || 0;
    const item = this.data.activeVoteItem;

    if (dx > 75) {
      this.flyOutAndResolve('right');
    } else if (dx < -75) {
      this.flyOutAndResolve('left');
    } else if (dy < -42 && item && item.type === '道路隐患') {
      this.flyOutAndResolve('up');
    } else {
      this.setData({ swipeAnimating: true, swipeX: 0, swipeY: 0, swipeRot: 0, swipeHint: '', swipeOpacity: 1 });
    }
  },

  flyOutAndResolve(dir) {
    wx.vibrateShort();
    const outX = dir === 'right' ? 360 : dir === 'left' ? -360 : 0;
    const outY = dir === 'up' ? -280 : 20;
    const outRot = dir === 'right' ? 18 : dir === 'left' ? -18 : 0;
    this.setData({ swipeAnimating: true, swipeX: outX, swipeY: outY, swipeRot: outRot, swipeOpacity: 0 });

    setTimeout(() => {
      if (dir === 'up') {
        this.onMarkHazardResolved();
      } else {
        this.castVoteInternal(dir === 'right');
      }
      this.setData({ swipeAnimating: false, swipeX: 0, swipeY: 0, swipeRot: 0, swipeHint: '', swipeOpacity: 1 });
    }, 220);
  },

  onCastVote(e) {
    const approve = e.currentTarget.dataset.approve === '1';
    this.flyOutAndResolve(approve ? 'right' : 'left');
  },

  castVoteInternal(approve) {
    const item = this.data.activeVoteItem;
    if (!item) return;
    const res = gov.voteItem(item.id, approve);
    if (res.ok) {
      vault.record('trust_consensus', {
        action: 'community_vote',
        itemId: item.id,
        itemTitle: item.title,
        approve,
        voteWeight: this.data.voteWeight
      }, { trustLevel: 'L2_LIVE_VERIFIED' });
      this.refreshGovState();
    }
    wx.showToast({ title: res.msg, icon: 'none', duration: 2000 });
  },

  onMarkHazardResolved() {
    const item = this.data.activeVoteItem;
    if (!item) return;
    const res = gov.markResolved(item.id);
    if (res.ok) {
      vault.record('road_safety', {
        action: 'hazard_resolved',
        itemId: item.id,
        itemTitle: item.title,
        landmark: item.loc
      }, { trustLevel: 'L2_LIVE_VERIFIED' });
      this.refreshGovState();
    }
    wx.showToast({ title: res.msg, icon: 'none', duration: 2200 });
  },

  onShareAppMessage() {
    return { title: `🛡 ${this.data.squad.title}（信誉质押防鸽 · 熟人链担保）`, path: '/pages/peloton/peloton' };
  }
});
