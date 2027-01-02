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

const FALLBACK_CHANNEL = {
  id: CHANNEL_ID,
  name: 'Three Rescue Cats',
  handle: CHANNEL_HANDLE,
  url: CHANNEL_URL,
  avatar:
    'https://yt3.googleusercontent.com/BFPsjb0rry4lSbrHarEyhA434tR3dyPbfXiSzl6onaaG4ABBfSQdTSFKw59si7yoy_1gbvygAg=s900-c-k-c0x00ffffff-no-rj',
  description:
    'Meet Jojo, Bao, and Boss Grey — three real rescue cats who chose us and now star in cozy animated mini-stories! New cat comedy Shorts every 2 days.',
  videos: [
    {
      id: 'ZlC_bZwhVy4',
      title: "How Long Does a Chubby Cat's New Year Diet Last?! 🐱🏋️",
      url: 'https://www.youtube.com/shorts/ZlC_bZwhVy4',
      isShort: true,
      publishedAt: '2026-12-31T22:00:00+00:00',
      views: 4,
      summary:
        "Chubby Bao kicks off a New Year's fitness resolution at the fishcake stall — until the smell of fresh golden fishcakes puts his willpower to the ultimate test.",
      hashtags: ['#catshorts', '#funnycats', '#newyear'],
      thumbnails: {
        vertical: 'https://i.ytimg.com/vi/ZlC_bZwhVy4/oar2.jpg',
        landscape: 'https://i.ytimg.com/vi/ZlC_bZwhVy4/maxresdefault.jpg',
        fallback: 'https://i.ytimg.com/vi/ZlC_bZwhVy4/hqdefault.jpg',
      },
    },
    {
      id: 'afrrUt2Lxis',
      title: 'Chubby Cat Flips a Fishcake Straight Onto the Ceiling!',
      url: 'https://www.youtube.com/shorts/afrrUt2Lxis',
      isShort: true,
      publishedAt: '2026-12-28T22:00:00+00:00',
      views: 2,
      summary:
        'Bao shows off his bold pan-flipping skills and launches a sizzling fishcake straight onto the ceiling while Boss Grey and Jojo freeze in disbelief.',
      hashtags: ['#catshorts', '#funnycats', '#fishcake'],
      thumbnails: {
        vertical: 'https://i.ytimg.com/vi/afrrUt2Lxis/oar2.jpg',
        landscape: 'https://i.ytimg.com/vi/afrrUt2Lxis/maxresdefault.jpg',
        fallback: 'https://i.ytimg.com/vi/afrrUt2Lxis/hqdefault.jpg',
      },
    },
    {
      id: 'UVG4VyIR1Yo',
      title: 'Grumpy Chef Cat Turns Around... Chubby Cat Freezes! 🐱',
      url: 'https://www.youtube.com/shorts/UVG4VyIR1Yo',
      isShort: true,
      publishedAt: '2026-12-26T22:00:17+00:00',
      views: 4,
      summary:
        'Our cozy alleyway fishcake stall joins the viral cat chopping dance! Boss Grey stays deadpan serious pounding fishcake dough while chubby Bao gets caught dancing behind his back — and freezes the exact second Boss Grey turns around.',
      hashtags: ['#catshorts', '#funnycats', '#catchoppingdance'],
      thumbnails: {
        vertical: 'https://i.ytimg.com/vi/UVG4VyIR1Yo/oar2.jpg',
        landscape: 'https://i.ytimg.com/vi/UVG4VyIR1Yo/maxresdefault.jpg',
        fallback: 'https://i.ytimg.com/vi/UVG4VyIR1Yo/hqdefault.jpg',
      },
    },
  ],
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
  const hashtags = [...new Set(hashtagMatches)].slice(0, 5);

  const lines = normalized
    .split('\n')
    .map((line) => line.replace(/#[\p{L}\p{N}_]+/gu, '').trim())
    .filter(Boolean);

  const summary = lines.slice(0, 2).join(' ').replace(/\s{2,}/g, ' ').trim();
  return { summary, hashtags };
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
        'User-Agent': 'Mozilla/5.0 (compatible; SanmaoFishcakeStall/2.0)',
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
            'User-Agent': 'Mozilla/5.0 (compatible; SanmaoFishcakeStall/2.0)',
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
      const { channelTitle, videos } = parseFeedXml(xmlText);
      if (!videos.length) {
        throw new Error('Feed returned zero videos');
      }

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

      const videos = FALLBACK_CHANNEL.videos;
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
          videoCount: videos.length,
          totalViews: videos.reduce((acc, item) => acc + (item.views || 0), 0),
          latestPublishedAt: videos[0]?.publishedAt || null,
        },
        videos,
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
