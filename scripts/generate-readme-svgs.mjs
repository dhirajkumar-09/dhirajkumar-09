import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const USERNAME = "dhirajkumar-09";
const LEETCODE_USERNAME = "dhirajku0023";
const OUT_DIR = path.resolve("assets/cards");
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";

const THEMES = {
  dark: {
    cardBg: "#0d1117",
    subCardBg: "#12171f",
    tileBg: "#151a24",
    border: "#252a34",
    subBorder: "#262c38",
    accentBorder: "#7a1d22",
    text: "#f3f4f6",
    muted: "#9ca3af",
    dim: "#6b7280",
    emptySq: "#161b22",
    levels: ["#161b22", "#4b1114", "#8a1a1f", "#cc272e", "#ff3b3b"],
    portraitLevels: ["#11151c", "#3b0d10", "#73151a", "#b42026", "#ef3238", "#ff6e6e"],
    barColors: ["#591316", "#78171b", "#961b20", "#b52026", "#d2262c", "#e82d34", "#ff3b3b", "#ff5c5c"],
    waffleColors: ["#ff3b3b", "#cc252c", "#ff7a7a", "#f0f3f6", "#8a1a1f", "#64748b"],
    snakeColors: ["#ffffff", "#ff6e6e", "#ff3b3b", "#cc272e", "#8a1a1f", "#4b1114"],
    accent: "#ff3b3b",
    accentBright: "#ff6e6e",
    pillBg: "#1a202b",
    monoInvert: "#f3f4f6",
  },
  light: {
    cardBg: "#ffffff",
    subCardBg: "#f9fafb",
    tileBg: "#f3f4f6",
    border: "#e2e5ea",
    subBorder: "#e5e7eb",
    accentBorder: "#fca5a5",
    text: "#111827",
    muted: "#4b5563",
    dim: "#6b7280",
    emptySq: "#eef1f4",
    levels: ["#eef1f4", "#fecaca", "#f87171", "#dc2626", "#991b1b"],
    portraitLevels: ["#f3f4f6", "#fcd0d0", "#f89494", "#ef4444", "#c81e1e", "#7f1d1d"],
    barColors: ["#fecaca", "#fca5a5", "#f87171", "#ef4444", "#dc2626", "#b91c1c", "#991b1b", "#7f1d1d"],
    waffleColors: ["#dc2626", "#f87171", "#991b1b", "#374151", "#fca5a5", "#9ca3af"],
    snakeColors: ["#111827", "#dc2626", "#ef4444", "#f87171", "#fca5a5", "#fecaca"],
    accent: "#dc2626",
    accentBright: "#ef4444",
    pillBg: "#f3f4f6",
    monoInvert: "#111827",
  },
};

const FONT_MONO = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

function esc(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function wrapLines(text, maxChars, maxLines = 2) {
  const words = String(text || "").trim().split(/\s+/);
  const lines = [];
  let current = "";
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length) {
    lines[maxLines - 1] = lines[maxLines - 1].slice(0, Math.max(0, maxChars - 1)) + "…";
  }
  return lines;
}

// ---------- Minimal Zero-Dependency PNG Decoder ----------
function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePng(buf) {
  if (buf.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") {
    throw new Error("Invalid PNG signature");
  }
  let pos = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 8;
  let colorType = 6;
  const idats = [];
  let palette = null;

  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.subarray(pos + 4, pos + 8).toString("ascii");
    const data = buf.subarray(pos + 8, pos + 8 + len);
    pos += 12 + len;
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === "PLTE") {
      palette = data;
    } else if (type === "IDAT") {
      idats.push(data);
    } else if (type === "IEND") {
      break;
    }
  }

  const raw = zlib.inflateSync(Buffer.concat(idats));
  const channelsMap = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
  const channels = channelsMap[colorType];
  if (!channels) throw new Error(`Unsupported PNG colorType ${colorType}`);

  const bytesPerSample = bitDepth === 16 ? 2 : 1;
  const bpp = channels * bytesPerSample;
  const stride = width * bpp;
  const recon = Buffer.alloc(height * stride);

  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const rowIn = y * (stride + 1) + 1;
    const rowOut = y * stride;
    for (let i = 0; i < stride; i++) {
      const x = raw[rowIn + i];
      const a = i >= bpp ? recon[rowOut + i - bpp] : 0;
      const b = y > 0 ? recon[rowOut - stride + i] : 0;
      const c = y > 0 && i >= bpp ? recon[rowOut - stride + i - bpp] : 0;
      let val = x;
      if (filter === 1) val = (x + a) & 0xff;
      else if (filter === 2) val = (x + b) & 0xff;
      else if (filter === 3) val = (x + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) val = (x + paeth(a, b, c)) & 0xff;
      recon[rowOut + i] = val;
    }
  }

  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * stride + x * bpp;
      const out = (y * width + x) * 4;
      if (colorType === 3 && palette) {
        const pi = recon[idx] * 3;
        rgba[out] = palette[pi];
        rgba[out + 1] = palette[pi + 1];
        rgba[out + 2] = palette[pi + 2];
        rgba[out + 3] = 255;
      } else if (colorType === 0) {
        const v = recon[idx];
        rgba[out] = v;
        rgba[out + 1] = v;
        rgba[out + 2] = v;
        rgba[out + 3] = 255;
      } else if (colorType === 2) {
        rgba[out] = recon[idx];
        rgba[out + 1] = recon[idx + bytesPerSample];
        rgba[out + 2] = recon[idx + 2 * bytesPerSample];
        rgba[out + 3] = 255;
      } else if (colorType === 4) {
        const v = recon[idx];
        rgba[out] = v;
        rgba[out + 1] = v;
        rgba[out + 2] = v;
        rgba[out + 3] = recon[idx + bytesPerSample];
      } else {
        rgba[out] = recon[idx];
        rgba[out + 1] = recon[idx + bytesPerSample];
        rgba[out + 2] = recon[idx + 2 * bytesPerSample];
        rgba[out + 3] = recon[idx + 3 * bytesPerSample];
      }
    }
  }
  return { width, height, rgba };
}

function buildPortraitMatrix(png, gridSize = 32) {
  // Tight 1:1 crop centered on Dhiraj's head, hair, face, collar, and denim jacket shoulders
  const cropX0 = Math.floor(png.width * 0.34);
  const cropX1 = Math.floor(png.width * 0.78);
  const cropY0 = Math.floor(png.height * 0.08);
  const cropY1 = Math.floor(png.height * 0.52);
  const cropW = cropX1 - cropX0;
  const cropH = cropY1 - cropY0;

  const grid = [];
  for (let gy = 0; gy < gridSize; gy++) {
    const row = [];
    for (let gx = 0; gx < gridSize; gx++) {
      const sx0 = cropX0 + Math.floor((gx / gridSize) * cropW);
      const sx1 = cropX0 + Math.max(1, Math.floor(((gx + 1) / gridSize) * cropW));
      const sy0 = cropY0 + Math.floor((gy / gridSize) * cropH);
      const sy1 = cropY0 + Math.max(1, Math.floor(((gy + 1) / gridSize) * cropH));

      let rSum = 0, gSum = 0, bSum = 0, count = 0;
      for (let py = sy0; py < sy1; py++) {
        for (let px = sx0; px < sx1; px++) {
          const i = (py * png.width + px) * 4;
          rSum += png.rgba[i];
          gSum += png.rgba[i + 1];
          bSum += png.rgba[i + 2];
          count++;
        }
      }
      const r = rSum / count;
      const g = gSum / count;
      const b = bSum / count;
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      const warmth = (r - b) / 255;

      // Normalized coordinates inside the 32x32 portrait crop
      const nx = (gx + 0.5) / gridSize;
      const ny = (gy + 0.5) / gridSize;

      // Foreground silhouette mask separating Dhiraj from the bright DevFest banner behind him
      const inHead = Math.hypot((nx - 0.48) / 0.24, (ny - 0.35) / 0.29) <= 1.0;
      const inNeck = ny >= 0.55 && ny <= 0.78 && Math.abs(nx - 0.50) <= 0.18;
      const shoulderHalfW = 0.15 + Math.max(0, ny - 0.64) * 1.25;
      const inShoulders = ny >= 0.64 && Math.abs(nx - 0.51) <= Math.min(0.47, shoulderHalfW);
      const inSubject = inHead || inNeck || inShoulders;

      // Remove bright neutral banner patches peeking inside edge of mask
      const isWhiteBanner = lum > 0.66 && warmth < 0.08 && ny < 0.70;
      const isLightSideBg = !inHead && ny < 0.68 && lum > 0.50;

      let level = 0;
      if (!inSubject || isWhiteBanner || isLightSideBg) {
        level = 0;
      } else if (ny < 0.68) {
        // Face, hair, eyes, beard, neck
        if (lum < 0.20) {
          // Hair, eyebrows, pupils, beard, black collar
          level = lum < 0.10 ? 1 : 2;
        } else if (warmth > 0.045 || lum > 0.28) {
          // Skin highlights stretched across 3..5 so face reads vividly
          const score = Math.min(1, Math.max(0, (lum - 0.22) * 1.7 + warmth * 0.6));
          if (score > 0.68) level = 5;
          else if (score > 0.42) level = 4;
          else level = 3;
        } else {
          level = 2;
        }
      } else {
        // Denim jacket & cream knit collar opening
        const inSweater = Math.abs(nx - 0.50) < 0.13 && lum > 0.62;
        if (inSweater) level = 4;
        else if (lum > 0.42) level = 3;
        else if (lum > 0.24) level = 2;
        else level = 1;
      }
      row.push(level);
    }
    grid.push(row);
  }
  return grid;
}

// ---------- 5x7 Pixel Font ----------
const PIXEL_FONT = {
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
};

// ---------- Data Fetching ----------
async function fetchJson(url, headers = {}) {
  const h = { "User-Agent": "dhirajkumar-09-readme-bot", ...headers };
  if (TOKEN) h.Authorization = `Bearer ${TOKEN}`;
  const res = await fetch(url, { headers: h });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function fetchText(url) {
  const res = await fetch(url, { headers: { "User-Agent": "dhirajkumar-09-readme-bot" } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

function computeStreaks(days) {
  let total = 0;
  let longest = 0;
  let longestStart = "";
  let longestEnd = "";
  let cur = 0;
  let curStart = "";

  for (const d of days) {
    total += d.count;
    if (d.count > 0) {
      if (cur === 0) curStart = d.date;
      cur++;
      if (cur > longest) {
        longest = cur;
        longestStart = curStart;
        longestEnd = d.date;
      }
    } else {
      cur = 0;
    }
  }

  let current = 0;
  let currentStart = "";
  let currentEnd = "";
  let idx = days.length - 1;
  if (idx >= 0 && days[idx].count === 0) idx--;
  if (idx >= 0 && days[idx].count > 0) {
    currentEnd = days[idx].date;
    while (idx >= 0 && days[idx].count > 0) {
      currentStart = days[idx].date;
      current++;
      idx--;
    }
  }

  return { total, current, currentStart, currentEnd, longest, longestStart, longestEnd };
}

function fmtShortDate(iso) {
  if (!iso) return "";
  const dt = new Date(`${iso}T00:00:00Z`);
  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

function fmtMonthYear(iso) {
  if (!iso) return "";
  const dt = new Date(`${iso}T00:00:00Z`);
  return dt.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}

async function fetchLeetCodeData() {
  const fallback = {
    username: LEETCODE_USERNAME,
    rank: "#1217302",
    total: 153,
    easy: { solved: 118, total: 982 },
    medium: { solved: 33, total: 2166 },
    hard: { solved: 2, total: 1004 },
    heatmap: [],
  };
  try {
    const svg = await fetchText(`https://leetcard.jacoblin.cool/${LEETCODE_USERNAME}?ext=heatmap`);
    const texts = [...svg.matchAll(/<text[^>]*>([^<]+)<\/text>/g)].map((m) => m[1].trim());
    const parsePair = (str, def) => {
      const m = String(str || "").match(/(\d+)\s*\/\s*(\d+)/);
      return m ? { solved: Number(m[1]), total: Number(m[2]) } : def;
    };
    const totalIdx = texts.findIndex((x) => /^\d+$/.test(x));
    const easyIdx = texts.indexOf("Easy");
    const medIdx = texts.indexOf("Medium");
    const hardIdx = texts.indexOf("Hard");
    const rankStr = texts.find((x) => x.startsWith("#")) || fallback.rank;

    const cells = [
      ...svg.matchAll(/#_([0-9a-z]+)\{transform:translate\(([0-9.]+)px,\s*([0-9.]+)px\);fill:var\(--color-1\);opacity:([0-9.]+);/g),
    ].map((m) => ({
      x: Math.round(Number(m[2]) / 8.85),
      y: Math.round(Number(m[3]) / 8.85),
      op: Number(m[4]),
    }));

    return {
      username: LEETCODE_USERNAME,
      rank: rankStr,
      total: totalIdx >= 0 ? Number(texts[totalIdx]) : fallback.total,
      easy: easyIdx >= 0 ? parsePair(texts[easyIdx + 1], fallback.easy) : fallback.easy,
      medium: medIdx >= 0 ? parsePair(texts[medIdx + 1], fallback.medium) : fallback.medium,
      hard: hardIdx >= 0 ? parsePair(texts[hardIdx + 1], fallback.hard) : fallback.hard,
      heatmap: cells,
    };
  } catch {
    return fallback;
  }
}

async function gatherGitHubData() {
  let user = { avatar_url: "https://avatars.githubusercontent.com/u/263217583?v=4", public_repos: 32 };
  let ownRepos = [];
  try {
    user = await fetchJson(`https://api.github.com/users/${USERNAME}`);
    const repos = await fetchJson(`https://api.github.com/users/${USERNAME}/repos?sort=updated&per_page=100`);
    ownRepos = repos.filter((r) => !r.fork);
  } catch {
    try {
      const profileHtml = await fetchText(`https://github.com/${USERNAME}`);
      const repoCountMatch = profileHtml.match(/Repositories[\s\S]*?<span[^>]*class="Counter"[^>]*>(\d+)<\/span>/);
      if (repoCountMatch) user.public_repos = Number(repoCountMatch[1]);
    } catch {
      // Keep fallback
    }
  }

  let avatarPng;
  try {
    const avatarBuf = Buffer.from(await (await fetch(`${user.avatar_url}&s=400`, { headers: { Accept: "image/png" } })).arrayBuffer());
    if (avatarBuf.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") {
      avatarPng = decodePng(avatarBuf);
    }
  } catch {
    // Fall back to cached PNG below
  }
  if (!avatarPng) {
    avatarPng = decodePng(fs.readFileSync(path.resolve("assets/avatar.png")));
  }

  let commits = 827;
  let prs = 37;
  let issues = 42;
  let totalStars = ownRepos.length ? ownRepos.reduce((s, r) => s + r.stargazers_count, 0) : 19;
  let calendarDays = [];
  let totalContribs = 0;

  if (TOKEN) {
    const query = `
      query($login: String!) {
        user(login: $login) {
          repositories(first: 100, ownerAffiliations: OWNER, isFork: false) {
            totalCount
            nodes { stargazerCount }
          }
          pullRequests { totalCount }
          issues { totalCount }
          contributionsCollection {
            totalCommitContributions
            restrictedContributionsCount
            contributionCalendar {
              totalContributions
              weeks {
                contributionDays {
                  date
                  contributionCount
                  contributionLevel
                }
              }
            }
          }
        }
      }`;
    const gqlRes = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${TOKEN}`,
        "Content-Type": "application/json",
        "User-Agent": "dhirajkumar-09-readme-bot",
      },
      body: JSON.stringify({ query, variables: { login: USERNAME } }),
    });
    const gql = await gqlRes.json();
    const u = gql?.data?.user;
    if (u) {
      commits = u.contributionsCollection.totalCommitContributions + u.contributionsCollection.restrictedContributionsCount;
      prs = u.pullRequests.totalCount;
      issues = u.issues.totalCount;
      totalStars = u.repositories.nodes.reduce((s, n) => s + n.stargazerCount, 0);
      totalContribs = u.contributionsCollection.contributionCalendar.totalContributions;
      const lvlMap = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
      for (const w of u.contributionsCollection.contributionCalendar.weeks) {
        for (const d of w.contributionDays) {
          calendarDays.push({
            date: d.date,
            count: d.contributionCount,
            level: lvlMap[d.contributionLevel] ?? 0,
          });
        }
      }
    }
  }

  if (calendarDays.length === 0) {
    const contribHtml = await fetchText(`https://github.com/users/${USERNAME}/contributions`);
    const totalMatch = contribHtml.match(/([\d,]+)\s+contributions?\s+in\s+the\s+last\s+year/);
    if (totalMatch) totalContribs = Number(totalMatch[1].replaceAll(",", ""));

    const idCountMap = new Map();
    for (const m of contribHtml.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]+)<\/tool-tip>/g)) {
      const numMatch = m[2].match(/^(\d+)\s+contribution/);
      idCountMap.set(m[1], numMatch ? Number(numMatch[1]) : 0);
    }
    const tdMatches = [...contribHtml.matchAll(/<td[^>]*id="([^"]+)"[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*data-level="(\d)"/g)];
    if (tdMatches.length > 0) {
      calendarDays = tdMatches.map((m) => ({
        date: m[2],
        level: Number(m[3]),
        count: idCountMap.get(m[1]) ?? Number(m[3]),
      }));
    } else {
      const cellMatches = [...contribHtml.matchAll(/data-date="(\d{4}-\d{2}-\d{2})"[^>]*data-level="(\d)"/g)];
      calendarDays = cellMatches.map((m) => ({
        date: m[1],
        level: Number(m[2]),
        count: Number(m[2]),
      }));
    }
    calendarDays.sort((a, b) => a.date.localeCompare(b.date));

    try {
      const [prSearch, issueSearch] = await Promise.all([
        fetchJson(`https://api.github.com/search/issues?q=author:${USERNAME}+type:pr`),
        fetchJson(`https://api.github.com/search/issues?q=author:${USERNAME}+type:issue`),
      ]);
      if (typeof prSearch.total_count === "number") prs = prSearch.total_count;
      if (typeof issueSearch.total_count === "number") issues = issueSearch.total_count;
    } catch {
      // Keep fallback
    }
    try {
      const statsSvg = await fetchText(`https://github-readme-stats.vercel.app/api?username=${USERNAME}&count_private=true`);
      const cm = statsSvg.match(/Total Commits[^:]*:\s*(\d+)/);
      if (cm) commits = Math.max(commits, Number(cm[1]));
    } catch {
      // Keep fallback
    }
  }

  const IGNORE_LANGS = new Set(["Cython", "Fortran", "Meson", "Assembly", "CMake", "Batchfile", "PowerShell", "Go Template", "Smarty", "Jinja"]);
  const langTotals = {};
  for (const r of ownRepos) {
    try {
      const ls = await fetchJson(r.languages_url);
      const filtered = Object.entries(ls).filter(([k]) => !IGNORE_LANGS.has(k));
      const repoTotal = filtered.reduce((s, [, v]) => s + v, 0);
      if (repoTotal === 0) continue;
      const scale = repoTotal > 500000 ? 500000 / repoTotal : 1;
      for (const [k, v] of filtered) {
        const key = k === "HTML" || k === "CSS" ? "HTML/CSS" : k;
        langTotals[key] = (langTotals[key] || 0) + v * scale;
      }
    } catch {
      // Ignore single-repo failure
    }
  }
  const langEntries = Object.entries(langTotals).sort((a, b) => b[1] - a[1]);
  const langSum = langEntries.reduce((s, [, v]) => s + v, 0) || 1;
  const languages = langEntries.slice(0, 6).map(([name, val]) => ({
    name,
    pct: (val * 100) / langSum,
  }));

  const streaks = computeStreaks(calendarDays);
  if (!totalContribs) totalContribs = streaks.total;

  const repoMap = new Map(ownRepos.map((r) => [r.name, r]));
  const projects = [
    {
      name: "EduForge",
      desc: "AI-powered learning platform with smart roadmaps, mock tests & progress analytics.",
      lang: "JavaScript",
      tags: ["React", "Firebase", "AI"],
      stars: repoMap.get("EduForge")?.stargazers_count ?? 1,
    },
    {
      name: "Stadium-Command-",
      desc: "Real-time stadium monitoring dashboard built for large-scale smart event ops.",
      lang: "JavaScript",
      tags: ["React", "Tailwind", "Firebase"],
      stars: repoMap.get("Stadium-Command-")?.stargazers_count ?? 2,
    },
    {
      name: "DARPAN_Sathi",
      desc: "Empathetic AI voice companion & secure mood-tracking diary built for students.",
      lang: "JavaScript",
      tags: ["React", "AI", "Vercel"],
      stars: repoMap.get("DARPAN_Sathi")?.stargazers_count ?? 4,
    },
    {
      name: "LeetCode-Solutions",
      desc: "Clean Python & Java solutions documenting daily DSA practice and problem solving.",
      lang: "Python",
      tags: ["Java", "DSA", "Algorithms"],
      stars: repoMap.get("LeetCode-Solutions")?.stargazers_count ?? 2,
    },
  ];

  const leetcode = await fetchLeetCodeData();

  return {
    user,
    avatarPng,
    stats: {
      commits,
      prs,
      issues,
      stars: totalStars,
      repos: user.public_repos,
    },
    languages: languages.length
      ? languages
      : [
          { name: "JavaScript", pct: 57.5 },
          { name: "Python", pct: 17.4 },
          { name: "TypeScript", pct: 13.7 },
          { name: "HTML/CSS", pct: 6.0 },
          { name: "Java", pct: 4.2 },
          { name: "C++", pct: 1.0 },
        ],
    calendarDays,
    streaks: {
      ...streaks,
      total: totalContribs,
    },
    projects,
    leetcode,
  };
}

// ---------- SVG Card Builders ----------

function renderHeader(t, title, cmd = "", rightBadge = "") {
  return `
  <rect x="20" y="18" width="9" height="9" rx="2" fill="${t.accent}"/>
  <text x="36" y="26.5" fill="${t.text}" font-size="13" font-weight="700" font-family="${FONT_MONO}">${esc(title)}</text>
  ${cmd ? `<text x="${36 + title.length * 8.2 + 12}" y="26.5" fill="${t.muted}" font-size="12" font-family="${FONT_MONO}">${esc(cmd)}</text>` : ""}
  ${rightBadge ? `<text x="818" y="26.5" text-anchor="end" fill="${t.muted}" font-size="12" font-family="${FONT_MONO}">${esc(rightBadge)}</text>` : ""}`;
}

function buildHeroSvg(data, mode) {
  const t = THEMES[mode];
  const W = 840;
  const H = 268;
  const gridN = 32;
  const portrait = buildPortraitMatrix(data.avatarPng, gridN);
  const cell = 6;
  const pitch = 7;
  const pX0 = 24;
  const pY0 = 22;

  const portraitSquares = [];
  for (let y = 0; y < portrait.length; y++) {
    for (let x = 0; x < portrait[y].length; x++) {
      const lvl = portrait[y][x];
      const fill = t.portraitLevels[lvl];
      if (lvl === 0) {
        portraitSquares.push(
          `<rect x="${pX0 + x * pitch}" y="${pY0 + y * pitch}" width="${cell}" height="${cell}" rx="1.4" fill="${fill}"/>`
        );
      } else {
        const delay = (((x + y) * 0.024 + ((x * 7 + y * 11) % 7) * 0.035)).toFixed(2);
        portraitSquares.push(
          `<rect x="${pX0 + x * pitch}" y="${pY0 + y * pitch}" width="${cell}" height="${cell}" rx="1.4" fill="${fill}" class="sq" style="animation-delay:${delay}s"/>`
        );
      }
    }
  }

  const letters = ["D", "H", "I", "R", "A", "J"];
  const nX0 = 282;
  const nY0 = 36;
  const nCell = 11;
  const nPitch = 13;
  const bgCols = 41;
  const bgRows = 9;
  const litMap = new Set();

  let cursorCol = 1;
  for (const ch of letters) {
    const mat = PIXEL_FONT[ch];
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (mat[r][c] === "1") litMap.add(`${cursorCol + c},${r + 1}`);
      }
    }
    cursorCol += 6;
  }

  const nameSquares = [];
  for (let r = 0; r < bgRows; r++) {
    for (let c = 0; c < bgCols; c++) {
      const x = nX0 + c * nPitch;
      const y = nY0 + r * nPitch;
      if (litMap.has(`${c},${r}`)) {
        const delay = (c * 0.035 + r * 0.03).toFixed(2);
        const shade = (c + r) % 4 === 0 ? t.accentBright : t.accent;
        nameSquares.push(
          `<rect x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="2" fill="${shade}" class="nSq" style="animation-delay:${delay}s"/>`
        );
      } else {
        const bgDelay = (((c * 5 + r * 3) % 16) * 0.25).toFixed(2);
        nameSquares.push(
          `<rect x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="2" fill="${t.emptySq}" class="bgSq" style="animation-delay:${bgDelay}s"/>`
        );
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Dhiraj Kumar — contribution square hero banner">
  <style>
    @keyframes sqWave {
      0%, 54% { opacity: 1; transform: scale(1); }
      66%, 72% { opacity: 0.26; transform: scale(0.76); }
      88%, 100% { opacity: 1; transform: scale(1); }
    }
    @keyframes nameWave {
      0%, 54% { opacity: 1; transform: scale(1); }
      66%, 72% { opacity: 0.28; transform: scale(0.74); }
      84% { opacity: 1; transform: scale(1.08); }
      90%, 100% { opacity: 1; transform: scale(1); }
    }
    @keyframes shimmerBg {
      0%, 100% { opacity: 0.55; }
      50% { opacity: 0.92; }
    }
    @keyframes pulseDot {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.35; transform: scale(0.82); }
    }
    @keyframes cursorBlink {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0; }
    }
    .sq {
      transform-box: fill-box;
      transform-origin: center;
      animation: sqWave 8s ease-in-out infinite both;
    }
    .nSq {
      transform-box: fill-box;
      transform-origin: center;
      animation: nameWave 8s ease-in-out infinite both;
    }
    .bgSq { animation: shimmerBg 4s ease-in-out infinite; }
    .live {
      transform-box: fill-box;
      transform-origin: center;
      animation: pulseDot 1.6s ease-in-out infinite;
    }
    .cur { animation: cursorBlink 1s step-end infinite; }
  </style>
  <defs>
    <clipPath id="subReveal">
      <rect x="${nX0 + 13}" y="168" width="520" height="26">
        <animate attributeName="width" values="520;520;0;520" keyTimes="0;0.62;0.70;0.88" dur="8s" repeatCount="indefinite"/>
      </rect>
    </clipPath>
  </defs>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" fill="${t.cardBg}" stroke="${t.border}"/>
  <rect x="${pX0 - 4}" y="${pY0 - 4}" width="${gridN * pitch + 7}" height="${gridN * pitch + 7}" rx="8" fill="${t.subCardBg}" stroke="${t.subBorder}"/>
  ${portraitSquares.join("\n  ")}
  ${nameSquares.join("\n  ")}
  <g>
    <g clip-path="url(#subReveal)">
      <text x="${nX0 + 13}" y="185" fill="${t.text}" font-size="14.5" font-weight="700" font-family="${FONT_MONO}">Dhiraj Kumar · CSE (IoT) · Full-Stack &amp; AI Developer</text>
    </g>
    <rect x="${nX0 + 13}" y="205" width="9" height="9" rx="2" fill="${t.accent}" class="live"/>
    <text x="${nX0 + 30}" y="213.5" fill="${t.muted}" font-size="12.5" font-family="${FONT_MONO}">Patna, India · Building software &amp; solving DSA daily</text>
    <rect x="${nX0 + 392}" y="203" width="7" height="12" rx="1.5" fill="${t.accent}" class="cur"/>
    <rect x="${nX0 + 13}" y="229" width="154" height="22" rx="5" fill="${t.pillBg}" stroke="${t.accentBorder}"/>
    <text x="${nX0 + 90}" y="243.5" text-anchor="middle" fill="${t.accentBright}" font-size="11" font-weight="700" font-family="${FONT_MONO}">OPEN TO COLLABORATE</text>
    <rect x="${nX0 + 177}" y="229" width="194" height="22" rx="5" fill="${t.pillBg}" stroke="${t.subBorder}"/>
    <text x="${nX0 + 274}" y="243.5" text-anchor="middle" fill="${t.muted}" font-size="11" font-family="${FONT_MONO}">${data.leetcode.total}+ LEETCODE · ${data.streaks.current}D STREAK</text>
  </g>
</svg>`;
}

function buildAboutSvg(data, mode) {
  const t = THEMES[mode];
  const W = 840;
  const H = 264;
  const commits = [
    { hash: "a8f3d21", branch: "(HEAD -> main)", msg: "shipping EduForge & Stadium Command Centre", time: "Today" },
    { hash: "7c2e109", branch: "", msg: `holding a ${data.streaks.current}-day GitHub contribution streak`, time: "this week" },
    { hash: "4b91c04", branch: "", msg: `solving DSA daily on LeetCode (${data.leetcode.total}+ solved)`, time: "daily" },
    { hash: "9e52a18", branch: "", msg: "building DARPAN_Sathi & AI-powered student tools", time: "recent" },
    { hash: "3d18f72", branch: "", msg: "working with Java, C++, Python, React & TypeScript", time: "2026" },
    { hash: "1f04e8a", branch: "", msg: "init: 2nd-year CSE (IoT) developer, Patna", time: "2025" },
  ];

  const startY = 66;
  const gapY = 34;
  const lineX = 36;
  const topY = startY - 4;
  const botY = startY + (commits.length - 1) * gapY - 4;

  const rows = commits
    .map((c, i) => {
      const y = startY + i * gapY;
      const delay = (i * 0.16).toFixed(2);
      const isHead = i === 0;
      const branchWidth = c.branch ? 98 : 0;
      const msgX = 114 + branchWidth;
      const ripple = isHead
        ? `<circle cx="${lineX}" cy="${y - 4}" r="4.5" fill="none" stroke="${t.accentBright}" stroke-width="1.5" class="ripple"/>`
        : "";
      return `
  <g class="row" style="animation-delay:${delay}s">
    ${ripple}
    <circle cx="${lineX}" cy="${y - 4}" r="4.5" fill="${isHead ? t.accentBright : t.accent}" stroke="${t.cardBg}" stroke-width="1.5"/>
    <text x="52" y="${y}" fill="${t.accentBright}" font-size="12" font-weight="600" font-family="${FONT_MONO}">${c.hash}</text>
    ${isHead ? `<text x="110" y="${y}" fill="${t.accent}" font-size="12" font-weight="700" font-family="${FONT_MONO}">${esc(c.branch)}</text>` : ""}
    <text x="${msgX}" y="${y}" fill="${t.text}" font-size="12.5" font-family="${FONT_MONO}">${esc(c.msg)}</text>
    <text x="816" y="${y}" text-anchor="end" fill="${t.muted}" font-size="11.5" font-family="${FONT_MONO}">${esc(c.time)}</text>
  </g>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="About Dhiraj Kumar — git log graph">
  <style>
    @keyframes rowBuild {
      0%, 58% { opacity: 1; transform: translateX(0); }
      68%, 74% { opacity: 0.72; transform: translateX(-4px); }
      90%, 100% { opacity: 1; transform: translateX(0); }
    }
    @keyframes branchGrow {
      0%, 58% { stroke-dashoffset: 0; }
      68%, 74% { stroke-dashoffset: 200; }
      90%, 100% { stroke-dashoffset: 0; }
    }
    @keyframes ping {
      0% { transform: scale(1); opacity: 0.9; }
      70%, 100% { transform: scale(2.5); opacity: 0; }
    }
    .row { animation: rowBuild 8.5s ease-in-out infinite both; }
    .branch { stroke-dasharray: 200; animation: branchGrow 8.5s ease-in-out infinite both; }
    .ripple {
      transform-box: fill-box;
      transform-origin: center;
      animation: ping 2s ease-out infinite;
    }
  </style>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" fill="${t.cardBg}" stroke="${t.border}"/>
  ${renderHeader(t, "about", "git log --graph")}
  <line x1="20" y1="40" x2="${W - 20}" y2="40" stroke="${t.border}" stroke-width="1"/>
  <line x1="${lineX}" y1="${topY}" x2="${lineX}" y2="${botY}" stroke="${t.accent}" stroke-width="2" class="branch"/>
  ${rows}
</svg>`;
}

function buildStackSvg(mode) {
  const t = THEMES[mode];
  const W = 840;
  const H = 236;
  const items = [
    { name: "Java", path: `<path fill="#f89820" d="M8.85 17.5s-.94.55.67.73c1.94.22 2.94.19 5.08-.22 0 0 .56.35 1.35.66-4.81 2.06-10.89-.12-7.1-1.17zm-.59-2.69s-1.05.78.55.94c2.08.22 3.72.23 6.56-.31 0 0 .39.4 1.01.62-5.82 1.7-12.3.13-8.12-1.25z"/><path fill="#5382a1" d="M13.3 10.62c1.19 1.37-.31 2.6-.31 2.6s3.03-1.56 1.64-3.52c-1.3-1.82-2.29-2.73 3.09-5.86 0 0-8.44 2.11-4.42 6.78z"/><path fill="#f89820" d="M19.34 19.5s.69.57-.76 1.01c-2.76.84-11.51 1.09-13.94.03-.87-.38.76-.91 1.28-1.02.53-.12.84-.1.84-.1-.97-.68-6.25 1.34-2.68 1.92 9.73 1.58 17.73-.71 15.26-1.84z"/><path fill="#5382a1" d="M9.31 12.1s-4.45 1.06-1.58 1.44c1.21.16 3.63.12 5.88-.06 1.84-.15 3.69-.48 3.69-.48s-.65.28-1.12.6c-4.53 1.19-13.28.64-10.77-.58 2.12-1.03 3.9-.92 3.9-.92zm8.02 4.46c4.6-2.39 2.47-4.69.99-4.38-.36.08-.53.14-.53.14s.14-.21.4-.31c2.99-1.05 5.29 3.1-.96 4.74 0 0 .07-.06.1-.19z"/><path fill="#f89820" d="M14.77 2s2.55 2.55-2.42 6.47c-3.98 3.15-.91 4.94 0 6.99-2.33-2.1-4.04-3.95-2.89-5.67 1.68-2.52 6.33-3.75 5.31-7.79z"/>` },
    { name: "Python", path: `<path fill="#3776ab" d="M11.91 2C7.05 2 7.36 4.1 7.36 4.1v2.18h4.64v.65H5.52S2.4 6.58 2.4 11.49c0 4.9 2.72 4.73 2.72 4.73h1.63v-2.28s-.09-2.72 2.68-2.72h4.61s2.59.04 2.59-2.5V4.52S16.95 2 11.91 2zm-2.56 1.47a.84.84 0 1 1 0 1.68.84.84 0 0 1 0-1.68z"/><path fill="#ffd43b" d="M12.09 22c4.86 0 4.55-2.1 4.55-2.1v-2.18H12v-.65h6.48s3.12.35 3.12-4.56c0-4.9-2.72-4.73-2.72-4.73h-1.63v2.28s.09 2.72-2.68 2.72H9.96s-2.59-.04-2.59 2.5v4.2S7.05 22 12.09 22zm2.56-1.47a.84.84 0 1 1 0-1.68.84.84 0 0 1 0 1.68z"/>` },
    { name: "C++", path: `<path fill="#00599c" d="M21.4 7.2a1.7 1.7 0 0 0-.8-.9L12.8 1.8a1.7 1.7 0 0 0-1.6 0L3.4 6.3a1.7 1.7 0 0 0-.8 1.4v8.6c0 .5.3 1.1.8 1.4l7.8 4.5c.5.3 1.1.3 1.6 0l7.8-4.5c.5-.3.8-.9.8-1.4V7.7c0-.2 0-.4-.1-.5z"/><path fill="#fff" d="M12 7.2a4.8 4.8 0 1 0 4.1 7.3l-2-1.2a2.5 2.5 0 1 1 0-2.6l2-1.2A4.8 4.8 0 0 0 12 7.2zm4.8 4.1v1.4h1.4v-1.4h-1.4zm2.6 0v1.4h1.4v-1.4h-1.4z"/>` },
    { name: "JavaScript", path: `<rect x="2.5" y="2.5" width="19" height="19" rx="2.5" fill="#f7df1e"/><path fill="#111" d="M11.6 17.5c0 1.7-1 2.5-2.5 2.5-1.3 0-2.1-.7-2.5-1.5l1.4-.8c.2.5.5.8 1 .8.5 0 .9-.2.9-1v-5.3h1.7v5.3zm6.6-.2c0 1.6-1.3 2.7-3.2 2.7-1.7 0-2.8-.8-3.3-1.8l1.4-.8c.4.6.9 1.1 1.8 1.1.8 0 1.3-.4 1.3-.9 0-.7-.5-.9-1.4-1.3l-.5-.2c-1.4-.6-2.3-1.3-2.3-2.9 0-1.4 1.1-2.5 2.8-2.5 1.2 0 2.1.4 2.7 1.5l-1.4.9c-.3-.5-.7-.8-1.3-.8-.6 0-1 .4-1 .8 0 .6.4.8 1.2 1.2l.5.2c1.7.7 2.7 1.4 2.7 3.1z"/>` },
    { name: "TypeScript", path: `<rect x="2.5" y="2.5" width="19" height="19" rx="2.5" fill="#3178c6"/><path fill="#fff" d="M13.5 12.1H11V19H9.1v-6.9H6.7v-1.5h6.8v1.5zm6.5 4.9c0 1.5-1.2 2.3-2.9 2.3-1.3 0-2.3-.5-2.8-1.3l1.2-.8c.3.5.9.8 1.6.8.7 0 1.2-.3 1.2-.8s-.4-.7-1.3-1.1l-.5-.2c-1.3-.5-2.1-1.1-2.1-2.5 0-1.3 1-2.3 2.6-2.3 1.1 0 2 .4 2.5 1.2l-1.2.8c-.3-.4-.7-.6-1.2-.6s-.9.3-.9.7.3.6 1.1 1l.5.2c1.5.6 2.2 1.2 2.2 2.6z"/>` },
    { name: "HTML5", path: `<path fill="#e34f26" d="M3.5 2.5h17l-1.5 16.9L12 21.5l-7-2.1L3.5 2.5z"/><path fill="#fff" d="M12 10.6h4.2l-.4 4.1-3.8 1.1v-2.1l2-.5.2-1.7H12v-1zm0-4.2h4.7l-.2 2H12v-2z"/><path fill="#ebebeb" d="M12 13.7v2.1l-3.4-.9-.2-2.6h2.1l.1 1.3 1.4.4zm0-7.3v2H9.6l.2 2.2H12v2H7.9l-.5-6.2H12z"/>` },
    { name: "CSS3", path: `<path fill="#264de4" d="M3.5 2.5h17l-1.5 16.9L12 21.5l-7-2.1L3.5 2.5z"/><path fill="#fff" d="M12 6.4h4.7l-.5 6-.3 3.4-3.9 1.1v-2.1l2-.6.2-2.2H12V10h2.5l.2-1.6H12v-2z"/><path fill="#ebebeb" d="M12 14.8v2.1l-3.5-1-.2-2.5h2l.1 1.2 1.6.2zM8 6.4h4v2H8.2L8 6.4zm.3 3.6H12v2H8.5L8.3 10z"/>` },
    { name: "React", path: `<circle cx="12" cy="12" r="2.1" fill="#61dafb"/><ellipse cx="12" cy="12" rx="9.5" ry="3.7" fill="none" stroke="#61dafb" stroke-width="1.3"/><ellipse cx="12" cy="12" rx="9.5" ry="3.7" transform="rotate(60 12 12)" fill="none" stroke="#61dafb" stroke-width="1.3"/><ellipse cx="12" cy="12" rx="9.5" ry="3.7" transform="rotate(120 12 12)" fill="none" stroke="#61dafb" stroke-width="1.3"/>` },
    { name: "Vite", path: `<path fill="#646cff" d="M21 5.2L12.5 20.4a.6.6 0 0 1-1 0L3 5.2a.6.6 0 0 1 .7-.9l8.3 1.5a.7.7 0 0 0 .2 0l8.1-1.5a.6.6 0 0 1 .7.9z"/><path fill="#ffd62e" d="M15.8 3.2L9.7 4.4a.4.4 0 0 0-.3.4l-.4 6.3a.4.4 0 0 0 .5.4l1.7-.4a.4.4 0 0 1 .5.5l-.5 2.5a.4.4 0 0 0 .5.5l1.1-.3a.4.4 0 0 1 .5.5l-.8 3.9c-.1.2.2.4.4.2l5.7-11.2a.4.4 0 0 0-.4-.6l-1.9.4a.4.4 0 0 1-.5-.5l1.1-3.8a.4.4 0 0 0-.4-.5z"/>` },
    { name: "Tailwind", path: `<path fill="#38bdf8" d="M12 6c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35C13.39 10.84 14.53 12 17 12c2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.31-.74-1.91-1.35C15.61 7.16 14.47 6 12 6zM7 12c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35C8.39 16.84 9.53 18 12 18c2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.31-.74-1.91-1.35C10.61 13.16 9.47 12 7 12z"/>` },
    { name: "Firebase", path: `<path fill="#ffa000" d="M4.8 17.5L7.4 3.2c.1-.5.8-.6 1-.1l2.7 5.1-6.3 9.3z"/><path fill="#ffca28" d="M19.2 17.5l-2-11.6c-.1-.5-.7-.7-1-.3L4.8 17.5l6.8 3.9c.3.2.7.2 1 0l6.6-3.9z"/><path fill="#f57c00" d="M14.1 10.4L11.1 8.2 4.8 17.5z"/>` },
    { name: "AI", path: `<path fill="${t.accent}" d="M10 2.2l2.1 6.4 6.4 2.1-6.4 2.1L10 19.2l-2.1-6.4-6.4-2.1 6.4-2.1L10 2.2zm8.8 10.5l1.1 3.4 3.4 1.1-3.4 1.1-1.1 3.4-1.1-3.4-3.4-1.1 3.4-1.1 1.1-3.4z"/>` },
    { name: "Git", path: `<path fill="#f05032" d="M21.4 11.2L12.8 2.6a1.1 1.1 0 0 0-1.6 0L9.4 4.4l2.2 2.2a1.4 1.4 0 0 1 1.7 1.7l2.1 2.1a1.4 1.4 0 1 1-.8.8L12.6 9.3v5.4a1.4 1.4 0 1 1-1.1 0V9.1a1.4 1.4 0 0 1-.8-1.8L8.6 5.2 2.6 11.2a1.1 1.1 0 0 0 0 1.6l8.6 8.6a1.1 1.1 0 0 0 1.6 0l8.6-8.6a1.1 1.1 0 0 0 0-1.6z"/>` },
    { name: "GitHub", path: `<path fill="${t.monoInvert}" d="M12 2A10 10 0 0 0 8.84 21.5c.5.08.66-.23.66-.5v-1.7c-2.73.6-3.3-1.3-3.3-1.3-.46-1.14-1.11-1.44-1.11-1.44-.9-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.8-.22 1.65-.33 2.5-.33s1.7.11 2.5.33c1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5A10 10 0 0 0 12 2z"/>` },
    { name: "VS Code", path: `<path fill="#22a7f2" d="M21.4 4.2l-4-1.9a1.2 1.2 0 0 0-1.4.2L8.4 9.5 5 7a.8.8 0 0 0-1 .1L2.9 8a.8.8 0 0 0 0 1.2l3 2.8-3 2.8a.8.8 0 0 0 0 1.2l1.1.9a.8.8 0 0 0 1 .1l3.4-2.5 7.6 7a1.2 1.2 0 0 0 1.4.2l4-1.9a1.2 1.2 0 0 0 .7-1.1V5.3a1.2 1.2 0 0 0-.7-1.1zm-4.2 12.1L11.4 12l5.8-4.3v8.6z"/>` },
    { name: "Vercel", path: `<path fill="${t.monoInvert}" d="M12 3.2L21.6 20H2.4L12 3.2z"/>` },
  ];

  const tiles = items
    .map((it, idx) => {
      const col = idx % 8;
      const row = Math.floor(idx / 8);
      const x = 38 + col * 98;
      const y = 62 + row * 82;
      const delay = ((col + row) * 0.09).toFixed(2);
      return `
  <g class="tile" style="animation-delay:${delay}s">
    <rect x="${x + 14}" y="${y}" width="44" height="44" rx="9" fill="${t.tileBg}" stroke="${t.subBorder}" class="tbox" style="animation-delay:${delay}s"/>
    <svg x="${x + 24}" y="${y + 10}" width="24" height="24" viewBox="0 0 24 24">${it.path}</svg>
    <text x="${x + 36}" y="${y + 60}" text-anchor="middle" fill="${t.muted}" font-size="11" font-family="${FONT_MONO}">${esc(it.name)}</text>
  </g>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Tech stack — 16 technologies">
  <style>
    @keyframes tilePop {
      0%, 58% { opacity: 1; transform: translateY(0) scale(1); }
      68%, 74% { opacity: 0.65; transform: translateY(3px) scale(0.92); }
      84% { opacity: 1; transform: translateY(-2px) scale(1.05); }
      92%, 100% { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes borderGlow {
      0%, 30%, 70%, 100% { stroke: ${t.subBorder}; }
      48% { stroke: ${t.accentBorder}; }
    }
    .tile {
      transform-box: fill-box;
      transform-origin: center;
      animation: tilePop 8.5s ease-in-out infinite both;
    }
    .tbox { animation: borderGlow 8.5s ease-in-out infinite both; }
  </style>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" fill="${t.cardBg}" stroke="${t.border}"/>
  ${renderHeader(t, "stack", "ls ~/stack | wc -l", "16")}
  <line x1="20" y1="40" x2="${W - 20}" y2="40" stroke="${t.border}" stroke-width="1"/>
  ${tiles}
</svg>`;
}

function buildStatsAndLanguagesSvg(data, mode) {
  const t = THEMES[mode];
  const W = 840;
  const H = 252;
  const leftW = 412;
  const rightX = 428;
  const rightW = 412;

  const metrics = [
    { label: "commits", val: data.stats.commits },
    { label: "PRs", val: data.stats.prs },
    { label: "issues", val: data.stats.issues },
    { label: "stars", val: data.stats.stars },
    { label: "repos", val: data.stats.repos },
  ];
  const maxLog = Math.log10(Math.max(...metrics.map((m) => m.val), 1) + 1);
  const maxBricks = 10;
  const barW = 44;
  const brickH = 9;
  const brickGap = 3;
  const baseBottomY = 208;

  const barsSvg = metrics
    .map((m, i) => {
      const bx = 34 + i * 74;
      const ratio = Math.log10(m.val + 1) / maxLog;
      const bricksCount = Math.max(3, Math.min(maxBricks, Math.round(ratio * maxBricks)));
      let bricks = "";
      for (let b = 0; b < bricksCount; b++) {
        const by = baseBottomY - (b + 1) * brickH - b * brickGap;
        const cIdx = Math.min(t.barColors.length - 1, Math.floor((b / Math.max(1, bricksCount - 1)) * (t.barColors.length - 1)));
        const delay = (i * 0.12 + b * 0.065).toFixed(2);
        bricks += `<rect x="${bx}" y="${by}" width="${barW}" height="${brickH}" rx="2" fill="${t.barColors[cIdx]}" class="sq" style="animation-delay:${delay}s"/>`;
      }
      const topLabelY = baseBottomY - bricksCount * (brickH + brickGap) - 7;
      return `
      ${bricks}
      <text x="${bx + barW / 2}" y="${topLabelY}" text-anchor="middle" fill="${t.text}" font-size="13" font-weight="700" font-family="${FONT_MONO}">${m.val.toLocaleString("en-US")}</text>
      <text x="${bx + barW / 2}" y="228" text-anchor="middle" fill="${t.muted}" font-size="11" font-family="${FONT_MONO}">${m.label}</text>`;
    })
    .join("");

  const totalCells = 70;
  const langs = data.languages.slice(0, 6);
  let remaining = totalCells;
  const counts = langs.map((l, idx) => {
    if (idx === langs.length - 1) return Math.max(1, remaining);
    const c = Math.max(1, Math.round((l.pct / 100) * totalCells));
    const clamped = Math.min(c, remaining - (langs.length - 1 - idx));
    remaining -= clamped;
    return clamped;
  });

  const waffleCells = [];
  for (let i = 0; i < counts.length; i++) {
    for (let k = 0; k < counts[i]; k++) {
      waffleCells.push(t.waffleColors[i % t.waffleColors.length]);
    }
  }
  while (waffleCells.length < totalCells) waffleCells.push(t.emptySq);

  const wX0 = rightX + 22;
  const wY0 = 70;
  const wSize = 15;
  const wPitch = 18;
  const waffleSvg = waffleCells
    .map((color, idx) => {
      const col = idx % 10;
      const row = Math.floor(idx / 10);
      const x = wX0 + col * wPitch;
      const y = wY0 + row * wPitch;
      const delay = ((col + row) * 0.055).toFixed(2);
      return `<rect x="${x}" y="${y}" width="${wSize}" height="${wSize}" rx="3" fill="${color}" class="sq" style="animation-delay:${delay}s"/>`;
    })
    .join("");

  const legendSvg = langs
    .map((l, i) => {
      const ly = 78 + i * 24;
      const lx = rightX + 216;
      const col = t.waffleColors[i % t.waffleColors.length];
      return `
      <rect x="${lx}" y="${ly - 9}" width="10" height="10" rx="2" fill="${col}"/>
      <text x="${lx + 18}" y="${ly}" fill="${t.text}" font-size="11.5" font-family="${FONT_MONO}">${esc(l.name)}</text>
      <text x="${rightX + rightW - 20}" y="${ly}" text-anchor="end" fill="${t.muted}" font-size="11" font-family="${FONT_MONO}">${l.pct.toFixed(1)}%</text>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="GitHub Stats and Top Languages">
  <style>
    @keyframes sqIn {
      0%, 56% { opacity: 1; transform: scale(1); }
      68%, 74% { opacity: 0.24; transform: scale(0.72); }
      84% { opacity: 1; transform: scale(1.07); }
      92%, 100% { opacity: 1; transform: scale(1); }
    }
    .sq {
      transform-box: fill-box;
      transform-origin: center;
      animation: sqIn 8.5s ease-in-out infinite both;
    }
  </style>
  <rect x="0.5" y="0.5" width="${leftW - 1}" height="${H - 1}" rx="12" fill="${t.cardBg}" stroke="${t.border}"/>
  <rect x="20" y="18" width="9" height="9" rx="2" fill="${t.accent}"/>
  <text x="36" y="26.5" fill="${t.text}" font-size="13" font-weight="700" font-family="${FONT_MONO}">stats</text>
  <line x1="20" y1="40" x2="${leftW - 20}" y2="40" stroke="${t.border}" stroke-width="1"/>
  ${barsSvg}

  <rect x="${rightX + 0.5}" y="0.5" width="${rightW - 1}" height="${H - 1}" rx="12" fill="${t.cardBg}" stroke="${t.border}"/>
  <rect x="${rightX + 20}" y="18" width="9" height="9" rx="2" fill="${t.accent}"/>
  <text x="${rightX + 36}" y="26.5" fill="${t.text}" font-size="13" font-weight="700" font-family="${FONT_MONO}">languages</text>
  <line x1="${rightX + 20}" y1="40" x2="${rightX + rightW - 20}" y2="40" stroke="${t.border}" stroke-width="1"/>
  ${waffleSvg}
  ${legendSvg}
</svg>`;
}

// ---------- Snake Path Generator for Streak Heatmap ----------
function buildSnakeTour(numWeeks, activeCoords) {
  // Active cells sorted cleanly, traversed via smooth Manhattan 1-cell steps
  const remaining = new Map();
  for (const [w, d] of activeCoords) {
    remaining.set(`${w},${d}`, [w, d]);
  }
  const path = [];
  const eatenAt = new Map();

  let cw = 0;
  let cd = 0;
  if (activeCoords.length > 0) {
    // Start near first active cell
    const sorted = [...activeCoords].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    [cw, cd] = sorted[0];
  }
  path.push([cw, cd]);
  if (remaining.has(`${cw},${cd}`)) {
    eatenAt.set(`${cw},${cd}`, 0);
    remaining.delete(`${cw},${cd}`);
  }

  // Greedy nearest-neighbor with Manhattan stepping covering full 52w year
  while (remaining.size > 0 && path.length < 520) {
    let bestKey = null;
    let bestDist = Infinity;
    let bestPair = null;
    for (const [k, [tw, td]] of remaining.entries()) {
      const dist = Math.abs(tw - cw) + Math.abs(td - cd);
      if (dist < bestDist) {
        bestDist = dist;
        bestKey = k;
        bestPair = [tw, td];
        if (dist === 1) break;
      }
    }
    if (!bestPair) break;
    const [tw, td] = bestPair;
    while (cw !== tw && path.length < 520) {
      cw += cw < tw ? 1 : -1;
      path.push([cw, cd]);
      const k = `${cw},${cd}`;
      if (remaining.has(k)) {
        eatenAt.set(k, path.length - 1);
        remaining.delete(k);
      }
    }
    while (cd !== td && path.length < 520) {
      cd += cd < td ? 1 : -1;
      path.push([cw, cd]);
      const k = `${cw},${cd}`;
      if (remaining.has(k)) {
        eatenAt.set(k, path.length - 1);
        remaining.delete(k);
      }
    }
    if (remaining.has(bestKey)) {
      eatenAt.set(bestKey, path.length - 1);
      remaining.delete(bestKey);
    }
  }

  return { path, eatenAt };
}

function buildStreakSvg(data, mode) {
  const t = THEMES[mode];
  const W = 840;
  const H = 228;

  const days = data.calendarDays.slice(-371);
  const firstDate = days.length ? new Date(`${days[0].date}T00:00:00Z`) : new Date();
  const padStart = firstDate.getUTCDay();
  const cells = [];
  for (let i = 0; i < padStart; i++) cells.push(null);
  for (const d of days) cells.push(d);

  const numWeeks = Math.ceil(cells.length / 7);
  const gridX0 = 54;
  const gridY0 = 76;
  const pitch = 11.1;
  const size = 9.0;

  const activeCoords = [];
  for (let w = 0; w < numWeeks; w++) {
    for (let d = 0; d < 7; d++) {
      const entry = cells[w * 7 + d];
      if (entry && entry.level > 0) activeCoords.push([w, d]);
    }
  }
  const { path: snakePath, eatenAt } = buildSnakeTour(numWeeks, activeCoords);
  const totalSteps = Math.max(1, snakePath.length - 1);
  const durSec = 14;

  const monthLabels = [];
  let lastMonth = -1;
  let lastLabelX = -100;
  const squares = [];

  for (let w = 0; w < numWeeks; w++) {
    const firstDayInWeek = cells.slice(w * 7, w * 7 + 7).find(Boolean);
    if (firstDayInWeek) {
      const m = new Date(`${firstDayInWeek.date}T00:00:00Z`).getUTCMonth();
      const labelX = gridX0 + w * pitch;
      const skipPartialFirstDec = w < 2 && m === 11;
      if (!skipPartialFirstDec && m !== lastMonth && w < numWeeks - 2 && labelX - lastLabelX >= 34) {
        const mName = new Date(`${firstDayInWeek.date}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
        monthLabels.push(`<text x="${labelX.toFixed(1)}" y="66" fill="${t.muted}" font-size="10.5" font-family="${FONT_MONO}">${mName}</text>`);
        lastMonth = m;
        lastLabelX = labelX;
      } else if (!skipPartialFirstDec && m !== lastMonth) {
        lastMonth = m;
      }
    }
    for (let d = 0; d < 7; d++) {
      const entry = cells[w * 7 + d];
      if (!entry) continue;
      const x = (gridX0 + w * pitch).toFixed(1);
      const y = (gridY0 + d * pitch).toFixed(1);
      const baseFill = t.levels[Math.min(4, Math.max(0, entry.level))];
      const stepIdx = eatenAt.get(`${w},${d}`);
      if (entry.level > 0 && typeof stepIdx === "number") {
        // Cell stays lit until snake eats it, then dims to emptySq and pops back at 94%
        const eatT = Math.min(0.88, Math.max(0.02, (stepIdx / totalSteps) * 0.88));
        const afterT = Math.min(0.90, eatT + 0.015).toFixed(3);
        const eatTStr = eatT.toFixed(3);
        squares.push(
          `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="2" fill="${baseFill}"><animate attributeName="fill" values="${baseFill};${baseFill};${t.emptySq};${t.emptySq};${baseFill}" keyTimes="0;${eatTStr};${afterT};0.93;1" dur="${durSec}s" repeatCount="indefinite"/></rect>`
        );
      } else {
        squares.push(`<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="2" fill="${baseFill}"/>`);
      }
    }
  }

  // Build 6-segment animated snake (head + 5 tapering body squares)
  // Pad snake path at end so it holds briefly before looping back
  const snakeSvg = t.snakeColors
    .map((segColor, idx) => {
      const segSize = Math.max(5.2, 9.4 - idx * 0.75);
      const offset = (size - segSize) / 2;
      const xs = [];
      const ys = [];
      for (let s = 0; s < snakePath.length; s++) {
        const pIdx = Math.max(0, s - idx);
        const [sw, sd] = snakePath[pIdx];
        xs.push((gridX0 + sw * pitch + offset).toFixed(1));
        ys.push((gridY0 + sd * pitch + offset).toFixed(1));
      }
      // Hold at end briefly, then loop cleanly
      const lastX = xs[xs.length - 1];
      const lastY = ys[ys.length - 1];
      const holdSteps = Math.max(8, Math.round(xs.length * 0.12));
      for (let k = 0; k < holdSteps; k++) {
        xs.push(lastX);
        ys.push(lastY);
      }
      const rx = idx === 0 ? "2.4" : "1.8";
      return `<rect width="${segSize.toFixed(1)}" height="${segSize.toFixed(1)}" rx="${rx}" fill="${segColor}" x="${xs[0]}" y="${ys[0]}"><animate attributeName="x" values="${xs.join(";")}" dur="${durSec}s" repeatCount="indefinite"/><animate attributeName="y" values="${ys.join(";")}" dur="${durSec}s" repeatCount="indefinite"/></rect>`;
    })
    .join("");

  const s = data.streaks;
  const rangeStr = days.length ? `${fmtMonthYear(days[0].date)} – ${fmtMonthYear(days[days.length - 1].date)}` : "Last 52 weeks";
  const statX = 672;
  const barWidth = Math.round(numWeeks * pitch - 2);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="GitHub Contribution Snake Heatmap and Streak">
  <style>
    @keyframes streakGlow {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.72; }
    }
    .glow { animation: streakGlow 2.4s ease-in-out infinite; }
  </style>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" fill="${t.cardBg}" stroke="${t.border}"/>
  ${renderHeader(t, "streak", "snk · contributions · 52w", rangeStr)}
  <line x1="20" y1="40" x2="${W - 20}" y2="40" stroke="${t.border}" stroke-width="1"/>
  <text x="22" y="${gridY0 + 1 * pitch + 7}" fill="${t.muted}" font-size="10" font-family="${FONT_MONO}">Mon</text>
  <text x="22" y="${gridY0 + 3 * pitch + 7}" fill="${t.muted}" font-size="10" font-family="${FONT_MONO}">Wed</text>
  <text x="22" y="${gridY0 + 5 * pitch + 7}" fill="${t.muted}" font-size="10" font-family="${FONT_MONO}">Fri</text>
  ${monthLabels.join("")}
  ${squares.join("")}
  ${snakeSvg}
  <rect x="${gridX0}" y="164" width="${barWidth}" height="5" rx="2.5" fill="${t.emptySq}"/>
  <rect x="${gridX0}" y="164" width="0" height="5" rx="2.5" fill="${t.accent}">
    <animate attributeName="width" values="0;${barWidth};${barWidth};0" keyTimes="0;0.88;0.94;1" dur="${durSec}s" repeatCount="indefinite"/>
  </rect>
  <text x="${gridX0}" y="186" fill="${t.dim}" font-size="10" font-family="${FONT_MONO}">snake eats contribution squares · resets every ${durSec}s</text>

  <line x1="656" y1="54" x2="656" y2="${H - 20}" stroke="${t.border}" stroke-width="1"/>
  <g>
    <text x="${statX}" y="82" fill="${t.text}" font-size="22" font-weight="800" font-family="${FONT_MONO}">${s.total.toLocaleString("en-US")}</text>
    <text x="${statX}" y="98" fill="${t.muted}" font-size="10.5" font-family="${FONT_MONO}">total contributions</text>

    <text x="${statX}" y="136" fill="${t.accentBright}" font-size="20" font-weight="800" font-family="${FONT_MONO}" class="glow">${s.current} days</text>
    <text x="${statX}" y="152" fill="${t.muted}" font-size="10.5" font-family="${FONT_MONO}">current · ${esc(fmtShortDate(s.currentStart))}–${esc(fmtShortDate(s.currentEnd))}</text>

    <text x="${statX}" y="188" fill="${t.text}" font-size="18" font-weight="700" font-family="${FONT_MONO}">${s.longest} days</text>
    <text x="${statX}" y="204" fill="${t.muted}" font-size="10.5" font-family="${FONT_MONO}">longest · ${esc(fmtShortDate(s.longestStart))}–${esc(fmtShortDate(s.longestEnd))}</text>
  </g>
</svg>`;
}

function buildLeetCodeSvg(data, mode) {
  const t = THEMES[mode];
  const lc = data.leetcode;
  const W = 840;
  const H = 198;

  // Segmented 16-square ring around total solved
  const cx = 86;
  const cy = 118;
  const r = 44;
  const ringSquares = [];
  const totalSegs = 16;
  const litSegs = Math.max(5, Math.min(totalSegs, Math.round((lc.total / 240) * totalSegs)));
  for (let i = 0; i < totalSegs; i++) {
    const angle = ((i / totalSegs) * Math.PI * 2) - Math.PI / 2;
    const sx = cx + Math.cos(angle) * r - 4;
    const sy = cy + Math.sin(angle) * r - 4;
    const deg = ((angle * 180) / Math.PI + 90).toFixed(1);
    const isLit = i < litSegs;
    const fill = isLit ? (i === litSegs - 1 ? t.accentBright : t.accent) : t.emptySq;
    const delay = (i * 0.08).toFixed(2);
    const cls = isLit ? ` class="sq" style="animation-delay:${delay}s"` : "";
    ringSquares.push(
      `<rect x="${sx.toFixed(1)}" y="${sy.toFixed(1)}" width="8" height="8" rx="1.8" transform="rotate(${deg} ${(sx + 4).toFixed(1)} ${(sy + 4).toFixed(1)})" fill="${fill}"${cls}/>`
    );
  }

  // Difficulty horizontal brick bars
  const diffs = [
    { label: "Easy", ...lc.easy, color: t.accent },
    { label: "Medium", ...lc.medium, color: t.accentBright },
    { label: "Hard", ...lc.hard, color: t.waffleColors[3] },
  ];
  const brickMax = 16;
  const diffRows = diffs
    .map((d, idx) => {
      const y = 76 + idx * 40;
      const share = d.solved / Math.max(1, lc.total);
      const filled = Math.max(1, Math.min(brickMax, Math.round(share * brickMax)));
      let rowBricks = "";
      for (let b = 0; b < brickMax; b++) {
        const bx = 176 + b * 14;
        const isLit = b < filled;
        const fill = isLit ? d.color : t.emptySq;
        const delay = (idx * 0.14 + b * 0.05).toFixed(2);
        const cls = isLit ? ` class="sq" style="animation-delay:${delay}s"` : "";
        rowBricks += `<rect x="${bx}" y="${y + 8}" width="11" height="9" rx="2" fill="${fill}"${cls}/>`;
      }
      return `
      <text x="176" y="${y}" fill="${t.text}" font-size="11.5" font-weight="700" font-family="${FONT_MONO}">${d.label}</text>
      <text x="398" y="${y}" text-anchor="end" fill="${t.muted}" font-size="11" font-family="${FONT_MONO}">${d.solved} / ${d.total}</text>
      ${rowBricks}`;
    })
    .join("");

  // 28-week recent LeetCode heatmap on the right (x=444..816)
  const hmCols = 28;
  const maxCol = lc.heatmap.length ? Math.max(...lc.heatmap.map((c) => c.x)) : 51;
  const minCol = maxCol - hmCols + 1;
  const cellMap = new Map(lc.heatmap.map((c) => [`${c.x},${c.y}`, c.op]));
  const hmSquares = [];
  const hmX0 = 444;
  const hmY0 = 74;
  const hmPitch = 13.2;
  const hmSize = 10.2;

  for (let col = 0; col < hmCols; col++) {
    const srcCol = minCol + col;
    for (let row = 0; row < 7; row++) {
      const op = cellMap.get(`${srcCol},${row}`) ?? 0.1;
      const x = (hmX0 + col * hmPitch).toFixed(1);
      const y = (hmY0 + row * hmPitch).toFixed(1);
      let lvl = 0;
      if (op > 0.85) lvl = 4;
      else if (op > 0.65) lvl = 3;
      else if (op > 0.35) lvl = 2;
      else if (op > 0.18) lvl = 1;
      const fill = t.levels[lvl];
      const delay = ((col * 0.04 + row * 0.03)).toFixed(2);
      const cls = lvl > 0 ? ` class="sq" style="animation-delay:${delay}s"` : "";
      hmSquares.push(`<rect x="${x}" y="${y}" width="${hmSize}" height="${hmSize}" rx="2" fill="${fill}"${cls}/>`);
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="LeetCode DSA Progress — ${lc.total} solved">
  <style>
    @keyframes lcPop {
      0%, 58% { opacity: 1; transform: scale(1); }
      68%, 74% { opacity: 0.25; transform: scale(0.74); }
      86% { opacity: 1; transform: scale(1.08); }
      92%, 100% { opacity: 1; transform: scale(1); }
    }
    .sq {
      transform-box: fill-box;
      transform-origin: center;
      animation: lcPop 8.5s ease-in-out infinite both;
    }
  </style>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" fill="${t.cardBg}" stroke="${t.border}"/>
  ${renderHeader(t, "leetcode", `dsa · ${lc.username}`, `Rank ${lc.rank}`)}
  <line x1="20" y1="40" x2="${W - 20}" y2="40" stroke="${t.border}" stroke-width="1"/>
  ${ringSquares.join("")}
  <text x="${cx}" y="${cy + 4}" text-anchor="middle" fill="${t.text}" font-size="24" font-weight="800" font-family="${FONT_MONO}">${lc.total}</text>
  <text x="${cx}" y="${cy + 20}" text-anchor="middle" fill="${t.muted}" font-size="10.5" font-family="${FONT_MONO}">solved</text>
  ${diffRows}
  <line x1="422" y1="54" x2="422" y2="${H - 20}" stroke="${t.border}" stroke-width="1"/>
  <text x="${hmX0}" y="63" fill="${t.muted}" font-size="10.5" font-family="${FONT_MONO}">recent 28w submissions</text>
  ${hmSquares.join("")}
</svg>`;
}

function buildProjectsSvg(data, mode) {
  const t = THEMES[mode];
  const W = 840;
  const H = 304;

  const cards = data.projects
    .map((p, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 22 + col * 404;
      const y = 56 + row * 116;
      const cw = 392;
      const ch = 104;
      const delay = (idx * 0.16).toFixed(2);
      const lines = wrapLines(p.desc, 48, 2);

      const sqAccent = `
      <rect x="${x + cw - 34}" y="${y + 14}" width="6" height="6" rx="1.2" fill="${t.levels[2]}" class="dot" style="animation-delay:${(idx * 0.2).toFixed(2)}s"/>
      <rect x="${x + cw - 25}" y="${y + 14}" width="6" height="6" rx="1.2" fill="${t.levels[3]}" class="dot" style="animation-delay:${(idx * 0.2 + 0.25).toFixed(2)}s"/>
      <rect x="${x + cw - 16}" y="${y + 14}" width="6" height="6" rx="1.2" fill="${t.accent}" class="dot" style="animation-delay:${(idx * 0.2 + 0.5).toFixed(2)}s"/>`;

      return `
  <g class="pcard" style="animation-delay:${delay}s">
    <rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="9" fill="${t.subCardBg}" stroke="${t.subBorder}"/>
    <rect x="${x + 14}" y="${y + 15}" width="10" height="10" rx="2" fill="${t.accent}"/>
    <text x="${x + 30}" y="${y + 24}" fill="${t.text}" font-size="13.5" font-weight="700" font-family="${FONT_MONO}">${esc(p.name)}</text>
    <rect x="${x + 30 + p.name.length * 8.4 + 10}" y="${y + 12}" width="46" height="16" rx="4" fill="${t.pillBg}" stroke="${t.subBorder}"/>
    <text x="${x + 30 + p.name.length * 8.4 + 33}" y="${y + 23.5}" text-anchor="middle" fill="${t.muted}" font-size="9.5" font-family="${FONT_MONO}">Public</text>
    ${sqAccent}
    <text x="${x + 14}" y="${y + 47}" fill="${t.muted}" font-size="11.5" font-family="${FONT_MONO}">${esc(lines[0] || "")}</text>
    <text x="${x + 14}" y="${y + 63}" fill="${t.muted}" font-size="11.5" font-family="${FONT_MONO}">${esc(lines[1] || "")}</text>
    <circle cx="${x + 19}" cy="${y + 84}" r="4" fill="${t.accent}"/>
    <text x="${x + 29}" y="${y + 88}" fill="${t.text}" font-size="11" font-weight="600" font-family="${FONT_MONO}">${esc(p.lang)}</text>
    <text x="${x + 116}" y="${y + 88}" fill="${t.dim}" font-size="11" font-family="${FONT_MONO}">${esc(p.tags.join(" · "))}</text>
    <text x="${x + cw - 14}" y="${y + 88}" text-anchor="end" fill="${t.muted}" font-size="11" font-family="${FONT_MONO}">★ ${p.stars}</text>
  </g>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Pinned Projects">
  <style>
    @keyframes cardBuild {
      0%, 58% { opacity: 1; transform: translateY(0); }
      68%, 74% { opacity: 0.85; transform: translateY(3px); }
      90%, 100% { opacity: 1; transform: translateY(0); }
    }
    @keyframes dotPulse {
      0%, 100% { opacity: 0.3; transform: scale(0.75); }
      50% { opacity: 1; transform: scale(1.2); }
    }
    .pcard { animation: cardBuild 8.5s ease-in-out infinite both; }
    .dot {
      transform-box: fill-box;
      transform-origin: center;
      animation: dotPulse 1.5s ease-in-out infinite;
    }
  </style>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" fill="${t.cardBg}" stroke="${t.border}"/>
  ${renderHeader(t, "projects", "gh repo list --pinned", "4 pinned")}
  <line x1="20" y1="40" x2="${W - 20}" y2="40" stroke="${t.border}" stroke-width="1"/>
  ${cards}
</svg>`;
}

function buildSocialBadgeSvg(label, iconPath, mode) {
  const t = THEMES[mode];
  const w = Math.max(100, 44 + label.length * 7.8);
  const h = 28;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="6" fill="${t.cardBg}" stroke="${t.border}"/>
  <svg x="10" y="6.5" width="15" height="15" viewBox="0 0 24 24">${iconPath(t)}</svg>
  <text x="32" y="18" fill="${t.text}" font-size="11.5" font-weight="600" font-family="${FONT_MONO}">${esc(label)}</text>
</svg>`;
}

function buildFooterSvg(mode) {
  const t = THEMES[mode];
  const W = 840;
  const H = 68;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="git push origin main">
  <style>
    @keyframes blinkSq {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0; }
    }
    @keyframes outFade {
      0%, 58% { opacity: 1; }
      68%, 74% { opacity: 0.45; }
      88%, 100% { opacity: 1; }
    }
    .cursor { animation: blinkSq 0.9s step-end infinite; }
    .out { animation: outFade 8s ease-in-out infinite; }
  </style>
  <defs>
    <clipPath id="cmdType">
      <rect x="38" y="12" width="172" height="24">
        <animate attributeName="width" values="172;172;0;172" keyTimes="0;0.62;0.70;0.88" dur="8s" repeatCount="indefinite"/>
      </rect>
    </clipPath>
  </defs>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" fill="${t.cardBg}" stroke="${t.border}"/>
  <text x="24" y="29" fill="${t.accent}" font-size="13.5" font-weight="700" font-family="${FONT_MONO}">$</text>
  <g clip-path="url(#cmdType)">
    <text x="39" y="29" fill="${t.text}" font-size="13.5" font-weight="600" font-family="${FONT_MONO}">git push origin main</text>
  </g>
  <rect x="210" y="18" width="8" height="13" rx="1.5" fill="${t.accent}" class="cursor">
    <animate attributeName="x" values="210;210;42;210" keyTimes="0;0.62;0.70;0.88" dur="8s" repeatCount="indefinite"/>
  </rect>
  <text x="24" y="50" fill="${t.muted}" font-size="11.5" font-family="${FONT_MONO}" class="out">To github.com:${USERNAME}/${USERNAME}.git · main -&gt; main · built with contribution squares</text>
</svg>`;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const data = await gatherGitHubData();

  const socialIcons = {
    linkedin: (t) => `<path fill="${t.accent}" d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/>`,
    leetcode: (t) => `<path fill="${t.accent}" d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z"/>`,
    portfolio: (t) => `<path fill="none" stroke="${t.accent}" stroke-width="2" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-9 10h18M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>`,
    gmail: (t) => `<path fill="${t.accent}" d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4.2-8 5-8-5V6l8 5 8-5v2.2z"/>`,
  };

  const outputs = {
    "hero-dark.svg": buildHeroSvg(data, "dark"),
    "hero-light.svg": buildHeroSvg(data, "light"),
    "about-dark.svg": buildAboutSvg(data, "dark"),
    "about-light.svg": buildAboutSvg(data, "light"),
    "stack-dark.svg": buildStackSvg("dark"),
    "stack-light.svg": buildStackSvg("light"),
    "stats-languages-dark.svg": buildStatsAndLanguagesSvg(data, "dark"),
    "stats-languages-light.svg": buildStatsAndLanguagesSvg(data, "light"),
    "streak-dark.svg": buildStreakSvg(data, "dark"),
    "streak-light.svg": buildStreakSvg(data, "light"),
    "leetcode-dark.svg": buildLeetCodeSvg(data, "dark"),
    "leetcode-light.svg": buildLeetCodeSvg(data, "light"),
    "projects-dark.svg": buildProjectsSvg(data, "dark"),
    "projects-light.svg": buildProjectsSvg(data, "light"),
    "social-linkedin-dark.svg": buildSocialBadgeSvg("LinkedIn", socialIcons.linkedin, "dark"),
    "social-linkedin-light.svg": buildSocialBadgeSvg("LinkedIn", socialIcons.linkedin, "light"),
    "social-leetcode-dark.svg": buildSocialBadgeSvg("LeetCode", socialIcons.leetcode, "dark"),
    "social-leetcode-light.svg": buildSocialBadgeSvg("LeetCode", socialIcons.leetcode, "light"),
    "social-portfolio-dark.svg": buildSocialBadgeSvg("Portfolio", socialIcons.portfolio, "dark"),
    "social-portfolio-light.svg": buildSocialBadgeSvg("Portfolio", socialIcons.portfolio, "light"),
    "social-gmail-dark.svg": buildSocialBadgeSvg("Email", socialIcons.gmail, "dark"),
    "social-gmail-light.svg": buildSocialBadgeSvg("Email", socialIcons.gmail, "light"),
    "footer-dark.svg": buildFooterSvg("dark"),
    "footer-light.svg": buildFooterSvg("light"),
  };

  for (const [name, svg] of Object.entries(outputs)) {
    fs.writeFileSync(path.join(OUT_DIR, name), svg, "utf8");
  }

  console.log(`Generated ${Object.keys(outputs).length} SVG cards in ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
