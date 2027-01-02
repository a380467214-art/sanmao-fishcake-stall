import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, 'public');

const CHANNEL_ID = process.env.YOUTUBE_CHANNEL_ID || 'UC4oLJW1z9P4FesQ4cWrRR0A';
const CHANNEL_HANDLE = process.env.YOUTUBE_CHANNEL_HANDLE || '@ThreeRescueCats';
const CHANNEL_URL = `https://www.youtube.com/${CHANNEL_HANDLE}`;
const FEED_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(CHANNEL_ID)}`;

const FEED_CACHE_TTL_MS = 5 * 60 * 1000;
const PROFILE_CACHE_TTL_MS = 60 * 60 * 1000;
const MANUAL_REFRESH_COOLDOWN_MS = 15 * 1000;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

const CURATED_ZH = {
  ZlC_bZwhVy4: {
    title: '胖猫的新年减肥计划，到底能坚持几秒？！',
    summary:
      '新年第一天，圆宝雄心勃勃举起小哑铃立志减肥——直到灰总端出一盘刚出锅、热气腾腾的金黄鱼饼！看一旁的娇娇默默拍拍小本本，淡定见证减肥计划光速破产。',
    hashtags: ['#猫咪短剧', '#搞笑猫咪', '#新年减肥'],
  },
  afrrUt2Lxis: {
    title: '胖猫自信颠勺，一锅把鱼饼甩上了天花板！',
    summary:
      '圆宝自信展示厨房颠勺绝技，一甩手竟然把金黄松软的鱼饼直接粘上了天花板！三只猫齐刷刷仰头石化，下一秒鱼饼竟慢悠悠落在了灰总的牛仔帽上。',
    hashtags: ['#猫咪短剧', '#搞笑猫咪', '#厨房翻车'],
  },
  UVG4VyIR1Yo: {
    title: '硬汉灰总一回头，背后摸鱼跳舞的圆宝瞬间石化！',
    summary:
      '老街鱼饼摊也加入了魔性猫咪剁鱼饼舞！灰总板着脸认真捶打鱼泥，圆宝在背后偷偷扭起小舞步，结果在灰总转身的瞬间原地定格；结尾还有香蕉装娇娇探头卖萌。',
    hashtags: ['#猫咪短剧', '#剁鱼饼舞', '#搞笑猫咪'],
  },
  vgUvWpgqBBQ: {
    title: '冬日散步遇上失控大雪球，三只猫一口气被卷走！',
    summary:
      '原本安安静静的冬日散步，突然演变成一场失控大雪球历险记！全程无剧本纯爆笑反转，直到大雪球轰然滚开，片尾还附带三只真实猫咪的合影彩蛋。',
    hashtags: ['#竖屏短剧', '#猫咪喜剧', '#爆笑日常'],
  },
  ny5s5c8ebNs: {
    title: '寒潮突袭鱼饼摊冷清到发抖，直到香蕉娇娇插上这个神器！',
    summary:
      '寒潮来袭把巷口吹得空无一人，硬汉灰总在摊前冻得直哆嗦。聪明的香蕉装娇娇掏出一个发光毛绒猫爪取暖炉，瞬间变成圆宝的暖爪宝地，热鱼饼配热茶更是一秒卖空！',
    hashtags: ['#猫咪短剧', '#香蕉娇娇', '#冬日治愈'],
  },
  '7GrHo79nzsQ': {
    title: '周一不想上班的胖猫交辞职信，下一秒被灰总一招拿捏！',
    summary:
      '圆宝手画了一张哭泣小猫辞职信，试图周一早晨光速跑路！没想到灰总眼都不眨，直接挂出“新试吃员双倍鱼饼”的招牌，圆宝当场极限掉头复工，娇娇笑着端上热茶。',
    hashtags: ['#周一日常', '#搞笑猫咪', '#猫咪短剧'],
  },
  'aJppT6vJW-8': {
    title: '出摊忘带锅铲急坏灰总，圆宝从包里掏出一把大铲子！',
    summary:
      '周末公园摆摊忘了带锅铲，灰总急得团团转——圆宝却得意洋洋从野餐包里掏出一把粉色大沙滩铲！结果娇娇一铲就能盛起三块鱼饼，圆宝还趁机收起了“工具租金”。',
    hashtags: ['#猫咪短剧', '#救助猫咪', '#萌猫治愈'],
  },
  fnrnkdv4lH4: {
    title: '硬汉灰总被迫营业卖萌招客，没想到居然真管用！',
    summary:
      '灰总嘴硬说卖萌揽客有什么难的，结果被娇娇直接推上鱼饼柜台！僵硬又反差感拉满的“招财猫式微笑”一出场，路过的客人竟然瞬间融化，反手就是一顿猛夸加下单。',
    hashtags: ['#猫咪短剧', '#反差萌', '#硬汉灰总'],
  },
  'HFm-suO6aaI': {
    title: '周五下班前抓包圆宝躲被窝偷懒，走近一看却被暖到了！',
    summary:
      '灰总在监控里看到圆宝周五快收摊时钻在毯子里打盹，气势汹汹走过去准备记过——走近才发现圆宝根本不是在偷懒，而是在替灰总捂热他最爱吃的那份鱼饼。',
    hashtags: ['#猫咪短剧', '#深夜治愈', '#暖心反转'],
  },
  'GO-wJzD9yfg': {
    title: '为什么这只白猫只有一只眼睛？并不是 AI 穿帮！',
    summary:
      '总有人好奇软萌白猫娇娇是不是画面失误——其实她是真实存在的救助小猫！经历过早期眼伤并被救助后，现在正和圆宝、灰总一起过着被宠成小公主的幸福生活。',
    hashtags: ['#救助猫咪', '#真实故事', '#暖心治愈'],
  },
};

const TAG_ZH_MAP = {
  '#catshorts': '#猫咪短剧',
  '#funnycats': '#搞笑猫咪',
  '#funnycat': '#搞笑猫咪',
  '#shorts': '#竖屏短剧',
  '#catcomedy': '#猫咪喜剧',
  '#slapstick': '#爆笑日常',
  '#catchoppingdance': '#剁鱼饼舞',
  '#catcooking': '#猫咪下厨',
  '#newyearresolution': '#新年计划',
  '#coldweathercomedy': '#冬日治愈',
  '#mondaymood': '#周一日常',
  '#rescuecats': '#救助猫咪',
  '#cutecats': '#萌猫治愈',
};

const FALLBACK_VIDEOS = [
  {
    id: 'ZlC_bZwhVy4',
    title: {
      zh: CURATED_ZH.ZlC_bZwhVy4.title,
      en: "How Long Does a Chubby Cat's New Year Diet Last?! 🐱🏋️",
    },
    url: 'https://www.youtube.com/shorts/ZlC_bZwhVy4',
    isShort: true,
    publishedAt: '2026-12-31T22:00:24+00:00',
    views: 4,
    summary: {
      zh: CURATED_ZH.ZlC_bZwhVy4.summary,
      en: 'Happy New Year! Bao proudly lifts a tiny foam dumbbell to start a New Year diet—until Boss Grey sets a warm steaming plate of golden fishcakes right on the table!',
    },
    hashtags: {
      zh: CURATED_ZH.ZlC_bZwhVy4.hashtags,
      en: ['#catshorts', '#funnycat', '#newyearresolution'],
    },
    thumbnails: {
      vertical: 'https://i.ytimg.com/vi/ZlC_bZwhVy4/oar2.jpg',
      landscape: 'https://i.ytimg.com/vi/ZlC_bZwhVy4/maxresdefault.jpg',
      fallback: 'https://i.ytimg.com/vi/ZlC_bZwhVy4/hqdefault.jpg',
    },
  },
  {
    id: 'afrrUt2Lxis',
    title: {
      zh: CURATED_ZH.afrrUt2Lxis.title,
      en: 'Chubby Cat Flips a Fishcake Straight Onto the Ceiling!',
    },
    url: 'https://www.youtube.com/shorts/afrrUt2Lxis',
    isShort: true,
    publishedAt: '2026-12-28T22:00:00+00:00',
    views: 2,
    summary: {
      zh: CURATED_ZH.afrrUt2Lxis.summary,
      en: "Bao tries a confident kitchen pan flip and accidentally launches a soft golden fishcake straight onto the ceiling! All three rescue cats freeze staring straight up—wait until it floats gently down onto Boss Grey's cowboy hat.",
    },
    hashtags: {
      zh: CURATED_ZH.afrrUt2Lxis.hashtags,
      en: ['#catshorts', '#funnycats', '#catcooking'],
    },
    thumbnails: {
      vertical: 'https://i.ytimg.com/vi/afrrUt2Lxis/oar2.jpg',
      landscape: 'https://i.ytimg.com/vi/afrrUt2Lxis/maxresdefault.jpg',
      fallback: 'https://i.ytimg.com/vi/afrrUt2Lxis/hqdefault.jpg',
    },
  },
  {
    id: 'UVG4VyIR1Yo',
    title: {
      zh: CURATED_ZH.UVG4VyIR1Yo.title,
      en: 'Grumpy Chef Cat Turns Around... Chubby Cat Freezes! 🐱',
    },
    url: 'https://www.youtube.com/shorts/UVG4VyIR1Yo',
    isShort: true,
    publishedAt: '2026-12-26T22:00:17+00:00',
    views: 4,
    summary: {
      zh: CURATED_ZH.UVG4VyIR1Yo.summary,
      en: 'Our cozy alleyway fishcake stall joins the viral cat chopping dance! Boss Grey stays deadpan serious pounding fishcake dough while chubby Bao gets caught dancing behind his back—and freezes the exact second Boss Grey turns around.',
    },
    hashtags: {
      zh: CURATED_ZH.UVG4VyIR1Yo.hashtags,
      en: ['#catshorts', '#funnycats', '#catchoppingdance'],
    },
    thumbnails: {
      vertical: 'https://i.ytimg.com/vi/UVG4VyIR1Yo/oar2.jpg',
      landscape: 'https://i.ytimg.com/vi/UVG4VyIR1Yo/maxresdefault.jpg',
      fallback: 'https://i.ytimg.com/vi/UVG4VyIR1Yo/hqdefault.jpg',
    },
  },
];

const FALLBACK_CHANNEL = {
  id: CHANNEL_ID,
  name: 'Three Rescue Cats',
  handle: CHANNEL_HANDLE,
  url: CHANNEL_URL,
  avatar:
    'https://yt3.googleusercontent.com/BFPsjb0rry4lSbrHarEyhA434tR3dyPbfXiSzl6onaaG4ABBfSQdTSFKw59si7yoy_1gbvygAg=s900-c-k-c0x00ffffff-no-rj',
  description:
    'Meet Jojo, Bao, and Boss Grey — three real rescue cats who chose us and now star in cozy animated mini-stories! New cat comedy Shorts every 2 days.',
};

let feedCache = {
  payload: null,
  fetchedAt: 0,
  lastManualRefreshAt: 0,
  inflight: null,
};

let profileCache = {
  avatar: FALLBACK_CHANNEL.avatar,
  description: FALLBACK_CHANNEL.description,
  fetchedAt: 0,
};

const translationCache = new Map();

function decodeXmlEntities(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      try {
        return String.fromCodePoint(parseInt(hex, 16));
      } catch {
        return _;
      }
    })
    .replace(/&#([0-9]+);/g, (_, dec) => {
      try {
        return String.fromCodePoint(parseInt(dec, 10));
      } catch {
        return _;
      }
    })
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function extractTag(block, tagName) {
  const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = block.match(new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, 'i'));
  return match ? decodeXmlEntities(match[1]).trim() : '';
}

function extractAttr(block, tagName, attrName) {
  const escapedTag = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = block.match(new RegExp(`<${escapedTag}\\s+([^>]+?)/?>`, 'i'));
  if (!match) return '';
  const attrMatch = match[1].match(new RegExp(`${attrName}=["']([^"']+)["']`, 'i'));
  return attrMatch ? decodeXmlEntities(attrMatch[1]).trim() : '';
}

function parseDescription(rawDescription) {
  const normalized = (rawDescription || '').replace(/\r\n/g, '\n').trim();
  const hashtagMatches = normalized.match(/#[\p{L}\p{N}_]+/gu) || [];
  const hashtags = [...new Set(hashtagMatches)].slice(0, 4);

  const firstParagraph = normalized.split(/\n\s*\n/)[0] || normalized;
  const summary = firstParagraph
    .replace(/#[\p{L}\p{N}_]+/gu, '')
    .replace(/\s+/g, ' ')
    .trim();

  return { summary, hashtags };
}

function hasCjk(text = '') {
  return /[\u4e00-\u9fff]/.test(text);
}

function normalizeZhCatNames(text = '') {
  return text
    .replace(/\bBoss\s*Grey\b/gi, '灰总')
    .replace(/\bGrey\s*Boss\b/gi, '灰总')
    .replace(/灰老板|格雷老板|灰老大/g, '灰总')
    .replace(/\bJojo\b/gi, '娇娇')
    .replace(/乔乔|娇娇猫/g, '娇娇')
    .replace(/\bBao\b/gi, '圆宝')
    .replace(/小宝|宝宝猫/g, '圆宝')
    .replace(/鱼糕/g, '鱼饼')
    .trim();
}

async function translateText(text, targetLang) {
  if (!text) return '';
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(
      targetLang
    )}&dt=t&q=${encodeURIComponent(text)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return text;
    const json = await res.json();
    const translated = Array.isArray(json?.[0])
      ? json[0].map((part) => (Array.isArray(part) ? part[0] : '')).join('')
      : text;
    return targetLang === 'zh-CN' ? normalizeZhCatNames(translated) : translated.trim();
  } catch {
    return text;
  }
}

function localizeTagsToZh(tags = []) {
  const mapped = tags
    .map((tag) => TAG_ZH_MAP[tag.toLowerCase()])
    .filter(Boolean);
  if (mapped.length > 0) {
    return [...new Set(mapped)].slice(0, 4);
  }
  return ['#猫咪短剧', '#搞笑猫咪', '#深夜治愈'];
}

async function localizeVideo(rawVideo) {
  const curated = CURATED_ZH[rawVideo.id];
  if (curated) {
    return {
      ...rawVideo,
      title: { zh: curated.title, en: rawVideo.title },
      summary: { zh: curated.summary, en: rawVideo.summary },
      hashtags: { zh: curated.hashtags, en: rawVideo.hashtags },
    };
  }

  const cached = translationCache.get(rawVideo.id);
  if (cached && cached.rawTitle === rawVideo.title && cached.rawSummary === rawVideo.summary) {
    return {
      ...rawVideo,
      title: cached.title,
      summary: cached.summary,
      hashtags: cached.hashtags,
    };
  }

  const isSourceChinese = hasCjk(rawVideo.title);
  let title;
  let summary;
  let hashtags;

  if (isSourceChinese) {
    const [enTitle, enSummary] = await Promise.all([
      translateText(rawVideo.title, 'en'),
      translateText(rawVideo.summary, 'en'),
    ]);
    title = { zh: rawVideo.title, en: enTitle || rawVideo.title };
    summary = { zh: rawVideo.summary, en: enSummary || rawVideo.summary };
    hashtags = {
      zh: rawVideo.hashtags.length ? rawVideo.hashtags : ['#猫咪短剧', '#三猫鱼饼摊'],
      en: ['#catshorts', '#funnycats', '#threerescuecats'],
    };
  } else {
    const [zhTitle, zhSummary] = await Promise.all([
      translateText(rawVideo.title, 'zh-CN'),
      translateText(rawVideo.summary, 'zh-CN'),
    ]);
    title = { zh: zhTitle || rawVideo.title, en: rawVideo.title };
    summary = { zh: zhSummary || rawVideo.summary, en: rawVideo.summary };
    hashtags = {
      zh: localizeTagsToZh(rawVideo.hashtags),
      en: rawVideo.hashtags,
    };
  }

  translationCache.set(rawVideo.id, {
    rawTitle: rawVideo.title,
    rawSummary: rawVideo.summary,
    title,
    summary,
    hashtags,
  });

  return {
    ...rawVideo,
    title,
    summary,
    hashtags,
  };
}

function parseFeedXml(xmlText) {
  const channelTitle = extractTag(xmlText.split('<entry>')[0] || '', 'title') || FALLBACK_CHANNEL.name;
  const entryMatches = xmlText.match(/<entry>[\s\S]*?<\/entry>/g) || [];

  const videos = entryMatches
    .map((entry) => {
      const id = extractTag(entry, 'yt:videoId');
      if (!id) return null;

      const title = extractTag(entry, 'title') || 'Untitled Short';
      const linkHref = extractAttr(entry, 'link', 'href') || `https://www.youtube.com/watch?v=${id}`;
      const isShort = linkHref.includes('/shorts/');
      const publishedAt = extractTag(entry, 'published') || extractTag(entry, 'updated') || '';
      const rawDesc = extractTag(entry, 'media:description');
      const viewsRaw = extractAttr(entry, 'media:statistics', 'views');
      const views = Number.parseInt(viewsRaw, 10) || 0;
      const { summary, hashtags } = parseDescription(rawDesc);

      return {
        id,
        title,
        url: linkHref,
        isShort,
        publishedAt,
        views,
        summary,
        hashtags,
        thumbnails: {
          vertical: `https://i.ytimg.com/vi/${id}/oar2.jpg`,
          landscape: `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`,
          fallback: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        },
      };
    })
    .filter(Boolean);

  return { channelTitle, videos };
}

async function fetchChannelProfile() {
  const now = Date.now();
  if (now - profileCache.fetchedAt < PROFILE_CACHE_TTL_MS) {
    return profileCache;
  }

  try {
    const response = await fetch(CHANNEL_URL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; SanmaoFishcakeStall/2.1)',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: AbortSignal.timeout(6000),
    });
    if (response.ok) {
      const html = await response.text();
      const imageMatch = html.match(/<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i);
      const descMatch = html.match(/<meta\s+property=["']og:description["']\s+content=["']([^"']+)["']/i);
      profileCache = {
        avatar: imageMatch ? decodeXmlEntities(imageMatch[1]) : profileCache.avatar,
        description: descMatch ? decodeXmlEntities(descMatch[1]).trim() : profileCache.description,
        fetchedAt: now,
      };
    }
  } catch {
    // Keep cached or fallback channel profile metadata
  }

  return profileCache;
}

async function getChannelPayload(forceRefresh = false) {
  const now = Date.now();
  const isFresh = feedCache.payload && now - feedCache.fetchedAt < FEED_CACHE_TTL_MS;
  const allowManual =
    forceRefresh && now - feedCache.lastManualRefreshAt >= MANUAL_REFRESH_COOLDOWN_MS;

  if (isFresh && !allowManual) {
    return feedCache.payload;
  }

  if (feedCache.inflight) {
    return feedCache.inflight;
  }

  if (allowManual) {
    feedCache.lastManualRefreshAt = now;
  }

  feedCache.inflight = (async () => {
    try {
      const [feedRes, profile] = await Promise.all([
        fetch(FEED_URL, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; SanmaoFishcakeStall/2.1)',
            Accept: 'application/atom+xml, application/xml, text/xml',
          },
          signal: AbortSignal.timeout(8000),
        }),
        fetchChannelProfile(),
      ]);

      if (!feedRes.ok) {
        throw new Error(`Feed HTTP ${feedRes.status}`);
      }

      const xmlText = await feedRes.text();
      const { channelTitle, videos: rawVideos } = parseFeedXml(xmlText);
      if (!rawVideos.length) {
        throw new Error('Feed returned zero videos');
      }

      const videos = await Promise.all(rawVideos.map((video) => localizeVideo(video)));
      const totalViews = videos.reduce((acc, item) => acc + (item.views || 0), 0);

      const payload = {
        source: 'live',
        syncedAt: new Date().toISOString(),
        channel: {
          id: CHANNEL_ID,
          name: channelTitle,
          handle: CHANNEL_HANDLE,
          url: CHANNEL_URL,
          avatar: profile.avatar,
          description: profile.description,
        },
        stats: {
          videoCount: videos.length,
          totalViews,
          latestPublishedAt: videos[0]?.publishedAt || null,
        },
        videos,
      };

      feedCache.payload = payload;
      feedCache.fetchedAt = Date.now();
      return payload;
    } catch {
      if (feedCache.payload) {
        return {
          ...feedCache.payload,
          source: 'stale-cache',
        };
      }

      return {
        source: 'fallback',
        syncedAt: new Date().toISOString(),
        channel: {
          id: FALLBACK_CHANNEL.id,
          name: FALLBACK_CHANNEL.name,
          handle: FALLBACK_CHANNEL.handle,
          url: FALLBACK_CHANNEL.url,
          avatar: FALLBACK_CHANNEL.avatar,
          description: FALLBACK_CHANNEL.description,
        },
        stats: {
          videoCount: FALLBACK_VIDEOS.length,
          totalViews: FALLBACK_VIDEOS.reduce((acc, item) => acc + (item.views || 0), 0),
          latestPublishedAt: FALLBACK_VIDEOS[0]?.publishedAt || null,
        },
        videos: FALLBACK_VIDEOS,
      };
    } finally {
      feedCache.inflight = null;
    }
  })();

  return feedCache.inflight;
}

const port = Number(process.env.PORT) || 8080;
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

function resolveSafePath(urlPathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPathname);
  } catch {
    return null;
  }
  const clean = decoded === '/' ? '/index.html' : decoded;
  const fullPath = path.resolve(PUBLIC_DIR, `.${clean}`);
  if (!fullPath.startsWith(PUBLIC_DIR)) {
    return null;
  }
  return fullPath;
}

const server = http.createServer(async (req, res) => {
  const method = req.method || 'GET';
  if (method !== 'GET' && method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (reqUrl.pathname === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  if (reqUrl.pathname === '/api/channel') {
    const forceRefresh = reqUrl.searchParams.get('refresh') === '1';
    const payload = await getChannelPayload(forceRefresh);
    const body = Buffer.from(JSON.stringify(payload), 'utf-8');
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': body.length,
      'Cache-Control': forceRefresh ? 'no-store' : 'public, max-age=60, stale-while-revalidate=300',
      'X-Content-Type-Options': 'nosniff',
    });
    if (method === 'HEAD') {
      res.end();
    } else {
      res.end(body);
    }
    return;
  }

  let filePath = resolveSafePath(reqUrl.pathname);
  if (!filePath) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  try {
    const stat = await fs.stat(filePath);
    if (stat.isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }
  } catch {
    if (!path.extname(filePath)) {
      filePath = path.join(PUBLIC_DIR, 'index.html');
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
  }

  try {
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const isHtml = ext === '.html';
    const data = await fs.readFile(filePath);

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': data.length,
      'Cache-Control': isHtml ? 'no-cache' : 'public, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    });

    if (method === 'HEAD') {
      res.end();
    } else {
      res.end(data);
    }
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  }
});

server.listen(port, host, () => {
  console.log(`Sanmao's Fishcake Stall listening on http://localhost:${port}`);
});
