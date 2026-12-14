# 中级经济师 · 通关学习系统

> 把 48 章，拆成每天 45 分钟。一个为中级经济师（工商管理）备考设计的开源学习系统。

[![CI](https://github.com/cartierhao/zhongji-economist/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/cartierhao/zhongji-economist/actions/workflows/ci.yml)
[![Deploy](https://github.com/cartierhao/zhongji-economist/actions/workflows/deploy-pages.yml/badge.svg?branch=main)](https://github.com/cartierhao/zhongji-economist/actions/workflows/deploy-pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Content: CC BY-NC-SA 4.0](https://img.shields.io/badge/Content-CC%20BY--NC--SA%204.0-lightgrey.svg)](LICENSE-CONTENT)
[![Vanilla JS](https://img.shields.io/badge/Vanilla-JS-f7df1e.svg)](app.js)

**[在线使用](https://cartierhao.github.io/zhongji-economist/)** · **[下载单文件版](https://github.com/cartierhao/zhongji-economist/releases/latest)** · **[使用说明](#怎么用)**

![系统概览](docs/screenshots/dashboard.jpg)

## 为什么做这个

中级经济师的知识点并不难，难的是**知道每天该学什么、学完有没有真的记住**。

这个项目把《经济基础知识》37 章与《工商管理专业知识和实务》11 章拆成一条可执行的学习路径：

- 按章节参考分值分配学习天数，而不是平均用力；
- 每个考点都能勾选、记笔记，学完一章才解锁对应记忆卡；
- 做错的题自动进错题本，答对一次就移出；
- 所有记录只存在浏览器本地，不需要注册、没有后端、不收集任何数据。

它不替代教材和官方大纲，而是一个帮你把“学—练—复习”跑起来的工具。

## 功能

- **三阶段路径**：基础精讲 → 强化提升 → 冲刺模考，自动计算起止日期；修改考试日期后计划自动重排。
- **48 章 · 240 个考点**：经济基础 37 章 + 工商管理 11 章，逐条勾选，附记忆锦囊与个人笔记。
- **101 道章节题**：单选 / 多选，覆盖每一章，提交后立即显示解析；支持随机、高频、错题、章节四种模式。
- **间隔复习卡片**：由考点自动生成 240 张卡，按「忘记 / 模糊 / 记住」安排下次复习。
- **学习数据**：专注时长、连续打卡、章节进度、正确率、薄弱章节、错题本。
- **专注计时**：15 / 25 / 45 分钟番茄钟，结束自动记录；支持手动补记。
- **本地优先**：数据保存在 `localStorage`，支持 JSON 导出 / 导入，可离线使用。
- **响应式**：桌面侧边栏 + 移动端底部导航，手机浏览器同样可用。
- **零依赖**：原生 HTML / CSS / JavaScript，没有构建框架，没有 npm 运行时依赖。

### 界面预览

| 章节精讲 | 智能刷题 | 记忆卡片 |
| :---: | :---: | :---: |
| ![章节精讲](docs/screenshots/chapter.jpg) | ![智能刷题](docs/screenshots/quiz.jpg) | ![记忆卡片](docs/screenshots/cards.jpg) |

<p align="center">
  <img src="docs/screenshots/mobile.jpg" width="300" alt="移动端概览">
  <br>
  <sub>移动端布局</sub>
</p>

## 怎么用

1. 打开 [在线版](https://cartierhao.github.io/zhongji-economist/)，或下载 Release 中的单文件 HTML 双击打开。
2. 到「设置」确认考试日期与每日目标。默认按 **2027-11-13**（历年 11 月中旬预估）和 **45 分钟/天** 生成计划。
3. 每天打开「概览」，照今日任务做三件事：**一章精讲 → 到期卡片 → 10 道题**。
4. 每章先勾考点，全部理解后点「标记本章已掌握」，这一章的记忆卡才会解锁。
5. 中断几天不用补进度，直接从下一个未完成章节继续即可。

> 成绩实行 2 年滚动管理，两科均需在连续两个考试年度内通过。两科满分均为 140 分，通常 84 分合格。

### 本地运行

需要 Node.js 18+ 与 Python 3.9+（仅用于构建脚本）。

```bash
git clone https://github.com/cartierhao/zhongji-economist.git
cd zhongji-economist

# 直接预览源码版
python3 -m http.server 4173
# 打开 http://localhost:4173

# 校验数据 + 构建单文件版
npm test
# 产物：dist/index.html
```

也可以直接双击 `index.html` 预览源码版；`dist/index.html` 是内联了 CSS / JS 的单文件版本，适合分发给不装开发环境的人。

## 项目结构

```text
.
├── index.html              # 页面骨架
├── styles.css              # 设计系统与响应式样式
├── app.js                  # 路由、计划、刷题、卡片、统计
├── data-jj.js              # 经济基础知识 37 章考点
├── data-gs.js              # 工商管理 11 章考点
├── data-quiz.js            # 101 道章节题库
├── scripts/
│   ├── build.py            # 内联资源，生成 dist/index.html
│   ├── validate.mjs        # 数据完整性 / 源码静态检查
│   └── check-build.mjs     # 单文件产物检查
├── docs/
│   ├── PUBLISHING.md       # 发布到 GitHub / Pages / Release 的步骤
│   ├── social-preview.png  # 仓库社交预览图
│   └── screenshots/        # README 截图
└── .github/workflows/      # CI、Pages 部署、Release
```

## 数据与隐私

- 没有后端、没有埋点、没有第三方字体或 CDN 请求。
- 学习记录保存在浏览器 `localStorage`，换设备前请在「设置 → 导出数据」备份。
- 无痕模式或清理浏览器数据会丢失记录。
- 页面可以直接断网使用；在线版也只是一个静态 HTML。

## 参与贡献

欢迎提交题目、修正考点、改进交互。开始之前请阅读 [CONTRIBUTING.md](CONTRIBUTING.md)。

特别需要：

- 指出表述不准确或已过时的考点；
- 补充更多高质量章节题（请附解析与依据）；
- 适配新的考试大纲；
- 改进无障碍与移动端体验。

提交前请运行：

```bash
npm test
```

## Roadmap

- [ ] 跟进 2027 年官方考试大纲与教材变化
- [ ] 增加更多专业方向（人力、金融、财税等）
- [ ] 扩充题库与模拟卷
- [ ] 增加学习计划导出（ICS / 打印版）
- [ ] PWA 离线安装支持

## 免责声明

本项目是个人开源学习工具，**不是官方项目**，与人力资源和社会保障部人事考试中心、中国人事考试网无隶属或合作关系。

“中级经济师”等考试名称及相关标识归相应权利人所有。考点与题目为依据公开考试大纲独立整理的学习笔记，不包含教材原文；内容仅供参考，不构成考试通过承诺。考试日期、大纲、教材与合格标准请以官方发布为准。

## License

| 范围 | 许可证 |
| --- | --- |
| 代码（HTML / CSS / JS / Python / 工作流） | [MIT](LICENSE) |
| 考点、题目、解析、学习文案等内容 | [CC BY-NC-SA 4.0](LICENSE-CONTENT) |

简单说：代码可以自由使用、修改、商用；题库和考点可以分享、改编，但**必须署名、非商业使用、并以相同方式共享**。请勿把题库直接打包进付费课程或付费资料。

维护者的发布步骤（首次推送、启用 Pages、打标签发版）见 [docs/PUBLISHING.md](docs/PUBLISHING.md)。

---

## English

A dependency-free, offline-first study planner for China's **Intermediate Economist** exam (Business Administration), built with vanilla HTML/CSS/JavaScript.

It turns 48 chapters and 240 exam points into a day-by-day plan, with chapter quizzes, spaced-repetition flashcards, a focus timer, and local-only progress tracking. The production build is a **single self-contained HTML file**.

```bash
git clone https://github.com/cartierhao/zhongji-economist.git
cd zhongji-economist
python3 -m http.server 4173   # preview source
npm test                      # validate + build dist/index.html
```

Code is MIT licensed. Educational content is CC BY-NC-SA 4.0. This is an independent project, not affiliated with any official exam authority.
