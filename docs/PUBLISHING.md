# 发布到 GitHub

这份清单把仓库推到 `cartierhao/zhongji-economist`，启用在线 Demo、Release 下载和社交预览。

## 0. 发布前检查

```bash
# 本地目录为 econ-study；从 GitHub 克隆后目录名为 zhongji-economist
cd econ-study
npm test
git status
```

预期：数据校验通过、产物大于 150 KiB、工作区只包含要发布的文件。

确认没有以下内容：

- `dist/`、`release/`、`node_modules/`
- `.DS_Store`、日志、截图原图
- 个人学习数据、浏览器缓存、密钥
- 教材原文或未授权的真题

## 1. 首次提交

仓库已经初始化，本地提交身份建议使用 GitHub noreply 邮箱：

```bash
git config user.name "cartierhao"
git config user.email "cartierhao@users.noreply.github.com"

git add .
git status
git commit -m "feat: initial release of the Intermediate Economist study system"
git branch -M main
```

如果还没有远程仓库，先在 GitHub 网页端创建 **空仓库**：

- Owner：`cartierhao`
- Repository name：`zhongji-economist`
- 不要勾选 README / .gitignore / LICENSE（本地已有）
- Public

然后关联并推送：

```bash
git remote add origin https://github.com/cartierhao/zhongji-economist.git
git push -u origin main
```

如果使用 SSH：

```bash
git remote add origin git@github.com:cartierhao/zhongji-economist.git
git push -u origin main
```

## 2. 启用 GitHub Pages

1. 打开仓库 **Settings → Pages**。
2. **Build and deployment → Source** 选择 **GitHub Actions**（不要选 Deploy from a branch）。
3. 打开 **Actions** 标签，等待 `Deploy to GitHub Pages` 运行完成。
4. 访问 `https://cartierhao.github.io/zhongji-economist/`。

如果 Pages 首次部署失败，通常是 Settings 中还没有把 Source 设为 GitHub Actions；改完后重新运行 workflow 即可。

## 3. 设置仓库信息

在仓库首页点 **About** 右侧齿轮：

**Description**

```text
中级经济师（工商管理）备考学习系统：48 章学习路径、240 个考点、101 道题、间隔复习卡片，单文件离线可用。
```

**Website**

```text
https://cartierhao.github.io/zhongji-economist/
```

**Topics**

```text
zhongji-economist
economist
study-planner
spaced-repetition
flashcards
vanilla-javascript
offline-first
education
china
```

**Social preview**

上传 `docs/social-preview.png`（1280×640）。

## 4. 发布 v1.0.0

确认 `main` 上的 CI 与 Pages 都是绿色，然后打标签：

```bash
git tag v1.0.0
git push origin v1.0.0
```

`Release` workflow 会：

- 构建单文件 `dist/index.html`；
- 生成 `zhongji-economist.html`；
- 生成 `zhongji-economist-v1.0.0.zip`；
- 创建 GitHub Release 并附加上述文件。

发布后检查：

- Release 页面能下载 HTML 和 ZIP；
- 双击下载的 HTML 能离线打开；
- 在线 Demo 的章节、刷题、卡片、设置都能正常使用；
- 移动端 390px 宽无横向滚动。

## 5. 后续更新

```bash
# 修改内容
npm test

git add .
git commit -m "content: 更新 2027 大纲考点"
git push

# 需要发版时
git tag v1.0.1
git push origin v1.0.1
```

`main` 每次推送都会自动部署 Demo；打 `v*` 标签才会生成 Release。

## 6. 如果改了仓库名

需要同步修改：

- `README.md` 中的徽章、Demo、克隆地址
- `package.json` 的 `homepage`、`repository`、`bugs`
- `.github/ISSUE_TEMPLATE/config.yml` 的联系链接
- `docs/PUBLISHING.md` 中的地址

可用命令快速检查：

```bash
grep -rn "cartierhao/zhongji-economist" --exclude-dir=.git .
```

## 7. 许可证与版权

- 代码：MIT（`LICENSE`）
- 考点、题目、解析、文案：CC BY-NC-SA 4.0（`LICENSE-CONTENT`）
- README 已包含非官方声明、商标归属和内容准确性提示。

如果未来接受商业合作或更换许可证，需要同时更新 README 的 License 表格、`package.json` 的 `license` 字段与 Release 说明。

## 8. 可选但推荐

- 在仓库 **Settings → General → Features** 开启 **Discussions**，用于学习方法和内容讨论。
- 添加 `good first issue` / `help wanted` 标签，方便新贡献者。
- 在 README 顶部放一张 Demo 截图（已配置），提高仓库首页的转化率。
- 发布后在相关社区分享时，说明“非官方、内容供学习参考”，避免误导。
