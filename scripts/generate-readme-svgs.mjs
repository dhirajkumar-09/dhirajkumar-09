import fs from "node:fs";
import path from "node:path";

const USERNAME = "dhirajkumar-09";
const LEETCODE_USERNAME = "dhirajku0023";
const OUT_DIR = path.resolve("assets/cards");
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";

const THEMES = {
  dark: {
    cardBg: "#060916",
    nebulaTop: "#190f38",
    nebulaBot: "#081c2e",
    subCardBg: "#0b1124",
    tileBg: "#111830",
    shadowBg: "#02040a",
    border: "#1d2845",
    subBorder: "#243154",
    accentBorder: "#6d28d9",
    cyanBorder: "#0891b2",
    text: "#f1f5f9",
    muted: "#94a3b8",
    dim: "#64748b",
    emptySq: "#11192e",
    levels: ["#11192e", "#311b6b", "#5b21b6", "#0284c7", "#22d3ee"],
    barColors: ["#4c1d95", "#5b21b6", "#6d28d9", "#7c3aed", "#6366f1", "#0284c7", "#06b6d4", "#22d3ee"],
    waffleColors: ["#22d3ee", "#8b5cf6", "#38bdf8", "#a855f7", "#e2e8f0", "#64748b"],
    snakeColors: ["#ffffff", "#22d3ee", "#38bdf8", "#8b5cf6", "#6d28d9", "#3b0764"],
    accent: "#8b5cf6",
    accentBright: "#22d3ee",
    violetSoft: "#a855f7",
    emerald: "#10b981",
    accentDepth: "#2e1065",
    pillBg: "#0f172d",
    monoInvert: "#f8fafc",
  },
  light: {
    cardBg: "#ffffff",
    nebulaTop: "#f3e8ff",
    nebulaBot: "#ecfeff",
    subCardBg: "#f8fafc",
    tileBg: "#f1f5f9",
    shadowBg: "#e2e8f0",
    border: "#dbe3ef",
    subBorder: "#e2e8f0",
    accentBorder: "#a78bfa",
    cyanBorder: "#22d3ee",
    text: "#0f172a",
    muted: "#475569",
    dim: "#64748b",
    emptySq: "#eef2f7",
    levels: ["#eef2f7", "#ddd6fe", "#a78bfa", "#38bdf8", "#0284c7"],
    barColors: ["#ede9fe", "#ddd6fe", "#c4b5fd", "#a78bfa", "#7c3aed", "#38bdf8", "#0ea5e9", "#0284c7"],
    waffleColors: ["#0284c7", "#7c3aed", "#0ea5e9", "#9333ea", "#0f172a", "#64748b"],
    snakeColors: ["#0f172a", "#0891b2", "#38bdf8", "#7c3aed", "#a78bfa", "#ddd6fe"],
    accent: "#7c3aed",
    accentBright: "#0891b2",
    violetSoft: "#9333ea",
    emerald: "#059669",
    accentDepth: "#ddd6fe",
    pillBg: "#f1f5f9",
    monoInvert: "#0f172a",
  },
};

const FONT_MONO = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
const FONT_SANS = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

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

// ---------- Shared Cosmic SVG Chrome Helpers ----------
function cosmicDefs(t, extraDefs = "") {
  return `
  <defs>
    <linearGradient id="accentGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${t.accent}"/>
      <stop offset="100%" stop-color="${t.accentBright}"/>
    </linearGradient>
    <linearGradient id="vertGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${t.accentBright}"/>
      <stop offset="100%" stop-color="${t.accent}"/>
    </linearGradient>
    <linearGradient id="cardSheen" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.nebulaTop}" stop-opacity="0.72"/>
      <stop offset="48%" stop-color="${t.cardBg}" stop-opacity="1"/>
      <stop offset="100%" stop-color="${t.nebulaBot}" stop-opacity="0.65"/>
    </linearGradient>
    <radialGradient id="orbGlow" cx="42%" cy="38%" r="58%">
      <stop offset="0%" stop-color="${t.accentBright}" stop-opacity="0.92"/>
      <stop offset="55%" stop-color="${t.accent}" stop-opacity="0.58"/>
      <stop offset="100%" stop-color="${t.accentDepth}" stop-opacity="0.1"/>
    </radialGradient>
    ${extraDefs}
  </defs>`;
}

function renderTwinkleStars(t, W, H, xOff = 0, count = 10) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    // Spread deterministically near edges/corners to avoid blocking crisp card copy
    const px = xOff + 16 + ((i * 197 + 41) % Math.max(40, W - 32));
    const py = 14 + ((i * 89 + 23) % Math.max(20, H - 28));
    const r = i % 3 === 0 ? 1.5 : 1.05;
    const col = i % 2 === 0 ? t.accentBright : t.violetSoft;
    const dur = (2.6 + (i % 4) * 0.7).toFixed(1);
    const dly = (i * 0.35).toFixed(2);
    stars.push(
      `<circle cx="${px}" cy="${py}" r="${r}" fill="${col}" opacity="0.2"><animate attributeName="opacity" values="0.12;0.75;0.12" dur="${dur}s" begin="${dly}s" repeatCount="indefinite"/></circle>`
    );
  }
  return stars.join("");
}

function renderCosmicFrame(t, W, H, { rx = 12, xOff = 0, stars = 10 } = {}) {
  const beamW = Math.min(240, Math.round(W * 0.34));
  return `
  <rect x="${xOff + 0.5}" y="0.5" width="${W - 1}" height="${H - 1}" rx="${rx}" fill="url(#cardSheen)" stroke="${t.border}"/>
  <rect x="${xOff + 20}" y="0" width="${beamW}" height="2" rx="1" fill="url(#accentGrad)" opacity="0.88">
    <animate attributeName="x" values="${xOff + 20};${xOff + W - beamW - 20};${xOff + 20}" dur="9s" repeatCount="indefinite"/>
    <animate attributeName="opacity" values="0.45;0.95;0.45" dur="4.5s" repeatCount="indefinite"/>
  </rect>
  ${renderTwinkleStars(t, W, H, xOff, stars)}`;
}

// ---------- 3D Math Helpers for True Perspective SVG Projections ----------
function project3D([x, y, z], ax, ay, az, cx, cy, scale) {
  const y1 = y * Math.cos(ax) - z * Math.sin(ax);
  const z1 = y * Math.sin(ax) + z * Math.cos(ax);
  const x2 = x * Math.cos(ay) + z1 * Math.sin(ay);
  const z2 = -x * Math.sin(ay) + z1 * Math.cos(ay);
  const x3 = x2 * Math.cos(az) - y1 * Math.sin(az);
  const y3 = x2 * Math.sin(az) + y1 * Math.cos(az);
  const dist = 4.0 / (4.0 - z2);
  return [cx + x3 * scale * dist, cy + y3 * scale * dist, z2, dist];
}

function build3DOrbitalPortalMarkup(t, boxX, boxY, boxSize) {
  const cx = boxX + boxSize / 2;
  const cy = boxY + boxSize / 2;
  const N = 36;
  const dur = "8.5s";

  // Subtle cosmic star matrix + corner beacons
  const bgGrid = [];
  const gN = 12;
  const gPitch = 17;
  const gCell = 13;
  const gX0 = boxX + 10;
  const gY0 = boxY + 10;
  for (let r = 0; r < gN; r++) {
    for (let c = 0; c < gN; c++) {
      const dly = (((r * 3 + c * 5) % 14) * 0.25).toFixed(2);
      bgGrid.push(
        `<rect x="${gX0 + c * gPitch}" y="${gY0 + r * gPitch}" width="${gCell}" height="${gCell}" rx="2.5" fill="${t.emptySq}" class="bgSq" style="animation-delay:${dly}s"/>`
      );
    }
  }

  const corners = [
    [boxX + 10, boxY + 10, t.accentBright],
    [boxX + boxSize - 18, boxY + 10, t.accent],
    [boxX + 10, boxY + boxSize - 18, t.accent],
    [boxX + boxSize - 18, boxY + boxSize - 18, t.accentBright],
  ]
    .map(([x, y, col], i) => `<rect x="${x}" y="${y}" width="8" height="8" rx="2" fill="${col}" class="live" style="animation-delay:${(i * 0.35).toFixed(2)}s"/>`)
    .join("");

  const circles = [
    { color: t.accentBright, width: 1.5, opacity: "0.82" },
    { color: t.accent, width: 1.25, opacity: "0.62" },
    { color: t.violetSoft, width: 1.1, opacity: "0.45" },
    { color: t.accentBright, width: 1.05, opacity: "0.38" },
  ];
  const circlePts = circles.map(() => []);

  const M = 26;
  const spherePts = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < M; i++) {
    const y = 1 - (i / (M - 1)) * 2;
    const rad = Math.sqrt(Math.max(0, 1 - y * y));
    const th = goldenAngle * i;
    spherePts.push([Math.cos(th) * rad * 1.16, y * 1.16, Math.sin(th) * rad * 1.16]);
  }
  const dotsAnim = spherePts.map(() => ({ x: [], y: [], s: [], op: [] }));

  const satRingPts = [];
  const sat1 = { x: [], y: [], s: [] };
  const sat2 = { x: [], y: [], s: [] };

  for (let f = 0; f <= N; f++) {
    const a = (f / N) * Math.PI * 2;

    circles.forEach((_, ci) => {
      const segs = 28;
      const pts = [];
      for (let k = 0; k < segs; k++) {
        const th = (k / segs) * Math.PI * 2;
        const base =
          ci === 0
            ? [1.16 * Math.cos(th), 0, 1.16 * Math.sin(th)]
            : ci === 1
              ? [1.16 * Math.cos(th), 1.16 * Math.sin(th), 0]
              : [
                  1.16 * Math.cos(th) * Math.cos((ci - 1) * (Math.PI / 3)),
                  1.16 * Math.sin(th),
                  1.16 * Math.cos(th) * Math.sin((ci - 1) * (Math.PI / 3)),
                ];
        const [bx, by] = project3D(base, 0.42, a, 0.16, cx, cy, 50);
        pts.push(`${bx.toFixed(1)},${by.toFixed(1)}`);
      }
      circlePts[ci].push(pts.join(" "));
    });

    spherePts.forEach((pt, pi) => {
      const [sx, sy, sz, sd] = project3D(pt, 0.34, a, 0.18, cx, cy, 48);
      const size = Math.max(2.6, 5.0 * sd * (0.55 + 0.45 * ((sz + 1.2) / 2.4)));
      dotsAnim[pi].x.push((sx - size / 2).toFixed(1));
      dotsAnim[pi].y.push((sy - size / 2).toFixed(1));
      dotsAnim[pi].s.push(size.toFixed(1));
      dotsAnim[pi].op.push((0.25 + 0.75 * ((sz + 1.2) / 2.4)).toFixed(2));
    });

    const oPts = [];
    for (let k = 0; k < 28; k++) {
      const th = (k / 28) * Math.PI * 2;
      const [ox, oy] = project3D([1.62 * Math.cos(th), 0, 1.62 * Math.sin(th)], 0.55, a * 0.5, -0.42, cx, cy, 48);
      oPts.push(`${ox.toFixed(1)},${oy.toFixed(1)}`);
    }
    satRingPts.push(oPts.join(" "));

    const [s1x, s1y, , s1d] = project3D([1.62 * Math.cos(-a * 2), 0, 1.62 * Math.sin(-a * 2)], 0.55, a * 0.5, -0.42, cx, cy, 48);
    const [s2x, s2y, , s2d] = project3D([1.62 * Math.cos(-a * 2 + Math.PI), 0, 1.62 * Math.sin(-a * 2 + Math.PI)], 0.55, a * 0.5, -0.42, cx, cy, 48);
    sat1.x.push((s1x - 3 * s1d).toFixed(1));
    sat1.y.push((s1y - 3 * s1d).toFixed(1));
    sat1.s.push((5.6 * s1d).toFixed(1));
    sat2.x.push((s2x - 3 * s2d).toFixed(1));
    sat2.y.push((s2y - 3 * s2d).toFixed(1));
    sat2.s.push((5.6 * s2d).toFixed(1));
  }

  // Radiant planet core + pulsing aura matching portfolio universe aesthetic
  const coreGlow = `
  <circle cx="${cx}" cy="${cy}" r="30" fill="${t.accent}" fill-opacity="0.14">
    <animate attributeName="r" values="28;34;28" dur="4s" repeatCount="indefinite"/>
  </circle>
  <circle cx="${cx}" cy="${cy}" r="18" fill="url(#orbGlow)"/>
  <text x="${cx}" y="${cy + 4.5}" text-anchor="middle" fill="${t.monoInvert}" font-size="13" font-weight="800" font-family="${FONT_MONO}">&lt;/&gt;</text>`;

  // Floating portfolio-inspired code tokens inside the orbital portal
  const floatTokens = `
  <g>
    <animateTransform attributeName="transform" type="translate" values="0,0;0,-4;0,0" dur="3.8s" repeatCount="indefinite"/>
    <rect x="${boxX + 18}" y="${boxY + 34}" width="28" height="16" rx="4" fill="${t.pillBg}" stroke="${t.cyanBorder}" stroke-opacity="0.8"/>
    <text x="${boxX + 32}" y="${boxY + 45}" text-anchor="middle" fill="${t.accentBright}" font-size="9" font-weight="700" font-family="${FONT_MONO}">{ }</text>
  </g>
  <g>
    <animateTransform attributeName="transform" type="translate" values="0,0;0,4;0,0" dur="4.2s" repeatCount="indefinite"/>
    <rect x="${boxX + boxSize - 46}" y="${boxY + boxSize - 48}" width="28" height="16" rx="4" fill="${t.pillBg}" stroke="${t.accentBorder}" stroke-opacity="0.8"/>
    <text x="${boxX + boxSize - 32}" y="${boxY + boxSize - 37}" text-anchor="middle" fill="${t.violetSoft}" font-size="9" font-weight="700" font-family="${FONT_MONO}">=&gt;</text>
  </g>`;

  const circlesMarkup = circles
    .map(
      (c, ci) =>
        `<polygon points="${circlePts[ci][0]}" fill="none" stroke="${c.color}" stroke-width="${c.width}" stroke-opacity="${c.opacity}">` +
        `<animate attributeName="points" values="${circlePts[ci].join(";")}" dur="${dur}" repeatCount="indefinite"/></polygon>`
    )
    .join("");

  const dotsMarkup = dotsAnim
    .map(
      (d, pi) =>
        `<rect x="${d.x[0]}" y="${d.y[0]}" width="${d.s[0]}" height="${d.s[0]}" rx="1.4" fill="${pi % 3 === 0 ? t.monoInvert : pi % 2 === 0 ? t.accentBright : t.violetSoft}" fill-opacity="${d.op[0]}">` +
        `<animate attributeName="x" values="${d.x.join(";")}" dur="${dur}" repeatCount="indefinite"/>` +
        `<animate attributeName="y" values="${d.y.join(";")}" dur="${dur}" repeatCount="indefinite"/>` +
        `<animate attributeName="width" values="${d.s.join(";")}" dur="${dur}" repeatCount="indefinite"/>` +
        `<animate attributeName="height" values="${d.s.join(";")}" dur="${dur}" repeatCount="indefinite"/>` +
        `<animate attributeName="fill-opacity" values="${d.op.join(";")}" dur="${dur}" repeatCount="indefinite"/>` +
        `</rect>`
    )
    .join("");

  const satRingMarkup =
    `<polygon points="${satRingPts[0]}" fill="none" stroke="url(#accentGrad)" stroke-width="1.35" stroke-opacity="0.72" stroke-dasharray="4 4">` +
    `<animate attributeName="points" values="${satRingPts.join(";")}" dur="${dur}" repeatCount="indefinite"/></polygon>`;

  const satsMarkup = [
    { d: sat1, col: t.accentBright },
    { d: sat2, col: t.emerald },
  ]
    .map(
      ({ d, col }) =>
        `<rect x="${d.x[0]}" y="${d.y[0]}" width="${d.s[0]}" height="${d.s[0]}" rx="2" fill="${col}">` +
        `<animate attributeName="x" values="${d.x.join(";")}" dur="${dur}" repeatCount="indefinite"/>` +
        `<animate attributeName="y" values="${d.y.join(";")}" dur="${dur}" repeatCount="indefinite"/>` +
        `</rect>`
    )
    .join("");

  return `
  ${bgGrid.join("")}
  ${corners}
  ${coreGlow}
  ${circlesMarkup}
  ${dotsMarkup}
  ${satRingMarkup}
  ${satsMarkup}
  ${floatTokens}`;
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
  let user = { public_repos: 32 };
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

  let commits = 832;
  let prs = 50;
  let mergedPRs = 28;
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
          mergedPRs: pullRequests(states: MERGED) { totalCount }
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
      mergedPRs = u.mergedPRs?.totalCount ?? mergedPRs;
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
      const [prSearch, mergedSearch, issueSearch] = await Promise.all([
        fetchJson(`https://api.github.com/search/issues?q=author:${USERNAME}+type:pr`),
        fetchJson(`https://api.github.com/search/issues?q=author:${USERNAME}+type:pr+is:merged`),
        fetchJson(`https://api.github.com/search/issues?q=author:${USERNAME}+type:issue`),
      ]);
      if (typeof prSearch.total_count === "number") prs = prSearch.total_count;
      if (typeof mergedSearch.total_count === "number") mergedPRs = mergedSearch.total_count;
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
  if (mergedPRs > prs) prs = mergedPRs;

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
    stats: {
      commits,
      prs,
      mergedPRs,
      issues,
      stars: totalStars,
      repos: user.public_repos,
    },
    languages: languages.length
      ? languages
      : [
          { name: "JavaScript", pct: 57.7 },
          { name: "Python", pct: 17.3 },
          { name: "TypeScript", pct: 13.7 },
          { name: "HTML/CSS", pct: 5.8 },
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

function renderHeader(t, title, subtitle = "", rightBadge = "") {
  return `
  <rect x="20" y="18" width="9" height="9" rx="2.2" fill="url(#accentGrad)"/>
  <text x="36" y="26.5" fill="${t.text}" font-size="13" font-weight="700" font-family="${FONT_MONO}">${esc(title)}</text>
  ${subtitle ? `<text x="${36 + title.length * 8.2 + 12}" y="26.5" fill="${t.muted}" font-size="11.5" font-family="${FONT_MONO}">${esc(subtitle)}</text>` : ""}
  ${rightBadge ? `<text x="818" y="26.5" text-anchor="end" fill="${t.muted}" font-size="11.5" font-family="${FONT_MONO}">${esc(rightBadge)}</text>` : ""}`;
}

function buildHeroSvg(data, mode) {
  const t = THEMES[mode];
  const W = 840;
  const H = 268;
  const boxX = 20;
  const boxY = 20;
  const boxSize = 228;

  // 3D Extruded pixel banner "DHIRAJ" with Cosmic Violet -> Neon Cyan shimmer
  const letters = ["D", "H", "I", "R", "A", "J"];
  const nX0 = 280;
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
        const delay = (c * 0.038 + r * 0.032).toFixed(2);
        const ratio = c / bgCols;
        const shade = ratio > 0.62 ? t.accentBright : ratio > 0.32 ? ((c + r) % 2 === 0 ? t.accentBright : t.accent) : t.accent;
        nameSquares.push(
          `<rect x="${x + 2.2}" y="${y + 2.5}" width="${nCell}" height="${nCell}" rx="2" fill="${t.accentDepth}"/>` +
          `<rect x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="2" fill="${shade}" class="n3d" style="animation-delay:${delay}s"/>`
        );
      } else {
        const bgDelay = (((c * 5 + r * 3) % 16) * 0.25).toFixed(2);
        nameSquares.push(
          `<rect x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="2" fill="${t.emptySq}" class="bgSq" style="animation-delay:${bgDelay}s"/>`
        );
      }
    }
  }

  const extraDefs = `
    <clipPath id="subReveal">
      <rect x="${nX0 + 13}" y="168" width="520" height="26">
        <animate attributeName="width" values="520;520;0;520" keyTimes="0;0.64;0.72;0.88" dur="7.5s" repeatCount="indefinite"/>
      </rect>
    </clipPath>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Dhiraj Kumar — Cosmic 3D Orbital Hero">
  <style>
    @keyframes lift3D {
      0%, 54% { transform: translate(0, 0) scale(1); opacity: 1; }
      66%, 72% { transform: translate(2px, 2px) scale(0.84); opacity: 0.35; }
      84% { transform: translate(-2px, -3px) scale(1.06); opacity: 1; }
      92%, 100% { transform: translate(0, 0) scale(1); opacity: 1; }
    }
    @keyframes shimmerBg {
      0%, 100% { opacity: 0.45; }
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
    .n3d {
      transform-box: fill-box;
      transform-origin: center;
      animation: lift3D 7.5s ease-in-out infinite both;
    }
    .bgSq { animation: shimmerBg 3.8s ease-in-out infinite; }
    .live {
      transform-box: fill-box;
      transform-origin: center;
      animation: pulseDot 1.6s ease-in-out infinite;
    }
    .cur { animation: cursorBlink 1s step-end infinite; }
  </style>
  ${cosmicDefs(t, extraDefs)}
  ${renderCosmicFrame(t, W, H, { stars: 16 })}
  <rect x="${boxX}" y="${boxY}" width="${boxSize}" height="${boxSize}" rx="10" fill="${t.subCardBg}" stroke="${t.subBorder}"/>
  ${build3DOrbitalPortalMarkup(t, boxX, boxY, boxSize)}
  ${nameSquares.join("\n  ")}
  <rect x="${nX0 + 13}" y="160" width="500" height="1.5" rx="0.75" fill="url(#accentGrad)" opacity="0.65"/>
  <g>
    <g clip-path="url(#subReveal)">
      <text x="${nX0 + 13}" y="185" fill="${t.text}" font-size="14.5" font-weight="700" font-family="${FONT_MONO}">Dhiraj Kumar · CSE (IoT) · Full-Stack &amp; AI Developer</text>
    </g>
    <rect x="${nX0 + 13}" y="205" width="9" height="9" rx="4.5" fill="${t.emerald}" class="live"/>
    <text x="${nX0 + 30}" y="213.5" fill="${t.muted}" font-size="12.5" font-family="${FONT_MONO}">Patna, India · Building software &amp; solving DSA daily</text>
    <rect x="${nX0 + 424}" y="203" width="7" height="12" rx="1.5" fill="${t.accentBright}" class="cur"/>
    <rect x="${nX0 + 13}" y="229" width="152" height="22" rx="6" fill="${t.pillBg}" stroke="${t.cyanBorder}"/>
    <circle cx="${nX0 + 25}" cy="240" r="3" fill="${t.emerald}" class="live"/>
    <text x="${nX0 + 95}" y="243.5" text-anchor="middle" fill="${t.accentBright}" font-size="10.2" font-weight="700" font-family="${FONT_MONO}">OPEN TO COLLABORATE</text>
    <rect x="${nX0 + 173}" y="229" width="128" height="22" rx="6" fill="${t.pillBg}" stroke="url(#accentGrad)"/>
    <text x="${nX0 + 237}" y="243.5" text-anchor="middle" fill="${t.text}" font-size="10.2" font-weight="700" font-family="${FONT_MONO}">${data.stats.mergedPRs} MERGED PRs</text>
    <rect x="${nX0 + 309}" y="229" width="174" height="22" rx="6" fill="${t.pillBg}" stroke="${t.subBorder}"/>
    <text x="${nX0 + 396}" y="243.5" text-anchor="middle" fill="${t.muted}" font-size="10.2" font-family="${FONT_MONO}">${data.leetcode.total}+ LC · ${data.streaks.current}D STREAK</text>
  </g>
</svg>`;
}

function buildAboutSvg(data, mode) {
  const t = THEMES[mode];
  const W = 840;
  const H = 250;

  const bento = [
    {
      tag: "NOW BUILDING",
      title: "EduForge & Stadium",
      sub: "AI roadmaps & real-time dashboards",
      icon: `<path fill="${t.accentBright}" d="M7 1.5l1.6 3.9 3.9 1.6-3.9 1.6L7 12.5 5.4 8.6 1.5 7l3.9-1.6L7 1.5z"/>`,
      bar: t.accentBright,
      dot: t.emerald,
    },
    {
      tag: "DSA & LOGIC",
      title: `${data.leetcode.total}+ LeetCode Solved`,
      sub: `${data.streaks.current}d streak · Python & Java`,
      icon: `<path fill="${t.accent}" d="M2.5 3h9v3a4.5 4.5 0 0 1-9 0V3zm2 7.8h5v1.7h-5v-1.7z"/>`,
      bar: t.accent,
      dot: t.accentBright,
    },
    {
      tag: "ARCHITECTURE",
      title: "React · TS · Python",
      sub: "Tailwind, Firebase & Gemini AI APIs",
      icon: `<path fill="${t.violetSoft}" d="M7 1.5L13 4.8 7 8 1 4.8 7 1.5zm0 8l5.2-2.8 0.8 0.5L7 10.6 1 7.2l0.8-0.5L7 9.5zm0 2.6l5.2-2.8 0.8 0.5L7 13.2 1 9.8l0.8-0.5L7 12.1z"/>`,
      bar: t.violetSoft,
      dot: t.accent,
    },
    {
      tag: "NEXT HORIZON",
      title: "Product Engineering",
      sub: "Open to SWE & AI builder roles",
      icon: `<circle cx="7" cy="7" r="5" fill="none" stroke="${t.accentBright}" stroke-width="1.5"/><circle cx="7" cy="7" r="2" fill="${t.accentBright}"/>`,
      bar: "url(#vertGrad)",
      dot: t.accentBright,
    },
  ];

  const bentoSvg = bento
    .map((b, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 414 + col * 204;
      const y = 56 + row * 90;
      const bw = 194;
      const bh = 80;
      const delay = (idx * 0.25).toFixed(2);
      return `
  <rect x="${x + 2.5}" y="${y + 3.5}" width="${bw}" height="${bh}" rx="9" fill="${t.shadowBg}"/>
  <g class="bento" style="animation-delay:${delay}s">
    <rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="9" fill="${t.subCardBg}" stroke="${t.subBorder}" class="bBorder" style="animation-delay:${delay}s"/>
    <rect x="${x}" y="${y + 12}" width="3.5" height="${bh - 24}" rx="1.8" fill="${b.bar}"/>
    <g transform="translate(${x + 14}, ${y + 12})">${b.icon}</g>
    <text x="${x + 33}" y="${y + 22.5}" fill="${idx % 2 === 0 ? t.accentBright : t.violetSoft}" font-size="9.5" font-weight="700" letter-spacing="0.8" font-family="${FONT_MONO}">${esc(b.tag)}</text>
    <circle cx="${x + bw - 15}" cy="${y + 17}" r="3" fill="${b.dot}" class="sqDot" style="animation-delay:${delay}s"/>
    <text x="${x + 14}" y="${y + 45}" fill="${t.text}" font-size="13.5" font-weight="700" font-family="${FONT_SANS}">${esc(b.title)}</text>
    <text x="${x + 14}" y="${y + 64}" fill="${t.muted}" font-size="10.8" font-family="${FONT_SANS}">${esc(b.sub)}</text>
  </g>`;
    })
    .join("");

  const pillars = [
    { k: "FOCUS", v: "Clean UX + AI", dot: t.accentBright },
    { k: "PRACTICE", v: "Daily DSA", dot: t.accent },
    { k: "MINDSET", v: "Consistency", dot: t.emerald },
  ];
  const pillarsSvg = pillars
    .map((p, idx) => {
      const px = 24 + idx * 124;
      const py = 178;
      const delay = (idx * 0.3).toFixed(2);
      return `
  <rect x="${px + 1.5}" y="${py + 2}" width="116" height="50" rx="8" fill="${t.shadowBg}"/>
  <g class="pillar" style="animation-delay:${delay}s">
    <rect x="${px}" y="${py}" width="116" height="50" rx="8" fill="${t.pillBg}" stroke="${t.subBorder}"/>
    <circle cx="${px + 13}" cy="${py + 14}" r="3" fill="${p.dot}" class="sqDot" style="animation-delay:${delay}s"/>
    <text x="${px + 21}" y="${py + 17}" fill="${t.muted}" font-size="8.8" font-weight="700" letter-spacing="0.8" font-family="${FONT_MONO}">${p.k}</text>
    <text x="${px + 10}" y="${py + 37}" fill="${t.text}" font-size="11.5" font-weight="700" font-family="${FONT_SANS}">${p.v}</text>
  </g>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="About Dhiraj Kumar">
  <style>
    @keyframes bentoFloat {
      0%, 100% { transform: translate(0, 0); }
      50% { transform: translate(-1.5px, -3px); }
    }
    @keyframes pillarFloat {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-2.5px); }
    }
    @keyframes borderPulse {
      0%, 100% { stroke: ${t.subBorder}; }
      50% { stroke: ${t.cyanBorder}; }
    }
    @keyframes sqBlink {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.35; transform: scale(0.75); }
    }
    .bento { animation: bentoFloat 4.2s ease-in-out infinite; }
    .pillar { animation: pillarFloat 3.6s ease-in-out infinite; }
    .bBorder { animation: borderPulse 4.2s ease-in-out infinite; }
    .sqDot {
      transform-box: fill-box;
      transform-origin: center;
      animation: sqBlink 2s ease-in-out infinite;
    }
  </style>
  ${cosmicDefs(t)}
  ${renderCosmicFrame(t, W, H, { stars: 10 })}
  ${renderHeader(t, "about", "", "CSE (IoT) · Patna, India")}
  <line x1="20" y1="40" x2="${W - 20}" y2="40" stroke="${t.border}" stroke-width="1"/>

  <text x="24" y="68" fill="${t.accentBright}" font-size="11" font-weight="700" letter-spacing="0.9" font-family="${FONT_MONO}">ENGINEERING &amp; PRODUCT CRAFT</text>
  <text x="24" y="95" fill="${t.text}" font-size="17" font-weight="700" font-family="${FONT_SANS}">Turning bold ideas into fast,</text>
  <text x="24" y="117" fill="url(#accentGrad)" font-size="17" font-weight="700" font-family="${FONT_SANS}">AI-native web products.</text>
  <text x="24" y="143" fill="${t.muted}" font-size="11.8" font-family="${FONT_SANS}">Second-year engineering student crafting scalable full-stack apps</text>
  <text x="24" y="160" fill="${t.muted}" font-size="11.8" font-family="${FONT_SANS}">and sharpening algorithmic problem-solving every single day.</text>

  ${pillarsSvg}
  ${bentoSvg}
</svg>`;
}

function buildStackSvg(mode) {
  const t = THEMES[mode];
  const W = 840;
  const H = 266;
  const icons = {
    Java: `<path fill="#f89820" d="M8.85 17.5s-.94.55.67.73c1.94.22 2.94.19 5.08-.22 0 0 .56.35 1.35.66-4.81 2.06-10.89-.12-7.1-1.17zm-.59-2.69s-1.05.78.55.94c2.08.22 3.72.23 6.56-.31 0 0 .39.4 1.01.62-5.82 1.7-12.3.13-8.12-1.25z"/><path fill="#5382a1" d="M13.3 10.62c1.19 1.37-.31 2.6-.31 2.6s3.03-1.56 1.64-3.52c-1.3-1.82-2.29-2.73 3.09-5.86 0 0-8.44 2.11-4.42 6.78z"/><path fill="#f89820" d="M19.34 19.5s.69.57-.76 1.01c-2.76.84-11.51 1.09-13.94.03-.87-.38.76-.91 1.28-1.02.53-.12.84-.1.84-.1-.97-.68-6.25 1.34-2.68 1.92 9.73 1.58 17.73-.71 15.26-1.84z"/><path fill="#5382a1" d="M9.31 12.1s-4.45 1.06-1.58 1.44c1.21.16 3.63.12 5.88-.06 1.84-.15 3.69-.48 3.69-.48s-.65.28-1.12.6c-4.53 1.19-13.28.64-10.77-.58 2.12-1.03 3.9-.92 3.9-.92zm8.02 4.46c4.6-2.39 2.47-4.69.99-4.38-.36.08-.53.14-.53.14s.14-.21.4-.31c2.99-1.05 5.29 3.1-.96 4.74 0 0 .07-.06.1-.19z"/><path fill="#f89820" d="M14.77 2s2.55 2.55-2.42 6.47c-3.98 3.15-.91 4.94 0 6.99-2.33-2.1-4.04-3.95-2.89-5.67 1.68-2.52 6.33-3.75 5.31-7.79z"/>`,
    Python: `<path fill="#3776ab" d="M11.91 2C7.05 2 7.36 4.1 7.36 4.1v2.18h4.64v.65H5.52S2.4 6.58 2.4 11.49c0 4.9 2.72 4.73 2.72 4.73h1.63v-2.28s-.09-2.72 2.68-2.72h4.61s2.59.04 2.59-2.5V4.52S16.95 2 11.91 2zm-2.56 1.47a.84.84 0 1 1 0 1.68.84.84 0 0 1 0-1.68z"/><path fill="#ffd43b" d="M12.09 22c4.86 0 4.55-2.1 4.55-2.1v-2.18H12v-.65h6.48s3.12.35 3.12-4.56c0-4.9-2.72-4.73-2.72-4.73h-1.63v2.28s.09 2.72-2.68 2.72H9.96s-2.59-.04-2.59 2.5v4.2S7.05 22 12.09 22zm2.56-1.47a.84.84 0 1 1 0-1.68.84.84 0 0 1 0 1.68z"/>`,
    "C++": `<path fill="#00599c" d="M21.4 7.2a1.7 1.7 0 0 0-.8-.9L12.8 1.8a1.7 1.7 0 0 0-1.6 0L3.4 6.3a1.7 1.7 0 0 0-.8 1.4v8.6c0 .5.3 1.1.8 1.4l7.8 4.5c.5.3 1.1.3 1.6 0l7.8-4.5c.5-.3.8-.9.8-1.4V7.7c0-.2 0-.4-.1-.5z"/><path fill="#fff" d="M12 7.2a4.8 4.8 0 1 0 4.1 7.3l-2-1.2a2.5 2.5 0 1 1 0-2.6l2-1.2A4.8 4.8 0 0 0 12 7.2zm4.8 4.1v1.4h1.4v-1.4h-1.4zm2.6 0v1.4h1.4v-1.4h-1.4z"/>`,
    JavaScript: `<rect x="2.5" y="2.5" width="19" height="19" rx="2.5" fill="#f7df1e"/><path fill="#111" d="M11.6 17.5c0 1.7-1 2.5-2.5 2.5-1.3 0-2.1-.7-2.5-1.5l1.4-.8c.2.5.5.8 1 .8.5 0 .9-.2.9-1v-5.3h1.7v5.3zm6.6-.2c0 1.6-1.3 2.7-3.2 2.7-1.7 0-2.8-.8-3.3-1.8l1.4-.8c.4.6.9 1.1 1.8 1.1.8 0 1.3-.4 1.3-.9 0-.7-.5-.9-1.4-1.3l-.5-.2c-1.4-.6-2.3-1.3-2.3-2.9 0-1.4 1.1-2.5 2.8-2.5 1.2 0 2.1.4 2.7 1.5l-1.4.9c-.3-.5-.7-.8-1.3-.8-.6 0-1 .4-1 .8 0 .6.4.8 1.2 1.2l.5.2c1.7.7 2.7 1.4 2.7 3.1z"/>`,
    TypeScript: `<rect x="2.5" y="2.5" width="19" height="19" rx="2.5" fill="#3178c6"/><path fill="#fff" d="M13.5 12.1H11V19H9.1v-6.9H6.7v-1.5h6.8v1.5zm6.5 4.9c0 1.5-1.2 2.3-2.9 2.3-1.3 0-2.3-.5-2.8-1.3l1.2-.8c.3.5.9.8 1.6.8.7 0 1.2-.3 1.2-.8s-.4-.7-1.3-1.1l-.5-.2c-1.3-.5-2.1-1.1-2.1-2.5 0-1.3 1-2.3 2.6-2.3 1.1 0 2 .4 2.5 1.2l-1.2.8c-.3-.4-.7-.6-1.2-.6s-.9.3-.9.7.3.6 1.1 1l.5.2c1.5.6 2.2 1.2 2.2 2.6z"/>`,
    HTML5: `<path fill="#e34f26" d="M3.5 2.5h17l-1.5 16.9L12 21.5l-7-2.1L3.5 2.5z"/><path fill="#fff" d="M12 10.6h4.2l-.4 4.1-3.8 1.1v-2.1l2-.5.2-1.7H12v-1zm0-4.2h4.7l-.2 2H12v-2z"/><path fill="#ebebeb" d="M12 13.7v2.1l-3.4-.9-.2-2.6h2.1l.1 1.3 1.4.4zm0-7.3v2H9.6l.2 2.2H12v2H7.9l-.5-6.2H12z"/>`,
    CSS3: `<path fill="#264de4" d="M3.5 2.5h17l-1.5 16.9L12 21.5l-7-2.1L3.5 2.5z"/><path fill="#fff" d="M12 6.4h4.7l-.5 6-.3 3.4-3.9 1.1v-2.1l2-.6.2-2.2H12V10h2.5l.2-1.6H12v-2z"/><path fill="#ebebeb" d="M12 14.8v2.1l-3.5-1-.2-2.5h2l.1 1.2 1.6.2zM8 6.4h4v2H8.2L8 6.4zm.3 3.6H12v2H8.5L8.3 10z"/>`,
    React: `<circle cx="12" cy="12" r="2.1" fill="#61dafb"/><ellipse cx="12" cy="12" rx="9.5" ry="3.7" fill="none" stroke="#61dafb" stroke-width="1.3"/><ellipse cx="12" cy="12" rx="9.5" ry="3.7" transform="rotate(60 12 12)" fill="none" stroke="#61dafb" stroke-width="1.3"/><ellipse cx="12" cy="12" rx="9.5" ry="3.7" transform="rotate(120 12 12)" fill="none" stroke="#61dafb" stroke-width="1.3"/>`,
    Vite: `<path fill="#646cff" d="M21 5.2L12.5 20.4a.6.6 0 0 1-1 0L3 5.2a.6.6 0 0 1 .7-.9l8.3 1.5a.7.7 0 0 0 .2 0l8.1-1.5a.6.6 0 0 1 .7.9z"/><path fill="#ffd62e" d="M15.8 3.2L9.7 4.4a.4.4 0 0 0-.3.4l-.4 6.3a.4.4 0 0 0 .5.4l1.7-.4a.4.4 0 0 1 .5.5l-.5 2.5a.4.4 0 0 0 .5.5l1.1-.3a.4.4 0 0 1 .5.5l-.8 3.9c-.1.2.2.4.4.2l5.7-11.2a.4.4 0 0 0-.4-.6l-1.9.4a.4.4 0 0 1-.5-.5l1.1-3.8a.4.4 0 0 0-.4-.5z"/>`,
    Tailwind: `<path fill="#38bdf8" d="M12 6c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35C13.39 10.84 14.53 12 17 12c2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.31-.74-1.91-1.35C15.61 7.16 14.47 6 12 6zM7 12c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35C8.39 16.84 9.53 18 12 18c2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.31-.74-1.91-1.35C10.61 13.16 9.47 12 7 12z"/>`,
    Firebase: `<path fill="#ffa000" d="M4.8 17.5L7.4 3.2c.1-.5.8-.6 1-.1l2.7 5.1-6.3 9.3z"/><path fill="#ffca28" d="M19.2 17.5l-2-11.6c-.1-.5-.7-.7-1-.3L4.8 17.5l6.8 3.9c.3.2.7.2 1 0l6.6-3.9z"/><path fill="#f57c00" d="M14.1 10.4L11.1 8.2 4.8 17.5z"/>`,
    AI: `<path fill="${t.accentBright}" d="M10 2.2l2.1 6.4 6.4 2.1-6.4 2.1L10 19.2l-2.1-6.4-6.4-2.1 6.4-2.1L10 2.2zm8.8 10.5l1.1 3.4 3.4 1.1-3.4 1.1-1.1 3.4-1.1-3.4-3.4-1.1 3.4-1.1 1.1-3.4z"/>`,
    Git: `<path fill="#f05032" d="M21.4 11.2L12.8 2.6a1.1 1.1 0 0 0-1.6 0L9.4 4.4l2.2 2.2a1.4 1.4 0 0 1 1.7 1.7l2.1 2.1a1.4 1.4 0 1 1-.8.8L12.6 9.3v5.4a1.4 1.4 0 1 1-1.1 0V9.1a1.4 1.4 0 0 1-.8-1.8L8.6 5.2 2.6 11.2a1.1 1.1 0 0 0 0 1.6l8.6 8.6a1.1 1.1 0 0 0 1.6 0l8.6-8.6a1.1 1.1 0 0 0 0-1.6z"/>`,
    GitHub: `<path fill="${t.monoInvert}" d="M12 2A10 10 0 0 0 8.84 21.5c.5.08.66-.23.66-.5v-1.7c-2.73.6-3.3-1.3-3.3-1.3-.46-1.14-1.11-1.44-1.11-1.44-.9-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.8-.22 1.65-.33 2.5-.33s1.7.11 2.5.33c1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5A10 10 0 0 0 12 2z"/>`,
    "VS Code": `<path fill="#22a7f2" d="M21.4 4.2l-4-1.9a1.2 1.2 0 0 0-1.4.2L8.4 9.5 5 7a.8.8 0 0 0-1 .1L2.9 8a.8.8 0 0 0 0 1.2l3 2.8-3 2.8a.8.8 0 0 0 0 1.2l1.1.9a.8.8 0 0 0 1 .1l3.4-2.5 7.6 7a1.2 1.2 0 0 0 1.4.2l4-1.9a1.2 1.2 0 0 0 .7-1.1V5.3a1.2 1.2 0 0 0-.7-1.1zm-4.2 12.1L11.4 12l5.8-4.3v8.6z"/>`,
    Vercel: `<path fill="${t.monoInvert}" d="M12 3.2L21.6 20H2.4L12 3.2z"/>`,
  };

  const pods = [
    { label: "LANGUAGES", bar: t.accentBright, tools: ["Java", "Python", "C++", "JavaScript", "TypeScript"] },
    { label: "FRONTEND & UI", bar: t.accent, tools: ["React", "Tailwind", "HTML5", "CSS3"] },
    { label: "BACKEND & AI", bar: t.violetSoft, tools: ["Firebase", "AI", "Vite"] },
    { label: "DEVOPS & TOOLS", bar: "url(#vertGrad)", tools: ["Git", "GitHub", "VS Code", "Vercel"] },
  ];

  const podsMarkup = pods
    .map((pod, pIdx) => {
      const col = pIdx % 2;
      const row = Math.floor(pIdx / 2);
      const px = 20 + col * 408;
      const py = 54 + row * 100;
      const pw = 392;
      const ph = 90;

      const count = pod.tools.length;
      const tileW = 40;
      const spacing = count === 5 ? 72 : count === 4 ? 88 : 108;
      const totalSpan = (count - 1) * spacing + tileW;
      const xStart = px + (pw - totalSpan) / 2;

      const toolsMarkup = pod.tools
        .map((name, i) => {
          const tx = xStart + i * spacing;
          const ty = py + 25;
          const delay = ((pIdx * 2 + i) * 0.14).toFixed(2);
          return `
    <rect x="${(tx + 2).toFixed(1)}" y="${ty + 2.5}" width="${tileW}" height="${tileW}" rx="8" fill="${t.shadowBg}"/>
    <g class="tile" style="animation-delay:${delay}s">
      <rect x="${tx.toFixed(1)}" y="${ty}" width="${tileW}" height="${tileW}" rx="8" fill="${t.tileBg}" stroke="${t.subBorder}" class="tbox" style="animation-delay:${delay}s"/>
      <svg x="${(tx + 9).toFixed(1)}" y="${ty + 9}" width="22" height="22" viewBox="0 0 24 24">${icons[name]}</svg>
      <text x="${(tx + tileW / 2).toFixed(1)}" y="${ty + 54}" text-anchor="middle" fill="${t.muted}" font-size="10" font-family="${FONT_MONO}">${esc(name)}</text>
    </g>`;
        })
        .join("");

      return `
  <rect x="${px + 2}" y="${py + 3}" width="${pw}" height="${ph}" rx="9" fill="${t.shadowBg}"/>
  <rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="9" fill="${t.subCardBg}" stroke="${t.subBorder}"/>
  <rect x="${px}" y="${py + 12}" width="3.5" height="${ph - 24}" rx="1.8" fill="${pod.bar}"/>
  <text x="${px + 14}" y="${py + 17}" fill="${pIdx % 2 === 0 ? t.accentBright : t.violetSoft}" font-size="9.5" font-weight="700" letter-spacing="0.9" font-family="${FONT_MONO}">${esc(pod.label)}</text>
  ${toolsMarkup}`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Grouped Tech Stack — 16 technologies">
  <style>
    @keyframes tile3D {
      0%, 100% { transform: translate(0, 0) scale(1); }
      35% { transform: translate(-1.5px, -3.5px) scale(1.06); }
      70% { transform: translate(0, 0) scale(1); }
    }
    @keyframes borderGlow {
      0%, 100% { stroke: ${t.subBorder}; }
      35% { stroke: ${t.accentBright}; }
      70% { stroke: ${t.subBorder}; }
    }
    .tile {
      transform-box: fill-box;
      transform-origin: center;
      animation: tile3D 4.5s ease-in-out infinite both;
    }
    .tbox { animation: borderGlow 4.5s ease-in-out infinite both; }
  </style>
  ${cosmicDefs(t)}
  ${renderCosmicFrame(t, W, H, { stars: 10 })}
  ${renderHeader(t, "stack", "", "4 domains · 16 tools")}
  <line x1="20" y1="40" x2="${W - 20}" y2="40" stroke="${t.border}" stroke-width="1"/>
  ${podsMarkup}
</svg>`;
}

function buildStatsAndLanguagesSvg(data, mode) {
  const t = THEMES[mode];
  const W = 840;
  const H = 282;
  const leftW = 412;
  const rightX = 428;
  const rightW = 412;

  const totalPRs = Math.max(1, data.stats.prs);
  const mergedPRs = Math.min(totalPRs, data.stats.mergedPRs ?? 0);
  const mergeRate = Math.round((mergedPRs / totalPRs) * 100);

  const metrics = [
    { label: "commits", val: data.stats.commits },
    { label: "PRs", val: data.stats.prs },
    { label: "merged", val: mergedPRs, highlight: true },
    { label: "issues", val: data.stats.issues },
    { label: "stars", val: data.stats.stars },
    { label: "repos", val: data.stats.repos },
  ];
  const maxLog = Math.log10(Math.max(...metrics.map((m) => m.val), 1) + 1);
  const maxBricks = 9;
  const barW = 38;
  const colPitch = 60;
  const brickH = 9;
  const brickGap = 3.2;
  const baseBottomY = 190;

  const barsSvg = metrics
    .map((m, i) => {
      const bx = 37 + i * colPitch;
      const ratio = Math.log10(m.val + 1) / maxLog;
      const bricksCount = Math.max(3, Math.min(maxBricks, Math.round(ratio * maxBricks)));
      let bricks = "";
      for (let b = 0; b < bricksCount; b++) {
        const by = baseBottomY - (b + 1) * brickH - b * brickGap;
        const cIdx = Math.min(t.barColors.length - 1, Math.floor((b / Math.max(1, bricksCount - 1)) * (t.barColors.length - 1)));
        const delay = (i * 0.14 + b * 0.075).toFixed(2);
        const topFill = m.highlight && b === bricksCount - 1 ? t.accentBright : m.highlight ? t.accent : t.barColors[cIdx];
        bricks +=
          `<rect x="${bx + 1.8}" y="${by + 1.8}" width="${barW}" height="${brickH}" rx="2" fill="${t.accentDepth}"/>` +
          `<rect x="${bx}" y="${by}" width="${barW}" height="${brickH}" rx="2" fill="${topFill}" class="brick3d" style="animation-delay:${delay}s"/>`;
      }
      const topLabelY = baseBottomY - bricksCount * (brickH + brickGap) - 7;
      return `
      ${bricks}
      <text x="${bx + barW / 2}" y="${topLabelY}" text-anchor="middle" fill="${m.highlight ? t.accentBright : t.text}" font-size="12.5" font-weight="700" font-family="${FONT_MONO}">${m.val.toLocaleString("en-US")}</text>
      <text x="${bx + barW / 2}" y="209" text-anchor="middle" fill="${m.highlight ? t.accentBright : t.muted}" font-size="10.5" font-weight="${m.highlight ? "700" : "400"}" font-family="${FONT_MONO}">${m.label}</text>`;
    })
    .join("");

  // Stacked PR merge breakdown bar inside Stats card
  const trackW = 348;
  const filledW = Math.max(16, Math.round((mergedPRs / totalPRs) * trackW));
  const prStackBar = `
  <rect x="20" y="224" width="372" height="42" rx="8" fill="${t.subCardBg}" stroke="${t.subBorder}"/>
  <text x="32" y="240" fill="${t.muted}" font-size="9.5" font-weight="700" letter-spacing="0.8" font-family="${FONT_MONO}">PR MERGE RATIO</text>
  <text x="380" y="240" text-anchor="end" fill="${t.accentBright}" font-size="10.5" font-weight="700" font-family="${FONT_MONO}">${mergedPRs} / ${totalPRs} merged · ${mergeRate}%</text>
  <rect x="32" y="249" width="${trackW}" height="8" rx="4" fill="${t.emptySq}"/>
  <rect x="32" y="249" width="${filledW}" height="8" rx="4" fill="url(#accentGrad)">
    <animate attributeName="opacity" values="0.78;1;0.78" dur="3.2s" repeatCount="indefinite"/>
  </rect>
  <rect x="${Math.min(32 + trackW - 4, 32 + filledW - 3)}" y="248" width="4" height="10" rx="1.5" fill="${t.monoInvert}"/>`;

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
  const wY0 = 72;
  const wSize = 15;
  const wPitch = 18;
  const waffleSvg = waffleCells
    .map((color, idx) => {
      const col = idx % 10;
      const row = Math.floor(idx / 10);
      const x = wX0 + col * wPitch;
      const y = wY0 + row * wPitch;
      const delay = ((col + row) * 0.06).toFixed(2);
      return (
        `<rect x="${x + 1.5}" y="${y + 1.8}" width="${wSize}" height="${wSize}" rx="3" fill="${t.shadowBg}"/>` +
        `<rect x="${x}" y="${y}" width="${wSize}" height="${wSize}" rx="3" fill="${color}" class="sq3d" style="animation-delay:${delay}s"/>`
      );
    })
    .join("");

  const legendSvg = langs
    .map((l, i) => {
      const ly = 80 + i * 24;
      const lx = rightX + 216;
      const col = t.waffleColors[i % t.waffleColors.length];
      return `
      <rect x="${lx}" y="${ly - 9}" width="10" height="10" rx="2" fill="${col}"/>
      <text x="${lx + 18}" y="${ly}" fill="${t.text}" font-size="11.5" font-family="${FONT_MONO}">${esc(l.name)}</text>
      <text x="${rightX + rightW - 20}" y="${ly}" text-anchor="end" fill="${t.muted}" font-size="11" font-family="${FONT_MONO}">${l.pct.toFixed(1)}%</text>`;
    })
    .join("");

  // Proportional stacked language bar matching left panel height
  const langBarX0 = rightX + 32;
  const langBarTotalW = 348;
  const langSumPct = langs.reduce((s, l) => s + l.pct, 0) || 100;
  let langBarX = langBarX0;
  let cumPct = 0;
  const langSegs = langs
    .map((l, idx) => {
      cumPct += l.pct;
      const targetRight =
        idx === langs.length - 1
          ? langBarX0 + langBarTotalW
          : Math.min(langBarX0 + langBarTotalW - (langs.length - 1 - idx) * 4, Math.max(langBarX + 4, Math.round(langBarX0 + (cumPct / langSumPct) * langBarTotalW)));
      const segW = Math.max(3, targetRight - langBarX);
      const col = t.waffleColors[idx % t.waffleColors.length];
      const seg = `<rect x="${langBarX}" y="249" width="${idx === langs.length - 1 ? segW : Math.max(2, segW - 1.5)}" height="8" rx="${idx === 0 || idx === langs.length - 1 ? 3 : 0}" fill="${col}"/>`;
      langBarX += segW;
      return seg;
    })
    .join("");
  const topLang = langs[0] || { name: "JavaScript", pct: 57.7 };
  const langStackBar = `
  <rect x="${rightX + 20}" y="224" width="372" height="42" rx="8" fill="${t.subCardBg}" stroke="${t.subBorder}"/>
  <text x="${rightX + 32}" y="240" fill="${t.muted}" font-size="9.5" font-weight="700" letter-spacing="0.8" font-family="${FONT_MONO}">STACK DISTRIBUTION</text>
  <text x="${rightX + rightW - 32}" y="240" text-anchor="end" fill="${t.text}" font-size="10.5" font-weight="700" font-family="${FONT_MONO}">${esc(topLang.name)} ${topLang.pct.toFixed(1)}%</text>
  ${langSegs}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="GitHub Stats including Merged PRs and Top Languages">
  <style>
    @keyframes brickWave {
      0%, 52% { transform: translate(0, 0) scale(1); opacity: 1; }
      64%, 72% { transform: translate(1.5px, 2px) scale(0.76); opacity: 0.28; }
      84% { transform: translate(-1.5px, -2.5px) scale(1.07); opacity: 1; }
      92%, 100% { transform: translate(0, 0) scale(1); opacity: 1; }
    }
    @keyframes waffleFlip {
      0%, 48% { transform: scale(1); opacity: 1; }
      62% { transform: scaleY(0.15) scaleX(0.85); opacity: 0.35; }
      78% { transform: scale(1.08); opacity: 1; }
      90%, 100% { transform: scale(1); opacity: 1; }
    }
    .brick3d {
      transform-box: fill-box;
      transform-origin: center;
      animation: brickWave 6.5s ease-in-out infinite both;
    }
    .sq3d {
      transform-box: fill-box;
      transform-origin: center;
      animation: waffleFlip 6.5s ease-in-out infinite both;
    }
  </style>
  ${cosmicDefs(t)}
  ${renderCosmicFrame(t, leftW, H, { stars: 7 })}
  <rect x="20" y="18" width="9" height="9" rx="2.2" fill="url(#accentGrad)"/>
  <text x="36" y="26.5" fill="${t.text}" font-size="13" font-weight="700" font-family="${FONT_MONO}">stats</text>
  <text x="${leftW - 20}" y="26.5" text-anchor="end" fill="${t.accentBright}" font-size="11" font-weight="700" font-family="${FONT_MONO}">${mergedPRs} merged PRs</text>
  <line x1="20" y1="40" x2="${leftW - 20}" y2="40" stroke="${t.border}" stroke-width="1"/>
  ${barsSvg}
  ${prStackBar}

  ${renderCosmicFrame(t, rightW, H, { xOff: rightX, stars: 7 })}
  <rect x="${rightX + 20}" y="18" width="9" height="9" rx="2.2" fill="url(#accentGrad)"/>
  <text x="${rightX + 36}" y="26.5" fill="${t.text}" font-size="13" font-weight="700" font-family="${FONT_MONO}">languages</text>
  <line x1="${rightX + 20}" y1="40" x2="${rightX + rightW - 20}" y2="40" stroke="${t.border}" stroke-width="1"/>
  ${waffleSvg}
  ${legendSvg}
  ${langStackBar}
</svg>`;
}

// ---------- Snake Path Generator for Streak Heatmap ----------
function buildSnakeTour(numWeeks, activeCoords) {
  const remaining = new Map();
  for (const [w, d] of activeCoords) {
    remaining.set(`${w},${d}`, [w, d]);
  }
  const path = [];
  const eatenAt = new Map();

  let cw = 0;
  let cd = 0;
  if (activeCoords.length > 0) {
    const sorted = [...activeCoords].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    [cw, cd] = sorted[0];
  }
  path.push([cw, cd]);
  if (remaining.has(`${cw},${cd}`)) {
    eatenAt.set(`${cw},${cd}`, 0);
    remaining.delete(`${cw},${cd}`);
  }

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
  const durSec = 24;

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
      50% { opacity: 0.68; }
    }
    .glow { animation: streakGlow 2.2s ease-in-out infinite; }
  </style>
  ${cosmicDefs(t)}
  ${renderCosmicFrame(t, W, H, { stars: 10 })}
  ${renderHeader(t, "streak", "52-week contribution snake", rangeStr)}
  <line x1="20" y1="40" x2="${W - 20}" y2="40" stroke="${t.border}" stroke-width="1"/>
  <text x="22" y="${gridY0 + 1 * pitch + 7}" fill="${t.muted}" font-size="10" font-family="${FONT_MONO}">Mon</text>
  <text x="22" y="${gridY0 + 3 * pitch + 7}" fill="${t.muted}" font-size="10" font-family="${FONT_MONO}">Wed</text>
  <text x="22" y="${gridY0 + 5 * pitch + 7}" fill="${t.muted}" font-size="10" font-family="${FONT_MONO}">Fri</text>
  ${monthLabels.join("")}
  ${squares.join("")}
  ${snakeSvg}
  <rect x="${gridX0}" y="170" width="${barWidth}" height="5" rx="2.5" fill="${t.emptySq}"/>
  <rect x="${gridX0}" y="170" width="0" height="5" rx="2.5" fill="url(#accentGrad)">
    <animate attributeName="width" values="0;${barWidth};${barWidth};0" keyTimes="0;0.88;0.94;1" dur="${durSec}s" repeatCount="indefinite"/>
  </rect>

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

  // Rotating 16-square chase ring around solved count
  const cx = 86;
  const cy = 118;
  const r = 44;
  const ringSquares = [];
  const totalSegs = 16;
  const litSegs = Math.max(5, Math.min(totalSegs, Math.round((lc.total / 240) * totalSegs)));
  for (let i = 0; i < totalSegs; i++) {
    const angle = (i / totalSegs) * Math.PI * 2 - Math.PI / 2;
    const sx = cx + Math.cos(angle) * r - 4;
    const sy = cy + Math.sin(angle) * r - 4;
    const deg = ((angle * 180) / Math.PI + 90).toFixed(1);
    const isLit = i < litSegs;
    const fill = isLit ? (i === litSegs - 1 ? t.accentBright : t.accent) : t.emptySq;
    const delay = (i * 0.14).toFixed(2);
    const cls = isLit ? "ringChase" : "ringDim";
    ringSquares.push(
      `<g transform="rotate(${deg} ${(sx + 4).toFixed(1)} ${(sy + 4).toFixed(1)})"><rect x="${sx.toFixed(1)}" y="${sy.toFixed(1)}" width="8" height="8" rx="1.8" fill="${fill}" class="${cls}" style="animation-delay:${delay}s"/></g>`
    );
  }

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
        const delay = (idx * 0.16 + b * 0.055).toFixed(2);
        const cls = isLit ? ` class="sq" style="animation-delay:${delay}s"` : "";
        rowBricks += `<rect x="${bx}" y="${y + 8}" width="11" height="9" rx="2" fill="${fill}"${cls}/>`;
      }
      return `
      <text x="176" y="${y}" fill="${t.text}" font-size="11.5" font-weight="700" font-family="${FONT_MONO}">${d.label}</text>
      <text x="398" y="${y}" text-anchor="end" fill="${t.muted}" font-size="11" font-family="${FONT_MONO}">${d.solved} / ${d.total}</text>
      ${rowBricks}`;
    })
    .join("");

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
      const delay = (col * 0.045 + row * 0.035).toFixed(2);
      const cls = lvl > 0 ? ` class="sq" style="animation-delay:${delay}s"` : "";
      hmSquares.push(`<rect x="${x}" y="${y}" width="${hmSize}" height="${hmSize}" rx="2" fill="${fill}"${cls}/>`);
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="LeetCode DSA Progress — ${lc.total} solved">
  <style>
    @keyframes lcPop {
      0%, 52% { opacity: 1; transform: scale(1); }
      66%, 72% { opacity: 0.25; transform: scale(0.72); }
      84% { opacity: 1; transform: scale(1.1); }
      92%, 100% { opacity: 1; transform: scale(1); }
    }
    @keyframes chase {
      0%, 100% { opacity: 1; transform: scale(1); }
      25% { opacity: 0.45; transform: scale(0.84); }
      50% { opacity: 1; transform: scale(1.18); }
    }
    .sq {
      transform-box: fill-box;
      transform-origin: center;
      animation: lcPop 7s ease-in-out infinite both;
    }
    .ringChase {
      transform-box: fill-box;
      transform-origin: center;
      animation: chase 2.4s ease-in-out infinite;
    }
  </style>
  ${cosmicDefs(t)}
  ${renderCosmicFrame(t, W, H, { stars: 10 })}
  ${renderHeader(t, "leetcode", `@${lc.username}`, `Rank ${lc.rank}`)}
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

function buildProjectsHeaderSvg(mode) {
  const t = THEMES[mode];
  const W = 840;
  const H = 44;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Featured Projects">
  ${cosmicDefs(t)}
  ${renderCosmicFrame(t, W, H, { rx: 10, stars: 6 })}
  <rect x="18" y="17.5" width="9" height="9" rx="2.2" fill="url(#accentGrad)"/>
  <text x="34" y="26" fill="${t.text}" font-size="13" font-weight="700" font-family="${FONT_MONO}">featured projects</text>
  <text x="${W - 18}" y="26" text-anchor="end" fill="${t.accentBright}" font-size="11.5" font-weight="700" font-family="${FONT_MONO}">4 open-source builds</text>
</svg>`;
}

function buildProjectCardSvg(p, idx, mode) {
  const t = THEMES[mode];
  const W = 414;
  const H = 122;
  const delay = (idx * 0.35).toFixed(2);
  const lines = wrapLines(p.desc, 48, 2);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(p.name)} — ${esc(p.desc)}">
  <style>
    @keyframes dotPulse {
      0%, 100% { opacity: 0.35; transform: scale(0.75); }
      50% { opacity: 1; transform: scale(1.25); }
    }
    @keyframes cardEdge {
      0%, 100% { stroke: ${t.border}; }
      50% { stroke: ${t.cyanBorder}; }
    }
    .dot {
      transform-box: fill-box;
      transform-origin: center;
      animation: dotPulse 1.6s ease-in-out infinite;
    }
    .cbox { animation: cardEdge 4.8s ease-in-out infinite; }
  </style>
  ${cosmicDefs(t)}
  <rect x="2.5" y="3.5" width="${W - 4}" height="${H - 5}" rx="11" fill="${t.shadowBg}"/>
  <rect x="0.5" y="0.5" width="${W - 4}" height="${H - 5}" rx="11" fill="url(#cardSheen)" stroke="${t.border}" class="cbox" style="animation-delay:${delay}s"/>
  <rect x="20" y="0" width="96" height="1.8" rx="0.9" fill="url(#accentGrad)" opacity="0.85">
    <animate attributeName="x" values="20;${W - 120};20" dur="8s" begin="${delay}s" repeatCount="indefinite"/>
  </rect>
  ${renderTwinkleStars(t, W - 4, H - 5, 0, 5)}
  <rect x="0.5" y="16" width="3.5" height="${H - 36}" rx="1.8" fill="${idx % 2 === 0 ? "url(#vertGrad)" : t.accentBright}"/>
  <rect x="16" y="16" width="10" height="10" rx="2.2" fill="${idx % 2 === 0 ? t.accentBright : t.accent}"/>
  <text x="32" y="25" fill="${t.text}" font-size="14" font-weight="700" font-family="${FONT_MONO}">${esc(p.name)}</text>
  <rect x="${32 + p.name.length * 8.6 + 10}" y="13" width="46" height="16" rx="4" fill="${t.pillBg}" stroke="${t.subBorder}"/>
  <text x="${32 + p.name.length * 8.6 + 33}" y="24.5" text-anchor="middle" fill="${t.muted}" font-size="9.5" font-family="${FONT_MONO}">Public</text>

  <circle cx="${W - 53}" cy="19" r="2.8" fill="${t.emerald}" class="dot" style="animation-delay:${(idx * 0.2).toFixed(2)}s"/>
  <circle cx="${W - 45}" cy="19" r="2.8" fill="${t.accentBright}" class="dot" style="animation-delay:${(idx * 0.2 + 0.35).toFixed(2)}s"/>
  <rect x="${W - 34}" y="11" width="20" height="20" rx="5" fill="${t.pillBg}" stroke="${t.cyanBorder}"/>
  <path d="M${W - 28} 25 L${W - 20} 17 M${W - 26} 17 H${W - 20} V23" fill="none" stroke="${t.accentBright}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>

  <text x="16" y="51" fill="${t.muted}" font-size="11.5" font-family="${FONT_MONO}">${esc(lines[0] || "")}</text>
  <text x="16" y="68" fill="${t.muted}" font-size="11.5" font-family="${FONT_MONO}">${esc(lines[1] || "")}</text>

  <line x1="16" y1="84" x2="${W - 18}" y2="84" stroke="${t.subBorder}" stroke-width="1"/>
  <circle cx="21" cy="100" r="4" fill="${idx % 2 === 0 ? t.accentBright : t.accent}"/>
  <text x="31" y="104" fill="${t.text}" font-size="11" font-weight="600" font-family="${FONT_MONO}">${esc(p.lang)}</text>
  <text x="118" y="104" fill="${t.dim}" font-size="11" font-family="${FONT_MONO}">${esc(p.tags.join(" · "))}</text>
  <text x="${W - 18}" y="104" text-anchor="end" fill="${t.accentBright}" font-size="11" font-weight="700" font-family="${FONT_MONO}">★ ${p.stars}</text>
</svg>`;
}

function buildSocialBadgeSvg(label, iconPath, mode) {
  const t = THEMES[mode];
  const w = Math.max(100, 44 + label.length * 7.8);
  const h = 28;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
  ${cosmicDefs(t)}
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="6" fill="url(#cardSheen)" stroke="${t.accentBorder}"/>
  <svg x="10" y="6.5" width="15" height="15" viewBox="0 0 24 24">${iconPath(t)}</svg>
  <text x="32" y="18" fill="${t.text}" font-size="11.5" font-weight="600" font-family="${FONT_MONO}">${esc(label)}</text>
</svg>`;
}

function buildFooterSvg(mode) {
  const t = THEMES[mode];
  const W = 840;
  const H = 74;
  // Animated cosmic Violet -> Neon Cyan equalizer wave
  const cols = 38;
  const waveBars = [];
  const startX = 24;
  const pitch = 21;
  for (let c = 0; c < cols; c++) {
    const x = startX + c * pitch;
    const delay = (c * 0.08).toFixed(2);
    const ratio = c / (cols - 1);
    const col = ratio > 0.65 ? t.accentBright : ratio > 0.3 ? (c % 2 === 0 ? t.accentBright : t.accent) : t.violetSoft;
    waveBars.push(
      `<rect x="${x}" y="17" width="12" height="10" rx="2" fill="${col}" class="wbar" style="animation-delay:${delay}s"/>`
    );
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Closing quote and cosmic wave">
  <style>
    @keyframes wave3D {
      0%, 100% { transform: scaleY(0.45) translateY(3px); opacity: 0.45; }
      50% { transform: scaleY(1.25) translateY(-2px); opacity: 1; }
    }
    .wbar {
      transform-box: fill-box;
      transform-origin: center bottom;
      animation: wave3D 2.6s ease-in-out infinite;
    }
  </style>
  ${cosmicDefs(t)}
  ${renderCosmicFrame(t, W, H, { stars: 8 })}
  ${waveBars.join("")}
  <text x="${W / 2}" y="54" text-anchor="middle" fill="${t.text}" font-size="12" font-style="italic" font-family="${FONT_SANS}">&quot;Discipline is choosing between what you want now and what you want most.&quot;</text>
</svg>`;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const data = await gatherGitHubData();

  const socialIcons = {
    linkedin: (t) => `<path fill="${t.accentBright}" d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/>`,
    leetcode: (t) => `<path fill="${t.accentBright}" d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z"/>`,
    portfolio: (t) => `<path fill="none" stroke="${t.accent}" stroke-width="2" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-9 10h18M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>`,
    gmail: (t) => `<path fill="${t.accent}" d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4.2-8 5-8-5V6l8 5 8-5v2.2z"/>`,
  };

  const slugMap = ["eduforge", "stadium", "darpan", "leetcode"];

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
    "projects-header-dark.svg": buildProjectsHeaderSvg("dark"),
    "projects-header-light.svg": buildProjectsHeaderSvg("light"),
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

  data.projects.forEach((p, idx) => {
    const slug = slugMap[idx] || `repo-${idx}`;
    outputs[`proj-card-${slug}-dark.svg`] = buildProjectCardSvg(p, idx, "dark");
    outputs[`proj-card-${slug}-light.svg`] = buildProjectCardSvg(p, idx, "light");
  });

  // Remove stale SVGs no longer referenced by the redesigned README
  for (const existing of fs.readdirSync(OUT_DIR)) {
    if (existing.endsWith(".svg") && !(existing in outputs)) {
      fs.unlinkSync(path.join(OUT_DIR, existing));
    }
  }

  for (const [name, svg] of Object.entries(outputs)) {
    fs.writeFileSync(path.join(OUT_DIR, name), svg, "utf8");
  }

  console.log(`Generated ${Object.keys(outputs).length} SVG cards in ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
