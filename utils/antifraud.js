// 骑迹 QÍJÌ — 后台静默防造假与数据分层核证引擎
// 数据严格分为：L2 核证金库层（可入公信榜/碳普惠/科研库） vs L1 娱乐分享层（仅个人发图）

function verifyRideData(params) {
  const {
    captureSource, // 'live_camera' | 'album'
    speedKmh,
    powerW,
    distKm,
    hasLiveGps,
    aiFlaggedFake,
    aiFakeReason
  } = params || {};

  const reasons = [];
  let trustLevel = 'L2'; // 默认核证级，触发任何红线即降级或拦截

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
    badgeLabel: trustLevel === 'L2' ? '✓ 现场核证' : trustLevel === 'L1' ? '个人分享' : '⚠ 异常拦截',
    reasons
  };
}

module.exports = {
  verifyRideData
};
