# 骑迹开放骑行数据链协议（QÍJÌ Open Cycling Data Chain v1.0）

> **合法合规声明**：本项目**永久不发币、不涉任何虚拟货币、Token 交易或金融募资**。我们仅使用区块链的**密码学哈希链式存证（Hash Chain）**技术，确保每一条城市路况、器材实测与骑行健康数据真实可信、全程可溯源、不可篡改。  
> 任何城市节点基于本协议产生的真迹数据，天然汇入同一条开放可信的数据链条，用的人越多，数据飞轮越强。

---

## 1. 通用链式信封结构（Hash-Chained Envelope）

每一条写入 `data_vault` 的记录均通过 `prevHash → recordHash` 首尾相扣，任何单条篡改都会触发链校验告警：

```json
{
  "id": "v_1765963200000_a8f2",
  "seq": 42,
  "prevHash": "0x7A91C4E2B0183D5F",
  "recordHash": "0x3F82D109E4A7C62B",
  "schemaVersion": "1.0",
  "cityId": "shanghai-qiantan",
  "domain": "road_safety | biomech_feel | gear_telemetry | trust_consensus",
  "capturedAt": "2026-12-17T09:30:00.000Z",
  "ts": 1765963200000,
  "memberNo": "No. 008",
  "trustLevel": "L2_LIVE_VERIFIED | L1_SELF_REPORTED",
  "geo": { "lat": 31.15102, "lng": 121.47401 },
  "weatherSnapshot": { "tempC": 12, "dirText": "东北风", "level": 2 },
  "payload": {}
}
```

### 防造假血统分级（Data Lineage）
- **`L2_LIVE_VERIFIED`（黄金真迹）**：必须同时满足「原生摄像头现场直拍 + 实时 GPS 定位 + 物理极限校验通过 + 视觉防翻拍/网图校验通过」。只有 L2 数据可进入公信榜与核心训练集。
- **`L1_SELF_REPORTED`（分享级）**：相册选图或手动录入，仅用于个人纪念与微信群分享，不污染公信库。
- **`REJECTED`（已拦截）**：物理不可能极值（如均速 > 58 km/h、持续功率 > 550 W）或疑似屏幕翻拍/网图，直接拦截不入库。

---

## 2. 四大开放数据域（`payload` 规范）

### ① `road_safety` — 城市慢行路况与动态生命周期
用于构建高鲜度城市骑行安全图谱（支持隐患发现 → 社区确真 → 修复消亡完整 TTL）：
- 上报：`{ snapType: "hazard", landmark, title, summary }`
- 复核消亡：`{ action: "hazard_resolved", itemId, itemTitle, landmark }`

### ② `biomech_feel` — 运动医学「负荷 × 环境 × 器材 × 体感」因果集
用于训练个性化护膝与骑行穿衣/负荷恢复模型：
- 骑后体感：`{ feel: "轻盈|微酸|膝紧", distanceKm, avgSpeed, np, ftp, weightKg, bike, tireWidth, psiFront, psiRear, isWet }`
- 穿衣热舒适反馈：`{ subType: "thermal_comfort", clothingSuggestion, comfortFeedback: "刚刚好|偏冷|偏热", ftp }`

### ③ `gear_telemetry` — 零软文高端器材实测与故障库
用于客观统计真实里程下的轮胎防扎率、车架/套件故障率：
- `{ snapType: "repair|bike", bike, summary, distanceKm, avgSpeed, np }`

### ④ `trust_consensus` — 社区共识标注（RLHF）与线下履约信用图谱
用于去中心化数据清洗与高信用约骑撮合：
- 共识投票：`{ action: "community_vote", itemId, itemTitle, approve: true|false, voteWeight: 1|2 }`
- 契约与致谢：`{ action: "pledge_sign|pledge_cancel|peer_endorse", squadTitle, target, badge }`

---

## 3. 三层无币「不可篡改」与社区自治架构

1. **端侧哈希链 + Merkle 区块封存（`utils/vault.js`）**
   - 每条真迹通过 `prevHash → recordHash` 首尾相扣；每累计 5 条自动计算二叉树 `merkleRoot` 并封存为标准区块（`height` / `prevBlockHash` / `merkleRoot` / `blockHash`）。
2. **云端只增不改存证锚定 + 公开根哈希公示（`cloudfunctions/qiji-chain`）**
   - 区块上链后写入只增不改集合 `chain_blocks`（拒绝任何 `update` / `remove`，附服务端不可伪造时间戳）；每日通过 `dailyRootSnapshot` 导出全网 `merkleRoot` 公示至 GitHub 公开仓库，**哪怕运营方自己想回改历史数据也会立刻被全网校验识破**。
3. **三方博弈社区自治（`utils/governance.js`）**
   - 初始信誉 100 分，`<50` 禁投票，`≥200` 自动晋升「城市评审（2 票权重）」，净票 `≥3` 确真、`≤-3` 拦截；与共识一致 `+1`、恶意乱投 `-2`。
   - 每一笔信誉变动均强制写入带链上指纹的公开流水，**无管理员暗箱加分，全社区透明自治**。

