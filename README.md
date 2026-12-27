# 三猫鱼饼摊 / Sanmao's Fishcake Stall

深夜街头最热闹的猫咪鱼饼小摊，爆笑与治愈并存的 AI 竖屏短剧官方中英双语 IP 网站。

- 线上地址：https://sanmao.cloud.run
- 最新短片：《猫咪剁鱼饼舞 / Cat Fishcake Chop Dance》https://youtube.com/shorts/UVG4VyIR1Yo

## 本地运行

需要 Node.js 22+（零外部依赖，直接启动）：

```bash
npm start
```

启动后在浏览器访问 `http://localhost:8080`。

## 项目结构

```text
.
├── server.js                  # 零依赖 Node.js 静态站点服务（适配 PORT 环境变量与 /healthz）
├── package.json               # 项目配置与启动脚本
├── public/
│   ├── index.html             # 中英双语 IP 官网主页面
│   ├── styles.css             # 暖橙夜市 + 现代治愈系动漫风样式系统
│   ├── app.js                 # 中英切换、互动台词、页内视频试看与一键复制
│   ├── favicon.svg            # 娇娇香蕉装图标
│   └── assets/
│       ├── hero-stall.svg     # 深夜三猫鱼饼摊首屏插画
│       ├── cat-jiaojiao.svg   # 娇娇（双金琥珀大眼 + 明黄套头香蕉装）
│       ├── cat-ju.svg         # 橘大厨（掌勺主厨）
│       └── cat-mei.svg        # 煤球（冷静掌柜）
└── .gcloudignore
```
