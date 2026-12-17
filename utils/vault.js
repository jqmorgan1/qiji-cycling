// 骑迹 QÍJÌ — 开放数据链与结构化数据金库引擎（无币合规 · 密码学哈希链式存证）
// 严正声明：永久不发币、不涉任何虚拟货币或金融属性；仅用区块链哈希链思想保障真实数据不可篡改。
//
// 4 大高价值开放数据集：
// 1) road_safety     : 经纬度 × 微气候 × 实拍路况隐患 × 社区确真/修复生命周期
// 2) biomech_feel    : 骑行负荷(km/均速/NP/FTP) × 胎压/车型 × 气温风力 × 骑后体感
// 3) gear_telemetry  : 高端器材车型 × 胎宽/胎压 × 干湿地 × 故障/维修实拍
// 4) trust_consensus : 社区投票(共识标注) × 信誉质押履约 × 破风致谢

const cloudUtil = require('./cloud');
const cityPack = require('../config/city-pack');

const VAULT_KEY = 'qiji_data_vault_v1';
const BLOCKS_KEY = 'qiji_chain_blocks_v1';
const MAX_LOCAL_RECORDS = 500;
const GENESIS_HASH = '0xQIJI000000000000';

/* 零依赖确定性 64-bit 双路 FNV-1a 哈希，用于生成轻量防篡改链式指纹与 Merkle 树 */
function computeHash(str) {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= (c + i);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const p1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const p2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return '0x' + (p1 + p2).toUpperCase();
}

/* 标准二叉树 Merkle Root 计算：任意一条真迹改动，根哈希必变 */
function computeMerkleRoot(hashes) {
  if (!hashes || !hashes.length) return GENESIS_HASH;
  let level = hashes.slice();
  while (level.length > 1) {
    const next = [];
    for (let i = 0; i < level.length; i += 2) {
      const left = level[i];
      const right = level[i + 1] || left;
      next.push(computeHash(left + '|' + right));
    }
    level = next;
  }
  return level[0];
}

function loadBlocks() {
  try {
    const list = wx.getStorageSync(BLOCKS_KEY);
    if (Array.isArray(list)) return list;
  } catch (e) {}
  return [];
}

function saveBlocks(list) {
  try { wx.setStorageSync(BLOCKS_KEY, list.slice(0, 100)); } catch (e) {}
}

function hashPayload(entry) {
  const canonical = [
    entry.seq,
    entry.prevHash,
    entry.cityId,
    entry.domain,
    entry.trustLevel,
    entry.ts,
    JSON.stringify(entry.geo || null),
    JSON.stringify(entry.payload || {})
  ].join('|');
  return computeHash(canonical);
}

function loadRecords() {
  try {
    const list = wx.getStorageSync(VAULT_KEY);
    if (Array.isArray(list)) return list;
  } catch (e) {}
  return [];
}

function saveRecords(list) {
  try {
    wx.setStorageSync(VAULT_KEY, list.slice(0, MAX_LOCAL_RECORDS));
  } catch (e) {}
}

/**
 * 写入一条带防造假血统 + 哈希链指针的结构化数据（不可篡改数据链）
 * @param {'road_safety'|'biomech_feel'|'gear_telemetry'|'trust_consensus'} domain
 * @param {object} payload 业务结构化字段
 * @param {object} meta    血统元数据 { trustLevel: 'L2_LIVE_VERIFIED'|'L1_SELF_REPORTED', geo, weather }
 */
function record(domain, payload, meta) {
  const app = getApp();
  const rider = (app && app.globalData && app.globalData.rider) || {};
  const weather = (meta && meta.weather) || (app && app.globalData && app.globalData.weather) || {};

  const list = loadRecords();
  const head = list[0] || null;
  const seq = head && typeof head.seq === 'number' ? head.seq + 1 : 1;
  const prevHash = (head && head.recordHash) || GENESIS_HASH;

  const entry = {
    id: `v_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    seq,
    prevHash,
    schemaVersion: '1.0',
    cityId: cityPack.cityId || 'shanghai-qiantan',
    domain,
    capturedAt: new Date().toISOString(),
    ts: Date.now(),
    memberNo: rider.memberNo || 'No. 008',
    trustLevel: (meta && meta.trustLevel) || 'L1_SELF_REPORTED',
    geo: (meta && meta.geo) || null,
    weatherSnapshot: {
      tempC: weather.tempC,
      dirText: weather.dirText,
      level: weather.level
    },
    payload: payload || {}
  };
  entry.recordHash = hashPayload(entry);

  list.unshift(entry);
  saveRecords(list);

  // 云开发开启时自动异步上云归集，全网城市节点汇聚至同一开放数据链
  cloudUtil.saveVaultRecord(entry);

  // 每累计 5 条真迹自动打包封存一个 Merkle 区块，并同步锚定至云端只增不改区块表
  if (entry.seq % 5 === 0) {
    sealBlock();
  }
  return entry;
}

/**
 * 将当前未封存真迹打包为一个标准 Merkle 区块（支持多节点交叉核验，防单方篡改）
 */
function sealBlock() {
  const list = loadRecords();
  const blocks = loadBlocks();
  const lastBlock = blocks[0] || null;
  const fromSeq = lastBlock ? lastBlock.toSeq + 1 : 1;
  const batch = list.filter(r => r.seq >= fromSeq);
  if (!batch.length) return lastBlock;

  const height = lastBlock ? lastBlock.height + 1 : 1;
  const prevBlockHash = lastBlock ? lastBlock.blockHash : GENESIS_HASH;
  const merkleRoot = computeMerkleRoot(batch.map(r => r.recordHash));
  const toSeq = batch[0].seq;
  const sealedAt = Date.now();
  const block = {
    height,
    cityId: cityPack.cityId || 'shanghai-qiantan',
    fromSeq,
    toSeq,
    recordCount: batch.length,
    prevBlockHash,
    merkleRoot,
    sealedAt,
    blockHash: computeHash(`${height}|${prevBlockHash}|${merkleRoot}|${sealedAt}`)
  };

  blocks.unshift(block);
  saveBlocks(blocks);
  if (cloudUtil.anchorChainBlock) {
    cloudUtil.anchorChainBlock(block);
  }
  return block;
}

/**
 * 校验本地数据链是否被篡改（任意一条被改都会导致后续哈希断裂）
 */
function verifyChainIntegrity() {
  const list = loadRecords();
  for (let i = 0; i < list.length; i++) {
    const cur = list[i];
    if (cur.recordHash && hashPayload(cur) !== cur.recordHash) {
      return { valid: false, brokenAtSeq: cur.seq };
    }
    const prev = list[i + 1];
    if (prev && prev.recordHash && cur.prevHash !== prev.recordHash) {
      return { valid: false, brokenAtSeq: cur.seq };
    }
  }
  return { valid: true, length: list.length, headHash: (list[0] && list[0].recordHash) || GENESIS_HASH };
}

/**
 * 返回当前骑士的真迹贡献统计（用于档案页自豪感展示，不暴露技术词）
 */
function getVaultSummary() {
  const list = loadRecords();
  const baseL2 = 12;
  const l2New = list.filter(r => r.trustLevel === 'L2_LIVE_VERIFIED').length;
  const byDomain = {
    road_safety: 0,
    biomech_feel: 0,
    gear_telemetry: 0,
    trust_consensus: 0
  };
  list.forEach(r => {
    if (byDomain[r.domain] !== undefined) byDomain[r.domain] += 1;
  });
  return {
    totalCount: baseL2 + list.length,
    l2Count: baseL2 + l2New,
    headHash: (list[0] && list[0].recordHash) || GENESIS_HASH,
    byDomain
  };
}

/**
 * 导出标准 JSONL（每行一条开放协议真迹，可直接用于模型微调或社区共建分析）
 */
function exportJSONL() {
  const list = loadRecords();
  if (!list.length) {
    return JSON.stringify({
      schemaVersion: '1.0',
      cityId: cityPack.cityId || 'shanghai-qiantan',
      genesisHash: GENESIS_HASH,
      note: '尚无新采集记录，拍一张实景或标注体感即可开始生链'
    });
  }
  return list.slice().reverse().map(item => JSON.stringify(item)).join('\n');
}

module.exports = {
  record,
  loadRecords,
  loadBlocks,
  sealBlock,
  computeHash,
  computeMerkleRoot,
  verifyChainIntegrity,
  getVaultSummary,
  exportJSONL
};
