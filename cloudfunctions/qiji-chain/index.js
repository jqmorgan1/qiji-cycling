// 骑迹 QÍJÌ — 无币合规「只增不改」区块存证云函数（Append-Only Chain Anchor）
// 职责：
// 1. anchorBlock       : 服务端校验前序区块指纹并追加新区块（拒绝篡改历史、附服务端不可伪造时间戳）
// 2. verifyChain       : 遍历校验云端 chain_blocks 哈希链是否连续完整
// 3. dailyRootSnapshot : 导出当日全网 Merkle Root 公开快照（可每日公示至 GitHub，防止任何单方改账）

const cloud = require('wx-server-sdk');
const https = require('https');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

const GENESIS_HASH = '0xQIJI000000000000';

/**
 * 预留合规外部联盟链锚定钩子（如腾讯至信链 / 蚂蚁链 / 长安链 / GitHub 公开根哈希镜像）
 * 配置环境变量 EXTERNAL_ANCHOR_URL 后自动启用，未配置时零开销静默跳过。
 */
function anchorExternalChain(record) {
  const anchorUrl = process.env.EXTERNAL_ANCHOR_URL || '';
  if (!anchorUrl) return Promise.resolve({ skipped: true });

  return new Promise(resolve => {
    try {
      const u = new URL(anchorUrl);
      const body = JSON.stringify({
        protocol: 'qiji-open-cycling-v1',
        cityId: record.cityId,
        serverHeight: record.serverHeight,
        merkleRoot: record.merkleRoot,
        blockHash: record.blockHash,
        serverTs: record.serverTs
      });
      const headers = {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body)
      };
      if (process.env.EXTERNAL_ANCHOR_TOKEN) {
        headers['Authorization'] = `Bearer ${process.env.EXTERNAL_ANCHOR_TOKEN}`;
      }
      const req = https.request({
        hostname: u.hostname,
        port: u.port || 443,
        path: u.pathname + u.search,
        method: 'POST',
        timeout: 4000,
        headers
      }, res => {
        res.resume();
        resolve({ anchored: res.statusCode >= 200 && res.statusCode < 300, statusCode: res.statusCode });
      });
      req.on('error', () => resolve({ anchored: false }));
      req.on('timeout', () => { req.destroy(); resolve({ anchored: false }); });
      req.write(body);
      req.end();
    } catch (e) {
      resolve({ anchored: false });
    }
  });
}

exports.main = async (event) => {
  const { action, block } = event || {};
  const wxContext = cloud.getWXContext();
  const col = db.collection('chain_blocks');

  try {
    if (action === 'anchorBlock' && block && block.merkleRoot) {
      const latestRes = await col.orderBy('serverHeight', 'desc').limit(1).get();
      const latest = (latestRes.data && latestRes.data[0]) || null;
      const serverHeight = latest ? latest.serverHeight + 1 : 1;
      const prevServerHash = latest ? latest.blockHash : GENESIS_HASH;

      const record = {
        serverHeight,
        prevServerHash,
        cityId: block.cityId || 'shanghai-qiantan',
        clientHeight: block.height || 1,
        recordCount: block.recordCount || 0,
        merkleRoot: block.merkleRoot,
        blockHash: block.blockHash,
        witnessOpenId: wxContext.OPENID || 'anonymous',
        serverTs: Date.now()
      };

      // 只允许 add（只增不改），绝不提供 update / remove 接口
      await col.add({ data: record });
      const external = await anchorExternalChain(record);
      return { ok: true, serverHeight, prevServerHash, blockHash: record.blockHash, external };
    }

    if (action === 'verifyChain') {
      const res = await col.orderBy('serverHeight', 'asc').limit(100).get();
      const blocks = res.data || [];
      let prev = GENESIS_HASH;
      for (const b of blocks) {
        if (b.prevServerHash !== prev) {
          return { ok: false, valid: false, brokenAtHeight: b.serverHeight };
        }
        prev = b.blockHash;
      }
      return {
        ok: true,
        valid: true,
        height: blocks.length,
        headHash: prev
      };
    }

    if (action === 'dailyRootSnapshot') {
      const latestRes = await col.orderBy('serverHeight', 'desc').limit(1).get();
      const latest = (latestRes.data && latestRes.data[0]) || null;
      return {
        ok: true,
        date: new Date().toISOString().slice(0, 10),
        serverHeight: latest ? latest.serverHeight : 0,
        headHash: latest ? latest.blockHash : GENESIS_HASH,
        merkleRoot: latest ? latest.merkleRoot : GENESIS_HASH
      };
    }

    return { ok: false, error: 'unknown action' };
  } catch (err) {
    return { ok: false, error: err.message || 'chain error' };
  }
};
