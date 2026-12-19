#!/usr/bin/env node
/**
 * Build case-studies/galleries/{slug}.json from img/video tags in the case study HTML.
 *
 *   node scripts/build-case-study-gallery.mjs forkeen
 *   node scripts/build-case-study-gallery.mjs --all
 */
import { execSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const GALLERY_SLUGS = ["gotherapy", "certta", "finbold", "pixelroads", "forkeen"];

const POSTER_OVERRIDES = {
  "/assets/forkeen/vrib-product.mp4": "/assets/forkeen/vrib-search-map-poster.jpg",
  "/assets/work/gotherapy-app-home.mp4": "/assets/gotherapy/native-ios-app-poster.webp",
};

const EXCLUDE_SRC_PARTS = {
  finbold: ["/search-mock/"],
};

const EXTRA_IMG_PREFIXES = {
  gotherapy: ["../assets/work/gotherapy"],
};

const args = process.argv.slice(2);
const buildAll = args.includes("--all");
const slugs = buildAll ? GALLERY_SLUGS : args.length ? args : [];

if (!slugs.length) {
  console.error("Usage: node scripts/build-case-study-gallery.mjs <slug> | --all");
  process.exit(1);
}

for (const slug of slugs) {
  buildGallery(slug);
}

function buildGallery(slug) {
  const htmlPath = join(root, "case-studies", `${slug}.html`);
  const outPath = join(root, "case-studies", "galleries", `${slug}.json`);
  const i18nPath = join(root, "i18n", "source", "case-studies", `${slug}.json`);
  const html = readFileSync(htmlPath, "utf8");
  let i18nCopy = {};
  try {
    i18nCopy = JSON.parse(readFileSync(i18nPath, "utf8"));
  } catch {
    /* optional */
  }

  const assetSlug = slug === "vrib" ? "forkeen" : slug;
  const assetPrefix = `../assets/${assetSlug}/`;

  const titleFromHtml =
    html.match(/<title>([^<|]+)/)?.[1]?.trim() ||
    slug.charAt(0).toUpperCase() + slug.slice(1);

  const seen = new Set();
  const items = [];

  function i18nFromAttr(tag, key) {
    const direct = attr(tag, key);
    if (direct) return direct;
    const i18nAttr = attr(tag, "data-i18n-attr") || "";
    const match = i18nAttr.match(new RegExp(`${key}:([^,]+)`));
    if (match?.[1] && i18nCopy[match[1].trim()]) return i18nCopy[match[1].trim()];
    return "";
  }

  function attr(tag, name) {
    const m = tag.match(new RegExp(`\\b${name}="([^"]*)"`));
    return m?.[1];
  }

  function toPublicSrc(relative) {
    if (!relative?.startsWith("../assets/")) return null;
    return `/${relative.slice(3)}`;
  }

  function isExcluded(publicSrc) {
    const parts = EXCLUDE_SRC_PARTS[slug] || [];
    return parts.some((p) => publicSrc.includes(p));
  }

  function matchesCaseImage(relativeSrc) {
    if (!relativeSrc?.startsWith("../assets/")) return false;
    if (relativeSrc.startsWith(assetPrefix)) return true;
    if (slug === "forkeen" && relativeSrc.startsWith("../assets/forkeen/")) return true;
    for (const prefix of EXTRA_IMG_PREFIXES[slug] || []) {
      if (relativeSrc.startsWith(prefix)) return true;
    }
    return false;
  }

  function matchesCaseVideo(relativeSrc) {
    if (!relativeSrc) return false;
    if (relativeSrc.includes(`/assets/${assetSlug}/`)) return true;
    if (slug === "gotherapy" && relativeSrc.includes("/assets/work/gotherapy")) return true;
    return false;
  }

  function defaultPoster(publicVideoSrc) {
    if (POSTER_OVERRIDES[publicVideoSrc]) return POSTER_OVERRIDES[publicVideoSrc];
    const diskBase = join(root, publicVideoSrc.slice(1)).replace(/\.mp4$/i, "");
    if (existsSync(`${diskBase}-poster.webp`)) {
      return `${publicVideoSrc.replace(/\.mp4$/i, "")}-poster.webp`;
    }
    if (existsSync(`${diskBase}-poster.jpg`)) {
      return `${publicVideoSrc.replace(/\.mp4$/i, "")}-poster.jpg`;
    }
    return undefined;
  }

  function findFullResOnDisk(publicSrc) {
    if (publicSrc.endsWith(".webp")) {
      const base = publicSrc.slice(0, -5);
      const candidates = [`${base}@2x.webp`, `${base}@2x.png`, `${base}.png`];
      for (const c of candidates) {
        if (existsSync(join(root, c.slice(1)))) return c;
      }
    } else if (publicSrc.endsWith(".png")) {
      const base = publicSrc.slice(0, -4);
      const candidate = `${base}@2x.png`;
      if (existsSync(join(root, candidate.slice(1)))) return candidate;
    }
    return undefined;
  }

  function probeDimsSips(publicSrc) {
    const path = join(root, publicSrc.slice(1));
    if (!existsSync(path) || publicSrc.endsWith(".svg")) return null;
    try {
      const out = execSync(`sips -g pixelWidth -g pixelHeight ${JSON.stringify(path)}`, {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      });
      const w = Number(out.match(/pixelWidth: (\d+)/)?.[1]);
      const h = Number(out.match(/pixelHeight: (\d+)/)?.[1]);
      if (w && h) return { w, h };
    } catch {
      /* skip */
    }
    return null;
  }

  function stripHtml(text) {
    return text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  }

  function attrFromAttrs(attrs, name) {
    const m = attrs.match(new RegExp(`\\b${name}="([^"]*)"`));
    return m?.[1];
  }

  function captionFromParts(attrs, inner) {
    const i18nKey = attrFromAttrs(attrs, "data-i18n");
    const plain = stripHtml(inner);
    const caption = i18nKey && i18nCopy[i18nKey] ? i18nCopy[i18nKey] : plain;
    if (!caption && !i18nKey) return null;
    const out = { caption };
    if (i18nKey) out.captionI18n = i18nKey;
    return out;
  }

  function findCaptionForMedia(mediaEndIndex) {
    const after = html.slice(mediaEndIndex, mediaEndIndex + 4500);
    const fig = after.match(/<figcaption\b([^>]*)>([\s\S]*?)<\/figcaption>/i);
    if (fig && /cs-caption/.test(fig[1])) {
      const parsed = captionFromParts(fig[1], fig[2]);
      if (parsed) return parsed;
    }
    const para = after.match(/<p\b([^>]*class="[^"]*cs-caption[^"]*"[^>]*)>([\s\S]*?)<\/p>/i);
    if (para) {
      const parsed = captionFromParts(para[1], para[2]);
      if (parsed) return parsed;
    }
    return null;
  }

  function applyCaption(item, mediaEndIndex) {
    const cap = findCaptionForMedia(mediaEndIndex);
    if (!cap?.caption) return;
    item.caption = cap.caption;
    if (cap.captionI18n) item.captionI18n = cap.captionI18n;
  }

  function parseSrcsetFull(tag) {
    const srcset = attr(tag, "srcset");
    if (!srcset) return null;
    let bestUrl = null;
    let bestW = 0;
    for (const part of srcset.split(",")) {
      const [url, descriptor] = part.trim().split(/\s+/);
      if (!url) continue;
      const w = descriptor?.endsWith("w") ? Number(descriptor.slice(0, -1)) : 0;
      if (w >= bestW) {
        bestW = w;
        bestUrl = url;
      }
    }
    return bestUrl ? toPublicSrc(bestUrl) : null;
  }

  function pushItem(item) {
    const key = item.src;
    if (!key || seen.has(key) || isExcluded(key)) return;
    seen.add(key);
    if (item.type === "video" && !item.poster) {
      item.poster = defaultPoster(key);
    }
    if (item.type === "image") {
      enrichImage(item);
    }
    items.push(item);
  }

  function enrichImage(item) {
    const probed = probeDimsSips(item.src);
    if (probed) {
      item.w = probed.w;
      item.h = probed.h;
    }
    const full = item.srcFull || findFullResOnDisk(item.src);
    if (full && full !== item.src) {
      item.srcFull = full;
      const fullDims = probeDimsSips(full);
      if (fullDims) {
        item.w = fullDims.w;
        item.h = fullDims.h;
      }
    }
  }

  function parseImageAt(tag) {
    const src = attr(tag, "src");
    if (!matchesCaseImage(src)) return null;
    const publicSrc = toPublicSrc(src);
    if (!publicSrc) return null;
    const item = {
      type: "image",
      src: publicSrc,
      w: Number(attr(tag, "width")) || 1200,
      h: Number(attr(tag, "height")) || 800,
      alt: i18nFromAttr(tag, "alt"),
    };
    const srcFull = parseSrcsetFull(tag);
    if (srcFull) item.srcFull = srcFull;
    return item;
  }

  function parseVideoBlock(block) {
    const source = block.match(/<source[^>]+src="([^"]+)"/);
    const src = source?.[1];
    if (!matchesCaseVideo(src)) return null;
    const publicSrc = toPublicSrc(src);
    if (!publicSrc) return null;
    const openTag = block.match(/<video\b[^>]*>/)?.[0] || "";
    const posterRel = attr(openTag, "poster");
    const item = {
      type: "video",
      src: publicSrc,
      w: Number(attr(openTag, "width")) || 1920,
      h: Number(attr(openTag, "height")) || 1080,
      alt: i18nFromAttr(openTag, "aria-label"),
    };
    if (posterRel) {
      const poster = toPublicSrc(posterRel);
      if (poster) item.poster = poster;
    }
    return item;
  }

  const mediaRe = /<img\b[^>]*>|<video\b[\s\S]*?<\/video>/gi;
  let m;
  while ((m = mediaRe.exec(html))) {
    const chunk = m[0];
    const mediaEnd = mediaRe.lastIndex;
    if (chunk.startsWith("<img")) {
      const item = parseImageAt(chunk);
      if (item) {
        applyCaption(item, mediaEnd);
        pushItem(item);
      }
    } else {
      const item = parseVideoBlock(chunk);
      if (item) {
        applyCaption(item, mediaEnd);
        pushItem(item);
      }
    }
  }

  const doc = {
    title: titleFromHtml.split("·")[0].trim(),
    items,
  };

  writeFileSync(outPath, `${JSON.stringify(doc, null, 2)}\n`);
  console.log(`Wrote ${items.length} items to ${outPath}`);
}