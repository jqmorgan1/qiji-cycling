// 骑迹 QÍJÌ — 后台静默防造假与数据分层核证引擎（6 层核证：含原图指纹查重防一图多发）
// 数据严格分为：L2 核证金库层（可入公信榜/碳普惠/科研库） vs L1 娱乐分享层（仅个人发图）

const SEEN_HASH_KEY = 'qiji_seen_media_hashes_v1';

function computeFastHash(str) {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= (c + i);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return '0x' + ((h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0')).toUpperCase();
}

/* 提取原图轻量内容指纹（长度 + 头/中/尾字节采样），0 依赖毫秒级防一图多发 */
function getMediaFingerprint(filePath) {
  if (!filePath || !wx.getFileSystemManager) return '';
  try {
    const b64 = wx.getFileSystemManager().readFileSync(filePath, 'base64');
    if (!b64) return '';
    const len = b64.length;
    const mid = Math.floor(len / 2);
    const sample = `${len}|${b64.slice(0, 512)}|${b64.slice(mid, mid + 512)}|${b64.slice(Math.max(0, len - 512))}`;
    return computeFastHash(sample);
  } catch (e) {
    return '';
  }
}

function checkDuplicateFingerprint(fp) {
  if (!fp) return false;
  try {
    const seen = wx.getStorageSync(SEEN_HASH_KEY) || [];
    if (seen.includes(fp)) return true;
    seen.unshift(fp);
    wx.setStorageSync(SEEN_HASH_KEY, seen.slice(0, 300));
  } catch (e) {}
  return false;
}

function verifyRideData(params) {
  const {
    captureSource, // 'live_camera' | 'album'
    speedKmh,
    powerW,
    distKm,
    hasLiveGps,
    aiFlaggedFake,
    aiFakeReason,
    mediaPath
  } = params || {};

  const reasons = [];
  let trustLevel = 'L2'; // 默认核证级，触发任何红线即降级或拦截
  const mediaFingerprint = getMediaFingerprint(mediaPath);

  // 0. 原图指纹查重（防一图多发 / 重复刷信誉与减碳）
  if (mediaFingerprint && checkDuplicateFingerprint(mediaFingerprint)) {
    trustLevel = 'REJECTED';
    reasons.push('检测到同一张图片重复提交，已拦截防止重复刷分');
  }

  // 1. 视觉防网图 / 翻拍屏幕 / P图校验
  if (aiFlaggedFake) {
    trustLevel = 'REJECTED';
    reasons.push(aiFakeReason || '检测到疑似翻拍屏幕、网图或数据异常');
  }

  // 2. 物理定律校验（防汽车/电瓶车代骑）
  const spd = parseFloat(speedKmh) || 0;
  const pow = parseFloat(powerW) || 0;
  const dist = parseFloat(distKm) || 0;
  if (spd > 52) {
    trustLevel = 'REJECTED';
    reasons.push('均速超出公路车正常人体区间（疑似机动车/电助力）');
  } else if (spd > 38 && pow > 0 && pow < 140) {
    trustLevel = 'L1';
    reasons.push('高均速与低功率不匹配，已降级为娱乐分享层');
  }
  if (dist > 350) {
    trustLevel = 'L1';
    reasons.push('单次里程异常偏高，需原始码表文件二次核证');
  }

  // 3. 现场直拍 + 实时 GPS 双锁校验
  if (captureSource !== 'live_camera') {
    if (trustLevel === 'L2') trustLevel = 'L1';
    reasons.push('相册导入仅用于个人分享，现场直拍方可入公信库');
  } else if (!hasLiveGps) {
    if (trustLevel === 'L2') trustLevel = 'L1';
    reasons.push('未获取实时定位，暂不计入城市安全与碳普惠库');
  }

  return {
    trustLevel, // 'L2' (核证入库) | 'L1' (仅分享) | 'REJECTED' (拦截)
    verified: trustLevel === 'L2',
    mediaFingerprint,
    badgeLabel: trustLevel === 'L2' ? '✓ 现场核证' : trustLevel === 'L1' ? '个人分享' : '⚠ 异常拦截',
    reasons
  };
}

module.exports = {
  verifyRideData,
  getMediaFingerprint
};
