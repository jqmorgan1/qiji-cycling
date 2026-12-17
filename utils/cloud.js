// 骑迹 QÍJÌ — 微信云开发联机数据层（开通云开发自动500人实时互通，未开通无缝降级本地）
// 在微信开发者工具点「云开发」开通后，把环境 ID 填入下方的 CLOUD_ENV_ID 即可真联机

const CLOUD_ENV_ID = ''; // 例如 'qiji-prod-xxxxx'

let cloudReady = false;

function initCloud() {
  if (!wx.cloud || !CLOUD_ENV_ID) {
    cloudReady = false;
    return false;
  }
  try {
    wx.cloud.init({ env: CLOUD_ENV_ID, traceUser: true });
    cloudReady = true;
    return true;
  } catch (e) {
    cloudReady = false;
    return false;
  }
}

function isReady() {
  return cloudReady;
}

/* 云端拉取约骑列表 */
function fetchCloudRides() {
  if (!cloudReady) return Promise.resolve(null);
  return wx.cloud.database().collection('rides').orderBy('createdAt', 'desc').limit(20).get()
    .then(res => (res && res.data && res.data.length ? res.data : null))
    .catch(() => null);
}

/* 云端发布新约骑局（全群实时可见） */
function publishCloudRide(ride) {
  if (!cloudReady) return Promise.resolve(false);
  return wx.cloud.database().collection('rides').add({
    data: Object.assign({}, ride, { createdAt: Date.now() })
  }).then(() => true).catch(() => false);
}

/* 云端记录战报与徽章 */
function saveCloudReport(report) {
  if (!cloudReady) return Promise.resolve(false);
  return wx.cloud.database().collection('reports').add({
    data: Object.assign({}, report, { createdAt: Date.now() })
  }).then(() => true).catch(() => false);
}

/* 云端写入结构化高价值数据金库（data_vault 集合：带防造假血统标签） */
function saveVaultRecord(record) {
  if (!cloudReady) return Promise.resolve(false);
  return wx.cloud.database().collection('data_vault').add({
    data: Object.assign({}, record, { syncedAt: Date.now() })
  }).then(() => true).catch(() => false);
}

/* 将封存的 Merkle 区块锚定至云端只增不改存证云函数 qiji-chain */
function anchorChainBlock(block) {
  if (!cloudReady) return Promise.resolve(false);
  return wx.cloud.callFunction({
    name: 'qiji-chain',
    data: { action: 'anchorBlock', block }
  }).then(res => !!(res && res.result && res.result.ok)).catch(() => false);
}

/* 通过云函数安全调用智谱模型 */
function callAiCloudFunction(params) {
  if (!cloudReady) return Promise.reject(new Error('cloud not enabled'));
  return wx.cloud.callFunction({ name: 'qiji-ai', data: params })
    .then(res => {
      if (res && res.result && res.result.ok && res.result.content) {
        return res.result.content;
      }
      throw new Error('cloud ai failed');
    });
}

module.exports = {
  initCloud,
  isReady,
  fetchCloudRides,
  publishCloudRide,
  saveCloudReport,
  saveVaultRecord,
  anchorChainBlock,
  callAiCloudFunction
};
