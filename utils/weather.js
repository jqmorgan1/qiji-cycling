// 骑迹 QÍJÌ — 实时气象与城市路线加载器（全部城市数据均从 config/city-pack.js 读取）
const cityPack = require('../config/city-pack');

const CLASSIC_ROUTES = cityPack.classicRoutes;
const SURVIVAL_POIS = cityPack.survivalPois;

function windDirText(deg) {
  const dirs = ['北风', '东北风', '东风', '东南风', '南风', '西南风', '西风', '西北风'];
  return dirs[Math.round(((deg % 360) / 45)) % 8];
}

function beaufortLevel(kmh) {
  if (kmh < 6) return 1;
  if (kmh < 12) return 2;
  if (kmh < 20) return 3;
  if (kmh < 29) return 4;
  return 5;
}

function fetchQiantanWeather() {
  const { latitude, longitude, timezone } = cityPack.weatherCoords;
  return new Promise(resolve => {
    wx.request({
      url: `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,wind_speed_10m,wind_direction_10m&timezone=${timezone || 'Asia%2FShanghai'}`,
      timeout: 5000,
      success(res) {
        const cur = res.data && res.data.current;
        if (res.statusCode === 200 && cur) {
          const tempC = Math.round(cur.temperature_2m);
          const kmh = Math.round(cur.wind_speed_10m);
          const dirText = windDirText(Math.round(cur.wind_direction_10m));
          const level = beaufortLevel(kmh);
          const feels = tempC - (kmh > 15 ? 2 : 1);
          const clothing = feels <= 6 ? '抓绒长袖 + 夹克' : feels <= 13 ? '长袖 + 防风马甲' : feels <= 19 ? '短袖 + 臂套' : '透气短袖骑行服';
          const strategy = dirText.includes('北') ? '先向北顶风' : dirText.includes('南') ? '先向南顶风' : '江边偏侧风';
          const strategySub = dirText.includes('东') || dirText.includes('西') ? '小队斜线避风' : '回程顺风省力';
          resolve({ tempC, dirText, level, strategy, strategySub, clothing, feels: `江边体感 ${feels}°C` });
          return;
        }
        resolve(null);
      },
      fail() {
        resolve(null);
      }
    });
  });
}

module.exports = {
  CITY_PACK: cityPack,
  CLASSIC_ROUTES,
  SURVIVAL_POIS,
  fetchQiantanWeather
};
