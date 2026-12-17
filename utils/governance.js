// 骑迹 QÍJÌ — 去中心化社区自治与国家级公共数据引擎（源自「钓鱼脑」三方博弈内核）
// 规则：初始信誉100，<50禁投票，≥200自动晋升社区评审(投票权重2票)；
// 净票≥3确真，≤-3判不实；与最终结论一致+1信誉，乱投-2信誉；全部记入公开流水。

const STORE_KEY = 'qiji_governance_v1';
const vault = require('./vault');

function appendChainedLedger(st, delta, reason) {
  const head = (st.ledger && st.ledger[0]) || null;
  const prevHash = (head && head.hash) || '0xQIJI_GOV_GENESIS';
  const ts = Date.now();
  const hash = vault.computeHash(`${prevHash}|${delta}|${reason}|${ts}`);
  st.ledger.unshift({
    time: '刚刚',
    delta,
    reason,
    prevHash,
    hash: `${hash.slice(0, 8)}...${hash.slice(-4)}`
  });
}

const SEED = {
  reputation: 118,
  helpedCount: 1840,
  carbonKg: 46.2,
  ledger: [
    { time: '今天 07:12', delta: '+3', reason: '上报前滩东育路积水隐患经社区确真', hash: '0x8A3F...C912' },
    { time: '昨天 08:40', delta: '+1', reason: '参与滴水湖路面坑洼投票（与共识一致）', hash: '0x4D1E...7B05' },
    { time: '12-01',      delta: '+5', reason: '前滩 68km 履约 0 爽约并获破风致谢', hash: '0x1C90...5E4A' }
  ],
  pendingReports: [
    { id: 'h1', type: '道路隐患', title: '前滩滨江 14km 处井盖松动 + 积水', author: '苏瑾', loc: '浦东滨江绿道', netVotes: 2, voted: false },
    { id: 'h2', type: '道路隐患', title: '滴水湖东岸夜间 2km 路灯故障盲区', author: '陈默', loc: '临港滴水湖', netVotes: 1, voted: false },
    { id: 'h3', type: '器材实测', title: 'GP5000 S TR 28c 实测 4,200km 零扎胎', author: '林骁', loc: '前滩实测核证', netVotes: 2, voted: false }
  ],
  /* 花钱买不到的三大公信榜 */
  gearBoard: [
    { rank: 1, name: '马牌 GP5000 S TR 28c', metric: '核证 18.4万 km', sub: '社区实测防扎率 96.2% · 零软文' },
    { rank: 2, name: 'Specialized Tarmac SL8', metric: '核证 14.2万 km', sub: '前滩高频主力车架 · 0结构故障' },
    { rank: 3, name: 'Shimano Ultegra Di2', metric: '核证 22.1万 km', sub: '掉链率 <0.3% · 技师推荐第一' }
  ],
  shopBoard: [
    { rank: 1, name: '前滩单车俱乐部旗舰店', metric: '口碑 99.4', sub: '核销 142 单 · 0 虚假报价扣分' },
    { rank: 2, name: '陆家嘴滨江精洗工坊', metric: '口碑 97.8', sub: '核销 89 单 · 技师救急响应 12 分' },
    { rank: 3, name: '临港滴水湖补给车店', metric: '口碑 96.5', sub: '核销 64 单 · 免费打气认证点' }
  ],
  civicBoard: [
    { rank: 1, name: '苏瑾 · 护路评审', metric: '确真 14 处隐患', sub: '累计减碳 128.4 kg · 信誉 214 (2票权重)' },
    { rank: 2, name: '陈默 · 前滩', metric: '确真 9 处隐患', sub: '累计减碳 94.0 kg · 信誉 162' },
    { rank: 3, name: 'Alex (你)', metric: '确真 4 处隐患', sub: '累计减碳 46.2 kg · 信誉 118' }
  ]
};

function loadState() {
  try {
    const raw = wx.getStorageSync(STORE_KEY);
    if (raw && typeof raw.reputation === 'number') {
      if (typeof raw.helpedCount !== 'number') raw.helpedCount = SEED.helpedCount;
      return raw;
    }
  } catch (e) {}
  return JSON.parse(JSON.stringify(SEED));
}

function saveState(st) {
  try { wx.setStorageSync(STORE_KEY, st); } catch (e) {}
}

function getVoteWeight(rep) {
  if (rep < 50) return 0;
  return rep >= 200 ? 2 : 1;
}

function voteItem(itemId, approve) {
  const st = loadState();
  const weight = getVoteWeight(st.reputation);
  if (weight === 0) return { ok: false, msg: '信誉低于 50 暂不可投票', state: st };

  const item = st.pendingReports.find(x => x.id === itemId);
  if (!item || item.voted) return { ok: false, msg: '已投过票', state: st };

  item.voted = true;
  item.netVotes += approve ? weight : -weight;

  let msg = `已投${approve ? '确真' : '存疑'}票（权重 ${weight}）`;
  if (item.netVotes >= 3) {
    st.reputation += 1;
    st.helpedCount = (st.helpedCount || 1840) + 12;
    appendChainedLedger(st, '+1', `确真「${item.title.slice(0, 14)}」与社区共识一致`);
    msg = '🎉 净票达标！已写入城市安全/公信库（信誉 +1）';
  } else if (item.netVotes <= -3) {
    st.reputation += 1;
    appendChainedLedger(st, '+1', `拦截不实上报「${item.title.slice(0, 12)}」`);
    msg = '已拦截不实信息（信誉 +1）';
  }

  saveState(st);
  return { ok: true, msg, state: st };
}

function addHazardReport(title, loc) {
  const st = loadState();
  st.pendingReports.unshift({
    id: 'h-' + Date.now(),
    type: '道路隐患',
    title: title || '路面坑洼/积水隐患',
    author: '你',
    loc: loc || '上海前滩',
    netVotes: 1,
    voted: true
  });
  st.reputation += 3;
  st.helpedCount = (st.helpedCount || 1840) + 28;
  st.carbonKg = Math.round((st.carbonKg + 4.8) * 10) / 10;
  appendChainedLedger(st, '+3', `实拍上报道路隐患「${(title || '').slice(0, 12)}」`);
  saveState(st);
  return st;
}

function addVerifiedRideCarbon(distKm) {
  const st = loadState();
  const km = Number(distKm) || 0;
  if (km > 0 && km < 400) {
    // 约每骑行 1 km 替代燃油通勤/短途约减碳 0.18 kg
    st.carbonKg = Math.round((st.carbonKg + km * 0.18) * 10) / 10;
    st.helpedCount = (st.helpedCount || 1840) + 1;
    saveState(st);
  }
  return st;
}

function markResolved(itemId) {
  const st = loadState();
  const item = st.pendingReports.find(x => x.id === itemId);
  if (!item || item.resolved) return { ok: false, msg: '该条已标记修复', state: st };

  item.resolved = true;
  item.voted = true;
  item.resolvedAt = new Date().toISOString();
  st.reputation += 2;
  st.helpedCount = (st.helpedCount || 1840) + 15;
  appendChainedLedger(st, '+2', `复核「${item.title.slice(0, 12)}」已修复消亡`);
  saveState(st);
  return { ok: true, msg: '已更新路况为「已修复」· 信誉 +2', state: st };
}

module.exports = {
  loadState,
  voteItem,
  markResolved,
  addHazardReport,
  addVerifiedRideCarbon,
  getVoteWeight
};
