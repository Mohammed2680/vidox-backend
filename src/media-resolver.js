import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { URL } from "node:url";

const execFileAsync = promisify(execFile);
const allowedHosts = ["youtube.com", "youtu.be", "facebook.com", "fb.watch"];
const cobaltApiUrl = String(process.env.COBALT_API_URL || "").trim();
const cobaltApiKey = String(process.env.COBALT_API_KEY || "").trim();

function isAllowedPublicUrl(value) {
  try {
    const host = new URL(value).hostname.replace(/^www\./, "").toLowerCase();
    return ["http:", "https:"].includes(new URL(value).protocol) && allowedHosts.some(item => host === item || host.endsWith(`.${item}`));
  } catch { return false; }
}

function platform(host) {
  return host.includes("facebook") || host === "fb.watch" ? "Facebook" : "YouTube";
}

export async function resolvePublicMedia(sourceUrl) {
  if (!isAllowedPublicUrl(sourceUrl)) throw new Error("unsupported_public_url");
  if (cobaltApiUrl) {
    try {
      const headers = { "Accept": "application/json", "Content-Type": "application/json" };
      if (cobaltApiKey) headers.Authorization = `Api-Key ${cobaltApiKey}`;
      const response = await fetch(cobaltApiUrl, { method: "POST", headers, body: JSON.stringify({ url: sourceUrl, videoQuality: "max", downloadMode: "auto" }) });
      if (response.ok) {
        const data = await response.json();
        const mediaUrl = data.url || data.urls?.[0];
        if (mediaUrl && ["redirect", "tunnel"].includes(data.status)) {
          const host = new URL(sourceUrl).hostname.replace(/^www\./, "");
          return { sourceUrl, platform: platform(host), type: "VIDEO", title: data.filename || "Public video", thumbnailUrl: null, variants: [{ id: "cobalt", label: "أفضل جودة متاحة", url: mediaUrl, mimeType: "video/mp4", extension: "mp4" }], notice: "تمت المعالجة عبر خادم Cobalt الخاص بـ VIDOX. استخدم المحتوى المسموح لك بتنزيله فقط." };
        }
      }
    } catch { /* fallback to the pinned yt-dlp source */ }
  }
  const { stdout } = await execFileAsync("yt-dlp", [
    "--dump-single-json", "--no-download", "--no-playlist", "--no-warnings",
    "--format-sort", "res:desc,fps:desc,tbr:desc", sourceUrl
  ], { timeout: 25000, maxBuffer: 8 * 1024 * 1024 });
  const info = JSON.parse(stdout);
  const formats = (info.formats || []).filter(item => item.url && ["mp4", "webm", "m4v", "mov", "mp3", "m4a", "webm"].includes(String(item.ext || "").toLowerCase()));
  const variants = [];
  for (const item of formats) {
    const ext = String(item.ext || "mp4").toLowerCase();
    const mimeType = ext === "mp3" ? "audio/mpeg" : ext === "m4a" ? "audio/mp4" : `video/${ext === "m4v" ? "mp4" : ext}`;
    const label = item.height ? `${item.height}p` : item.acodec !== "none" && item.vcodec === "none" ? "Audio" : ext.toUpperCase();
    if (!variants.some(existing => existing.url === item.url)) variants.push({ id: `${ext}-${variants.length}`, label, url: item.url, mimeType, extension: ext, estimatedBytes: item.filesize || item.filesize_approx || null, width: item.width || null, height: item.height || null });
    if (variants.length >= 12) break;
  }
  if (!variants.length) throw new Error("no_public_media_variant");
  const host = new URL(sourceUrl).hostname.replace(/^www\./, "");
  return { sourceUrl, platform: platform(host), type: "VIDEO", title: info.title || "Public video", thumbnailUrl: info.thumbnail || null, variants, notice: "تم استخراج صيغ عامة من الخادم دون تسجيل دخول أو Cookies أو تجاوز CAPTCHA/DRM. استخدم المحتوى المسموح لك بتنزيله فقط." };
}
