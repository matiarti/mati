#!/usr/bin/env node
/**
 * Remove audio tracks from videos under assets/ (in place).
 *
 *   node scripts/strip-video-audio.mjs
 *   node scripts/strip-video-audio.mjs --dry-run
 *
 * Set FFMPEG to your binary if ffmpeg is not on PATH (see generate-video-posters.mjs).
 */
import { execSync } from "node:child_process";
import { existsSync, readdirSync, renameSync, statSync, unlinkSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const assetsDir = join(root, "assets");
const dryRun = process.argv.includes("--dry-run");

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
    if (bin && !existsSync(bin) && bin.includes("/")) continue;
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
if (!ffmpeg) {
  console.error(
    "ffmpeg not found.\n\n" +
      "  brew install ffmpeg\n\n" +
      "Or: FFMPEG=/path/to/ffmpeg node scripts/strip-video-audio.mjs",
  );
  process.exit(1);
}

console.log(`Using ${ffmpeg}${dryRun ? " (dry run)" : ""}\n`);

const VIDEO_EXT = /\.(mp4|mov|webm)$/i;

function walkVideos(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      walkVideos(path, out);
      continue;
    }
    if (VIDEO_EXT.test(name)) out.push(path);
  }
  return out;
}

function probeHasAudio(videoPath) {
  try {
    const out = execSync(`${JSON.stringify(ffmpeg)} -i ${JSON.stringify(videoPath)} 2>&1`, {
      encoding: "utf8",
    });
    return /Audio:/i.test(out);
  } catch (e) {
    const out = typeof e.stdout === "string" ? e.stdout : "";
    const err = typeof e.stderr === "string" ? e.stderr : "";
    return /Audio:/i.test(out + err);
  }
}

function stripAudio(videoPath) {
  const dir = dirname(videoPath);
  const ext = videoPath.match(/\.(\w+)$/i)?.[0] ?? ".mp4";
  const tmp = join(dir, `.strip-audio-${process.pid}-${basename(videoPath, ext)}${ext}`);
  const extName = videoPath.match(/\.(\w+)$/i)?.[1]?.toLowerCase() ?? "mp4";
  const log = "-hide_banner -loglevel error";
  const copyCmd = `${JSON.stringify(ffmpeg)} -nostdin ${log} -y -i ${JSON.stringify(videoPath)} -map 0:v:0 -c:v copy -an ${JSON.stringify(tmp)}`;

  try {
    execSync(copyCmd, { stdio: "pipe" });
  } catch {
    const vcodec = extName === "webm" ? "libvpx-vp9" : "libx264";
    const faststart = extName === "webm" ? "" : " -movflags +faststart";
    const encodeCmd = `${JSON.stringify(ffmpeg)} -nostdin ${log} -y -i ${JSON.stringify(videoPath)} -map 0:v:0 -c:v ${vcodec} -crf 20 -preset medium -an${faststart} ${JSON.stringify(tmp)}`;
    execSync(encodeCmd, { stdio: "pipe" });
  }

  renameSync(tmp, videoPath);
}

let stripped = 0;
let skipped = 0;

for (const video of walkVideos(assetsDir).sort()) {
  if (!probeHasAudio(video)) {
    skipped += 1;
    continue;
  }

  const rel = video.slice(root.length + 1);
  if (dryRun) {
    console.log(`would strip: ${rel}`);
    stripped += 1;
    continue;
  }

  console.log(`strip: ${rel}`);
  try {
    stripAudio(video);
    if (probeHasAudio(video)) {
      console.error(`  warning: audio still present after strip`);
    }
    stripped += 1;
  } catch (e) {
    console.error(`  failed: ${e.message ?? e}`);
  }
}

console.log(`\nDone. stripped=${stripped} alreadySilent=${skipped}`);