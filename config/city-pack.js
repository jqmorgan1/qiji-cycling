// 骑迹 QÍJÌ — 城市节点配置文件（10 分钟复制一座城）
// 欢迎任何城市的车店、领骑与开发者 Fork 本仓库，只需修改本文件即可发布你们城市的骑迹节点！
// 所有城市节点共用同一套 OPEN_SCHEMA.md 开放数据协议。

module.exports = {
  cityId: 'shanghai-qiantan',
  cityName: '上海前滩',
  nodeLabel: '上海前滩节点',
  defaultClub: '上海前滩核心车队',
  weatherCoords: {
    latitude: 31.1510,
    longitude: 121.4740,
    timezone: 'Asia%2FShanghai'
  },

  /* 经典路线（适配微信原生腾讯地图 <map>） */
  classicRoutes: {
    qiantan: {
      id: 'qiantan',
      shortName: '前滩',
      name: '前滩滨江绿道 · 32km 折返',
      dist: '32 km',
      elev: '85 m',
      vibe: '平路稳态 · 红绿灯极少',
      start: '前滩太古里南门',
      coffee: '滨江 Manner / Seesaw 补给站',
      center: { latitude: 31.1780, longitude: 121.4830, scale: 13 },
      points: [
        { latitude: 31.1510, longitude: 121.4740 },
        { latitude: 31.1605, longitude: 121.4765 },
        { latitude: 31.1712, longitude: 121.4795 },
        { latitude: 31.1835, longitude: 121.4840 },
        { latitude: 31.1960, longitude: 121.4895 },
        { latitude: 31.2095, longitude: 121.4950 }
      ]
    },
    dishui: {
      id: 'dishui',
      shortName: '滴水湖',
      name: '前滩 → 临港滴水湖 · 104km',
      dist: '104 km',
      elev: '185 m',
      vibe: '百公里拉练 · 顺风拉扯',
      start: '前滩单车俱乐部',
      coffee: '滴水湖一尺花园补给点',
      center: { latitude: 31.0350, longitude: 121.6900, scale: 10 },
      points: [
        { latitude: 31.1510, longitude: 121.4740 },
        { latitude: 31.1120, longitude: 121.5420 },
        { latitude: 31.0450, longitude: 121.6480 },
        { latitude: 30.9620, longitude: 121.7850 },
        { latitude: 30.8980, longitude: 121.9340 }
      ]
    },
    dianshan: {
      id: 'dianshan',
      shortName: '淀山湖',
      name: '淀山湖彩虹桥防汛路 · 62km',
      dist: '62 km',
      elev: '120 m',
      vibe: '湖景巡航 · 极佳出片',
      start: '青浦淀山湖大道集合点',
      coffee: '彩虹桥湖畔咖啡站',
      center: { latitude: 31.1240, longitude: 120.9750, scale: 12 },
      points: [
        { latitude: 31.1120, longitude: 121.0280 },
        { latitude: 31.1240, longitude: 120.9920 },
        { latitude: 31.1420, longitude: 120.9680 },
        { latitude: 31.1350, longitude: 120.9350 },
        { latitude: 31.1050, longitude: 120.9480 }
      ]
    }
  },

  /* 骑行生存地图点位：看车咖啡 / 干净厕所 / 救急打气 */
  survivalPois: [
    { id: 1, type: 'coffee', latitude: 31.1535, longitude: 121.4750, title: '☕ 滨江 Seesaw（落地窗看车）' },
    { id: 2, type: 'coffee', latitude: 31.1820, longitude: 121.4845, title: '☕ 浦东滨江 Manner 补给站' },
    { id: 3, type: 'wc',     latitude: 31.1640, longitude: 121.4775, title: '🚻 滨江驿站 4 号（干净公厕+直饮水）' },
    { id: 4, type: 'wc',     latitude: 31.1980, longitude: 121.4900, title: '🚻 世博文化公园北驿站公厕' },
    { id: 5, type: 'repair', latitude: 31.1518, longitude: 121.4735, title: '🔧 前滩合作车店（免费打气/技师救急）' },
    { id: 6, type: 'repair', latitude: 30.8995, longitude: 121.9310, title: '🔧 滴水湖西岛自助打气/补胎点' }
  ]
};
