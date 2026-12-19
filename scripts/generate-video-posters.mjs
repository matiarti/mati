#!/usr/bin/env node
/**
 * Create missing poster images for .mp4 files under assets/.
 * Naming matches HTML/JS convention: foo.mp4 → foo-poster.webp (or .jpg on macOS without ffmpeg)
 *
 *   node scripts/generate-video-posters.mjs
 *   node scripts/generate-video-posters.mjs --dry-run
 *
 * Prefer ffmpeg (webp). On macOS without ffmpeg, uses Quick Look + sips (JPEG).
 */
import { execSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  statSync,
  unlinkSync,
} from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const assetsDir = join(root, "assets");
const dryRun = process.argv.includes("--dry-run");
const isDarwin = process.platform === "darwin";

function imageioFfmpeg() {
  try {
    const out = execSync(
      'python3 -c "import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())"',
      { encoding: "utf8" },
    ).trim();
    return out && existsSync(out) ? out : null;
  } catch {
    return null;
  }
}

const ffmpegCandidates = [
  process.env.FFMPEG,
  imageioFfmpeg(),
  "ffmpeg",
  "/opt/homebrew/bin/ffmpeg",
  "/usr/local/bin/ffmpeg",
].filter(Boolean);

function resolveFfmpeg() {
  for (const bin of ffmpegCandidates) {
    try {
      execSync(`${JSON.stringify(bin)} -version`, { stdio: "ignore" });
      return bin;
    } catch {
      /* try next */
    }
  }
  return null;
}

const ffmpeg = resolveFfmpeg();
const useMacFallback = !ffmpeg && isDarwin;

if (!ffmpeg && !useMacFallback) {
  console.error(
    "No video poster tool found.\n\n" +
      "Install ffmpeg (recommended):\n" +
      "  brew install ffmpeg\n\n" +
      "Or set FFMPEG to your ffmpeg binary path.",
  );
  process.exit(1);
}

if (useMacFallback) {
  console.log(
    "ffmpeg not found; using macOS Quick Look + sips (posters will be JPEG).\n",
  );
} else {
  console.log(`Using ${ffmpeg}\n`);
}

function walkMp4(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      walkMp4(path, out);
      continue;
    }
    if (/\.mp4$/i.test(name)) out.push(path);
  }
  return out;
}

function hasPoster(videoPath) {
  const base = videoPath.replace(/\.mp4$/i, "");
  return (
    existsSync(`${base}-poster.webp`) ||
    existsSync(`${base}-poster.jpg`) ||
    existsSync(`${base}-poster.jpeg`)
  );
}

function posterPathFor(video) {
  const ext = useMacFallback ? "-poster.jpg" : "-poster.webp";
  return video.replace(/\.mp4$/i, ext);
}

function createPosterWithFfmpeg(video, poster) {
  execSync(
    `${JSON.stringify(ffmpeg)} -y -i ${JSON.stringify(video)} -frames:v 1 -update 1 -q:v 82 ${JSON.stringify(poster)}`,
    { stdio: "inherit" },
  );
}

function createPosterWithQuickLook(video, posterJpg) {
  const cacheDir = join(root, ".cache", "video-posters");
  mkdirSync(cacheDir, { recursive: true });

  execSync(
    `qlmanage -t -s 1440 -o ${JSON.stringify(cacheDir)} ${JSON.stringify(video)}`,
    { stdio: "ignore" },
  );

  const thumb = join(cacheDir, `${basename(video)}.png`);
  if (!existsSync(thumb)) {
    throw new Error(`Quick Look did not produce a thumbnail for ${video}`);
  }

  execSync(
    `sips -s format jpeg ${JSON.stringify(thumb)} --out ${JSON.stringify(posterJpg)}`,
    { stdio: "inherit" },
  );
  unlinkSync(thumb);
}

const videos = walkMp4(assetsDir);
let created = 0;
let skipped = 0;
let failed = 0;

for (const video of videos) {
  if (hasPoster(video)) {
    skipped += 1;
    continue;
  }

  const poster = posterPathFor(video);
  if (dryRun) {
    console.log(`would create ${poster}`);
    created += 1;
    continue;
  }

  console.log(`Creating ${poster}`);
  try {
    if (ffmpeg) {
      createPosterWithFfmpeg(video, poster);
    } else {
      createPosterWithQuickLook(video, poster);
    }
    created += 1;
  } catch (err) {
    failed += 1;
    console.error(`Failed: ${video}`);
    console.error(err.message || err);
  }
}

const summary = dryRun
  ? `Dry run: ${created} poster(s) would be created, ${skipped} already have one.`
  : `Done: ${created} poster(s) created, ${skipped} already had one${failed ? `, ${failed} failed` : ""}.`;

console.log(summary);
if (failed > 0) process.exit(1);