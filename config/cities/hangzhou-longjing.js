// 骑迹 QÍJÌ — 杭州节点示例城市包（复制覆盖 config/city-pack.js 即可秒切杭州版）
module.exports = {
  cityId: 'hangzhou-longjing',
  cityName: '杭州西湖',
  nodeLabel: '杭州龙井节点',
  defaultClub: '杭州龙井破风车队',
  weatherCoords: { latitude: 30.2450, longitude: 120.1200, timezone: 'Asia%2FShanghai' },
  classicRoutes: {
    qiantan: {
      id: 'qiantan',
      shortName: '龙井茶山',
      name: '龙井村 → 梅家坞经典茶山 · 28km',
      dist: '28 km',
      elev: '410 m',
      vibe: '茶园爬坡 · 极佳出片',
      start: '西湖杨公堤',
      coffee: '龙井山脚骑友咖啡馆',
      center: { latitude: 30.2200, longitude: 120.1050, scale: 13 },
      points: [
        { latitude: 30.2420, longitude: 120.1320 },
        { latitude: 30.2210, longitude: 120.1120 },
        { latitude: 30.2050, longitude: 120.0950 },
        { latitude: 30.1890, longitude: 120.1180 }
      ]
    },
    dishui: {
      id: 'dishui',
      shortName: '钱塘江',
      name: '钱塘江滨江绿道 · 45km 平路',
      dist: '45 km',
      elev: '40 m',
      vibe: '江风稳态 · 晨骑首选',
      start: '奥体莲花碗',
      coffee: '钱江世纪公园咖啡站',
      center: { latitude: 30.2150, longitude: 120.2250, scale: 12 },
      points: [
        { latitude: 30.2320, longitude: 120.2380 },
        { latitude: 30.2050, longitude: 120.2050 },
        { latitude: 30.1780, longitude: 120.1680 }
      ]
    },
    dianshan: {
      id: 'dianshan',
      shortName: '湘湖',
      name: '湘湖环湖恢复局 · 24km',
      dist: '24 km',
      elev: '75 m',
      vibe: '人少景美 · 新手友好',
      start: '湘湖一期南门',
      coffee: '湘湖畔手冲咖啡点',
      center: { latitude: 30.1380, longitude: 120.2180, scale: 13 },
      points: [
        { latitude: 30.1450, longitude: 120.2100 },
        { latitude: 30.1320, longitude: 120.2320 },
        { latitude: 30.1280, longitude: 120.2020 }
      ]
    }
  },
  survivalPois: [
    { id: 1, type: 'coffee', latitude: 30.2220, longitude: 120.1130, title: '☕ 龙井路口看车咖啡站' },
    { id: 2, type: 'wc',     latitude: 30.2150, longitude: 120.2200, title: '🚻 钱塘江绿道驿站公厕' },
    { id: 3, type: 'repair', latitude: 30.2310, longitude: 120.2360, title: '🔧 滨江合作车店（免费打气/快修）' }
  ]
};
