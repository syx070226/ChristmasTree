# ChristmasTree

# 冬夜来信 · Christmas Tree

一棵可以用手势打开的粒子圣诞树。张开手掌，树上的灯光会散成爱心或展开照片。握拳后，星光重新聚成树。网页自带雪景、音乐盒和离线手势识别。

**快速体验**　直接用桌面版 Edge 或 Chrome 打开根目录的 [index.html](./index.html)。如果从 GitHub 下载了 ZIP，先解压。运行网页无需安装依赖，不需要联网或启动服务器。

## 制作自己的版本

1. 点「添加照片」，或将图片拖进页面。最多 48 张，建议使用 JPG、PNG 或 WebP。网页会压缩图片，最长边保留至 1600 像素。展开后可翻页，点照片可看大图或移除。
2. 点右上角「换音乐」，选「选择本地音乐」。推荐 MP3 或 WAV，其他格式取决于浏览器的解码能力。可以试听、暂停、调音量、拖动进度或恢复内置的《平安夜》。页面重新打开后点音符开始播放。
3. 关闭音乐面板，点「保存离线版」。新 HTML 包含当前照片、自选音乐和音量。双击新文件检查，再把它复制到其他电脑。刷新或关闭前请先导出，原网页不会自动更新。

> 选择的文件由浏览器在本机处理。网页不会上传照片、录音或摄像头画面。导出的 HTML 包含可提取的照片和音频数据。将它提交到公开仓库前，请确认照片适合公开，且你有权分发这段音乐。若只想发布空白模板，使用项目原有的 index.html。

## 手势与快捷键

点「开启手势」，允许浏览器访问摄像头。尽量让手和背景的颜色有反差，保持光线和摄像头位置稳定。

1. 先移开手，点击预览画面左侧或右侧选择干净的背景，避开脸，点「记录空框」。
2. 将掌心对准圆点，指尖向上，五指分开，停稳约一秒。如果没有自动采集，可以手动记录。
3. 按提示在相同位置握拳，完成校准。之后张手展开、握拳收拢，每个动作保持半秒。更换环境时可重新校准。

识别基于背景差分和手形特征，不需要下载模型。逆光、背景移动或手超出方框会影响识别。相机权限被拒绝或没有摄像头时，可以用以下方式操作。

| 操作 | 效果 |
| --- | --- |
| 点击树或按空格 | 展开或收拢 |
| 左右拖动 | 旋转树，展开多页相册后可滑动翻页 |
| 左右方向键 | 切换照片、翻页或旋转 |
| H | 显示或隐藏操作区 |
| Esc | 关闭当前面板或退出全屏 |

## 上传到 GitHub

只想让朋友通过链接访问时，可以单独上传 `index.html`。如果想保留可维护的源代码，请把解压后的项目内容一起提交，确保仓库根目录能直接看到 `index.html`、`src/`、`tests/` 和 `build.mjs`。

在 GitHub 新建空仓库，例如 `christmas-tree`。下列命令适用于 Windows PowerShell，请在含 `index.html` 的文件夹中运行，将地址中的 YOUR_USERNAME 换成你的 GitHub 用户名。若仓库已有提交，请先克隆仓库并复制文件，避免覆盖原有历史。

```powershell
git init -b main
git add .gitignore .gitattributes .nojekyll README.md index.html build.mjs src tests
git status
git commit -m "Add offline Christmas tree and music picker"
git remote add origin https://github.com/YOUR_USERNAME/christmas-tree.git
git push -u origin main
```

如需展示网页，在仓库 **Settings → Pages** 中选择 **Deploy from a branch**，分支选 `main`，目录选 `/ (root)`，保存后从 Pages 设置页查看网址。网页上的照片和音乐修改只在本机生效，不会自动写回 GitHub。

想让访客听到你选择的音乐，可以将「保存离线版」下载的文件改名为 `index.html` 后提交，也可以使用下面的构建命令。网页上传单个文件上限为 25 MiB，普通 Git 推送的单文件上限为 100 MiB。内嵌音频经过 Base64 编码后体积约为原来的 4/3，发布前留意文件大小。

[GitHub Pages 发布设置](https://docs.github.com/zh/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [GitHub 文件大小说明](https://docs.github.com/zh/repositories/working-with-files/managing-large-files/about-large-files-on-github)

## 开发与构建

只有修改源码或运行测试才需要 Node.js 18 或更高版本。构建和测试只使用 Node.js 内置模块，无需 npm install。

```powershell
# 用内置《平安夜》生成空白模板
node build.mjs

# 核对模板与源码是否一致
node build.mjs --check

# 运行自动测试
node --test tests/offline.test.mjs
```

如需指定网站默认音乐，把下面的路径改为自己的文件路径。音频会直接写入 `index.html`。源音乐可以放在项目外，提交时无需上传原音频文件。

```powershell
node build.mjs --music "D:\Music\winter.mp3"
node build.mjs --music "D:\Music\winter.mp3" --check
```

**构建会覆盖根目录的 index.html。** 如果已经通过网页导出了含自选照片或歌曲的版本，请将个性化文件存放到项目外。无参数构建会恢复空白相册和默认音乐。

| 文件 | 用途 |
| --- | --- |
| `index.html` | 可双击的完整网页，也是 GitHub Pages 的入口 |
| `src/index.template.html`、`src/styles.css` | 页面结构、图形标题与样式 |
| `src/main.js` | 入口、控件图标和各段代码的组合顺序 |
| `src/scene.js`、`src/particles.js` | 雪景、树形、星光、粒子动画 |
| `src/photos.js`、`src/export.js` | 图片处理、相册布局和单文件导出 |
| `src/gestures.js` | 摄像头预览、手势校准与分类 |
| `src/music.js` | 音乐盒合成、导入、播放和音量 |
| `src/controls.js` | 鼠标、触控、快捷键和动画循环 |
| `build.mjs` | 将上述源码内联到同一个 HTML 文件 |
| `tests/offline.test.mjs` | 在模拟浏览器环境中检查交互、媒体数据和重复导出 |

测试不会打开摄像头或播放声音。修改后请用浏览器打开生成的文件，手动检查音乐解码、真实手势及断网使用。
