#!/usr/bin/env node
/**
 * Static validation for the study content and source files.
 * No dependencies, runs in CI with plain Node.js.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (name) => fs.readFileSync(path.join(ROOT, name), "utf8");

const failures = [];
const notes = [];
const fail = (message) => failures.push(message);

/* ---- Load data files in a browser-like sandbox ---- */
const sandbox = { window: {} };
vm.createContext(sandbox);
for (const file of ["data-jj.js", "data-gs.js", "data-quiz.js"]) {
  try {
    vm.runInContext(read(file), sandbox, { filename: file });
  } catch (error) {
    fail(`${file} 无法执行: ${error.message}`);
  }
}

const JJ = sandbox.window.JJ_DATA;
const GS = sandbox.window.GS_DATA;
const QUESTIONS = sandbox.window.QUIZ_DATA;

if (!JJ || !GS || !Array.isArray(QUESTIONS)) {
  console.error("数据加载失败，无法继续校验。");
  process.exit(1);
}

const parts = [...JJ.parts, ...GS.parts];
const chapters = parts.flatMap((part) => part.chapters);
const chapterIds = new Set();

/* ---- Chapter checks ---- */
for (const chapter of chapters) {
  if (!/^(jj|gs)-\d+$/.test(chapter.id)) fail(`章节 id 格式错误: ${chapter.id}`);
  if (chapterIds.has(chapter.id)) fail(`章节 id 重复: ${chapter.id}`);
  chapterIds.add(chapter.id);
  if (!Number.isInteger(chapter.no) || chapter.no < 1) fail(`${chapter.id} 缺少章节号`);
  if (!chapter.title || !chapter.title.trim()) fail(`${chapter.id} 缺少标题`);
  if (!Number.isFinite(chapter.w) || chapter.w <= 0) fail(`${chapter.id} 参考分值无效`);
  if (![1, 2, 3].includes(chapter.diff)) fail(`${chapter.id} 难度应为 1–3`);
  if (!chapter.tip || chapter.tip.length < 2) fail(`${chapter.id} 缺少记忆锦囊`);
  if (!Array.isArray(chapter.points) || chapter.points.length < 4) {
    fail(`${chapter.id} 考点少于 4 个`);
  }
  for (const point of chapter.points || []) {
    if (!point.t || !point.d) fail(`${chapter.id} 存在不完整考点`);
  }
}

if (chapters.length !== 48) fail(`章节总数应为 48，实际 ${chapters.length}`);
if (JJ.parts.reduce((n, p) => n + p.chapters.length, 0) !== 37) fail("经济基础应为 37 章");
if (GS.parts.reduce((n, p) => n + p.chapters.length, 0) !== 11) fail("工商管理应为 11 章");

const pointCount = chapters.reduce((n, c) => n + (c.points?.length || 0), 0);
if (pointCount !== 240) fail(`考点总数应为 240，实际 ${pointCount}`);

/* ---- Question checks ---- */
const questionIds = new Set();
const perChapter = new Map();
for (const q of QUESTIONS) {
  if (questionIds.has(q.id)) fail(`题目 id 重复: ${q.id}`);
  questionIds.add(q.id);
  if (!chapterIds.has(q.ch)) fail(`${q.id} 指向不存在的章节 ${q.ch}`);
  perChapter.set(q.ch, (perChapter.get(q.ch) || 0) + 1);
  if (!["single", "multi"].includes(q.type)) fail(`${q.id} 题型无效`);
  if (!q.q || !q.e) fail(`${q.id} 缺少题干或解析`);
  if (!Array.isArray(q.o) || q.o.length < 4) fail(`${q.id} 选项少于 4 个`);
  if (!Array.isArray(q.a) || q.a.length === 0) fail(`${q.id} 缺少答案`);
  if (new Set(q.a).size !== q.a.length) fail(`${q.id} 答案重复`);
  for (const index of q.a || []) {
    if (!Number.isInteger(index) || index < 0 || index >= q.o.length) {
      fail(`${q.id} 答案下标越界`);
    }
  }
  if (q.type === "single" && q.a.length !== 1) fail(`${q.id} 单选题答案数量不为 1`);
  if (q.type === "multi" && q.a.length < 2) fail(`${q.id} 多选题答案少于 2 个`);
}

if (QUESTIONS.length < 100) fail(`题目总数应不少于 100，实际 ${QUESTIONS.length}`);
for (const chapter of chapters) {
  if (!perChapter.get(chapter.id)) fail(`${chapter.id} 没有配套题目`);
}

/* ---- Source syntax and link checks ---- */
for (const file of ["data-jj.js", "data-gs.js", "data-quiz.js", "app.js"]) {
  try {
    new vm.Script(read(file), { filename: file });
  } catch (error) {
    fail(`${file} 语法错误: ${error.message}`);
  }
}

const html = read("index.html");
for (const file of ["styles.css", "data-jj.js", "data-gs.js", "data-quiz.js", "app.js"]) {
  if (!html.includes(file)) fail(`index.html 未引用 ${file}`);
}

const sourceText = ["index.html", "styles.css", "app.js", "data-jj.js", "data-gs.js", "data-quiz.js"]
  .map(read)
  .join("\n");
for (const pattern of [/\/Users\//, /127\.0\.0\.1/, /localhost/, /(api[_-]?key|secret|password)\s*[:=]/i]) {
  if (pattern.test(sourceText)) fail(`源码疑似包含隐私或密钥: ${pattern}`);
}

/* ---- Report ---- */
notes.push(`章节：${chapters.length}（经济基础 37 + 工商管理 11）`);
notes.push(`考点：${pointCount}`);
notes.push(`题目：${QUESTIONS.length}（多选 ${QUESTIONS.filter((q) => q.type === "multi").length}）`);
notes.push(`每章题目：${Math.min(...perChapter.values())}–${Math.max(...perChapter.values())} 道`);

console.log(notes.map((line) => `· ${line}`).join("\n"));

if (failures.length) {
  console.error(`\n校验失败（${failures.length} 项）：`);
  for (const failure of failures) console.error(`  ✗ ${failure}`);
  process.exit(1);
}

console.log("\n✓ 数据与源码校验通过");
