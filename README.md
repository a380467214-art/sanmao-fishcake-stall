# 三猫鱼饼摊 / Sanmao's Fishcake Stall

江南老街最热闹的猫咪鱼饼小摊，爆笑与治愈并存的 AI 竖屏短剧官方中英双语 IP 网站。

- 线上地址：https://sanmao.cloud.run
- 官方 YouTube 频道：[@ThreeRescueCats](https://www.youtube.com/@ThreeRescueCats)

## 特性

- **YouTube 频道实时同步（`/api/channel`）**：无需 API Key，服务端直接拉取 YouTube 官方 Atom/RSS 源与频道头像，每 5 分钟自动缓存更新（支持前端一键手动刷新），新视频发布后自动置顶到首屏与剧集影院。
- **江南深夜影院画廊风排版**：与实拍质感 WebP 角色剧照统一的暗暖胡桃木与灯笼琥珀色系，完整呈现三位猫掌柜（灰总 Boss Grey、娇娇 Jojo、圆宝 Bao）及底部道具，全面适配桌面端与移动端。
- **中英双语一键切换**：顶部右上角随时切换 `中文 / EN`。

## 本地运行

需要 Node.js 22+（零外部依赖，直接启动）：

```bash
npm start
```

启动后访问 `http://localhost:8080`。如需切换同步的 YouTube 频道，可通过环境变量指定：

```bash
YOUTUBE_CHANNEL_ID=UC4oLJW1z9P4FesQ4cWrRR0A YOUTUBE_CHANNEL_HANDLE=@ThreeRescueCats npm start
```
