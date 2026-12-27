# 三猫鱼饼摊 / Sanmao's Fishcake Stall

江南老街最热闹的猫咪鱼饼小摊，爆笑与治愈并存的 AI 竖屏短剧官方中英双语 IP 网站。

- 线上地址：https://sanmao.cloud.run
- 最新短片：《猫咪剁鱼饼舞 / Cat Fishcake Chop Dance》https://youtube.com/shorts/UVG4VyIR1Yo

## 本地运行

需要 Node.js 22+（零外部依赖，直接启动）：

```bash
npm start
```

启动后在浏览器访问 `http://localhost:8080`（本机若 `8080` 被占用可通过 `PORT=8083` 指定端口，或直接运行本机工具箱一键脚本）。

## 项目结构

```text
.
├── server.js                    # 零依赖 Node.js 静态站点服务（适配 PORT 环境变量与 /healthz）
├── package.json                 # 项目配置与启动脚本
├── public/
│   ├── index.html               # 中英双语 IP 官网主页面
│   ├── styles.css               # 暖橙夜市电影感样式系统
│   ├── app.js                   # 中英切换、互动台词、页内视频试看与一键复制
│   ├── favicon.svg              # 娇娇香蕉装图标
│   └── assets/
│       ├── hero-stall.webp      # 江南老街三猫鱼饼摊首屏电影感全家福（1440×900）
│       ├── cat-huizong.webp     # 灰总（棕色牛仔帽 + 深灰小马甲，硬汉摊主）
│       ├── cat-jiaojiao.webp    # 娇娇（对称双金琥珀大眼 + 明黄套头大香蕉装，精算师二当家）
│       └── cat-yuanbao.webp     # 圆宝（白蕾丝花边领 + 深绿蝴蝶结，干饭王 / 首席试吃员）
└── .gcloudignore
```
