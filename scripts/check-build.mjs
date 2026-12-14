#!/usr/bin/env node
/** Verify that the dist build is self-contained and contains the expected data. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FILE = path.join(ROOT, "dist", "index.html");
const failures = [];

if (!fs.existsSync(FILE)) {
  console.error("dist/index.html 不存在，请先运行 npm run build");
  process.exit(1);
}

const html = fs.readFileSync(FILE, "utf8");
const size = Buffer.byteLength(html, "utf8");
const checks = [
  ["单文件包含内联样式", html.includes("<style>")],
  ["单文件包含应用脚本", html.includes("window.JJ_DATA") && html.includes("zjjs-study-v1")],
  ["已移除外部样式表", !/<link[^>]+rel="stylesheet"/i.test(html)],
  ["已移除外部脚本", !/<script[^>]+src=/i.test(html)],
  ["包含 37 个经济基础章节", (html.match(/id: 'jj-\d+'/g) || []).length === 37],
  ["包含 11 个工商管理章节", (html.match(/id: 'gs-\d+'/g) || []).length === 11],
  ["没有本地绝对路径", !html.includes("/Users/")],
  ["没有开发服务器地址", !/127\.0\.0\.1|localhost/.test(html)],
  ["文件大于 150 KiB", size > 150 * 1024],
];

for (const [label, ok] of checks) {
  console.log(`${ok ? "✓" : "✗"} ${label}`);
  if (!ok) failures.push(label);
}

console.log(`\n构建体积：${(size / 1024).toFixed(1)} KiB`);
if (failures.length) process.exit(1);
