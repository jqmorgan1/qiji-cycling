// 骑迹 QÍJÌ — 微信云函数：安全中转智谱 glm-4-flash / glm-4v-flash
// 部署时在微信云开发控制台设置环境变量 ZHIPU_API_KEY（无需暴露在前端代码里）

const cloud = require('wx-server-sdk');
const https = require('https');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const apiKey = process.env.ZHIPU_API_KEY || '';
  if (!apiKey) {
    return { ok: false, error: '请在云函数环境变量中配置 ZHIPU_API_KEY' };
  }

  const payload = JSON.stringify({
    model: event.model || 'glm-4-flash',
    temperature: typeof event.temperature === 'number' ? event.temperature : 0.55,
    max_tokens: event.max_tokens || 260,
    messages: event.messages || []
  });

  return new Promise((resolve) => {
    const req = https.request(
      {
        hostname: 'open.bigmodel.cn',
        path: '/api/paas/v4/chat/completions',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + apiKey,
          'Content-Length': Buffer.byteLength(payload)
        },
        timeout: 15000
      },
      (res) => {
        let raw = '';
        res.on('data', chunk => { raw += chunk; });
        res.on('end', () => {
          try {
            const json = JSON.parse(raw);
            const content =
              json && json.choices && json.choices[0] &&
              json.choices[0].message && json.choices[0].message.content;
            resolve({ ok: res.statusCode === 200 && !!content, content: content ? content.trim() : '', status: res.statusCode });
          } catch (err) {
            resolve({ ok: false, error: 'JSON parse failed' });
          }
        });
      }
    );
    req.on('error', err => resolve({ ok: false, error: err.message }));
    req.write(payload);
    req.end();
  });
};
