// 骑迹 QÍJÌ — 成都节点示例城市包（复制覆盖 config/city-pack.js 即可秒切成都版）
module.exports = {
  cityId: 'chengdu-tianfu',
  cityName: '成都天府',
  nodeLabel: '成都绿道节点',
  defaultClub: '成都天府绿道车队',
  weatherCoords: { latitude: 30.5728, longitude: 104.0668, timezone: 'Asia%2FShanghai' },
  classicRoutes: {
    qiantan: {
      id: 'qiantan',
      shortName: '天府绿道',
      name: '天府绿道绕城一圈 · 100km',
      dist: '100 km',
      elev: '240 m',
      vibe: '全封闭无红绿灯 · 全国天花板',
      start: '桂溪生态公园',
      coffee: '青龙湖骑友咖啡驿站',
      center: { latitude: 30.6500, longitude: 104.0700, scale: 11 },
      points: [
        { latitude: 30.5720, longitude: 104.0720 },
        { latitude: 30.6480, longitude: 104.1980 },
        { latitude: 30.7520, longitude: 104.0850 },
        { latitude: 30.6650, longitude: 103.9420 },
        { latitude: 30.5720, longitude: 104.0720 }
      ]
    },
    dishui: {
      id: 'dishui',
      shortName: '龙泉山',
      name: '龙泉山仰天窝爬坡 · 34km',
      dist: '34 km',
      elev: '520 m',
      vibe: '周末爬坡拉扯 · 俯瞰成都',
      start: '龙泉驿桃源广场',
      coffee: '山顶日落咖啡站',
      center: { latitude: 30.5620, longitude: 104.3100, scale: 12 },
      points: [
        { latitude: 30.5560, longitude: 104.2740 },
        { latitude: 30.5680, longitude: 104.3120 },
        { latitude: 30.5820, longitude: 104.3450 }
      ]
    },
    dianshan: {
      id: 'dianshan',
      shortName: '兴隆湖',
      name: '兴隆湖环湖晨骑 · 26km',
      dist: '26 km',
      elev: '60 m',
      vibe: '湖景平路 · 稳态出片',
      start: '兴隆湖水下书店',
      coffee: '湖畔咖啡补给点',
      center: { latitude: 30.3980, longitude: 104.0850, scale: 13 },
      points: [
        { latitude: 30.3920, longitude: 104.0750 },
        { latitude: 30.4050, longitude: 104.0950 },
        { latitude: 30.3910, longitude: 104.0980 }
      ]
    }
  },
  survivalPois: [
    { id: 1, type: 'coffee', latitude: 30.5725, longitude: 104.0730, title: '☕ 桂溪公园落地窗看车咖啡' },
    { id: 2, type: 'wc',     latitude: 30.6485, longitude: 104.1970, title: '🚻 青龙湖绿道一级驿站公厕' },
    { id: 3, type: 'repair', latitude: 30.5710, longitude: 104.0690, title: '🔧 环球中心合作车店（打气/技师）' }
  ]
};
