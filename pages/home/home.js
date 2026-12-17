const app = getApp();
const weatherUtil = require('../../utils/weather');
const llm = require('../../utils/llm');
const gov = require('../../utils/governance');
const vault = require('../../utils/vault');
const cityPack = require('../../config/city-pack');

const SEED_FEED = [
  { id: 'f1', title: '前滩滨江 06:30 晨雾破风', author: '林骁 · SL8', loc: '前滩滨江', isVideo: true, tall: true, likes: 34, liked: false, hashShort: '0x7A91...3D5F', note: '江边微凉 12°C，先北后南回程顺风 38 巡航极丝滑。', bg: 'linear-gradient(150deg, #2d3e3a 0%, #171613 100%)' },
  { id: 'f2', title: '滴水湖东岸 104km 轮转', author: '陈默 · 破风领骑', loc: '临港滴水湖', isVideo: false, tall: false, likes: 29, liked: false, hashShort: '0x3F82...C62B', note: '6 人稳态不拉扯，一尺花园落地窗看车喝冰美式。', bg: 'linear-gradient(150deg, #4b3d28 0%, #191714 100%)' },
  { id: 'f3', title: '东育路 14km 积水已退实拍', author: '苏瑾 · 护路评审', loc: '浦东绿道', isVideo: false, tall: true, likes: 41, liked: false, hashShort: '0x9B4C...1E08', note: '今早路过已彻底干爽，放心放坡过弯！', bg: 'linear-gradient(150deg, #2b453c 0%, #141715 100%)' },
  { id: 'f4', title: '彩虹桥日出 62km 湖景巡航', author: '阿K · 跟拍', loc: '青浦淀山湖', isVideo: true, tall: false, likes: 26, liked: false, hashShort: '0x5D20...A81C', note: '抓拍到 5 位车友逆光剪影，高清原片已入链。', bg: 'linear-gradient(150deg, #523b32 0%, #181614 100%)' }
];

Page({
  data: {
    cityName: cityPack.cityName || '上海前滩',
    cityNodeName: cityPack.nodeLabel || '上海前滩节点',
    rider: app.globalData.rider,
    weather: app.globalData.weather,
    latestRide: app.globalData.latestRide,
    helpedCount: '1,840',
    carbonKg: 46.2,
    vaultL2Count: 12,
    kneeCareMode: false,
    foresightLine: '08:30 江边转东南风 3 级 · 6:30 先北后南省力 18%',
    routeAdvice: '先向北顶风',
    clothAdvice: '长袖 + 马甲',
    showPsi: false,
    totalWeightKg: 78,
    tireWidth: 28,
    isWet: false,
    psiFront: 68,
    psiRear: 72,
    showProfile: false,
    postFeel: '轻盈',
    draft: {},
    badges: app.globalData.badges || [],
    feedView: 'waterfall',
    feedItems: SEED_FEED,
    wfLeft: [],
    wfRight: [],
    swipeIndex: 0,
    activeFeedItem: SEED_FEED[0],
    homeSwipeX: 0,
    homeSwipeY: 0,
    homeSwipeRot: 0,
    homeSwipeOpacity: 1,
    homeSwipeHint: '',
    homeSwipeAnim: false
  },

  onLoad() {
    weatherUtil.fetchQiantanWeather().then(w => {
      if (w) {
        app.globalData.weather = w;
        this.setData({ weather: w }, () => this.applyPersonalFeedbackLoop());
      }
    });
  },

  onShow() {
    const st = gov.loadState();
    const vs = vault.getVaultSummary();
    const helped = (st.helpedCount || 1840).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    let lastFeel = this.data.postFeel;
    try {
      const logs = wx.getStorageSync('qiji_health_labels') || [];
      if (logs.length && logs[0].feel) lastFeel = logs[0].feel;
    } catch (e) {}
    this.setData({
      rider: app.globalData.rider,
      badges: app.globalData.badges || [],
      latestRide: app.globalData.latestRide,
      helpedCount: helped,
      carbonKg: st.carbonKg || 46.2,
      vaultL2Count: vs.l2Count,
      postFeel: lastFeel
    }, () => {
      this.applyPersonalFeedbackLoop();
      this.refreshHomeFeed();
    });
  },

  refreshHomeFeed() {
    const snaps = (app.globalData.recentSnaps || []).map((s, idx) => ({
      id: s.id || ('my_' + idx),
      title: s.title || '现场实拍大片',
      author: (s.photographer || this.data.rider.name) + ' · 现场直拍',
      loc: s.loc || this.data.cityName,
      isVideo: false,
      tall: idx % 2 === 0,
      likes: 1,
      liked: false,
      imgPath: s.imgPath || '',
      hashShort: s.hashShort || '0xQIJI...LIVE',
      note: s.badge || 'L2 现场直拍已上链。',
      bg: 'linear-gradient(150deg, #3c3424 0%, #161512 100%)'
    }));
    const merged = snaps.concat(this.data.feedItems.filter(x => !String(x.id).startsWith('my_') && !snaps.some(s => s.id === x.id)));
    const wfLeft = [];
    const wfRight = [];
    merged.forEach((item, i) => {
      if (i % 2 === 0) wfLeft.push(item);
      else wfRight.push(item);
    });
    const idx = this.data.swipeIndex % merged.length;
    this.setData({
      feedItems: merged,
      wfLeft,
      wfRight,
      activeFeedItem: merged[idx] || merged[0]
    });
  },

  onFeedViewTap(e) {
    this.setData({ feedView: e.currentTarget.dataset.mode });
  },

  onFeedCardTap(e) {
    const id = e.currentTarget.dataset.id;
    const item = this.data.feedItems.find(x => x.id === id);
    if (!item) return;
    wx.showModal({
      title: `${item.isVideo ? '▶ ' : '📷 '}${item.title}`,
      content: `骑士：${item.author}\n地点：${item.loc}\n链证：${item.hashShort}\n\n「${item.note}」`,
      confirmText: '🏅 致谢确真',
      cancelText: '关闭',
      confirmColor: '#b8965a',
      success: res => { if (res.confirm) this.endorseFeedItem(id); }
    });
  },

  onQuickEndorse(e) {
    this.endorseFeedItem(e.currentTarget.dataset.id);
  },

  endorseFeedItem(id) {
    const items = this.data.feedItems.map(x => {
      if (x.id === id && !x.liked) {
        return Object.assign({}, x, { liked: true, likes: x.likes + 1 });
      }
      return x;
    });
    const target = items.find(x => x.id === id);
    if (target) {
      vault.record('trust_consensus', {
        action: 'feed_endorse',
        title: target.title,
        author: target.author,
        loc: target.loc
      }, { trustLevel: 'L2_LIVE_VERIFIED' });
    }
    this.setData({ feedItems: items, vaultL2Count: vault.getVaultSummary().l2Count }, () => this.refreshHomeFeed());
    wx.showToast({ title: '已致谢确真 · 写入公开链', icon: 'none' });
  },

  onHomeSwipeStart(e) {
    if (!e.touches || !e.touches[0]) return;
    this._hStartX = e.touches[0].clientX;
    this._hStartY = e.touches[0].clientY;
    this.setData({ homeSwipeAnim: false });
  },

  onHomeSwipeMove(e) {
    if (!e.touches || !e.touches[0]) return;
    const dx = e.touches[0].clientX - (this._hStartX || 0);
    const dy = e.touches[0].clientY - (this._hStartY || 0);
    let hint = '';
    if (dx > 28) hint = 'right';
    else if (dx < -28) hint = 'left';
    else if (dy < -38) hint = 'up';
    this.setData({
      homeSwipeX: Math.round(dx),
      homeSwipeY: Math.round(dy * 0.45),
      homeSwipeRot: Math.round(Math.max(-15, Math.min(15, dx * 0.08)) * 10) / 10,
      homeSwipeHint: hint
    });
  },

  onHomeSwipeEnd() {
    const dx = this.data.homeSwipeX || 0;
    const dy = this.data.homeSwipeY || 0;
    if (dx > 72) this.finishHomeSwipe('right');
    else if (dx < -72) this.finishHomeSwipe('left');
    else if (dy < -42) this.finishHomeSwipe('up');
    else this.setData({ homeSwipeAnim: true, homeSwipeX: 0, homeSwipeY: 0, homeSwipeRot: 0, homeSwipeHint: '', homeSwipeOpacity: 1 });
  },

  onHomeSwipeBtnLeft() { this.finishHomeSwipe('left'); },
  onHomeSwipeBtnUp() { this.finishHomeSwipe('up'); },
  onHomeSwipeBtnRight() { this.finishHomeSwipe('right'); },

  finishHomeSwipe(dir) {
    wx.vibrateShort();
    const cur = this.data.activeFeedItem;
    const outX = dir === 'right' ? 360 : dir === 'left' ? -360 : 0;
    const outY = dir === 'up' ? -280 : 12;
    const outRot = dir === 'right' ? 16 : dir === 'left' ? -16 : 0;
    this.setData({
      homeSwipeAnim: true,
      homeSwipeX: outX,
      homeSwipeY: outY,
      homeSwipeRot: outRot,
      homeSwipeOpacity: 0
    });
    setTimeout(() => {
      if (dir === 'right' && cur) {
        this.endorseFeedItem(cur.id);
      } else if (dir === 'up' && cur) {
        app.globalData.pendingChatPeer = {
          name: cur.author,
          loc: cur.loc,
          topic: cur.title
        };
        wx.switchTab({ url: '/pages/peloton/peloton' });
      }
      const nextIdx = (this.data.swipeIndex + 1) % Math.max(1, this.data.feedItems.length);
      this.setData({
        swipeIndex: nextIdx,
        activeFeedItem: this.data.feedItems[nextIdx],
        homeSwipeAnim: false,
        homeSwipeX: 0,
        homeSwipeY: 0,
        homeSwipeRot: 0,
        homeSwipeHint: '',
        homeSwipeOpacity: 1
      });
    }, 220);
  },

  /* 数据飞轮反向喂养：根据近期膝盖体感与穿衣热偏置，静默微调胎压/路线/穿衣 */
  applyPersonalFeedbackLoop() {
    const kneeCare = this.data.postFeel === '膝紧';
    let thermalOffset = 0;
    try { thermalOffset = Number(wx.getStorageSync('qiji_thermal_offset')) || 0; } catch (e) {}
    const w = this.data.weather || {};
    const routeAdvice = kneeCare ? '护膝高踏频' : (w.strategy || '先向北顶风');
    let clothAdvice = w.clothing || '长袖 + 马甲';
    if (kneeCare) clothAdvice = '抓绒长裤+马甲';
    else if (thermalOffset > 0) clothAdvice = '加防风马甲';
    else if (thermalOffset < 0) clothAdvice = '透气轻长袖';

    const foresightLine = kneeCare
      ? '连骑负荷偏高 · 已为你微降 3 PSI，明早 92+ 踏频护膝'
      : `08:30 江边转${w.dirText || '东南风'} · 6:30 ${routeAdvice}回程省力 18%`;

    this.setData({ kneeCareMode: kneeCare, routeAdvice, clothAdvice, foresightLine }, () => this.recalcPsi());
  },

  recalcPsi() {
    const { totalWeightKg, tireWidth, isWet, kneeCareMode } = this.data;
    const base = tireWidth === 25 ? 82 : tireWidth === 28 ? 70 : 60;
    const delta = Math.round((totalWeightKg - 78) * 0.55) - (isWet ? 5 : 0) - (kneeCareMode ? 3 : 0);
    this.setData({
      psiFront: Math.max(46, base + delta - 2),
      psiRear: Math.max(50, base + delta + 2)
    });
  },

  onTogglePsi() { this.setData({ showPsi: !this.data.showPsi }); },
  onWeightChange(e) { this.setData({ totalWeightKg: e.detail.value }, () => this.recalcPsi()); },
  onTireWidthTap(e) { this.setData({ tireWidth: Number(e.currentTarget.dataset.w) }, () => this.recalcPsi()); },
  onToggleWet() { this.setData({ isWet: !this.data.isWet }, () => this.recalcPsi()); },

  onGoSnapReport() { wx.switchTab({ url: '/pages/lab/lab' }); },
  onGoPeloton() { wx.switchTab({ url: '/pages/peloton/peloton' }); },

  onOpenWeather() {
    wx.showModal({
      title: '前滩滨江 · 逐小时风向',
      content: '06:30  11°C · 东北风 2 级\n08:00  13°C · 东风 2 级\n09:30  15°C · 东南风 3 级（顺风）\n\n建议 6:30 先向北顶风，回程顺风省力。',
      showCancel: false,
      confirmText: '知道了',
      confirmColor: '#b8965a'
    });
  },

  onOpenRouteTip() {
    wx.showModal({
      title: '今日推荐 · 先北后南',
      content: '从前滩太古里向北骑至世博文化公园折返，全程 32 km 红绿灯极少，回程顺风。',
      confirmText: '看路线图',
      confirmColor: '#b8965a',
      success(res) { if (res.confirm) wx.switchTab({ url: '/pages/peloton/peloton' }); }
    });
  },

  onOpenClothTip() {
    const self = this;
    wx.showModal({
      title: '江边清晨穿衣清单',
      content: '• 上身：透气打底 + 长袖骑行服 + 防风马甲\n• 下身：薄抓绒背带长裤（保护膝盖不受风）\n• 配件：长指轻薄手套 + 变色风镜\n\n点下方反馈上次穿衣体感，下次更贴合你的体质。',
      confirmText: '记录穿衣体感',
      cancelText: '好的',
      confirmColor: '#b8965a',
      success(res) {
        if (!res.confirm) return;
        wx.showActionSheet({
          itemList: ['刚刚好 ✓', '江边偏冷（下次穿厚一档）', '骑热了（下次穿薄一档）'],
          success(act) {
            const labels = ['刚刚好', '偏冷', '偏热'];
            const offsets = [0, 1, -1];
            const choice = labels[act.tapIndex];
            try { wx.setStorageSync('qiji_thermal_offset', offsets[act.tapIndex]); } catch (e) {}
            vault.record('biomech_feel', {
              subType: 'thermal_comfort',
              clothingSuggestion: self.data.clothAdvice,
              comfortFeedback: choice,
              ftp: self.data.rider.ftp
            }, { trustLevel: 'L2_LIVE_VERIFIED' });
            self.applyPersonalFeedbackLoop();
            self.setData({ vaultL2Count: vault.getVaultSummary().l2Count });
            wx.showToast({ title: `已记入体感：${choice}`, icon: 'none' });
          }
        });
      }
    });
  },

  onOpenReportDetail() {
    wx.showModal({
      title: '本场战报 & 群像荣誉',
      content: '爬升 218m · 平均踏频 84 RPM\n\n同场荣誉：\n• 林骁（战术老六 · 冲刺 912W）\n• 陈默（破风劳模 · 领骑 28min）\n• 苏瑾（稳态大师 · 94 RPM）',
      confirmText: '去拍新战报',
      confirmColor: '#b8965a',
      success(res) { if (res.confirm) wx.switchTab({ url: '/pages/lab/lab' }); }
    });
  },

  noop() {},

  onOpenProfile() {
    const r = this.data.rider;
    this.setData({
      showProfile: true,
      badges: app.globalData.badges || [],
      draft: {
        name: r.name,
        avatarUrl: r.avatarUrl || '',
        weightKg: r.weightKg || 70,
        ftp: r.ftp || 268,
        bike: r.bike || 'Tarmac SL8 · 28c',
        club: r.club || '上海前滩核心车队',
        role: r.role || '车友'
      }
    });
  },

  onChooseAvatar(e) {
    if (e.detail && e.detail.avatarUrl) {
      this.setData({ 'draft.avatarUrl': e.detail.avatarUrl });
    }
  },

  onRoleTap(e) {
    this.setData({ 'draft.role': e.currentTarget.dataset.role });
  },

  onFeelTap(e) {
    const feel = e.currentTarget.dataset.feel;
    this.setData({ postFeel: feel });
    const ride = this.data.latestRide || {};
    const rider = this.data.rider || {};
    try {
      const logs = wx.getStorageSync('qiji_health_labels') || [];
      logs.unshift({ date: new Date().toISOString().slice(0, 10), feel, ftp: rider.ftp });
      wx.setStorageSync('qiji_health_labels', logs.slice(0, 90));
    } catch (err) {}
    // 静默串联「骑行负荷 × 胎压器材 × 气温风力 × 骑后体感」高价值因果数据
    vault.record('biomech_feel', {
      feel,
      distanceKm: ride.distanceKm,
      avgSpeed: ride.avgSpeed,
      np: ride.np,
      ftp: rider.ftp,
      weightKg: rider.weightKg,
      bike: rider.bike,
      tireWidth: this.data.tireWidth,
      psiFront: this.data.psiFront,
      psiRear: this.data.psiRear,
      isWet: this.data.isWet
    }, { trustLevel: 'L2_LIVE_VERIFIED' });
    this.setData({ vaultL2Count: vault.getVaultSummary().l2Count }, () => this.applyPersonalFeedbackLoop());
    wx.showToast({
      title: feel === '膝紧' ? '已切护膝模式 · 胎压自动微降 3 PSI' : `已记入健康护照：${feel}`,
      icon: 'none'
    });
  },

  onOpenCare() {
    const no = this.data.rider.memberNo || 'No. 008';
    const chain = vault.verifyChainIntegrity();
    const head = chain.headHash || '0xQIJI000000000000';
    wx.showModal({
      title: '🛡 爱车链上数字出身证',
      content: `编号：BIKE-SH-008-SL8\n累计：2,340 km · 摔车：0 次\n车店核销：3 次精洗 · 1 次 Fitting\n链校验：${chain.valid ? '完整未篡改 ✓' : '待核验'}（${head.slice(0, 8)}...${head.slice(-4)}）\n\n创始骑士（${no}）到店凭 QJ-008-9421 扫码享免费打气与链条快检。`,
      confirmText: '约前滩快保',
      confirmColor: '#b8965a',
      success(res) {
        if (res.confirm) wx.showToast({ title: '已预约，到店扫码自动上链', icon: 'success' });
      }
    });
  },

  onCloseProfile() { this.setData({ showProfile: false }); },

  onInspectVaultChain() {
    const check = vault.verifyChainIntegrity();
    const summary = vault.getVaultSummary();
    const head = check.headHash || '0xQIJI000000000000';
    wx.showModal({
      title: '🔗 骑迹开放数据链校验',
      content: `节点：${this.data.cityNodeName}\n状态：${check.valid ? '链完整性校验通过 ✓' : '检测到异常'}\n链头指纹：${head}\n本机真迹：${summary.l2Count} 条（路况 ${summary.byDomain.road_safety} / 体感 ${summary.byDomain.biomech_feel} / 器材 ${summary.byDomain.gear_telemetry} / 共识 ${summary.byDomain.trust_consensus}）`,
      confirmText: '复制 JSONL',
      cancelText: '关闭',
      confirmColor: '#b8965a',
      success(res) {
        if (res.confirm) {
          wx.setClipboardData({
            data: vault.exportJSONL(),
            success() { wx.showToast({ title: '开放协议 JSONL 已复制', icon: 'success' }); }
          });
        }
      }
    });
  },

  onDraftInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ ['draft.' + field]: e.detail.value });
  },

  onSnapBike() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['camera', 'album'],
      success: res => {
        wx.showLoading({ title: '识别中...' });
        llm.identifyBikePhoto(res.tempFiles[0].tempFilePath)
          .then(bikeName => {
            wx.hideLoading();
            this.setData({ 'draft.bike': bikeName });
            wx.showToast({ title: '已填入车型', icon: 'success' });
          })
          .catch(() => {
            wx.hideLoading();
            wx.showToast({ title: '可手动输入车型', icon: 'none' });
          });
      }
    });
  },

  onSaveProfile() {
    const d = this.data.draft;
    const weight = Math.max(40, Math.min(130, parseFloat(d.weightKg) || 70));
    const ftp = Math.max(80, Math.min(500, parseInt(d.ftp, 10) || 268));
    const updated = Object.assign({}, this.data.rider, {
      name: (d.name || '前滩骑士').trim(),
      avatarUrl: d.avatarUrl || this.data.rider.avatarUrl || '',
      weightKg: weight,
      ftp,
      wkg: (ftp / weight).toFixed(2),
      bike: (d.bike || '公路车 · 28c').trim(),
      club: (d.club || '上海前滩核心车队').trim(),
      role: d.role || '车友'
    });
    app.globalData.rider = updated;
    try { wx.setStorageSync('qiji_rider_profile', updated); } catch (e) {}
    this.setData({
      rider: updated,
      totalWeightKg: Math.round(weight + 8),
      showProfile: false
    }, () => this.recalcPsi());
    wx.showToast({ title: '已保存', icon: 'success' });
  },

  onShareAppMessage() {
    return { title: '骑迹 QÍJÌ · 凡所踏过，皆成骑迹', path: '/pages/home/home' };
  }
});
