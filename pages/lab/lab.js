const llm = require('../../utils/llm');
const cloudUtil = require('../../utils/cloud');
const gov = require('../../utils/governance');
const antifraud = require('../../utils/antifraud');
const vault = require('../../utils/vault');

const BADGE_BY_TYPE = {
  hazard:   '城市护路骑士 · 安全共建',
  computer: '破风里程徽章 · 实测认证',
  scenery:  '滨江追光骑士 · 现场实拍',
  repair:   '路边救急达人 · 机械自救',
  bike:     '顶级器材鉴赏家',
  posture:  '科学护膝骑士'
};

Page({
  data: {
    mode: 'camera',
    isRecording: false,
    locationLabel: '上海前滩滨江',
    snapMediaPath: '',
    snapFramePath: '',
    sharePosterPath: '',
    snapIsVideo: false,
    snapType: 'scenery',
    hazardSubTag: '',
    chainHashShort: '',
    chainSeqLabel: '#0012',
    earnedBadge: '前滩破风骑士',
    currentRide: {
      title: '前滩滨江实拍',
      date: '刚刚',
      location: '上海前滩滨江',
      distanceKm: 68.4,
      avgSpeed: 36.6,
      np: 254,
      oneLiner: '正在识别画面并生成专属徽章...'
    }
  },

  onLoad() {
    this._longPressLock = false;
    this._hasLiveGps = false;
    this._lastGeo = null;
    this.camCtx = wx.createCameraContext();
    this.fetchAutoLocation();
  },

  onShow() {
    if (this.data.mode !== 'result') {
      this.setData({ mode: 'camera' });
    }
  },

  fetchAutoLocation() {
    wx.getLocation({
      type: 'gcj02',
      success: res => {
        this._hasLiveGps = true;
        const { latitude, longitude } = res;
        this._lastGeo = {
          lat: Math.round(latitude * 100000) / 100000,
          lng: Math.round(longitude * 100000) / 100000
        };
        let landmark = '上海前滩滨江';
        if (longitude > 121.80) landmark = '临港滴水湖';
        else if (longitude < 121.15) landmark = '青浦淀山湖';
        else if (latitude > 31.22) landmark = '陆家嘴滨江';
        this.setData({ locationLabel: landmark, 'currentRide.location': landmark });
      },
      fail: () => {
        this._hasLiveGps = false;
        this._lastGeo = null;
        this.setData({ locationLabel: '上海前滩滨江' });
      }
    });
  },

  /* 轻点快门（带防误触锁，避免长按录视频松手时双触发） */
  onTakePhoto() {
    if (this.data.isRecording || this._longPressLock) return;
    if (!this.camCtx) this.camCtx = wx.createCameraContext();
    this.camCtx.takePhoto({
      quality: 'high',
      success: res => this.processCapturedMedia(res.tempImagePath, false, res.tempImagePath, 'live_camera'),
      fail: () => this.onPickFromAlbum()
    });
  },

  onStartRecord() {
    this._longPressLock = true;
    if (!this.camCtx) this.camCtx = wx.createCameraContext();
    this.setData({ isRecording: true });
    wx.vibrateShort();
    this.camCtx.startRecord({
      timeout: 10,
      timeoutCallback: res => {
        this.setData({ isRecording: false });
        setTimeout(() => { this._longPressLock = false; }, 350);
        if (res && res.tempVideoPath) {
          this.processCapturedMedia(res.tempVideoPath, true, res.tempThumbPath || '', 'live_camera');
        }
      },
      fail: () => {
        this.setData({ isRecording: false });
        this._longPressLock = false;
        this.onPickFromAlbum();
      }
    });
  },

  onStopRecordIfNeeded() {
    if (!this.data.isRecording) return;
    this.setData({ isRecording: false });
    setTimeout(() => { this._longPressLock = false; }, 350);
    this.camCtx.stopRecord({
      success: res => this.processCapturedMedia(res.tempVideoPath, true, res.tempThumbPath || '', 'live_camera')
    });
  },

  onPickFromAlbum() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image', 'video'],
      sourceType: ['album', 'camera'],
      maxDuration: 15,
      success: res => {
        const f = res.tempFiles[0];
        const isVideo = f.fileType === 'video';
        this.processCapturedMedia(f.tempFilePath, isVideo, isVideo ? (f.thumbTempFilePath || '') : f.tempFilePath, 'album');
      }
    });
  },

  /* 权限兜底引导 */
  onCameraError() {
    wx.showModal({
      title: '需要开启摄像头权限',
      content: '开启后点中间「📷 拍」即可直接拍摄战报大片，或点右上角从相册选图。',
      confirmText: '去开启',
      cancelText: '用相册',
      confirmColor: '#b8965a',
      success: res => {
        if (res.confirm) wx.openSetting();
        else this.onPickFromAlbum();
      }
    });
  },

  onRetake() {
    this.setData({
      mode: 'camera',
      snapMediaPath: '',
      snapFramePath: '',
      snapIsVideo: false,
      snapType: 'scenery',
      hazardSubTag: '',
      chainHashShort: ''
    });
  },

  onHazardSubTagTap(e) {
    const tag = e.currentTarget.dataset.tag;
    this.setData({ hazardSubTag: tag });
    const entry = vault.record('road_safety', {
      action: 'hazard_subtype_tag',
      subtype: tag,
      landmark: this.data.locationLabel,
      title: this.data.currentRide.title
    }, {
      trustLevel: this._hasLiveGps ? 'L2_LIVE_VERIFIED' : 'L1_SELF_REPORTED',
      geo: this._lastGeo
    });
    const shortHash = entry.recordHash ? `${entry.recordHash.slice(0, 6)}...${entry.recordHash.slice(-4)}` : '';
    this.setData({ chainHashShort: shortHash });
    wx.showToast({ title: `已标注「${tag}」· 链证更新`, icon: 'none' });
  },

  processCapturedMedia(mediaPath, isVideo, framePath, captureSource) {
    const source = captureSource || 'album';
    const loc = this.data.locationLabel;
    const defaultBadge = isVideo ? `${loc} · 追光大片徽章` : `${loc} · 实拍破风徽章`;
    this.setData({
      mode: 'result',
      snapMediaPath: mediaPath,
      snapFramePath: framePath || '',
      snapIsVideo: isVideo,
      earnedBadge: defaultBadge,
      'currentRide.title': `${loc} · ${isVideo ? '骑行大片' : '今日战报'}`,
      'currentRide.date': '刚刚',
      'currentRide.oneLiner': '正在核证画面...'
    });

    const app = getApp();
    if (!framePath) {
      this.setData({ 'currentRide.oneLiner': '画面已定格，直接存相册或发微信群。' });
      return;
    }

    llm.smartSnapRouter(framePath)
      .then(info => {
        // 静默运行 6 层防造假核证（原图指纹查重 + 物理极限 + 现场直拍/GPS锁 + 视觉防网图）
        const check = antifraud.verifyRideData({
          captureSource: source,
          speedKmh: info.speed,
          powerW: info.power,
          distKm: info.dist,
          hasLiveGps: !!this._hasLiveGps,
          aiFlaggedFake: !!info.suspectFake,
          aiFakeReason: info.fakeReason,
          mediaPath: framePath
        });

        if (check.trustLevel === 'REJECTED') {
          this.setData({
            earnedBadge: '⚠ 核证未通过（仅个人预览）',
            'currentRide.oneLiner': check.reasons[0] || '检测到异常数据，不计入公信库。'
          });
          wx.showToast({ title: '疑似异常数据，已拦截入库', icon: 'none', duration: 2600 });
          return;
        }

        const badge = `${BADGE_BY_TYPE[info.type] || defaultBadge} · ${check.badgeLabel}`;
        const patch = {
          earnedBadge: badge,
          snapType: info.type || 'scenery',
          hazardSubTag: '',
          'currentRide.title': info.title || `${loc}骑行战报`,
          'currentRide.oneLiner': info.oneLiner || '状态在线，直接发群分享。'
        };
        if (info.dist) patch['currentRide.distanceKm'] = info.dist;
        if (info.speed) patch['currentRide.avgSpeed'] = info.speed;
        if (info.power) patch['currentRide.np'] = info.power;
        this.setData(patch);

        // 同步到「今日」首页的最近战报，切回首页立刻生效
        app.updateLatestRide({
          title: patch['currentRide.title'],
          date: '今天',
          location: loc,
          distanceKm: info.dist || this.data.currentRide.distanceKm,
          avgSpeed: info.speed || this.data.currentRide.avgSpeed,
          np: info.power || this.data.currentRide.np,
          oneLiner: patch['currentRide.oneLiner']
        });

        // 仅 L2 现场核证数据可进入公信库、徽章墙与云端数据金库！
        if (check.verified) {
          app.addBadge(badge, loc);
          if (info.dist) gov.addVerifiedRideCarbon(info.dist);
          const domain = info.type === 'hazard'
            ? 'road_safety'
            : (info.type === 'repair' || info.type === 'bike')
              ? 'gear_telemetry'
              : 'biomech_feel';
          const entry = vault.record(domain, {
            snapType: info.type,
            captureSource: source,
            isVideo,
            landmark: loc,
            title: patch['currentRide.title'],
            summary: patch['currentRide.oneLiner'],
            distanceKm: info.dist || null,
            avgSpeed: info.speed || null,
            np: info.power || null,
            bike: (app.globalData.rider && app.globalData.rider.bike) || ''
          }, {
            trustLevel: 'L2_LIVE_VERIFIED',
            geo: this._lastGeo
          });
          const shortHash = entry.recordHash ? `${entry.recordHash.slice(0, 6)}...${entry.recordHash.slice(-4)}` : '';
          const seqLabel = '#' + String(12 + (entry.seq || 1)).padStart(4, '0');
          this.setData({ chainHashShort: shortHash, chainSeqLabel: seqLabel });
          app.addSnapRecord({
            id: entry.id,
            title: patch['currentRide.title'],
            loc,
            badge,
            hashShort: shortHash,
            imgPath: framePath,
            date: '刚刚',
            photographer: app.globalData.rider.name
          });
          cloudUtil.saveCloudReport({
            riderName: app.globalData.rider.name,
            trustLevel: 'L2',
            recordHash: entry.recordHash,
            geo: this._lastGeo,
            badge,
            location: loc,
            title: patch['currentRide.title'],
            oneLiner: patch['currentRide.oneLiner']
          });
          if (info.type === 'hazard') {
            gov.addHazardReport(info.title || info.oneLiner, loc);
            wx.showToast({ title: 'L2 核证入库 · 信誉 +3', icon: 'success' });
          }
        } else {
          wx.showToast({ title: '相册图仅供分享 · 现场直拍可入公信库', icon: 'none', duration: 2400 });
        }

        if (info.type === 'repair') {
          wx.showModal({
            title: '🔧 路边故障急救建议',
            content: info.oneLiner + '\n\n需要协助可一键呼叫前滩在线技师。',
            confirmText: '摇附近技师',
            confirmColor: '#b8965a',
            success(r) { if (r.confirm) wx.showToast({ title: '已呼叫 3 位在线技师', icon: 'success' }); }
          });
        }
      })
      .catch(() => {
        this.setData({ 'currentRide.oneLiner': '画面已合成，可直接存图发群。' });
      });
  },

  /* #2 把用户刚拍的实景大片真正画进 750×1000 高清海报！ */
  onSavePoster() {
    wx.showLoading({ title: '合成高清大片...' });
    const ride = this.data.currentRide;
    const badge = this.data.earnedBadge;
    const loc = this.data.locationLabel;
    const imgPath = this.data.snapFramePath;

    const query = wx.createSelectorQuery();
    query.select('#posterCanvas').fields({ node: true, size: true }).exec(res => {
      if (!res || !res[0] || !res[0].node) { wx.hideLoading(); return; }
      const canvas = res[0].node;
      const ctx = canvas.getContext('2d');
      canvas.width = 750; canvas.height = 1000;

      const drawForeground = () => {
        // 底部半透明黑金渐变蒙层（大片感拉满）
        const grad = ctx.createLinearGradient(0, 320, 0, 1000);
        grad.addColorStop(0, 'rgba(20,19,16,0.0)');
        grad.addColorStop(0.45, 'rgba(20,19,16,0.88)');
        grad.addColorStop(1, '#141310');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 320, 750, 680);

        // 金色细框
        ctx.strokeStyle = 'rgba(214,188,139,0.45)';
        ctx.lineWidth = 2;
        ctx.strokeRect(28, 28, 694, 944);

        // 顶部骑迹水印与定位
        ctx.fillStyle = 'rgba(20,19,16,0.55)';
        ctx.fillRect(52, 52, 230, 52);
        ctx.fillStyle = '#d6bc8b';
        ctx.font = '600 26px Georgia, serif';
        ctx.fillText('骑 迹 · QÍJÌ', 74, 88);

        ctx.fillStyle = 'rgba(20,19,16,0.55)';
        ctx.fillRect(460, 52, 238, 52);
        ctx.fillStyle = '#f7f4ee';
        ctx.font = '500 22px sans-serif';
        ctx.fillText('📍 ' + loc.slice(0, 8), 478, 86);

        // 专属徽章（自动加宽防长文案溢出）
        ctx.fillStyle = 'rgba(214,188,139,0.22)';
        ctx.fillRect(58, 520, 634, 54);
        ctx.strokeStyle = '#d6bc8b';
        ctx.strokeRect(58, 520, 634, 54);
        ctx.fillStyle = '#e6cfa1';
        ctx.font = '600 23px sans-serif';
        ctx.fillText('🏅 ' + badge.slice(0, 22), 76, 556);

        // 标题与三核心大数
        ctx.fillStyle = '#f7f4ee';
        ctx.font = '600 44px Georgia, serif';
        ctx.fillText(ride.title, 58, 636);

        [['里程', ride.distanceKm + ' km'], ['均速', ride.avgSpeed + ' km/h'], ['功率', ride.np + ' W']].forEach((c, i) => {
          const x = 58 + i * 218;
          ctx.fillStyle = 'rgba(247,244,238,0.58)';
          ctx.font = '600 20px sans-serif';
          ctx.fillText(c[0], x, 704);
          ctx.fillStyle = i === 2 ? '#d6bc8b' : '#f7f4ee';
          ctx.font = '700 38px Georgia, serif';
          ctx.fillText(c[1], x, 754);
        });

        ctx.fillStyle = '#f7f4ee';
        ctx.font = '500 26px sans-serif';
        const txt = '「' + ride.oneLiner + '」';
        ctx.fillText(txt.slice(0, 21), 58, 836);
        if (txt.length > 21) ctx.fillText(txt.slice(21, 42), 58, 876);

        const app = getApp();
        const memberNo = (app.globalData && app.globalData.rider && app.globalData.rider.memberNo) || 'No. 008';
        const stamp = this.data.chainHashShort
          ? `FOUNDING ${memberNo} · 链证 ${this.data.chainHashShort}`
          : `FOUNDING ${memberNo} · 真迹 ${this.data.chainSeqLabel || '#0012'}`;
        ctx.fillStyle = '#77b59b';
        ctx.font = '600 21px sans-serif';
        ctx.fillText('● 凡所踏过，皆成骑迹 · ' + loc, 58, 938);
        ctx.fillStyle = '#d6bc8b';
        ctx.textAlign = 'right';
        ctx.fillText(stamp, 692, 938);
        ctx.textAlign = 'left';

        wx.canvasToTempFilePath({
          canvas,
          success: out => {
            wx.hideLoading();
            this.setData({ sharePosterPath: out.tempFilePath });
            wx.saveImageToPhotosAlbum({
              filePath: out.tempFilePath,
              success() { wx.showToast({ title: '大片已存相册', icon: 'success' }); },
              fail() { wx.previewImage({ urls: [out.tempFilePath] }); }
            });
          },
          fail() { wx.hideLoading(); }
        });
      };

      // 先铺黑底，若有实拍照片则铺满上部大片区域
      ctx.fillStyle = '#141310';
      ctx.fillRect(0, 0, 750, 1000);

      if (imgPath) {
        const img = canvas.createImage();
        img.onload = () => {
          const scale = Math.max(750 / img.width, 620 / img.height);
          const dw = img.width * scale;
          const dh = img.height * scale;
          ctx.drawImage(img, (750 - dw) / 2, (620 - dh) / 2, dw, dh);
          drawForeground();
        };
        img.onerror = drawForeground;
        img.src = imgPath;
      } else {
        drawForeground();
      }
    });
  },

  onShareAppMessage() {
    const app = getApp();
    const no = (app.globalData && app.globalData.rider && app.globalData.rider.memberNo) || 'No. 008';
    const cover = this.data.sharePosterPath || this.data.snapFramePath || '';
    return {
      title: `🏅 ${no} 获得「${this.data.earnedBadge}」· ${this.data.locationLabel}`,
      path: '/pages/lab/lab',
      imageUrl: cover
    };
  }
});
