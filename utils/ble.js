// 骑迹 QÍJÌ — 微信原生蓝牙功率计 / 骑行台直连引擎 (完美支持 iPhone & Android)
// 遵循标准 Bluetooth SIG Cycling Power Service (0x1818 / 0x2A63)

const CPS_SERVICE = '00001818-0000-1000-8000-00805F9B34FB';
const CPS_CHAR = '00002A63-0000-1000-8000-00805F9B34FB';

let prevCrankRevs = null;
let prevCrankTime = null;
let overloadSec = 0;

function parsePowerPacket(buffer) {
  const view = new DataView(buffer);
  if (view.byteLength < 4) return null;
  const flags = view.getUint16(0, true);
  const watts = Math.max(0, view.getInt16(2, true));
  let cadence = 0;

  let offset = 4;
  if (flags & 0x0001) offset += 1;
  if (flags & 0x0004) offset += 2;
  if (flags & 0x0010) offset += 6;
  if ((flags & 0x0020) && view.byteLength >= offset + 4) {
    const revs = view.getUint16(offset, true);
    const t1024 = view.getUint16(offset + 2, true);
    if (prevCrankRevs !== null && prevCrankTime !== null) {
      const dRevs = (revs - prevCrankRevs + 65536) % 65536;
      const dTime = (t1024 - prevCrankTime + 65536) % 65536;
      if (dTime > 0 && dRevs > 0 && dRevs < 20) {
        cadence = Math.round((dRevs / (dTime / 1024)) * 60);
      }
    }
    prevCrankRevs = revs;
    prevCrankTime = t1024;
  }

  let torqueNm = 0;
  if (watts > 10 && cadence >= 25) {
    torqueNm = Math.round((watts / ((2 * Math.PI * cadence) / 60)) * 10) / 10;
  }

  const isOverload = watts >= 190 && cadence > 25 && cadence < 72;
  if (isOverload) overloadSec += 1;
  else overloadSec = Math.max(0, overloadSec - 1);

  return { watts, cadence, torqueNm, isOverload, overloadSec };
}

function scanAndConnectPowerMeter(callbacks) {
  const onStatus = (callbacks && callbacks.onStatus) || function () {};
  const onData = (callbacks && callbacks.onData) || function () {};

  wx.openBluetoothAdapter({
    success() {
      onStatus('蓝牙已开启，正在扫描附近功率计 / 骑行台...');
      wx.startBluetoothDevicesDiscovery({
        services: ['1818'],
        allowDuplicatesKey: false,
        success() {
          wx.onBluetoothDeviceFound(res => {
            const dev = res.devices && res.devices[0];
            if (!dev) return;
            wx.stopBluetoothDevicesDiscovery();
            onStatus('发现设备：' + (dev.name || dev.deviceId) + '，正在连接...');
            wx.createBLEConnection({
              deviceId: dev.deviceId,
              success() {
                onStatus('已连接：' + (dev.name || '蓝牙功率计'));
                wx.getBLEDeviceServices({
                  deviceId: dev.deviceId,
                  success() {
                    wx.getBLEDeviceCharacteristics({
                      deviceId: dev.deviceId,
                      serviceId: CPS_SERVICE,
                      success() {
                        wx.notifyBLECharacteristicValueChange({
                          deviceId: dev.deviceId,
                          serviceId: CPS_SERVICE,
                          characteristicId: CPS_CHAR,
                          state: true,
                          success() {
                            wx.onBLECharacteristicValueChange(evt => {
                              const parsed = parsePowerPacket(evt.value);
                              if (!parsed) return;
                              if (parsed.overloadSec === 5) {
                                wx.vibrateLong();
                              }
                              onData(parsed);
                            });
                          }
                        });
                      }
                    });
                  }
                });
              },
              fail() {
                onStatus('连接失败，请踩两脚唤醒功率计后重试');
              }
            });
          });
        },
        fail() {
          onStatus('扫描启动失败，请检查手机蓝牙权限');
        }
      });
    },
    fail() {
      onStatus('请先开启手机蓝牙（真机扫码支持 iPhone 直连功率计）');
    }
  });
}

module.exports = {
  scanAndConnectPowerMeter
};
