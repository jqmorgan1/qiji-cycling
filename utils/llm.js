// 骑迹 QÍJÌ — 后台静默理解封装（优先走微信云函数，本地开发自动读取 config/local.secret.js）
const cloudUtil = require('./cloud');
let localSecret = {};
try { localSecret = require('../config/local.secret'); } catch (e) {}

const ENDPOINT = 'https://open.bigmodel.cn/api/paas/v4/chat/completions';
const API_KEY = localSecret.ZHIPU_API_KEY || '';
const MODEL = 'glm-4-flash';
const VISION_MODEL = 'glm-4v-flash';

function chat(systemPrompt, userPrompt, maxTokens) {
  const payload = {
    model: MODEL,
    temperature: 0.65,
    max_tokens: maxTokens || 260,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ]
  };
  if (cloudUtil.isReady()) {
    return cloudUtil.callAiCloudFunction(payload);
  }
  return new Promise((resolve, reject) => {
    wx.request({
      url: ENDPOINT,
      method: 'POST',
      timeout: 8000,
      header: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + API_KEY
      },
      data: payload,
      success(res) {
        const content =
          res.data &&
          res.data.choices &&
          res.data.choices[0] &&
          res.data.choices[0].message &&
          res.data.choices[0].message.content;
        if (res.statusCode === 200 && content) {
          resolve(content.trim());
        } else {
          reject(new Error('HTTP ' + res.statusCode));
        }
      },
      fail(err) {
        reject(err);
      }
    });
  });
}

function getKneeGuidance(partLabel, lowCadPct) {
  const sys =
    '你是资深公路车教练。只输出1句极简建议（严格不超过20个汉字），格式如“轻骑45分以内 · 保持92+踏频”。严禁出现AI、模型、预测、医院等词。';
  const user = `膝盖体感：${partLabel}；近7天低踏频占比：${lowCadPct}%。`;
  return chat(sys, user, 60);
}

function getRideDebrief(ride) {
  const sys =
    '你是环法级公路车队车总监。语气克制、专业有洞察。严禁出现“AI”、“模型”或“医院”字样。严格输出 3 行要点（每行 30–50 字，不要编号，用换行分隔）：第1行讲战术功率亮点，第2行讲体能或风阻损耗，第3行讲踏频与膝盖保护建议。';
  const user = `骑行：${ride.title}，里程 ${ride.distanceKm}km，爬升 ${ride.elevationM}m，均速 ${ride.avgSpeed}km/h，NP ${ride.np}W，平均踏频 ${ride.avgCadence}RPM，低踏频占比 ${ride.lowCadencePct}%，护膝分 ${ride.kneeScore}/100。`;
  return chat(sys, user, 260).then(raw => {
    const lines = raw
      .split(/\r?\n/)
      .map(s => s.replace(/^[\d\-\*\•◆\.\s、]+/, '').trim())
      .filter(Boolean)
      .slice(0, 3);
    if (lines.length < 2) throw new Error('bad format');
    return lines;
  });
}

function getPackCommentary(eventName, riders) {
  const sys =
    '你是上海前滩高端公路车俱乐部的御用赛事解说，文风优雅犀利带高级幽默，适合发进500人微信群。严禁出现“AI”字样。输出一段 75–100 字群像赛后点评。';
  const summary = riders.map(r => `${r.name}(${r.award}，${r.stat})`).join('；');
  return chat(sys, `赛事：${eventName}。车手表现：${summary}。`, 220);
}

/* 识图前先压缩至 ~150KB，避免 iPhone 6MB 原图传输超时，提速 5 倍 */
function compressIfPossible(filePath) {
  return new Promise(resolve => {
    if (!wx.compressImage) { resolve(filePath); return; }
    wx.compressImage({
      src: filePath,
      quality: 52,
      success(res) { resolve(res.tempFilePath || filePath); },
      fail() { resolve(filePath); }
    });
  });
}

function readImageAsDataUrl(filePath) {
  return compressIfPossible(filePath).then(finalPath => new Promise((resolve, reject) => {
    wx.getFileSystemManager().readFile({
      filePath: finalPath,
      encoding: 'base64',
      success(res) {
        resolve('data:image/jpeg;base64,' + res.data);
      },
      fail(err) {
        reject(err);
      }
    });
  }));
}

function visionAnalyze(filePath, promptText, maxTokens) {
  return readImageAsDataUrl(filePath).then(dataUrl => {
    const payload = {
      model: VISION_MODEL,
      temperature: 0.4,
      max_tokens: maxTokens || 300,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image_url', image_url: { url: dataUrl } },
            { type: 'text', text: promptText }
          ]
        }
      ]
    };
    if (cloudUtil.isReady()) {
      return cloudUtil.callAiCloudFunction(payload);
    }
    return new Promise((resolve, reject) => {
      wx.request({
        url: ENDPOINT,
        method: 'POST',
        timeout: 15000,
        header: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + API_KEY
        },
        data: payload,
        success(res) {
          const content =
            res.data &&
            res.data.choices &&
            res.data.choices[0] &&
            res.data.choices[0].message &&
            res.data.choices[0].message.content;
          if (res.statusCode === 200 && content) resolve(content.trim());
          else reject(new Error('Vision HTTP ' + res.statusCode));
        },
        fail(err) {
          reject(err);
        }
      });
    });
  });
}

function analyzeComputerPhoto(filePath) {
  const prompt =
    '这是骑行码表照片或骑行记录截图。请提取其中的里程(km)、均速(km/h)、功率(W)、踏频(RPM)、爬升(m)，并用冷静专业的口吻给出3行简短赛后复盘（不要出现“AI”或“医院”字样，每行不超过45字，换行分隔）。';
  return visionAnalyze(filePath, prompt, 280).then(raw =>
    raw.split(/\r?\n/).map(s => s.replace(/^[\d\-\*\•◆\.\s、]+/, '').trim()).filter(Boolean).slice(0, 3)
  );
}

function analyzeBikeFitPhoto(filePath, isVideo) {
  const prompt = isVideo
    ? '这是公路车骑行短视频的侧面关键帧。请像专业 Bike Fitter 一样快速评估坐垫高低、腿部伸展与背部姿态，只输出1句极简建议（严格不超过24个汉字），如“坐垫偏低约6mm · 建议调高减轻前膝压迫”。严禁出现AI、模型、预测、医院等词。'
    : '这是公路车侧面骑行照片。请像专业 Bike Fitter 一样评估坐垫高低与膝盖负荷，只输出1句极简建议（严格不超过24个汉字），如“坐垫偏低约6mm · 建议调高减轻前膝压迫”。严禁出现AI、模型、预测、医院等词。';
  return visionAnalyze(filePath, prompt, 80);
}

function identifyBikePhoto(filePath) {
  const prompt =
    '这是一张自行车照片。请尽量识别品牌、车型或类型与轮组特征，只输出一句极简车型名称（例如：Specialized Tarmac SL8 · 碳纤维轮组），不超过20个字，不要多余解释。';
  return visionAnalyze(filePath, prompt, 60);
}

function getFutureForecast(rider, weather, targetRace) {
  const sys =
    '你是资深公路车教练。只输出1句极简提醒（严格不超过22个汉字），包含补给时机或踏频建议，如“25与50分补胶 · 顶风保88踏频”。严禁出现AI、未来、推演、预测、模型、医院等词。';
  const user = `FTP ${rider.ftp}W，${rider.wkg} W/kg，路线：${targetRace}，天气：${weather.tempC}°C ${weather.dirText}${weather.level}级。`;
  return chat(sys, user, 60);
}

function analyzeForwardRoadView(filePath) {
  const prompt =
    '这是骑行者车把朝前拍摄的前方视角画面。请快速判断路面干湿/障碍物/坡度或风景氛围，只输出1句极简提示（严格不超过20个汉字），如“路面干燥畅通 · 顺光极佳适合出片”或“前方右侧有汇入车流 · 注意控速”。严禁出现AI、模型、预测、医院等词。';
  return visionAnalyze(filePath, prompt, 70);
}

function extractJson(text) {
  const m = String(text || '').match(/\{[\s\S]*\}/);
  if (!m) throw new Error('No JSON');
  return JSON.parse(m[0]);
}

/* 1. 单拍照按钮 6 路视觉自动分流 + 静默防造假检测（翻拍屏幕/网图水印/违背物理数据） */
function smartSnapRouter(filePath) {
  const prompt =
    '请判断这张骑行相关图片属于哪一类：hazard(路面坑洼/积水/井盖松动/违停占道/夜间无灯等道路安全隐患)、computer(码表或运动截图)、scenery(风景/队友画面)、repair(链条/后拨/碟刹/轮胎故障特写)、bike(整车或轮组装备)、posture(侧面坐姿)。' +
    '同时严格检查是否疑似造假（明显翻拍电脑屏幕摩尔纹、明显第三方网图水印、或均速>55km/h等违背人力骑行常识的数据）。' +
    '只输出严格 JSON，不要多余文字或markdown：' +
    '{"type":"hazard|computer|scenery|repair|bike|posture","title":"不超过10字标题","dist":"里程数字或空","speed":"均速数字或空","power":"功率数字或空","bikeName":"车型或装备名或空","estPrice":"若为bike给二手估值区间如¥12,000-14,000否则空","suspectFake":false,"fakeReason":"若suspectFake为true写简短原因否则空","oneLiner":"不超过24字极简专业结论或急救步骤，严禁出现AI/模型/预测/医院"}';
  return visionAnalyze(filePath, prompt, 300).then(extractJson);
}

/* 2. 约骑一句话自然语言建局（自动识别时间/地点/均速/人数/对应上海路线） */
function parseNaturalRide(sentence) {
  const sys =
    '你是上海前滩骑行俱乐部的约骑助手。把用户的一句大白话解析成严格 JSON，不要输出多余文字或markdown：' +
    '{"title":"简短时间与地点标题，如周六 06:30 · 前滩太古里","pace":"均速与风格，如32 km/h · 严禁拉扯","spots":"1/上限人数，如1/8人","routeId":"根据地点选qiantan或dishui或dianshan，默认qiantan"}';
  return chat(sys, sentence, 180).then(extractJson);
}

module.exports = {
  chat,
  getKneeGuidance,
  getRideDebrief,
  getPackCommentary,
  analyzeComputerPhoto,
  analyzeBikeFitPhoto,
  identifyBikePhoto,
  getFutureForecast,
  analyzeForwardRoadView,
  smartSnapRouter,
  parseNaturalRide
};
