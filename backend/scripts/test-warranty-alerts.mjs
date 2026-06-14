import { strict as assert } from "node:assert";
import { dashboardService } from "../src/services/dashboard.service.ts";
import { equipment } from "../src/database/seeds/seed.ts";

const DAY = 86400000;
const now = Date.now();

console.log("种子设备保修到期日 & 剩余天数:");
equipment.forEach((item) => {
  const daysLeft = Math.ceil((new Date(item.warrantyExpiresAt).getTime() - now) / DAY);
  console.log(`  ${item.name} → ${item.warrantyExpiresAt}（剩余 ${daysLeft} 天）`);
});

console.log("\n--- 测试 1：预警列表包含 120 天内到期的设备 ---");
const alerts = dashboardService.summary().warrantyAlerts;
console.log("预警设备数量:", alerts.length);

const expectedAlertIds = equipment
  .filter((item) => new Date(item.warrantyExpiresAt).getTime() < now + 120 * DAY)
  .sort((a, b) => new Date(a.warrantyExpiresAt).getTime() - new Date(b.warrantyExpiresAt).getTime())
  .map((item) => item.id);
console.log("120 天内到期的设备 ID:", expectedAlertIds);

const alertIds = alerts.map((a) => a.id);
assert.deepEqual(alertIds, expectedAlertIds, "预警列表应恰好包含 120 天内到期的设备");
console.log("✓ 通过");

console.log("\n--- 测试 2：两条种子设备都在预警列表中 ---");
assert.ok(alertIds.includes("eq-sterile-03"), "高压灭菌锅 (eq-sterile-03) 应在预警列表中");
assert.ok(alertIds.includes("eq-micro-02"), "倒置荧光显微镜 (eq-micro-02) 应在预警列表中");
console.log("✓ 通过");

console.log("\n--- 测试 3：预警列表按到期时间升序排列 ---");
if (alerts.length >= 2) {
  for (let i = 1; i < alerts.length; i++) {
    const prev = new Date(alerts[i - 1].warrantyExpiresAt).getTime();
    const curr = new Date(alerts[i].warrantyExpiresAt).getTime();
    assert.ok(prev <= curr, `${alerts[i - 1].name} 应比 ${alerts[i].name} 先到期`);
  }
}
console.log("✓ 通过");

console.log("\n--- 测试 4：已过保设备也在预警列表中 ---");
const sterile03 = alerts.find((a) => a.id === "eq-sterile-03");
assert.ok(sterile03, "高压灭菌锅应在预警列表中");
const daysLeftSterile = Math.ceil((new Date(sterile03.warrantyExpiresAt).getTime() - now) / DAY);
console.log(`高压灭菌锅剩余 ${daysLeftSterile} 天`);
assert.ok(daysLeftSterile <= 120, "高压灭菌锅应在 120 天预警范围内");
console.log("✓ 通过");

console.log("\n--- 测试 5：远期设备不在预警列表中 ---");
const hplc01 = alerts.find((a) => a.id === "eq-hplc-01");
assert.equal(hplc01, undefined, "高效液相色谱仪（>120 天）不应在预警列表中");
console.log("✓ 通过");

console.log("\n=== 全部测试通过 ===");
