// 骑迹 QÍJÌ — 北京节点示例城市包（复制覆盖 config/city-pack.js 即可秒切北京版）
module.exports = {
  cityId: 'beijing-miaofeng',
  cityName: '北京西山',
  nodeLabel: '北京妙峰山节点',
  defaultClub: '北京西山破风车队',
  weatherCoords: { latitude: 39.9400, longitude: 116.1000, timezone: 'Asia%2FShanghai' },
  classicRoutes: {
    qiantan: {
      id: 'qiantan',
      shortName: '妙峰山',
      name: '妙峰山牌楼 → 金顶 · 21km 爬坡',
      dist: '21 km',
      elev: '880 m',
      vibe: '京城圣山 · 均坡 4.2%',
      start: '妙峰山牌楼',
      coffee: '牌楼下补给咖啡站',
      center: { latitude: 40.0480, longitude: 116.0380, scale: 12 },
      points: [
        { latitude: 40.0140, longitude: 116.0750 },
        { latitude: 40.0360, longitude: 116.0520 },
        { latitude: 40.0680, longitude: 116.0260 },
        { latitude: 40.0920, longitude: 116.0120 }
      ]
    },
    dishui: {
      id: 'dishui',
      shortName: '戒台寺',
      name: '戒台寺 → 潭柘寺经典拉练 · 48km',
      dist: '48 km',
      elev: '620 m',
      vibe: '丘陵起伏 · 周末大集团',
      start: '石门营环岛',
      coffee: '潭柘寺脚下补给点',
      center: { latitude: 39.8800, longitude: 116.0600, scale: 12 },
      points: [
        { latitude: 39.8950, longitude: 116.1050 },
        { latitude: 39.8680, longitude: 116.0780 },
        { latitude: 39.8990, longitude: 116.0280 }
      ]
    },
    dianshan: {
      id: 'dianshan',
      shortName: '温榆河',
      name: '长安街夜骑 / 温榆河绿道 · 36km',
      dist: '36 km',
      elev: '45 m',
      vibe: '平路恢复 · 轻松咖啡局',
      start: '奥森南门',
      coffee: '望京骑友咖啡馆',
      center: { latitude: 40.0150, longitude: 116.3920, scale: 12 },
      points: [
        { latitude: 40.0080, longitude: 116.3880 },
        { latitude: 40.0320, longitude: 116.4150 },
        { latitude: 40.0550, longitude: 116.4420 }
      ]
    }
  },
  survivalPois: [
    { id: 1, type: 'coffee', latitude: 40.0145, longitude: 116.0745, title: '☕ 妙峰山牌楼骑友补给站' },
    { id: 2, type: 'wc',     latitude: 40.0510, longitude: 116.0410, title: '🚻 樱桃沟观景台公厕' },
    { id: 3, type: 'repair', latitude: 39.9180, longitude: 116.1120, title: '🔧 门头沟合作车店（免费打气/救急）' }
  ]
};
