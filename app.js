/*
 * Maj Vault / Maj Clients: main app.
 * Copyright (c) 2026 Adil Majarali. All rights reserved.
 *
 * Loaded by platform.js after sign-in (see <script id="app-main" data-src> in index.html).
 * One file serves both apps: MV_CONFIG.mode === "clients" switches to Maj Clients behaviour.
 * The add-on modules in modules/ read this file's top-level names (draw, songs, noteOf, ...).
 *
 * Sections, in order (search for the title):
 *   - Names, song keys and grouping versions into songs
 *   - Version labels and badges
 *   - Drive file search
 *   - Files, zips and checksums
 *   - Local storage (IndexedDB) and caches
 *   - Lyrics (from the Mac and the cloud)
 *   - Gmail attachments
 *   - Contacts and groups
 *   - Sending songs (email, Drive links)
 *   - Main list: rendering, filters and sorting
 *   - Open song: versions, timeline and tabs
 *   - Similar songs
 *   - Notes, comments and credits sharing
 *   - Albums and moods
 *   - Cover art
 *   - Tempo, key and beat analysis
 *   - Mac helper: Show in Finder
 *   - Bounces requested from the Mac
 *   - Lyrics dictionary
 *   - Stems
 *   - Credits
 *   - Gmail sweep: finding new songs
 *   - Identify a song
 *   - Menus and pop-ups
 *   - Speed and varispeed
 *   - Player: full screen
 *   - Player: rooms and A/B compare
 *   - Lyrics in the cloud (Groq)
 *   - Cover maker
 *   - Studio: multitrack editor
 *   - Background work on the Mac
 *   - Background work in the cloud
 */
const D = window.__VAULT__;
const $ = (e) => document.getElementById(e);
const esc = (e) =>
  String(e ?? "").replace(
    /[&<>"]/g,
    (e) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
      })[e],
  );
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmtD = (e) => {
  if (!e) {
    return "—";
  }
  const [t, s, a] = e.slice(0, 10).split("-");
  const n = e.length > 10 ? " " + e.slice(11, 16) : "";
  return `${MON[+s - 1]} ${+a}, ${t}${n}`;
};
const fmtSize = (e) => (e ? (e > 1000000 ? (e / 1000000).toFixed(1) + " MB" : Math.round(e / 1000) + " KB") : "");
const AUDIO = /\.(mp3|wav|aif|aiff|m4a|flac)$/i;
const SPEEDPAT = [
  /[\s_(\[]*(?:sped|speed)[\s_\-]*up(?:[\s_\-]*version)?[\s)\]]*/gi,
  /[\s_(\[]*(?:slow(?:ed)?[\s_\-]*down|slowed|slow(?=[\s_\-)\]]*(?:\.\w+)?$))(?:[\s_\-]*(?:\+|&|and|n)?[\s_\-]*reverb)?(?:[\s_\-]*version)?[\s)\]]*/gi,
  /\bnightcore\b/gi,
  /\bpitch(?:ed)?(?:[\s_\-]*(?:up|down))?\b/gi,
  /[\s_(\[]*\bslow(?:ed)?(?=\s*[+\-]\s*\d)/gi,
  /\b[+\-]?\d+\s*cents?\b/gi,
  /[\s_(\[]*[+＋]\s*\d+(?:\.\d+)?\s*(?:st|semi(?:tones?)?)?[\s)\]]*/gi,
  /\b\d(?:\.\d+)?x\b|\bx\d\.\d+\b/gi,
];
const VPAT = [
  /\(studio[^)]*\)/gi,
  ...SPEEDPAT,
  /\.(mp3|wav|aif|aiff|m4a|flac|zip|ptx|ptxt|mp4|mov)$/i,
  /\b\d+\s*bit\b/gi,
  /\b\d+(\.\d+)?\s*khz\b/gi,
  /\s(?:\+\s*\d+\w*|-\d+(?:\.\d+)?(?:st|semi)?(?=$|[^a-z\d]|mp3|wav))/gi,
  /\(\s*prod[^)]*\)/gi,
  /\bprod\.?\s.*$/i,
  /\bref\s*\d*\b/gi,
  /\bv\s?\d+\b/gi,
  /\bnew\b/gi,
  /\bmaster(ed)?\s*\d*\b/gi,
  /\bmstr\b/gi,
  /\bm\d\b/gi,
  /\bedit\s*\d*\b/gi,
  /\bunmixed\b/gi,
  /\bsped up\b/gi,
  /\bslowed\b/gi,
  /\bpitched up\b/gi,
  /\bfinal\b/gi,
  /\bcopy\b/gi,
  /\bbounce\b/gi,
  /\b(maj\s*)?mix\s*\d*\b/gi,
  /\brough\s*\d*\b/gi,
  /\bdemo\b/gi,
  /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s*\d{0,2}(st|nd|rd|th)?\b/gi,
  /\b20\d\d\b/g,
  /\b\d{2,3}\s*bpm\b/gi,
  /_\d+$/,
  /\btake\s*\d+\b/gi,
  /varispeed.*$/i,
  /release edit/gi,
];
const RX_ART_SAFE = () => {
  try {
    return new RegExp(RX_ART.source, "gi");
  } catch (e) {
    return /(?!)/g;
  }
};
// ====================================================================================================
// Names, song keys and grouping versions into songs
// ====================================================================================================
function songKey(e) {
  let t = String(e)
    .replace(/^\d{4}-\d{2}-\d{2} \d{4} · /, "")
    .replace(/\.[a-z0-9]{2,4}$/i, "");
  {
    const e = t.match(/\s+(?:ft|feat)\.?\s+[^\-–(]*$/i);
    if (
      e &&
      t
        .slice(0, e.index)
        .replace(/(lil[\s_\-]*)?maj/gi, "")
        .replace(RX_ART_SAFE(), "")
        .replace(/[^a-z]/gi, "").length >= 3
    ) {
      t = t.slice(0, e.index);
    }
  }
  for (const e of VPAT) {
    t = t.replace(e, " ");
  }
  t = t.replace(/(?<![a-z\d])(\d)(?=[a-z]{3,})/gi, "$1 ");
  t = t
    .toLowerCase()
    .replace(/\$/g, "s")
    .replace(/lil[\s_\-]*maj/g, "maj")
    .replace(/\bft\.?\b|\bfeat\.?\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b(mp3|wav|recovered|temp)\b/g, " ");
  t = t
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(?<=[a-z]) 1$/, "");
  if (!t.replace(/\bmaj\b/g, "").trim() || GENERIC.test(t.replace(/\bmaj\b/g, "").trim())) {
    const s = String(e)
      .replace(/^\d{4}-\d{2}-\d{2} \d{4} · /, "")
      .toLowerCase();
    const a =
      s.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?[\s_\-]*(\d{1,2})(?!\d)/) ||
      s.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/);
    if (a) {
      t = (t + " " + a[1] + (a[2] ? " " + +a[2] : "")).trim();
    }
  }
  return t;
}
// A session saved under a longer name than its song ("Honcho - Nails N Flight vivid edit dec 19") files under the
// song its own bounces are named after ("Honcho - Nails N Flight mix 2.mp3"), so it joins the emailed versions.
const keyOfName = (n) => {
  const a = splitArtists(n);
  return songKey(a ? a.rest : n) || songKey(n);
};
function sessKeyName(e) {
  const own = keyOfName(e.name || "");
  const bs = (e.bounces || []).map((b) => ({ b, k: keyOfName(b) })).filter((x) => x.k);
  if (!own || bs.some((x) => x.k === own)) {
    return "";
  }
  const m = bs.filter((x) => own.startsWith(x.k + " ")).sort((x, y) => y.k.length - x.k.length)[0];
  return m ? m.b : "";
}
function speedInfo(e) {
  const t = String(e || "")
    .toLowerCase()
    .replace(/\.[a-z0-9]{2,4}$/, "")
    .replace(/−/g, "-");
  let s = null;
  let a = null;
  let n = null;
  const o = t.match(
    /(slow(?:ed)?|sped|speed|pitch(?:ed)?|nightcore|tune|key)\s*(?:up|down)?\s*([+\-]?)\s*(\d{1,2}(?:\.\d+)?)(?!\s*(?:bpm|k\b|khz|bit|\d))/,
  );
  if (o) {
    s = (o[2] === "-" || (!o[2] && /slow|down/.test(o[0])) ? -1 : 1) * +o[3];
  }
  if (s == null) {
    const e = t.match(
      /(?:^|[\s_(\[])([+\-])(\d{1,2}(?:\.\d+)?)(?:\s*(?:st|semi(?:tones?)?))?(?=$|[\s_)\]]|mp3|wav)(?!\s*(?:cents?|ct)\b)/,
    );
    if (e) {
      s = (e[1] === "-" ? -1 : 1) * +e[2];
    }
  }
  const i = t.match(/([+\-]?)\s*(\d{1,3})\s*(?:cents?|ct)\b/);
  if (i) {
    a = (i[1] === "-" || (!i[1] && s != null && s < 0) || (!i[1] && s == null && /slow/.test(t)) ? -1 : 1) * +i[2];
  }
  const r = t.match(/(?:^|[\s_(\[])(\d(?:\.\d{1,3})?)\s*x(?=$|[\s_)\]])|(?:^|[\s_(\[])x\s*(\d\.\d{1,3})(?=$|[\s_)\]])/);
  if (r) {
    n = +(r[1] || r[2]);
  }
  const l = /slow(?:ed)?|slow[\s_\-]*down/.test(t);
  const c = /sped[\s_\-]*up|speed[\s_\-]*up|nightcore/.test(t);
  const d =
    l || (s != null && s < 0) || (n != null && n < 1)
      ? "slowed"
      : c || (s != null && s > 0) || (n != null && n > 1)
        ? "sped"
        : null;
  if (!d && a == null) {
    return null;
  }
  const u = (e) => (e > 0 ? "+" : e < 0 ? "−" : "") + Math.abs(e);
  const p = [];
  if (d) {
    p.push((d === "slowed" ? "Slowed" : "Sped up") + (s != null ? ` (${u(s)})` : n != null ? ` (${n}×)` : ""));
  }
  if (a != null) {
    p.push(`Detune (${u(a)}¢)`);
  }
  const m = [
    d || "",
    d ? "speed" : "",
    s != null ? `${d || "speed"} ${s > 0 ? "+" : ""}${s} speed ${s > 0 ? "+" : ""}${s} ${s > 0 ? "+" : ""}${s}st` : "",
    a != null ? `detune ${a}c detune ${a} cents ${a}c` : "",
    n != null ? `${n}x` : "",
  ].join(" ");
  return {
    dir: d,
    semi: s,
    cents: a,
    mult: n,
    label: p.join(" · "),
    tags: m,
  };
}
function mainVersion(e, t) {
  const s = noteOf(e)?.main;
  return (s && t.versions.find((e) => normName(e.name) === s && playable(e))) || bestLatest(t);
}
let VNAME = new Map();
function rebuildVNames() {
  VNAME = new Map();
  try {
    for (const e of notes.values()) {
      for (const [t, s] of Object.entries(e?.vnames || {})) {
        if (s) {
          VNAME.set(t, s);
        }
      }
    }
  } catch (e) {}
}
function versionLabel(e) {
  {
    const t = VNAME.get(normName(e));
    if (t) {
      return t;
    }
  }
  e = e.toLowerCase();
  const t = [];
  const s = e.match(/maj\s*mix\s*(\d+)|mix\s*(\d+)/);
  if (s) {
    t.push("Mix " + (s[1] || s[2]));
  } else if (/mix/.test(e)) {
    t.push("Mix");
  }
  [
    [/master|mstr|\bm\d\b/, "Master"],
    [/\bref\b|ref\d/, "Ref"],
    [/rough/, "Rough"],
    [/demo/, "Demo"],
    [/edit/, "Edit"],
    [/reverb/, "Reverb"],
    [/\binst/, "Instrumental"],
    [/acap/, "Acapella"],
    [/clean/, "Clean"],
    [/unmixed/, "Unmixed"],
  ].forEach(([s, a]) => {
    if (s.test(e)) {
      t.push(a);
    }
  });
  const a = speedInfo(e);
  if (a) {
    t.push(a.label);
  }
  if (/_\d+\.[a-z0-9]+$/.test(e)) {
    t.push("Alt " + e.match(/_(\d+)\.[a-z0-9]+$/)[1]);
  }
  const n = (e.match(/\.(wav|mp3|aiff?|m4a|flac)$/) || [])[1];
  return (t.join(" · ") || "Bounce") + (n ? " · " + n.toUpperCase() : "");
}
const PROF = window.MV_PROFILE || null;
if (PROF) {
  const e = (PROF.artist || "My") + " Vault";
  document.title = e;
  addEventListener("DOMContentLoaded", () => {});
  queueMicrotask(() => {
    const t = document.getElementById("brand");
    if (t) {
      t.textContent = e;
    }
    const s = document.getElementById("brandm");
    if (s) {
      s.textContent = (PROF.artist || "V")[0].toUpperCase();
    }
  });
}
const ARTIST = PROF ? PROF.artist : "Maj";
const APPNAME = window.MV_CLIENTS ? "Maj Clients" : PROF ? PROF.artist + " Vault" : "Maj Vault";
if (window.MV_CLIENTS) {
  queueMicrotask(() => {
    document.title = "Maj Clients";
    const e = document.getElementById("brand");
    if (e) {
      e.textContent = "Maj Clients";
    }
    const t = document.getElementById("brandm");
    if (t) {
      t.textContent = "C";
    }
  });
}
const CLIENTS = !!window.MV_CLIENTS;
const ROLES = CLIENTS
  ? {
      artist: "All songs",
      review: "No artist name",
      other: "Beats, takes & other",
      hidden: "Your own / not a client",
      contacts: "Contacts & groups",
    }
  : {
      artist: "My songs",
      mix: "Mix credits",
      review: "Needs a look",
      hidden: "Not mine",
      contacts: "Contacts & groups",
      kmaj: PROF ? "Excluded" : "Hidden K-Maj",
    };
let songs = new Map();
let vaultFiles = [];
let vaultState = "connecting";
let lastSync = null;
let MACNAME = (D.scan && D.scan.mac) || "";
let beatsIdx = {};
const wavesIdx = new Map();
const beatFor = (e) =>
  beatsIdx[songKey(e.title)] || beatsIdx[songKey(e.versions[e.versions.length - 1]?.name || "")] || null;
const macName = () => MACNAME || (bgLast !== undefined && bgLast && (bgLast.mac_name || bgLast.mac)) || "your Mac";
let sessions = (D.scan && D.scan.sessions) || [];
let sessVols = (D.scan && D.scan.volumes) || {};
let sessUpdated = (D.scan && D.scan.updated) || "";
let manifest = new Map();
let emailIdx = new Map();
let dayIdx = new Map();
let RX_K = /\bk[\s\-_]*maj\b|kaiden[\s_\-]*maj|\bkmaj/gi;
let RX_KEY = /(?<![a-z0-9])[a-g][#b]?[\s\-]?maj(or)?(?![a-z])/gi;
let RX_MIX = /maj\s*mix|majmix|\(maj\)|\bmaj\s+edit\b|maj\s+mastered|mastered\s+maj/i;
let RX_ART = /(?<![a-z])(lil[\s_\-]*)?maj(?![a-z])/i;
let RX_LOOSE = /maj/i;
let RX_REAL = /majarali/gi;
if (PROF) {
  const e = (e) =>
    e
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replace(/\s+/g, "[\\s_\\-.]*");
  const t = (PROF.aliases || []).filter(Boolean).map(e).join("|") || "(?!)";
  RX_ART = new RegExp(`(?<![a-z0-9])(${t})(?![a-z0-9])`, "i");
  RX_MIX = new RegExp(`(?<![a-z0-9])(${t})\\s*(mix|mixed|edit|master(ed)?)\\b|(mixed|mastered)\\s+by\\s+(${t})`, "i");
  RX_LOOSE = new RegExp(`(${t})`, "i");
  RX_K = (PROF.exclude || []).filter(Boolean).length
    ? new RegExp(`(?<![a-z0-9])(${PROF.exclude.filter(Boolean).map(e).join("|")})(?![a-z0-9])`, "gi")
    : /(?!)/g;
  RX_KEY = /(?!)/g;
  RX_REAL = PROF.legal ? new RegExp(e(PROF.legal), "gi") : /(?!)/g;
}
function creditOf(e) {
  const t = String(e).replace(RX_K, " ").replace(RX_REAL, " ").replace(RX_KEY, " ");
  if (RX_MIX.test(t)) {
    return "mix";
  }
  if (RX_ART.test(t)) {
    if (new RegExp(RX_K.source, "i").test(e)) {
      const e = t.split(" - ")[0];
      if (!RX_ART.test(e) && !/\b(ft\.?|feat\.?|x)\s+(lil\s*)?maj\b/i.test(t)) {
        return "review";
      }
    }
    return "artist";
  }
  if (RX_LOOSE.test(t)) {
    return "review";
  } else {
    return null;
  }
}
let driveRows = [];
let liveRows = [];
let claimed = new Set();
let moves = new Map();
const claimKey = (e) => normName(e).replace(/\.[a-z0-9]+$/, "");
const GENERIC =
  /^(beat|beats|untitled|audio|song|demo|idea|instrumental|inst|mix|master|ref|track|recording|new recording|voice memo|voice|memo|test|bounce|final|ok|yes|no|\d+|track \d+|audio \d+|recording \d+|new recording \d+|voice memo \d+|untitled \d+|[a-z])$/;
function coreKey(e) {
  const t = songKey(String(e).replace(new RegExp(RX_ART.source, "gi"), " "))
    .replace(/\b(x|and|ft|feat|w)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (t.length < 4 || GENERIC.test(t)) {
    return "";
  } else {
    return t;
  }
}
const FWD = /^\s*(fwd?|fw|tr|wg)\s*:/i;
function sameAudio(e, t) {
  if (e.md5 && t.md5) {
    return e.md5 === t.md5;
  } else if (e.sha1 && t.sha1) {
    return e.sha1 === t.sha1;
  } else {
    return (
      (e.src !== "V" || t.src !== "V") &&
      (e.src !== "L" || t.src !== "L" || e.path === t.path) &&
      e.src !== "S" &&
      t.src !== "S" &&
      (!e.size || !t.size || Math.abs(e.size - t.size) <= 64)
    );
  }
}
const copyLabel = (e) => {
  const t = e.some((e) => FWD.test(e.subject || ""));
  const s = e.length;
  return `+${s} ${t ? (s > 1 ? "forwards" : "forward") : s > 1 ? "copies" : "copy"}`;
};
function foldCopies(e) {
  const t = (e) => e.date || "";
  const s = new Map();
  const a = [];
  const n = [...e].sort((e, s) => FWD.test(e.subject || "") - FWD.test(s.subject || "") || t(e).localeCompare(t(s)));
  for (const e of n) {
    const n = e.name.toLowerCase().trim();
    const o = s.get(n) || [];
    const i = o.find((t) => sameAudio(t, e));
    if (i) {
      (i.copies = i.copies || []).push({
        src: e.src,
        date: e.date,
        who: e.who,
        subject: e.subject,
        gmail: e.gmail,
        acct: e.acct,
      });
      if (t(e) && t(e) < t(i) && !FWD.test(e.subject || "")) {
        i.date = e.date;
      }
      if (!i.id && e.id) {
        Object.assign(i, {
          id: e.id,
          src: e.src === "V" ? "V" : e.src,
          vfile: e.vfile || i.vfile,
          view: e.view || i.view,
        });
      }
      for (const t of ["size", "md5", "sha1", "tid", "mid", "aid", "path", "session", "volume"]) {
        if (!i[t] && e[t]) {
          i[t] = e[t];
        }
      }
      if (e.src === "V" && i.src !== "V") {
        i.src = "V";
        i.id = e.id;
        i.vfile = e.vfile;
      }
      if (i.unclaimed && !e.unclaimed) {
        i.unclaimed = false;
      }
    } else {
      o.push(e);
      s.set(n, o);
      a.push(e);
    }
  }
  return a;
}
let anIdx = new Map();
let anUpdated = "";
const fmtLocal = new Map();
const anOf = (e) => (e && anIdx.get(normName(e.name))) || null;
const SHARP = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
const SH2 = ["c", "c#", "d", "d#", "e", "f", "f#", "g", "g#", "a", "a#", "b"];
const FL2 = ["c", "db", "d", "eb", "e", "f", "gb", "g", "ab", "a", "bb", "b"];
const keyShort = (e) => (e ? SHARP[e.tonic] + (e.mode === "minor" ? "m" : "") : "");
const sureWord = (e) => (e >= 0.8 ? "sure" : e >= 0.55 ? "likely" : "best guess");
function songAn(e, t) {
  let s = null;
  try {
    s = mainVersion(e, t);
  } catch (e) {}
  const a = anOf(s);
  if (a && (a.bpm || a.key || a.styles)) {
    return a;
  }
  for (const e of [...t.versions].reverse()) {
    const t = anOf(e);
    if (t && (t.bpm || t.key || t.styles)) {
      return t;
    }
  }
  return a;
}
function applyAn() {
  for (const [e, t] of songs) {
    const s = songAn(e, t);
    t.an = s || null;
    t.bpm = s?.bpm?.bpm || null;
    t.keyA = s?.key || null;
    t.styles = (s?.styles || []).map((e) => e[0]);
    if (!s) {
      continue;
    }
    const a = t.keyA
      ? [
          t.keyA.mode === "minor" ? "minor" : "major",
          ...[SH2, FL2].flatMap((e) => {
            const s = e[t.keyA.tonic];
            if (t.keyA.mode === "minor") {
              return [s + "m", s + "min", s + " minor", s + " min"];
            } else {
              return [s + "maj", s + " major", s + " maj", s];
            }
          }),
          t.keyA.camelot.toLowerCase(),
          t.keyA.key.toLowerCase(),
        ]
      : [];
    if (t.hay0 == null) {
      t.hay0 = t.hay;
    }
    t.hay =
      t.hay0 +
      " " +
      [
        t.bpm ? `${t.bpm} bpm ${t.bpm}bpm` : "",
        ...a,
        ...t.styles,
        s.genre || "",
        ...(s.moods || []).map((e) => e[0]),
        ...(s.like || []).map((e) => "like " + e.toLowerCase()),
        s.beat ? s.beat.toLowerCase() : "",
      ].join(" ");
  }
}
function setAnalysis(e) {
  anIdx = new Map(Object.entries(e.files || {}).map(([e, t]) => [e, t]));
  anUpdated = e.updated || "";
  if (webAn !== undefined) {
    for (const [e, t] of webAn) {
      if (!anIdx.has(e)) {
        anIdx.set(e, t);
      }
    }
  }
  applyAn();
}
const khz = (e) => (e ? (e / 1000).toFixed(1).replace(/\.0$/, "") + " kHz" : "");
// ====================================================================================================
// Version labels and badges
// ====================================================================================================
function fmtBadge(e) {
  const t = anOf(e);
  const s = (t && t.fmt) || fmtLocal.get(normName(e.name));
  if (!s || !s.rate) {
    return "";
  }
  const a =
    s.lossless === false
      ? `${s.kbps ? s.kbps + " kbps · " : ""}${khz(s.rate)}`
      : `${s.bits ? s.bits + "-bit" + (s.float || /pcm_f/.test(s.codec || "") ? " float" : "") + " · " : ""}${khz(s.rate)}`;
  const n = (t && t.rb) || s.rb;
  const o = [
    `File: ${(s.codec || "").replace(/^pcm_/, "PCM ")}${s.bits ? ", " + s.bits + "-bit" : ""}, ${khz(s.rate)}${s.kbps ? ", " + s.kbps + " kbps" : ""}${s.channels ? ", " + s.channels : ""}`,
    n ? `Bits really used: ${n}` : "",
    t && t.bw ? `Sound reaches ${t.bw} kHz` : "",
    t && t.verdict ? t.verdict[0].toUpperCase() + t.verdict.slice(1) : "",
    t && t.sess && t.sess.rate && t.sess.rate !== s.rate ? `Its Pro Tools session runs at ${khz(t.sess.rate)}` : "",
    !t && s.here ? "Read on this device" : "",
  ]
    .filter(Boolean)
    .join("\n");
  const i = [];
  if (n && s.bits && n < s.bits && !/pcm_f/.test(s.codec || "")) {
    i.push(`really ${n}-bit`);
  }
  if (t && t.flag === "lossy") {
    i.push("from an MP3");
  }
  if (t && t.flag === "lossy?") {
    i.push("maybe from an MP3");
  }
  if (t && t.flag === "upsampled") {
    i.push(t.rr ? `really ${khz(t.rr)}` : "upsampled");
  }
  return `<span class="b fmt" title="${esc(o)}">${esc(a)}</span>${i.map((e) => `<span class="b warn" title="${esc(o)}">⚠ ${esc(e)}</span>`).join("")}`;
}
function readFormat(e) {
  const t = new Uint8Array(e);
  const s = new DataView(e);
  const a = (e) => String.fromCharCode(t[e], t[e + 1], t[e + 2], t[e + 3]);
  try {
    if ((a(0) === "RIFF" || a(0) === "RF64") && a(8) === "WAVE") {
      let e = 12;
      let n = null;
      while (e + 8 <= t.length) {
        const o = a(e);
        const i = s.getUint32(e + 4, true);
        if (o === "fmt ") {
          let t = s.getUint16(e + 8, true);
          const a = s.getUint16(e + 10, true);
          const o = s.getUint32(e + 12, true);
          const r = s.getUint16(e + 22, true);
          if (t === 65534 && i >= 40) {
            t = s.getUint16(e + 32, true);
          }
          n = {
            codec: t === 3 ? "pcm_f" + r + "le" : "pcm_s" + r + "le",
            rate: o,
            bits: r,
            channels: a === 1 ? "mono" : a === 2 ? "stereo" : a + " ch",
            lossless: true,
            float: t === 3,
          };
        }
        if (o === "data" && n && !n.float && (n.bits === 24 || n.bits === 32 || n.bits === 16)) {
          const s = n.bits / 8;
          const a = e + 8 + Math.floor(Math.min(i, t.length - e - 8) / 2 / s) * s;
          const o = Math.min(t.length, a + 3000000);
          let r = 0;
          for (let e = a; e + s <= o; e += s) {
            r |=
              s === 2
                ? t[e] | (t[e + 1] << 8)
                : s === 3
                  ? t[e] | (t[e + 1] << 8) | (t[e + 2] << 16)
                  : t[e] | (t[e + 1] << 8) | (t[e + 2] << 16) | (t[e + 3] << 24);
            if (r & 1) {
              break;
            }
          }
          if (r) {
            let e = 0;
            while (!((r >>> e) & 1) && e < n.bits) {
              e++;
            }
            n.rb = n.bits - e;
          }
          break;
        }
        e += 8 + i + (i & 1);
        if (i > t.length) {
          break;
        }
      }
      return n;
    }
    if (a(0) === "fLaC") {
      const e = (t[18] << 12) | (t[19] << 4) | (t[20] >> 4);
      const s = 1 + ((t[20] >> 1) & 7);
      return {
        codec: "flac",
        rate: e,
        bits: 1 + (((t[20] & 1) << 4) | (t[21] >> 4)),
        channels: s === 2 ? "stereo" : s + " ch",
        lossless: true,
      };
    }
    if (a(0) === "FORM") {
      let e = 12;
      while (e + 8 < t.length) {
        const t = a(e);
        const n = s.getUint32(e + 4);
        if (t === "COMM") {
          const t = s.getInt16(e + 14);
          const a = s.getUint16(e + 16) & 32767;
          const n = s.getUint32(e + 18);
          return {
            codec: "pcm_s" + t + "be",
            rate: Math.round(n * Math.pow(2, a - 16383 - 31)),
            bits: t,
            lossless: true,
          };
        }
        e += 8 + n + (n & 1);
      }
    }
    let e = 0;
    for (
      a(0).startsWith("ID3") &&
      (e = 10 + (((t[6] & 127) << 21) | ((t[7] & 127) << 14) | ((t[8] & 127) << 7) | (t[9] & 127)));
      e < Math.min(t.length - 4, e + 65536);
      e++
    ) {
      if (t[e] === 255 && !(~t[e + 1] & 224)) {
        const s = (t[e + 1] >> 3) & 3;
        const a = (t[e + 1] >> 1) & 3;
        const n = t[e + 2] >> 4;
        const o = (t[e + 2] >> 2) & 3;
        if (a !== 1 || n === 0 || n === 15 || o === 3) {
          continue;
        }
        const i = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
        const r = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
        const l = {
          3: [44100, 48000, 32000],
          2: [22050, 24000, 16000],
          0: [11025, 12000, 8000],
        };
        if (!l[s]) {
          continue;
        }
        return {
          codec: "mp3",
          rate: l[s][o],
          kbps: (s === 3 ? i : r)[n],
          lossless: false,
        };
      }
    }
  } catch (e) {}
  return null;
}
let fmtSaveT = null;
async function noteFormat(e, t, s) {
  const a = normName(e.name);
  if (!fmtLocal.has(a) || fmtLocal.get(a).rb === undefined) {
    try {
      let e = null;
      if (t) {
        e = await (t.size > 8000000 ? new Blob([t.slice(0, 8000000)]) : t).arrayBuffer();
      } else if (s) {
        const t = await fetch(s, {
          headers: {
            Range: "bytes=0-262143",
          },
        });
        if (t.ok || t.status === 206) {
          e = await t.arrayBuffer();
        }
      }
      const n = e && readFormat(e);
      if (!n) {
        return;
      }
      n.here = true;
      fmtLocal.set(a, n);
      clearTimeout(fmtSaveT);
      fmtSaveT = setTimeout(() => {
        metaPut("fmtlocal", Object.fromEntries(fmtLocal)).catch?.(() => {});
      }, 800);
      if (open.size) {
        draw();
      }
    } catch (e) {}
  }
}
(async () => {
  try {
    const e = await metaGet("fmtlocal");
    if (e) {
      for (const [t, s] of Object.entries(e)) {
        fmtLocal.set(t, s);
      }
    }
  } catch (e) {}
})();
const decodeEmb = (e) => {
  try {
    const t = atob(e);
    const s = new Float32Array(t.length);
    let a = 0;
    for (let e = 0; e < t.length; e++) {
      let n = t.charCodeAt(e);
      if (n > 127) {
        n -= 256;
      }
      s[e] = n;
      a += n * n;
    }
    a = Math.sqrt(a) || 1;
    for (let e = 0; e < s.length; e++) {
      s[e] /= a;
    }
    return s;
  } catch (e) {
    return null;
  }
};
const embCache = new Map();
const embOf = (e) =>
  e && e.emb ? (embCache.has(e.emb) || embCache.set(e.emb, decodeEmb(e.emb)), embCache.get(e.emb)) : null;
function soundAlike(e, t, s = 6) {
  const a = embOf(t.an);
  if (!a) {
    return [];
  }
  const n = [];
  for (const [t, s] of songs) {
    if (t === e || s.role !== "artist" || !s.an) {
      continue;
    }
    const o = embOf(s.an);
    if (!o || o.length !== a.length) {
      continue;
    }
    let i = 0;
    for (let e = 0; e < o.length; e++) {
      i += o[e] * a[e];
    }
    n.push([t, i]);
  }
  return n.sort((e, t) => t[1] - e[1]).slice(0, s);
}
function soundPane(e, t) {
  const s = t.an;
  const a = [...t.versions]
    .reverse()
    .filter((e) => AUDIO.test(e.name))
    .map(
      (e) =>
        `<div class="frow"><span class="fn">${esc(e.name)}</span><span>${fmtBadge(e) || '<span class="note">not read yet</span>'}</span></div>`,
    )
    .join("");
  if (!s) {
    return `<div class="pane snd"><p class="note">${anIdx.size ? "This song hasn’t been analysed yet." : "Tempo, key and genre are worked out on " + esc(macName()) + " in the background, after the Maj Vault update."} ${t.gmailOnly ? "It’s only in Gmail: copy it into the Vault (Add songs) so your Mac can listen to it." : ""}</p>${a ? `<h4>Files</h4><div class="ftab">${a}</div>` : ""}</div>`;
  }
  const n = s.bpm;
  const o = s.key;
  const i = (e, t) => {
    const s = new Map();
    for (const t of e || []) {
      const e = t.src.replace(/ \((edma|bgate|temperley|krumhansl|TempoCNN|Percival)\)$/, "");
      if (!s.has(e)) {
        s.set(e, []);
      }
      s.get(e).push(t);
    }
    return [...s]
      .map(([e, s]) => {
        const a = s.filter((e) => e.agrees).length;
        const n = s[0][t];
        return `<li class="${a ? "ok" : "no"}">${a ? "✓" : "✗"} ${esc(e[0].toUpperCase() + e.slice(1))}: ${esc(String(n))}${s.length > 1 ? ` <small>(${a} of ${s.length} methods agree)</small>` : ""}</li>`;
      })
      .join("");
  };
  const r =
    n && n.alt ? ` <small>${n.alt.why === "half-time" ? "half-time feel" : "double-time"}: ${n.alt.bpm}</small>` : "";
  const l = s.like || [];
  const c = (noteOf(e) || {}).likeAI;
  const d = soundAlike(e, t);
  return `<div class="pane snd">\n    <div class="sbig">${n ? `<div class="sb"><b>${n.bpm}</b><span>BPM${r}</span><em class="${n.conf >= 0.8 ? "ok" : n.conf >= 0.55 ? "mid" : "lo"}">${sureWord(n.conf)}</em></div>` : ""}${o ? `<div class="sb"><b>${esc(keyShort(o))}</b><span>${esc(o.key)} · ${esc(o.camelot)}${o.or ? `<br><small>or ${esc(o.or)}</small>` : ""}</span><em class="${o.conf >= 0.8 ? "ok" : o.conf >= 0.55 ? "mid" : "lo"}">${sureWord(o.conf)}</em></div>` : ""}${s.genre ? `<div class="sb"><b class="g">${esc((s.styles || [])[0]?.[0] || s.genre)}</b><span>${esc(s.genre)}</span></div>` : ""}</div>\n    ${n && n.conflict ? `<p class="cfl">⚠ Tempo: ${esc(n.conflict)}. ${n.alt ? "It can be the same groove counted in half or double time." : "Check by ear and fix the name if it’s wrong."}</p>` : ""}${o && o.conflict ? `<p class="cfl">⚠ Key: ${esc(o.conflict)}. Producers sometimes label the key of the loop before the bass changes it; trust your ear.</p>` : ""}\n    <div class="scol"><div><h4>How the tempo was found</h4><ul class="srcs">${i(n && n.sources, "bpm")}</ul></div><div><h4>How the key was found</h4><ul class="srcs">${i(o && o.sources, "key")}</ul></div></div>\n    ${s.sess ? `<p class="note">Pro Tools session “${esc(s.sess.name || "")}”: ${s.sess.tempo ? s.sess.tempo + " BPM" + (s.sess.tempo_set ? "" : " (the default, never set)") : ""}${s.sess.rate ? " · " + khz(s.sess.rate) : ""}${s.sess.bits ? " · " + s.sess.bits + (s.sess.bits === 32 ? "-bit float" : "-bit") : ""}${s.beat ? " · beat: " + esc(s.beat) : ""}</p>` : s.beat ? `<p class="note">Beat: ${esc(s.beat)}</p>` : ""}\n    ${(s.styles || []).length ? `<h4>Genre</h4><div class="sty">${s.styles.map(([e, t, s]) => `<div class="row"><span>${esc(e)} <small class="here">${esc(s)}</small></span><span class="meter" title="${Math.round(t * 100)}%"><i style="width:${Math.min(100, Math.round(t * 180))}%"></i></span></div>`).join("")}</div>` : ""}\n    ${(s.moods || []).length || s.dance != null || s.voice != null ? `<div class="chips">${(s.moods || []).map(([e]) => `<span class="b">${esc(e)}</span>`).join("")}${s.dance != null ? `<span class="b">danceable ${Math.round(s.dance * 100)}%</span>` : ""}${s.voice != null ? `<span class="b">${s.voice >= 0.5 ? "vocals" : "instrumental"}</span>` : ""}</div>` : ""}\n    ${l.length || c ? `<h4>Sounds like</h4><div class="chips">${l.map((e) => `<span class="b like">${esc(e)}</span>`).join("")}</div>${c ? `<p class="note">${esc(c)}</p>` : ""}` : ""}\n    ${sample && !PROF ? `<button class="btn" type="button" data-likeai="${esc(e)}">More artists like this (Claude reads only these words, never the audio)</button>` : ""}\n    ${d.length ? `<h4>Your songs that sound like it</h4><div class="sim">${d.map(([e, t]) => `<div class="row"><span><button class="jump" type="button" data-jump="${esc(e)}">${esc(songs.get(e).plate || songs.get(e).title)}</button></span><span class="meter" title="${Math.round(t * 100)}% alike"><i style="width:${Math.max(4, Math.min(100, Math.round((t - 0.3) * 140)))}%"></i></span></div>`).join("")}</div>` : ""}\n    <h4>Files</h4><div class="ftab">${a}</div>\n    <p class="note">Worked out on ${esc(macName())}${anUpdated ? " · " + fmtD(anUpdated) : ""}. No audio leaves your Mac.</p>\n  </div>`;
}
async function likeAI(e, t) {
  const s = songs.get(e);
  const a = s && s.an;
  if (!a || !sample) {
    return;
  }
  t.disabled = true;
  t.textContent = "Asking…";
  const n = `A private music catalogue. Suggest 6 well-known artists whose sound is closest to this song, from these facts only (no audio). Reply with ONE line: artist names separated by commas, then " — " and a short reason (under 20 words).\nTITLE: ${s.plate || s.title}\nGENRE STYLES (from audio analysis, with strength): ${(a.styles || []).map((e) => e[0] + " " + Math.round(e[1] * 100) + "%").join(", ")}\nTEMPO: ${a.bpm ? a.bpm.bpm + " BPM" : "unknown"}\nKEY: ${a.key ? a.key.key : "unknown"}\nMOODS: ${(a.moods || []).map((e) => e[0]).join(", ") || "none"}\nARTIST: ${ARTIST}, from Toronto.`;
  try {
    const t = await sample(n, {
      modelTier: "quick",
    });
    const s = String(t.text || "")
      .trim()
      .split("\n")[0]
      .slice(0, 300);
    await writeNote(e, {
      likeAI: s,
    });
    draw();
  } catch (e) {
    toast("Claude didn’t answer: " + (e?.message || e?.code || "error"));
    t.disabled = false;
    t.textContent = "More artists like this";
  }
}
function nameplate(e) {
  const t = e.versions.filter((e) => e.src !== "S");
  const s = t.find((e) => !speedInfo(e.name)) || t[0] || e.versions[0];
  if (!s) {
    return e.title;
  }
  let a = String(s.name)
    .replace(/^\d{4}-\d{2}-\d{2} \d{4} · /, "")
    .replace(/\.[a-z0-9]{2,5}$/i, "")
    .replace(/_\d+$/, "");
  if (speedInfo(s.name)) {
    for (const e of SPEEDPAT) {
      a = a.replace(e, " ");
    }
    a = a.replace(/\s-\d+(?:\.\d+)?(?=$|[^a-z\d])/gi, " ");
  }
  a = a
    .replace(/\(\s*\)|\[\s*\]/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/[\s\-_.,+]+$/, "")
    .trim();
  if (a.length >= 2) {
    return a;
  } else {
    return e.title;
  }
}
let artistsDoc = {
  merge: {},
  names: {},
  updated: "",
};
try {
  const e = localStorage.getItem("mc-artists");
  if (e) {
    artistsDoc = {
      ...artistsDoc,
      ...JSON.parse(e),
    };
  }
} catch (e) {}
let artistFilter = null;
let clientsSort = "recent";
let clientsQ = "";
const akeyOf = (e) =>
  String(e || "")
    .toLowerCase()
    .replace(/^the\s+/, "")
    .replace(/[^a-z0-9]/g, "");
const NOT_ARTIST =
  /^(beat|beats|untitled|audio|track|song|mix|master|mastered|final|rough|demo|ref|reference|instrumental|inst|session|bounce|new|copy|vocals?|acapella|acap|stems?|bpm|prod|record(ing)?|voice memo|intro|outro|hook|verse|chorus|freestyle|snippet|test|edit|clean|dirty|v\d+|\d+|[a-z])$/i;
const isMe = (e) => {
  const t = String(e).replace(RX_K, " ").replace(RX_REAL, " ");
  RX_K.lastIndex = 0;
  RX_REAL.lastIndex = 0;
  return RX_ART.test(t);
};
const isK = (e) =>
  new RegExp(RX_K.source, "i").test(String(e)) &&
  String(e)
    .replace(new RegExp(RX_K.source, "gi"), "")
    .replace(/[^a-z0-9]/gi, "").length < 2;
const DATEISH =
  /^(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*\d{0,2}(?:st|nd|rd|th)?(?:[\s,.\-]*\d{2,4})?|(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*(?:day)?(?:\s*\d+)?|\d{1,4}(?:[\s.\-\/]+\d{1,4}){1,2}|sesh(?:ion)?\s*\d*|day\s*\d+|take\s*\d+|today|tonight|late\s*night|night\s*\d*|morning|studio(?:\s*\d+)?|vivid(?:\s*\d+)?)$/i;
const validArtist = (e) =>
  (e = String(e || "").trim()).length >= 2 &&
  e.length <= 40 &&
  /[a-z]/i.test(e) &&
  !NOT_ARTIST.test(e) &&
  !DATEISH.test(e) &&
  !/^\d{1,4}[\s\-_.]*\d{0,4}$/.test(e) &&
  !/\b(bpm|khz|bit)\b/i.test(e);
function splitArtists(e) {
  let t = String(e)
    .replace(/^\d{4}-\d{2}-\d{2} \d{4} · /, "")
    .replace(/\.[a-z0-9]{2,5}$/i, "")
    .replace(/_+/g, " ")
    .trim();
  const s = t.match(/^(.{2,70}?)\s*[-–—]+\s+(?=[^\s\d+\-])\S/) || t.match(/^(.{2,70}?)\s+[-–—]+(?=[A-Za-z])\S/);
  if (!s) {
    return null;
  }
  const a = s[1]
    .replace(/\((?:prod|ft|feat)[^)]*\)/gi, "")
    .split(/\s+(?:x|&|and|ft\.?|feat\.?|w\/|with)\s+|\s*,\s*/i)
    .map((e) => e.replace(/[()\[\]]/g, "").trim())
    .filter(Boolean);
  if (a.length) {
    return {
      all: a,
      rest: t.slice(s[0].length - 1).trim(),
    };
  } else {
    return null;
  }
}
const FREEBEAT =
  /\[?\(?\s*free\s*\)?\]?[\s_\-]*(for\s*profit|type\s*beat|beat|instrumental|\w+\s+type)|\btype\s*beat\b|\bfree\s*for\s*profit\b|\(\s*free\s*\)|\[\s*free\s*\]|\bfree\s+(dl|download)\b|\bnon[\s\-]*profit\b/i;
function clientRole(e) {
  const t = String(e);
  const s = RX_MIX.test(t.replace(RX_K, " "));
  RX_K.lastIndex = 0;
  if (FREEBEAT.test(t) && !s) {
    return {
      role: "hidden",
      why: "free / type beat",
    };
  }
  const a = splitArtists(t);
  if (a) {
    const e = a.all[0];
    if (isK(e)) {
      return {
        role: "hidden",
      };
    }
    if (isMe(e)) {
      const e = a.all.find((e) => !isMe(e) && !isK(e) && validArtist(e));
      if (s && e) {
        return {
          role: "artist",
          artist: e,
          feat: true,
          mix: s,
        };
      } else {
        return {
          role: "hidden",
        };
      }
    }
    if (/\b(type\s*beat|beat|instrumental|prod|riddim)\b/i.test(e)) {
      return {
        role: "review",
      };
    }
    if (RX_LOOSE.test(String(e).replace(RX_K, " ")) && !s) {
      RX_K.lastIndex = 0;
      return {
        role: "review",
      };
    }
    if (validArtist(e)) {
      return {
        role: "artist",
        artist: e,
        feat: a.all.some(isMe) || /\b(ft|feat|featuring|w)\.?\s+(lil[\s_\-]*)?maj\b/i.test(t.replace(RX_K, " ")),
        mix: s,
      };
    }
  }
  if (s || (creditOf(t) !== "artist" && creditOf(t) !== "review")) {
    if (new RegExp(RX_K.source, "i").test(t) && !s) {
      return {
        role: "hidden",
      };
    } else {
      return {
        role: "review",
        mix: s,
      };
    }
  } else {
    return {
      role: "hidden",
    };
  }
}
const KIND_L = {
  take: "Takes & ADR",
  beat: "Beats",
  misc: "Other audio",
};
function otherKind(e) {
  const t = String(e.name || "").replace(/\.[a-z0-9]{2,5}$/i, "");
  const s = (String(e.name).match(/\.([a-z0-9]{2,5})$/i) || [])[1] || "";
  if (
    /\b(adr|dialog(ue)?|vo\b|voice\s*over|scene\s*\d+|line\s*\d+|wild\s*track|room\s*tone|walla|foley)\b/i.test(t) ||
    /^(audio|vox|vocal|lead|bv|adlib|dbl|double|harm|gtr|bass|kick|snare|keys|track|take|tk|comp|punch|print|bus|mic|room)[\s_\-]*\d*([\s_.\-]+\d+)+$/i.test(
      t,
    ) ||
    /\b(take|tk)\s*\d+\b/i.test(t) ||
    (/_\d{2,3}$/.test(t) && /^(audio|vox|vocal|track|lead|mic)/i.test(t)) ||
    /\.(l|r)$/i.test(t) ||
    /\b(stems?|multitracks?|raw vocals?|dry vocals?)\b/i.test(t)
  ) {
    return "take";
  } else if (
    /\b(type\s*beat|beats?|instrumental|inst|prod\.?|prod\s*by|\d{2,3}\s*bpm|riddim|loops?|samples?|drum\s*kit|808s?)\b/i.test(
      t,
    ) ||
    /@\w/.test(t)
  ) {
    return "beat";
  } else if (
    /^(new\s+recording|recording|voice\s*memo|memo|audio\s*recording|untitled|snippet|clip|test|idea)\b[\s\d_\-().]*$/i.test(
      t,
    ) ||
    (/^m4a|amr|3gp|caf$/i.test(s) && !/[a-z]{4,}\s*[-–]\s*\w/i.test(t)) ||
    (e.size && e.size < 300000)
  ) {
    return "misc";
  } else {
    return null;
  }
}
function coreArtist(e) {
  let t = String(e || "");
  for (let e = 0; e < 2; e++) {
    t = t.replace(/^(lil|lilz|yung|young|yng|big|the|dj|mc|its|itz|official)(?=[a-z0-9]{3,})/, "");
  }
  t = t.replace(/(music|official|tv|ent|entertainment|gang|beats|records|official\d*)$/, "");
  if (t.length >= 2) {
    return t;
  } else {
    return String(e || "");
  }
}
function editDistance(e, t, s = 3) {
  if (Math.abs(e.length - t.length) > s) {
    return s + 1;
  }
  let a = Array.from(
    {
      length: t.length + 1,
    },
    (e, t) => t,
  );
  for (let n = 1; n <= e.length; n++) {
    const o = [n];
    let i = n;
    for (let s = 1; s <= t.length; s++) {
      o[s] = Math.min(a[s] + 1, o[s - 1] + 1, a[s - 1] + (e[n - 1] === t[s - 1] ? 0 : 1));
      if (o[s] < i) {
        i = o[s];
      }
    }
    if (i > s) {
      return s + 1;
    }
    a = o;
  }
  return a[t.length];
}
let clientsMaybe = [];
function canonArtist(e) {
  const t = new Set();
  while (artistsDoc.merge[e] && !t.has(e)) {
    t.add(e);
    e = artistsDoc.merge[e];
  }
  return e;
}
// Which client a session belongs to, from where it's kept:
//   ".../PT Clients Sessions/<client>/...", ".../Basement Sounds Pro Tools Archive/<client>/...",
//   ".../J9 Sessions Archive/<client>/...", ".../Logic Project Archives (HD)/<client>/...".
// Folders named after Maj himself are his own songs, not a client.
const clientFolder = (e) => {
  const s = String(e || "");
  const t =
    s.match(/clients?\s*sessions?\s*\/([^/]+)/i) ||
    s.match(/(?:pro\s*tools|sessions?)\s+archives?\s*\/([^/]+)/i) ||
    s.match(/logic\s+project\s+archives?[^/]*\/([^/]+)/i) ||
    s.match(/\barchive\s*\/([^/]+)/i);
  const name = t ? t[1].trim() : "";
  if (!name || /^(lil\s*)?maj\b|^majbook|archive|templates?$/i.test(name)) {
    return "";
  }
  return name;
};
function buildClientsModel() {
  songs = new Map();
  const e = String(window.MV_EMAIL || ACCT || "").toLowerCase();
  const t = (e) =>
    String(e || "")
      .toLowerCase()
      .replace(/^.*<([^>]+)>.*$/, "$1")
      .trim();
  const s = [];
  const a = (e) => {
    const t = clientRole(e.name);
    s.push({
      v: e,
      ...t,
    });
  };
  const n = new Set();
  for (const s of liveRows) {
    if (s.sent) {
      for (const a of String(s.who || "").split(",")) {
        const s = t(a);
        if (s && s !== e) {
          n.add(s);
        }
      }
    }
  }
  const __ra = new Set();
  for (const e of liveRows) {
    if (!e.sent) {
      const r = clientRole(e.name);
      if (r.role === "artist") {
        __ra.add(t(e.who));
      }
    }
  }
  for (const e of liveRows) {
    const s = t(e.who);
    if (e.sent || n.has(s) || __ra.has(s) || s in (window.mvSenders?.() || {})) {
      a({
        src: "G",
        name: e.name,
        date: e.date,
        ts: e.ts || Date.parse(e.date + ":00Z") || 0,
        to: e.to || [t(e.who)],
        gmail: e.view,
        who: (e.sent ? "→ " : "← ") + e.who,
        subject: e.subject,
        tid: e.tid,
        sent: e.sent,
        size: +e.size || 0,
        acct: e.acct,
        mid: e.mid,
        aid: e.aid,
        live: true,
      });
    }
  }
  for (const [, , e] of D.h || []) {
    for (const t of e) {
      if (t[0] === "D") {
        a({
          src: "D",
          name: t[1],
          date: t[2],
          id: t[3],
          note: t[7],
          live: true,
        });
      }
    }
  }
  for (const e of driveRows) {
    a({
      src: "D",
      name: e.title,
      // a bounce copied into Drive today keeps its real date: Drive's "modified" is the file's own date,
      // "created" is when it was uploaded, so use whichever is earlier
      date:
        (manifest.get("file:" + String(e.title).toLowerCase() + ":" + (+e.fileSize || "")) || {}).bounced?.slice(0, 16) ||
        [e.createdTime, e.modifiedTime].filter(Boolean).sort()[0]?.slice(0, 16) ||
        "",
      id: e.id,
      size: +e.fileSize || 0,
      md5: e.md5 || "",
      mime: e.mimeType,
      view: e.viewUrl,
      who: e.mine ? "" : e.sharedBy || e.owner || "",
      note: e.mine ? "owned" : "",
      live: true,
    });
  }
  const o = new Map();
  for (const e of sessions) {
    const t = clientFolder(e.folder || e.file);
    if (!t) {
      continue;
    }
    const a = (e.name || "").trim();
    if (!a) {
      continue;
    }
    o.set(songKey(e.song || a), t);
    const n = splitArtists(a);
    const i = n && validArtist(n.all[0]) && !isMe(n.all[0]) ? n.all[0] : t;
    s.push({
      v: {
        src: "S",
        name: a + (/logic/i.test(e.app || "") ? ".logicx" : ".ptx"),
        keyName: sessKeyName(e),
        bounces: (e.bounces || []).slice(0, 12),
        date: e.modified,
        path: e.file,
        session: e.folder,
        volume: e.volume || "Mac",
        app: e.app || "Pro Tools",
      },
      role: "artist",
      artist: i,
    });
    for (const t of e.bounces || []) {
      const a = clientRole(t);
      if (a.role !== "hidden") {
        s.push({
          v: {
            src: "L",
            name: t,
            date: e.modified,
            path: (e.folder || "") + "/Bounced Files/" + t,
            session: e.folder,
            volume: e.volume || "Mac",
          },
          role: "artist",
          artist: a.artist || i,
          mix: a.mix,
        });
      }
    }
  }
  const i = new Map();
  for (const a of s) {
    if (a.role === "artist" && a.v.sent) {
      for (const s of String(a.v.who || "")
        .replace(/^→\s*/, "")
        .split(",")) {
        const n = t(s);
        if (!n || n === e) {
          continue;
        }
        if (!i.has(n)) {
          i.set(n, new Map());
        }
        const o = i.get(n);
        const r = canonArtist(akeyOf(a.artist));
        o.set(r, (o.get(r) || 0) + 1);
      }
    }
  }
  for (const x of s) {
    if (x.role !== "artist" || x.v.src !== "G" || x.v.sent || !x.artist) {
      continue;
    }
    const em = t(String(x.v.who || "").replace(/^[←→]\s*/, ""));
    if (!em || em === e) {
      continue;
    }
    if (!i.has(em)) {
      i.set(em, new Map());
    }
    const o = i.get(em);
    const k = canonArtist(akeyOf(x.artist));
    o.set(k, (o.get(k) || 0) + 1);
  }
  {
    const SR = window.mvSenders?.() || {};
    for (const x of s) {
      if (x.v.src !== "G" || x.v.sent) {
        continue;
      }
      const em = t(String(x.v.who || "").replace(/^[←→]\s*/, ""));
      if (!(em in SR)) {
        continue;
      }
      let nm = SR[em];
      if (!nm) {
        const m = i.get(em);
        nm = m && [...m].sort((a, b) => b[1] - a[1])[0]?.[0];
        nm ||= nick(em) || em.split("@")[0];
      }
      x.role = "artist";
      x.artist = nm;
      x.v.rule = em;
    }
  }
  const r = new Map();
  for (const e of s) {
    if (e.artist) {
      const t = canonArtist(akeyOf(e.artist));
      if (!r.has(t)) {
        r.set(t, new Map());
      }
      const s = r.get(t);
      s.set(e.artist, (s.get(e.artist) || 0) + 1);
    }
  }
  const l = (e) => [...(r.get(e) || new Map([[e, 1]]))].sort((e, t) => t[1] - e[1])[0][0];
  const c = (s) =>
    (s.to && s.to.length ? s.to : [String(s.who || "").replace(/^[→←]\s*/, "")]).map(t).filter((t) => t && t !== e);
  for (const e of s) {
    if (e.role === "review") {
      const t = (artistsDoc.assign || {})[fileKeyOf(e.v)] || (artistsDoc.assign || {})[claimKey(e.v.name)];
      if (t) {
        e.role = t === "__none" ? "hidden" : "artist";
        e.artist = t === "__none" ? "" : t;
        e.told = true;
        continue;
      }
      const s = o.get(songKey(e.v.name));
      if (s) {
        e.role = "artist";
        e.artist = s;
        e.v.auto = ["its session is in the “" + s + "” client folder"];
      }
    }
  }
  for (const e of s) {
    if (e.role !== "review" || e.v.src !== "G") {
      continue;
    }
    const tt = c(e.v);
    const am = tt.length === 1 && i.get(tt[0]);
    if (!am) {
      continue;
    }
    const S = [...am.values()].reduce((x, y) => x + y, 0);
    const [nn, oo] = [...am].sort((x, y) => y[1] - x[1])[0];
    if ((oo >= 2 && oo / S >= 0.6) || (oo >= 1 && oo === S)) {
      e.role = "artist";
      e.artist = l(nn);
      e.v.auto = [
        e.v.sent === false
          ? `from ${tt[0]}, who usually sends ${e.artist} songs`
          : `sent to ${tt[0]}, who gets your ${e.artist} files`,
      ];
    }
  }
  for (const e of s) {
    if (e.role === "review") {
      const t = otherKind(e.v);
      if (t) {
        e.role = "other";
        e.kind = t;
      }
    }
  }
  const d = new Map();
  for (const e of s) {
    if ((e.v.src === "G" || e.v.src === "D") && (e.role !== "hidden" || !!e.told)) {
      e.ppl = e.v.src === "G" ? c(e.v).sort().join(",") || "self" : "drive";
      e.ts = e.v.ts || Date.parse(String(e.v.date || "").length === 16 ? e.v.date + ":00Z" : e.v.date) || 0;
      if (!d.has(e.ppl)) {
        d.set(e.ppl, []);
      }
      d.get(e.ppl).push(e);
    }
  }
  const u = (e) =>
    String(e || "")
      .toLowerCase()
      .replace(/^((re|fwd?|fw)\s*:\s*)+/g, "")
      .replace(/\s+/g, " ")
      .trim();
  const p = [];
  for (const [e, t] of d) {
    t.sort((e, t) => e.ts - t.ts);
    let s = null;
    let a = null;
    for (const n of t) {
      const t = a ? n.ts - a.ts : Infinity;
      const o = s && n.v.tid && s.tids.has(n.v.tid);
      const i = t > 14400000 || (t > 5400000 && !o && u(n.v.subject) !== u(a && a.v.subject));
      if (!s || (i && !o)) {
        s = {
          ppl: e,
          items: [],
          tids: new Set(),
          start: n.ts,
          end: n.ts,
        };
        p.push(s);
      }
      s.items.push(n);
      s.end = n.ts;
      if (n.v.tid) {
        s.tids.add(n.v.tid);
      }
      n.batch = s;
      a = n;
    }
  }
  for (const e of p) {
    const t = e.items.filter((e) => e.role === "artist" && e.artist);
    const s = e.items.filter((e) => e.role === "review");
    if (!t.length || !s.length) {
      continue;
    }
    const a = new Map();
    for (const e of t) {
      const t = canonArtist(akeyOf(e.artist));
      a.set(t, (a.get(t) || 0) + 1);
    }
    const [n, o] = [...a].sort((e, t) => t[1] - e[1])[0];
    if (o / t.length >= 0.6) {
      const e = l(n);
      const a = t.find((e) => canonArtist(akeyOf(e.artist)) === n);
      for (const t of s) {
        t.role = "artist";
        t.artist = e;
        t.v.auto = [`sent in the same session as “${a.v.name.replace(/\.[a-z0-9]{2,5}$/i, "")}”`];
      }
    } else {
      e.maybe = [...a]
        .sort((e, t) => t[1] - e[1])
        .slice(0, 4)
        .map(([e]) => l(e));
    }
  }
  for (const e of s) {
    if (e.role === "review") {
      const t = c(e.v);
      const s = t.map((e) => (artistsDoc.emails || {})[e]).find(Boolean);
      if (s) {
        e.role = "artist";
        e.artist = s;
        e.v.auto = [`you said ${t[0]} is ${s}`];
        continue;
      }
      const a = t.length === 1 && i.get(t[0]);
      if (a) {
        const s = [...a.values()].reduce((e, t) => e + t, 0);
        const [n, o] = [...a].sort((e, t) => t[1] - e[1])[0];
        if ((o >= 2 && o / s >= 0.6) || (o >= 1 && o === s)) {
          e.role = "artist";
          e.artist = l(n);
          e.v.auto = [
            e.v.sent === false
              ? `from ${t[0]}, who usually sends ${e.artist} songs`
              : `sent to ${t[0]}, who gets your ${e.artist} files`,
          ];
        }
      }
    }
  }
  unnamedIdx = new Map();
  const m = (e) =>
    nick(e) || ((mailPeople && (mailPeople.list || []).find((t) => t.email === e)) || {}).name || e.split("@")[0];
  const f = (e) => {
    const t = e.getHours();
    if (t < 5) {
      return "late night";
    } else if (t < 12) {
      return "morning";
    } else if (t < 17) {
      return "afternoon";
    } else {
      return "evening";
    }
  };
  for (const e of p) {
    const t = e.items.filter((e) => e.role === "review");
    const s = e.items.filter((e) => e.role === "other");
    if (!t.length && !s.length) {
      continue;
    }
    const a = new Date(e.start);
    const n = e.ppl === "self" || e.ppl === "drive" ? [] : e.ppl.split(",");
    const o =
      e.ppl === "self"
        ? "Sent to yourself"
        : e.ppl === "drive"
          ? "Uploaded to your Drive"
          : "With " + n.slice(0, 2).map(m).join(" & ") + (n.length > 2 ? " +" + (n.length - 2) : "");
    const i = "batch:" + fnv(e.ppl + "|" + Math.round(e.start / 60000));
    const r = `${o} · ${a.toLocaleDateString([], {
      month: "short",
      day: "numeric",
      year: "numeric",
    })}, ${f(a)}`;
    const c = e.items.find((e) => e.role === "artist" && e.artist);
    for (const e of s) {
      e.batchKey = i;
      e.batchLabel = (c ? l(canonArtist(akeyOf(c.artist))) + " · " : "") + r;
    }
    if (t.length) {
      unnamedIdx.set(i, {
        key: i,
        label: r,
        ppl: e.ppl,
        start: e.start,
        maybe: e.maybe || [],
        files: t.map((e) => e.v),
      });
      for (const e of t) {
        e.batchKey = i;
        e.batchLabel = r;
      }
    }
  }
  r.clear();
  for (const e of s) {
    if (e.artist && e.role === "artist") {
      const t = canonArtist(akeyOf(e.artist));
      if (!r.has(t)) {
        r.set(t, new Map());
      }
      const s = r.get(t);
      s.set(e.artist, (s.get(e.artist) || 0) + (e.told ? 5 : 1));
    }
  }
  const h = [...r.keys()];
  const g = new Map();
  const b = new Map();
  const v = new Map();
  for (const e of s) {
    if (e.artist && e.role === "artist") {
      const t = canonArtist(akeyOf(e.artist));
      v.set(t, (v.get(t) || 0) + 1);
      if (!b.has(t)) {
        b.set(t, new Set());
      }
      const s = splitArtists(e.v.name);
      b.get(t).add(songKey(s ? s.rest : e.v.name));
      for (const s of e.v.src === "G" ? c(e.v) : []) {
        if (!g.has(t)) {
          g.set(t, new Set());
        }
        g.get(t).add(s);
      }
    }
  }
  const y = new Set(artistsDoc.keep || []);
  const A = (e, t) => y.has(e + "|" + t) || y.has(t + "|" + e);
  const w = (e, t, s) => {
    const a = s.get(e);
    const n = s.get(t);
    return !!a && !!n && !![...a].some((e) => n.has(e) && e);
  };
  const $ = new Map();
  const S = (e) => {
    while ($.has(e)) {
      e = $.get(e);
    }
    return e;
  };
  const k = (e, t) => {
    if ((e = S(e)) === (t = S(t)) || A(e, t)) {
      return;
    }
    const [s, a] = (v.get(e) || 0) >= (v.get(t) || 0) ? [e, t] : [t, e];
    $.set(a, s);
    v.set(s, (v.get(s) || 0) + (v.get(a) || 0));
  };
  const M = new Map(h.map((e) => [e, coreArtist(e)]));
  clientsMaybe = [];
  for (let e = 0; e < h.length; e++) {
    for (let t = e + 1; t < h.length; t++) {
      const s = h[e];
      const a = h[t];
      if (artistsDoc.merge[s] || artistsDoc.merge[a] || A(s, a)) {
        continue;
      }
      const n = M.get(s);
      const o = M.get(a);
      if (!n || !o) {
        continue;
      }
      const i = Math.min(n.length, o.length);
      const r = n === o ? 0 : editDistance(n, o, 3);
      const l = w(s, a, g) || w(s, a, b);
      const c =
        Math.min(v.get(s) || 0, v.get(a) || 0) <= 2 &&
        Math.max(v.get(s) || 0, v.get(a) || 0) >= Math.max(1, Math.min(v.get(s) || 0, v.get(a) || 0)) * 5;
      const d = i >= 2 && (s.includes(a) || a.includes(s)) && l;
      if ((r === 0 && i >= 3) || d) {
        k(s, a);
        continue;
      }
      const u = i >= 8 ? 2 : i >= 5 ? 1 : 0;
      if (r <= u && (l || (c && r === 1))) {
        k(s, a);
      } else if ((r <= Math.max(1, u) + (i >= 6 ? 1 : 0) && i >= 4) || (i >= 4 && (s.includes(a) || a.includes(s)))) {
        clientsMaybe.push([s, a]);
      }
    }
  }
  const T = {};
  for (const e of h) {
    const t = S(e);
    if (t !== e) {
      T[e] = t;
    }
  }
  const x = (e) => {
    e = canonArtist(e);
    if (T[e]) {
      return canonArtist(T[e]);
    } else {
      return e;
    }
  };
  clientsMaybe = clientsMaybe
    .filter(([e, t]) => x(e) !== x(t))
    .map(([e, t]) => [x(e), x(t)])
    .filter(([e, t], s, a) => e !== t && a.findIndex(([s, a]) => (s === e && a === t) || (s === t && a === e)) === s)
    .slice(0, 12);
  for (const e of s) {
    if (e.role === "hidden" && e.v.src !== "G") {
      continue;
    }
    const t = e.role;
    const s =
      !e.batchKey || (t !== "review" && t !== "other")
        ? t === "other"
          ? "other:" + e.kind
          : e.artist
            ? x(akeyOf(e.artist))
            : ""
        : (t === "other" ? "other:" + e.kind + ":" : "") + e.batchKey;
    const kn = e.v.keyName || e.v.name;
    const a = splitArtists(kn);
    let sk = songKey(a ? a.rest : kn) || songKey(kn) || kn.toLowerCase();
    if (CLIENTS && / maj$/.test(sk) && sk.length > 7) {
      sk = sk.slice(0, -4);   // "Nails N Flight mix 3 maj": "maj" is the engineer tag on a client's song
    }
    const n = t + "|" + (s ? s + "|" : "") + sk;
    if (!songs.has(n)) {
      songs.set(n, {
        role: t,
        title: e.v.name.replace(/^\d{4}-\d{2}-\d{2} \d{4} · /, "").replace(/\.[a-z0-9]{2,5}$/i, ""),
        akey: s,
        unnamed: !!e.batchKey && t === "review",
        other: t === "other" ? e.kind : "",
        batchLabel: t === "other" ? KIND_L[e.kind] + (e.batchLabel ? " · " + e.batchLabel : "") : e.batchLabel,
        versions: [],
      });
    }
    const o = songs.get(n);
    if (e.feat) {
      o.feat = true;
    }
    if (e.mix) {
      o.mix = true;
    }
    if (e.v.src !== "S" || !o.versions.some((t) => t.src === "S" && t.path === e.v.path)) {
      o.versions.push(e.v);
    }
  }
  const C = new Map();
  const L = (e) => {
    if (artistsDoc.names[e]) {
      return artistsDoc.names[e];
    }
    if (C.has(e)) {
      return C.get(e);
    }
    const t = new Map();
    const s = (e) => {
      for (const [s, a] of r.get(e) || []) {
        t.set(s, (t.get(s) || 0) + a);
      }
    };
    s(e);
    for (const [t, a] of Object.entries(T)) {
      if (x(a) === e) {
        s(t);
      }
    }
    for (const [t, a] of Object.entries(artistsDoc.merge)) {
      if (canonArtist(a) === e) {
        s(t);
      }
    }
    const a = [...t];
    const n = ([e, t]) =>
      t +
      a
        .filter(([t]) => t !== e && akeyOf(e).includes(akeyOf(t)) && akeyOf(t).length >= 2)
        .reduce((e, [, t]) => e + t + 0.5, 0) +
      (/[a-z]/.test(e) && /[A-Z]/.test(e) ? 0.6 : 0) +
      e.length * 0.02;
    const o = [...t].sort((e, t) => n(t) - n(e))[0]?.[0] || e;
    C.set(e, o);
    return o;
  };
  for (const e of s) {
    if (e.v.auto && e.artist) {
      e.v.auto = e.v.auto.map((t) => t.replace(e.artist, L(x(akeyOf(e.artist)))));
    }
  }
  clientsIdx = new Map();
  for (const [s, a] of songs) {
    if (!a.akey) {
      continue;
    }
    if (a.unnamed || a.other) {
      a.artist = a.batchLabel;
      continue;
    }
    a.artist = L(a.akey);
    if (!clientsIdx.has(a.akey)) {
      clientsIdx.set(a.akey, {
        key: a.akey,
        name: a.artist,
        songs: [],
        emails: new Map(),
        last: "",
        first: "9",
        versions: 0,
        sessions: 0,
        feat: 0,
        mix: 0,
      });
    }
    a.akeys = [a.akey];
    for (const v of a.versions) {
      const sp = splitArtists(v.name);
      if (sp && sp.all.length > 1) {
        for (const nm of sp.all) {
          if (isMe(nm) || isK(nm) || !validArtist(nm)) {
            continue;
          }
          const k = x(akeyOf(nm));
          if (k && k.length >= 2 && !a.akeys.includes(k)) {
            a.akeys.push(k);
            (a.akn ||= {})[k] = nm;
          }
        }
      }
    }
    for (const k of a.akeys.slice(1)) {
      if (!clientsIdx.has(k)) {
        clientsIdx.set(k, {
          key: k,
          name: L(k) !== k ? L(k) : a.akn[k],
          songs: [],
          emails: new Map(),
          last: "",
          first: "9",
          versions: 0,
          sessions: 0,
          feat: 0,
          mix: 0,
          collab: 0,
        });
      }
      const c = clientsIdx.get(k);
      if (!c.songs.includes(s)) {
        c.songs.push(s);
        c.versions += a.versions.length;
        c.collab = (c.collab || 0) + 1;
      }
      for (const v of a.versions) {
        if ((v.date || "") > c.last) {
          c.last = v.date || "";
        }
        if (v.date && v.date < c.first) {
          c.first = v.date;
        }
      }
    }
    a.with = a.akeys.slice(1).map((k) => clientsIdx.get(k).name);
    const n = clientsIdx.get(a.akey);
    n.songs.push(s);
    n.versions += a.versions.length;
    if (a.feat) {
      n.feat++;
    }
    if (a.mix) {
      n.mix++;
    }
    for (const s of a.versions) {
      if ((s.date || "") > n.last) {
        n.last = s.date || "";
      }
      if (s.date && s.date < n.first) {
        n.first = s.date;
      }
      if (s.src === "S") {
        n.sessions++;
      }
      if (s.src === "G") {
        for (const a of String(s.who || "")
          .replace(/^[→←]\s*/, "")
          .split(",")) {
          const s = t(a);
          if (s && s !== e) {
            n.emails.set(s, (n.emails.get(s) || 0) + 1);
          }
        }
      }
    }
  }
  clientsAuto = T;
}
let clientsIdx = new Map();
let clientsAuto = {};
let unnamedIdx = new Map();
const fileKeyOf = (e) =>
  e.mid
    ? "m:" + e.mid + ":" + normName(e.name)
    : e.id
      ? "d:" + e.id
      : e.tid
        ? "t:" + e.tid + ":" + normName(e.name)
        : "n:" + claimKey(e.name);
async function saveArtists(e) {
  artistsDoc.updated = new Date().toISOString();
  notes.set("artists", artistsDoc);
  try {
    localStorage.setItem("mc-artists", JSON.stringify(artistsDoc));
  } catch (e) {}
  buildModel();
  draw();
  if (e) {
    toast(e);
  }
  if (ndb && uid) {
    try {
      await ndb
        .collection("data/users/" + uid)
        .doc("artists")
        .set(artistsDoc);
    } catch (e) {
      toast("Not saved: " + (e?.message || e?.code));
    }
  }
}
function clientCard(e) {
  const t = topOf(e.songs.flatMap((e) => moodsOf(e, songs.get(e))));
  const s = mosaic(e.songs) || artHTML(null, e.key, t, e.name, "big");
  return `<div class="acard ccard" data-client="${esc(e.key)}" tabindex="0" role="button" aria-label="Open ${esc(e.name)}">${s}<b>${esc(e.name)}</b><span>${e.songs.length} song${e.songs.length === 1 ? "" : "s"} · ${e.versions} file${e.versions === 1 ? "" : "s"}</span><span>last ${esc(fmtD(e.last).replace(/ \d+:\d+$/, ""))}${e.mix ? ` · ${e.mix} mixed by you` : ""}${e.feat ? ` · you’re on ${e.feat}` : ""}</span></div>`;
}
function clientsPage() {
  let e = [...clientsIdx.values()];
  if (clientsQ) {
    const t = clientsQ.toLowerCase();
    e = e.filter(
      (e) =>
        e.name.toLowerCase().includes(t) ||
        [...e.emails.keys()].some((e) => e.includes(t)) ||
        e.songs.some((e) => (songs.get(e).hay || "").includes(t)),
    );
  }
  const t = {
    recent: (e, t) => t.last.localeCompare(e.last),
    most: (e, t) => t.songs.length - e.songs.length,
    az: (e, t) =>
      e.name.localeCompare(t.name, undefined, {
        sensitivity: "base",
      }),
    first: (e, t) => e.first.localeCompare(t.first),
  };
  e.sort(t[clientsSort] || t.recent);
  const s = [...songs.values()].filter((e) => e.role === "review").length;
  return `<div class="albums clients">\n    <div class="ahead"><h2>Clients</h2><span class="note">${clientsIdx.size} artists, ${[...clientsIdx.values()].reduce((e, t) => e + t.songs.length, 0)} songs you sent out. Grouped by the artist name on each file, their session folder, or who you sent it to.</span></div>\n    <div class="cbar"><input id="cq" type="search" placeholder="Search artists, emails, songs" value="${esc(clientsQ)}" aria-label="Search clients"><select id="csort" aria-label="Sort clients"><option value="recent"${clientsSort === "recent" ? " selected" : ""}>Latest work</option><option value="most"${clientsSort === "most" ? " selected" : ""}>Most songs</option><option value="az"${clientsSort === "az" ? " selected" : ""}>A–Z</option><option value="first"${clientsSort === "first" ? " selected" : ""}>Longest with you</option></select></div>\n    ${
    clientsMaybe.length
      ? `<div class="maybe"><b>Same artist?</b>${clientsMaybe
          .map(([e, t]) => {
            const s = clientsIdx.get(e);
            const a = clientsIdx.get(t);
            if (s && a) {
              return `<div class="mrow"><span>${esc(s.name)} <small class="note">${s.songs.length}</small> &amp; ${esc(a.name)} <small class="note">${a.songs.length}</small></span><button class="btn primary" type="button" data-same="${esc(e)}|${esc(t)}">Same artist</button><button class="btn" type="button" data-diff="${esc(e)}|${esc(t)}">Different</button></div>`;
            } else {
              return "";
            }
          })
          .join("")}</div>`
      : ""
  }\n    ${s ? `<p class="note"><button class="btn" type="button" data-tabgo="review">${s} file${s === 1 ? "" : "s"} with no artist name</button> Give them an artist in one tap.</p>` : ""}\n    <div class="agrid">${e.map(clientCard).join("") || '<p class="note" style="grid-column:1/-1">No clients yet. The first look through your Gmail runs once and takes a few minutes; songs appear as it goes.</p>'}</div>\n    ${
    unnamedIdx.size
      ? `<h3>Unnamed sessions <small class="note">${unnamedIdx.size}</small></h3><p class="note">Songs with no artist on them, kept together by the session they went out in (same people, same sitting). Name one once and every file in it moves under that client.</p>\n    <div class="sgrid">${[
          ...unnamedIdx.values(),
        ]
          .filter(
            (e) =>
              !clientsQ ||
              (e.label + " " + e.files.map((e) => e.name).join(" ")).toLowerCase().includes(clientsQ.toLowerCase()),
          )
          .sort((e, t) => t.start - e.start)
          .map(
            (e) =>
              `<div class="scard ucard" data-client="${esc(e.key)}" tabindex="0" role="button" aria-label="${esc(e.label)}">${artHTML(null, e.key, "", "?", "mid")}<div><b>${esc(e.label)}</b><span class="note">${e.files.length} file${e.files.length === 1 ? "" : "s"}: ${esc(
                e.files
                  .slice(0, 3)
                  .map((e) => e.name.replace(/\.[a-z0-9]{2,5}$/i, ""))
                  .join(", "),
              )}${e.files.length > 3 ? "…" : ""}</span>${e.maybe.length ? `<span class="note">Probably one of: ${esc(e.maybe.join(", "))}</span>` : ""}</div></div>`,
          )
          .join("")}</div>`
      : ""
  }\n  </div>`;
}
function sessionHead(e) {
  const t = e.ppl === "self" || e.ppl === "drive" ? [] : e.ppl.split(",");
  return `<div class="chead"><button class="btn" type="button" data-cback>← All clients</button>\n    <div class="ahero"><div class="aart">${artHTML(null, e.key, "", "?", "hero")}</div>\n    <div class="ainfo"><h2>${esc(e.label)}</h2><p class="note">${e.files.length} file${e.files.length === 1 ? "" : "s"} with no artist on them, sent out in one sitting.</p>\n      <label class="aadd">Who is this?<input type="text" list="clientlist" data-sname="${esc(e.key)}" placeholder="Type a client or artist name, then Enter"></label><datalist id="clientlist">${[
    ...clientsIdx.values(),
  ]
    .sort((e, t) => t.last.localeCompare(e.last))
    .map((e) => `<option value="${esc(e.name)}">`)
    .join(
      "",
    )}</datalist>\n      ${e.maybe.length ? `<div class="chips"><span class="note">Probably:</span>${e.maybe.map((e) => `<button class="chip" type="button" data-spick="${esc(e)}">${esc(e)}</button>`).join("")}</div>` : ""}\n      ${t.length ? `<label class="ck"><input type="checkbox" id="sremember" checked> Next time, files sent to ${esc(t.map((e) => nick(e) || e).join(", "))} go under this name too</label>` : ""}\n      <div class="nrow"><button class="btn primary" type="button" data-cplay>▶ Play all</button><button class="btn" type="button" data-snone="${esc(e.key)}">Not client work</button></div>\n    </div></div></div>`;
}
function nameSession(e, t) {
  const s = unnamedIdx.get(e);
  if (!s || !t) {
    return;
  }
  const a = JSON.stringify(artistsDoc);
  setTimeout(
    () =>
      undoToast(
        t === "__none"
          ? "Moved out of your client work."
          : `${s.files.length} file${s.files.length === 1 ? "" : "s"} now under ${t}.`,
        () => {
          artistsDoc = JSON.parse(a);
          artistsDoc.updated = new Date().toISOString();
          saveArtists("Undone.");
        },
      ),
    50,
  );
  artistsDoc.assign = artistsDoc.assign || {};
  for (const e of s.files) {
    artistsDoc.assign[fileKeyOf(e)] = t;
  }
  if (t !== "__none" && $("sremember")?.checked && s.ppl !== "self" && s.ppl !== "drive") {
    artistsDoc.emails = artistsDoc.emails || {};
    for (const e of s.ppl.split(",")) {
      artistsDoc.emails[e] = t;
    }
  }
  artistFilter = t === "__none" ? null : canonArtist(akeyOf(t));
  if (t === "__none") {
    tab = "clients";
  }
  saveArtists();
  if (t !== "__none" && !clientsIdx.has(artistFilter)) {
    artistFilter = null;
    tab = "clients";
    draw();
  }
}
function clientHead() {
  if (String(artistFilter).startsWith("batch:")) {
    const e = unnamedIdx.get(artistFilter);
    if (e) {
      return sessionHead(e);
    } else {
      return "";
    }
  }
  const e = clientsIdx.get(artistFilter);
  if (!e) {
    return "";
  }
  const t = [...clientsIdx.values()].filter((t) => t.key !== e.key).sort((e, t) => e.name.localeCompare(t.name));
  const s = Object.entries(artistsDoc.merge)
    .filter(([, t]) => t === e.key)
    .map(([e]) => e)
    .concat(
      Object.entries(clientsAuto)
        .filter(([, t]) => t === e.key)
        .map(([e]) => e),
    );
  const a = [...e.emails].sort((e, t) => t[1] - e[1]);
  return `<div class="chead"><button class="btn" type="button" data-cback>← All clients</button>\n    <div class="ahero"><div class="aart">${mosaic(e.songs) ? mosaic(e.songs).replace("art mos", "art mos hero") : artHTML(null, e.key, "", e.name, "hero")}</div>\n    <div class="ainfo"><input class="atitle" type="text" value="${esc(e.name)}" data-cname="${esc(e.key)}" aria-label="Artist name">\n      <p class="note">${e.songs.length} songs · ${e.versions} files · ${e.sessions ? e.sessions + " sessions · " : ""}since ${esc(fmtD(e.first).replace(/ \d+:\d+$/, ""))} · last ${esc(fmtD(e.last).replace(/ \d+:\d+$/, ""))}${e.mix ? ` · ${e.mix} mixed by you` : ""}</p>\n      ${
    a.length
      ? `<div class="chips">${a
          .slice(0, 8)
          .map(
            ([e, t]) =>
              `<button class="chip" type="button" data-cmail="${esc(e)}" title="${t} emails with their files">${esc(nick(e) || e)} <small>${t}</small></button>`,
          )
          .join("")}</div>`
      : ""
  }\n      <div class="nrow"><button class="btn primary" type="button" data-cplay>▶ Play all</button><label class="note">Same artist as <select data-cmerge="${esc(e.key)}"><option value="">pick one to combine…</option>${t.map((e) => `<option value="${esc(e.key)}">${esc(e.name)} (${e.songs.length})</option>`).join("")}</select></label>${s.length ? `<button class="btn" type="button" data-cunmerge="${esc(e.key)}" title="${esc(s.join(", "))}">Split names back apart</button>` : ""}</div>\n    </div></div></div>`;
}
function clientsClick(e) {
  const t = (t) => e.target.closest(t);
  let s;
  if ((s = t("[data-client]"))) {
    artistFilter = s.dataset.client;
    tab = "artist";
    $("q").value = "";
    draw();
    scrollTo(0, 0);
    return true;
  }
  if ((s = t("[data-tabgo]"))) {
    tab = s.dataset.tabgo;
    artistFilter = null;
    draw();
    return true;
  }
  if ((s = t("[data-same]"))) {
    const [e, t] = s.dataset.same.split("|");
    const a = clientsIdx.get(e);
    const n = clientsIdx.get(t);
    const [o, i] = (a?.songs.length || 0) >= (n?.songs.length || 0) ? [e, t] : [t, e];
    artistsDoc.merge[i] = o;
    saveArtists(`Combined into ${clientsIdx.get(o)?.name || o}.`);
    return true;
  }
  return (
    !!(s = t("[data-diff]")) &&
    ((artistsDoc.keep = [...new Set([...(artistsDoc.keep || []), s.dataset.diff])]), saveArtists("Kept apart."), true)
  );
}
function headClick(e) {
  const t = (t) => e.target.closest(t);
  let s;
  if (t("[data-cback]")) {
    artistFilter = null;
    tab = "clients";
    draw();
    return;
  }
  if (t("[data-cplay]")) {
    playKeys(listOrder);
  } else if ((s = t("[data-spick]"))) {
    nameSession(artistFilter, s.dataset.spick);
  } else if ((s = t("[data-snone]"))) {
    nameSession(s.dataset.snone, "__none");
  } else if ((s = t("[data-cmail]"))) {
    const e = s.dataset.cmail;
    const t = clientsIdx.get(artistFilter);
    const a = t && t.songs.find((e) => bestSendable(songs.get(e)));
    if (a) {
      sendSong(a);
      setTo([e]);
    }
  } else if ((s = t("[data-cunmerge]"))) {
    const e = s.dataset.cunmerge;
    for (const [t, s] of Object.entries(artistsDoc.merge)) {
      if (s === e) {
        delete artistsDoc.merge[t];
      }
    }
    artistsDoc.keep = [
      ...new Set([
        ...(artistsDoc.keep || []),
        ...Object.entries(clientsAuto)
          .filter(([, t]) => t === e)
          .map(([t]) => t + "|" + e),
      ]),
    ];
    saveArtists("Names split apart.");
  }
}
function clientsInit() {
  document.body.classList.add("clients-app");
  const e = document.createElement("div");
  e.id = "clienthead";
  document.querySelector("main .bar").before(e);
  e.addEventListener("click", headClick);
  e.addEventListener("change", (e) => {
    const t = e.target.dataset;
    if (t.cname) {
      const s = e.target.value.trim();
      if (s) {
        artistsDoc.names[t.cname] = s;
        saveArtists("Renamed.");
      }
    }
    if (t.sname) {
      const s = e.target.value.trim();
      if (s) {
        nameSession(t.sname, s);
      }
    }
    if (t.cmerge && e.target.value) {
      const s = t.cmerge;
      const a = e.target.value;
      artistsDoc.merge[s] = a;
      if (artistsDoc.names[s] && !artistsDoc.names[a]) {
        artistsDoc.names[a] = clientsIdx.get(a)?.name;
      }
      artistFilter = a;
      saveArtists("Combined into one artist.");
    }
  });
  $("out").addEventListener("click", (e) => {
    if (tab === "clients") {
      clientsClick(e);
    }
  });
  $("out").addEventListener("keydown", (e) => {
    if (tab === "clients" && e.key === "Enter" && e.target.matches(".ccard,.ucard")) {
      e.target.click();
    }
  });
  $("out").addEventListener("input", (e) => {
    if (e.target.id === "cq") {
      clientsQ = e.target.value;
      clearTimeout(clientsInit.t);
      clientsInit.t = setTimeout(() => {
        const t = e.target.selectionStart;
        draw();
        const s = $("cq");
        if (s) {
          s.focus();
          s.setSelectionRange(t, t);
        }
      }, 160);
    }
  });
  $("out").addEventListener("change", (e) => {
    if (e.target.id === "csort") {
      clientsSort = e.target.value;
      draw();
    }
  });
}
function buildModel() {
  if (CLIENTS) {
    buildClientsModel();
    finishModel();
    return;
  }
  songs = new Map();
  const e = [];
  const t = (t, s, a) => {
    let n = creditOf(a.name);
    if (!n && a.src === "V") {
      n = t;
    }
    if (!n && PROF && a.subject && RX_ART.test(String(a.subject).replace(RX_K, " "))) {
      n = "artist";
    }
    if (!n && a.src === "D" && a.note === "owned" && (!!PROF || !!a.live)) {
      a.unclaimed = true;
      a.why = ["you uploaded it to your Drive"];
    }
    if (!n && claimed.has(claimKey(a.name))) {
      n = "artist";
      a.unclaimed = false;
    }
    if (!n && a.unclaimed) {
      n = "review";
      t = "review";
    }
    if (!n) {
      if (a.src === "G" || a.src === "D") {
        e.push({
          title: s,
          v: a,
        });
      }
      return;
    }
    if (n === "artist" && t === "review") {
      t = "artist";
    }
    if (n === "mix") {
      t = "mix";
    }
    if (n === "review" && t === "artist" && !RX_LOOSE.test(s.replace(RX_K, " "))) {
      return;
    }
    const o = a.src !== "S" ? songKey(a.name) : "";
    const i = songKey(s);
    if (
      o &&
      o !== i &&
      o.length >= 4 &&
      !GENERIC.test(o.replace(/^maj\s*/, "")) &&
      o.replace(/\bmaj\b/g, "").trim().length >= 3
    ) {
      s = a.name.replace(/^\d{4}-\d{2}-\d{2} \d{4} · /, "").replace(/\.[a-z0-9]{2,5}$/i, "");
    }
    const r = t + "|" + (songKey(s) || s.toLowerCase());
    if (!songs.has(r)) {
      songs.set(r, {
        role: t,
        title: s,
        versions: [],
      });
    }
    const l = songs.get(r);
    if (s.length < l.title.length && a.src !== "G") {
      l.title = s;
    }
    l.versions.push(a);
  };
  for (const [e, s, a] of D.h) {
    for (const n of a) {
      t(e, s, {
        src: n[0],
        name: n[1],
        date: n[2],
        id: n[3],
        gmail: n[4],
        who: n[5],
        subject: n[6],
        note: n[7],
        tid: n[8],
      });
    }
  }
  for (const e of liveRows) {
    if (!RX_K.test(e.name) || !!creditOf(e.name)) {
      RX_K.lastIndex = 0;
      t("artist", e.name.replace(/\.[^.]+$/, ""), {
        src: "G",
        name: e.name,
        date: e.date,
        gmail: e.view,
        who: e.who,
        subject: e.subject,
        tid: e.tid,
        sent: e.sent,
        size: +e.size || 0,
        acct: e.acct,
        mid: e.mid,
        aid: e.aid,
        unclaimed: !creditOf(e.name) && e.sent,
        live: true,
      });
    }
  }
  RX_K.lastIndex = 0;
  const s = new Set(vaultFiles.map((e) => e.id));
  for (const e of driveRows) {
    if (!s.has(e.id)) {
      t("artist", e.title.replace(/\.[^.]+$/, ""), {
        src: "D",
        name: e.title,
        date: (e.createdTime || e.modifiedTime || "").slice(0, 16),
        id: e.id,
        size: +e.fileSize || 0,
        md5: e.md5 || "",
        mime: e.mimeType,
        view: e.viewUrl,
        who: e.mine ? "" : e.sharedBy || e.owner || "",
        note: e.mine ? "owned" : "",
        unclaimed: false,
        live: true,
      });
    }
  }
  for (const e of (D.scan && D.scan.local) || []) {
    t(e[0] === "m" ? "mix" : "artist", e[7], {
      src: "L",
      name: e[1],
      date: e[2],
      size: e[3],
      path: e[4],
      session: e[5],
      volume: e[6],
    });
  }
  for (const e of vaultFiles) {
    t(e.role, e.song, {
      src: "V",
      vfile: e.mkey && manifest.has(e.mkey) ? e.mkey : e.title,
      name: e.title.replace(/^\d{4}-\d{2}-\d{2} \d{4} · /, ""),
      date: e.bounced,
      id: e.id,
      size: +e.fileSize || 0,
      md5: e.md5 || "",
      sha1: (manifest.get(e.mkey) || {}).sha1 || "",
      mime: e.mimeType,
      view: e.viewUrl,
    });
  }
  const a = new Set([...songs.keys()].map((e) => e.split("|")[1]));
  const n = new Date(Date.now() - 7776000000).toISOString().slice(0, 10);
  for (const e of sessions) {
    const s = (e.name || "").trim();
    if (!s || !creditOf(s)) {
      continue;
    }
    const o = songKey(e.song || s);
    if (o && !a.has(o)) {
      if (!!e.live || !((e.modified || "") < n)) {
        a.add(o);
        t("artist", e.song || s, {
          src: "S",
          name: s + (/logic/i.test(e.app || "") ? ".logicx" : ".ptx"),
          date: e.modified,
          path: e.file,
          session: e.folder,
          volume: e.volume || "Mac",
          app: e.app || "Pro Tools",
        });
      }
    }
  }
  const o = new Map();
  const i = new Map();
  const r = new Set();
  for (const [e, t] of songs) {
    if (t.role === "artist" && !t.versions.every((e) => e.unclaimed)) {
      const s = coreKey(t.title);
      if (s && !o.has(s)) {
        o.set(s, e);
      }
      for (const s of t.versions) {
        if (s.tid) {
          i.set(s.tid, e);
        }
        if (s.who && !s.unclaimed) {
          r.add(s.who.toLowerCase());
        }
      }
    }
  }
  for (const { title: t, v: s } of e) {
    if (new RegExp(RX_K.source, "i").test(s.name) || claimed.has(claimKey(s.name))) {
      continue;
    }
    const e = coreKey(t);
    const a = e && o.get(e);
    const n = s.tid && i.get(s.tid);
    const l = [];
    if (a) {
      l.push("same title as your “" + songs.get(a).title + "”");
    }
    if (n && n !== a) {
      l.push("in the same email as your “" + songs.get(n).title + "”");
    } else if (n) {
      l.push("sent in the same email");
    }
    if (s.sent) {
      l.push("you sent it");
    }
    if (s.note === "owned") {
      l.push("you uploaded it");
    }
    if (s.who && r.has(s.who.toLowerCase())) {
      l.push("from " + s.who + ", who you trade songs with");
    }
    if (a && l.length >= 2) {
      s.auto = l;
      songs.get(a).versions.push(s);
      continue;
    }
    if (!a && !n && !(l.length >= 2)) {
      continue;
    }
    s.why = l;
    s.unclaimed = true;
    const c = "review|" + (songKey(t) || t.toLowerCase());
    if (!songs.has(c)) {
      songs.set(c, {
        role: "review",
        title: t,
        versions: [],
      });
    }
    songs.get(c).versions.push(s);
  }
  if (moves.size) {
    for (const [e, t] of [...songs]) {
      const s = e.slice(e.indexOf("|") + 1);
      const a = moves.get(s);
      if (!a || a === t.role) {
        continue;
      }
      songs.delete(e);
      const n = a + "|" + s;
      if (songs.has(n)) {
        songs.get(n).versions.push(...t.versions);
      } else {
        t.role = a;
        t.moved = true;
        songs.set(n, t);
      }
    }
  }
  finishModel();
}
function regroupStudio() {
  let e = false;
  try {
    for (const t of notes.values()) {
      const s = t && t.key && t.studio && songs.get(t.key);
      if (s) {
        for (const a of Object.keys(t.studio)) {
          for (const [n, o] of songs) {
            if (n === t.key) {
              continue;
            }
            const i = o.versions.filter((e) => normName(e.name) === a);
            if (i.length) {
              s.versions.push(...i.filter((e) => !s.versions.includes(e)));
              o.versions = o.versions.filter((e) => !i.includes(e));
              e = true;
              if (!o.versions.length) {
                songs.delete(n);
              }
            }
          }
        }
      }
    }
  } catch (e) {}
  return e;
}
function finishModel() {
  projCache = new Map();
  regroupStudio();
  window.mvRegroup?.();
  for (const e of songs.values()) {
    e.versions = foldCopies(e.versions);
    e.versions.sort((e, t) => (e.date || "").localeCompare(t.date || ""));
    e.speed = e.versions.map((e) => speedInfo(e.name)).filter(Boolean);
    e.plate = nameplate(e);
    e.hay = (
      e.title +
      " " +
      e.plate +
      " " +
      e.versions
        .map(
          (e) =>
            e.name +
            " " +
            (e.who || "") +
            " " +
            (e.subject || "") +
            " " +
            versionLabel(e.name) +
            " " +
            (speedInfo(e.name)?.tags || ""),
        )
        .join(" ") +
      " " +
      ((beatFor(e) || {}).beat_name || (beatFor(e) || {}).beat || "")
    ).toLowerCase();
    e.unclaimed = e.versions.every((e) => e.unclaimed);
    e.sessionOnly = e.versions.every((e) => e.src === "S");
    e.first = e.versions[0]?.date || "";
    e.last = e.versions[e.versions.length - 1]?.date || "";
    e.inVault = e.versions.some((e) => e.src === "V");
    e.inDrive = e.versions.some((e) => e.src === "D");
    e.gmailOnly = e.versions.every((e) => e.src === "G");
  }
  contactsCache = null;
  allNames = new Set([...songs.values()].flatMap((e) => e.versions.map((e) => normName(e.name))));
  if (anIdx.size) {
    applyAn();
  }
  emailIdx = new Map();
  dayIdx = new Map();
  for (const [e, t] of songs) {
    for (const s of t.versions) {
      if (s.src === "G" && s.gmail) {
        if (!emailIdx.has(s.gmail)) {
          emailIdx.set(s.gmail, []);
        }
        emailIdx.get(s.gmail).push({
          k: e,
          v: s,
        });
      }
      for (const t of s.copies || []) {
        if (t.gmail) {
          if (!emailIdx.has(t.gmail)) {
            emailIdx.set(t.gmail, []);
          }
          emailIdx.get(t.gmail).push({
            k: e,
            v: s,
          });
        }
      }
      const t = (s.date || "").slice(0, 10);
      if (t) {
        if (!dayIdx.has(t)) {
          dayIdx.set(t, new Map());
        }
        const a = dayIdx.get(t);
        if (!a.has(e)) {
          a.set(e, []);
        }
        a.get(e).push(s);
      }
    }
  }
}
function sentTogether(e, t) {
  const s = [];
  const a = new Set();
  for (const n of t.versions) {
    if (n.src !== "G" || !n.gmail || a.has(n.gmail)) {
      continue;
    }
    a.add(n.gmail);
    const t = emailIdx.get(n.gmail) || [];
    const o = t.filter((t) => t.k !== e);
    s.push({
      v: n,
      items: t,
      others: o,
    });
  }
  return s.sort((e, t) => (t.v.date || "").localeCompare(e.v.date || ""));
}
function sameDay(e, t) {
  return [...new Set(t.versions.map((e) => (e.date || "").slice(0, 10)).filter(Boolean))]
    .sort()
    .reverse()
    .map((t) => ({
      d: t,
      others: [...(dayIdx.get(t) || new Map())].filter(([t]) => t !== e),
    }))
    .filter((e) => e.others.length);
}
if (CLIENTS) {
  clientsInit();
}
let sessIdx = null;
let sessIdxOf = null;
function sessIndex() {
  if (sessIdxOf === sessions) {
    return sessIdx;
  }
  const e = new Map();
  const t = new Map();
  const s = (e, t, s) => {
    if (t) {
      if (!e.has(t)) {
        e.set(t, []);
      }
      if (!e.get(t).includes(s)) {
        e.get(t).push(s);
      }
    }
  };
  for (const a of sessions) {
    s(e, songKey(a.song || a.name), a);
    s(e, songKey(a.name), a);
    for (const e of a.bounces || []) {
      s(t, e.toLowerCase().trim(), a);
    }
  }
  sessIdx = {
    byKey: e,
    byBounce: t,
  };
  sessIdxOf = sessions;
  return sessIdx;
}
function sessionsFor(e) {
  const t = sessIndex();
  const s = [...(t.byKey.get(songKey(e.title)) || [])];
  for (const a of e.versions) {
    for (const e of t.byBounce.get(a.name.toLowerCase().trim()) || []) {
      if (!s.includes(e)) {
        s.push(e);
      }
    }
  }
  for (const t of e.versions) {
    const e = t.src === "V" && manifest.get(t.vfile);
    if (e && e.session && !s.some((t) => t.folder === e.session)) {
      s.push({
        name: e.session.split("/").pop(),
        folder: e.session,
        volume: e.volume,
        app: "",
        online: null,
        modified: e.bounced,
        fromBounce: true,
      });
    }
  }
  return s;
}
let mcp = null;
let polling = null;
const DRIVE = "Google Drive";
const GMAIL = "Gmail";
const FIX = {
  needs_reauth: (e) => `${e} needs to be reconnected. Open claude.ai Settings → Connectors and reconnect ${e}.`,
  server_not_connected: (e) => `${e} isn't connected for this page. Add ${e} in claude.ai Settings → Connectors.`,
  selection_required: (e) => `Choose which ${e} account this page should use when claude.ai asks.`,
  not_in_manifest: (e) => `${e} access is turned off for this page. Turn it back on from the page's Permissions menu.`,
  approval_required: (e) => `This page needs your OK to read ${e}.`,
  blocked_by_policy: (e) => `Your organization's policy blocks ${e} here.`,
};
// ====================================================================================================
// Drive file search
// ====================================================================================================
async function search(e) {
  const t = [];
  let s;
  for (let a = 0; a < 20; a++) {
    const a = {
      query: e,
      pageSize: 100,
      excludeContentSnippets: true,
    };
    if (s) {
      a.pageToken = s;
    }
    const n =
      (
        await mcp.callTool(DRIVE, "search_files", a, {
          cache: {
            staleTime: 30000,
          },
        })
      ).payload || {};
    t.push(...(n.files || []));
    s = n.nextPageToken;
    if (!s) {
      break;
    }
  }
  return t;
}
function parseBounced(e, t) {
  const s = e.match(/^(\d{4}-\d{2}-\d{2}) (\d{2})(\d{2}) · /);
  if (s) {
    return `${s[1]}T${s[2]}:${s[3]}`;
  } else {
    return (t || "").slice(0, 16);
  }
}
async function syncVault() {
  if (mcp && !OFFLINE) {
    if (CLIENTS) {
      setStatus("sync", "Checking…");
      try {
        await loadIndex();
        lastSync = new Date();
        vaultState = "live";
        $("banner").innerHTML = "";
        buildModel();
        draw();
        setStatus(
          "live",
          `Live · checked ${lastSync.toLocaleTimeString([], {
            hour: "numeric",
            minute: "2-digit",
          })}`,
        );
      } catch (e) {
        onErr(e, DRIVE);
      }
    } else {
      setStatus("sync", "Checking the Vault…");
      try {
        const e = D.vault;
        const t = await search(
          `(parentId = '${e.songs}' or parentId = '${e.mix}' or parentId = '${e.gmail}') and mimeType = 'application/vnd.google-apps.folder'`,
        );
        const s = new Map(
          t.map((t) => [
            t.id,
            {
              song: t.title,
              role: t.parentId === e.mix ? "mix" : "artist",
              folder: t.title,
            },
          ]),
        );
        const a = [];
        const n = [...s.keys(), e.review];
        for (let e = 0; e < n.length; e += 25) {
          const t =
            "(" +
            n
              .slice(e, e + 25)
              .map((e) => `parentId = '${e}'`)
              .join(" or ") +
            ")";
          a.push(...(await search(t)));
        }
        const o = a.filter(
          (e) => /folder/.test(e.mimeType || "") && s.has(e.parentId) && /^\d{4}-\d{2}-\d{2} \d{4}$/.test(e.title),
        );
        for (const e of o) {
          s.set(e.id, {
            ...s.get(e.parentId),
            stamp: e.title,
          });
        }
        for (let e = 0; e < o.length; e += 25) {
          a.push(
            ...(await search(
              "(" +
                o
                  .slice(e, e + 25)
                  .map((e) => `parentId = '${e.id}'`)
                  .join(" or ") +
                ")",
            )),
          );
        }
        await loadIndex();
        vaultFiles = a
          .filter((e) => AUDIO.test(e.title))
          .map((e) => {
            const t = s.get(e.parentId) || {
              song: e.title.replace(/^\d{4}-\d{2}-\d{2} \d{4} · /, "").replace(/\.[^.]+$/, ""),
              role: "review",
              folder: "Needs a look",
            };
            const a = t.stamp ? `${t.stamp.slice(0, 10)}T${t.stamp.slice(11, 13)}:${t.stamp.slice(13, 15)}` : "";
            const n = manifest.get(`${t.stamp || t.folder}/${e.title}`);
            return {
              ...e,
              ...t,
              mkey: `${t.stamp || t.folder}/${e.title}`,
              bounced: /^\d{4}-\d{2}-\d{2} \d{4} · /.test(e.title)
                ? parseBounced(e.title, e.createdTime)
                : a || (n && n.bounced.slice(0, 16)) || (e.modifiedTime || e.createdTime || "").slice(0, 16),
            };
          });
        loadLyrics();
        pollBounces();
        lastSync = new Date();
        vaultState = "live";
        const i = new Date().toISOString().slice(0, 10);
        const r = vaultFiles.filter((e) => e.bounced.slice(0, 10) === i).length;
        setStatus(
          "live",
          `Vault live · ${vaultFiles.length} bounce${vaultFiles.length === 1 ? "" : "s"}${r ? ` · ${r} today` : ""} · checked ${lastSync.toLocaleTimeString(
            [],
            {
              hour: "numeric",
              minute: "2-digit",
            },
          )}`,
        );
        $("banner").innerHTML = vaultFiles.length
          ? ""
          : '<div class="banner">The Vault is connected and empty. New bounces show up here a minute or two after the watcher on your Mac copies them. Your full Gmail and Drive history is listed below.</div>';
        buildModel();
        draw();
        offSnapshot();
        setTimeout(offAuto, 8000);
      } catch (e) {
        onErr(e, DRIVE);
      }
    }
  }
}
async function loadIndex() {
  try {
    const e = await search(`parentId = '${D.vault.index}'`);
    const t = async (t) => {
      const s = e.find((e) => e.title === t);
      if (!s) {
        return null;
      }
      const a = await mcp.callTool(
        DRIVE,
        "download_file_content",
        {
          fileId: s.id,
        },
        {
          cache: {
            staleTime: 60000,
          },
        },
      );
      return new TextDecoder().decode(Uint8Array.from(atob(a.payload?.content || ""), (e) => e.charCodeAt(0)));
    };
    const s = await t("sessions.json");
    if (s) {
      const e = JSON.parse(s);
      if (e.mac) {
        MACNAME = e.mac;
      }
      const t = (e.sessions || []).map((e) => ({
        ...e,
        live: true,
      }));
      const a = (e) => (e.name || "").trim().toLowerCase() + "|" + (e.volume || "Mac");
      const n = new Set(t.map(a));
      sessions = t.concat(((D.scan && D.scan.sessions) || []).filter((e) => !n.has(a(e))));
      sessVols = {
        ...sessVols,
        ...(e.volumes || {}),
      };
      sessUpdated = e.updated || sessUpdated;
    }
    if (!wavesIdx.size) {
      const e = await t("waves.json");
      if (e) {
        try {
          for (const [t, s] of Object.entries(JSON.parse(e).waves || {})) {
            wavesIdx.set(t, s);
          }
          window.mvWave?.();
        } catch (e) {}
      }
    }
    try {
      const e = await t("analysis.json");
      if (e) {
        setAnalysis(JSON.parse(e));
      }
    } catch (e) {}
    loadMacArt();
    const a = await t("beats.json");
    if (a) {
      try {
        beatsIdx = JSON.parse(a).songs || {};
      } catch (e) {}
    }
    const n = await t("manifest.jsonl");
    if (n) {
      manifest = new Map();
      for (const e of n.split("\n")) {
        try {
          const t = JSON.parse(e);
          manifest.set(
            `${t.bounced.slice(0, 10)} ${t.bounced.slice(11, 13)}${t.bounced.slice(14, 16)} · ${t.src.split("/").pop()}`,
            t,
          );
          if (t.vault_key) {
            manifest.set(t.vault_key, t);
          }
          if (t.vault_file && t.bounced) {
            // by file name + size too, so the same file seen through a Drive search gets its real bounce date
            manifest.set("file:" + t.vault_file.toLowerCase() + ":" + (t.size || ""), t);
          }
        } catch (e) {}
      }
    }
  } catch (e) {}
}
function onErr(e, t) {
  const s = e?.code || "upstream_error";
  vaultState = "error";
  if (s === "approval_required") {
    setStatus("warn", "Waiting for your OK");
    $("banner").innerHTML =
      `<div class="banner"><span>${esc(FIX.approval_required(t))}</span><button type="button" id="allow">Allow and load</button></div>`;
    $("allow").onclick = () => syncVault();
  } else if (FIX[s]) {
    setStatus("warn", "Vault not loaded");
    $("banner").innerHTML = `<div class="banner">${esc(FIX[s](t))} Your history below still works.</div>`;
  } else if (e?.retryable) {
    setStatus("warn", "Drive didn’t answer. Showing the last copy.");
    setTimeout(syncVault, (e.retryAfterMs || 4000) + Math.random() * 2000);
  } else {
    setStatus("warn", "Vault not loaded");
    $("banner").innerHTML =
      `<div class="banner">Couldn’t read the Vault: ${esc(e?.message || s)}. Press Refresh to try again.</div>`;
  }
}
function setStatus(e, t) {
  $("dot").className = "dot" + (e === "live" ? " live" : e === "warn" ? " warn" : "");
  $("stxt").textContent = t;
}
$("refresh").onclick = () => {
  if (mcp) {
    syncVault();
  }
};
let objUrl = null;
let nowV = null;
let seekTo = 0;
const SILENT =
  "data:audio/wav;base64,UklGRmQGAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YUAGAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
let nowKey = null;
let loadKey = null;
let curBlob = null;
let curName = "";
let playTok = 0;
const playable = (e) => !!e && !!AUDIO.test(e.name) && (!!e.id || (e.src === "G" && !!e.tid));
function bestLatest(e) {
  let t = e.versions.filter(playable);
  if (!t.length) {
    return null;
  }
  const s = t.filter((e) => typeof isInst != "function" || !isInst(e));
  if (s.length) {
    t = s;
  }
  const a = (e) => Date.parse(e.date || 0) || 0;
  const n = Math.max(...t.map(a));
  const o = t.filter((e) => n - a(e) <= 1200000);
  const i = (e) =>
    (speedInfo(e.name) ? 0 : 8) +
    (/\.(mp3|m4a)$/i.test(e.name) ? 4 : 0) +
    (e.id ? 2 : 0) +
    ((e) => +((e.name.match(/_(\d+)\.[a-z0-9]+$/i) || [])[1] || 0))(e) * 0.01 +
    a(e) / 10000000000000;
  return o.sort((e, t) => i(t) - i(e))[0];
}
function unlockAudio() {
  const e = $("audio");
  if (e.paused || !e.src) {
    try {
      e.onloadedmetadata = null;
      e.loop = true;
      e.src = SILENT;
      const t = e.play();
      if (t) {
        t.catch(() => {});
      }
    } catch (e) {}
  }
}
const fetched = new Map();
function markPlaying() {
  document.querySelectorAll("#out .song").forEach((e) => {
    e.classList.toggle("playing", e.dataset.k === nowKey);
    e.classList.toggle("loading", e.dataset.k === loadKey);
  });
  const e = nowV ? nowV.id || nowV.gmail + "|" + nowV.name : null;
  document.querySelectorAll("#out .ver").forEach((t) => t.classList.toggle("now", t.dataset.key === e));
}
const inflight = new Map();
function fetchAudio(e) {
  const t = normName(e.name);
  if (fetched.has(t)) {
    return Promise.resolve(fetched.get(t));
  } else {
    if (!inflight.has(t)) {
      inflight.set(
        t,
        fetchAudio1(e).finally(() => inflight.delete(t)),
      );
    }
    return inflight.get(t);
  }
}
async function fetchAudio1(e) {
  const t = normName(e.name);
  const s = await cacheGet(t);
  if (s) {
    fetched.set(t, s);
    offTouch(e);
    return s;
  }
  if (OFFLINE || !navigator.onLine) {
    throw {
      code: "offline",
      message: "not saved on this device",
    };
  }
  if (!mcp) {
    throw {
      code: "nomcp",
    };
  }
  const a = await attachmentFor(e);
  const n = new Blob([a.bytes], {
    type: a.type || (/\.wav$/i.test(e.name) ? "audio/wav" : "audio/mpeg"),
  });
  fetched.set(t, n);
  if (fetched.size > 12) {
    fetched.delete(fetched.keys().next().value);
  }
  if (keepOffline()) {
    offKeep(e, n);
  }
  return n;
}
async function play(e, t, s) {
  const a = ++playTok;
  $("dock").hidden = false;
  $("player").hidden = false;
  nowV = e;
  seekTo = t || 0;
  if (!s) {
    for (const [t, a] of songs) {
      if (a.versions.includes(e)) {
        s = t;
        break;
      }
    }
  }
  nowKey = s || null;
  loadKey = nowKey;
  markPlaying();
  try {
    sessMeta();
    if (navigator.mediaSession) {
      navigator.mediaSession.playbackState = "playing";
    }
  } catch (e) {}
  $("pdl").hidden = true;
  curBlob = null;
  curName = e.name;
  $("ptitle").innerHTML = `<span class="spin" aria-hidden="true"></span>${esc(e.name)} · loading`;
  try {
    const t = window.MV?.streamUrl?.(e);
    if (t && navigator.onLine && !OFFLINE && !fetched.has(normName(e.name)) && !(await cacheGet(normName(e.name)))) {
      if (a !== playTok) {
        return;
      }
      loadKey = null;
      markPlaying();
      startUrl(t, e.name);
      window.mvEnsureWave?.(e);
      $("pdl").hidden = false;
      if (!anOf(e)) {
        noteFormat(e, null, t);
      }
      offAfterPlay(e);
      return;
    }
    const s = await fetchAudio(e);
    if (a !== playTok) {
      return;
    }
    curBlob = s;
    loadKey = null;
    markPlaying();
    startBlob(s, e.name);
    $("pdl").hidden = !dl;
    if (!anOf(e)) {
      noteFormat(e, s);
    }
    noteArt(e, s);
    offTouch(e);
  } catch (t) {
    if (a !== playTok) {
      return;
    }
    loadKey = null;
    markPlaying();
    if (t?.code === "offline") {
      $("ptitle").innerHTML = `${esc(e.name)} · not saved on this device. Songs marked ⬇ play offline.`;
      return;
    }
    if (/10\s*MB|too large|exceed|standard Drive API|16 MB/i.test(String(t?.message || "")) && !window.MV) {
      $("ptitle").innerHTML =
        `${esc(e.name)} · too big for Claude’s Drive connector. <a href="${APP_URL}?song=${encodeURIComponent(s || nowKey || "")}" target="_blank" rel="noopener">Play it in the Maj Vault app</a> (no size limit)`;
      return;
    }
    $("ptitle").innerHTML =
      t?.code === "nomcp"
        ? `${esc(e.name)} · open this page in claude.ai to stream it, or tap “From phone”`
        : `${esc(e.name)} · couldn’t stream it (${esc(t?.message || t?.code || "unknown error")})${e.id ? `, <a href="${esc(driveUrl(e))}" target="_blank" rel="noopener">play it in Drive</a>` : e.src === "G" ? `, <a href="${esc(gmailHref(e))}" target="_blank" rel="noopener">open the email</a>` : ""}`;
  }
}
let dl = null;
const CRC = (() => {
  const e = new Uint32Array(256);
  for (let t = 0; t < 256; t++) {
    let s = t;
    for (let e = 0; e < 8; e++) {
      s = s & 1 ? (s >>> 1) ^ 3988292384 : s >>> 1;
    }
    e[t] = s >>> 0;
  }
  return e;
})();
// ====================================================================================================
// Files, zips and checksums
// ====================================================================================================
function crc32(e) {
  let t = 4294967295;
  for (let s = 0; s < e.length; s++) {
    t = CRC[(t ^ e[s]) & 255] ^ (t >>> 8);
  }
  return (t ^ 4294967295) >>> 0;
}
async function zipOne(e, t) {
  const s = new Uint8Array(await t.arrayBuffer());
  const a = new TextEncoder().encode(e);
  const n = crc32(s);
  const o = s.length;
  const i = new Date();
  const r = (i.getHours() << 11) | (i.getMinutes() << 5) | (i.getSeconds() >> 1);
  const l = ((i.getFullYear() - 1980) << 9) | ((i.getMonth() + 1) << 5) | i.getDate();
  const c = new DataView(new ArrayBuffer(30));
  [
    [0, 67324752, 4],
    [4, 20, 2],
    [6, 2048, 2],
    [8, 0, 2],
    [10, r, 2],
    [12, l, 2],
    [14, n, 4],
    [18, o, 4],
    [22, o, 4],
    [26, a.length, 2],
    [28, 0, 2],
  ].forEach(([e, t, s]) => (s === 4 ? c.setUint32(e, t, true) : c.setUint16(e, t, true)));
  const d = new DataView(new ArrayBuffer(46));
  [
    [0, 33639248, 4],
    [4, 20, 2],
    [6, 20, 2],
    [8, 2048, 2],
    [10, 0, 2],
    [12, r, 2],
    [14, l, 2],
    [16, n, 4],
    [20, o, 4],
    [24, o, 4],
    [28, a.length, 2],
    [30, 0, 2],
    [32, 0, 2],
    [34, 0, 2],
    [36, 0, 2],
    [38, 0, 4],
    [42, 0, 4],
  ].forEach(([e, t, s]) => (s === 4 ? d.setUint32(e, t, true) : d.setUint16(e, t, true)));
  const u = new DataView(new ArrayBuffer(22));
  [
    [0, 101010256, 4],
    [4, 0, 2],
    [6, 0, 2],
    [8, 1, 2],
    [10, 1, 2],
    [12, 46 + a.length, 4],
    [16, 30 + a.length + o, 4],
    [20, 0, 2],
  ].forEach(([e, t, s]) => (s === 4 ? u.setUint32(e, t, true) : u.setUint16(e, t, true)));
  return new Blob([c, a, s, d, a, u], {
    type: "application/zip",
  });
}
async function saveBlob(e, t, s) {
  if (window.MV?.saveFile) {
    window.MV.saveFile(e.replace(/^\d{4}-\d{2}-\d{2} \d{4} · /, ""), t);
    return;
  }
  if (!dl) {
    toast("Downloading needs this page open in claude.ai.");
    return;
  }
  const a = s?.textContent;
  if (s) {
    s.disabled = true;
    s.textContent = "Preparing…";
  }
  try {
    const s = e.replace(/^\d{4}-\d{2}-\d{2} \d{4} · /, "");
    await dl.save({
      filename: s.replace(/\.[^.]+$/, "") + ".zip",
      data: await zipOne(s, t),
    });
    toast(`Saved ${s} (inside a .zip — tap it to get the audio file).`);
  } catch (e) {
    if (e?.code !== "declined") {
      toast(
        e?.code === "rate_limited"
          ? "One download at a time — try again in a moment."
          : "Couldn’t save that file here.",
      );
    }
  } finally {
    if (s) {
      s.disabled = false;
      s.textContent = a;
    }
  }
}
const APP_URL = "https://maj647.github.io/maj-vault/";
async function downloadV(e, t) {
  const s = window.MV?.downloadUrl?.(e);
  if (s) {
    const e = Object.assign(document.createElement("a"), {
      href: s,
      download: "",
    });
    document.body.append(e);
    e.click();
    e.remove();
    return;
  }
  if (t) {
    t.disabled = true;
    t.textContent = "Fetching…";
  }
  try {
    const s = await fetchAudio(e);
    if (t) {
      t.disabled = false;
      t.textContent = "Download";
    }
    await saveBlob(e.name, s, t);
  } catch (s) {
    if (t) {
      t.disabled = false;
      t.textContent = "Download";
    }
    if (!window.MV && /10\s*MB|too large|exceed|standard Drive API|16 MB/i.test(String(s?.message || ""))) {
      const t = [...songs].find(([, t]) => t.versions.includes(e))?.[0] || "";
      toast("Too big for Claude’s Drive connector. Opening it in the Maj Vault app…");
      window.open(APP_URL + "?song=" + encodeURIComponent(t), "_blank", "noopener");
    } else {
      toast("Couldn’t fetch that file: " + (s?.message || s?.code || "error"));
    }
  }
}
function startUrl(e, t) {
  const s = $("audio");
  s.loop = false;
  s.src = e;
  $("ptitle").textContent = t;
  s.onloadedmetadata = () => {
    if (seekTo) {
      s.currentTime = seekTo;
      seekTo = 0;
    }
  };
  s.play().catch(() => {});
}
function startBlob(e, t) {
  const s = $("audio");
  if (objUrl) {
    URL.revokeObjectURL(objUrl);
  }
  s.loop = false;
  objUrl = URL.createObjectURL(e);
  s.src = objUrl;
  $("ptitle").textContent = t;
  if (nowV && !wavesIdx.has(normName(nowV.name)) && e.size < 60000000) {
    window.mvWaveFromBlob?.(normName(nowV.name), e);
  }
  s.onloadedmetadata = () => {
    if (seekTo) {
      s.currentTime = seekTo;
      seekTo = 0;
    }
  };
  s.play().catch(() => {});
}
$("pdl").onclick = () => (curBlob ? saveBlob(curName, curBlob, $("pdl")) : nowV && downloadV(nowV, $("pdl")));
(async () => {
  try {
    dl = await window.claude?.use?.("downloads");
  } catch (e) {
    dl = null;
  }
  if (curBlob) {
    $("pdl").hidden = !dl;
  }
})();
$("pick").addEventListener("change", async (e) => {
  const t = [...e.target.files];
  e.target.value = "";
  if (!t.length) {
    return;
  }
  let s = 0;
  for (const e of t) {
    const t = normName(e.name);
    if (allNames.has(t)) {
      s++;
      cachePut(t, e);
    }
  }
  const a = nowV && t.find((e) => normName(e.name) === normName(nowV.name));
  const n = a || t[0];
  startBlob(n, n.name + " · from your phone");
  toast(
    s
      ? `${s} file${s === 1 ? "" : "s"} matched your songs and will play from this device next time.`
      : "Playing from your phone. That file name isn’t in the tracker, so it wasn’t kept.",
  );
});
const normName = (e) =>
  String(e || "")
    .toLowerCase()
    .replace(/^\d{4}-\d{2}-\d{2} \d{4} · /, "")
    .replace(/\s+/g, " ")
    .trim();
let allNames = new Set();
const keepOffline = () => {
  try {
    return localStorage.getItem("keep-offline") !== "no";
  } catch (e) {
    return true;
  }
};
let idbP = null;
// ====================================================================================================
// Local storage (IndexedDB) and caches
// ====================================================================================================
function idb() {
  idbP ||= new Promise((e) => {
    try {
      const t = indexedDB.open("majvault", 1);
      t.onupgradeneeded = () => {
        t.result.createObjectStore("audio");
        t.result.createObjectStore("meta");
      };
      t.onsuccess = () => e(t.result);
      t.onerror = () => e(null);
    } catch (t) {
      e(null);
    }
  });
  return idbP;
}
async function idbDo(e, t, s) {
  const a = await idb();
  if (a) {
    return new Promise((n) => {
      try {
        const o = a.transaction(e, t);
        const i = s(o.objectStore(e));
        o.oncomplete = () => n(i?.result ?? null);
        o.onerror = () => n(null);
      } catch (e) {
        n(null);
      }
    });
  } else {
    return null;
  }
}
const cacheGet = (e) => idbDo("audio", "readonly", (t) => t.get(e));
const cachePut = (e, t) => idbDo("audio", "readwrite", (s) => s.put(t, e));
const metaGet = (e) => idbDo("meta", "readonly", (t) => t.get(e));
const metaPut = (e, t) => idbDo("meta", "readwrite", (s) => s.put(t, e));
function toast(e) {
  const t = $("toast");
  t.textContent = e;
  t.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => (t.hidden = true), 5000);
}
const ACCT = window.MV_EMAIL || "";
const gmDay = (e, t) => {
  const s = new Date(e.slice(0, 10) + "T12:00:00");
  s.setDate(s.getDate() + t);
  return `${s.getFullYear()}/${String(s.getMonth() + 1).padStart(2, "0")}/${String(s.getDate()).padStart(2, "0")}`;
};
function gmailHref(e) {
  const t = `https://mail.google.com/mail/u/${ACCT}/#all/${e.tid}`;
  navigator.userAgent;
  return e.gmail || t;
}
document.addEventListener(
  "click",
  (e) => {
    const t = e.target.closest("a.gapp");
    if (!t) {
      return;
    }
    const s = t.dataset.q;
    try {
      navigator.clipboard.writeText(s).then(
        () => toast("Search copied. In Gmail, tap search and paste: it finds this exact email."),
        () => toast("In Gmail, search: " + s),
      );
    } catch (e) {
      toast("In Gmail, search: " + s);
    }
  },
  true,
);
let lyrics = null;
let lyrByKey = new Map();
let lyrUpdated = "";
async function gunzipB64(e) {
  const t = Uint8Array.from(atob(e), (e) => e.charCodeAt(0));
  const s = new Blob([t]).stream().pipeThrough(new DecompressionStream("gzip"));
  return await new Response(s).text();
}
let lastLyr = null;
function setLyrics(e) {
  lastLyr = e;
  const t = new Set((e.songs || []).map((e) => songKey(e.f)));
  const s = (webLyr !== undefined ? webLyr : []).filter((e) => !t.has(songKey(e.f)) && !e.none && e.l?.length);
  lyrics = [...(e.songs || []), ...s].map((e) => ({
    ...e,
    low: e.l.map(([e, t]) => applyVocab(t).toLowerCase()),
  }));
  lyrUpdated = e.updated || "";
  simIndex = null;
  lyrByKey = new Map(lyrics.map((e) => [songKey(e.f), e]));
  for (const e of lyrics) {
    if (!lyrByKey.has(songKey(e.s))) {
      lyrByKey.set(songKey(e.s), e);
    }
  }
  $("lyrstat").textContent =
    `${lyrics.length} song${lyrics.length === 1 ? "" : "s"} searchable by lyrics · updated ${fmtD(lyrUpdated)}`;
  draw();
}
// ====================================================================================================
// Lyrics (from the Mac and the cloud)
// ====================================================================================================
async function loadLyrics() {
  try {
    const e = (await search(`parentId = '${D.vault.index}'`)).find((e) => e.title === "lyrics.json.gz");
    if (!e) {
      if (!lyrics) {
        $("lyrstat").textContent = "Lyrics search turns on after your Mac transcribes its first songs.";
      }
      return;
    }
    const t = await metaGet("lyrics");
    if (t && t.mod === e.modifiedTime) {
      if (!lyrics) {
        setLyrics(t.data);
      }
      return;
    }
    const s = await mcp.callTool(
      DRIVE,
      "download_file_content",
      {
        fileId: e.id,
      },
      {
        cache: false,
      },
    );
    const a = JSON.parse(await gunzipB64(s.payload?.content || ""));
    metaPut("lyrics", {
      mod: e.modifiedTime,
      data: a,
    });
    setLyrics(a);
  } catch (e) {
    if (!lyrics) {
      $("lyrstat").textContent = "Couldn’t load the lyrics index. Press Refresh to try again.";
    }
  }
}
function lyricHits(e) {
  if (!lyrics || e.length < 3) {
    return [];
  }
  const t = e.split(/\s+/).filter(Boolean);
  const s = [];
  for (const e of lyrics) {
    for (let a = 0; a < e.low.length; a++) {
      const n = e.low[a] + " " + (e.low[a + 1] || "");
      if (t.every((e) => n.includes(e))) {
        s.push({
          x: e,
          i: a,
        });
        break;
      }
    }
    if (s.length >= 30) {
      break;
    }
  }
  return s;
}
function mark(e, t) {
  let s = esc(e);
  for (const e of t.split(/\s+/).filter((e) => e.length > 1)) {
    s = s.replace(new RegExp(e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), (e) => `<mark>${e}</mark>`);
  }
  return s;
}
function drawLyr(e) {
  const t = $("lyrout");
  if (!e || e.length < 3 || tab === "kmaj") {
    t.innerHTML = "";
    return;
  }
  if (!lyrics) {
    t.innerHTML = "";
    return;
  }
  const s = lyricHits(e);
  if (!s.length) {
    t.innerHTML = `<div class="lyr"><h3>Lyrics <small>no line matches “${esc(e)}”</small></h3></div>`;
    return;
  }
  const a = drawLyr.all === e ? s : s.slice(0, 6);
  t.innerHTML = `<section class="lyr"><div class="lyrhd"><span>${ICON.lyr} In the lyrics</span><small>${s.length}${s.length >= 30 ? "+" : ""} song${s.length === 1 ? "" : "s"}</small></div><div class="lhits">${a
    .map(({ x: t, i: s }, a) => {
      const [n, o] = t.l[s];
      return `<button class="lhit" type="button" data-lh="${a}" style="--d:${a * 40}ms"><span class="lplay">${ICON.play}</span><span class="lbody"><span class="ll">${mark(o, e)}</span><span class="ls">${esc(t.s)} · ${((e) => Math.floor(e / 60) + ":" + String(Math.floor(e % 60)).padStart(2, "0"))(n)}</span></span></button>`;
    })
    .join(
      "",
    )}</div>${s.length > a.length ? `<button class="btn lmore" type="button" data-lmore>Show all ${s.length}</button>` : ""}</section>`;
  t.onclick = (t) => {
    if (t.target.closest("[data-lmore]")) {
      drawLyr.all = e;
      drawLyr(e);
      return;
    }
    const s = t.target.closest("[data-lh]");
    if (!s) {
      return;
    }
    const { x: n, i: o } = a[+s.dataset.lh];
    const i =
      [...songs.keys()].find((e) => e.endsWith("|" + songKey(n.f))) ||
      [...songs.keys()].find((e) => e.endsWith("|" + songKey(n.s)));
    const r = i && songs.get(i);
    const l = r && (r.versions.find((e) => normName(e.name) === normName(n.f) && playable(e)) || mainVersion(i, r));
    if (l) {
      unlockAudio();
      play(l, n.l[o][0], i);
      setTimeout(() => window.mvLyrics?.openFor(i), 250);
    }
  };
}
let impStop = false;
function gmailOnlyPicks() {
  const e = [];
  for (const [t, s] of songs) {
    if (s.role !== "artist" || !s.gmailOnly) {
      continue;
    }
    const a = [...s.versions]
      .reverse()
      .find((e) => e.tid && AUDIO.test(e.name) && !/\b(inst|instrumental|beat)\b/i.test(e.name));
    if (a) {
      e.push({
        k: t,
        s: s,
        v: a,
      });
    }
  }
  return e;
}
function b64urlToBytes(e) {
  e = String(e || "")
    .replace(/[^A-Za-z0-9+/_=-]/g, "")
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .replace(/=+$/, "");
  e += "=".repeat((4 - (e.length % 4)) % 4);
  const t = atob(e);
  const s = new Uint8Array(t.length);
  for (let e = 0; e < t.length; e++) {
    s[e] = t.charCodeAt(e);
  }
  return s;
}
// ====================================================================================================
// Gmail attachments
// ====================================================================================================
function findAttachment(e, t) {
  const s = new TextDecoder("latin1").decode(e).split(/\r?\n--[^\r\n]+/);
  let a = null;
  let n = 0;
  let o = null;
  for (const e of s) {
    const s = e.match(/filename\*?=(?:"([^"]+)"|([^\r\n;]+))/i) || [];
    const i = decodeMimeWord((s[1] || s[2] || "").trim());
    if (!i || !/Content-Transfer-Encoding:\s*base64/i.test(e)) {
      continue;
    }
    const r = e
      .split(/\r?\n\r?\n/)
      .slice(1)
      .join("")
      .replace(/[^A-Za-z0-9+\/=]/g, "");
    const l = {
      name: i,
      type: ((e.match(/Content-Type:\s*([^;\r\n]+)/i) || [])[1] || "audio/mpeg").trim(),
      body: r,
    };
    if (normName(i) === normName(t)) {
      return l;
    }
    if (AUDIO.test(i)) {
      if (looseName(i) === looseName(t)) {
        a = a || l;
      }
      n = (n || 0) + 1;
      o = l;
    }
  }
  return a || (n === 1 ? o : null);
}
function decodeMimeWord(e) {
  return e.replace(/=\?([^?]+)\?([BQ])\?([^?]*)\?=/gi, (e, t, s, a) => {
    try {
      const e =
        s.toUpperCase() === "B"
          ? Uint8Array.from(atob(a), (e) => e.charCodeAt(0))
          : new TextEncoder().encode(
              a.replace(/_/g, " ").replace(/=([0-9A-F]{2})/gi, (e, t) => String.fromCharCode(parseInt(t, 16))),
            );
      return new TextDecoder(t).decode(e);
    } catch (e) {
      return a;
    }
  });
}
$("impbtn").onclick = () => {
  const e = gmailOnlyPicks().length;
  $("impinfo").textContent =
    `${e} songs exist only as Gmail attachments. This copies the newest version of each into ${APPNAME} › From Gmail in your Drive, so your Mac can transcribe them and you can play them anywhere. Files over 16 MB are skipped. Nothing is sent to anyone and nothing in Gmail changes.`;
  $("implog").innerHTML = "";
  $("impbar").style.width = "0";
  $("impgo").disabled = false;
  $("impgo").textContent = "Start import";
  $("imp").showModal();
};
$("impclose").onclick = () => {
  impStop = true;
  $("imp").close();
};
const looseName = (e) =>
  normName(e)
    .replace(/\.[a-z0-9]{2,4}$/, "")
    .replace(/[^a-z0-9]/g, "");
const safeFolder = (e) => e.replace(/[\\/:*?"<>|]/g, "-").slice(0, 90);
$("impgo").onclick = async () => {
  if (!mcp) {
    return;
  }
  impStop = false;
  $("impgo").disabled = true;
  $("impgo").textContent = "Importing…";
  const e = (e, t) => {
    const s = document.createElement("div");
    s.textContent = e;
    if (t) {
      s.className = t;
    }
    $("implog").prepend(s);
  };
  const t = gmailOnlyPicks();
  let s;
  try {
    s = await mcp.listTools();
  } catch (e) {}
  if (!s?.fileArgs) {
    e("This view can’t upload files. Open the page in claude.ai on your Mac or phone and try again.", "err");
    $("impgo").disabled = false;
    $("impgo").textContent = "Start import";
    return;
  }
  const a = new Map(
    (await search(`parentId = '${D.vault.gmail}' and mimeType = 'application/vnd.google-apps.folder'`)).map((e) => [
      e.title,
      e.id,
    ]),
  );
  const n = new Set();
  const o = [...a.values()];
  for (let e = 0; e < o.length; e += 25) {
    (
      await search(
        "(" +
          o
            .slice(e, e + 25)
            .map((e) => `parentId = '${e}'`)
            .join(" or ") +
          ")",
      )
    ).forEach((e) => n.add(normName(e.title)));
  }
  let i = 0;
  let r = 0;
  let l = 0;
  let c = 0;
  for (const { s: s, v: o } of t) {
    if (impStop) {
      break;
    }
    i++;
    $("impbar").style.width = (i * 100) / t.length + "%";
    if (n.has(normName(o.name))) {
      l++;
    } else {
      try {
        const t = await mcp.callTool(
          GMAIL,
          "get_thread",
          {
            threadId: o.tid,
            messageFormat: "MINIMAL",
          },
          {
            cache: false,
          },
        );
        const n = t.payload?.messages || [];
        const i = n.find((e) => (e.date || "").slice(0, 10) === (o.date || "").slice(0, 10)) || n[0];
        if (!i) {
          throw {
            message: "email not found",
          };
        }
        const c = await mcp.callTool(
          GMAIL,
          "get_message",
          {
            messageId: i.id,
            messageFormat: "RAW",
          },
          {
            cache: false,
          },
        );
        const d = findAttachment(b64urlToBytes(c.payload?.raw || ""), o.name);
        if (!d) {
          throw {
            message: "no audio attachment in that email",
          };
        }
        const u = Uint8Array.from(atob(d.body), (e) => e.charCodeAt(0));
        if (u.length > 16000000) {
          l++;
          e(`Skipped (over 16 MB): ${o.name}`);
          continue;
        }
        const p = safeFolder(s.title);
        let m = a.get(p);
        if (!m) {
          const e = await mcp.callTool(
            DRIVE,
            "create_file",
            {
              title: p,
              parentId: D.vault.gmail,
              contentMimeType: "application/vnd.google-apps.folder",
            },
            {
              cache: false,
            },
          );
          m = e.payload?.id;
          a.set(p, m);
        }
        const f = (o.date || "").slice(0, 10) + " 0000 · ";
        await mcp.callTool(
          DRIVE,
          "create_file",
          {
            title: f + d.name,
            parentId: m,
            contentMimeType: d.type,
            disableConversionToGoogleType: true,
            content: {
              $file: {
                data: new Blob([u], {
                  type: d.type,
                }),
                name: d.name.replace(/[^\w.\- ]/g, "_"),
                type: d.type,
              },
            },
          },
          {
            cache: false,
          },
        );
        r++;
        e(`Copied: ${s.title}`);
      } catch (t) {
        c++;
        e(`Not copied: ${o.name} (${t?.message || t?.code || "error"})`, "err");
      }
    }
  }
  e(`${impStop ? "Stopped." : "Done."} ${r} copied, ${l} already there or skipped, ${c} not copied.`);
  $("impgo").disabled = false;
  $("impgo").textContent = "Run again";
  syncVault();
};
$("pclose").onclick = () => {
  const e = $("audio");
  e.pause();
  e.removeAttribute("src");
  $("player").hidden = true;
  dockVis();
};
const driveUrl = (e) => e.view || (e.id ? `https://drive.google.com/file/d/${e.id}/view` : e.gmail);
const picked = new Map();
function dockVis() {
  $("dock").hidden = $("player").hidden && picked.size === 0;
}
function updTray() {
  $("tray").hidden = picked.size === 0;
  $("tcount").textContent = `${picked.size} file${picked.size === 1 ? "" : "s"} selected`;
  dockVis();
}
function openSend() {
  const e = [...picked.values()];
  $("selfiles").innerHTML =
    `<div class="note">${e.length === 1 ? "Only this file is sent. Other files from its email are never included:" : "Only these files are sent:"}</div>${e.map((e) => `<div><b>${esc(e.name)}</b> <span class="note">${esc(versionLabel(e.name))}</span></div>`).join("")}`;
  const t = [...new Set(e.map((e) => e.song))];
  $("subj").value = $("subj").value || (t.length === 1 ? t[0] : "New music from " + ARTIST);
  $("msg").value = $("msg").value || "";
  const s = e.length === 1 && (!e[0].size || e[0].size <= 16000000);
  const a = e.every((e) => e.id) || !!window.MV;
  $("mode-attach").disabled = !s;
  $("mode-link").disabled = !a;
  if (!a && s) {
    $("mode-attach").checked = true;
  } else if (!s) {
    $("mode-link").checked = true;
  }
  $("aimsg").hidden = !sample;
  fillChips();
  hideTouched = false;
  autoHide();
  $("sendnote").className = "note";
  $("sendnote").textContent = mcp
    ? ""
    : "Sending needs your Google Drive and Gmail connections, which this view can’t reach.";
  $("dlg").showModal();
}
$("tclear").onclick = () => {
  picked.clear();
  updTray();
  draw();
};
$("tsend").onclick = () => openSend();
$("cancel").onclick = () => $("dlg").close();
const emails = () =>
  $("to")
    .value.split(/[,;\s]+/)
    .map((e) => e.trim())
    .filter(Boolean);
const validEmail = (e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
const GENRES = [
  [/\bdrill\b|drillers/i, "drill"],
  [/\br\s?&\s?b\b|\brnb\b/i, "r&b"],
  [/\bedm\b|\bhouse\b|\btechno\b/i, "edm"],
  [/reggaeton|perreo/i, "reggaeton"],
  [/\bafro(beats?)?\b/i, "afrobeats"],
  [/dancehall|yawdy|\bgyal\b/i, "dancehall"],
  [/\bpluggn?b\b|\bplugg?\b/i, "pluggnb"],
  [/\btrap\b/i, "trap"],
  [/\bjersey\b/i, "jersey club"],
  [/\brage\b/i, "rage"],
  [/boom\s?bap/i, "boom bap"],
  [/\blo-?fi\b/i, "lofi"],
  [/\brock\b/i, "rock"],
  [/amapiano/i, "amapiano"],
  [/freestyle/i, "freestyle"],
  [/\bacoustic\b/i, "acoustic"],
  [/\bpop\b/i, "pop"],
  [/\bremix\b/i, "remix"],
];
function nameTags(e, t) {
  const s =
    t.title +
    " " +
    t.versions.map((e) => e.name + " " + (e.subject || "")).join(" ") +
    " " +
    sessionsFor(t)
      .map((e) => e.name)
      .join(" ");
  const a = new Set(GENRES.filter(([e]) => e.test(s)).map(([, e]) => e));
  const n = (s.match(/\b(\d{2,3})\s?bpm\b/i) || [])[1];
  if (n) {
    const e = +n;
    a.add(e >= 135 && e <= 150 ? "140s" : e >= 160 ? "fast" : e <= 90 ? "slow" : "mid-tempo");
  }
  return [...a];
}
const genreTags = (e) => {
  const t = noteOf(e) || {};
  const s = songs.get(e);
  return [
    ...new Set([
      ...((s && s.styles) || []).slice(0, 2),
      ...(t.autoTags || []),
      ...(s ? nameTags(e, s).filter((e) => !s.bpm || !/^(140s|fast|slow|mid-tempo)$/.test(e)) : []),
    ]),
  ].slice(0, 5);
};
async function aiTags(e) {
  const t = songs.get(e);
  if (!t || !sample) {
    return null;
  }
  const s = lyrFor(0, t);
  const a = t.an;
  const n = `Tag this song by genre and mood for a private catalogue. Return ONLY a JSON array of 1 to 4 short lowercase tags, using specific sub-genre words where they fit (for example "cloud rap", "rage", "plugg", "drill", "trap soul", "melodic rap", "jersey club", "dark", "toronto"). Base it on the audio analysis and lyrics if given, otherwise the titles. Always give at least one genre tag. Never invent artists.\nAUDIO ANALYSIS: ${a ? [(a.styles || []).map((e) => e[0] + " " + Math.round(e[1] * 100) + "%").join(", "), a.bpm ? a.bpm.bpm + " BPM" : "", a.key ? a.key.key : "", (a.moods || []).map((e) => e[0]).join(" ")].filter(Boolean).join(" · ") : "(none yet)"}\nTITLE: ${t.title}\nVERSION NAMES: ${t.versions
    .map((e) => e.name)
    .slice(-8)
    .join(" | ")}\nLYRICS: ${
    s
      ? s.l
          .map((e) => e[1])
          .join(" / ")
          .slice(0, 3000)
      : "(none)"
  }`;
  const o = (await sample.json)
    ? await sample.json(n, {
        modelTier: "quick",
      })
    : JSON.parse(
        (
          await sample(n, {
            modelTier: "quick",
          })
        ).text,
      );
  const i = (Array.isArray(o) ? o : [])
    .map((e) => String(e).toLowerCase().trim())
    .filter((e) => e && e.length < 24)
    .slice(0, 4);
  await writeNote(e, {
    autoTags: i,
    tagged: new Date().toISOString().slice(0, 10),
  });
  return i;
}
let tagRun = false;
async function tagAll(e) {
  if (tagRun) {
    tagRun = false;
    return;
  }
  tagRun = true;
  e.textContent = "Stop tagging";
  const t = [...songs.entries()]
    .filter(([e, t]) => t.role === "artist" && !(noteOf(e) || {}).tagged)
    .sort((e, t) => (lyrByKey.has(songKey(t[1].title)) ? 1 : 0) - (lyrByKey.has(songKey(e[1].title)) ? 1 : 0))
    .slice(0, 60);
  let s = 0;
  for (const [e] of t) {
    if (!tagRun) {
      break;
    }
    try {
      await aiTags(e);
      s++;
      $("lyrstat").textContent = `Tagged ${s} of ${t.length}…`;
    } catch (e) {
      if (e?.code === "rate_limited") {
        await new Promise((e) => setTimeout(e, 15000));
      } else if (e?.code === "not_granted") {
        break;
      }
    }
  }
  tagRun = false;
  e.textContent = "Auto-tag genres";
  toast(`Tagged ${s} songs. Run again to do the next batch.`);
  draw();
}
let groups = null;
const DEFAULT_GROUPS = (window.__VAULT__ && window.__VAULT__.groups) || [];
let contactsCache = null;
function contacts() {
  if (contactsCache) {
    return contactsCache;
  }
  const e = new Map();
  const t = (t, s, a, n) => {
    t = t.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(t) || t === String(ACCT).toLowerCase()) {
      return;
    }
    const o = e.get(t) || {
      email: t,
      sent: 0,
      got: 0,
      last: "",
      songs: new Set(),
    };
    if (s === "to") {
      o.sent++;
    } else {
      o.got++;
    }
    if ((a.date || "") > o.last) {
      o.last = a.date || "";
    }
    o.songs.add(n);
    e.set(t, o);
  };
  for (const [e, s] of songs) {
    for (const a of s.versions) {
      if (a.src === "G" && a.who) {
        if (a.who.startsWith("→")) {
          a.who
            .slice(2)
            .split(/,\s*/)
            .forEach((s) => t(s, "to", a, e));
        } else if (a.who.startsWith("←")) {
          t(a.who.slice(2), "from", a, e);
        }
      }
    }
  }
  contactsCache = [...e.values()].sort((e, t) => t.sent + t.got - (e.sent + e.got));
  return contactsCache;
}
const nick = (e) => (groupsDoc?.nicks || {})[e] || "";
const MAX_TO = 100;
function approvedSet() {
  loadGroupsLocal();
  const e = new Set((groupsDoc?.approved || []).map((e) => e.toLowerCase()));
  groups.forEach((t) => t.emails.forEach((t) => e.add(t.toLowerCase())));
  return e;
}
const isApproved = (e) => approvedSet().has(String(e).toLowerCase());
function approve(e, t) {
  groupsDoc = groupsDoc || {
    groups: groups,
    nicks: {},
  };
  const s = new Set(groupsDoc.approved || []);
  if (t) {
    s.add(e.toLowerCase());
  } else {
    s.delete(e.toLowerCase());
  }
  groupsDoc.approved = [...s];
  saveGroupsDoc();
}
let groupsDoc = null;
async function saveGroupsDoc() {
  const e = {
    groups: groups,
    nicks: groupsDoc?.nicks || {},
    approved: groupsDoc?.approved || [],
    updated: new Date().toISOString().slice(0, 16),
  };
  groupsDoc = e;
  if (ndb && uid) {
    try {
      await ndb
        .collection("data/users/" + uid)
        .doc("groups")
        .set(e);
    } catch (e) {
      toast("Groups not saved: " + (e?.message || e?.code));
    }
  } else {
    try {
      localStorage.setItem("groups", JSON.stringify(e));
    } catch (e) {}
  }
}
// ====================================================================================================
// Contacts and groups
// ====================================================================================================
function loadGroupsLocal() {
  if (!groups) {
    try {
      const e = localStorage.getItem("groups");
      if (e) {
        groupsDoc = JSON.parse(e);
        groups = groupsDoc.groups;
      }
    } catch (e) {}
    groups ||= DEFAULT_GROUPS.map((e) => ({
      ...e,
    }));
  }
}
let showAll = false;
function contactsPage() {
  loadGroupsLocal();
  const e = approvedSet();
  const t = contacts();
  const s = [...e].map(
    (e) =>
      t.find((t) => t.email === e) || {
        email: e,
        sent: 0,
        got: 0,
        songs: new Set(),
        last: "",
      },
  );
  const a = t.filter((t) => !e.has(t.email));
  const n = (e, t) =>
    `<tr><td>${t ? `<input type="checkbox" data-cpick="${esc(e.email)}" aria-label="Select ${esc(e.email)}">` : ""}</td><td><input type="text" data-nick="${esc(e.email)}" value="${esc(nick(e.email))}" placeholder="Add a name" aria-label="Name for ${esc(e.email)}"></td><td>${esc(e.email)}</td><td class="n">${e.sent}</td><td class="n">${e.got}</td><td class="n">${e.songs.size}</td><td class="n">${fmtD(e.last)}</td><td><button class="btn" type="button" data-appr="${esc(e.email)}" data-on="${t ? 0 : 1}">${t ? "Remove" : "Approve"}</button></td></tr>`;
  const o =
    "<thead><tr><th></th><th>Name</th><th>Email</th><th>You sent</th><th>Sent you</th><th>Songs</th><th>Last</th><th></th></tr></thead>";
  return `<div class="grpcard"><h4>How sending stays safe</h4><p class="note">You can only send to approved contacts. Every send shows exactly who gets what and waits 6 seconds so you can cancel. Drive links are view-only and only work for the people named. Nobody else can open this page.</p></div>\n  <div class="grpcard"><h4>Groups</h4>${groups.map((e, t) => `<div class="grp"><h4>${esc(e.name)} <small>${e.emails.length} people</small> <button class="btn" type="button" data-grpdel="${t}">Remove group</button></h4><div class="chips">${e.emails.map((e) => `<span class="chip">${esc(nick(e) || e)}${nick(e) ? `<small>${esc(e)}</small>` : ""} <button class="jump" type="button" data-grprm="${t}|${esc(e)}" aria-label="Remove ${esc(e)}">×</button></span>`).join("")}</div></div>`).join("")}\n  <div class="nrow"><label for="grpname" style="font-size:13px;font-weight:600">Group<input id="grpname" type="text" placeholder="Crew" list="grplist" style="margin-left:8px"></label><datalist id="grplist">${groups.map((e) => `<option value="${esc(e.name)}">`).join("")}</datalist><button class="btn primary" type="button" id="grpadd">Add checked to group</button></div></div>\n  ${(() => {
    const e = creditsByPerson();
    return `<div class="grpcard"><h4>Credits <small class="note">who worked on what</small> ${e.length ? '<button class="btn" type="button" id="credexp">Download credits sheet</button>' : ""}</h4>${e.length ? e.map((e) => `<div class="grp"><h4>${esc(e.name)} <small>${esc(e.who || "")} · ${e.items.length} song${e.items.length === 1 ? "" : "s"}</small></h4><div class="chips">${e.items.map((e) => `<button class="chip" type="button" data-jump="${esc(e.k)}">${esc(e.title)} · ${esc(e.role)}</button>`).join("")}</div></div>`).join("") : '<p class="note">Open a song › Credits to confirm who recorded, mixed, mastered or produced it. They show up here.</p>'}</div>`;
  })()}\n  <h3 style="margin:4px 0 0;font:600 15px var(--body)">Approved contacts <small class="note">${s.length}</small></h3>\n  <div class="wrapx"><table class="ctab">${o}<tbody>${s.map((e) => n(e, true)).join("") || '<tr><td colspan="8" class="note">No approved contacts yet.</td></tr>'}</tbody></table></div>\n  <div class="nrow"><button class="btn" type="button" id="showall">${showAll ? "Hide" : "Review"} ${a.length} other addresses from your song emails</button><span class="note">They can't be sent to until you approve them.</span></div>\n  ${showAll ? `<div class="wrapx"><table class="ctab">${o}<tbody>${a.map((e) => n(e, false)).join("")}</tbody></table></div>` : ""}`;
}
async function nameVersion(e, t, s) {
  const a = noteOf(e)?.vnames || {};
  const n = normName(t.name);
  const o = s ?? (await askText("Name this version (leave empty for the automatic name)", a[n] || ""));
  if (o == null) {
    return;
  }
  const i = {
    ...a,
  };
  if (o.trim()) {
    i[n] = o.trim().slice(0, 60);
  } else {
    delete i[n];
  }
  await writeNote(e, {
    vnames: i,
  });
  draw();
  window.mvNpRefresh?.();
  if (!s) {
    toast(o.trim() ? `Named “${o.trim()}”.` : "Back to the automatic name.");
  }
}
async function writeNote(e, t) {
  const s = songs.get(e);
  const a = {
    ...(noteOf(e) || {
      key: e,
      title: s.title,
      status: "",
      text: "",
      tags: [],
    }),
    ...t,
    updated: new Date().toISOString().slice(0, 16),
  };
  notes.set(noteId(e), a);
  if (ndb && uid) {
    try {
      await ndb
        .collection("data/users/" + uid)
        .doc(noteId(e))
        .set(a);
    } catch (e) {
      toast("Not saved: " + (e?.message || e?.code));
    }
  } else {
    try {
      localStorage.setItem("note:" + e, JSON.stringify(a));
    } catch (e) {}
  }
}
function toggleFlag(e) {
  const t = !noteOf(e)?.flag;
  writeNote(e, {
    flag: t,
  });
  toast(t ? "Flagged to send. Pick “Flagged to send” in the filter to see them all." : "Flag removed.");
  draw();
}
$("out").addEventListener(
  "click",
  (e) => {
    if (e.target.closest("#grpadd")) {
      const e = ($("grpname").value || "Crew").trim();
      const t = [...document.querySelectorAll("[data-cpick]:checked")].map((e) => e.dataset.cpick);
      if (!t.length) {
        toast("Check at least one person first.");
        return;
      }
      let s = groups.find((t) => t.name.toLowerCase() === e.toLowerCase());
      if (!s) {
        s = {
          name: e,
          emails: [],
        };
        groups.push(s);
      }
      t.forEach((e) => {
        if (!s.emails.includes(e)) {
          s.emails.push(e);
        }
      });
      saveGroupsDoc();
      draw();
      toast(`${t.length} added to ${s.name}.`);
      return;
    }
    const t = e.target.closest("[data-appr]");
    if (t) {
      approve(t.dataset.appr, t.dataset.on === "1");
      if (t.dataset.on !== "1") {
        groups.forEach((e) => (e.emails = e.emails.filter((e) => e !== t.dataset.appr)));
      }
      saveGroupsDoc();
      draw();
      return;
    }
    if (e.target.closest("#showall")) {
      showAll = !showAll;
      draw();
      return;
    }
    if (e.target.closest("#credexp")) {
      const e = new Blob([creditsSheet()], {
        type: "text/csv",
      });
      if (window.MV?.saveFile) {
        window.MV.saveFile("credits.csv", e);
      } else if (dl) {
        dl.save({
          filename: "credits.csv",
          data: e,
        }).catch(() => {});
      }
      return;
    }
    const s = e.target.closest("[data-jump]");
    if (s) {
      tab = s.dataset.jump.split("|")[0];
      draw();
      setTimeout(() => jumpTo(s.dataset.jump), 50);
      return;
    }
    const a = e.target.closest("[data-grpdel]");
    if (a) {
      groups.splice(+a.dataset.grpdel, 1);
      saveGroupsDoc();
      draw();
      return;
    }
    const n = e.target.closest("[data-grprm]");
    if (n) {
      const [e, t] = n.dataset.grprm.split("|");
      groups[+e].emails = groups[+e].emails.filter((e) => e !== t);
      saveGroupsDoc();
      draw();
      return;
    }
    const o = e.target.closest("[data-fix]");
    if (o) {
      const [e, t] = o.dataset.fix.split("|");
      const s = new Set(noteOf(e)?.fix || []);
      if (s.has(t)) {
        s.delete(t);
      } else {
        s.add(t);
      }
      writeNote(e, {
        fix: [...s],
      });
      draw();
      return;
    }
    const i = e.target.closest("[data-retag]");
    if (i) {
      i.disabled = true;
      i.textContent = "Tagging…";
      aiTags(i.dataset.retag).then(
        () => draw(),
        (e) => {
          i.disabled = false;
          i.textContent = "Auto-tag";
          toast("Couldn’t tag: " + (e?.message || e?.code));
        },
      );
      return;
    }
    const r = e.target.closest("[data-flag]");
    if (r) {
      toggleFlag(r.dataset.flag);
      return;
    }
    const l = e.target.closest("[data-sendsong]");
    if (l) {
      sendSong(l.dataset.sendsong);
    }
  },
  true,
);
$("out").addEventListener("change", (e) => {
  const t = e.target.closest("[data-nick]");
  if (t) {
    groupsDoc = groupsDoc || {
      groups: groups,
      nicks: {},
    };
    groupsDoc.nicks = {
      ...(groupsDoc.nicks || {}),
      [t.dataset.nick]: t.value.trim(),
    };
    saveGroupsDoc();
  }
});
let sendSongKey = null;
function bestSendable(e) {
  const t = [...e.versions].reverse().filter((e) => AUDIO.test(e.name) && !/\b(inst|instrumental)\b/i.test(e.name));
  return t.find((e) => e.id) || t.find((e) => e.src === "G" && e.tid) || null;
}
// ====================================================================================================
// Sending songs (email, Drive links)
// ====================================================================================================
function sendSong(e, t) {
  const s = songs.get(e);
  let a = null;
  try {
    a = mainVersion(e, s);
  } catch (e) {}
  const n = t || ((o = a) && AUDIO.test(o.name) && (o.id || (o.src === "G" && o.tid)) ? a : bestSendable(s));
  var o;
  if (n) {
    picked.clear();
    n.song = s.title;
    picked.set(n.id || n.gmail + "|" + n.name, n);
    updTray();
    sendSongKey = e;
    $("subj").value = "";
    $("msg").value = "";
    $("to").value = (noteOf(e)?.sendTo || []).join(", ");
    openSend();
  } else {
    toast(
      s.versions.some((e) => e.src === "L")
        ? "This song is only on your drive or Mac. Bounce or import it to the Vault to send it from here."
        : "No sendable file for this song yet.",
    );
  }
}
function suggestions(e) {
  const t = new Set(e.map((e) => [...songs].find(([, t]) => t.versions.includes(e))?.[0]).filter(Boolean));
  const s = approvedSet();
  const a = contacts().filter((e) => s.has(e.email));
  const n = a.filter((e) => [...t].some((t) => e.songs.has(t)));
  return [...n, ...a.filter((e) => !n.includes(e))].slice(0, 8);
}
function fillChips() {
  loadGroupsLocal();
  const e = new Set(emails().map((e) => e.toLowerCase()));
  $("grpchips").innerHTML = groups
    .map(
      (t, s) =>
        `<button class="chip ${t.emails.every((t) => e.has(t)) ? "on" : ""}" type="button" data-g="${s}">${esc(t.name)}<small>${t.emails.length}</small></button>`,
    )
    .join("");
  $("sugchips").innerHTML = suggestions([...picked.values()])
    .map(
      (t) =>
        `<button class="chip ${e.has(t.email) ? "on" : ""}" type="button" data-em="${esc(t.email)}">${esc(nick(t.email) || t.email.split("@")[0])}</button>`,
    )
    .join("");
  $("contactlist").innerHTML = "";
}
let mailPeople = (() => {
  try {
    return JSON.parse(localStorage.getItem("mv-mailpeople") || "null");
  } catch (e) {
    return null;
  }
})();
const NOT_PEOPLE =
  /no-?reply|do-?not-?reply|notification|mailer-daemon|bounce|support@|info@|news(letter)?@|marketing|billing|receipt|alerts?@|updates?@|hello@|team@|accounts?@|calendar-|@(.*\.)?(google|apple|amazon|paypal|stripe|shopify|facebookmail|instagram|linkedin|tiktok|squarespace|spotify|distrokid)\.com$/i;
async function loadMailPeople(e) {
  if (!e && mailPeople && Date.now() - (mailPeople.at || 0) < 86400000) {
    return mailPeople;
  }
  const t = new Map();
  const s = String(ACCT || "").toLowerCase();
  const a = (e) => {
    const [t, s] = String(e).toLowerCase().split("@");
    if (s === "gmail.com" || s === "googlemail.com") {
      return t.replace(/\./g, "").replace(/\+.*/, "") + "@gmail.com";
    } else {
      return e.toLowerCase();
    }
  };
  const n = a(s);
  const o = (e, s, o, i) => {
    e = String(e || "")
      .trim()
      .toLowerCase()
      .replace(/^.*<([^>]+)>.*$/, "$1");
    if (!validEmail(e) || a(e) === n || NOT_PEOPLE.test(e)) {
      return;
    }
    const r = t.get(e) || {
      email: e,
      name: "",
      n: 0,
      last: "",
    };
    r.n += i;
    if (s && !r.name) {
      r.name = s;
    }
    if ((o || "") > r.last) {
      r.last = o || "";
    }
    t.set(e, r);
  };
  try {
    if (window.MV?.mailPeople) {
      for (const e of await window.MV.mailPeople(600)) {
        o(e.email, e.name, e.date, e.w || 1);
      }
    } else if (mcp) {
      let e = "";
      for (let t = 0; t < 16; t++) {
        const t =
          (
            await mcp.callTool(
              GMAIL,
              "search_threads",
              {
                query: "in:sent",
                pageSize: 50,
                view: "THREAD_VIEW_METADATA_ONLY",
                ...(e
                  ? {
                      pageToken: e,
                    }
                  : {}),
              },
              {
                cache: {
                  staleTime: 3600000,
                },
              },
            )
          ).payload || {};
        for (const e of t.threads || []) {
          for (const t of e.messages || []) {
            if (
              a(
                String(t.sender || "")
                  .replace(/^.*<([^>]+)>.*$/, "$1")
                  .trim(),
              ) === n ||
              (t.labelIds || []).includes("SENT")
            ) {
              [...(t.toRecipients || []), ...(t.ccRecipients || [])].forEach((e) => o(e, "", t.date, 2));
            } else {
              o(t.sender, "", t.date, 1);
            }
          }
        }
        e = t.nextPageToken;
        if (!e) {
          break;
        }
      }
    }
  } catch (e) {}
  if (t.size) {
    mailPeople = {
      at: Date.now(),
      list: [...t.values()],
    };
    try {
      localStorage.setItem("mv-mailpeople", JSON.stringify(mailPeople));
    } catch (e) {}
  }
  return mailPeople;
}
function peopleIndex() {
  const e = new Map();
  const t = (t) => {
    t = t.toLowerCase();
    if (!e.has(t)) {
      e.set(t, {
        email: t,
        name: nick(t),
        songs: 0,
        mails: 0,
        sends: 0,
        last: "",
      });
    }
    return e.get(t);
  };
  for (const e of contacts()) {
    const s = t(e.email);
    s.songs = e.songs.size;
    if (e.last > s.last) {
      s.last = e.last;
    }
  }
  for (const e of (mailPeople && mailPeople.list) || []) {
    if (NOT_PEOPLE.test(e.email)) {
      continue;
    }
    const s = t(e.email);
    s.mails = e.n;
    if (!s.name && e.name) {
      s.name = e.name;
    }
    if (e.last > s.last) {
      s.last = e.last;
    }
  }
  for (const [e] of songs) {
    for (const s of (noteOf(e) || {}).sentLog || []) {
      for (const e of s.to || []) {
        if (!validEmail(e)) {
          continue;
        }
        const a = t(e);
        a.sends++;
        if ((s.at || "") > a.last) {
          a.last = s.at;
        }
      }
    }
  }
  for (const e of approvedSet()) {
    t(e);
  }
  const s = approvedSet();
  return [...e.values()]
    .map((e) => ({
      ...e,
      ok: s.has(e.email),
      score:
        e.sends * 6 +
        e.songs * 3 +
        Math.min(e.mails, 40) +
        (s.has(e.email) ? 8 : 0) +
        (e.last > new Date(Date.now() - 7776000000).toISOString() ? 6 : 0),
    }))
    .sort((e, t) => t.score - e.score);
}
let toSel = 0;
let toItems = [];
function toToken() {
  const e = $("to").value;
  const t = Math.max(e.lastIndexOf(","), e.lastIndexOf(";"));
  return {
    before: t >= 0 ? e.slice(0, t + 1) + " " : "",
    q: e
      .slice(t + 1)
      .trim()
      .toLowerCase(),
  };
}
function drawToSug() {
  const e = $("tosug");
  const { q: t } = toToken();
  const s = new Set(emails().map((e) => e.toLowerCase()));
  const a = peopleIndex().filter((e) => !s.has(e.email));
  toItems = (t ? a.filter((e) => e.email.includes(t) || (e.name || "").toLowerCase().includes(t)) : a).slice(0, 8);
  if (!toItems.length) {
    e.hidden = true;
    $("to").setAttribute("aria-expanded", "false");
    return;
  }
  toSel = Math.min(toSel, toItems.length - 1);
  e.innerHTML =
    toItems
      .map(
        (e, t) =>
          `<div class="tos${t === toSel ? " on" : ""}" role="option" aria-selected="${t === toSel}" data-i="${t}"><span class="tav">${esc(((e.name || e.email)[0] || "?").toUpperCase())}</span><span class="tnm"><b>${esc(e.name || e.email.split("@")[0])}</b><small>${esc(e.email)}</small></span><span class="tmeta">${[e.sends ? `sent ${e.sends}× from here` : "", e.songs ? `${e.songs} song${e.songs === 1 ? "" : "s"}` : "", e.mails ? `${e.mails >= 40 ? "40+" : e.mails} emails` : "", e.last ? fmtD(e.last).replace(/ \d+:\d+$/, "") : ""].filter(Boolean).slice(0, 2).join(" · ")}</span>${e.ok ? '<span class="b v">approved</span>' : '<span class="b warn">tap to approve &amp; add</span>'}</div>`,
      )
      .join("") + (mailPeople ? "" : '<div class="tos note">Loading everyone you’ve emailed…</div>');
  e.hidden = false;
  $("to").setAttribute("aria-expanded", "true");
}
function pickTo(e) {
  const t = toItems[e];
  if (!t) {
    return;
  }
  if (!t.ok) {
    approve(t.email, true);
    toast(`${t.name || t.email} is approved to receive songs. You can remove them in Contacts & groups.`);
  }
  const { before: s } = toToken();
  $("to").value = s + t.email + ", ";
  toSel = 0;
  fillChips();
  autoHide();
  drawToSug();
  $("to").focus();
}
$("to").addEventListener("focus", () => {
  drawToSug();
  loadMailPeople().then(() => {
    if (document.activeElement === $("to")) {
      drawToSug();
    }
  });
});
$("to").addEventListener("input", () => {
  toSel = 0;
  drawToSug();
  autoHide();
});
let hideTouched = false;
function autoHide() {
  $("howto").hidden = emails().filter(validEmail).length < 2;
}
document.querySelectorAll("input[name=howto]").forEach((e) =>
  e.addEventListener("change", () => {
    $("review").hidden = true;
    clearCountdown();
  }),
);
const howTo = () =>
  emails().filter(validEmail).length < 2 ? "one" : document.querySelector("input[name=howto]:checked").value;
function setTo(e) {
  $("to").value = [...new Set(e)].join(", ");
  fillChips();
  autoHide();
}
async function attachmentFor(e) {
  if (window.MV?.attachment) {
    return window.MV.attachment(e);
  }
  if (e.id) {
    const t =
      (
        await mcp.callTool(
          DRIVE,
          "download_file_content",
          {
            fileId: e.id,
          },
          {
            cache: {
              staleTime: 300000,
            },
          },
        )
      ).payload || {};
    return {
      bytes: Uint8Array.from(atob(t.content || ""), (e) => e.charCodeAt(0)),
      type: t.mimeType || "audio/mpeg",
      name: e.name,
    };
  }
  if (!e.tid) {
    throw {
      message: "no email linked to this file",
    };
  }
  const t = await mcp.callTool(
    GMAIL,
    "get_thread",
    {
      threadId: e.tid,
      messageFormat: "PLAIN_TEXT",
    },
    {
      cache: {
        staleTime: 600000,
      },
    },
  );
  const s = t.payload?.messages || [];
  const a = normName(e.name);
  const n =
    s.find((e) => (e.attachments || []).some((e) => normName(e.filename) === a)) ||
    s.find((t) => (t.attachments || []).some((t) => looseName(t.filename) === looseName(e.name))) ||
    s.find(
      (t) =>
        (t.date || "").slice(0, 10) === (e.date || "").slice(0, 10) &&
        (t.attachments || []).filter((e) => AUDIO.test(e.filename || "")).length === 1,
    );
  if (!n) {
    throw {
      message: "the email with this file wasn’t found (it may have been deleted)",
    };
  }
  const o = await mcp.callTool(
    GMAIL,
    "get_message",
    {
      messageId: n.id,
      messageFormat: "RAW",
    },
    {
      cache: false,
    },
  );
  const i = o.payload?.raw || o.payload?.message?.raw || "";
  if (!i) {
    throw {
      message: "Gmail sent back an empty email" + (n.sizeEstimate > 20000000 ? " (it’s very large)" : ""),
    };
  }
  const r = findAttachment(b64urlToBytes(i), e.name);
  if (!r) {
    throw {
      message: `“${e.name}” wasn’t found in its email, so nothing was attached (no other file is ever sent in its place)`,
    };
  }
  if (looseName(r.name) !== looseName(e.name)) {
    throw {
      message: `the email’s file is “${r.name}”, not “${e.name}”, so it wasn’t attached`,
    };
  }
  return {
    bytes: Uint8Array.from(atob(r.body), (e) => e.charCodeAt(0)),
    type: r.type,
    name: r.name,
  };
}
async function mvToDrive(v) {
  const f = await attachmentFor(v);
  const typ =
    f.type && f.type !== "application/octet-stream"
      ? f.type
      : /\.wav$/i.test(f.name)
        ? "audio/wav"
        : /\.m4a$/i.test(f.name)
          ? "audio/mp4"
          : "audio/mpeg";
  const par = D.vault?.gmail || D.vault?.songs || D.vault?.root;
  const song = safeFolder([...songs].find(([, t]) => t.versions.includes(v))?.[1]?.title || "Sent");
  let fid = null;
  try {
    fid = (await search(`parentId = '${par}' and mimeType = 'application/vnd.google-apps.folder'`)).find(
      (e) => e.title === song,
    )?.id;
  } catch (_) {}
  if (!fid) {
    const r = await mcp.callTool(
      DRIVE,
      "create_file",
      {
        title: song,
        parentId: par,
        contentMimeType: "application/vnd.google-apps.folder",
      },
      {
        cache: false,
      },
    );
    fid = (r?.payload || r)?.id;
  }
  const r = await mcp.callTool(
    DRIVE,
    "create_file",
    {
      title: (v.date || "").slice(0, 10) + " 0000 · " + f.name,
      parentId: fid,
      contentMimeType: typ,
      disableConversionToGoogleType: true,
      content: {
        $file: {
          data: new Blob([f.bytes], {
            type: typ,
          }),
          name: f.name.replace(/[^\w.\- ]/g, "_"),
          type: typ,
        },
      },
    },
    {
      cache: false,
    },
  );
  const id = (r?.payload || r)?.id;
  if (!id) {
    throw {
      code: "google_refused",
      message: "couldn’t copy the file to your Drive",
    };
  }
  v.id = id;
  return id;
}
async function doSend(e) {
  const t = emails();
  const s = [...picked.values()];
  const a = document.querySelector("input[name=mode]:checked").value;
  const n = $("sendnote");
  if (!t.length || !t.every(validEmail) || t.some((e) => !isApproved(e)) || t.length > 100) {
    n.className = "err";
    n.textContent = "Only approved contacts, up to 100 per email.";
    return;
  }
  const o = howTo();
  if (!mcp || !isOwner) {
    n.className = "err";
    n.textContent = "Only the owner of this page can send.";
    return;
  }
  const i = [$("dosend"), $("asdraft")];
  i.forEach((e) => (e.disabled = true));
  n.className = "note";
  let r = "preparing";
  const l = new Map();
  const c = [];
  const d = [];
  try {
    let i;
    let u = "";
    if (a === "link") {
      for (const o of s) {
        if (!o.id) {
          n.textContent = `Copying ${o.name} to your Drive so it can be shared…`;
          await mvToDrive(o);
        }
      }
      r = "sharing";
      const pub = new Set();
      const pubTo = [];
      let e = 0;
      for (const a of t) {
        for (const o of s) {
          if (!l.has(a)) {
            n.textContent = `Giving ${nick(a) || a} view access… (${++e}/${s.length * t.length})`;
            try {
              const e = await mcp.callTool(
                DRIVE,
                "share_file",
                {
                  fileId: o.id,
                  emailAddress: a,
                  role: "reader",
                },
                {
                  cache: false,
                },
              );
              if ((e?.payload || e)?.notified && !c.includes(a)) {
                c.push(a);
              }
            } catch (x) {
              if (window.MV) {
                try {
                  if (!pub.has(o.id)) {
                    await mcp.callTool(
                      DRIVE,
                      "share_file",
                      {
                        fileId: o.id,
                        anyone: true,
                      },
                      {
                        cache: false,
                      },
                    );
                    pub.add(o.id);
                  }
                  if (!pubTo.includes(a)) {
                    pubTo.push(a);
                  }
                  continue;
                } catch (y) {}
              }
              l.set(a, x);
            }
          }
        }
      }
      window.__mvPubTo = pubTo;
      if (l.size === t.length) {
        throw l.get(t[0]);
      }
      u =
        "<ul>" +
        s
          .map((e) => {
            const L = window.mvListen?.(e);
            if (L) {
              return `<li><a href="${esc(L)}"><b>${esc(e.name)}</b></a> · peel to open &nbsp;<small>(<a href="${esc(driveUrl(e))}">Drive</a>)</small></li>`;
            } else {
              return `<li><a href="${esc(driveUrl(e))}">${esc(e.name)}</a></li>`;
            }
          })
          .join("") +
        "</ul>";
    } else {
      n.textContent = "Preparing the attachment…";
      const e = await attachmentFor(s[0]);
      if (e.bytes.length > (window.MV?.sendLimit || 16000000)) {
        throw {
          message: `that file is over ${Math.round((window.MV?.sendLimit || 16000000) / 1000000)} MB. Use the Drive link option.`,
        };
      }
      const t = /\.wav$/i.test(e.name)
        ? "audio/wav"
        : /\.mp3$/i.test(e.name)
          ? "audio/mpeg"
          : /\.m4a$/i.test(e.name)
            ? "audio/mp4"
            : /\.aiff?$/i.test(e.name)
              ? "audio/aiff"
              : /\.flac$/i.test(e.name)
                ? "audio/flac"
                : e.type || "application/octet-stream";
      let a = {
        $file: {
          data: new Blob([e.bytes], {
            type: t,
          }),
          name: e.name.replace(/[^\w.\- ]/g, "_"),
          type: t,
        },
      };
      if (!window.MV) {
        let t = false;
        try {
          t = !!(await mcp.listTools())?.fileArgs;
        } catch (e) {}
        if (!t) {
          if (e.bytes.length > 700000) {
            throw {
              code: "need_link",
              message:
                "attaching files isn’t available in this view. Pick “Drive link”, or send from the Maj Vault app.",
            };
          }
          let t = "";
          for (let s = 0; s < e.bytes.length; s += 32768) {
            t += String.fromCharCode.apply(null, e.bytes.subarray(s, s + 32768));
          }
          a = btoa(t);
        }
      }
      i = [
        {
          content: a,
          filename: e.name,
          mimeType: t,
        },
      ];
    }
    const p = $("msg").value.trim();
    const m = `<p>${esc(p).replace(/\n/g, "<br>")}</p>${u}`;
    const f =
      p + (a === "link" ? "\n\n" + s.map((e) => `${e.name}: ${window.mvListen?.(e) || driveUrl(e)}`).join("\n") : "");
    const h = $("subj").value.trim();
    const g = (e) =>
      (nick(e) || (mailPeople && (mailPeople.list || []).find((t) => t.email === e)?.name) || "").split(/\s+/)[0] || "";
    const b = (e, t) => e.replace(/\{name\}/gi, g(t) || "there");
    const v = e ? "create_draft" : "send_message";
    r = e ? "draft" : "sending";
    const y = [];
    const A = t.filter((e) => !l.has(e));
    if (o === "each") {
      for (const t of A) {
        n.textContent = `${e ? "Saving draft" : "Sending"} ${y.length + 1} of ${A.length} (${nick(t) || t})…`;
        const s = {
          to: [t],
          subject: b(h, t),
          body: b(f, t),
          htmlBody: b(m, t),
        };
        if (i) {
          s.attachments = i;
        }
        try {
          await mcp.callTool(GMAIL, v, s, {
            cache: false,
          });
          y.push(t);
        } catch (e) {
          e.sentTo = y;
          e.failedAt = t;
          throw e;
        }
      }
    } else {
      const t =
        o === "bcc"
          ? {
              to: [window.MV_EMAIL || ACCT],
              bcc: A,
              subject: h,
              body: b(f, ""),
              htmlBody: b(m, ""),
            }
          : {
              to: A,
              subject: b(h, A[0]),
              body: b(f, A[0]),
              htmlBody: b(m, A[0]),
            };
      if (i) {
        t.attachments = i;
      }
      n.textContent = e ? "Saving the draft…" : "Sending…";
      await mcp.callTool(GMAIL, v, t, {
        cache: false,
      });
      y.push(...A);
    }
    if (l.size && s.length === 1) {
      let e = null;
      try {
        e = await attachmentFor(s[0]);
      } catch (e) {}
      const t = window.MV?.sendLimit || 700000;
      if (e && e.bytes.length <= t) {
        const t = /\.wav$/i.test(e.name)
          ? "audio/wav"
          : /\.mp3$/i.test(e.name)
            ? "audio/mpeg"
            : e.type || "application/octet-stream";
        let s = {
          $file: {
            data: new Blob([e.bytes], {
              type: t,
            }),
            name: e.name.replace(/[^\w.\- ]/g, "_"),
            type: t,
          },
        };
        if (!window.MV) {
          let t = "";
          for (let s = 0; s < e.bytes.length; s += 32768) {
            t += String.fromCharCode.apply(null, e.bytes.subarray(s, s + 32768));
          }
          s = btoa(t);
        }
        for (const [a] of [...l]) {
          n.textContent = `Attaching the file for ${nick(a) || a}…`;
          try {
            await mcp.callTool(
              GMAIL,
              v,
              {
                to: [a],
                subject: b(h, a),
                body: b(p, a),
                htmlBody: `<p>${esc(b(p, a)).replace(/\n/g, "<br>")}</p>`,
                attachments: [
                  {
                    content: s,
                    filename: e.name,
                    mimeType: t,
                  },
                ],
              },
              {
                cache: false,
              },
            );
            d.push(a);
            l.delete(a);
          } catch (e) {}
        }
      }
    }
    n.className = "okmsg";
    n.textContent = e
      ? o === "each"
        ? `${y.length} drafts saved in Gmail, one per person. Review and send them from there.`
        : "Draft saved in Gmail. Review and send it from there."
      : o === "each"
        ? `Sent ${y.length} separate emails.`
        : o === "bcc"
          ? `Sent to ${y.length} people on Bcc.`
          : `Sent to ${A.join(", ")}.`;
    if (c.length) {
      n.textContent += ` ${c.map((e) => nick(e) || e).join(", ")} ${c.length === 1 ? "has" : "have"} no Google account, so Google also emailed ${(c.length, "them")} its own “shared with you” invite to open the file.`;
    }
    if (window.__mvPubTo?.length) {
      n.textContent += ` Google wouldn’t invite ${window.__mvPubTo.map((e) => nick(e) || e).join(", ")} by email (no Google account), so the link was set to “anyone with the link can view” and it’s in their email.`;
    }
    if (d.length) {
      n.textContent += ` ${d.map((e) => nick(e) || e).join(", ")}: Drive wouldn’t share with ${d.length === 1 ? "that address" : "those addresses"}, so the file was attached instead.`;
    }
    if (l.size) {
      n.className = "err";
      n.textContent += ` Not sent to ${[...l].map(([e, t]) => `${nick(e) || e} (${/no google account|notify people/i.test(t?.message || "") ? "no Google account and the file is too big to attach; send them the file another way" : String(t?.message || t?.code || "error").slice(0, 90)})`).join("; ")}.`;
    }
    if (a === "link") {
      n.textContent += " They have view and download access to only these files.";
    }
    const w = new Set(s.map((e) => [...songs].find(([, t]) => t.versions.includes(e))?.[0]).filter(Boolean));
    if (!e) {
      for (const e of w) {
        const t = noteOf(e) || {};
        writeNote(e, {
          flag: false,
          sendTo: [...y, ...d],
          sentLog: [
            ...(t.sentLog || []),
            {
              to: [...y, ...d],
              at: new Date().toISOString().slice(0, 16),
              files: s.map((e) => e.name),
            },
          ].slice(-20),
        });
      }
    }
    picked.clear();
    updTray();
    draw();
  } catch (e) {
    n.className = "err";
    const t = e?.code || "";
    const s = e?.sentTo?.length
      ? ` Already sent to ${e.sentTo.length} (${e.sentTo.map((e) => nick(e) || e).join(", ")}); stopped at ${nick(e.failedAt) || e.failedAt}. Remove those people before trying again.`
      : "";
    const o =
      r === "sharing"
        ? "Sharing the Drive file"
        : r === "draft"
          ? "Saving the draft"
          : r === "sending"
            ? "Sending"
            : "Getting the file ready";
    const i = e?.message ? ` Google said: “${String(e.message).slice(0, 200)}”.` : "";
    if (t === "google_refused" || t === "tool_error") {
      n.textContent = `${o} failed: Gmail/Drive refused it.${i}${/insufficient|scope|permission/i.test(e?.message || "") ? " Tap Reconnect Google and allow sending." : /to header|recipient|address/i.test(e?.message || "") ? " Check the email addresses." : ""}`;
    } else if (t === "need_link" || t === "too_big") {
      n.textContent = "Not sent: " + e.message;
    } else if (t === "network") {
      n.textContent = `${o} failed: ${e.message}. Check your connection and try again.`;
    } else if (t === "server_unavailable" || t === "upstream_error") {
      n.textContent = `${o}: Google didn’t answer in time.${i} ${r === "sending" || r === "sharing" ? "Check Sent mail before trying again, so nothing goes out twice." : "Nothing was sent; try again."}`;
    } else if (FIX[t]) {
      n.textContent = FIX[t](e.server || "Google");
    } else {
      n.textContent =
        t === "capability_disabled" && a === "attach"
          ? "Attachments aren’t available in this view. Use the Drive link option."
          : "Not sent: " + (e?.message || t);
    }
    if (s) {
      n.textContent += s;
    }
  } finally {
    i.forEach((e) => (e.disabled = false));
  }
}
$("to").addEventListener("keydown", (e) => {
  if (!$("tosug").hidden) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      toSel = (toSel + 1) % toItems.length;
      drawToSug();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      toSel = (toSel - 1 + toItems.length) % toItems.length;
      drawToSug();
    } else if (e.key === "Enter" || (e.key === "Tab" && toToken().q)) {
      if (toItems[toSel]) {
        e.preventDefault();
        pickTo(toSel);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      $("tosug").hidden = true;
    }
  }
});
$("tosug").addEventListener("mousedown", (e) => {
  const t = e.target.closest("[data-i]");
  if (t) {
    e.preventDefault();
    pickTo(+t.dataset.i);
  }
});
$("to").addEventListener("blur", () =>
  setTimeout(() => {
    $("tosug").hidden = true;
    $("to").setAttribute("aria-expanded", "false");
  }, 150),
);
$("grpchips").onclick = (e) => {
  const t = e.target.closest("[data-g]");
  if (!t) {
    return;
  }
  const s = groups[+t.dataset.g];
  const a = emails();
  setTo(
    s.emails.every((e) => a.map((e) => e.toLowerCase()).includes(e))
      ? a.filter((e) => !s.emails.includes(e.toLowerCase()))
      : [...a, ...s.emails],
  );
};
$("sugchips").onclick = (e) => {
  const t = e.target.closest("[data-em]");
  if (!t) {
    return;
  }
  const s = emails();
  const a = t.dataset.em;
  setTo(s.map((e) => e.toLowerCase()).includes(a) ? s.filter((e) => e.toLowerCase() !== a) : [...s, a]);
};
$("to").addEventListener("input", () => {
  fillChips();
  $("review").hidden = true;
  clearCountdown();
});
$("savegrp").onclick = () => {
  const e = emails().filter(validEmail);
  if (!e.length) {
    toast("Add some emails first.");
    return;
  }
  loadGroupsLocal();
  const t = `Group ${groups.length + 1}`;
  e.forEach((e) => approve(e, true));
  groups.push({
    name: t,
    emails: e.map((e) => e.toLowerCase()),
  });
  saveGroupsDoc();
  fillChips();
  toast(`Saved as “${t}”. Rename it in Contacts & groups.`);
};
$("aimsg").onclick = async () => {
  if (!sample) {
    return;
  }
  const e = [...picked.values()];
  const t = $("aimsg");
  t.disabled = true;
  const s = $("msg").value;
  $("msg").value = "Writing…";
  const a = sendSongKey || [...songs].find(([, t]) => t.versions.includes(e[0]))?.[0];
  const n = a && songs.get(a);
  const o = n ? facts(a, n, sessionsFor(n)).f : [];
  const i = emails().map((e) => nick(e) || e.split("@")[0]);
  const r = `Write a short email from ${PROF ? ARTIST + " (an artist" : "Maj (Toronto artist and engineer"}, casual and direct, no corporate tone, no emojis, no hashtags) sending a song to: ${i.join(", ") || "a few people"}. 2 to 4 sentences. Say what it is and what version (for example rough mix, new mix, master), and ask for one specific thing back if it fits (feedback on the mix, a verse, approval to drop). Use only these facts; do not invent release dates or names. Also give a subject line. Reply exactly as:\nSUBJECT: ...\nBODY: ...\n\nFILES: ${e.map((e) => e.name + " (" + versionLabel(e.name) + ")").join("; ")}\n${o.map(([e, t]) => e + ": " + t).join("\n")}\nMAJ'S NOTES: ${(noteOf(a)?.text || "").slice(0, 1500)}`;
  try {
    const e =
      (
        await sample(r, {
          modelTier: "quick",
        })
      ).text || "";
    const t = e.match(/SUBJECT:\s*(.+)/i);
    const s = e.match(/BODY:\s*([\s\S]+)/i);
    if (t) {
      $("subj").value = t[1].trim();
    }
    $("msg").value = (s ? s[1] : e).trim();
  } catch (e) {
    $("msg").value = s;
    toast(
      e?.code === "rate_limited"
        ? "Claude is busy. Try again in a minute."
        : "Couldn’t write it: " + (e?.message || e?.code),
    );
  } finally {
    t.disabled = false;
  }
};
let cd = null;
function clearCountdown() {
  if (cd) {
    clearInterval(cd);
    cd = null;
  }
  $("dosend").textContent = "Review and send…";
  $("dosend").classList.remove("primary");
}
function checkRecipients() {
  const e = emails();
  const t = $("sendnote");
  if (!e.length || !e.every(validEmail)) {
    t.className = "err";
    t.textContent = "Add at least one valid email address.";
    return null;
  }
  const s = e.filter((e) => !isApproved(e));
  if (s.length) {
    t.className = "err";
    t.innerHTML = `Not an approved contact: ${s.map(esc).join(", ")}. <button class="btn" type="button" id="apprnow">Approve ${s.length === 1 ? "it" : "them"}</button>`;
    $("apprnow").onclick = () => {
      s.forEach((e) => approve(e, true));
      t.className = "note";
      t.textContent = "Approved. Review again.";
      fillChips();
    };
    return null;
  } else if (e.length > 100) {
    t.className = "err";
    t.textContent = `That's ${e.length} people. Up to 100 per email (Gmail allows about 500 a day). Split it into two sends.`;
    return null;
  } else {
    return e;
  }
}
$("dosend").onclick = () => {
  if (cd) {
    clearCountdown();
    $("review").hidden = true;
    $("sendnote").textContent = "Cancelled. Nothing was sent.";
    return;
  }
  const e = checkRecipients();
  if (!e) {
    return;
  }
  const t = [...picked.values()];
  const s = document.querySelector("input[name=mode]:checked").value;
  if ($("review").hidden) {
    $("review").hidden = false;
    $("review").innerHTML =
      `<b>About to send</b>${t.map((e) => `<div>• ${esc(e.name)}</div>`).join("")}<b>To ${e.length} ${e.length === 1 ? "person" : "people"}${howTo() === "each" ? ` · ${e.length} separate emails` : howTo() === "bcc" ? " · one email, all on Bcc (a copy comes to you)" : ""}</b>${e.map((e) => `<div>• ${esc(nick(e) || e)}${nick(e) ? ` <span class="note">${esc(e)}</span>` : ""}</div>`).join("")}<div class="note">${s === "link" ? "Each person gets view-and-download access to only these files." : "The file is attached to the email."} Subject: “${esc($("subj").value.trim() || "(none)")}”</div>`;
    $("dosend").textContent = "Send for real";
    $("dosend").classList.add("primary");
    return;
  }
  let a = 6;
  $("dosend").textContent = `Sending in ${a}s · Cancel`;
  cd = setInterval(() => {
    a--;
    if (a > 0) {
      $("dosend").textContent = `Sending in ${a}s · Cancel`;
    } else {
      clearCountdown();
      $("review").hidden = true;
      doSend(false);
    }
  }, 1000);
};
$("cancel").addEventListener("click", () => {
  clearCountdown();
  $("review").hidden = true;
});
$("asdraft").onclick = () => {
  if (checkRecipients()) {
    doSend(true);
  }
};
let tab = "artist";
try {
  tab = localStorage.getItem(CLIENTS ? "mc-tab" : "vault-tab") || (CLIENTS ? "clients" : "artist");
} catch (e) {}
const h = location.hash.slice(1);
if (ROLES[h]) {
  tab = h;
}
const open = new Set();
const stab = new Map();
let flash = null;
let listOrder = [];
function drawTabs() {
  const e = {
    artist: 0,
    mix: 0,
    review: 0,
    other: 0,
    hidden: 0,
    kmaj: (D.x || []).length,
    contacts: contacts().length,
  };
  for (const t of songs.values()) {
    e[t.role]++;
  }
  const t = Object.entries(ROLES).filter(([t]) => t !== "hidden" || e.hidden || tab === "hidden");
  t.splice(1, 0, ["albums", "Albums & moods"]);
  e.albums = albumsDoc.albums.length + allMoods().filter(([, e]) => e > 0).length;
  if (CLIENTS) {
    t.unshift(["clients", "Clients"]);
    e.clients = clientsIdx.size;
  }
  $("tabs").innerHTML = t
    .map(
      ([t, s]) =>
        `<button class="tab" role="tab" type="button" aria-selected="${t === tab}" data-t="${t}">${s}<span class="n">${e[t]}</span></button>`,
    )
    .join("");
}
$("tabs").addEventListener("click", (e) => {
  const t = e.target.closest(".tab");
  if (t) {
    if (t.dataset.t === "albums" && tab === "albums") {
      albumOpen = moodOpen = tagOpen = null;
    }
    tab = t.dataset.t;
    artistFilter = null;
    try {
      localStorage.setItem(CLIENTS ? "mc-tab" : "vault-tab", tab);
    } catch (e) {}
    draw();
  }
});
let showN = Infinity;
let qT = 0;
const redraw = () => {
  draw();
};
async function saveClaims() {
  const e = {
    names: [...claimed],
    updated: new Date().toISOString(),
  };
  notes.set("claims", e);
  if (ndb && uid) {
    try {
      await ndb
        .collection("data/users/" + uid)
        .doc("claims")
        .set(e);
    } catch (e) {}
  }
}
function srcBadge(e) {
  if (e.src === "S") {
    return `<span class="b hd">${esc(e.app || "Session")}${e.volume && e.volume !== "Mac" ? " · " + esc(e.volume) : " · " + esc(macName())}</span>`;
  } else if (e.src === "L") {
    return `<span class="b hd">${e.volume === "Mac" ? "On " + esc(macName()) : "On " + esc(e.volume)}</span>`;
  } else if (e.src === "V") {
    return '<span class="b new">Vault</span>';
  } else if (e.src === "D") {
    return '<span class="b v">Drive</span>';
  } else {
    return '<span class="b g">Gmail</span>';
  }
}
// ====================================================================================================
// Main list: rendering, filters and sorting
// ====================================================================================================
function draw() {
  rebuildVNames();
  drawTabs();
  try {
    drawOverview();
  } catch (e) {}
  $("stats").hidden = $("activity").hidden = tab === "contacts" || tab === "kmaj" || tab === "albums";
  document.body.classList.toggle("tab-albums", tab === "albums" || tab === "clients");
  if (CLIENTS) {
    const e = $("clienthead");
    if (e) {
      e.innerHTML = tab === "artist" && artistFilter ? clientHead() : "";
    }
    document.body.classList.toggle("client-open", tab === "artist" && !!artistFilter);
  }
  if (tab === "clients") {
    $("lyrout").innerHTML = "";
    $("count").textContent = "";
    $("out").innerHTML = clientsPage();
    fillArt();
    return;
  }
  if (tab === "albums") {
    $("lyrout").innerHTML = "";
    $("count").textContent = "";
    document.querySelector(".bar").hidden = true;
    $("out").innerHTML = albumsPage();
    fillArt();
    updPicks();
    return;
  }
  document.querySelector(".bar").hidden = tab === "kmaj";
  if (tab === "contacts") {
    $("lyrout").innerHTML = "";
    $("count").textContent = "";
    document.querySelector(".bar").hidden = true;
    $("out").innerHTML = contactsPage();
    return;
  }
  if (tab === "kmaj") {
    $("lyrout").innerHTML = "";
    $("count").textContent = "";
    $("out").innerHTML =
      `<p class="note">${PROF ? "Files with a name you said never counts as you." : "Files credited only to K-Maj."} They're listed so you can check nothing of yours was filtered out.</p><div class="plain">${D.x.map((e) => `<div>${esc(e)}</div>`).join("")}</div>`;
    return;
  }
  const __dq = window.mvDateQ ? window.mvDateQ($("q").value.trim().toLowerCase()) : null;
  const e = __dq ? __dq.rest : $("q").value.trim().toLowerCase();
  const t = $("src").value;
  const s = $("sort").value;
  drawLyr(e);
  let a = [...songs.entries()].filter(([, e]) =>
    artistFilter
      ? e.akey === artistFilter ||
        (e.akeys || []).includes(artistFilter) ||
        (e.other && e.akey.endsWith(":" + artistFilter))
      : e.role === tab,
  );
  if (__dq && __dq.test) {
    a = a.filter(([, e]) => __dq.test(e));
  }
  if (e) {
    const t = e.split(/\s+/).filter(Boolean);
    a = a.filter(([e, s]) => {
      const a = noteOf(e);
      const n =
        s.hay +
        (a
          ? " " +
            (a.credits || [])
              .map((e) => e.role + " " + (e.name || "") + " " + (e.who || ""))
              .join(" ")
              .toLowerCase() +
            " " +
            (a.text || "").toLowerCase() +
            " " +
            (a.tags || []).join(" ") +
            " " +
            (a.autoTags || []).join(" ")
          : "") +
        " " +
        moodsOf(e, s).join(" ") +
        " " +
        albumsOf(e)
          .map((e) => e.title.toLowerCase())
          .join(" ");
      return t.every((e) => {
        const t = e.match(/^(\d{2,3})(?:-|–|to)(\d{2,3})(?:bpm)?$/);
        if (t) {
          return s.bpm && s.bpm >= +t[1] && s.bpm <= +t[2];
        }
        const a = e.match(/^(\d{2,3})bpm$/);
        if (a) {
          return s.bpm && Math.abs(s.bpm - +a[1]) <= 1;
        }
        const o = e.replace(/−/g, "-").match(/^([+\-]?\d+(?:\.\d+)?)(c|¢|cents?|st)?$/);
        if (o && /[+\-]|c|¢|cent|st/.test(e)) {
          const e = +o[1];
          const t = o[2] || "";
          return (s.speed || []).some((s) =>
            /c|¢|cent/.test(t) ? s.cents === e || (!/[+\-]/.test(o[1]) && Math.abs(s.cents) === e) : s.semi === e,
          );
        }
        return n.includes(e);
      });
    });
  }
  if (t === "vault") {
    a = a.filter(([, e]) => e.inVault);
  }
  if (t === "drive") {
    a = a.filter(([, e]) => e.inDrive);
  }
  if (t === "gmail") {
    a = a.filter(([, e]) => e.gmailOnly);
  }
  if (t === "flag") {
    a = a.filter(([e]) => noteOf(e)?.flag);
  }
  if (t === "fix") {
    a = a.filter(([e]) => (noteOf(e)?.fix || []).length);
  }
  if (VIEWS[t]?.f) {
    a = a.filter(([e, s]) => VIEWS[t].f(s, e));
  }
  drawViews();
  const n = {
    last: (e, t) => t[1].last.localeCompare(e[1].last),
    first: (e, t) => e[1].first.localeCompare(t[1].first),
    az: (e, t) =>
      e[1].title.localeCompare(t[1].title, undefined, {
        sensitivity: "base",
      }),
    versions: (e, t) => t[1].versions.length - e[1].versions.length,
    bpm: (e, t) => (e[1].bpm || 1000000000) - (t[1].bpm || 1000000000),
    bpmd: (e, t) => (t[1].bpm || -1) - (e[1].bpm || -1),
    key: (e, t) => {
      const s = (e) => (e.keyA ? parseInt(e.keyA.camelot) * 2 + (e.keyA.camelot.endsWith("B") ? 1 : 0) : 1000000000);
      return s(e[1]) - s(t[1]) || (e[1].bpm || 0) - (t[1].bpm || 0);
    },
    genre: (e, t) =>
      ((e[1].an && e[1].an.genre) || "~").localeCompare((t[1].an && t[1].an.genre) || "~") ||
      ((e[1].styles || [])[0] || "~").localeCompare((t[1].styles || [])[0] || "~") ||
      (e[1].bpm || 0) - (t[1].bpm || 0),
  };
  a.sort(n[s]);
  listOrder = a.map(([e]) => e);
  const o = [...songs.values()].filter((e) => e.role === tab).length;
  $("count").textContent = `${a.length} of ${o}${__dq && __dq.label ? " · " + __dq.label : ""}`;
  if (!a.length) {
    $("out").innerHTML =
      `<div class="list"><div class="empty">${e && lyricHits(e).length ? `No song names match “${esc(e)}”, but it’s in the lyrics below.` : "No songs match. Clear the search or pick “All”."}</div></div>`;
    return;
  }
  const i = a.length - showN;
  if (i > 0) {
    a = a.slice(0, showN);
  }
  $("out").innerHTML =
    '<div class="list">' +
    a
      .map(([e, t]) => {
        const s = t.versions.length;
        const a = open.has(e);
        return `<div class="song${nowKey === e ? " playing" : ""}${loadKey === e ? " loading" : ""}${picks.has(e) ? " picked" : ""}" data-k="${esc(e)}" draggable="true"><input class="spick" type="checkbox" aria-label="Select ${esc(t.plate || t.title)}"${picks.has(e) ? " checked" : ""}><div class="nrow qact"><button class="ib info${open.has(e) ? " on" : ""}" type="button" data-info="${esc(e)}" aria-pressed="${open.has(e)}" title="Details and editing (doesn’t play)" aria-label="Details and editing">${ICON.info}</button><button class="ib dsk" type="button" data-sendsong="${esc(e)}" title="Send" aria-label="Send">${ICON.send}</button><span class="mhid" hidden><button class="ib flag${noteOf(e)?.flag ? " on" : ""}" type="button" data-flag="${esc(e)}" aria-pressed="${!!noteOf(e)?.flag}" title="Flag to send" aria-label="Flag to send">${ICON.flag}</button><button class="ib" type="button" data-sendsong="${esc(e)}" title="Send" aria-label="Send">${ICON.send}</button>${hasProject(t) ? `<button class="ib" type="button" data-bounce="${esc(e)}" title="Bounce on your Mac" aria-label="Bounce on your Mac">${ICON.bounce}</button>` : ""}${
          !CLIENTS || (t.role !== "review" && t.role !== "other")
            ? ""
            : `<select class="asg" data-assign="${esc(e)}" aria-label="Who is this by"><option value="">This is by…</option>${[
                ...clientsIdx.values(),
              ]
                .sort((e, t) => t.last.localeCompare(e.last))
                .map((e) => `<option value="${esc(e.name)}">${esc(e.name)}</option>`)
                .join(
                  "",
                )}<option value="__new">Someone new…</option><option value="__none">Not a client song</option></select>`
        }<select class="mvsel" data-move="${esc(e)}" aria-label="Move this song" title="Move to…"><option value="">⋯</option>${Object.entries(
          MOVE_L,
        )
          .filter(([e]) => e !== t.role)
          .map(([e, t]) => `<option value="${e}">Move to ${esc(t)}</option>`)
          .join(
            "",
          )}</select></span><button class="ib more" type="button" data-more aria-label="More for this song" title="More">${ICON.dots}</button></div><button class="head" type="button" aria-expanded="${a}">\n      <span class="t">${artHTML(songArt(e, t), e, moodsOf(e, t)[0], t.plate || t.title, "row")}<span class="pg" aria-hidden="true"></span>${esc(t.plate || t.title)}${t.unclaimed ? ` <span class="b new">${t.versions.some((e) => (e.why || []).some((e) => /same/.test(e))) ? "might be yours" : t.versions.some((e) => e.src === "D") ? "in your Drive" : "sent by you"}</span>` : ""}${t.sessionOnly ? ' <span class="b g">not bounced yet</span>' : ""}</span>\n      <span class="badges">${typeof songSaved == "function" && songSaved(t) ? '<span class="b offb" title="Saved on this device: plays offline">⬇</span>' : ""}${CLIENTS && t.artist && !artistFilter ? `<span class="b cl">${esc(t.artist)}</span>` : ""}${CLIENTS && t.mix ? '<span class="b v">your mix</span>' : ""}${CLIENTS && t.feat ? '<span class="b">you’re on it</span>' : ""}${t.bpm || t.keyA ? `<span class="b tm" title="${esc([t.bpm ? "Tempo " + t.bpm + " BPM, " + sureWord(t.an.bpm.conf) + (t.an.bpm.conflict ? " · " + t.an.bpm.conflict : "") : "", t.keyA ? t.keyA.key + " (" + t.keyA.camelot + "), " + sureWord(t.keyA.conf) + (t.keyA.conflict ? " · " + t.keyA.conflict : "") : ""].filter(Boolean).join("\n"))}">${[t.bpm ? t.bpm : "", t.keyA ? esc(keyShort(t.keyA)) : ""].filter(Boolean).join(" · ")}${(t.an.bpm && t.an.bpm.conflict) || (t.keyA && t.keyA.conflict) ? " ?" : ""}</span>` : ""}${(t.speed || []).length ? `<span class="b spd" title="${esc([...new Set(t.speed.map((e) => e.label))].join("\n"))}">${esc(t.speed[0].label.split(" · ")[0])}${new Set(t.speed.map((e) => e.label)).size > 1 ? " +" + (new Set(t.speed.map((e) => e.label)).size - 1) : ""}</span>` : ""}${(noteOf(e)?.fix || []).map((e) => `<span class="b fix">${esc(FIXL[e] || e)}</span>`).join("")}${genreTags(
          e,
        )
          .slice(0, 1)
          .map((e) => `<span class="b gt">${esc(e)}</span>`)
          .join(
            "",
          )}${noteOf(e)?.status ? `<span class="b st">${esc(noteOf(e).status)}</span>` : ""}<span class="srci" aria-label="${esc([t.inVault ? "In the Vault" : "", t.inDrive ? "In Drive" : "", t.versions.some((e) => e.src === "L") ? "On your Mac / drive" : "", t.versions.some((e) => e.src === "G") ? "In Gmail" : ""].filter(Boolean).join(", "))}">${t.inVault ? `<i title="In the Vault">${ICON.vault}</i>` : ""}${t.inDrive ? `<i title="In Drive">${ICON.drive}</i>` : ""}${t.versions.some((e) => e.src === "L") ? `<i title="On ${esc(macName())} / drive">${ICON.hd}</i>` : ""}${t.versions.some((e) => e.src === "G") ? `<i title="In Gmail">${ICON.mail}</i>` : ""}</span></span>\n      <span class="sub"><span>${s} version${s === 1 ? "" : "s"}</span><span title="${esc("First " + fmtD(t.first) + " · latest " + fmtD(t.last))}">${esc(fmtD(t.last).replace(/ \d+:\d+$/, ""))}</span></span>\n    </button>${
          t.unclaimed
            ? `<div class="nrow claim"><span class="note">The name doesn’t say ${esc(ARTIST)}${(() => {
                const e = [...new Set(t.versions.flatMap((e) => e.why || []))];
                if (e.length) {
                  return ", but " + esc(e.join(" · "));
                } else {
                  return "";
                }
              })()}. Is this your song?</span><button class="btn primary" type="button" data-claim="${esc(e)}">Yes, add to My songs</button></div>`
            : ""
        }${a ? detail(e, t) : ""}</div>`;
      })
      .join("") +
    "</div>" +
    (setTimeout(markBounce), setTimeout(fillArt), "") +
    (i > 0
      ? `<button class="btn showmore" type="button" id="showmore">Show ${Math.min(i, 80)} more · ${i} left</button>`
      : "");
}
function organiser(e, t) {
  const s = noteOf(e) || {};
  const a = moodsOf(e, t);
  const n = songArt(e, t);
  const o = `<span class="mhid" hidden><button type="button" data-oupload="${esc(e)}" aria-label="Upload artwork"></button><button type="button" data-ocover="${esc(e)}" aria-label="Make a cover"></button>${n && s.art ? `<button type="button" data-oartrm="${esc(e)}" aria-label="Remove this artwork"></button>` : ""}</span>`;
  const i = (stemReq.get(e) || []).slice().reverse();
  const r = i.find((e) => e.state === "done" && e.base && stemFiles.get(e.base));
  const l = i.find((e) => e.state !== "done" && e.state !== "error");
  return `<div class="org2" data-org="${esc(e)}" data-artdrop="song:${esc(e)}">\n    <span class="o2art">${o}<button type="button" class="o2artb" data-more aria-label="Artwork" title="Artwork">${artHTML(n, e, a[0], t.plate || t.title, "sm")}</button></span>\n    <div class="o2chips">${quickOrg(e)}</div>\n    <div class="o2tools">\n      <button class="ib" type="button" data-studiok="${esc(e)}" title="Open in Studio" aria-label="Open in Studio">${IC_STUDIO}</button>\n      ${CLIENTS ? "" : `<button class="ib${r ? " on" : ""}${l ? " busy" : ""}" type="button" data-stemsk="${esc(e)}" title="${r ? "Stems and mixer" : l ? "Splitting stems…" : "Split into stems"}" aria-label="Stems">${ICON.stems}</button>`}\n      ${lyrLines(e, t) ? `<button class="ib" type="button" data-lfull="${esc(e)}" title="Full-screen lyrics" aria-label="Full-screen lyrics">${ICON.lyr}</button>` : ""}\n    </div></div>`;
}
function detail(e, t) {
  const s = stab.get(e) || "versions";
  const a = sentTogether(e, t);
  const n = sameDay(e, t);
  const o = sessionsFor(t);
  const i = a.reduce((e, t) => e + t.others.length, 0);
  const r = `<div class="stabs" role="tablist">${[
    ["versions", "Versions", t.versions.length],
    ["sent", "Sent together", i],
    ["day", "Same day", n.reduce((e, t) => e + t.others.length, 0)],
    ["session", "Session folder", o.length],
    ["credits", "Credits", creditsFor(e, t).filter((e) => e.ok).length || (creditsFor(e, t).length ? "?" : "")],
    ["lyrics", "Lyrics", lyrFor(e, t) ? "" : "–"],
    ["sound", "Sound", t.bpm ? t.bpm : t.an ? "✓" : ""],
    ["similar", "Similar", ""],
    ["notes", "Notes", (noteOf(e)?.marks || []).length || (noteOf(e)?.text ? "✎" : "")],
  ]
    .map(
      ([e, t, a]) =>
        `<button class="stab" type="button" role="tab" data-st="${e}" aria-selected="${e === s}">${t}<span class="n">${a}</span></button>`,
    )
    .join("")}</div>`;
  let l;
  l =
    s === "versions"
      ? beatCard(t) + timeline(t)
      : s === "notes"
        ? notesPane(e, t, o)
        : s === "similar"
          ? similarPane(e, t)
          : s === "sound"
            ? soundPane(e, t)
            : s === "lyrics"
              ? lyricsPane(e, t)
              : s === "credits"
                ? creditsPane(e, t)
                : s === "sent"
                  ? `<div class="pane">${
                      a.length
                        ? a
                            .map(
                              ({ v: t, items: s }) =>
                                `<div class="grp"><h4>${esc(t.subject ? "“" + t.subject + "”" : "Email")} <small>${fmtD(t.date)} · ${esc(t.who || "")}</small> <a class="btn" href="${esc(gmailHref(t))}" target="_blank" rel="noopener">Open email</a></h4><ul>${s.map((t) => `<li>${t.k === e ? `<span class="here">${esc(t.v.name)} (this song)</span>` : `<button class="jump" type="button" data-jump="${esc(t.k)}">${esc(t.v.name)}</button>`}</li>`).join("")}</ul></div>`,
                            )
                            .join("")
                        : '<p class="note">None of this song’s versions came through Gmail, so there’s no email to compare.</p>'
                    }</div>`
                  : s === "day"
                    ? `<div class="pane">${
                        n.length
                          ? n
                              .map(
                                ({ d: e, others: t }) =>
                                  `<div class="grp"><h4>${fmtD(e)} <small>${t.length} other song${t.length === 1 ? "" : "s"}</small></h4><ul>${t.map(([e, t]) => `<li><button class="jump" type="button" data-jump="${esc(e)}">${esc(songs.get(e).title)}</button> <small class="here">${t.length} file${t.length === 1 ? "" : "s"}</small></li>`).join("")}</ul></div>`,
                              )
                              .join("")
                          : '<p class="note">No other songs on the days this one was made or sent.</p>'
                      }</div>`
                    : `<div class="pane">${o.length ? o.map(locCard).join("") : `<p class="note">${sessions.length ? "No Pro Tools or Logic session matched this song in the folders the watcher scans." : "Session folders appear here once the watcher on your Mac has run. Older songs only show a folder if their session is still in a watched folder."}</p>`}${sessUpdated ? `<p class="note">Session map updated ${fmtD(sessUpdated)}.</p>` : ""}</div>`;
  return organiser(e, t) + r + l;
}
function locCard(e) {
  const t = e.volume || "Mac";
  const s = sessVols[t];
  const a = e.online ?? (t === "Mac" || s?.online);
  const n =
    t === "Mac"
      ? `<span class="b v">On ${esc(macName())}</span>`
      : a
        ? `<span class="b v">Drive “${esc(t)}” · plugged in</span>`
        : `<span class="b off">Drive “${esc(t)}” · not plugged in${e.last_seen || s?.last_seen ? " · last seen " + fmtD(e.last_seen || s.last_seen) : ""}</span>`;
  return `<div class="loc"><div class="lrow"><b>${esc(e.name)}</b>${e.app ? `<span class="b">${esc(e.app)}</span>` : ""}${n}${e.modified ? `<span class="here">saved ${fmtD(e.modified)}</span>` : ""}</div>\n    <div class="path">${esc(e.folder)}</div>\n    <div class="lrow">${finderBtns(e.file || e.folder, e.file || e.folder, a === false)}<button class="btn" type="button" data-copy="${esc(e.folder)}">Copy folder path</button><span class="note">${a === false ? "Plug in the drive, then" : "On your Mac:"} Finder → Go → Go to Folder (⇧⌘G) → paste.</span></div></div>`;
}
$("q").addEventListener("input", () => {
  clearTimeout(qT);
  qT = setTimeout(redraw, 140);
});
["src", "sort"].forEach((e) => $(e).addEventListener("input", redraw));
$("out").addEventListener("click", (e) => {
  if (e.target.id === "showmore") {
    showN += 80;
    draw();
  }
});
$("out").addEventListener("click", async (e) => {
  const t = e.target.closest("[data-claim]");
  if (!t) {
    return;
  }
  const s = songs.get(t.dataset.claim);
  if (s) {
    s.versions.forEach((e) => claimed.add(claimKey(e.name)));
    buildModel();
    tab = "artist";
    draw();
    toast(`Added “${s.title}” to My songs.`);
    saveClaims();
  }
});
$("out").addEventListener(
  "pointerdown",
  (e) => {
    const t = e.target.closest("button.head");
    if (!t) {
      return;
    }
    const s = songs.get(t.closest(".song").dataset.k);
    const a = s && bestLatest(s);
    if (a && !window.MV?.streamUrl?.(a)) {
      fetchAudio(a).catch(() => {});
    }
  },
  {
    passive: true,
  },
);
document.addEventListener(
  "click",
  (e) => {
    const t = e.target.closest("[data-stemsk]");
    if (!t) {
      return;
    }
    e.stopPropagation();
    const s = t.dataset.stemsk;
    const a = songs.get(s);
    const n = (stemReq.get(s) || []).slice().reverse();
    const o = n.find((e) => e.state === "done" && e.base && stemFiles.get(e.base));
    const i = n.find((e) => e.state !== "done" && e.state !== "error");
    const r = n.find((e) => e.state === "error");
    let l = null;
    try {
      l = mainVersion(s, a);
    } catch (e) {}
    const c =
      l && (l.src === "V" || l.src === "L" || (l.src === "G" && window.MV?.uploadToVault))
        ? l
        : a.versions.find((e) => e.src === "V" && AUDIO.test(e.name));
    const d = [];
    if (i) {
      d.push({
        head: i.message || "Splitting on " + macName() + "…",
      });
    }
    if (o) {
      d.push(
        {
          label: "Open the mixer",
          icon: IC_STUDIO,
          value: "mix",
        },
        {
          sep: true,
        },
        {
          head: "Play one stem",
        },
      );
      for (const e of stemFiles.get(o.base)) {
        const t = {
          src: "V",
          id: e.id,
          name: e.title,
          date: (e.modifiedTime || "").slice(0, 16),
          view: e.viewUrl,
          size: e.fileSize,
        };
        stemV.set(e.id, t);
        const s = stemOf(e.title);
        d.push({
          label: (STEM_LOOK[s] || ["", s])[0] + " " + (STEM_LOOK[s] || ["", s])[1],
          value: "p:" + e.id,
        });
      }
      d.push(
        {
          sep: true,
        },
        {
          head: "Download a stem",
        },
        ...stemFiles.get(o.base).map((e) => ({
          label: (STEM_LOOK[stemOf(e.title)] || ["", stemOf(e.title)])[1],
          value: "d:" + e.id,
        })),
      );
    }
    if (!!r && !o && !i) {
      d.push({
        head: "⚠ " + (r.message || "The last split failed"),
      });
    }
    if (!i) {
      d.push(
        {
          sep: true,
        },
        {
          label: o ? "Split again on this device" : "Split into stems on this device",
          note: "No Mac needed. A few minutes; keep the app open",
          value: "web",
          add: true,
        },
      );
      if (c && !CLIENTS) {
        d.push({
          label: "Split on " + macName() + " instead",
          value: "split",
        });
      }
    }
    popMenu(
      t,
      d.filter((e, t, s) => !e.sep || (t !== 0 && !s[t - 1].sep)),
      (e) => {
        if (e.value === "mix") {
          openMixer(s);
        } else if (e.value === "split") {
          requestStems(s, c, null);
        } else if (e.value === "web") {
          webStems(s);
        } else if (e.value.startsWith("p:")) {
          unlockAudio();
          play(stemV.get(e.value.slice(2)), 0, s);
        } else if (e.value.startsWith("d:")) {
          downloadV(stemV.get(e.value.slice(2)), null);
        }
      },
      {
        title: "Stems",
        search: false,
      },
    );
  },
  true,
);
const ICON = (() => {
  const e = (e) =>
    `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${e}</svg>`;
  return {
    play: e('<path d="M7 5l12 7-12 7z" fill="currentColor" stroke="none"/>'),
    dl: e('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'),
    star: e('<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>'),
    starOn: e(
      '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" fill="currentColor"/>',
    ),
    stems: e('<path d="M4 8h3M4 12h7M4 16h5M14 6v12M18 9v6M21 11v2"/>'),
    mail: e('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'),
    folder: e('<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>'),
    proj: e(
      '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="1.6" fill="currentColor"/><circle cx="15" cy="12" r="1.6" fill="currentColor"/><circle cx="7" cy="18" r="1.6" fill="currentColor"/>',
    ),
    info: e('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'),
    phone: e('<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>'),
    lyr: e('<path d="M4 6h16M4 10h10M4 14h16M4 18h8"/>'),
    refresh: e('<path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/>'),
    chart: e('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    spark: e(
      '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
    ),
    cpu: e(
      '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
    ),
    plus: e('<path d="M12 5v14M5 12h14"/>'),
    search: e('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'),
    book: e('<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19V5"/>'),
    ear: e('<path d="M4 12h2M8 8v8M12 5v14M16 8v8M20 11v2"/>'),
    gear: e(
      '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
    ),
    cloud: e('<path d="M7 18a5 5 0 01-.7-9.9A6 6 0 0118 9a4.5 4.5 0 01-.5 9H7zM12 11v6M9.5 14.5L12 17l2.5-2.5"/>'),
    bounce: e('<path d="M12 3v12M7 10l5 5 5-5"/><rect x="4" y="17" width="16" height="4" rx="1"/>'),
    flag: e('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>'),
    dots: e(
      '<circle cx="5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="19" cy="12" r="1.4" fill="currentColor"/>',
    ),
    pen: e('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
    vault: e(
      '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M12 9v-.5M15 12h.5"/>',
    ),
    drive: e('<path d="M8 3h8l5 9-4 7H7l-4-7z"/>'),
    hd: e('<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 12h.01M11 12h6"/>'),
    send: e('<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>'),
    copy: e(
      '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/>',
    ),
  };
})();
const ib = (e, t, s = "") => {
  const a = s.match(/class="([^"]*)"/);
  const n = a ? a[1] : "ib";
  s = s.replace(/class="[^"]*"/, "");
  return `<button class="${n}" type="button" aria-label="${esc(t)}" title="${esc(t)}" ${s}>${ICON[e]}</button>`;
};
const IC_STUDIO =
  '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M6 4v16M12 4v16M18 4v16"/><rect x="3.5" y="13" width="5" height="3.2" rx="1.2" fill="currentColor" stroke="none"/><rect x="9.5" y="7" width="5" height="3.2" rx="1.2" fill="currentColor" stroke="none"/><rect x="15.5" y="11" width="5" height="3.2" rx="1.2" fill="currentColor" stroke="none"/></svg>';
function verIcons(e, t, s, a, n, o) {
  const i = o && playable(s);
  const r = [];
  if (i) {
    r.push(
      s === a
        ? n
          ? ib("starOn", "Main version (your pick). Tap to go back to the newest", 'data-act="unmain" class="ib on"')
          : ib(
              "starOn",
              "Main version: plays when you tap the song",
              'data-act="noop" class="ib on" aria-disabled="true"',
            )
        : ib("star", "Make this the main version", 'data-act="main"'),
    );
  }
  if (i) {
    r.push(ib("dl", "Download", 'data-act="dl"'));
  }
  if (!CLIENTS && o) {
    r.push(ib("pen", "Name this version", 'data-act="vname"'));
  }
  if (i) {
    r.push(
      `<button class="ib${stSessOf(e, s) ? " on" : ""}" type="button" data-act="studio" aria-label="${stSessOf(e, s) ? "Open the Studio session that made this" : "Open this version in Studio"}" title="${stSessOf(e, s) ? "Open the Studio session that made this" : "Open this version in Studio"}">${IC_STUDIO}</button>`,
    );
  }
  if (i && (s.id || (s.src === "G" && s.tid))) {
    r.push(ib("send", "Send this version only", 'data-act="send1"'));
  }
  if (
    !CLIENTS &&
    o &&
    (s.src === "V" || s.src === "L" || (s.src === "G" && window.MV?.uploadToVault)) &&
    !/\[(vocals|drums|bass|other)\]/i.test(s.name)
  ) {
    r.push(ib("stems", "Split stems (vocals, drums, bass, other) on your Mac", 'data-act="stems"'));
  }
  if (s.src === "G") {
    r.push(
      `<a class="ib" href="${esc(gmailHref(s))}" target="_blank" rel="noopener" aria-label="Open the email" title="Open the email">${ICON.mail}</a>`,
    );
  }
  if (s.src === "G" && /Android/i.test(navigator.userAgent) && s.tid) {
    r.push(
      `<a class="ib gapp" data-q="${esc(`filename:"${s.name}" ${(s.date || "").slice(0, 10) ? "after:" + gmDay(s.date, -1) + " before:" + gmDay(s.date, 1) : ""}`.trim())}" href="intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=com.google.android.gm;end" target="_blank" rel="noopener" aria-label="Open in the Gmail app" title="Open in the Gmail app">${ICON.phone}</a>`,
    );
  }
  if (finderOK) {
    {
      const lv = window.mvLive?.(s);
      if (lv !== null) {
        if (lv) {
          r.push(
            ib(
              "folder",
              "Show in Finder" + (lv.on && lv.on !== "Mac" ? " (on " + lv.on + ")" : ""),
              `data-freveal="${esc(lv.path)}" data-flive`,
            ),
          );
        } else if (s.path || s.name) {
          r.push(
            ib("folder", "Show in Finder", s.path ? `data-freveal="${esc(s.path)}"` : `data-flocate="${esc(s.name)}"`),
          );
        }
      }
    }
    const e = projectFor(t, s);
    if (e) {
      r.push(ib("proj", "Open the Pro Tools / Logic project", `data-fopen="${esc(e)}"`));
    }
  }
  if (s.src === "L") {
    r.push(ib("copy", "Copy folder path", `data-copy="${esc(s.path.replace(/\/[^/]*$/, ""))}"`));
  }
  if (s.src === "S" || s.src === "L" || (s.src === "V" && manifest.get(s.vfile))) {
    r.push(ib("info", "Where it is", 'data-act="loc" class="ib mloc"'));
  }
  const l = r.filter((e) => /data-act="(unmain|noop|send1)"|data-flive/.test(e));
  const c = r.filter((e) => !l.includes(e));
  return (
    l.join("") +
    (c.length
      ? `<span class="mhid" hidden>${c.join("")}<button class="ib" type="button" data-vpick aria-label="Pick it to send with other versions"></button></span><button class="ib more" type="button" data-more aria-label="More for this version" title="More">${ICON.dots}</button>`
      : "")
  );
}
async function busy(e, t) {
  e?.classList.add("busy");
  e?.setAttribute("aria-busy", "true");
  try {
    return await t();
  } finally {
    e?.classList.remove("busy");
    e?.removeAttribute("aria-busy");
  }
}
// ====================================================================================================
// Open song: versions, timeline and tabs
// ====================================================================================================
function timeline(e) {
  const t = [...songs].find(([, t]) => t === e)?.[0];
  const s = t ? mainVersion(t, e) : null;
  const a = t && noteOf(t)?.main;
  return `<div class="tl">${e.versions
    .map((n, o) => {
      n.song = e.title;
      const i = n.id || n.gmail + "|" + n.name;
      const r = !!n.id || (n.src === "G" && !!n.tid);
      const l = AUDIO.test(n.name);
      const c = t && typeof stSessOf == "function" ? stSessOf(t, n) : null;
      const d = c?.from && e.versions.find((e) => normName(e.name) === c.from);
      const u = [
        srcBadge(n),
        `<span>${fmtD(n.date)}</span>`,
        `<span class="b">${esc(versionLabel(n.name))}</span>`,
        c
          ? `<span class="b v" title="Made in the Studio">Studio${d ? " · from v" + (e.versions.indexOf(d) + 1) : ""}</span>`
          : "",
        fmtBadge(n),
        n.size ? `<span class="vsz">${fmtSize(n.size)}</span>` : "",
        n.who ? `<span class="who">${esc(n.who)}</span>` : "",
        n.copies?.length
          ? `<span class="b cp" title="${esc("Same audio, also: " + n.copies.map((e) => fmtD(e.date) + (e.who ? " · " + e.who : "") + (e.subject ? " · " + e.subject : "")).join("\n"))}">${copyLabel(n.copies)}</span>`
          : "",
        o === e.versions.length - 1 ? '<span class="b v">latest</span>' : "",
        n === s ? `<span class="b mainb">${a ? "plays on tap · your pick" : "plays on tap"}</span>` : "",
      ].join("");
      return `<div class="ver${n === s ? " main" : ""}${n === nowV ? " now" : ""}${l && playable(n) ? " pl" : ""}" data-key="${esc(i)}">\n      <input type="checkbox" aria-label="Select ${esc(n.name)} to send" ${r ? "" : 'disabled title="Gmail-only file. Open it in Gmail to forward it."'} ${picked.has(i) ? "checked" : ""}>\n      <span class="vn" aria-hidden="true"><i>v${o + 1}</i><b>${ICON.play}</b></span>\n      <div class="vmain"${l && playable(n) ? ` role="button" tabindex="0" data-act="play" title="Play this version" aria-label="Play ${esc(n.name)}"` : ""}><div class="vname">${esc(n.name)}${n.auto ? ` <span class="b new" title="${esc("Matched to this song: " + n.auto.join(", "))}">matched</span>` : ""}</div><div class="vmeta">${u}</div>${n.src === "S" ? `<div class="vloc">${esc(n.session || n.path)}</div>` : ""}${n.src === "L" ? `<div class="vloc">${esc(n.path)}</div>` : ""}${n.src === "V" && manifest.get(n.vfile) ? `<div class="vloc">from ${esc(manifest.get(n.vfile).session)}${manifest.get(n.vfile).volume && manifest.get(n.vfile).volume !== "Mac" ? " · drive “" + esc(manifest.get(n.vfile).volume) + "”" : ""}</div>` : ""}</div>\n      <div class="vact">${verIcons(t, e, n, s, a, l)}</div>\n    </div>`;
    })
    .join("")}</div>`;
}
// Open or close a song without the list moving: the tapped row stays exactly where it was on screen
// (even when a song above it closes), and it grows or shrinks smoothly instead of popping.
function keepPlace(key, change) {
  const rowOf = () => document.querySelector(`#out .song[data-k="${CSS.escape(key)}"]`);
  const before = rowOf();
  const top0 = before ? before.getBoundingClientRect().top : null;
  const h0 = before ? before.offsetHeight : 0;
  change();
  draw();
  const row = rowOf();
  if (!row || top0 == null) {
    return;
  }
  const dy = row.getBoundingClientRect().top - top0;
  if (Math.abs(dy) > 0.5) {
    window.scrollTo({ top: window.scrollY + dy, behavior: "instant" });
  }
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches && row.animate) {
    const h1 = row.offsetHeight;
    if (Math.abs(h1 - h0) > 4) {
      row.animate(
        [
          { height: h0 + "px", overflow: "hidden" },
          { height: h1 + "px", overflow: "hidden" },
        ],
        { duration: Math.min(320, 160 + Math.abs(h1 - h0) / 6), easing: "cubic-bezier(.2,.8,.2,1)" },
      );
    }
  }
}
function jumpTo(e) {
  const t = songs.get(e);
  if (!t) {
    return;
  }
  if (t.role !== tab) {
    tab = t.role;
  }
  $("q").value = "";
  $("src").value = "all";
  open.clear();
  open.add(e);
  stab.set(e, "versions");
  draw();
  const s = [...document.querySelectorAll(".song")].find((t) => t.dataset.k === e);
  if (s) {
    s.scrollIntoView({
      block: "start",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
    s.querySelector("button.head")?.focus({
      preventScroll: true,
    });
  }
}
function copyText(e, t) {
  const s = () => {
    const e = t.textContent;
    t.textContent = "Copied";
    setTimeout(() => (t.textContent = e), 1500);
  };
  try {
    navigator.clipboard.writeText(e).then(s, () => sel(t));
  } catch (e) {
    sel(t);
  }
}
function sel(e) {
  if (!e.closest(".loc")) {
    toast(e.dataset.copy);
    return;
  }
  const t = e.closest(".loc")?.querySelector(".path");
  if (!t) {
    return;
  }
  const s = document.createRange();
  s.selectNodeContents(t);
  const a = getSelection();
  a.removeAllRanges();
  a.addRange(s);
  e.textContent = "Selected, press ⌘C";
}
$("out").addEventListener("keydown", (e) => {
  const t = e.target.closest?.(".vmain[data-act=play]");
  if (!!t && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    t.click();
  }
});
$("out").addEventListener("click", (e) => {
  const t = e.target.closest(".song");
  if (!t) {
    return;
  }
  const s = t.dataset.k;
  const a = songs.get(s);
  if (document.body.classList.contains("selecting") && e.target.closest("button.head")) {
    if (picks.has(s)) {
      picks.delete(s);
    } else {
      picks.add(s);
    }
    updPicks();
    return;
  }
  if (e.target.matches(".spick")) {
    if (e.target.checked) {
      picks.add(s);
    } else {
      picks.delete(s);
    }
    updPicks();
    return;
  }
  if (e.target.closest("button.head")) {
    if (open.has(s)) {
      keepPlace(s, () => open.delete(s));
      return;
    }
    const e = mainVersion(s, a);
    keepPlace(s, () => {
      open.clear();
      open.add(s);
    });
    if (e && playable(e) && nowV !== e) {
      queue = null;
      unlockAudio();
      play(e, 0, s);
    } else if (!e || !playable(e)) {
      findInGmail(s, a);
    }
    return;
  }
  if (e.target.closest("[data-info]")) {
    keepPlace(s, () => {
      if (open.has(s)) {
        open.delete(s);
      } else {
        open.clear();
        open.add(s);
      }
    });
    return;
  }
  const n = e.target.closest("[data-st]");
  if (n) {
    stab.set(s, n.dataset.st);
    draw();
    return;
  }
  const o = e.target.closest("[data-likeai]");
  if (o) {
    likeAI(s, o);
    return;
  }
  const i = e.target.closest("[data-lfull]");
  if (i) {
    window.mvLyrics?.openFor(i.dataset.lfull);
    return;
  }
  if (e.target.matches(".spick")) {
    if (e.target.checked) {
      picks.add(s);
    } else {
      picks.delete(s);
    }
    updPicks();
    return;
  }
  const r = e.target.closest(
    "[data-oupload],[data-ocover],[data-oartrm],[data-oalb],[data-oalbrm],[data-ofit],[data-omoodrm],[data-otagrm]",
  );
  if (r) {
    const e = r.dataset;
    if (e.oupload) {
      $("cvfile").onchange = async () => {
        const e = $("cvfile").files[0];
        $("cvfile").value = "";
        if (e) {
          setArt(
            {
              song: s,
            },
            await shrinkImage(e),
          );
        }
      };
      $("cvfile").click();
    } else if (e.ocover) {
      openCover({
        song: s,
      });
    } else if (e.oartrm) {
      writeNote(s, {
        art: "",
      });
      draw();
      toast("Your artwork removed; the file’s own artwork shows again if it has one.");
    } else if (e.oalb) {
      tab = "albums";
      albumOpen = e.oalb;
      draw();
      scrollTo(0, 0);
    } else if (e.oalbrm) {
      const t = albumsDoc.albums.find((t) => t.id === e.oalbrm);
      t.keys = albumKeys(t).filter((e) => e !== s);
      saveAlbums(`Taken out of “${t.title}”.`);
      draw();
    } else if (e.ofit) {
      addToAlbum(e.ofit, [s]);
    } else if (e.omoodrm) {
      setMood([s], e.omoodrm, false);
    } else if (e.otagrm) {
      setTag([s], e.otagrm, false);
    }
    return;
  }
  const l = e.target.closest("[data-jump]");
  if (l) {
    jumpTo(l.dataset.jump);
    return;
  }
  const c = e.target.closest("[data-copy]");
  if (c) {
    copyText(c.dataset.copy, c);
    return;
  }
  const d = e.target.closest(".ver");
  if (!d) {
    return;
  }
  const u = a.versions.find((e) => (e.id || e.gmail + "|" + e.name) === d.dataset.key);
  if (e.target.matches("input[type=checkbox]")) {
    if (e.target.checked) {
      picked.set(d.dataset.key, u);
    } else {
      picked.delete(d.dataset.key);
    }
    updTray();
    return;
  }
  const p = e.target.closest("[data-act]");
  const m = p?.dataset.act;
  if (m === "play") {
    if (nowV === u && $("audio").src) {
      $("pplay").click();
      return;
    } else {
      unlockAudio();
      play(u, 0, s);
      return;
    }
  } else {
    if (m === "dl") {
      busy(p, () => downloadV(u, null));
    }
    if (m === "send1") {
      u.song = a.title;
      sendSong(s, u);
      return;
    } else {
      if (m === "main") {
        writeNote(s, {
          main: normName(u.name),
        });
        draw();
        toast(`“${u.name}” is now the main version of ${a.title}.`);
      }
      if (m === "unmain") {
        writeNote(s, {
          main: "",
        });
        draw();
        toast("Back to the newest version.");
      }
      if (m === "stems") {
        busy(p, () => requestStems(s, u, null));
      }
      if (m !== "vname") {
        if (m !== "studio") {
          if (m === "loc") {
            d.classList.toggle("showloc");
          }
        } else {
          openStudio(s, u);
        }
      } else {
        nameVersion(s, u);
      }
      return;
    }
  }
});
$("out").addEventListener("click", (e) => {
  if (tab === "albums") {
    albumsClick(e);
  }
});
$("out").addEventListener("keydown", (e) => {
  if (tab === "albums" && e.key === "Enter" && e.target.matches(".acard")) {
    e.target.click();
  }
});
$("out").addEventListener("change", async (e) => {
  const t = e.target;
  const s = t.dataset;
  if (s.assign) {
    const e = songs.get(s.assign);
    let a = t.value;
    t.value = "";
    if (!e || !a) {
      return;
    }
    if (a === "__new") {
      a = await askText("Artist name");
    }
    if (!a) {
      return;
    }
    artistsDoc.assign = artistsDoc.assign || {};
    for (const t of e.versions) {
      artistsDoc.assign[fileKeyOf(t)] = a;
    }
    saveArtists(a === "__none" ? "Moved out of your client songs." : `Now under ${a}.`);
  } else if (s.atitle) {
    const e = albumsDoc.albums.find((e) => e.id === s.atitle);
    if (e && t.value.trim()) {
      e.title = t.value.trim();
      saveAlbums("Renamed.");
    }
  } else if (s.adesc != null && s.adesc !== undefined && t.matches("textarea")) {
    const e = albumsDoc.albums.find((e) => e.id === s.adesc);
    if (e) {
      e.desc = t.value;
      saveAlbums();
    }
  } else if (s.aadd) {
    const e = [...songs].find(([, e]) => (e.plate || e.title) === t.value);
    t.value = "";
    if (e) {
      addToAlbum(s.aadd, [e[0]]);
    }
  } else if (s.oalbadd) {
    const e = s.oalbadd;
    if (t.value === "__new") {
      const t = await askText("Album name");
      if (t) {
        makeAlbum(t.trim(), [e]);
      }
      draw();
    } else if (t.value) {
      addToAlbum(t.value, [e]);
    }
  } else if (s.omoodadd) {
    let e = t.value;
    if (e === "__new") {
      e = await askText("New mood");
    }
    if (e) {
      setMood([s.omoodadd], e);
    }
  } else if (s.otagadd && t.value.trim()) {
    setTag([s.otagadd], t.value.trim());
  }
});
$("selbtn").onclick = () => {
  const e = !document.body.classList.contains("selecting");
  document.body.classList.toggle("selecting", e);
  $("selbtn").setAttribute("aria-pressed", e);
  if (e) {
    toast("Tap songs to pick them, then add them to an album, a mood or a tag. On a computer you can also drag songs.");
  } else {
    picks.clear();
    updPicks();
  }
};
$("stclear").onclick = () => {
  picks.clear();
  document.body.classList.remove("selecting");
  $("selbtn").setAttribute("aria-pressed", "false");
  updPicks();
};
$("stalb").onchange = async () => {
  const e = $("stalb").value;
  $("stalb").value = "";
  if (e) {
    if (e === "__new") {
      const e = await askText("Album name");
      if (e) {
        const t = makeAlbum(e.trim(), [...picks]);
        picks.clear();
        updPicks();
        tab = "albums";
        albumOpen = t.id;
        draw();
      }
    } else {
      addToAlbum(e, [...picks]);
    }
  }
};
$("stmood").onchange = async () => {
  let e = $("stmood").value;
  $("stmood").value = "";
  if (e === "__new") {
    e = await askText("New mood");
  }
  if (e) {
    setMood([...picks], e);
  }
};
$("sttag").onclick = async () => {
  const e = await askText("Tag for " + picks.size + " songs");
  if (e) {
    setTag([...picks], e);
  }
};
$("trayplay").onclick = () => playKeys([...picks]);
let ndb = null;
let uid = null;
let notes = new Map();
let sample = null;
let notesErr = "";
let isOwner = false;
const FIXL = {
  rerecord: "Re-record",
  edit: "Edit",
  mix: "Re-mix",
};
const STATUSES = ["Idea", "Writing", "Recorded", "Mixing", "Mixed", "Mastered", "Released", "Shelved"];
const fnv = (e) => {
  let t = 2166136261;
  for (let s = 0; s < e.length; s++) {
    t ^= e.charCodeAt(s);
    t = Math.imul(t, 16777619);
  }
  return (t >>> 0).toString(16).padStart(8, "0");
};
const noteId = (e) => "note-" + fnv(e);
const noteOf = (e) => notes.get(noteId(e)) || localNote(e);
function localNote(e) {
  if (ndb) {
    return null;
  }
  try {
    const t = localStorage.getItem("note:" + e);
    if (t) {
      return JSON.parse(t);
    } else {
      return null;
    }
  } catch (e) {
    return null;
  }
}
function people(e) {
  const t = new Map();
  const s = (e, s) => {
    if (
      !(e = e
        .replace(/[()\[\]]/g, "")
        .replace(
          /\b(mix|master|ref|v\d+|new|edit|copy|final|demo|rough|sped up|\+\d+|\d{2,}bpm|m\d|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*)\b.*$/i,
          "",
        )
        .trim()) ||
      e.length > 26 ||
      (PROF ? !e.replace(new RegExp(RX_ART.source, "gi"), "").trim() : /^(lil\s*)?maj$/i.test(e)) ||
      /^\d/.test(e) ||
      e.split(" ").length > 3
    ) {
      return;
    }
    const a = e.toLowerCase();
    if (!t.has(a)) {
      t.set(a, e + (s ? ` (${s})` : ""));
    }
  };
  for (const t of e.versions) {
    const e = t.name.replace(/\.[a-z0-9]+$/i, "");
    const a = e.indexOf(" - ");
    if (a > 0) {
      e.slice(0, a)
        .split(/\s+(?:x|&|and|ft\.?|feat\.?)\s+|,/i)
        .forEach((e) => s(e));
    }
    for (const t of e.matchAll(/\b(?:ft\.?|feat\.?)\s+([^()\-]+?)(?=\)|\s+-|\s*\(|$)/gi)) {
      t[1].split(/\s+(?:x|&|and)\s+|,/i).forEach((e) => s(e));
    }
    for (const t of e.matchAll(/\bprod\.?\s*(?:by\s+)?([^()\-]+?)(?=\)|\s+-|$)/gi)) {
      t[1].split(/\s+(?:x|&|and)\s+|,/i).forEach((e) => s(e, "prod"));
    }
  }
  return [...t.values()].slice(0, 6);
}
function hook(e) {
  if (!e) {
    return null;
  }
  const t = new Map();
  for (const [, s] of e.l) {
    const e = s
      .toLowerCase()
      .replace(/[^a-z0-9' ]/g, "")
      .trim();
    if (e.split(" ").length >= 3) {
      t.set(e, {
        t: s,
        c: (t.get(e)?.c || 0) + 1,
      });
    }
  }
  const s = [...t.values()].sort((e, t) => t.c - e.c)[0];
  if (s && s.c > 1) {
    return {
      line: s.t,
      times: s.c,
    };
  } else if (e.l[0]) {
    return {
      line: e.l[0][1],
      times: 1,
    };
  } else {
    return null;
  }
}
function facts(e, t, s) {
  const a = t.versions[t.versions.length - 1];
  const n = t.versions[0];
  const o = [
    ...new Set(
      t.versions
        .filter((e) => e.src === "G" && (e.who || "").startsWith("→"))
        .flatMap((e) => e.who.slice(2).split(/,\s*/))
        .filter(Boolean),
    ),
  ];
  const i = [
    ...new Set(t.versions.filter((e) => e.src === "G" && (e.who || "").startsWith("←")).map((e) => e.who.slice(2))),
  ];
  const r = lyrByKey.get(songKey(t.title)) || lyrByKey.get(songKey(a.name));
  const l = hook(r);
  const c = s.length
    ? s
        .slice(0, 2)
        .map((e) => `${e.name} (${e.volume !== "Mac" && e.volume ? e.volume : "Mac"})`)
        .join("; ")
    : t.versions.find((e) => e.src === "L")?.path || "";
  return {
    f: [
      ["Versions", `${t.versions.length}: first ${fmtD(n.date)}, latest ${fmtD(a.date)}`],
      ["Latest", `${a.name} · ${versionLabel(a.name)}`],
      ["With", people(t).join(", ")],
      ["Sent to", o.slice(0, 6).join(", ") + (o.length > 6 ? " +" + (o.length - 6) : "")],
      ["Sent by", i.slice(0, 4).join(", ")],
      ["Session", c],
      ["Hook", l ? `“${l.line}”${l.times > 1 ? ` (×${l.times})` : ""}` : lyrics ? "Not transcribed yet" : ""],
    ].filter(([, e]) => e),
    lx: r,
  };
}
function notesPane(e, t, s) {
  const a = noteOf(e) || {};
  const { f: n, lx: o } = facts(e, t, s);
  const i = ndb
    ? "Private to you · syncs between your phone and Mac"
    : notesErr || "Saved on this device only (sync needs the page open in claude.ai)";
  return `<div class="pane notes" data-nk="${esc(e)}">\n    <dl class="facts">${n.map(([e, t]) => `<dt>${e}</dt><dd>${esc(t)}</dd>`).join("")}</dl>\n    ${(a.marks || []).length ? `<div class="mkpane grp"><h4>Markers <small class="note">${a.marks.length}</small> <button class="btn primary" type="button" data-mailnotes="${esc(e)}">Email notes${engineerFor(e) ? " to " + esc(nick(engineerFor(e)) || engineerFor(e)) : ""}</button><button class="btn" type="button" data-copynotes="${esc(e)}">Copy</button></h4><pre class="mktx">${esc(marksText(e))}</pre></div>` : ""}\n    <div class="nrow"><span class="note">Needs</span>${Object.entries(
    FIXL,
  )
    .map(
      ([t, s]) =>
        `<button class="chip ${(a.fix || []).includes(t) ? "fixon" : ""}" type="button" data-fix="${esc(e)}|${t}" aria-pressed="${(a.fix || []).includes(t)}">${s}</button>`,
    )
    .join("")}</div>\n    <div class="nrow"><span class="note">Genre</span>${
    genreTags(e)
      .map((e) => `<span class="b">${esc(e)}</span>`)
      .join("") || '<span class="note">none yet</span>'
  }${sample ? `<button class="btn" type="button" data-retag="${esc(e)}">${(a.autoTags || []).length ? "Re-tag" : "Auto-tag"}</button>` : ""}</div>\n    <div class="nrow"><button class="flag ${a.flag ? "on" : ""}" type="button" data-flag="${esc(e)}" aria-pressed="${!!a.flag}">⚑ ${a.flag ? "Flagged to send" : "Flag to send"}</button>${(a.sendTo || []).length ? `<span class="note">Send to: ${esc(a.sendTo.join(", "))}</span>` : ""}</div>\n    <div class="nrow"><label for="nst-${noteId(e)}">Status<select id="nst-${noteId(e)}" data-nf="status"><option value="">—</option>${STATUSES.map((e) => `<option ${a.status === e ? "selected" : ""}>${e}</option>`).join("")}</select></label>\n      <label for="ntg-${noteId(e)}" style="flex:1 1 200px">Tags<input id="ntg-${noteId(e)}" data-nf="tags" type="text" placeholder="drill, for LB, needs hook" value="${esc((a.tags || []).join(", "))}"></label></div>\n    <label for="ntx-${noteId(e)}">Notes<textarea id="ntx-${noteId(e)}" data-nf="text" placeholder="Ideas, who's on it, mix notes, what's left to do…">${esc(a.text || "")}</textarea></label>\n    <div class="nrow"><span class="saved" id="nsv-${noteId(e)}">${a.updated ? "Saved " + fmtD(a.updated) : i}</span>${sample ? `<button class="btn" type="button" data-ai="${esc(e)}">Draft notes with Claude</button>` : ""}</div>\n    <div id="nai-${noteId(e)}"></div>\n  </div>`;
}
const saveTimers = new Map();
const saving = new Map();
async function saveNote(e) {
  const t = songs.get(e);
  const s = noteId(e);
  const a = document.querySelector(`.notes[data-nk="${CSS.escape(e)}"]`);
  if (!a) {
    return;
  }
  const n = {
    key: e,
    title: t.title,
    status: a.querySelector("[data-nf=status]").value,
    text: a.querySelector("[data-nf=text]").value,
    tags: a
      .querySelector("[data-nf=tags]")
      .value.split(",")
      .map((e) => e.trim())
      .filter(Boolean),
    updated: new Date().toISOString().slice(0, 16),
    fix: (noteOf(e) || {}).fix || [],
    autoTags: (noteOf(e) || {}).autoTags || [],
    tagged: (noteOf(e) || {}).tagged || "",
    flag: !!(noteOf(e) || {}).flag,
    sendTo: (noteOf(e) || {}).sendTo || [],
    sentLog: (noteOf(e) || {}).sentLog || [],
  };
  const o = $("nsv-" + s);
  if (ndb) {
    if (saving.get(s)) {
      saveTimers.set(
        s,
        setTimeout(() => saveNote(e), 800),
      );
    } else {
      saving.set(s, true);
      if (o) {
        o.textContent = "Saving…";
      }
      try {
        await ndb
          .collection("data/users/" + uid)
          .doc(s)
          .set(n);
        notes.set(s, n);
        if (o) {
          o.textContent = "Saved";
        }
      } catch (e) {
        if (o) {
          o.textContent =
            e?.code === "unavailable"
              ? "Offline. It will retry when you edit again."
              : "Not saved: " + (e?.message || e?.code);
        }
      } finally {
        saving.set(s, false);
      }
    }
  } else {
    try {
      localStorage.setItem("note:" + e, JSON.stringify(n));
      if (o) {
        o.textContent = "Saved on this device";
      }
    } catch (e) {
      if (o) {
        o.textContent = "Couldn’t save here";
      }
    }
  }
}
async function startNotes() {
  try {
    ndb = await window.claude?.use?.("db");
    const e = await window.claude?.use?.("user");
    isOwner = !!e && !!(await e.isOwner());
    uid = ndb && e ? await e.id() : null;
  } catch (e) {
    ndb = null;
  }
  document.body.classList.toggle("not-owner", !isOwner);
  if (!ndb || !uid) {
    ndb = null;
    notesErr = "";
    return;
  }
  ndb.collection("data/users/" + uid).onSnapshot(
    (e) => {
      const t = document.activeElement && document.activeElement.closest?.(".notes");
      notes = new Map(e.docs.map((e) => [e.id, e.data()]));
      const s = notes.get("groups");
      if (s) {
        groupsDoc = s;
        groups = s.groups;
      } else if (groupsDoc) {
        groups ||= DEFAULT_GROUPS.map((e) => ({
          ...e,
        }));
      } else {
        groupsDoc = {
          groups: null,
          nicks: {},
          approved: DEFAULT_GROUPS.flatMap((e) => e.emails),
        };
      }
      notes.delete("groups");
      const a = notes.get("macSettings");
      notes.delete("macSettings");
      if (a && a.bounce) {
        macSettings = {
          pause_all: !!a.pause_all,
          bounce: {
            ...MS_DEFAULT.bounce,
            ...a.bounce,
          },
          lyrics: {
            ...MS_DEFAULT.lyrics,
            ...(a.lyrics || {}),
          },
          updated: a.updated,
        };
      }
      const n = notes.get("vocab");
      notes.delete("vocab");
      if (n && n.updated !== vocab.updated) {
        vocab = {
          terms: n.terms || {},
          fixes: n.fixes || {},
          updated: n.updated,
        };
        compileVocab();
        reindexLyrics();
      }
      const o = notes.get("moves");
      notes.delete("moves");
      if (o && JSON.stringify(o.map || {}) !== JSON.stringify(Object.fromEntries(moves))) {
        moves = new Map(Object.entries(o.map || {}));
        buildModel();
      }
      const i = notes.get("artists");
      notes.delete("artists");
      if (i && i.updated && i.updated > (artistsDoc.updated || "")) {
        artistsDoc = {
          merge: {},
          names: {},
          ...i,
        };
        try {
          localStorage.setItem("mc-artists", JSON.stringify(artistsDoc));
        } catch (e) {}
        if (CLIENTS) {
          buildModel();
        }
      }
      const r = notes.get("albums");
      notes.delete("albums");
      if (r && r.updated && r.updated !== albumsDoc.updated && r.updated > (albumsDoc.updated || "")) {
        albumsDoc = {
          albums: [],
          moods: [],
          ...r,
        };
        try {
          localStorage.setItem(CLIENTS ? "mc-albums" : "mv-albums", JSON.stringify(albumsDoc));
        } catch (e) {}
      }
      const l = notes.get("claims");
      notes.delete("claims");
      if (l && (l.names || []).some((e) => !claimed.has(e))) {
        (l.names || []).forEach((e) => claimed.add(e));
        buildModel();
      }
      if (regroupStudio()) {
        finishModel();
      }
      if (typeof injectWebStems == "function") {
        injectWebStems();
      }
      if (!t) {
        draw();
      }
    },
    (e) => {
      notesErr = "Notes sync stopped: " + (e?.code || "error") + ". Reload the page.";
      ndb = null;
    },
  );
  try {
    sample = await window.claude?.use?.("sample");
  } catch (e) {
    sample = null;
  }
  if (sample) {
    $("askbtn").hidden = false;
  }
  if (sample && isOwner) {
    $("tagall").hidden = false;
    $("tagall").onclick = (e) => tagAll(e.currentTarget);
  }
}
function drawOverview() {
  const e = [...songs.entries()].filter(([, e]) => e.role === "artist");
  const t = e.reduce((e, [, t]) => e + t.versions.length, 0);
  const s = lyrics ? e.filter(([, e]) => !!lyrFor(0, e)).length : 0;
  const a = e.filter(([e]) => noteOf(e)?.flag).length;
  const n = e.filter(([e]) => (noteOf(e)?.fix || []).length).length;
  const o = e.length ? Math.round((s * 100) / e.length) : 0;
  const i = [
    ["Songs", e.length, "artist", 1],
    ["Versions", t, "", Math.min(1, t / (e.length * 6 || 1))],
    ["Lyrics indexed", o + "%", "", o / 100],
    ["Flagged to send", a, "flag", a ? 1 : 0],
    ["Needs work", n, "fix", n ? 1 : 0],
  ];
  i.push(["Activity", ICON.chart, "act", document.body.classList.contains("show-act") ? 1 : 0]);
  $("stats").innerHTML = i
    .map(
      ([e, t, s, a]) =>
        `<div class="stat ${s ? "click" : ""}" ${s ? `data-sf="${s}" role="button" tabindex="0"` : ""}><b>${t}</b><span>${e}</span><i style="width:${Math.round(a * 100)}%"></i></div>`,
    )
    .join("");
  const r = new Date();
  const l = [];
  for (let e = 17; e >= 0; e--) {
    const t = new Date(r.getFullYear(), r.getMonth() - e, 1);
    l.push(t.toISOString().slice(0, 7));
  }
  const c = Object.fromEntries(l.map((e) => [e, 0]));
  for (const [, t] of e) {
    for (const e of t.versions) {
      const t = (e.date || "").slice(0, 7);
      if (t in c) {
        c[t]++;
      }
    }
  }
  const d = l.map((e) => c[e]);
  const u = Math.max(1, ...d);
  const p = 900 / l.length;
  const m = d
    .map((e, t) => {
      const s = Math.max(e ? 3 : 1, (e * 78) / u);
      return `<rect x="${t * p + 3}" y="${82 - s}" width="${p - 6}" height="${s}" rx="3" fill="${e === u ? "url(#ag)" : "var(--accent-soft)"}"><title>${l[t]}: ${e} files</title></rect>`;
    })
    .join("");
  const f = `<div class="axis" style="grid-template-columns:repeat(${l.length},1fr)">${l.map((e, t) => `<span style="text-align:center">${t % 3 == 0 ? MON[+e.slice(5) - 1] + " " + e.slice(2, 4) : ""}</span>`).join("")}</div>`;
  const h = l[d.indexOf(u)];
  $("activity").innerHTML =
    `<div class="hd"><span>Files made or sent, by month</span><span>busiest: ${MON[+h.slice(5) - 1]} ${h.slice(0, 4)} · ${u}</span></div><svg viewBox="0 0 900 84" preserveAspectRatio="none" role="img" aria-label="Files per month over the last 18 months"><defs><linearGradient id="ag" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--accent-2)"/><stop offset="1" stop-color="var(--accent)"/></linearGradient></defs>${m}</svg>${f}`;
}
$("out").addEventListener("input", (e) => {
  const t = e.target.closest(".notes");
  if (!t || !e.target.dataset.nf) {
    return;
  }
  const s = t.dataset.nk;
  const a = noteId(s);
  clearTimeout(saveTimers.get(a));
  saveTimers.set(
    a,
    setTimeout(() => saveNote(s), e.target.tagName === "SELECT" ? 0 : 1200),
  );
  const n = $("nsv-" + a);
  if (n) {
    n.textContent = "Editing…";
  }
});
$("out").addEventListener("click", async (e) => {
  const t = e.target.closest("[data-ai]");
  if (!t || !sample) {
    return;
  }
  const s = t.dataset.ai;
  const a = songs.get(s);
  const n = sessionsFor(a);
  const { f: o, lx: i } = facts(s, a, n);
  const r = $("nai-" + noteId(s));
  t.disabled = true;
  r.innerHTML = '<div class="ai">Thinking…</div>';
  const l = i
    ? i.l
        .map(([e, t]) => t)
        .join("\n")
        .slice(0, 6000)
    : "(no transcript yet)";
  const c = `You are writing private working notes ${PROF ? "for the artist " + ARTIST + ", about one of their own songs" : "for the artist Maj (also credited Lil Maj), a Toronto rapper and audio engineer, about one of his own songs"}. Use only the facts and lyrics below. Write 4 to 7 short plain-text lines, no markdown symbols: what the song is about in one line, the hook, who is on it, the vibe/genre, where the latest version stands (from version names like ref, mix, master), and one or two concrete next steps. If lyrics are missing, say so and skip that part. Do not invent people, dates or facts.\n\nSONG: ${a.title}\nFACTS:\n${o.map(([e, t]) => e + ": " + t).join("\n")}\nVERSIONS: ${a.versions
    .map((e) => e.name)
    .slice(-12)
    .join(" | ")}\nLYRICS (machine transcript, may have errors):\n${l}`;
  try {
    const e = await sample(c, {
      modelTier: "default",
      onText: ({ text: e }) => {
        r.innerHTML = `<div class="ai">${esc(e)}</div>`;
      },
    });
    r.innerHTML = `<div class="ai">${esc(e.text)}<div class="nrow"><button class="btn primary" type="button" data-aiadd="${esc(s)}">Add to my notes</button></div></div>`;
    r.dataset.text = e.text;
  } catch (e) {
    r.innerHTML = `<div class="ai">${e?.code === "rate_limited" ? "Claude is busy. Try again in a minute." : e?.code === "not_granted" ? "Claude drafting is turned off for this page." : "Couldn’t draft notes: " + esc(e?.message || e?.code)}</div>`;
  } finally {
    t.disabled = false;
  }
});
$("out").addEventListener("click", (e) => {
  const t = e.target.closest("[data-aiadd]");
  if (!t) {
    return;
  }
  const s = t.dataset.aiadd;
  const a = $("nai-" + noteId(s));
  const n = document.querySelector(`.notes[data-nk="${CSS.escape(s)}"] [data-nf=text]`);
  n.value = (n.value ? n.value.trimEnd() + "\n\n" : "") + a.dataset.text.trim();
  a.innerHTML = "";
  saveNote(s);
});
try {
  if (localStorage.getItem("mv-act") === "on") {
    document.body.classList.add("show-act");
  }
} catch (e) {}
$("stats").addEventListener("click", (e) => {
  const t = e.target.closest("[data-sf]");
  if (t) {
    if (t.dataset.sf !== "act") {
      tab = "artist";
      $("src").value = t.dataset.sf === "artist" ? "all" : t.dataset.sf;
      draw();
    } else {
      const e = document.body.classList.toggle("show-act");
      try {
        localStorage.setItem("mv-act", e ? "on" : "");
      } catch (e) {}
      drawOverview();
    }
  }
});
let simIndex = null;
// ====================================================================================================
// Similar songs
// ====================================================================================================
function buildSim() {
  if (!lyrics) {
    return null;
  }
  const e = new Set(
    "the a an and or but to of in on at for with my me i you your we it is im i'm dont don't got get just like yeah uh oh la na be that this so all up no know what when where who how they them he she his her our its was are were been can cause cuz gon gonna wanna".split(
      " ",
    ),
  );
  const t = new Map();
  const s = new Map();
  for (const a of lyrics) {
    const n = new Map();
    for (const t of a.l
      .map((e) => e[1])
      .join(" ")
      .toLowerCase()
      .match(/[a-z']{3,}/g) || []) {
      if (!e.has(t)) {
        n.set(t, (n.get(t) || 0) + 1);
      }
    }
    t.set(a, n);
    for (const e of n.keys()) {
      s.set(e, (s.get(e) || 0) + 1);
    }
  }
  const a = t.size;
  const n = new Map();
  for (const [e, o] of t) {
    const t = new Map();
    let i = 0;
    for (const [e, n] of o) {
      const o = (1 + Math.log(n)) * Math.log(a / s.get(e));
      t.set(e, o);
      i += o * o;
    }
    i = Math.sqrt(i) || 1;
    for (const [e, s] of t) {
      t.set(e, s / i);
    }
    n.set(e, t);
  }
  return n;
}
function similarPane(e, t) {
  const s = lyrFor(0, t);
  const a = new Set(people(t).map((e) => e.replace(/ \(prod\)$/, "").toLowerCase()));
  const n = new Map();
  if (s) {
    simIndex = simIndex || buildSim();
    const t = simIndex.get(s);
    for (const [a, o] of simIndex) {
      if (a === s) {
        continue;
      }
      let i = 0;
      for (const [e, s] of t) {
        const t = o.get(e);
        if (t) {
          i += s * t;
        }
      }
      const r = [...songs.keys()].find((e) => e.endsWith("|" + songKey(a.s)) || e.endsWith("|" + songKey(a.f)));
      if (r && r !== e) {
        n.set(r, {
          lyr: i,
          ppl: 0,
        });
      }
    }
  }
  if (a.size) {
    for (const [t, s] of songs) {
      if (t === e || s.role !== "artist") {
        continue;
      }
      const o = people(s)
        .map((e) => e.replace(/ \(prod\)$/, "").toLowerCase())
        .filter((e) => a.has(e));
      if (o.length) {
        const e = n.get(t) || {
          lyr: 0,
          ppl: 0,
        };
        e.ppl = o.length;
        e.who = o;
        n.set(t, e);
      }
    }
  }
  for (const [s, a] of soundAlike(e, t, 12)) {
    const e = n.get(s) || {
      lyr: 0,
      ppl: 0,
    };
    e.snd = Math.max(0, (a - 0.55) * 2);
    n.set(s, e);
  }
  const o = [...n.entries()]
    .map(([e, t]) => [e, t, t.lyr * 0.8 + Math.min(t.ppl, 2) * 0.15 + (t.snd || 0) * 0.7])
    .sort((e, t) => t[2] - e[2])
    .slice(0, 10);
  if (o.length) {
    return `<div class="pane sim">${o.map(([e, t, s]) => `<div class="row"><span><button class="jump" type="button" data-jump="${esc(e)}">${esc(songs.get(e).title)}</button> <small class="here">${[t.snd > 0.1 ? "similar sound" : "", t.lyr > 0.08 ? "similar words" : "", t.ppl ? "with " + esc(t.who.join(", ")) : ""].filter(Boolean).join(" · ")}</small></span><span class="meter" title="${Math.round(s * 100)}% match"><i style="width:${Math.min(100, Math.round(s * 160))}%"></i></span></div>`).join("")}</div>`;
  } else {
    return `<div class="pane"><p class="note">${s ? "No close matches yet." : "Similar songs use how they sound, their lyrics and collaborators. Nothing to compare yet for this one."}</p></div>`;
  }
}
let actx = null;
let analyser = null;
let vizOn = false;
let mainGain = null;
function audioGraph() {
  if (!actx) {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    const e = actx.createMediaElementSource($("audio"));
    mainGain = actx.createGain();
    analyser = actx.createAnalyser();
    analyser.fftSize = 128;
    e.connect(mainGain).connect(analyser);
    analyser.connect(actx.destination);
  }
  if (actx.state === "suspended") {
    actx.resume();
  }
  return actx;
}
let vizWanted = (() => {
  try {
    return localStorage.getItem("viz") === "on";
  } catch (e) {
    return false;
  }
})();
function startViz() {
  if (!vizWanted) {
    $("viz").hidden = true;
    window.mvMeters?.stop();
    return;
  }
  $("viz").hidden = false;
  $("audio");
  try {
    audioGraph();
  } catch (e) {
    return;
  }
  if (window.mvMeters) {
    window.mvMeters.start();
    return;
  }
  if (vizOn || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }
  vizOn = true;
  const e = $("viz");
  const t = e.getContext("2d");
  const s = new Uint8Array(analyser.frequencyBinCount);
  const a = getComputedStyle(document.documentElement);
  const n = a.getPropertyValue("--accent").trim();
  const o = a.getPropertyValue("--accent-2").trim();
  const i = () => {
    if ($("player").hidden || $("audio").paused || !vizWanted || document.hidden) {
      vizOn = false;
      return;
    }
    const a = (e.width = e.clientWidth * devicePixelRatio);
    const r = (e.height = e.clientHeight * devicePixelRatio);
    analyser.getByteFrequencyData(s);
    t.clearRect(0, 0, a, r);
    const l = a / 48;
    const c = t.createLinearGradient(0, r, 0, 0);
    c.addColorStop(0, n);
    c.addColorStop(1, o);
    t.fillStyle = c;
    for (let e = 0; e < 48; e++) {
      const a = s[Math.floor((e * s.length) / 48)] / 255;
      const n = Math.max(2, a * r * 0.9);
      t.fillRect(e * l + 1, (r - n) / 2, l - 2, n);
    }
    requestAnimationFrame(i);
  };
  requestAnimationFrame(i);
}
$("audio").addEventListener("play", startViz);
$("vizbtn").onclick = () => {
  vizWanted = !vizWanted;
  try {
    localStorage.setItem("viz", vizWanted ? "on" : "off");
  } catch (e) {}
  $("vizbtn").setAttribute("aria-pressed", vizWanted);
  if (vizWanted) {
    startViz();
  } else {
    $("viz").hidden = true;
  }
};
$("vizbtn").setAttribute("aria-pressed", vizWanted);
if (!vizWanted) {
  $("viz").hidden = true;
}
let prefs = {
  autoplay: true,
  accordion: true,
};
try {
  prefs = {
    ...prefs,
    ...JSON.parse(localStorage.getItem("mv-prefs") || "{}"),
  };
} catch (e) {}
const savePrefs = () => {
  try {
    localStorage.setItem("mv-prefs", JSON.stringify(prefs));
  } catch (e) {}
};
function marksText(e) {
  const t = songs.get(e);
  const s = (noteOf(e)?.marks || []).slice().sort((e, t) => (e.v || "").localeCompare(t.v || "") || e.t - t.t);
  if (!s.length) {
    return "";
  }
  const a = new Map();
  for (const e of s) {
    const t = e.v || "";
    if (!a.has(t)) {
      a.set(t, []);
    }
    a.get(t).push(e);
  }
  const n = [`Notes on ${t.title}`, ""];
  for (const [e, s] of a) {
    const a = t.versions.find((t) => normName(t.name) === e);
    n.push(a ? `${a.name} (${versionLabel(a.name)}, ${fmtD(a.date)})` : "All versions");
    s.forEach((e, t) => {
      return n.push(
        `${t + 1}. ${((s = e.t), `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`)}  ${e.text}`,
      );
      var s;
    });
    n.push("");
  }
  return n.join("\n").trim();
}
function engineerFor(e) {
  const t = songs.get(e);
  const s = (noteOf(e)?.credits || []).filter((e) => e.who && /mix|recording|master/i.test(e.role));
  if (s.length) {
    return s.sort((e, t) => /mix/i.test(t.role) - /mix/i.test(e.role))[0].who;
  }
  const a = String(ACCT || "").toLowerCase();
  return (
    t.versions
      .filter((e) => e.src === "G" && e.who && !e.sent && !/^→/.test(e.who))
      .map((e) =>
        String(e.who)
          .replace(/^[←→]\s*/, "")
          .toLowerCase(),
      )
      .filter((e) => e && e !== a)
      .pop() || ""
  );
}
// ====================================================================================================
// Notes, comments and credits sharing
// ====================================================================================================
function emailNotes(e) {
  const t = marksText(e);
  if (!t) {
    toast("Add a marker first: play the song, type a note, tap Add.");
    return;
  }
  const s = engineerFor(e);
  const a = songs.get(e);
  const n = `https://mail.google.com/mail/?view=cm&fs=1${ACCT ? "&authuser=" + encodeURIComponent(ACCT) : ""}&to=${encodeURIComponent(s)}&su=${encodeURIComponent("Notes on " + a.title)}&body=${encodeURIComponent(t + "\n")}`;
  window.open(n, "_blank", "noopener");
  toast(
    s
      ? `Opened an email to ${nick(s) || s} with ${t.split("\n").filter((e) => /^\d+\./.test(e)).length} notes. Check it, then send.`
      : "Opened an email with your notes. Add who it goes to, then send.",
  );
}
(() => {
  const e = $("audio");
  const t = (e) => `${Math.floor(e / 60)}:${String(Math.floor(e % 60)).padStart(2, "0")}`;
  let s = null;
  let a = null;
  let n = 0;
  addEventListener(
    "scroll",
    () => {
      if (!o) {
        n = Date.now();
      }
    },
    {
      passive: true,
    },
  );
  let o = false;
  const i = () => (nowKey && songs.has(nowKey) ? nowKey : null);
  const r = (e) => {
    const t = i();
    const s = (queue && t && queue.includes(t) ? queue : listOrder).filter(
      (e) => songs.has(e) && bestLatest(songs.get(e)),
    );
    if (!s.length) {
      return null;
    }
    const a = t ? s.indexOf(t) : -1;
    return s[a + e] ?? null;
  };
  function l(e, t = 0) {
    const s = songs.get(e);
    const a = s && (queueTag && queue?.includes(e) ? tagVersion(e, queueTag) : mainVersion(e, s));
    return (
      !!a &&
      (unlockAudio(),
      play(a, t, e),
      (function (e) {
        if (Date.now() - n < 8000) {
          return;
        }
        const t = [...document.querySelectorAll("#out .song")].find((t) => t.dataset.k === e);
        if (!t) {
          return;
        }
        const s = t.getBoundingClientRect();
        const a = $("dock").getBoundingClientRect().top;
        if (s.top < 120 || s.bottom > a) {
          o = true;
          t.scrollIntoView({
            block: "center",
            behavior: "smooth",
          });
          setTimeout(() => (o = false), 900);
        }
      })(e),
      true)
    );
  }
  const c = () => {
    const e = r(1);
    $("upnext").innerHTML = e && prefs.autoplay ? `Up next · ${esc(songs.get(e).title)}` : "";
    $("pnext").title = e ? "Next: " + songs.get(e).title + " (N)" : "Next (N)";
    (function (e) {
      const t = e && songs.get(e);
      const s = t && mainVersion(e, t);
      if (!s || d === s.name) {
        return;
      }
      d = s.name;
      const a = window.MV?.streamUrl?.(s);
      if (a) {
        fetch(a, {
          headers: {
            Range: "bytes=0-262143",
          },
        }).catch(() => {});
      }
    })(e);
  };
  let d = "";
  $("pnext").onclick = () => {
    const e = r(1);
    if (e) {
      l(e);
    } else {
      toast("That was the last song in this list.");
    }
  };
  $("pprev").onclick = () => {
    if (e.currentTime > 3) {
      e.currentTime = 0;
      return;
    }
    const t = r(-1);
    if (t) {
      l(t);
    } else {
      e.currentTime = 0;
    }
  };
  e.addEventListener("ended", () => {
    if (e.src !== SILENT && !e.src.startsWith("data:") && (m(true), s == null && prefs.autoplay)) {
      const e = r(1);
      if (e) {
        l(e);
      }
    }
  });
  const u = "mv-pos";
  const p = () => {
    try {
      return JSON.parse(localStorage.getItem(u) || "{}");
    } catch (e) {
      return {};
    }
  };
  function m(t) {
    if (!nowV || !e.duration) {
      return;
    }
    const s = p();
    const a = normName(nowV.name);
    if (t || e.currentTime < 10 || e.currentTime > e.duration - 10) {
      delete s[a];
    } else {
      s[a] = Math.round(e.currentTime);
    }
    const n = Object.keys(s);
    if (n.length > 300) {
      delete s[n[0]];
    }
    try {
      localStorage.setItem(u, JSON.stringify(s));
    } catch (e) {}
  }
  setInterval(() => {
    if (!e.paused) {
      m();
    }
  }, 5000);
  e.addEventListener("pause", () => m());
  e.addEventListener("loadedmetadata", () => {
    const s = nowV && p()[normName(nowV.name)];
    const a = $("presume");
    if (s && e.currentTime < 5) {
      a.hidden = false;
      a.textContent = "Resume " + t(s);
      a.onclick = () => {
        e.currentTime = s;
        a.hidden = true;
      };
      clearTimeout(a._t);
      a._t = setTimeout(() => (a.hidden = true), 9000);
    } else {
      a.hidden = true;
    }
    g();
    v();
    (function () {
      const e = i();
      const t = e && songs.get(e);
      const s = $("pcmp");
      if (!t) {
        s.innerHTML = "";
        return;
      }
      const a = t.versions.filter(playable);
      s.innerHTML = a
        .map(
          (e, s) =>
            `<option value="${s}" ${e === nowV ? "selected" : ""}>v${t.versions.indexOf(e) + 1} · ${esc(versionLabel(e.name))} · ${esc(fmtD(e.date))}</option>`,
        )
        .join("");
      s._vs = a;
    })();
    c();
  });
  const f = (t) => {
    if (typeof abSwitch == "function" && abSwitch(t)) {
      return;
    }
    const s = e.currentTime;
    const a = !e.paused;
    if (typeof abPrep == "function" && ab.k === i()) {
      ab.keep = false;
    }
    play(t, s, i());
    if (!a) {
      setTimeout(() => e.pause(), 400);
    }
  };
  $("pcmp").onchange = (e) => {
    const t = e.target._vs?.[+e.target.value];
    if (t && t !== nowV) {
      f(t);
    }
  };
  function h() {
    const n = $("plp");
    const o = e.duration || 0;
    if (s == null || a == null || !o) {
      n.hidden = true;
      $("plx").hidden = s == null;
      $("plt").textContent = s != null ? "A " + t(s) : "";
      return;
    }
    n.hidden = false;
    n.style.left = (s / o) * 100 + "%";
    n.style.width = ((a - s) / o) * 100 + "%";
    $("plx").hidden = false;
    $("plt").textContent = `${t(s)} → ${t(a)}`;
  }
  function g() {
    s = a = null;
    h();
  }
  $("pla").onclick = () => {
    s = e.currentTime;
    if (a != null && a <= s) {
      a = null;
    }
    h();
  };
  $("plb").onclick = () => {
    if (s == null) {
      s = Math.max(0, e.currentTime - 8);
    }
    a = Math.max(s + 1, e.currentTime);
    h();
    e.currentTime = s;
  };
  $("plx").onclick = g;
  e.addEventListener("timeupdate", () => {
    if (s != null && a != null && e.currentTime >= a) {
      e.currentTime = s;
    }
    $("pmkn").textContent = t(e.currentTime);
  });
  const b = () => {
    const e = i();
    return ((e && noteOf(e)?.marks) || []).filter((e) => !e.v || e.v === normName(nowV?.name || ""));
  };
  function v() {
    const s = e.duration || 0;
    const a = b();
    $("pmks").innerHTML = s
      ? a
          .map(
            (e, a) =>
              `<button class="mk" type="button" style="left:${(e.t / s) * 100}%" title="${esc(t(e.t) + " · " + e.text)}" data-mt="${e.t}" aria-label="Marker ${esc(e.text)}"></button>`,
          )
          .join("")
      : "";
    $("pmkl").innerHTML = a
      .map(
        (e, s) =>
          `<div class="mkr"><button class="chip" type="button" data-mt="${e.t}">${t(e.t)}</button><span>${esc(e.text)}</span><button class="chip" type="button" data-mdel="${s}" aria-label="Delete marker">×</button></div>`,
      )
      .join("");
  }
  function y() {
    const s = i();
    if (!s) {
      return;
    }
    const a = $("pmkt").value.trim() || "Marker";
    writeNote(s, {
      marks: [
        ...((noteOf(s) || {}).marks || []),
        {
          t: Math.round(e.currentTime * 10) / 10,
          text: a,
          v: normName(nowV.name),
          at: new Date().toISOString().slice(0, 16),
        },
      ].sort((e, t) => e.t - t.t),
    });
    $("pmkt").value = "";
    setTimeout(v, 50);
    toast(`Marked ${t(e.currentTime)}: ${a}`);
  }
  $("pmka").onclick = y;
  $("pmkt").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      y();
    }
  });
  document.addEventListener("click", (t) => {
    const s = t.target.closest("[data-mt]");
    if (s && s.closest("#player")) {
      e.currentTime = +s.dataset.mt;
      if (e.paused) {
        e.play().catch(() => {});
      }
    }
    const a = t.target.closest("[data-mdel]");
    if (a) {
      const e = i();
      const t = noteOf(e) || {};
      const s = b()[+a.dataset.mdel];
      writeNote(e, {
        marks: (t.marks || []).filter((e) => e !== s),
      });
      setTimeout(v, 50);
    }
  });
  $("pauto").checked = prefs.autoplay;
  $("paccord").checked = prefs.accordion;
  $("pauto").onchange = (e) => {
    prefs.autoplay = e.target.checked;
    savePrefs();
    c();
  };
  $("paccord").onchange = (e) => {
    prefs.accordion = e.target.checked;
    savePrefs();
  };
  if ("mediaSession" in navigator) {
    const t = navigator.mediaSession;
    const s = (e, s) => {
      try {
        t.setActionHandler(e, s);
      } catch (e) {}
    };
    s("nexttrack", () => {
      const e = r(1);
      if (e) {
        unlockAudio();
        l(e);
      }
    });
    s("previoustrack", () => {
      if (e.currentTime > 3 && !e.src.startsWith("data:")) {
        e.currentTime = 0;
        return;
      }
      const t = r(-1);
      if (t) {
        unlockAudio();
        l(t);
      }
    });
    s("play", () => {
      e.play().catch(() => {});
    });
    s("pause", () => e.pause());
    s("stop", () => e.pause());
    const a = () => {
      try {
        t.playbackState = e.paused ? "paused" : "playing";
      } catch (e) {}
    };
    e.addEventListener("play", a);
    e.addEventListener("pause", a);
    e.addEventListener("playing", () => {
      if (!e.src.startsWith("data:")) {
        clearTimeout(e._pre);
        e._pre = setTimeout(() => {
          try {
            const e = r(1);
            const t = e && songs.get(e);
            const s = t && mainVersion(e, t);
            if (
              !!s &&
              !window.MV?.streamUrl?.(s) &&
              !fetched.has(normName(s.name)) &&
              !!navigator.onLine &&
              (!offPrefs.wifi || !!onWifi())
            ) {
              fetchAudio(s).catch(() => {});
            }
          } catch (e) {}
        }, 8000);
      }
    });
  }
  e.addEventListener("play", () => {
    if ("mediaSession" in navigator && nowV) {
      setSessionArt();
    }
  });
  document.addEventListener("keydown", (n) => {
    if (n.metaKey || n.ctrlKey || n.altKey) {
      return;
    }
    if (n.key === "Escape") {
      if (document.querySelector("dialog[open]")) {
        return;
      }
      if ($("pextra").hidden) {
        if (open.size) {
          open.clear();
          draw();
          return;
        } else if ($("q").value) {
          $("q").value = "";
          redraw();
          return;
        } else {
          return undefined;
        }
      } else {
        $("pextra").hidden = true;
        $("pmore").setAttribute("aria-expanded", "false");
        return;
      }
    }
    if (n.target.closest("input,textarea,select,[contenteditable]") || $("player").hidden) {
      return;
    }
    const o = n.key.toLowerCase();
    if (o === "n") {
      $("pnext").click();
    } else if (o === "p") {
      $("pprev").click();
    } else if (o === "v") {
      (() => {
        const s = $("pcmp")._vs || [];
        if (s.length < 2) {
          return;
        }
        const a = s.indexOf(nowV);
        f(s[(a + 1) % s.length]);
        toast(`Now: ${versionLabel(s[(a + 1) % s.length].name)} at ${t(e.currentTime)}`);
      })();
    } else if (o === "l") {
      if (s != null && a != null) {
        g();
      } else {
        s = Math.max(0, e.currentTime - 4);
        a = Math.min(e.duration || 1000000000, e.currentTime + 4);
        h();
        e.currentTime = s;
      }
    } else if (o === "m") {
      $("pextra").hidden = false;
      $("pmore").setAttribute("aria-expanded", "true");
      $("pmkt").focus();
      n.preventDefault();
    }
  });
  document.addEventListener("click", (e) => {
    if (e.target.tagName === "DIALOG" && e.target.open) {
      const t = e.target.getBoundingClientRect();
      if (e.clientX < t.left || e.clientX > t.right || e.clientY < t.top || e.clientY > t.bottom) {
        e.target.close();
      }
    }
  });
  addEventListener(
    "scroll",
    () => {
      if (bgOpen !== undefined && bgOpen && scrollY > 500) {
        bgOpen = false;
        bgBar();
      }
    },
    {
      passive: true,
    },
  );
  window.mvUpNext = c;
})();
(() => {
  const e = $("audio");
  const t = $("pwv");
  const s = $("pbar");
  let a = null;
  let n = 0;
  let o = 0;
  function i() {
    const e = nowV && wavesIdx.get(normName(nowV.name));
    var t;
    a = e ? ((t = e), Uint8Array.from(atob(t), (e) => e.charCodeAt(0))) : null;
    s.classList.toggle("wvon", true); // always draw: a placeholder until the real waveform arrives
    o = 0;
    r();
  }
  function r() {
    n = 0;
    if (!nowV) {
      t.width = 0;
      return;
    }
    const o = Math.min(2, devicePixelRatio || 1);
    const i = s.clientWidth;
    const r = s.clientHeight;
    if (t.width !== Math.round(i * o)) {
      t.width = Math.round(i * o);
      t.height = Math.round(r * o);
    }
    const l = t.getContext("2d");
    const c = t.width;
    const d = t.height;
    const u = e.duration || 0;
    const p = u ? e.currentTime / u : 0;
    const m = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#a47cff";
    l.clearRect(0, 0, c, d);
    const f = Math.max(2, Math.round(o * 2));
    const h = Math.max(1, Math.round(o));
    const g = Math.floor(c / (f + h));
    for (let e = 0; e < g; e++) {
      const t = e / g;
      // no waveform yet: low, even bars with a gentle shape so the bar never looks empty
      const s = a ? a[Math.min(a.length - 1, Math.floor(t * a.length))] / 255 : 0.16 + 0.05 * Math.sin(e * 0.7);
      const n = Math.max(o * 2, s * (d - o * 4));
      l.fillStyle = t <= p ? m : "rgba(160,150,190,.38)";
      l.fillRect(e * (f + h), (d - n) / 2, f, n);
    }
  }
  const l = () => {
    if (!n && !!a && !document.hidden) {
      n = requestAnimationFrame(r);
    }
  };
  e.addEventListener("timeupdate", l);
  e.addEventListener("seeked", l);
  e.addEventListener("loadedmetadata", i);
  addEventListener("resize", l);
  try {
    new ResizeObserver(l).observe(s);
  } catch (e) {}
  window.mvWave = i;
  // Streamed songs (played straight from Drive) have no file in memory, so fetch it once to draw the waveform.
  // The result is saved, so every later play is instant.
  window.mvEnsureWave = async function (v) {
    const k = normName(v.name);
    if (wavesIdx.has(k) || navigator.connection?.saveData) {
      return;
    }
    const saved = await metaGet("wave:" + k).catch(() => null);
    if (saved) {
      wavesIdx.set(k, saved);
      if (nowV === v) {
        i();
      }
      return;
    }
    if ((v.size || 0) > 60000000) {
      return;
    }
    try {
      const blob = await fetchAudio(v);
      if (blob && blob.size < 60000000) {
        await window.mvWaveFromBlob(k, blob);
      }
    } catch (e) {}
  };
  window.mvWaveFromBlob = async function (e, t) {
    if (navigator.connection?.saveData) {
      return;
    }
    const s = await metaGet("wave:" + e).catch(() => null);
    if (s) {
      wavesIdx.set(e, s);
      if (nowV && normName(nowV.name) === e) {
        i();
      }
      return;
    }
    if (!(nowV && normName(nowV.name) === e)) {
      // not the song on screen: wait for a quiet moment
      await new Promise((e) =>
        (window.requestIdleCallback || setTimeout)(e, {
          timeout: 3000,
        }),
      );
    }
    try {
      const s = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      if (!s) {
        return;
      }
      const a = (await new s(1, 2, 11025).decodeAudioData(await t.arrayBuffer())).getChannelData(0);
      const n = Math.max(1, Math.floor(a.length / 800));
      const o = new Uint8Array(800);
      let r = 1e-9;
      const l = new Float32Array(800);
      for (let e = 0; e < 800; e++) {
        let t = 0;
        let s = 0;
        for (let o = e * n, i = Math.min(a.length, o + n); o < i; o += 4) {
          const e = Math.abs(a[o]);
          t += e * e;
          if (e > s) {
            s = e;
          }
        }
        l[e] = Math.sqrt(t / (n / 4)) * 0.6 + s * 0.4;
        if (l[e] > r) {
          r = l[e];
        }
      }
      for (let e = 0; e < 800; e++) {
        o[e] = Math.round(Math.pow(Math.min(1, l[e] / r), 0.8) * 255);
      }
      const c = btoa(String.fromCharCode(...o));
      wavesIdx.set(e, c);
      metaPut("wave:" + e, c);
      if (nowV && normName(nowV.name) === e) {
        i();
      }
    } catch (e) {}
  };
})();
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-mailnotes]");
  if (t) {
    emailNotes(t.dataset.mailnotes || nowKey);
    return;
  }
  const s = e.target.closest("[data-copynotes]");
  if (s) {
    const e = marksText(s.dataset.copynotes || nowKey);
    if (e) {
      copyText(e, s);
    } else {
      toast("No markers yet.");
    }
  }
});
(() => {
  const e = () => matchMedia("(max-width: 640px)").matches;
  $("mtools").onclick = () => {
    const e = !document.body.classList.contains("tools-open");
    document.body.classList.toggle("tools-open", e);
    $("mtools").setAttribute("aria-expanded", e);
  };
  document.addEventListener(
    "click",
    (e) => {
      if (document.body.classList.contains("tools-open") && !e.target.closest("#status, #mtools, #bgbar")) {
        document.body.classList.remove("tools-open");
        $("mtools").setAttribute("aria-expanded", "false");
      }
    },
    true,
  );
  const t = (e) => {
    document.body.classList.toggle("np-open", e);
    $("dock").classList.toggle("np", e);
    if (e) {
      $("pextra").hidden = false;
      $("pmore").setAttribute("aria-expanded", "true");
      a();
      if (nowKey && nowV && (songs.get(nowKey)?.versions.length || 0) > 1 && ab.k !== nowKey) {
        abPrep(nowKey);
      }
    } else {
      $("pextra").hidden = true;
      $("pmore").setAttribute("aria-expanded", "false");
    }
    window.mvWave?.();
  };
  $("ptitle")
    .closest(".pmeta")
    .addEventListener("click", (e) => {
      if (!e.target.closest("button,a,input,select")) {
        t(!$("dock").classList.contains("np"));
      }
    });
  $("npgrab").onclick = () => t(false);
  window.mvNP = t;
  let s = null;
  function a() {
    const e = nowKey;
    const t = e && songs.get(e);
    if (!t) {
      $("npart").innerHTML = "";
      return;
    }
    const s = beatFor(t);
    const a = (noteOf(e)?.credits || []).slice(0, 3);
    $("npart").innerHTML =
      `${artHTML(songArt(e, t), e, moodsOf(e, t)[0], t.plate || t.title, "npcover")}<button type="button" class="nptitle" data-npinfo title="Open this song’s details">${esc(t.plate || t.title)}<span class="npinfo" aria-hidden="true">${ICON.info}</span></button>${quickOrg(e)}<button type="button" class="npstudio" data-studiok="${esc(e)}" data-studiov="${esc(nowV ? vid(nowV) : "")}">${IC_STUDIO}<span>Studio</span></button><div class="npsub">${esc(nowV ? versionLabel(nowV.name) + " · " + fmtD(nowV.date) : "")}${s && s.beat ? " · beat: " + esc(s.beat_name || s.beat) : ""}</div>${npDates(e, t)}${a.length ? `<div class="npsub">${a.map((e) => esc(e.role + ": " + (e.name || nick(e.who) || e.who))).join(" · ")}</div>` : ""}`;
  }
  $("dock").addEventListener(
    "touchstart",
    (e) => {
      // modules/sheet.js handles these swipes when it's loaded (direction lock, velocity, only from the top)
      s = window.mvSheet || e.target.closest("#pbar, input, select, .pextra") ? null : e.touches[0].clientY;
    },
    {
      passive: true,
    },
  );
  $("dock").addEventListener(
    "touchend",
    (e) => {
      if (s == null) {
        return;
      }
      const a = e.changedTouches[0].clientY - s;
      s = null;
      const n = $("dock").classList.contains("np");
      if (!n && a < -40) {
        t(true);
      } else if (n && a > 60) {
        t(false);
      }
    },
    {
      passive: true,
    },
  );
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && $("dock").classList.contains("np")) {
      t(false);
    }
  });
  $("pclose").addEventListener("click", () => t(false));
  window.mvNpRefresh = () => {
    if ($("dock").classList.contains("np")) {
      a();
    }
  };
  $("audio").addEventListener("loadedmetadata", () => {
    if ($("dock").classList.contains("np")) {
      a();
      if (nowKey && (songs.get(nowKey)?.versions.length || 0) > 1 && ab.k !== nowKey) {
        abPrep(nowKey);
      }
    }
  });
  new MutationObserver(() => {
    if (e()) {
      document.querySelectorAll(".stabs").forEach((e) => {
        const t = e.querySelector('[aria-selected="true"]');
        if (t && !e._scrolled) {
          e._scrolled = true;
          // centre the chosen tab sideways only; scrollIntoView would also move the page up or down
          e.scrollLeft = Math.max(0, t.offsetLeft - (e.clientWidth - t.offsetWidth) / 2);
        }
      });
    }
  }).observe($("out"), {
    childList: true,
  });
})();
(() => {
  const e = $("audio");
  let t = 1;
  let s = false;
  try {
    t = +localStorage.getItem("mv-rate") || 1;
    s = localStorage.getItem("mv-keep-pitch") === "1";
  } catch (e) {}
  const a = () => {
    e.preservesPitch = e.mozPreservesPitch = e.webkitPreservesPitch = s;
    e.defaultPlaybackRate = e.playbackRate = t;
    const a = t.toFixed(2) + "×";
    const n = Math.log2(t) * 12;
    $("vso").textContent = a + (t === 1 || s ? "" : ` · ${n >= 0 ? "+" : ""}${n.toFixed(1)} st`);
    $("vsr").value = t;
    $("vkp").checked = s;
    $("pspd").textContent = a;
    $("pspd").hidden = t === 1;
    document.querySelectorAll("[data-vs]").forEach((e) => e.setAttribute("aria-pressed", +e.dataset.vs === t));
    try {
      localStorage.setItem("mv-rate", t);
      localStorage.setItem("mv-keep-pitch", s ? "1" : "0");
    } catch (e) {}
  };
  $("vsr").addEventListener("input", (e) => {
    t = Math.round(+e.target.value * 100) / 100;
    a();
  });
  $("vkp").addEventListener("change", (e) => {
    s = e.target.checked;
    a();
  });
  $("pextra").addEventListener("click", (e) => {
    const s = e.target.closest("[data-vs]");
    if (s) {
      t = +s.dataset.vs;
      a();
    }
  });
  $("pspd").onclick = () => {
    $("pextra").hidden = false;
    $("pmore").setAttribute("aria-expanded", "true");
  };
  let n = null;
  const o = () => {
    if (nowKey && nowKey !== n) {
      if (n !== null) {
        t = 1;
      }
      n = nowKey;
    }
  };
  e.addEventListener("loadedmetadata", () => {
    o();
    a();
  });
  e.addEventListener("play", () => {
    o();
    if (e.playbackRate !== t) {
      a();
    }
  });
  t = 1;
  a();
})();
(() => {
  const e = $("audio");
  const t = $("pbar");
  const s = (e) =>
    !isFinite(e) || e < 0 ? "0:00" : `${Math.floor(e / 60)}:${String(Math.floor(e % 60)).padStart(2, "0")}`;
  let a = false;
  const n = (a = e.currentTime) => {
    const n = e.duration || 0;
    const o = n ? Math.min(1, a / n) : 0;
    $("pfill").style.width = $("pknob").style.left = o * 100 + "%";
    $("tcur").textContent = s(a);
    $("tdur").textContent = s(n);
    t.setAttribute("aria-valuenow", Math.round(o * 100));
    t.setAttribute("aria-valuetext", s(a) + " of " + s(n));
    try {
      const t = e.buffered;
      if (t.length && n) {
        $("pbuf").style.width = (t.end(t.length - 1) / n) * 100 + "%";
      }
    } catch (e) {}
  };
  const o = (s) => {
    const a = t.getBoundingClientRect();
    return Math.max(0, Math.min(1, (s.clientX - a.left) / a.width)) * (e.duration || 0);
  };
  e.addEventListener("timeupdate", () => {
    if (!a) {
      n();
    }
  });
  e.addEventListener("loadedmetadata", () => n());
  e.addEventListener("progress", () => {
    if (!a) {
      n();
    }
  });
  const i = () => {
    $("pplay").innerHTML = e.paused ? "&#9654;" : "&#10074;&#10074;";
    $("pplay").setAttribute("aria-label", e.paused ? "Play" : "Pause");
  };
  e.addEventListener("play", i);
  e.addEventListener("pause", i);
  e.addEventListener("emptied", () => {
    i();
    n(0);
  });
  $("pplay").onclick = () => {
    if (e.src) {
      if (e.paused) {
        e.play().catch(() => {});
      } else {
        e.pause();
      }
    }
  };
  const r = (t) => {
    if (e.duration) {
      e.currentTime = Math.max(0, Math.min(e.duration - 0.2, e.currentTime + t));
    }
    n();
  };
  $("pback").onclick = () => r(-10);
  $("pfwd").onclick = () => r(10);
  t.addEventListener("pointerdown", (s) => {
    if (e.duration) {
      a = true;
      t.classList.add("drag");
      t.setPointerCapture(s.pointerId);
      n(o(s));
    }
  });
  t.addEventListener("pointermove", (t) => {
    const i = o(t);
    const r = $("ptip");
    if (e.duration) {
      r.hidden = false;
      r.textContent = s(i);
      r.style.left = (i / e.duration) * 100 + "%";
    }
    if (a) {
      n(i);
    }
  });
  t.addEventListener("pointerleave", () => {
    if (!a) {
      $("ptip").hidden = true;
    }
  });
  const l = (s) => {
    if (a) {
      a = false;
      t.classList.remove("drag");
      $("ptip").hidden = true;
      e.currentTime = o(s);
      n();
    }
  };
  t.addEventListener("pointerup", l);
  t.addEventListener("pointercancel", l);
  t.addEventListener("keydown", (t) => {
    const s = {
      ArrowLeft: -5,
      ArrowRight: 5,
      PageDown: -30,
      PageUp: 30,
    }[t.key];
    if (s) {
      t.preventDefault();
      r(s);
    } else if (t.key === "Home") {
      e.currentTime = 0;
    } else if (t.key === "End" && e.duration) {
      e.currentTime = e.duration - 1;
    }
  });
  document.addEventListener("keydown", (e) => {
    if (
      !e.target.closest("input,textarea,select,[contenteditable]") &&
      !$("player").hidden &&
      !e.metaKey &&
      !e.ctrlKey
    ) {
      if (e.key !== " " || e.target.closest("button")) {
        if (e.key === "ArrowLeft" && e.target === document.body) {
          r(-10);
        } else if (e.key === "ArrowRight" && e.target === document.body) {
          r(10);
        }
      } else {
        e.preventDefault();
        $("pplay").click();
      }
    }
  });
  $("pmore").onclick = () => {
    const e = $("pextra").hidden;
    $("pextra").hidden = !e;
    $("pmore").setAttribute("aria-expanded", e);
  };
  $("pfind").onclick = () => {
    if (!nowKey) {
      return;
    }
    if (!open.has(nowKey)) {
      open.clear();
      open.add(nowKey);
      draw();
    }
    if ($("dock").classList.contains("np")) {
      $("npgrab")?.click();
    }
    const e = document.querySelector(`#out .song[data-k="${CSS.escape(nowKey)}"]`);
    if (e) {
      e.scrollIntoView({
        block: "center",
        behavior: "smooth",
      });
    } else if (typeof jumpTo == "function") {
      jumpTo(nowKey);
    }
  };
  const c = () => {
    document.body.style.paddingBottom = $("dock").hidden ? "" : $("dock").offsetHeight + 12 + "px";
  };
  try {
    new ResizeObserver(c).observe($("dock"));
  } catch (e) {}
  new MutationObserver(c).observe($("dock"), {
    attributes: true,
    attributeFilter: ["hidden"],
  });
  if ("mediaSession" in navigator) {
    navigator.mediaSession.setActionHandler("seekbackward", () => r(-10));
    navigator.mediaSession.setActionHandler("seekforward", () => r(10));
    try {
      navigator.mediaSession.setActionHandler("seekto", (t) => {
        if (!e.src.startsWith("data:")) {
          e.currentTime = t.seekTime;
          sessPos();
        }
      });
    } catch (e) {}
  }
})();
$("audio").addEventListener("timeupdate", () => {
  const e = nowV;
  if (!e || !lyrics) {
    return;
  }
  const t = [...songs.values()].find((t) => t.versions.includes(e));
  const s = (t && lyrByKey.get(songKey(t.title))) || lyrByKey.get(songKey(e.name));
  if (!s) {
    $("lyrnow").textContent = "";
    return;
  }
  const a = $("audio").currentTime;
  let n = "";
  const o = nowKey && songs.get(nowKey) ? nowKey : null;
  const i = o ? lyrLines(o, songs.get(o)) : null;
  for (const [e, t] of i || s.l) {
    if (!(e <= a + 0.3)) {
      break;
    }
    n = t;
  }
  if ($("lyrnow").dataset.l !== n) {
    $("lyrnow").dataset.l = n;
    $("lyrnow").innerHTML = n
      ? `${esc(n)}<small>${normName(s.f) === normName(e.name) ? "live lyrics" : "lyrics from " + esc(s.f)}</small>`
      : "";
  }
});
(() => {
  const e = $("audio");
  const t = $("lyrfull");
  const s = $("lfbody");
  let a = [];
  let n = -1;
  let o = true;
  let i = 0;
  let r = 0;
  let l = "";
  let c = null;
  const d = () => c || nowKey;
  const u = () => !c || c === nowKey;
  function p() {
    const e = d();
    const o = e && songs.get(e);
    l = (e || "") + "|" + (nowV ? nowV.name : "");
    const i = (o && moodsOf(e, o)[0]) || "";
    const [r, c] = colsFor(e || "x", i);
    t.style.setProperty("--lc1", r);
    t.style.setProperty("--lc2", c);
    $("lfart").innerHTML = o ? artHTML(songArt(e, o), e, i, o.plate || o.title, "sm") : "";
    fillArt();
    let p = $("lfqorg");
    if (!p) {
      p = document.createElement("div");
      p.id = "lfqorg";
      $("lfsub").after(p);
    }
    p.innerHTML = o ? quickOrg(e) : "";
    $("lftitle").textContent = o ? o.plate || o.title : nowV ? nowV.name : "Lyrics";
    const f = o && lyrFor(e, o);
    const h = o && lyrLines(e, o);
    $("lfsub").textContent = u()
      ? f
        ? nowV && normName(f.f) === normName(nowV.name)
          ? versionLabel(nowV.name)
          : "Lyrics from " + f.f
        : ""
      : "Tap any line to play from there";
    if (!h || !h.length) {
      a = [];
      s.innerHTML = `<p class="lfnone">${lyrics ? "No transcript for this song yet. " + esc(macName()) + " writes them in the background." : "Lyrics load once your Mac has transcribed songs."}</p>`;
      return;
    }
    a = (function (e, t) {
      return e.map(([s, a], n) => {
        const o = String(a).split(/\s+/).filter(Boolean);
        const i = t.l[n]?.[2];
        if (Array.isArray(i) && i.length === o.length) {
          return {
            t: s,
            txt: a,
            ws: o.map((e, t) => [i[t], e]),
          };
        }
        const r = e[n + 1]?.[0] ?? s + 4;
        const l = Math.max(0.8, Math.min(r - s, o.length * 0.42 + 0.8));
        const c = o.reduce((e, t) => e + t.length + 2, 0);
        let d = 0;
        return {
          t: s,
          txt: a,
          ws: o.map((e) => {
            const t = s + (l * d) / c;
            d += e.length + 2;
            return [Math.round(t * 100) / 100, e];
          }),
        };
      });
    })(h, f);
    n = -1;
    s.innerHTML = a
      .map((e, t) => {
        return `<p class="lfl" data-i="${t}" style="--d:${Math.min(t, 14) * 35}ms"><span class="ts" aria-hidden="true">${((s = e.t), Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0"))}</span>${e.ws.map(([e, t]) => `<span class="w" data-t="${e}">${esc(t)}</span>`).join(" ")}</p>`;
        var s;
      })
      .join("");
    m(true);
  }
  function m(r) {
    if (t.hidden || !a.length) {
      return;
    }
    if (e.duration) {
      $("lfprogi").style.width = (u() ? (e.currentTime * 100) / e.duration : 0) + "%";
    }
    if (!u()) {
      return;
    }
    const l = e.currentTime + 0.15;
    let c = -1;
    let d = 0;
    let p = a.length - 1;
    while (d <= p) {
      const e = (d + p) >> 1;
      if (a[e].t <= l) {
        c = e;
        d = e + 1;
      } else {
        p = e - 1;
      }
    }
    if (c !== n) {
      s.querySelectorAll(".lfl.cur").forEach((e) => e.classList.remove("cur"));
      s.querySelectorAll(".lfl").forEach((e, t) => e.classList.toggle("past", t < c));
      const e = s.children[c];
      if (e) {
        e.classList.add("cur");
        if (o && Date.now() > i) {
          e.scrollIntoView({
            block: "center",
            behavior: r || matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
          });
        }
      }
      n = c;
    }
    const m = s.children[n];
    if (m) {
      let e = null;
      m.querySelectorAll(".w").forEach((t) => {
        const s = +t.dataset.t <= l;
        t.classList.toggle("on", s);
        t.classList.remove("at");
        if (s) {
          e = t;
        }
      });
      e?.classList.add("at");
    }
  }
  const f = () => {
    m(false);
    r = t.hidden ? 0 : requestAnimationFrame(f);
  };
  function h(e) {
    if (e || nowV) {
      if ($("dock").classList.contains("np")) {
        $("npgrab").click();
      }
      t.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add("show")));
      document.body.classList.add("lyr-open");
      document.documentElement.style.setProperty("--dockh", ($("dock").offsetHeight || 90) + "px");
      p();
      r ||= requestAnimationFrame(f);
    } else {
      toast("Play a song first.");
    }
  }
  function g() {
    c = null;
    t.classList.remove("show");
    t.hidden = true;
    document.body.classList.remove("lyr-open");
    cancelAnimationFrame(r);
    r = 0;
  }
  window.mvLyrics = {
    open: h,
    openFor: function (e) {
      c = e && e !== nowKey ? e : null;
      if (d()) {
        h(true);
      } else {
        toast("Pick a song first.");
      }
    },
    close: g,
    isOpen: () => !t.hidden,
  };
  $("plyrb").onclick = () => (t.hidden ? h() : g());
  $("lfclose").onclick = g;
  $("lffollow").onclick = () => {
    o = !o;
    $("lffollow").setAttribute("aria-pressed", o);
    if (o) {
      i = 0;
      n = -1;
      m(false);
    }
  };
  const b = () => {
    i = Date.now() + 4000;
  };
  s.addEventListener("wheel", b, {
    passive: true,
  });
  s.addEventListener("touchmove", b, {
    passive: true,
  });
  s.addEventListener("click", (t) => {
    const s = getSelection();
    if (s && String(s).trim().length > 1) {
      return;
    }
    const o = t.target.closest(".w");
    const r = t.target.closest(".lfl");
    if (!o && !r) {
      return;
    }
    const l = o ? +o.dataset.t : a[+r.dataset.i]?.t;
    if (l != null && !isNaN(l)) {
      if (!u()) {
        const e = c;
        const t = songs.get(e);
        const s = lyrFor(e, t);
        const a = (s && t.versions.find((e) => normName(e.name) === normName(s.f) && playable(e))) || mainVersion(e, t);
        c = null;
        if (a) {
          unlockAudio();
          play(a, Math.max(0, l - 0.05), e);
        }
        return;
      }
      e.currentTime = Math.max(0, l - 0.05);
      if (e.paused) {
        e.play().catch(() => {});
      }
      i = 0;
      n = -1;
      m(false);
    }
  });
  e.addEventListener("loadedmetadata", () => {
    if (!t.hidden && l !== (nowKey || "") + "|" + (nowV ? nowV.name : "")) {
      p();
    }
  });
  e.addEventListener("seeked", () => {
    i = 0;
    n = -1;
    m(false);
  });
  document.addEventListener(
    "keydown",
    (e) => {
      if (!e.metaKey && !e.ctrlKey && !e.altKey && !e.target.closest?.("input, textarea, [contenteditable], select")) {
        if (e.key !== "Escape" || t.hidden) {
          if ((e.key === "y" || e.key === "Y") && !document.querySelector("dialog[open]")) {
            if (t.hidden) {
              h();
            } else {
              g();
            }
          }
        } else {
          e.stopImmediatePropagation();
          g();
        }
      }
    },
    true,
  );
})();
let albumsDoc = {
  albums: [],
  moods: [],
  updated: "",
};
try {
  const e = localStorage.getItem(CLIENTS ? "mc-albums" : "mv-albums");
  if (e) {
    albumsDoc = {
      ...albumsDoc,
      ...JSON.parse(e),
    };
  }
} catch (e) {}
let albumOpen = null;
let moodOpen = null;
let queue = null;
const MOOD_OF = {
  aggressive: "hype",
  sad: "sad",
  happy: "happy",
  relaxed: "chill",
  party: "party",
};
const MOOD_WORDS = {
  hype: /hype|aggress|energ|angry|turn ?up|rage/,
  sad: /sad|melanch|heartbr|emotional|pain/,
  happy: /happy|uplift|joy|feel ?good/,
  chill: /chill|relax|calm|laid|mellow/,
  party: /party|club|dance|bounce/,
  dark: /dark|sinister|menac|grim/,
  love: /love|romant|sensual|smooth/,
};
const MOOD_COL = {
  hype: ["#ff3d5a", "#5a0716"],
  sad: ["#4d7bff", "#0a1238"],
  happy: ["#ffd23d", "#ff6a1a"],
  chill: ["#3dd6c6", "#082f36"],
  party: ["#ff3df0", "#3416ff"],
  dark: ["#7a4dff", "#05030c"],
  love: ["#ff6fa8", "#4a0a28"],
};
const hashN = (e) => {
  let t = 2166136261;
  for (const s of String(e)) {
    t ^= s.charCodeAt(0);
    t = Math.imul(t, 16777619);
  }
  return t >>> 0;
};
const colsFor = (e, t) =>
  MOOD_COL[t] ||
  (() => {
    const t = hashN(e) % 360;
    return [`hsl(${t} 85% 62%)`, `hsl(${(t + 40) % 360} 70% 14%)`];
  })();
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function moodsOf(e, t) {
  const s = noteOf(e) || {};
  const a = new Set(s.moodsOff || []);
  const n = new Set();
  for (const [e] of (t && t.an && t.an.moods) || []) {
    if (MOOD_OF[e]) {
      n.add(MOOD_OF[e]);
    }
  }
  for (const e of s.autoTags || []) {
    for (const [t, s] of Object.entries(MOOD_WORDS)) {
      if (s.test(e)) {
        n.add(t);
      }
    }
  }
  for (const e of s.moods || []) {
    n.add(e);
  }
  return [...n].filter((e) => !a.has(e));
}
function allMoods() {
  const e = new Map(Object.keys(MOOD_COL).map((e) => [e, 0]));
  for (const t of albumsDoc.moods || []) {
    if (!e.has(t)) {
      e.set(t, 0);
    }
  }
  for (const [t, s] of songs) {
    if (s.role === "artist") {
      for (const a of moodsOf(t, s)) {
        e.set(a, (e.get(a) || 0) + 1);
      }
    }
  }
  return [...e].sort((e, t) => t[1] - e[1]);
}
function allTags() {
  const e = new Map();
  for (const [t, s] of songs) {
    if (s.role === "artist" || s.role === "mix") {
      for (const s of (noteOf(t) || {}).tags || []) {
        e.set(s, (e.get(s) || 0) + 1);
      }
    }
  }
  return [...e].sort((e, t) => t[1] - e[1]);
}
function albumKeys(e) {
  const t = [];
  (e.keys || []).forEach((s, a) => {
    if (songs.has(s)) {
      t.push(s);
      return;
    }
    const n = (e.titles || [])[a];
    if (!n) {
      return;
    }
    const o = [...songs.keys()].find((e) => e.endsWith("|" + songKey(n)));
    if (o) {
      t.push(o);
    }
  });
  return [...new Set(t)];
}
const albumsOf = (e) => albumsDoc.albums.filter((t) => albumKeys(t).includes(e));
async function saveAlbums(e) {
  albumsDoc.updated = new Date().toISOString();
  for (const e of albumsDoc.albums) {
    e.titles = albumKeys(e).map((e) => songs.get(e).plate || songs.get(e).title);
  }
  notes.set("albums", albumsDoc);
  try {
    localStorage.setItem(CLIENTS ? "mc-albums" : "mv-albums", JSON.stringify(albumsDoc));
  } catch (e) {}
  if (ndb && uid) {
    try {
      await ndb
        .collection("data/users/" + uid)
        .doc("albums")
        .set(albumsDoc);
    } catch (e) {
      toast("Albums not saved: " + (e?.message || e?.code));
    }
  }
  drawTabs();
  if (e) {
    toast(e);
  }
}
// ====================================================================================================
// Albums and moods
// ====================================================================================================
function makeAlbum(e, t, s = {}) {
  const a = {
    id: newId(),
    title: e || "Untitled album",
    keys: [...new Set(t)],
    art: null,
    cover: {
      style: "gradient",
      seed: hashN(e) % 1000,
    },
    desc: "",
    created: new Date().toISOString().slice(0, 10),
    ...s,
  };
  albumsDoc.albums.unshift(a);
  saveAlbums(`Album “${a.title}” made with ${a.keys.length} song${a.keys.length === 1 ? "" : "s"}.`);
  draw();
  return a;
}
function addToAlbum(e, t) {
  const s = albumsDoc.albums.find((t) => t.id === e);
  if (!s) {
    return;
  }
  const a = new Set(albumKeys(s));
  const n = t.filter((e) => !a.has(e));
  s.keys = [...albumKeys(s), ...n];
  saveAlbums(
    n.length ? `Added ${n.length} song${n.length === 1 ? "" : "s"} to “${s.title}”.` : `Already in “${s.title}”.`,
  );
  draw();
}
function combineAlbums(e, t) {
  const s = albumsDoc.albums.find((t) => t.id === e);
  const a = albumsDoc.albums.find((e) => e.id === t);
  if (!s || !a || s === a) {
    return;
  }
  const n = JSON.stringify(albumsDoc.albums);
  a.keys = [...new Set([...albumKeys(a), ...albumKeys(s)])];
  albumsDoc.albums = albumsDoc.albums.filter((e) => e !== s);
  saveAlbums();
  draw();
  undoToast(`Combined “${s.title}” into “${a.title}”.`, () => {
    albumsDoc.albums = JSON.parse(n);
    saveAlbums();
    draw();
  });
}
function undoToast(e, t) {
  toast(e);
  const s = $("toast");
  if (!s) {
    return;
  }
  const a = Object.assign(document.createElement("button"), {
    className: "btn",
    type: "button",
    textContent: "Undo",
  });
  a.style.marginLeft = "10px";
  a.onclick = () => {
    t();
    s.hidden = true;
  };
  s.append(a);
}
function setMood(e, t, s = true) {
  if ((t = String(t).trim().toLowerCase())) {
    for (const a of e) {
      const e = noteOf(a) || {};
      const n = new Set(e.moods || []);
      const o = new Set(e.moodsOff || []);
      if (s) {
        n.add(t);
        o.delete(t);
      } else {
        n.delete(t);
        o.add(t);
      }
      writeNote(a, {
        moods: [...n],
        moodsOff: [...o],
      });
    }
    if (!!s && !MOOD_COL[t] && !(albumsDoc.moods || []).includes(t)) {
      albumsDoc.moods = [...(albumsDoc.moods || []), t];
      saveAlbums();
    }
    toast(s ? `${e.length > 1 ? e.length + " songs" : "Song"} marked “${t}”.` : `“${t}” removed.`);
    draw();
  }
}
function setTag(e, t, s = true) {
  if ((t = String(t).trim())) {
    for (const a of e) {
      const e = new Set((noteOf(a) || {}).tags || []);
      if (s) {
        e.add(t);
      } else {
        e.delete(t);
      }
      writeNote(a, {
        tags: [...e],
      });
    }
    toast(s ? `Tagged ${e.length > 1 ? e.length + " songs" : "it"} “${t}”.` : `Tag “${t}” removed.`);
    draw();
  }
}
function mergeTags(e, t) {
  const s = [...songs.keys()].filter((t) => ((noteOf(t) || {}).tags || []).includes(e));
  for (const a of s) {
    const s = new Set(noteOf(a).tags);
    s.delete(e);
    s.add(t);
    writeNote(a, {
      tags: [...s],
    });
  }
  toast(`“${e}” merged into “${t}” on ${s.length} song${s.length === 1 ? "" : "s"}.`);
  draw();
}
function askText(e, t = "") {
  return new Promise((s) => {
    let a = $("askdlg");
    if (!a) {
      a = Object.assign(document.createElement("dialog"), {
        id: "askdlg",
        className: "dlg",
      });
      a.innerHTML =
        '<form method="dialog" class="askf"><label><span id="askl"></span><input id="askv" type="text" autocomplete="off"></label><div class="nrow"><button class="btn primary" value="ok">OK</button><button class="btn" value="cancel" formnovalidate>Cancel</button></div></form>';
      document.body.append(a);
    }
    $("askl").textContent = e;
    $("askv").value = t;
    a.onclose = () => s(a.returnValue === "ok" && $("askv").value.trim() ? $("askv").value.trim() : null);
    a.returnValue = "";
    a.showModal();
    setTimeout(() => $("askv").focus(), 30);
  });
}
const artUrls = new Map();
const macArt = new Map();
const localArt = new Map();
let artFolderId = null;
let artIdx = null;
async function artFolder(e) {
  if (artFolderId) {
    return artFolderId;
  }
  const t = (await search(`parentId = '${D.vault.root}' and title = 'Artwork'`))[0];
  if (t) {
    return (artFolderId = t.id);
  }
  if (!e) {
    return null;
  }
  const s = await mcp.callTool(
    DRIVE,
    "create_file",
    {
      title: "Artwork",
      parentId: D.vault.root,
      contentMimeType: "application/vnd.google-apps.folder",
    },
    {
      cache: false,
    },
  );
  return (artFolderId = s.payload?.id);
}
async function loadMacArt() {
  if (!artIdx && mcp) {
    artIdx = "loading";
    try {
      const e = await search(`parentId = '${D.vault.index}' and title = 'art'`);
      const t = e.find((e) => /folder/.test(e.mimeType || "")) || e[0];
      if (t) {
        for (const e of await search(`parentId = '${t.id}'`)) {
          macArt.set(e.title, e.id);
        }
      }
      artIdx = "ok";
      fillArt();
    } catch (e) {
      artIdx = null;
    }
  }
}
const b64Blob = (e, t) => {
  const s = atob(e);
  const a = new Uint8Array(s.length);
  for (let e = 0; e < s.length; e++) {
    a[e] = s.charCodeAt(e);
  }
  return new Blob([a], {
    type: t,
  });
};
async function artUrl(e) {
  if (artUrls.has(e)) {
    return artUrls.get(e);
  }
  const t = (async () => {
    let t = null;
    try {
      t = await metaGet("art:" + e);
    } catch (e) {}
    if (!t) {
      const s = await mcp.callTool(
        DRIVE,
        "download_file_content",
        {
          fileId: e,
        },
        {
          cache: {
            staleTime: 86400000,
          },
        },
      );
      t = b64Blob(s.payload?.content || "", "image/jpeg");
      if (t.size) {
        metaPut("art:" + e, t).catch?.(() => {});
      }
    }
    return URL.createObjectURL(t);
  })();
  artUrls.set(e, t);
  t.catch(() => artUrls.delete(e));
  return t;
}
function songArt(e, t) {
  const s = noteOf(e) || {};
  if (s.art) {
    return {
      id: s.art,
    };
  }
  if (t) {
    let s = null;
    try {
      s = mainVersion(e, t);
    } catch (e) {}
    for (const e of [s, ...[...t.versions].reverse()].filter(Boolean)) {
      const t = anOf(e);
      if (t && t.art && macArt.has(t.art)) {
        return {
          id: macArt.get(t.art),
        };
      }
      if (localArt.has(normName(e.name))) {
        return {
          local: normName(e.name),
        };
      }
    }
  }
  for (const t of albumsOf(e)) {
    if (t.art) {
      return {
        id: t.art,
      };
    }
  }
  return null;
}
// ====================================================================================================
// Cover art
// ====================================================================================================
function artHTML(e, t, s, a, n = "") {
  const [o, i] = colsFor(t, s);
  const r = `--c1:${o};--c2:${i};background:radial-gradient(120% 120% at 20% 15%,${o},${i})`;
  const l = esc(
    (String(a || "")
      .replace(/^(lil\s*)?maj\s*[-x&]\s*/i, "")
      .match(/[A-Za-z0-9]/) || ["♪"])[0].toUpperCase(),
  );
  if (e && e.local) {
    return `<span class="art ${n}" style="${r}"><img alt="" src="${localArt.get(e.local)}"></span>`;
  } else {
    return `<span class="art ${n}" style="${r}"${e && e.id ? ` data-art="${esc(e.id)}"` : ""}>${e && e.id ? "" : `<b>${l}</b>`}</span>`;
  }
}
let artObs = null;
function fillArt() {
  if (mcp) {
    artObs =
      artObs ||
      new IntersectionObserver(
        (e) =>
          e.forEach(async (e) => {
            if (!e.isIntersecting) {
              return;
            }
            const t = e.target;
            artObs.unobserve(t);
            try {
              const e = await artUrl(t.dataset.art);
              if (!t.querySelector("img")) {
                t.insertAdjacentHTML("beforeend", `<img alt="" src="${e}">`);
              }
            } catch (e) {}
          }),
        {
          rootMargin: "300px",
        },
      );
    document.querySelectorAll(".art[data-art]:not([data-seen])").forEach((e) => {
      e.dataset.seen = 1;
      artObs.observe(e);
    });
  }
}
async function shrinkImage(e, t = 1200) {
  const s = await createImageBitmap(e);
  const a = Math.min(1, t / Math.max(s.width, s.height));
  const n = Object.assign(document.createElement("canvas"), {
    width: Math.round(s.width * a),
    height: Math.round(s.height * a),
  });
  n.getContext("2d").drawImage(s, 0, 0, n.width, n.height);
  return new Promise((e) => n.toBlob(e, "image/jpeg", 0.88));
}
async function uploadArt(e, t) {
  if (!mcp) {
    throw {
      message: "Sign in first.",
    };
  }
  const s = await artFolder(true);
  const a = new Uint8Array(await e.arrayBuffer());
  let n = "";
  for (let e = 0; e < a.length; e += 32768) {
    n += String.fromCharCode.apply(null, a.subarray(e, e + 32768));
  }
  const o = await mcp.callTool(
    DRIVE,
    "create_file",
    {
      title: t.replace(/[\\/:*?"<>|]/g, "-").slice(0, 90) + ".jpg",
      parentId: s,
      contentMimeType: "image/jpeg",
      disableConversionToGoogleType: true,
      base64Content: btoa(n),
    },
    {
      cache: false,
    },
  );
  const i = o.payload?.id;
  if (!i) {
    throw {
      message: "Drive didn’t return the file",
    };
  }
  artUrls.set(i, Promise.resolve(URL.createObjectURL(e)));
  metaPut("art:" + i, e).catch?.(() => {});
  return i;
}
async function setArt(e, t) {
  try {
    const s = e.song
      ? "Song - " + (songs.get(e.song).plate || songs.get(e.song).title)
      : "Album - " + albumsDoc.albums.find((t) => t.id === e.album).title;
    toast("Saving artwork to your Vault…");
    const a = await uploadArt(t, s);
    if (e.song) {
      await writeNote(e.song, {
        art: a,
      });
      toast("Artwork saved.");
    } else {
      albumsDoc.albums.find((t) => t.id === e.album).art = a;
      await saveAlbums("Album artwork saved.");
    }
    draw();
  } catch (e) {
    toast("Couldn’t save the artwork: " + (e?.message || e?.code || "error"));
  }
}
function id3Picture(e) {
  const t = new Uint8Array(e);
  if (t[0] !== 73 || t[1] !== 68 || t[2] !== 51) {
    return null;
  }
  const s = t[3];
  const a = ((t[6] & 127) << 21) | ((t[7] & 127) << 14) | ((t[8] & 127) << 7) | (t[9] & 127);
  let n = 10;
  while (n + 10 < Math.min(t.length, a + 10)) {
    const e = String.fromCharCode(t[n], t[n + 1], t[n + 2], t[n + 3]);
    if (!/^[A-Z0-9]{4}$/.test(e)) {
      break;
    }
    const a =
      s === 4
        ? ((t[n + 4] & 127) << 21) | ((t[n + 5] & 127) << 14) | ((t[n + 6] & 127) << 7) | (t[n + 7] & 127)
        : ((t[n + 4] << 24) | (t[n + 5] << 16) | (t[n + 6] << 8) | t[n + 7]) >>> 0;
    if (e === "APIC") {
      let e = n + 11;
      let s = "";
      while (t[e] && e < n + 10 + a) {
        s += String.fromCharCode(t[e++]);
      }
      e += 2;
      const o = t[n + 10];
      if (o === 1 || o === 2) {
        while (e + 1 < n + 10 + a && (t[e] || t[e + 1])) {
          e += 2;
        }
        e += 2;
      } else {
        while (t[e] && e < n + 10 + a) {
          e++;
        }
        e++;
      }
      return new Blob([t.slice(e, n + 10 + a)], {
        type: s || "image/jpeg",
      });
    }
    n += 10 + a;
  }
  return null;
}
async function noteArt(e, t) {
  const s = normName(e.name);
  if (!localArt.has(s) && t) {
    try {
      const a = id3Picture(await t.slice(0, 4000000).arrayBuffer());
      if (a && a.size > 1500) {
        localArt.set(s, URL.createObjectURL(a));
        if (nowV === e) {
          setSessionArt();
        }
        draw();
      }
    } catch (e) {}
  }
}
const SESS_ICON = () => {
  const e = new URL(".", location.href).href;
  return [
    {
      src: e + "icon-512.png",
      sizes: "512x512",
      type: "image/png",
    },
    {
      src: e + "icon-192.png",
      sizes: "192x192",
      type: "image/png",
    },
  ];
};
const artData = new Map();
async function blobToData(e) {
  if (artData.has(e)) {
    return artData.get(e);
  }
  try {
    const t = await (await fetch(e)).blob();
    const s = await new Promise((e, s) => {
      const a = new FileReader();
      a.onload = () => e(a.result);
      a.onerror = s;
      a.readAsDataURL(t);
    });
    artData.set(e, s);
    return s;
  } catch (e) {
    return null;
  }
}
function sessMeta(e, t) {
  if (!("mediaSession" in navigator) || !nowKey || !songs.has(nowKey)) {
    return;
  }
  const s = songs.get(nowKey);
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: s.plate || s.title,
      artist: window.MV_PROFILE?.artist || "Maj",
      album: (albumsOf(nowKey)[0] || {}).title || versionLabel(nowV ? nowV.name : ""),
      artwork: e
        ? [
            {
              src: e,
              sizes: "600x600",
              type: t || "image/jpeg",
            },
            ...SESS_ICON(),
          ]
        : SESS_ICON(),
    });
  } catch (e) {}
}
async function setSessionArt() {
  if (!("mediaSession" in navigator) || !nowKey || !songs.has(nowKey)) {
    return;
  }
  const e = nowKey;
  const t = songArt(e, songs.get(e));
  let s = null;
  sessMeta();
  try {
    s = t ? (t.local ? localArt.get(t.local) : await artUrl(t.id)) : null;
  } catch (e) {}
  if (s && s.startsWith("blob:")) {
    s = await blobToData(s);
  }
  if (e === nowKey && s) {
    sessMeta(s, s.startsWith("data:image/png") ? "image/png" : "image/jpeg");
  }
  sessPos();
}
function sessPos() {
  if (!("mediaSession" in navigator) || !navigator.mediaSession.setPositionState) {
    return;
  }
  const e = $("audio");
  if (!e.src || e.src.startsWith("data:")) {
    return;
  }
  const t = e.duration;
  if (isFinite(t) && !(t <= 0)) {
    try {
      navigator.mediaSession.setPositionState({
        duration: t,
        position: Math.min(Math.max(0, e.currentTime || 0), t),
        playbackRate: e.playbackRate > 0 ? e.playbackRate : 1,
      });
    } catch (e) {}
  }
}
function drawCover(e, t) {
  const s = e.getContext("2d");
  const a = e.width;
  const n = e.height;
  const o = (() => {
    let e = (t.seed || 1) * 9301 + 49297;
    return () => (e = (e * 9301 + 49297) % 233280) / 233280;
  })();
  const [i, r] = t.colors;
  s.fillStyle = r;
  s.fillRect(0, 0, a, n);
  if (t.style === "gradient" || t.style === "type") {
    for (let e = 0; e < 6; e++) {
      const t = o() * a;
      const r = o() * n;
      const l = a * (0.35 + o() * 0.5);
      const c = s.createRadialGradient(t, r, 0, t, r, l);
      c.addColorStop(0, e % 2 ? i : "rgba(255,255,255,.55)");
      c.addColorStop(1, "rgba(0,0,0,0)");
      s.globalAlpha = 0.55;
      s.fillStyle = c;
      s.fillRect(0, 0, a, n);
    }
    s.globalAlpha = 1;
  }
  if (t.style === "waveform") {
    const e =
      t.peaks ||
      Array.from(
        {
          length: 120,
        },
        () => 0.2 + o() * 0.8,
      );
    const r = 96;
    const l = (a * 0.8) / r;
    const c = a * 0.1;
    const d = n * 0.48;
    const u = s.createLinearGradient(0, d - n * 0.3, 0, d + n * 0.3);
    u.addColorStop(0, i);
    u.addColorStop(1, "#ffffff");
    s.fillStyle = u;
    for (let t = 0; t < r; t++) {
      const a = e[Math.floor((t * e.length) / r)] || 0.1;
      const o = Math.max(4, a * n * 0.5);
      s.fillRect(c + t * l + l * 0.15, d - o / 2, l * 0.7, o);
    }
  }
  const l = s.getImageData(0, 0, a, n);
  const c = l.data;
  for (let e = 0; e < c.length; e += 4) {
    const t = (o() - 0.5) * 22;
    c[e] += t;
    c[e + 1] += t;
    c[e + 2] += t;
  }
  s.putImageData(l, 0, 0);
  s.fillStyle = "#fff";
  s.textBaseline = "alphabetic";
  const d = String(t.title || "").trim() || "Untitled";
  if (t.style === "type") {
    const e = d.toUpperCase().split(/\s+/).slice(0, 4);
    let t = n * 0.18;
    for (const o of e) {
      let e = ((a * 0.9) / Math.max(3, o.length)) * 1.7;
      e = Math.min(e, n * 0.3);
      s.font = `800 ${e}px Unbounded, system-ui, sans-serif`;
      s.globalAlpha = 0.92;
      s.fillText(o, a * 0.06, t + e * 0.82);
      t += e * 0.92;
    }
    s.globalAlpha = 1;
  } else {
    let e = a * 0.085;
    for (s.font = `800 ${e}px Unbounded, system-ui, sans-serif`; s.measureText(d).width > a * 0.86 && e > a * 0.04; ) {
      e -= 2;
      s.font = `800 ${e}px Unbounded, system-ui, sans-serif`;
    }
    s.fillText(d, a * 0.07, n * 0.88);
  }
  if (t.sub) {
    s.font = `500 ${a * 0.032}px Geist, system-ui, sans-serif`;
    s.globalAlpha = 0.85;
    s.fillText(t.sub.toUpperCase(), a * 0.07, t.style === "type" ? n * 0.93 : n * 0.94);
    s.globalAlpha = 1;
  }
}
function openCover(e) {
  const t = !!e.song;
  const s = t ? null : albumsDoc.albums.find((t) => t.id === e.album);
  const a = t ? songs.get(e.song) : null;
  const n = t ? [e.song] : albumKeys(s);
  const o = n.flatMap((e) => moodsOf(e, songs.get(e)));
  const i = [...o.reduce((e, t) => e.set(t, (e.get(t) || 0) + 1), new Map())].sort((e, t) => t[1] - e[1])[0]?.[0] || "";
  const r = {
    style: (s && s.cover && s.cover.style) || "gradient",
    seed: (s && s.cover && s.cover.seed) || hashN(t ? a.title : s.title) % 1000,
    mood: i,
    title: t ? (a.plate || a.title).replace(/^(lil\s*)?maj\s*-\s*/i, "") : s.title,
    sub: t ? ARTIST : `${ARTIST} · ${n.length} songs`,
  };
  const l = $("coverdlg");
  const c = $("covercv");
  const d = () => {
    for (const e of n) {
      const t = mainVersion(e, songs.get(e));
      const s = t && wavesIdx.get(normName(t.name));
      if (s) {
        const e = atob(s);
        return Array.from(e, (e) => e.charCodeAt(0) / 255);
      }
    }
    return null;
  };
  const u = () => {
    c.width = c.height = 1000;
    drawCover(c, {
      ...r,
      colors: colsFor(r.title + r.seed, r.mood),
      peaks: r.style === "waveform" ? d() : null,
    });
  };
  l.querySelector("#cvtitle").value = r.title;
  l.querySelector("#cvsub").value = r.sub;
  l.querySelector("#cvmood").innerHTML = `<option value="">Colours from the name</option>${Object.keys(MOOD_COL)
    .map((e) => `<option value="${e}"${e === r.mood ? " selected" : ""}>${e}</option>`)
    .join("")}`;
  l.querySelectorAll("[data-cvs]").forEach((e) => e.setAttribute("aria-pressed", e.dataset.cvs === r.style));
  l.oninput = (e) => {
    r.title = l.querySelector("#cvtitle").value;
    r.sub = l.querySelector("#cvsub").value;
    r.mood = l.querySelector("#cvmood").value;
    u();
  };
  l.onclick = async (a) => {
    const o = a.target.closest("[data-cvs]");
    if (o) {
      r.style = o.dataset.cvs;
      l.querySelectorAll("[data-cvs]").forEach((e) => e.setAttribute("aria-pressed", e === o));
      u();
    }
    if (a.target.closest("#cvshuffle")) {
      r.seed = Math.floor(Math.random() * 1000);
      u();
    }
    if (a.target.closest("#cvsave")) {
      l.close();
      if (s) {
        s.cover = {
          style: r.style,
          seed: r.seed,
        };
      }
      c.toBlob((t) => setArt(e, t), "image/jpeg", 0.9);
    }
    if (a.target.closest("#cvupload")) {
      $("cvfile").click();
    }
    if (a.target.closest("#cvai")) {
      const s = a.target.closest("#cvai");
      s.disabled = true;
      try {
        const s = await aiCover(t ? e.song : n[0]);
        if (s) {
          const e = await createImageBitmap(s);
          c.width = c.height = 1000;
          c.getContext("2d").drawImage(e, 0, 0, 1000, 1000);
          toast("Like it? Press Save. Press Make with AI again for another take.");
        }
      } catch (e) {
        toast("Couldn’t make the cover: " + (e?.message || e));
      } finally {
        s.disabled = false;
      }
    }
    if (a.target.closest("#cvclose")) {
      l.close();
    }
  };
  $("cvfile").onchange = async () => {
    const t = $("cvfile").files[0];
    $("cvfile").value = "";
    if (t) {
      l.close();
      setArt(e, await shrinkImage(t));
    }
  };
  u();
  l.showModal();
}
function suggestAlbums() {
  const e = [...songs].filter(([, e]) => e.role === "artist");
  const t = [];
  const s = new Set(albumsDoc.albums.map((e) => albumKeys(e).sort().join("|")));
  const a = (e, a, n, o) => {
    if ((n = [...new Set(n)]).length < 4) {
      return;
    }
    const i = n.slice().sort().join("|");
    if (s.has(i)) {
      return;
    }
    const r = new Set(n);
    if (
      !t.some((t) => t.keys.filter((e) => r.has(e)).length >= Math.min(t.keys.length, n.length) * 0.6 || t.title === e)
    ) {
      s.add(i);
      t.push({
        title: e,
        why: a,
        keys: n,
        mood: o,
      });
    }
  };
  const n = new Map();
  for (const [t, s] of e) {
    for (const e of moodsOf(t, s)) {
      for (const a of (s.styles || []).slice(0, 1)) {
        const s = e + "|" + a;
        if (!n.has(s)) {
          n.set(s, []);
        }
        n.get(s).push(t);
      }
    }
  }
  [...n]
    .sort((e, t) => t[1].length - e[1].length)
    .slice(0, 4)
    .forEach(([e, t]) => {
      const [s, n] = e.split("|");
      a(`${s[0].toUpperCase() + s.slice(1)} ${n}`, `${t.length} songs that feel ${s} and sound like ${n}`, t, s);
    });
  const o = e.map(([e, t]) => [e, embOf(t.an)]).filter((e) => e[1]);
  if (o.length >= 12) {
    const e = Math.min(6, Math.floor(o.length / 6));
    let t = o
      .filter((t, s) => s % Math.floor(o.length / e) == 0)
      .slice(0, e)
      .map((e) => Float32Array.from(e[1]));
    let s = [];
    for (let e = 0; e < 8; e++) {
      s = o.map(([, e]) => {
        let s = 0;
        let a = -2;
        t.forEach((t, n) => {
          let o = 0;
          for (let s = 0; s < t.length; s++) {
            o += t[s] * e[s];
          }
          if (o > a) {
            a = o;
            s = n;
          }
        });
        return s;
      });
      t = t.map((e, t) => {
        const a = new Float32Array(e.length);
        let n = 0;
        o.forEach(([, e], o) => {
          if (s[o] === t) {
            n++;
            for (let t = 0; t < a.length; t++) {
              a[t] += e[t];
            }
          }
        });
        const i = Math.hypot(...a) || 1;
        if (n) {
          return a.map((e) => e / i);
        } else {
          return e;
        }
      });
    }
    t.forEach((e, t) => {
      const n = o.filter((e, a) => s[a] === t).map((e) => e[0]);
      const i = topOf(n.flatMap((e) => (songs.get(e).styles || []).slice(0, 1)));
      const r = topOf(n.flatMap((e) => moodsOf(e, songs.get(e))));
      a(
        `${r ? r[0].toUpperCase() + r.slice(1) + " " : ""}${i || "sound"} set`,
        `${n.length} songs that sound alike`,
        n,
        r,
      );
    });
  }
  const i = new Map();
  for (const [t, s] of e) {
    for (const e of people(s)) {
      const s = e.replace(/ \(prod\)$/, "");
      if (!i.has(s)) {
        i.set(s, []);
      }
      i.get(s).push(t);
    }
  }
  [...i]
    .sort((e, t) => t[1].length - e[1].length)
    .slice(0, 3)
    .forEach(([e, t]) => a(`With ${e}`, `${t.length} songs with ${e}`, t));
  const r = new Map();
  for (const [t, s] of e) {
    if (s.bpm) {
      const e = s.bpm >= 135 && s.bpm <= 165 ? "140s" : s.bpm < 100 ? "slow" : s.bpm >= 165 ? "fast" : null;
      const a = (s.styles || [])[0];
      if (e && a) {
        const s = e + "|" + a;
        if (!r.has(s)) {
          r.set(s, []);
        }
        r.get(s).push(t);
      }
    }
  }
  [...r]
    .sort((e, t) => t[1].length - e[1].length)
    .slice(0, 2)
    .forEach(([e, t]) => {
      const [s, n] = e.split("|");
      a(
        `${s === "140s" ? "140s" : s[0].toUpperCase() + s.slice(1)} ${n}`,
        `${t.length} ${n} songs at ${s === "140s" ? "135–165" : s === "slow" ? "under 100" : "165+"} BPM`,
        t,
      );
    });
  const l = new Map();
  for (const [t, s] of e) {
    const e = s.first || "";
    if (!e) {
      continue;
    }
    const a = +e.slice(0, 4);
    const n = +e.slice(5, 7);
    const o = `${n >= 6 && n <= 8 ? "Summer" : n >= 9 && n <= 11 ? "Fall" : n === 12 || n <= 2 ? "Winter" : "Spring"} ${n === 12 ? a + 1 : a}`;
    if (!l.has(o)) {
      l.set(o, []);
    }
    l.get(o).push(t);
  }
  [...l]
    .sort((e, t) => t[1].length - e[1].length)
    .slice(0, 2)
    .forEach(([e, t]) => a(e, `${t.length} songs first made in ${e}`, t));
  return t.slice(0, 10);
}
(() => {
  const e = $("audio");
  let t = 0;
  for (const t of ["loadedmetadata", "durationchange", "ratechange", "seeked", "play", "pause"]) {
    e.addEventListener(t, sessPos);
  }
  e.addEventListener("timeupdate", () => {
    const e = Date.now();
    if (e - t > 5000) {
      t = e;
      sessPos();
    }
  });
})();
const topOf = (e) =>
  [...e.reduce((e, t) => e.set(t, (e.get(t) || 0) + 1), new Map())].sort((e, t) => t[1] - e[1])[0]?.[0] || "";
function albumFits(e, t) {
  const s = embOf(t.an);
  if (s) {
    return albumsDoc.albums
      .filter((t) => !albumKeys(t).includes(e))
      .map((e) => {
        const t = albumKeys(e)
          .map((e) => embOf(songs.get(e).an))
          .filter(Boolean);
        if (t.length < 2) {
          return null;
        }
        let a = 0;
        for (const e of t) {
          let t = 0;
          for (let a = 0; a < e.length; a++) {
            t += e[a] * s[a];
          }
          a += t;
        }
        return [e, a / t.length];
      })
      .filter((e) => e && e[1] > 0.72)
      .sort((e, t) => t[1] - e[1])
      .slice(0, 2)
      .map((e) => e[0]);
  } else {
    return [];
  }
}
const durOf = (e) =>
  e.reduce((e, t) => {
    const s = songs.get(t);
    let a = null;
    try {
      a = mainVersion(t, s);
    } catch (e) {}
    const n = anOf(a);
    return e + ((n && n.fmt && n.fmt.seconds) || 0);
  }, 0);
const fmtDur = (e) => (e ? (e >= 3600 ? Math.floor(e / 3600) + " h " : "") + Math.round((e % 3600) / 60) + " min" : "");
function mosaic(e) {
  const t = e
    .map((e) => [e, songArt(e, songs.get(e))])
    .filter((e) => e[1])
    .slice(0, 4);
  if (t.length >= 4) {
    return `<span class="art mos">${t.map(([e, t]) => artHTML(t, e, "", "", "q")).join("")}</span>`;
  } else {
    return null;
  }
}
function albumCard(e) {
  const t = albumKeys(e);
  const s = topOf(t.flatMap((e) => moodsOf(e, songs.get(e))));
  const a = e.art
    ? artHTML(
        {
          id: e.art,
        },
        e.title,
        s,
        e.title,
        "big",
      )
    : mosaic(t) || artHTML(null, e.title + (e.cover ? e.cover.seed : ""), s, e.title, "big");
  return `<div class="acard" draggable="true" data-album="${esc(e.id)}" tabindex="0" role="button" aria-label="Open ${esc(e.title)}">${a}<b>${esc(e.title)}</b><span>${t.length} song${t.length === 1 ? "" : "s"}${durOf(t) ? " · " + fmtDur(durOf(t)) : ""}</span></div>`;
}
function albumsPage() {
  if (albumOpen) {
    const e = albumsDoc.albums.find((e) => e.id === albumOpen);
    if (e) {
      return albumPage(e);
    }
    albumOpen = null;
  }
  if (moodOpen) {
    return moodPage(moodOpen);
  }
  if (tagOpen) {
    return tagPage(tagOpen);
  }
  const e = suggestAlbums();
  const t = allMoods();
  const s = allTags();
  sugCache = e;
  return `<div class="albums">\n    <div class="ahead"><h2>Albums</h2><span class="note">Groupings only: a song can be in any number of albums, nothing moves. Drag songs onto an album, or an album onto another to combine.</span><button class="btn primary" type="button" data-newalbum>New album</button></div>\n    <div class="agrid">${albumsDoc.albums.map(albumCard).join("") || '<p class="note" style="grid-column:1/-1">No albums yet. Make one, take a suggestion below, or tap Select in My songs and pick “Add to album”. On a computer you can drag songs onto an album.</p>'}</div>\n    ${e.length ? `<h3>Suggested from your songs</h3><div class="sgrid">${e.map((e, t) => `<div class="scard">${mosaic(e.keys) || artHTML(null, e.title, e.mood, e.title, "mid")}<div><b>${esc(e.title)}</b><span class="note">${esc(e.why)}</span><div class="nrow"><button class="btn" type="button" data-sugmake="${t}">Make album</button><button class="btn" type="button" data-sugplay="${t}">Play</button></div></div></div>`).join("")}</div>` : ""}\n    <h3>Moods</h3><div class="mgrid">${t.map(([e, t]) => `<button class="mcard" type="button" data-mood="${esc(e)}" data-dropmood="${esc(e)}" style="background:linear-gradient(135deg,${colsFor(e, e)[0]},${colsFor(e, e)[1]})"><b>${esc(e)}</b><span>${t} song${t === 1 ? "" : "s"}</span></button>`).join("")}<button class="mcard add" type="button" data-newmood>+ New mood</button></div>\n    <h3>Tags</h3><p class="note">Drag a tag onto another to merge them. Tap one to see its songs.</p><div class="tgrid">${s.map(([e, t]) => `<button class="chip tchip" type="button" draggable="true" data-tag="${esc(e)}" data-droptag="${esc(e)}">${esc(e)} <small>${t}</small></button>`).join("") || '<span class="note">Tags you add to songs show here.</span>'}</div>\n  </div>`;
}
function trackList(e, t) {
  return `<ol class="tracks"${t ? ` data-tracks="${esc(t)}"` : ""}>${e
    .map((e, s) => {
      const a = songs.get(e);
      return `<li class="atrk${nowKey === e ? " playing" : ""}" draggable="${!!t}" data-tk="${esc(e)}"><span class="tn">${s + 1}</span>${artHTML(songArt(e, a), e, moodsOf(e, a)[0], a.plate || a.title, "sm")}<button class="tt" type="button" data-tplay="${esc(e)}">${esc(a.plate || a.title)}<small>${[a.bpm ? a.bpm + " BPM" : "", a.keyA ? keyShort(a.keyA) : "", moodsOf(e, a).slice(0, 2).join(" · ")].filter(Boolean).join(" · ")}</small></button>${t ? `<span class="tmv"><button class="ib" type="button" data-tup="${s}" aria-label="Move up" title="Move up">↑</button><button class="ib" type="button" data-tdn="${s}" aria-label="Move down" title="Move down">↓</button><button class="ib" type="button" data-trm="${esc(e)}" aria-label="Remove from album" title="Remove from album">✕</button></span>` : ""}</li>`;
    })
    .join("")}</ol>`;
}
function albumPage(e) {
  const t = albumKeys(e);
  const s = topOf(t.flatMap((e) => moodsOf(e, songs.get(e))));
  const a = t.map((e) => songs.get(e).bpm).filter(Boolean);
  const n = (() => {
    const e = t.map((e) => embOf(songs.get(e).an)).filter(Boolean);
    if (e.length < 2) {
      return [];
    }
    const s = new Float32Array(e[0].length);
    e.forEach((e) => e.forEach((e, t) => (s[t] += e)));
    return [...songs]
      .filter(([e, s]) => s.role === "artist" && !t.includes(e) && s.an)
      .map(([t, a]) => {
        const n = embOf(a.an);
        if (!n) {
          return null;
        }
        let o = 0;
        for (let e = 0; e < n.length; e++) {
          o += n[e] * s[e];
        }
        return [t, o / e.length];
      })
      .filter(Boolean)
      .sort((e, t) => t[1] - e[1])
      .slice(0, 5);
  })();
  return `<div class="albums apage" data-albumdrop="${esc(e.id)}">\n    <button class="btn" type="button" data-aback>← Albums</button>\n    <div class="ahero"><div class="aart" data-artdrop="album:${esc(e.id)}" title="Drop an image here">${
    e.art
      ? artHTML(
          {
            id: e.art,
          },
          e.title,
          s,
          e.title,
          "hero",
        )
      : mosaic(t)
        ? mosaic(t).replace("art mos", "art mos hero")
        : artHTML(null, e.title + (e.cover ? e.cover.seed : ""), s, e.title, "hero")
  }</div>\n      <div class="ainfo"><input class="atitle" type="text" value="${esc(e.title)}" data-atitle="${esc(e.id)}" aria-label="Album name"><textarea class="adesc" data-adesc="${esc(e.id)}" placeholder="What this album is about (only you see this)" rows="2">${esc(e.desc || "")}</textarea>\n        <p class="note">${t.length} song${t.length === 1 ? "" : "s"}${durOf(t) ? " · " + fmtDur(durOf(t)) : ""}${a.length ? " · " + Math.min(...a) + "–" + Math.max(...a) + " BPM" : ""}${s ? " · mostly " + esc(s) : ""}</p>\n        <div class="nrow"><button class="btn primary" type="button" data-aplay="${esc(e.id)}">▶ Play</button><button class="btn" type="button" data-ashuf="${esc(e.id)}">Shuffle</button><button class="btn" type="button" data-acover="${esc(e.id)}">Make a cover</button><button class="btn" type="button" data-aupload="${esc(e.id)}">Upload artwork</button><button class="btn" type="button" data-adel="${esc(e.id)}">Delete album</button></div>\n        <label class="aadd">Add a song<input type="text" list="songlist" data-aadd="${esc(e.id)}" placeholder="Type a song name"></label><datalist id="songlist">${[
    ...songs,
  ]
    .filter(([e, s]) => s.role === "artist" && !t.includes(e))
    .slice(0, 800)
    .map(([, e]) => `<option value="${esc(e.plate || e.title)}">`)
    .join(
      "",
    )}</datalist>\n      </div></div>\n    ${trackList(t, e.id)}\n    ${n.length ? `<h3>Sounds like it belongs here</h3><div class="sim">${n.map(([e]) => `<div class="row"><span>${esc(songs.get(e).plate || songs.get(e).title)}</span><button class="btn" type="button" data-afit="${esc(e)}">Add</button></div>`).join("")}</div>` : ""}\n  </div>`;
}
function moodPage(e) {
  const t = [...songs].filter(([t, s]) => s.role === "artist" && moodsOf(t, s).includes(e)).map(([e]) => e);
  return `<div class="albums apage"><button class="btn" type="button" data-aback>← Albums</button>\n    <div class="ahero"><div class="aart">${mosaic(t) ? mosaic(t).replace("art mos", "art mos hero") : artHTML(null, e, e, e, "hero")}</div><div class="ainfo"><h2>${esc(e)}</h2><p class="note">${t.length} songs. Your Mac’s sound analysis, tags and your own picks; take a song out from its detail.</p>\n      <div class="nrow"><button class="btn primary" type="button" data-mplay="${esc(e)}">▶ Play</button><button class="btn" type="button" data-msave="${esc(e)}">Save as album</button></div></div></div>\n    ${trackList(t, null)}</div>`;
}
function playKeys(e, t) {
  e = [...e];
  if (t) {
    for (let t = e.length - 1; t > 0; t--) {
      const s = Math.floor(Math.random() * (t + 1));
      [e[t], e[s]] = [e[s], e[t]];
    }
  }
  queueTag = null;
  queue = e.filter((e) => {
    const t = songs.get(e);
    try {
      return t && mainVersion(e, t);
    } catch (e) {
      return false;
    }
  });
  if (!queue.length) {
    toast("Nothing playable in it yet.");
    return;
  }
  const s = queue[0];
  const a = songs.get(s);
  unlockAudio();
  play(mainVersion(s, a), 0, s);
}
let tagOpen = null;
let queueTag = null;
function tagVersion(e, t) {
  const s = songs.get(e);
  const a = t && noteOf(e)?.tagVer?.[t];
  return (a && s?.versions.find((e) => normName(e.name) === a && playable(e))) || mainVersion(e, s);
}
const songsWithTag = (e) => [...songs].filter(([t]) => ((noteOf(t) || {}).tags || []).includes(e)).map(([e]) => e);
const camN = (e) => (e ? [parseInt(e), e.slice(-1)] : null);
function keyFit(e, t) {
  if (!e || !t) {
    return 0;
  }
  const [s, a] = camN(e);
  const [n, o] = camN(t);
  const i = Math.min((s - n + 12) % 12, (n - s + 12) % 12);
  if (i === 0 && a === o) {
    return 1;
  } else if ((i === 1 && a === o) || (i === 0 && a !== o)) {
    return 0.75;
  } else if (i === 2 && a === o) {
    return 0.35;
  } else {
    return 0;
  }
}
// ====================================================================================================
// Tempo, key and beat analysis
// ====================================================================================================
function bpmFit(e, t) {
  if (!e || !t) {
    return 0;
  }
  const s = Math.min(...[t, t * 2, t / 2].map((t) => Math.abs(e - t) / t));
  if (s <= 0.02) {
    return 1;
  } else {
    return Math.max(0, 1 - (s - 0.02) / 0.06);
  }
}
function verFeel(e, t) {
  const s = anOf(t);
  if (s?.bpm?.bpm && s?.key?.camelot) {
    return {
      bpm: s.bpm.bpm,
      cam: s.key.camelot,
      tonic: s.key.tonic,
      mode: s.key.mode,
      measured: true,
    };
  }
  if (!e.bpm || !e.keyA) {
    return null;
  }
  const a = speedInfo(t.name);
  if (!a) {
    return {
      bpm: e.bpm,
      cam: e.keyA.camelot,
      tonic: e.keyA.tonic,
      mode: e.keyA.mode,
    };
  }
  const n = a.mult ? Math.log2(a.mult) * 12 : (a.semi || 0) + (a.cents || 0) / 100;
  const o = Math.round(n);
  if (Math.abs(n - o) > 0.3) {
    return null;
  }
  const i = (((e.keyA.tonic + o) % 12) + 12) % 12;
  return {
    bpm: Math.round(e.bpm * Math.pow(2, n / 12)),
    cam: CAMELOT(i, e.keyA.mode),
    tonic: i,
    mode: e.keyA.mode,
    shifted: n,
  };
}
function tagSuggest(e) {
  const t = songsWithTag(e);
  const s = new Set(t);
  const a = t
    .map((e) => {
      const t = songs.get(e);
      let s = null;
      try {
        s = mainVersion(e, t);
      } catch (e) {}
      if (t && s) {
        return {
          k: e,
          f: verFeel(t, s),
          e: embOf(t.an),
          md: new Set(moodsOf(e, t)),
        };
      } else {
        return null;
      }
    })
    .filter((e) => e && e.f);
  if (!a.length) {
    return {
      prof: 0,
      need: t.length,
      picks: [],
    };
  }
  const n = [];
  for (const [e, t] of songs) {
    if (s.has(e) || t.role !== "artist") {
      continue;
    }
    const o = embOf(t.an);
    const i = new Set(moodsOf(e, t));
    let r = null;
    for (const s of t.versions) {
      if (!playable(s)) {
        continue;
      }
      const n = verFeel(t, s);
      if (!n) {
        continue;
      }
      const l = a
        .map((e) => {
          let t = keyFit(n.cam, e.f.cam) * 0.55 + bpmFit(n.bpm, e.f.bpm) * 0.45;
          if (o && e.e) {
            let s = 0;
            for (let t = 0; t < o.length; t++) {
              s += o[t] * e.e[t];
            }
            t += Math.max(0, s - 0.5) * 0.15 * 2;
          }
          if ([...i].some((t) => e.md.has(t))) {
            t += 0.05;
          }
          return t;
        })
        .sort((e, t) => t - e);
      const c = l.slice(0, Math.max(1, Math.ceil(l.length / 3)));
      const d = c.reduce((e, t) => e + t, 0) / c.length;
      if (!r || d > r.score + 0.02 || (Math.abs(d - r.score) <= 0.02 && !speedInfo(s.name) && speedInfo(r.v.name))) {
        r = {
          k: e,
          v: s,
          f: n,
          score: d,
        };
      }
    }
    if (r && r.score >= 0.68) {
      n.push(r);
    }
  }
  n.sort((e, t) => t.score - e.score);
  return {
    prof: a.length,
    need: t.length - a.length,
    picks: n.slice(0, 10),
  };
}
function tagPage(e) {
  const t = songsWithTag(e);
  const s = tagSuggest(e);
  return `<div class="albums apage"><button class="btn" type="button" data-aback>← Albums</button>\n    <div class="ahero"><div class="aart">${mosaic(t) ? mosaic(t).replace("art mos", "art mos hero") : artHTML(null, e, "", "#", "hero")}</div><div class="ainfo"><h2>#${esc(e)}</h2><p class="note">${t.length} song${t.length === 1 ? "" : "s"}${s.prof ? " · " + [...new Set(t.map((e) => songs.get(e).keyA && keyShort(songs.get(e).keyA)).filter(Boolean))].slice(0, 4).join(", ") : ""}</p>\n      <div class="nrow"><button class="btn primary" type="button" data-tplayall="${esc(e)}">▶ Play</button><button class="btn" type="button" data-tsave="${esc(e)}">Save as album</button></div></div></div>\n    ${trackList(t, null)}\n    <h3>Fits this tag</h3>\n    ${
    s.picks.length
      ? `<p class="note">Picked by key (including neighbouring keys), tempo (including half and double time) and sound. A sped-up or slowed version is suggested when it lands in the right key.</p>\n      <div class="tsug">${s.picks
          .map((t) => {
            const s = songs.get(t.k);
            return `<div class="tsr">${artHTML(songArt(t.k, s), t.k, moodsOf(t.k, s)[0], s.plate || s.title, "sm")}<div class="tsi"><b>${esc(s.plate || s.title)}</b><span class="note">${((
              e,
            ) => {
              const t = speedInfo(e.v.name);
              return `${keyShort({
                tonic: e.f.tonic,
                mode: e.f.mode,
              })} · ${e.f.bpm} BPM${t ? ` · ${esc(t.label.split(" · ")[0])} version` : ""}`;
            })(
              t,
            )} · ${Math.round(t.score * 100)}% fit</span></div><button class="ib" type="button" data-tsplay="${esc(t.k)}" data-tsv="${esc(vid(t.v))}" aria-label="Play">${ICON.play}</button><button class="btn" type="button" data-tsadd="${esc(t.k)}" data-tstag="${esc(e)}" data-tsv="${esc(vid(t.v))}">＋ Add</button></div>`;
          })
          .join(
            "",
          )}</div>\n      <div class="nrow"><button class="btn" type="button" data-tsall="${esc(e)}">Add all ${s.picks.length}</button></div>`
      : `<p class="note">${s.prof ? "Nothing else fits closely enough yet. As more songs get a tempo and key, suggestions show up here." : "Suggestions start once these songs have a tempo and key. They’re being worked out in the background."}</p>`
  }\n  </div>`;
}
let sugCache = [];
async function albumsClick(e) {
  const t = (t) => e.target.closest(t);
  let s;
  if (t("[data-newalbum]")) {
    const e = await askText("Album name");
    if (e) {
      const t = makeAlbum(e.trim(), [...picks]);
      albumOpen = t.id;
      draw();
    }
    return true;
  }
  if ((s = t("[data-album]")) && !t("button")) {
    albumOpen = s.dataset.album;
    moodOpen = null;
    draw();
    scrollTo(0, 0);
    return true;
  }
  if (t("[data-aback]")) {
    albumOpen = moodOpen = tagOpen = null;
    draw();
    return true;
  }
  if ((s = t("[data-sugmake]"))) {
    const e = sugCache[+s.dataset.sugmake];
    if (e) {
      const t = makeAlbum(e.title, e.keys);
      albumOpen = t.id;
      draw();
    }
    return true;
  }
  if ((s = t("[data-sugplay]"))) {
    const e = sugCache[+s.dataset.sugplay];
    if (e) {
      playKeys(e.keys);
    }
    return true;
  }
  if ((s = t("[data-mood]")) && !t("[data-newmood]")) {
    moodOpen = s.dataset.mood;
    albumOpen = null;
    draw();
    scrollTo(0, 0);
    return true;
  }
  if (t("[data-newmood]")) {
    const e = await askText("New mood (for example: late night, angry, summer)");
    if (e) {
      albumsDoc.moods = [...new Set([...(albumsDoc.moods || []), e.trim().toLowerCase()])];
      saveAlbums("Mood added. Drag songs onto it, or add it from a song.");
      draw();
    }
    return true;
  }
  if ((s = t("[data-tag]"))) {
    tagOpen = s.dataset.tag;
    albumOpen = moodOpen = null;
    draw();
    scrollTo(0, 0);
    return true;
  }
  if ((s = t("[data-tplayall]"))) {
    const e = s.dataset.tplayall;
    playKeys(songsWithTag(e));
    queueTag = e;
    if (queue?.length) {
      const t = queue[0];
      play(tagVersion(t, e), 0, t);
    }
    return true;
  }
  if ((s = t("[data-tsave]"))) {
    const e = makeAlbum(s.dataset.tsave, songsWithTag(s.dataset.tsave));
    tagOpen = null;
    albumOpen = e.id;
    draw();
    return true;
  }
  if ((s = t("[data-tsplay]"))) {
    const e = songs.get(s.dataset.tsplay);
    const t = e?.versions.find((e) => vid(e) === s.dataset.tsv);
    if (t) {
      unlockAudio();
      play(t, 0, s.dataset.tsplay);
    }
    return true;
  }
  const a = async (e, t, s) => {
    setTag([e], t);
    const a = songs.get(e);
    const n = a?.versions.find((e) => vid(e) === s);
    if (n && speedInfo(n.name)) {
      const s = {
        ...(noteOf(e)?.tagVer || {}),
      };
      s[t] = normName(n.name);
      await writeNote(e, {
        tagVer: s,
      });
    }
  };
  if ((s = t("[data-tsadd]"))) {
    await a(s.dataset.tsadd, s.dataset.tstag, s.dataset.tsv);
    draw();
    return true;
  }
  if ((s = t("[data-tsall]"))) {
    const e = s.dataset.tsall;
    for (const t of tagSuggest(e).picks) {
      await a(t.k, e, vid(t.v));
    }
    toast("Added to #" + e + ".");
    draw();
    return true;
  }
  if ((s = t("[data-aplay]"))) {
    playKeys(albumKeys(albumsDoc.albums.find((e) => e.id === s.dataset.aplay)));
    return true;
  }
  if ((s = t("[data-ashuf]"))) {
    playKeys(albumKeys(albumsDoc.albums.find((e) => e.id === s.dataset.ashuf)), true);
    return true;
  }
  if ((s = t("[data-mplay]"))) {
    playKeys(
      [...songs].filter(([e, t]) => t.role === "artist" && moodsOf(e, t).includes(s.dataset.mplay)).map(([e]) => e),
    );
    return true;
  }
  if ((s = t("[data-msave]"))) {
    const e = s.dataset.msave;
    const t = makeAlbum(
      e[0].toUpperCase() + e.slice(1),
      [...songs].filter(([t, s]) => s.role === "artist" && moodsOf(t, s).includes(e)).map(([e]) => e),
    );
    albumOpen = t.id;
    moodOpen = null;
    draw();
    return true;
  }
  if ((s = t("[data-acover]"))) {
    openCover({
      album: s.dataset.acover,
    });
    return true;
  }
  if ((s = t("[data-aupload]"))) {
    $("cvfile").onchange = async () => {
      const e = $("cvfile").files[0];
      $("cvfile").value = "";
      if (e) {
        setArt(
          {
            album: s.dataset.aupload,
          },
          await shrinkImage(e),
        );
      }
    };
    $("cvfile").click();
    return true;
  }
  if ((s = t("[data-adel]"))) {
    const e = albumsDoc.albums.find((e) => e.id === s.dataset.adel);
    const t = JSON.stringify(albumsDoc.albums);
    albumsDoc.albums = albumsDoc.albums.filter((t) => t !== e);
    albumOpen = null;
    saveAlbums();
    draw();
    undoToast(`Deleted “${e.title}”. The songs are untouched.`, () => {
      albumsDoc.albums = JSON.parse(t);
      saveAlbums();
      draw();
    });
    return true;
  }
  if ((s = t("[data-tplay]"))) {
    s.closest("[data-tracks]");
    const e = [...s.closest("ol").querySelectorAll("[data-tk]")].map((e) => e.dataset.tk);
    queue = e;
    queueTag = tagOpen;
    const t = s.dataset.tplay;
    unlockAudio();
    play(tagOpen ? tagVersion(t, tagOpen) : mainVersion(t, songs.get(t)), 0, t);
    return true;
  }
  const n = albumsDoc.albums.find((e) => e.id === albumOpen);
  if (n && (s = t("[data-trm]"))) {
    const e = s.dataset.trm;
    n.keys = albumKeys(n).filter((t) => t !== e);
    saveAlbums();
    draw();
    undoToast("Removed from the album.", () => {
      n.keys.push(e);
      saveAlbums();
      draw();
    });
    return true;
  }
  if (n && (s = t("[data-tup], [data-tdn]"))) {
    const e = albumKeys(n);
    const t = +(s.dataset.tup ?? s.dataset.tdn);
    const a = s.dataset.tup != null ? t - 1 : t + 1;
    if (!(a < 0) && !(a >= e.length)) {
      [e[t], e[a]] = [e[a], e[t]];
      n.keys = e;
      saveAlbums();
      draw();
    }
    return true;
  }
  return !!n && !!(s = t("[data-afit]")) && (addToAlbum(n.id, [s.dataset.afit]), true);
}
const picks = new Set();
function updPicks() {
  const e = $("stray");
  if (e) {
    e.hidden = picks.size === 0;
    $("stcount").textContent = `${picks.size} song${picks.size === 1 ? "" : "s"} selected`;
    $("stalb").innerHTML =
      `<option value="">Add to album…</option><option value="__new">+ New album</option>${albumsDoc.albums.map((e) => `<option value="${esc(e.id)}">${esc(e.title)}</option>`).join("")}`;
    $("stmood").innerHTML = `<option value="">Mood…</option>${allMoods()
      .map(([e]) => `<option value="${esc(e)}">${esc(e)}</option>`)
      .join("")}<option value="__new">+ New mood</option>`;
    document.querySelectorAll("#out .song").forEach((e) => {
      e.classList.toggle("picked", picks.has(e.dataset.k));
      const t = e.querySelector(".spick");
      if (t) {
        t.checked = picks.has(e.dataset.k);
      }
    });
  }
}
function dragKeys(e) {
  if (picks.has(e) && picks.size > 1) {
    return [...picks];
  } else {
    return [e];
  }
}
function showDrop(e) {
  const t = $("dropdock");
  if (t) {
    if (e) {
      t.innerHTML = `<span class="note">Drop on</span>${albumsDoc.albums
        .slice(0, 6)
        .map((e) => `<span class="dz" data-dzalbum="${esc(e.id)}">💿 ${esc(e.title)}</span>`)
        .join("")}<span class="dz new" data-dzalbum="__new">+ New album</span>${allMoods()
        .slice(0, 7)
        .map(([e]) => `<span class="dz mood" data-dzmood="${esc(e)}" style="--c:${colsFor(e, e)[0]}">${esc(e)}</span>`)
        .join("")}${allTags()
        .slice(0, 5)
        .map(([e]) => `<span class="dz tag" data-dztag="${esc(e)}"># ${esc(e)}</span>`)
        .join("")}<span class="dz new" data-dztag="__new">+ Tag</span>`;
    }
    t.hidden = !e;
  }
}
async function dropSongs(e, t) {
  if (e.dataset.dzalbum || e.dataset.album || e.dataset.albumdrop) {
    const s = e.dataset.dzalbum || e.dataset.album || e.dataset.albumdrop;
    if (s === "__new") {
      const e = await askText("Album name");
      if (e) {
        makeAlbum(e.trim(), t);
      }
      draw();
    } else {
      addToAlbum(s, t);
    }
  } else {
    if (e.dataset.dzmood || e.dataset.dropmood) {
      return setMood(t, e.dataset.dzmood || e.dataset.dropmood);
    }
    if (e.dataset.dztag || e.dataset.droptag) {
      let s = e.dataset.dztag || e.dataset.droptag;
      if (s === "__new") {
        s = await askText("Tag");
      }
      if (s) {
        setTag(t, s);
      }
    }
  }
}
document.addEventListener("dragstart", (e) => {
  const t = e.target.closest?.("#out .song");
  const s = e.target.closest?.(".acard");
  const a = e.target.closest?.(".tchip");
  const n = e.target.closest?.("[data-tracks] .atrk");
  if (n) {
    e.dataTransfer.setData("text/mv-track", n.dataset.tk);
    e.dataTransfer.effectAllowed = "move";
    return;
  } else if (t) {
    e.dataTransfer.setData("text/mv-songs", JSON.stringify(dragKeys(t.dataset.k)));
    e.dataTransfer.effectAllowed = "copy";
    showDrop(true);
    return;
  } else {
    if (s) {
      e.dataTransfer.setData("text/mv-album", s.dataset.album);
    } else if (a) {
      e.dataTransfer.setData("text/mv-tag", a.dataset.tag);
    }
    return;
  }
});
document.addEventListener("dragend", () => {
  showDrop(false);
  document.querySelectorAll(".dzover").forEach((e) => e.classList.remove("dzover"));
});
const DROPS =
  "[data-dzalbum],[data-dzmood],[data-dztag],.acard,[data-dropmood],[data-droptag],[data-albumdrop],[data-artdrop],#out .song,[data-tracks] .atrk";
document.addEventListener("dragover", (e) => {
  const t = e.target.closest?.(DROPS);
  if (t) {
    e.preventDefault();
    document.querySelectorAll(".dzover").forEach((e) => e !== t && e.classList.remove("dzover"));
    t.classList.add("dzover");
  }
});
document.addEventListener("drop", async (e) => {
  const t = e.target.closest?.(DROPS);
  if (!t) {
    return;
  }
  e.preventDefault();
  t.classList.remove("dzover");
  showDrop(false);
  const s = e.dataTransfer;
  const a = [...(s.files || [])].find((e) => /^image\//.test(e.type));
  if (a) {
    const e = t.dataset.artdrop
      ? {
          album: t.dataset.artdrop.split(":")[1],
        }
      : t.dataset.album
        ? {
            album: t.dataset.album,
          }
        : t.dataset.albumdrop
          ? {
              album: t.dataset.albumdrop,
            }
          : t.dataset.k
            ? {
                song: t.dataset.k,
              }
            : t.dataset.tk
              ? {
                  song: t.dataset.tk,
                }
              : null;
    if (e) {
      setArt(e, await shrinkImage(a));
    } else {
      toast("Drop the image on a song or an album.");
    }
    return;
  }
  const n = s.getData("text/mv-songs");
  const o = s.getData("text/mv-album");
  const i = s.getData("text/mv-tag");
  const r = s.getData("text/mv-track");
  if (r && t.dataset.tk && t.closest("[data-tracks]")) {
    const s = albumsDoc.albums.find((e) => e.id === t.closest("[data-tracks]").dataset.tracks);
    if (s) {
      const a = albumKeys(s).filter((e) => e !== r);
      a.splice(a.indexOf(t.dataset.tk) + (e.offsetY > t.offsetHeight / 2 ? 1 : 0), 0, r);
      s.keys = a;
      saveAlbums();
      draw();
    }
  } else if (n) {
    const e = JSON.parse(n);
    if (t.matches("#out .song")) {
      if (!e.includes(t.dataset.k)) {
        const s = await askText("These songs go together. Album name?");
        if (s) {
          makeAlbum(s.trim(), [t.dataset.k, ...e]);
        }
        draw();
      }
      return;
    }
    dropSongs(t, e);
  } else if (o && t.dataset.album && o !== t.dataset.album) {
    combineAlbums(o, t.dataset.album);
  } else if (i && t.dataset.droptag && i !== t.dataset.droptag) {
    mergeTags(i, t.dataset.droptag);
  }
});
let ckItems = [];
let ckSel = 0;
function ckBuild(e) {
  e = e.trim().toLowerCase();
  const t = [];
  const s = [
    [
      "→",
      "My songs",
      () => {
        tab = "artist";
        $("src").value = "all";
        draw();
      },
    ],
    [
      "⚑",
      "Flagged to send",
      () => {
        tab = "artist";
        $("src").value = "flag";
        draw();
      },
    ],
    [
      "!",
      "Needs re-record / edit",
      () => {
        tab = "artist";
        $("src").value = "fix";
        draw();
      },
    ],
    [
      "@",
      "Contacts & groups",
      () => {
        tab = "contacts";
        draw();
      },
    ],
    ["✦", "Ask the Vault", () => openAsk()],
    ["✧", "AI helpers (transcribe, covers)", () => openAiHelpers()],
    ["↻", "Refresh from Drive", () => syncVault()],
    ["⇪", "Import Gmail-only songs to the Vault", () => $("impbtn")?.click()],
    ["◐", "Appearance (Graphite / Purple, dark / light)", () => openLook($("lookbtn") || document.body)],
    [
      "Aa",
      "Lyrics dictionary",
      () => {
        drawVocab();
        $("voc").showModal();
      },
    ],
    ["⚙", "Bounce & lyrics settings (Mac)", () => openMacSettings()],
    [
      "♫",
      "Identify a song by sound",
      () => {
        idSay("");
        $("ident").showModal();
      },
    ],
  ].filter(([, t]) => !e || t.toLowerCase().includes(e));
  const a = [...songs.entries()]
    .filter(([, e]) => e.role !== "review")
    .map(([t, s]) => [
      t,
      s,
      e
        ? s.title.toLowerCase().startsWith(e)
          ? 3
          : s.title.toLowerCase().includes(e)
            ? 2
            : s.versions.some((t) => t.name.toLowerCase().includes(e))
              ? 1
              : -1
        : 0,
    ])
    .filter((e) => e[3] >= 0)
    .sort((e, t) => t[3] - e[3] || t[1].last.localeCompare(e[1].last))
    .slice(0, e ? 8 : 6);
  if (a.length) {
    t.push({
      hd: e ? "Songs" : "Recent songs",
    });
    a.forEach(([e, s]) =>
      t.push({
        ic: "♪",
        t: s.title,
        sub: `${s.versions.length} versions · latest ${fmtD(s.last)}`,
        run: () => jumpTo(e),
      }),
    );
  }
  if (e.length >= 3 && lyrics) {
    const s = lyricHits(e).slice(0, 6);
    if (s.length) {
      t.push({
        hd: "Lyrics",
      });
      s.forEach(({ x: s, i: a }) => {
        if (!e.split(/\s+/).every((e) => s.low[a].includes(e)) && s.l[a + 1]) {
          a++;
        }
        t.push({
          ic: "“",
          t: s.l[a][1],
          sub: `${s.s} · ${Math.floor(s.l[a][0] / 60)}:${String(Math.floor(s.l[a][0] % 60)).padStart(2, "0")}`,
          run: () => {
            const e = [...songs.keys()].find((e) => e.endsWith("|" + songKey(s.f)) || e.endsWith("|" + songKey(s.s)));
            if (e) {
              jumpTo(e);
              const t = songs.get(e);
              play(
                t.versions.find((e) => normName(e.name) === normName(s.f)) || t.versions[t.versions.length - 1],
                s.l[a][0],
              );
            }
          },
        });
      });
    }
  }
  if (e.length >= 2) {
    const s = contacts()
      .filter((t) => t.email.includes(e) || nick(t.email).toLowerCase().includes(e))
      .slice(0, 4);
    if (s.length) {
      t.push({
        hd: "People",
      });
      s.forEach((e) =>
        t.push({
          ic: "@",
          t: nick(e.email) || e.email,
          sub: `${e.songs.size} songs · ${isApproved(e.email) ? "approved" : "not approved"}`,
          run: () => {
            tab = "artist";
            $("q").value = e.email;
            draw();
          },
        }),
      );
    }
  }
  if (s.length) {
    t.push({
      hd: "Actions",
    });
    s.forEach(([e, s, a]) =>
      t.push({
        ic: e,
        t: s,
        run: a,
      }),
    );
  }
  if (e.length > 8 && sample) {
    t.push({
      ic: "✦",
      t: `Ask: “${e}”`,
      sub: "Answer from your catalogue",
      run: () => openAsk(e),
    });
  }
  return t;
}
function ckRender() {
  const e = $("cmdkq").value;
  ckItems = ckBuild(e);
  const t = ckItems.filter((e) => !e.hd);
  ckSel = Math.min(ckSel, Math.max(0, t.length - 1));
  let s = -1;
  $("cmdkres").innerHTML =
    ckItems
      .map((e) =>
        e.hd
          ? `<div class="ckhd">${esc(e.hd)}</div>`
          : (s++,
            `<button class="ck" type="button" role="option" data-ck="${s}" aria-selected="${s === ckSel}"><span class="ic">${esc(e.ic)}</span><span class="tx">${esc(e.t)}${e.sub ? `<small>${esc(e.sub)}</small>` : ""}</span><span class="hint">${s === ckSel ? "↵" : ""}</span></button>`),
      )
      .join("") || '<div class="ckhd">Nothing matches</div>';
  $("cmdkres").querySelector('[aria-selected="true"]')?.scrollIntoView({
    block: "nearest",
  });
}
function ckRun(e) {
  const t = ckItems.filter((e) => !e.hd)[e];
  if (t) {
    $("cmdk").close();
    t.run();
  }
}
function openCk() {
  $("cmdkq").value = "";
  ckSel = 0;
  ckRender();
  $("cmdk").showModal();
  $("cmdkq").focus();
}
function toggleTheme() {
  const e = document.documentElement;
  const t = matchMedia("(prefers-color-scheme: dark)").matches;
  const s = e.dataset.theme || (t ? "dark" : "light");
  e.dataset.theme = s === "dark" ? "light" : "dark";
  try {
    localStorage.setItem("theme", e.dataset.theme);
  } catch (e) {}
  vizOn = false;
}
$("cmdkq").addEventListener("input", () => {
  ckSel = 0;
  ckRender();
});
$("cmdkq").addEventListener("keydown", (e) => {
  const t = ckItems.filter((e) => !e.hd).length;
  if (e.key === "ArrowDown") {
    ckSel = (ckSel + 1) % Math.max(1, t);
    ckRender();
    e.preventDefault();
  } else if (e.key === "ArrowUp") {
    ckSel = (ckSel - 1 + t) % Math.max(1, t);
    ckRender();
    e.preventDefault();
  } else if (e.key === "Enter") {
    ckRun(ckSel);
    e.preventDefault();
  }
});
$("cmdkres").addEventListener("click", (e) => {
  const t = e.target.closest("[data-ck]");
  if (t) {
    ckRun(+t.dataset.ck);
  }
});
$("cmdk").addEventListener("click", (e) => {
  if (e.target === $("cmdk")) {
    $("cmdk").close();
  }
});
$("cmdbtn").onclick = openCk;
document.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if ($("cmdk").open) {
      $("cmdk").close();
    } else {
      openCk();
    }
    return;
  }
  if (
    !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) &&
    !document.querySelector("dialog[open]") &&
    e.key === "/"
  ) {
    e.preventDefault();
    $("q").focus();
  }
});
try {
  const e = localStorage.getItem("theme");
  if (e) {
    document.documentElement.dataset.theme = e;
  }
} catch (e) {}
try {
  document.documentElement.dataset.skin = localStorage.getItem("mv-skin") || "graphite";
} catch (e) {
  document.documentElement.dataset.skin = "graphite";
}
const ASK_SUGG = [
  "Which songs with Honcho still need a mix?",
  "What did I make in March 2025?",
  "Songs that mention Toronto",
  "What have I flagged to send and to who?",
  "My most reworked songs",
];
function openAsk(e) {
  $("asksugg").innerHTML = ASK_SUGG.map(
    (e) => `<button class="chip" type="button" data-askq="${esc(e)}">${esc(e)}</button>`,
  ).join("");
  $("ask").showModal();
  if (e) {
    $("askq").value = e;
    askRun(e);
  } else {
    $("askq").focus();
  }
}
function catalogFor(e) {
  const t = e.toLowerCase().match(/[a-z0-9']{3,}/g) || [];
  return [...songs.entries()]
    .filter(([, e]) => e.role !== "review")
    .map(([e, s]) => {
      const a = noteOf(e) || {};
      const n = lyrByKey.get(songKey(s.title));
      const o = (
        s.title +
        " " +
        people(s).join(" ") +
        " " +
        (a.text || "") +
        " " +
        genreTags(e).join(" ") +
        " " +
        (a.status || "") +
        " " +
        (a.fix || []).join(" ") +
        " " +
        s.versions.map((e) => (e.who || "") + " " + e.date).join(" ")
      ).toLowerCase();
      const i = n ? n.low.join(" ") : "";
      let r = 0;
      for (const e of t) {
        if (o.includes(e)) {
          r += 2;
        }
        if (i.includes(e)) {
          r += 1;
        }
      }
      return [e, s, r, n];
    })
    .sort((e, t) => t[2] - e[2] || t[1].last.localeCompare(e[1].last))
    .slice(0, 40)
    .map(([e, s, a, n]) => {
      const o = noteOf(e) || {};
      const i = n && t.length ? n.l.find(([, e]) => t.some((t) => e.toLowerCase().includes(t))) : null;
      return `- ${s.title} | role ${s.role} | ${s.versions.length} versions ${s.first.slice(0, 10)}→${s.last.slice(0, 10)} | latest: ${s.versions[s.versions.length - 1].name} | with: ${people(s).join(", ") || "-"} | tags: ${genreTags(e).join(", ") || "-"} | status: ${o.status || "-"}${o.flag ? " | FLAGGED to " + ((o.sendTo || []).join(", ") || "send") : ""}${(o.fix || []).length ? " | needs: " + o.fix.join(", ") : ""}${o.text ? " | notes: " + o.text.slice(0, 160).replace(/\n/g, " ") : ""}${i ? ' | lyric: "' + i[1] + '"' : ""}`;
    })
    .join("\n");
}
async function askRun(e) {
  if (!sample) {
    $("askout").insertAdjacentHTML(
      "beforeend",
      PROF || window.MV_CONFIG?.product
        ? '<div class="note">Ask isn’t part of this version.</div>'
        : window.MV
          ? '<div class="note">Add your Claude API key in Settings to use Ask.</div>'
          : '<div class="note">Ask needs this page open in claude.ai.</div>',
    );
    return;
  }
  const t = document.createElement("div");
  t.className = "qa";
  t.innerHTML = `<div class="q">${esc(e)}</div><div class="a">Thinking…</div>`;
  $("askout").append(t);
  t.scrollIntoView({
    block: "end",
  });
  const s = t.querySelector(".a");
  $("askq").value = "";
  const a = `You answer questions about ${PROF ? ARTIST + "'s private music catalogue" : "Maj's private music catalogue (Maj / Lil Maj, Toronto)"}. Use ONLY the catalogue lines below. Be brief: a direct answer, then up to 8 song titles written exactly as in the catalogue, one per line starting with "• ". If the catalogue can't answer, say what's missing. Today is ${new Date().toISOString().slice(0, 10)}.\n\nQUESTION: ${e}\n\nCATALOGUE (most relevant first):\n${catalogFor(e)}`;
  try {
    const e = await sample(a, {
      modelTier: "default",
      cache: false,
      onText: ({ text: e }) => {
        s.textContent = e;
      },
    });
    s.textContent = e.text;
    const n = [...songs.entries()].filter(([, t]) => e.text.includes(t.title)).slice(0, 8);
    if (n.length) {
      t.insertAdjacentHTML(
        "beforeend",
        `<div class="sugg">${n.map(([e, t]) => `<button class="chip" type="button" data-askjump="${esc(e)}">Open ${esc(t.title)}</button>`).join("")}</div>`,
      );
    }
  } catch (e) {
    s.textContent =
      e?.code === "rate_limited"
        ? "Claude is busy. Try again in a minute."
        : e?.code === "not_granted"
          ? "Ask is turned off for this page."
          : "Couldn’t answer: " + (e?.message || e?.code);
  }
}
$("askbtn").onclick = () => openAsk();
$("askclose").onclick = () => $("ask").close();
$("asksugg").onclick = (e) => {
  const t = e.target.closest("[data-askq]");
  if (t) {
    $("askq").value = t.dataset.askq;
    askRun(t.dataset.askq);
  }
};
$("askform").addEventListener("submit", (e) => {
  e.preventDefault();
  const t = $("askq").value.trim();
  if (t) {
    askRun(t);
  }
});
$("askout").addEventListener("click", (e) => {
  const t = e.target.closest("[data-askjump]");
  if (t) {
    $("ask").close();
    jumpTo(t.dataset.askjump);
  }
});
(() => {
  const e = document.querySelector("header.top");
  const t = () => document.documentElement.style.setProperty("--hh", e.getBoundingClientRect().height + "px");
  try {
    new ResizeObserver(t).observe(e);
  } catch (e) {
    addEventListener("resize", t);
  }
  t();
  let s = false;
  addEventListener(
    "scroll",
    () => {
      if (!s) {
        s = true;
        requestAnimationFrame(() => {
          {
            const e = document.body.classList.contains("scrolled");
            if (!e && scrollY > 320) {
              document.body.classList.add("scrolled");
            } else if (e && scrollY < 80) {
              document.body.classList.remove("scrolled");
            }
          }
          s = false;
        });
      }
    },
    {
      passive: true,
    },
  );
})();
$("q").addEventListener("input", () => {
  const e = document.querySelector(".list");
  if (e && e.getBoundingClientRect().top < 0) {
    e.scrollIntoView({
      block: "start",
    });
  }
});
const FINDER = "host:majvault";
let finderOK = !/Android|iPhone|iPad/i.test(navigator.userAgent);
function projectFor(e, t) {
  const s = sessionsFor(e).filter((e) => e.file || e.folder);
  const a = (e) =>
    String(e || "")
      .replace(/\/+$/, "")
      .split("/")
      .pop()
      .toLowerCase();
  const n =
    t.session && s.find((e) => a(e.folder) === a(t.session) || a(e.file).replace(/\.(ptx|ptf)$/, "") === a(t.session));
  if (n) {
    return n.file || n.folder;
  }
  if (t.session) {
    return t.session;
  }
  const o = t.src === "V" && manifest.get(t.vfile);
  if (o?.session) {
    return o.session;
  } else if (s.length) {
    return s[0].file || s[0].folder;
  } else {
    return "";
  }
}
// ====================================================================================================
// Mac helper: Show in Finder
// ====================================================================================================
function finderBtns(e, t, s, a) {
  if (!finderOK || s) {
    return "";
  } else {
    return `${e || a ? `<button class="btn" type="button" ${e ? `data-freveal="${esc(e)}"` : `data-flocate="${esc(a)}"`}>Show in Finder</button>` : ""}${t ? `<button class="btn" type="button" data-fopen="${esc(t)}">Open project</button>` : ""}`;
  }
}
async function finderCall(e, t, s) {
  if (!mcp) {
    toast("Open the Vault in the Claude app on your Mac to use Finder.");
    return null;
  }
  const a = s?.classList.contains("ib");
  const n = s?.textContent;
  if (s) {
    s.disabled = true;
    if (a) {
      s.classList.add("busy");
    } else {
      s.textContent = e === "locate" ? "Finding…" : "Opening…";
    }
  }
  try {
    const s = await mcp.callTool(FINDER, e, t, {
      cache: false,
    });
    return s.payload ?? s;
  } catch (e) {
    if (e?.code === "server_not_connected" || e?.code === "not_granted" || e?.code === "unavailable") {
      finderOK = false;
      draw();
      toast(`Finder buttons work on your Mac after running the ${APPNAME} installer once.`);
    } else {
      toast(e?.result?.payload?.message || e?.message || "Couldn’t reach Finder.");
    }
    return null;
  } finally {
    if (s) {
      s.disabled = false;
      if (a) {
        s.classList.remove("busy");
      } else {
        s.textContent = n;
      }
    }
  }
}
document.addEventListener("click", async (e) => {
  const t = e.target.closest("[data-freveal]");
  const s = e.target.closest("[data-fopen]");
  const a = e.target.closest("[data-flocate]");
  if (t) {
    const e = await finderCall(
      "reveal",
      {
        path: t.dataset.freveal,
      },
      t,
    );
    if (e?.message) {
      toast(e.message);
    }
  } else if (s) {
    const e = await finderCall(
      "open_file",
      {
        path: s.dataset.fopen,
      },
      s,
    );
    if (e?.message) {
      toast(e.message);
    }
  } else if (a) {
    const e = await finderCall(
      "locate",
      {
        name: a.dataset.flocate,
      },
      a,
    );
    if (!e) {
      return;
    }
    const t = e.hits || [];
    if (!t.length) {
      toast(`That exact file isn’t on ${macName()} or a plugged-in drive.`);
      return;
    }
    a.dataset.freveal = t[0].path;
    delete a.dataset.flocate;
    const s = await finderCall(
      "reveal",
      {
        path: t[0].path,
      },
      a,
    );
    toast(
      s?.message ? `${s.message}${t.length > 1 ? ` (${t.length} copies; showing the one on ${t[0].on})` : ""}` : "",
    );
  }
});
let projCache = new Map();
const hasProject = (e) => {
  if (!projCache.has(e)) {
    projCache.set(e, e.versions.some((e) => e.src === "S" || e.session) || sessionsFor(e).length > 0);
  }
  return projCache.get(e);
};
const bounced = (e) => e.versions.some((e) => e.src !== "S");
const VIEWS = {
  all: {
    l: "All",
  },
  speed: {
    l: "Slowed / sped / detuned",
    f: (e) => (e.speed || []).length > 0,
  },
  bounced: {
    l: "Bounced",
    f: (e) => bounced(e),
  },
  unbounced: {
    l: "Not bounced yet",
    f: (e) => !bounced(e),
  },
  project: {
    l: "Has project",
    f: (e) => hasProject(e),
  },
  noproject: {
    l: "No project found",
    f: (e) => bounced(e) && !hasProject(e),
  },
  new: {
    l: "New this week",
    f: (e) => e.last >= new Date(Date.now() - 604800000).toISOString().slice(0, 10),
  },
  vault: {
    l: "In the Vault",
    f: (e) => e.inVault,
  },
  offline: {
    l: "Saved offline",
    f: (e) => songSaved(e),
  },
  local: {
    get l() {
      return "On " + macName();
    },
    mac: true,
    f: (e) => e.versions.some((e) => (e.src === "L" || e.src === "S") && (e.volume || "Mac") === "Mac"),
  },
  hd: {
    l: "On the HD",
    mac: true,
    f: (e) => e.versions.some((e) => (e.src === "L" || e.src === "S") && e.volume && e.volume !== "Mac"),
  },
  gmail: {
    l: "Gmail only",
    f: (e) => e.gmailOnly,
  },
  flag: {
    l: "Flagged",
    f: (e, t) => !!noteOf(t)?.flag,
  },
  fix: {
    l: "Needs work",
    f: (e, t) => (noteOf(t)?.fix || []).length > 0,
  },
};
function drawViews() {
  for (const [e, t] of Object.entries(VIEWS)) {
    if (![...$("src").options].some((t) => t.value === e)) {
      $("src").add(new Option(t.l, e));
    }
  }
  const e = $("src").value;
  const t = [...songs.entries()].filter(([, e]) => e.role === tab);
  const s = !/Android|iPhone|iPad/i.test(navigator.userAgent);
  $("views").innerHTML = Object.entries(VIEWS)
    .filter(([, e]) => s || !e.mac)
    .map(([s, a]) => {
      const n = a.f ? t.filter(([e, t]) => a.f(t, e)).length : t.length;
      if (n || s === e || s === "all") {
        return `<button class="vw" type="button" role="tab" data-view="${s}" aria-selected="${s === e}">${a.l}<span class="n">${n}</span></button>`;
      } else {
        return "";
      }
    })
    .join("");
}
$("views").addEventListener("click", (e) => {
  const t = e.target.closest("[data-view]");
  if (t) {
    $("src").value = t.dataset.view;
    try {
      localStorage.setItem("vault-view", t.dataset.view);
    } catch (e) {}
    redraw();
  }
});
try {
  const e = localStorage.getItem("vault-view");
  if (e && VIEWS[e]) {
    if (![...$("src").options].some((t) => t.value === e)) {
      $("src").add(new Option(VIEWS[e].l, e));
    }
    $("src").value = e;
  }
} catch (e) {}
let bq = new Map();
let queueFolder = null;
const projectPath = (e) => {
  const t = e.versions.find((e) => e.src === "S");
  if (t) {
    return t.path;
  }
  const s = sessionsFor(e).filter((e) => e.file || e.folder);
  s.sort((e, t) => (t.modified || "").localeCompare(e.modified || ""));
  if (s[0]) {
    return s[0].file || s[0].folder;
  } else {
    return "";
  }
};
async function getQueueFolder(e) {
  if (queueFolder) {
    return queueFolder;
  }
  const t = (await search(`parentId = '${D.vault.root}' and title = '_queue'`))[0];
  if (t) {
    return (queueFolder = t.id);
  }
  if (!e) {
    return null;
  }
  const s = await mcp.callTool(
    DRIVE,
    "create_file",
    {
      title: "_queue",
      parentId: D.vault.root,
      contentMimeType: "application/vnd.google-apps.folder",
    },
    {
      cache: false,
    },
  );
  return (queueFolder = s.payload?.id);
}
async function requestBounce(e, t) {
  const s = songs.get(e);
  const a = projectPath(s);
  if (mcp) {
    if (a) {
      if (t) {
        t.disabled = true;
        t.textContent = "Sending…";
      }
      try {
        const t = await getQueueFolder(true);
        const n = "b" + Date.now().toString(36);
        const o = JSON.stringify({
          id: n,
          key: e,
          name: s.title,
          path: a,
          at: new Date().toISOString().slice(0, 16),
          from: /Android|iPhone/i.test(navigator.userAgent) ? "phone" : "mac",
        });
        await mcp.callTool(
          DRIVE,
          "create_file",
          {
            title: n + ".json",
            parentId: t,
            contentMimeType: "application/json",
            disableConversionToGoogleType: true,
            base64Content: btoa(unescape(encodeURIComponent(o))),
          },
          {
            cache: false,
          },
        );
        bq.set(e, {
          state: "sent",
          message: "Sent to your Mac. It bounces when Pro Tools is free.",
        });
        markBounce();
        toast(
          `Bounce requested for “${s.title}”. Your Mac picks it up within a minute and bounces when Pro Tools is free.`,
        );
      } catch (e) {
        toast("Couldn’t request the bounce: " + (e?.message || e?.code));
      } finally {
        if (t) {
          t.disabled = false;
          t.textContent = "Bounce";
        }
        markBounce();
      }
    } else {
      toast("No Pro Tools session found for this song.");
    }
  } else {
    toast("Bouncing needs the app signed in.");
  }
}
async function pollBounces() {
  if (!OFFLINE && navigator.onLine && mcp) {
    try {
      const e = await getQueueFolder(false);
      if (!e) {
        return;
      }
      const t = await search(`parentId = '${e}'`);
      const s = t.filter((e) => /^b[a-z0-9]+\.json$/.test(e.title));
      const a = new Map(
        t.filter((e) => e.title.endsWith(".status.json")).map((e) => [e.title.replace(".status.json", ""), e]),
      );
      for (const e of s.slice(-20)) {
        const t = e.title.replace(".json", "");
        const s = async (e) => {
          const t = await mcp.callTool(
            DRIVE,
            "download_file_content",
            {
              fileId: e.id,
            },
            {
              cache: {
                staleTime: 20000,
              },
            },
          );
          return JSON.parse(
            new TextDecoder().decode(Uint8Array.from(atob(t.payload?.content || ""), (e) => e.charCodeAt(0))),
          );
        };
        const n = await s(e);
        const o = a.has(t)
          ? await s(a.get(t))
          : {
              state: "sent",
              message: "Waiting for your Mac to pick it up",
            };
        if (n.key) {
          bq.set(n.key, o);
        }
      }
      markBounce();
    } catch (e) {}
  }
}
// ====================================================================================================
// Bounces requested from the Mac
// ====================================================================================================
function markBounce() {
  document.querySelectorAll("#out .song").forEach((e) => {
    const t = bq.get(e.dataset.k);
    const s = e.querySelector("[data-bounce]");
    if (s && t) {
      s.textContent =
        {
          sent: "Requested",
          queued: "Queued",
          bouncing: "Bouncing…",
          done: "Bounced ✓",
          error: "Retry bounce",
          waiting: "Mac offline",
        }[t.state] || "Bounce";
      s.title = t.message || "";
      s.classList.toggle("err", t.state === "error");
    }
  });
}
$("out").addEventListener("click", (e) => {
  const t = e.target.closest("[data-bounce]");
  if (t) {
    requestBounce(t.dataset.bounce, t);
  }
});
setInterval(() => {
  if (bq.size && [...bq.values()].some((e) => e.state !== "done" && e.state !== "error")) {
    pollBounces();
  }
}, 45000);
const MOVE_L = CLIENTS
  ? {
      artist: "All songs",
      review: "No artist name",
      hidden: "Not a client song",
    }
  : {
      artist: "My songs",
      review: "Needs a look",
      mix: "Mix credit (I mixed it)",
      hidden: "Not my song",
    };
$("out").addEventListener("change", async (e) => {
  const t = e.target.closest("[data-move]");
  if (!t || !t.value) {
    return;
  }
  const s = t.dataset.move;
  const a = songs.get(s);
  const n = t.value;
  const o = s.slice(s.indexOf("|") + 1);
  moves.set(o, n);
  if (n === "artist") {
    a.versions.forEach((e) => claimed.add(claimKey(e.name)));
  }
  buildModel();
  draw();
  toast(`Moved “${a.title}” to ${MOVE_L[n]}.`);
  const i = {
    map: Object.fromEntries(moves),
    updated: new Date().toISOString(),
  };
  notes.set("moves", i);
  saveClaims();
  if (ndb && uid) {
    try {
      await ndb
        .collection("data/users/" + uid)
        .doc("moves")
        .set(i);
    } catch (e) {}
  }
});
let vocab = {
  terms: {},
  fixes: {},
  updated: "",
};
const VSTOP = new Set(
  "a an the and or but to of in on at for with is it i you me my we he she they them be was are so that this yeah uh oh".split(
    " ",
  ),
);
const escRe = (e) => e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
let vocabRx = null;
function compileVocab() {
  const e = Object.entries(vocab.fixes || {})
    .filter(([e, t]) => e && t && t.to && !t.off)
    .sort((e, t) => t[0].length - e[0].length);
  vocabRx = e.length
    ? {
        rx: new RegExp("(?<![\\w'])(" + e.map(([e]) => escRe(e)).join("|") + ")(?![\\w'])", "gi"),
        map: new Map(e.map(([e, t]) => [e.toLowerCase(), t.to])),
      }
    : null;
}
const applyVocab = (e) => (vocabRx ? String(e).replace(vocabRx.rx, (e) => vocabRx.map.get(e.toLowerCase()) ?? e) : e);
function reindexLyrics() {
  if (lyrics) {
    for (const e of lyrics) {
      e.low = e.l.map(([, e]) => applyVocab(e).toLowerCase());
    }
    simIndex = null;
  }
}
function learnFromEdit(e, t) {
  const s = e.split(/\s+/).filter(Boolean);
  const a = t.split(/\s+/).filter(Boolean);
  const n = (e) => e.toLowerCase().replace(/^[^\w']+|[^\w']+$/g, "");
  const o = s.length;
  const i = a.length;
  const r = Array.from(
    {
      length: o + 1,
    },
    () => new Array(i + 1).fill(0),
  );
  for (let e = o - 1; e >= 0; e--) {
    for (let t = i - 1; t >= 0; t--) {
      r[e][t] = n(s[e]) === n(a[t]) ? r[e + 1][t + 1] + 1 : Math.max(r[e + 1][t], r[e][t + 1]);
    }
  }
  const l = [];
  let c = 0;
  let d = 0;
  let u = [];
  let p = [];
  const m = (e) => n(e).replace(/[^a-z0-9]/g, "");
  const f = (e, t) => {
    const s = e.map(n).join(" ").trim();
    const a = t
      .map((e) => e.replace(/^[^\w']+|[^\w']+$/g, ""))
      .join(" ")
      .trim();
    if (s && a && s !== a.toLowerCase() && s.split(" ").length <= 4 && a.split(" ").length <= 4) {
      l.push([s, a]);
    }
  };
  const h = () => {
    let e = u.length > 1 && p.length > 1;
    let t = 0;
    let s = [];
    for (const a of p) {
      if (!e) {
        break;
      }
      const n = m(a);
      let o = "";
      let i = t;
      while (t < u.length && o.length < n.length) {
        o += m(u[t++]);
      }
      if (o !== n) {
        e = false;
      } else {
        s.push([u.slice(i, t), [a]]);
      }
    }
    if (e && t === u.length) {
      s.forEach(([e, t]) => f(e, t));
    } else {
      f(u, p);
    }
    u = [];
    p = [];
  };
  while (c < o || d < i) {
    if (c < o && d < i && n(s[c]) === n(a[d])) {
      h();
      c++;
      d++;
    } else if (d < i && (c >= o || r[c][d + 1] >= r[c + 1][d])) {
      p.push(a[d++]);
    } else {
      u.push(s[c++]);
    }
  }
  h();
  let g = 0;
  for (const [e, t] of l) {
    if (e.split(" ").every((e) => VSTOP.has(e))) {
      continue;
    }
    const s = vocab.fixes[e];
    vocab.fixes[e] = {
      to: t,
      n: (s && s.to === t ? s.n : 0) + 1,
      at: new Date().toISOString().slice(0, 10),
    };
    for (const e of t.split(" ")) {
      const t = e.toLowerCase();
      if (t.length > 1 && !VSTOP.has(t) && !vocab.terms[t]) {
        vocab.terms[t] = {
          type: "learned",
          added: new Date().toISOString().slice(0, 10),
          source: "fix",
        };
      }
    }
    g++;
  }
  if (g) {
    compileVocab();
    reindexLyrics();
    saveVocab();
    toast(`Learned ${g} fix${g === 1 ? "" : "es"} · applied to every song`);
  }
}
let vocT = 0;
function saveVocab() {
  vocab.updated = new Date().toISOString();
  notes.set("vocab", vocab);
  clearTimeout(vocT);
  vocT = setTimeout(async () => {
    if (ndb && uid) {
      try {
        await ndb
          .collection("data/users/" + uid)
          .doc("vocab")
          .set(vocab);
      } catch (e) {}
    }
    try {
      await window.MV?.putIndexJSON?.("vocab.json", vocabExport());
    } catch (e) {}
  }, 800);
}
function usage(e) {
  if (!lyrics) {
    return {
      n: 0,
      songs: [],
    };
  }
  const t = new RegExp("(?<![\\w'])" + escRe(e.toLowerCase()) + "(?![\\w'])");
  const s = [];
  let a = 0;
  for (const e of lyrics) {
    const n = e.low.filter((e) => t.test(e)).length;
    if (n) {
      a += n;
      s.push(e.s);
    }
  }
  return {
    n: a,
    songs: s,
  };
}
// ====================================================================================================
// Lyrics dictionary
// ====================================================================================================
function vocabExport() {
  return {
    schema: "maj-vault-vocab/1",
    owner: PROF ? ARTIST : "Maj / Lil Maj",
    updated: vocab.updated,
    terms: Object.entries(vocab.terms)
      .map(([e, t]) => {
        const s = usage(e);
        return {
          term: e,
          type: t.type,
          meaning: t.meaning || "",
          added: t.added,
          source: t.source,
          uses: s.n,
          songs: s.songs.slice(0, 50),
        };
      })
      .sort((e, t) => t.uses - e.uses),
    corrections: Object.entries(vocab.fixes)
      .filter(([, e]) => !e.off)
      .map(([e, t]) => ({
        heard: e,
        means: t.to,
        times: t.n,
      })),
  };
}
function drawVocab() {
  const e = ($("vocq").value || "").toLowerCase();
  const t = Object.entries(vocab.terms)
    .filter(([t, s]) => !e || t.includes(e) || (s.meaning || "").toLowerCase().includes(e))
    .map(([e, t]) => [e, t, usage(e)])
    .sort((e, t) => t[2].n - e[2].n || e[0].localeCompare(t[0]));
  const s = Object.entries(vocab.fixes)
    .filter(([t, s]) => !e || t.includes(e) || s.to.toLowerCase().includes(e))
    .sort((e, t) => t[1].n - e[1].n);
  $("voclist").innerHTML =
    `<h3>Your words <small>${t.length}</small></h3>${t.length ? `<div class="vgrid">${t.map(([e, t, s]) => `<div class="vrow"><b>${esc(e)}</b><span class="b">${esc(t.type)}</span><span class="note">${esc(t.meaning || "")}</span><span class="note">${s.n} use${s.n === 1 ? "" : "s"} in ${s.songs.length} song${s.songs.length === 1 ? "" : "s"}</span><button class="btn" type="button" data-vdel="${esc(e)}" aria-label="Remove ${esc(e)}">✕</button></div>`).join("")}</div>` : '<p class="note">Add slang, patois, names and ad-libs you use. Words you fix in lyrics land here too.</p>'}\n    <h3>Learned fixes <small>${s.length}</small></h3>${s.length ? `<div class="vgrid">${s.map(([e, t]) => `<div class="vrow"><span>“${esc(e)}” → <b>${esc(t.to)}</b></span><span class="note">${t.n}×</span><label class="note"><input type="checkbox" data-voff="${esc(e)}" ${t.off ? "" : "checked"}> on</label><button class="btn" type="button" data-fdel="${esc(e)}" aria-label="Forget this fix">✕</button></div>`).join("")}</div>` : '<p class="note">Fix a word in any song’s Lyrics tab and it’s learned here, then fixed everywhere.</p>'}`;
}
function lyrFor(e, t) {
  let b = lyrByKey.get(songKey(t.title)) || null;
  const sc = (x) => (x && !x.none && x.l?.length ? (x.src !== "groq" ? 10000 : 0) + x.l.length : -1);
  for (const v of t.versions) {
    const x = lyrByKey.get(songKey(v.name));
    if (sc(x) > sc(b)) {
      b = x;
    }
  }
  return b;
}
function lyrLines(e, t) {
  const s = lyrFor(e, t);
  if (!s) {
    return null;
  }
  const a = noteOf(e)?.lyrFix;
  const n = (a && a.f === s.f && a.lines) || {};
  return s.l.map(([e, t], s) => [e, n[s] ?? applyVocab(t), s in n]);
}
function lyricsPane(e, t) {
  const s = lyrLines(e, t);
  if (!s) {
    return `<div class="pane"><p class="note">No transcript yet. Your Mac transcribes new bounces in the background; this fills in on its own.${AIH ? " Or do it now:" : ""}</p>${AIH ? transcribeButtons(e) : ""}</div>`;
  }
  const a = lyrFor(e, t);
  const n =
    a.kp && a.kp.lines && a.kp.lines.length
      ? `<div class="kp"><div class="kph">✎ You wrote this in Google Keep <span class="note">“${esc(a.kp.first)}”</span></div>${a.kp.lines
          .map((t) => {
            const n = a.l.findIndex((e) => e[0] === t.at);
            return `<div class="kpl"><div><b>${esc(t.note)}</b><br><span class="note">heard: ${esc(t.heard)}</span></div>${n >= 0 && !s[n][2] ? `<button class="btn" type="button" data-kuse="${esc(e)}" data-i="${n}" data-t="${esc(t.note)}">Use written line</button>` : ""}</div>`;
          })
          .join("")}</div>`
      : "";
  return `<div class="pane lyrp"><div class="lyrtop"><button class="btn primary" type="button" data-lfull="${esc(e)}">${ICON.lyr} Full screen</button></div>${n}<p class="note">${a.src === "groq" ? "Quick transcript (Groq). Your Mac does a cleaner one: it pulls the vocal out first." + (window.MV?.uploadToVault && songs.get(e)?.gmailOnly ? ` <button class="btn" type="button" data-macredo="${esc(e)}">Send this song to my Mac</button>` : "") + " " : a.src === "device" ? "Transcribed on this device. " : "Transcribed on your Mac with the vocal pulled out. "}From “${esc(a.f)}”. Tap any line to fix a word; tap the time to play from there. Your fixes sync to all your devices.</p>${s.map(([t, s, a], n) => `<div class="ll${a ? " fixed" : ""}"><button class="lt" type="button" data-lplay="${esc(e)}" data-at="${t}">${((e) => Math.floor(e / 60) + ":" + String(Math.floor(e % 60)).padStart(2, "0"))(t)}</button><span class="lx" contenteditable="plaintext-only" spellcheck="false" data-lk="${esc(e)}" data-li="${n}">${esc(s)}</span></div>`).join("")}</div>`;
}
async function importFiles(e) {
  if (!(e = [...e].filter((e) => AUDIO.test(e.name) || /^audio\//.test(e.type))).length) {
    toast("No audio files in that selection.");
    return;
  }
  let t = 0;
  let s = 0;
  let a = 0;
  for (const n of e) {
    if (allNames.has(normName(n.name))) {
      s++;
    } else {
      toast(`Adding ${n.name} · ${t + s + a + 1} of ${e.length}`);
      try {
        await window.MV.uploadToVault(n, n.name.replace(/\.[^.]+$/, "").trim() || "Untitled");
        t++;
        cachePut(normName(n.name), n);
      } catch (e) {
        a++;
      }
    }
  }
  toast(
    `${t} added to your Vault${s ? ` · ${s} already there` : ""}${a ? ` · ${a} didn’t upload` : ""}. They play on all your devices now.`,
  );
  if (t) {
    syncVault();
  }
}
$("vocbtn").onclick = () => {
  drawVocab();
  $("voc").showModal();
};
$("vocclose").onclick = () => $("voc").close();
$("vocq").addEventListener("input", drawVocab);
$("vocadd").addEventListener("submit", (e) => {
  e.preventDefault();
  const t = $("vocw").value.trim().toLowerCase();
  if (!t) {
    return;
  }
  vocab.terms[t] = {
    type: $("voct").value,
    meaning: $("vocm").value.trim(),
    added: new Date().toISOString().slice(0, 10),
    source: "you",
  };
  const s = $("vocs").value.trim().toLowerCase();
  if (s) {
    vocab.fixes[s] = {
      to: t,
      n: 1,
      at: new Date().toISOString().slice(0, 10),
    };
  }
  ["vocw", "vocm", "vocs"].forEach((e) => ($(e).value = ""));
  compileVocab();
  reindexLyrics();
  saveVocab();
  drawVocab();
});
$("voclist").addEventListener("click", (e) => {
  const t = e.target.closest("[data-vdel]");
  const s = e.target.closest("[data-fdel]");
  if (t) {
    delete vocab.terms[t.dataset.vdel];
    saveVocab();
    drawVocab();
  }
  if (s) {
    delete vocab.fixes[s.dataset.fdel];
    compileVocab();
    reindexLyrics();
    saveVocab();
    drawVocab();
  }
});
$("voclist").addEventListener("change", (e) => {
  const t = e.target.closest("[data-voff]");
  if (t) {
    vocab.fixes[t.dataset.voff].off = !t.checked;
    compileVocab();
    reindexLyrics();
    saveVocab();
  }
});
$("vocexp").onclick = () => {
  const e = new Blob([JSON.stringify(vocabExport(), null, 2)], {
    type: "application/json",
  });
  if (window.MV?.saveFile) {
    window.MV.saveFile("maj-vault-vocab.json", e);
  } else if (dl) {
    dl.save({
      filename: "maj-vault-vocab.json",
      data: e,
    }).catch(() => {});
  }
};
$("out").addEventListener("click", (e) => {
  const t = e.target.closest("[data-lplay]");
  if (!t) {
    return;
  }
  const s = t.dataset.lplay;
  const a = songs.get(s);
  const n = lyrFor(s, a);
  const o = a.versions.find((e) => normName(e.name) === normName(n.f) && playable(e)) || bestLatest(a);
  if (o) {
    unlockAudio();
    play(o, +t.dataset.at, s);
  }
});
$("out").addEventListener("focusout", (e) => {
  const t = e.target.closest?.("[data-li]");
  if (!t) {
    return;
  }
  const s = t.dataset.lk;
  const a = lyrFor(s, songs.get(s));
  const n = +t.dataset.li;
  const o = t.textContent.replace(/\s+/g, " ").trim();
  const i = noteOf(s)?.lyrFix;
  const r = {
    ...(i && i.f === a.f ? i.lines : {}),
  };
  const l = r[n] ?? applyVocab(a.l[n][1]);
  if (o === a.l[n][1]) {
    delete r[n];
  } else {
    r[n] = o;
  }
  writeNote(s, {
    lyrFix: {
      f: a.f,
      lines: r,
    },
  });
  t.parentElement.classList.toggle("fixed", n in r);
  if (o !== l) {
    learnFromEdit(l, o);
  }
});
$("out").addEventListener("click", (e) => {
  const t = e.target.closest("[data-kuse]");
  if (!t) {
    return;
  }
  const s = t.dataset.kuse;
  const a = lyrFor(s, songs.get(s));
  const n = +t.dataset.i;
  const o = t.dataset.t;
  const i = noteOf(s)?.lyrFix;
  const r = {
    ...(i && i.f === a.f ? i.lines : {}),
  };
  const l = r[n] ?? applyVocab(a.l[n][1]);
  r[n] = o;
  writeNote(s, {
    lyrFix: {
      f: a.f,
      lines: r,
    },
  });
  learnFromEdit(l, o);
  draw();
  toast("Using your written line. Saved to your dictionary too.");
});
$("out").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.closest?.("[data-li]")) {
    e.preventDefault();
    e.target.blur();
  }
});
if (window.MV?.uploadToVault && !CLIENTS) {
  $("impbtn").hidden = false;
  $("impfile").addEventListener("change", (e) => {
    const t = [...e.target.files];
    e.target.value = "";
    importFiles(t);
  });
}
(async () => {
  if (/[?&]shared=1/.test(location.search) && "caches" in window) {
    try {
      const e = await caches.open("mv-share");
      const t = await e.keys();
      const s = [];
      for (const a of t) {
        const t = await e.match(a);
        s.push(
          new File([await t.blob()], decodeURIComponent(t.headers.get("x-name") || "shared.m4a"), {
            type: t.headers.get("content-type") || "",
          }),
        );
        await e.delete(a);
      }
      history.replaceState(null, "", location.pathname);
      if (s.length) {
        setTimeout(() => importFiles(s), 1500);
      }
    } catch (e) {}
  }
})();
const stemReq = new Map();
const stemFiles = new Map();
// ====================================================================================================
// Stems
// ====================================================================================================
async function requestStems(e, t, s) {
  const a = songs.get(e);
  if (mcp) {
    if (s) {
      s.disabled = true;
      s.textContent = "Sending…";
    }
    try {
      if (
        t.src === "G" &&
        (s && (s.textContent = "Copying to Vault…"),
        !a.versions.some((e) => e.src === "V" && normName(e.name) === normName(t.name)))
      ) {
        const e = await window.MV.attachment(t);
        await window.MV.uploadToVault(
          new File([e.bytes], t.name, {
            type: e.type,
          }),
          a.title,
        );
      }
      const n = await getQueueFolder(true);
      const o = "s" + Date.now().toString(36);
      const i = JSON.stringify({
        id: o,
        key: e,
        song: a.title,
        file: t.name,
        path: t.src === "L" ? t.path : "",
        at: new Date().toISOString().slice(0, 16),
      });
      await mcp.callTool(
        DRIVE,
        "create_file",
        {
          title: o + ".stems",
          parentId: n,
          contentMimeType: "application/json",
          disableConversionToGoogleType: true,
          base64Content: btoa(unescape(encodeURIComponent(i))),
        },
        {
          cache: false,
        },
      );
      stemReq.set(e, [
        ...(stemReq.get(e) || []),
        {
          id: o,
          file: t.name,
          state: "sent",
          message: "Sent to " + macName() + ".",
        },
      ]);
      toast(`Splitting “${t.name}” on ${macName()}. It waits if Pro Tools is open; stems land in your Vault.`);
      draw();
    } catch (e) {
      toast("Couldn’t send it: " + (e?.message || e?.code));
    } finally {
      if (s) {
        s.disabled = false;
        s.textContent = "Split stems";
      }
    }
  } else {
    toast("Sign in first.");
  }
}
async function pollStems() {
  if (!OFFLINE && navigator.onLine && mcp) {
    try {
      const e = await getQueueFolder(false);
      if (!e) {
        return;
      }
      const t = await search(`parentId = '${e}'`);
      const s = t.filter((e) => /^s[a-z0-9]+\.stems$/.test(e.title));
      const a = new Map(
        t.filter((e) => e.title.endsWith(".stems.status")).map((e) => [e.title.replace(".status", ""), e]),
      );
      const n = async (e) => {
        const t = await mcp.callTool(
          DRIVE,
          "download_file_content",
          {
            fileId: e.id,
          },
          {
            cache: {
              staleTime: 15000,
            },
          },
        );
        return JSON.parse(
          new TextDecoder().decode(Uint8Array.from(atob(t.payload?.content || ""), (e) => e.charCodeAt(0))),
        );
      };
      const o = new Map();
      let i = false;
      for (const e of s.slice(-30)) {
        const t = await n(e);
        const s = a.has(e.title)
          ? await n(a.get(e.title))
          : {
              state: "sent",
              message: "Waiting for " + macName() + " to pick it up.",
            };
        if (!t.key) {
          continue;
        }
        const r = {
          id: t.id,
          file: t.file,
          ...s,
        };
        if (r.state === "done" && r.base && !stemFiles.has(r.base)) {
          const e = (
            await search(`title contains '${r.base.replace(/'/g, "\\'")} [' and mimeType contains 'audio'`)
          ).filter((e) => /\[(vocals|drums|bass|other)\]\.mp3$/i.test(e.title));
          if (e.length >= 4) {
            stemFiles.set(
              r.base,
              e.sort((e, t) => STEMS.indexOf(stemOf(e.title)) - STEMS.indexOf(stemOf(t.title))),
            );
          } else {
            i = true;
          }
        }
        if (r.state !== "done" && r.state !== "error") {
          i = true;
        }
        if (!o.has(t.key)) {
          o.set(t.key, []);
        }
        o.get(t.key).push(r);
      }
      const r = JSON.stringify([...o]);
      if (r !== pollStems.sig) {
        pollStems.sig = r;
        stemReq.clear();
        o.forEach((e, t) => stemReq.set(t, e));
        draw();
      }
      injectWebStems();
      clearTimeout(pollStems.t);
      pollStems.t = setTimeout(pollStems, i ? 15000 : 120000);
    } catch (e) {}
  }
}
const STEMS = ["vocals", "drums", "bass", "other"];
const STEM_ICON = {};
const stemOf = (e) => (String(e).match(/\[(vocals|drums|bass|other)\]/i) || [])[1]?.toLowerCase() || "";
function stemsCard(e, t) {
  if (CLIENTS || PROF) {
    return stemsCardOld(e, t);
  }
  const s = stemReq.get(e) || [];
  const a = s
    .slice()
    .reverse()
    .find((e) => e.state === "done" && e.base && stemFiles.get(e.base));
  const n = s
    .slice()
    .reverse()
    .find((e) => e.state !== "done" && e.state !== "error");
  const o =
    !a &&
    !n &&
    s
      .slice()
      .reverse()
      .find((e) => e.state === "error");
  const i = (() => {
    let s = null;
    try {
      s = mainVersion(e, t);
    } catch (e) {}
    if (s && (s.src === "V" || s.src === "L" || (s.src === "G" && window.MV?.uploadToVault))) {
      return s;
    } else {
      return t.versions.find((e) => e.src === "V" && AUDIO.test(e.name));
    }
  })();
  const r = i
    ? `<button class="btn${a ? "" : " primary"}" type="button" data-splitk="${esc(e)}" data-splitv="${esc(i.id || i.name)}">${a ? "Split again" : "Split into stems"}</button>`
    : "";
  if (a) {
    const t = stemFiles.get(a.base);
    return `<div class="stems2"><div class="s2h"><div><b>Stems</b><span class="note">${esc(a.file)}</span></div><button class="btn primary" type="button" data-mixk="${esc(e)}">${IC_STUDIO}<span>Open mixer</span></button></div>\n      <div class="s2row">${t
      .map((e) => {
        const t = {
          src: "V",
          id: e.id,
          name: e.title,
          date: (e.modifiedTime || "").slice(0, 16),
          view: e.viewUrl,
          size: e.fileSize,
        };
        stemV.set(e.id, t);
        const s = stemOf(e.title);
        const [a, n, o] = STEM_LOOK[s] || ["♪", s, "#999"];
        return `<div class="s2" style="--sc:${o}"><span class="s2i">${a}</span><b>${esc(n)}</b><span class="s2a">${ib("play", "Play " + n + " only", `data-sact="play" data-sid="${esc(e.id)}"`)}${ib("dl", "Download " + n, `data-sact="dl" data-sid="${esc(e.id)}"`)}${ib("send", picked.has(e.id) ? "In send" : "Add " + n + " to send", `data-sact="pick" data-sid="${esc(e.id)}"`)}</span></div>`;
      })
      .join(
        "",
      )}</div>\n      <p class="note">Play one stem on its own, or open the mixer to hear them together with your own levels, EQ and effects.</p></div>`;
  }
  return `<div class="stems2"><div class="s2h"><div><b>Stems</b><span class="note">${n ? `<span class="spin"></span> ${esc(n.message || "Splitting on " + macName() + "…")}` : o ? "⚠ " + esc(o.message || "The last split failed.") : `Split this song into vocals, drums, bass and music on ${esc(macName())}, then mix them here.`}</span></div>${n ? "" : r}</div></div>`;
}
function stemsCardOld(e, t) {
  const s = stemReq.get(e) || [];
  if (s.length) {
    return `<div class="stems"><span class="bk">Stems</span>${s
      .slice()
      .reverse()
      .map((e) => {
        const t = e.base && stemFiles.get(e.base);
        if (e.state === "done" && t) {
          return `<div class="srow"><div class="note">${esc(e.file)}</div><div class="sgrid">${t
            .map((e) => {
              const t = {
                src: "V",
                id: e.id,
                name: e.title,
                date: (e.modifiedTime || "").slice(0, 16),
                view: e.viewUrl,
                size: e.fileSize,
              };
              stemV.set(e.id, t);
              const s = stemOf(e.title);
              return `<div class="stem"><b>${STEM_ICON[s] || ""} ${esc(s)}</b><button class="btn" type="button" data-sact="play" data-sid="${esc(e.id)}">Play</button><button class="btn" type="button" data-sact="dl" data-sid="${esc(e.id)}">Download</button><button class="btn" type="button" data-sact="pick" data-sid="${esc(e.id)}">${picked.has(e.id) ? "✓ In send" : "Add to send"}</button><button class="btn" type="button" data-sact="link" data-sid="${esc(e.id)}">Copy link</button></div>`;
            })
            .join("")}</div></div>`;
        } else {
          return `<div class="srow"><div class="note">${esc(e.file)} · ${e.state === "error" ? "⚠ " : e.state === "running" ? '<span class="spin"></span> ' : ""}${esc(e.state === "done" ? "Finishing upload to Drive…" : e.message || e.state)}</div></div>`;
        }
      })
      .join("")}</div>`;
  } else {
    return "";
  }
}
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-mixk]");
  if (t) {
    openMixer(t.dataset.mixk);
    return;
  }
  const s = e.target.closest("[data-splitk]");
  if (!s) {
    return;
  }
  const a = s.dataset.splitk;
  const n = songs.get(a);
  const o = n?.versions.find((e) => (e.id || e.name) === s.dataset.splitv);
  if (o) {
    requestStems(a, o, s);
  }
});
const stemV = new Map();
function beatCard(e) {
  const t = beatFor(e);
  if (!t || !t.beat) {
    return "";
  }
  const s = t.beat_name || t.beat.replace(/\.[^.]+$/, "");
  const a = t.beat_source || t.path;
  return `<div class="beat"><span class="bk">Beat</span><div class="bm"><b>${esc(s)}</b><div class="note">${t.confidence === "strong" ? "Matched by sound" : "Likely match by sound"} to “${esc(t.bounce || "the bounce")}”${t.beat_name ? ` · in the session as ${esc(t.beat)}` : ""} · on ${esc(macName())}</div></div>${finderBtns(a, "", false, s)}<button class="btn" type="button" data-copy="${esc(s)}">Copy name</button></div>`;
}
$("out").addEventListener("click", (e) => {
  const t = e.target.closest("[data-sact]");
  if (!t) {
    return;
  }
  const s = stemV.get(t.dataset.sid);
  const a = e.target.closest(".song")?.dataset.k;
  if (!s) {
    return;
  }
  const n = t.dataset.sact;
  if (n === "play") {
    unlockAudio();
    play(s, 0, a);
  } else if (n === "dl") {
    downloadV(s, t);
  } else if (n === "pick") {
    if (picked.has(s.id)) {
      picked.delete(s.id);
    } else {
      picked.set(s.id, {
        ...s,
        song: songs.get(a)?.title,
      });
    }
    updTray();
    draw();
  } else if (n === "link") {
    copyText(s.view || `https://drive.google.com/file/d/${s.id}/view`, t);
    toast(
      "Link copied. It opens only for you until you send the stem to someone (Add to send), which shares it with just them.",
    );
  }
});
setTimeout(pollStems, 4000);
addEventListener("focus", () => {
  if (Date.now() - (pollStems.at || 0) > 30000) {
    pollStems.at = Date.now();
    pollStems();
  }
});
const CROLES = [
  "Recording engineer",
  "Mix engineer",
  "Mastering engineer",
  "Producer",
  "Co-producer",
  "Feature",
  "Writer",
  "Project file",
  "Other",
];
const ckey = (e) => (e.role + "|" + (e.who || e.name || "")).toLowerCase();
function roleFrom(e) {
  e = String(e || "").toLowerCase();
  if (/master|mstr/.test(e)) {
    return "Mastering engineer";
  } else if (/mix|\bmx\d/.test(e)) {
    return "Mix engineer";
  } else if (/\b(beat|inst|instrumental|prod)\b/.test(e)) {
    return "Producer";
  } else if (/rough|\bref\b|demo|vox|vocal|record|session|dry|bounce/.test(e)) {
    return "Recording engineer";
  } else {
    return null;
  }
}
// ====================================================================================================
// Credits
// ====================================================================================================
function suggestCredits(e, t) {
  const s = new Map();
  const a = String(ACCT || "").toLowerCase();
  const n = new Set([a, ...(window.MV?.inboxes?.() || []).map((e) => e.toLowerCase())]);
  const o = (e, t, a, n) => {
    const o = {
      role: e,
      who: t || "",
      name: a || (t ? nick(t) : "") || "",
      why: n,
      auto: true,
    };
    const i = ckey(o);
    if (s.has(i)) {
      s.get(i).why += " · " + n;
    } else {
      s.set(i, o);
    }
  };
  const i = new Map();
  const r = (e) =>
    String(e.who || "")
      .replace(/^[←→]\s*/, "")
      .trim()
      .toLowerCase();
  const l = (e) => e.sent || /^→/.test(e.who || "");
  for (const e of t.versions) {
    if (e.src !== "G" || !e.who || l(e)) {
      continue;
    }
    const t = r(e);
    if (!t || n.has(t)) {
      continue;
    }
    const s = roleFrom(e.name + " " + (e.subject || ""));
    i.set(t, (i.get(t) || 0) + 1);
    if (s) {
      o(s, t, "", `sent you “${e.name}” ${fmtD(e.date)}`);
    }
  }
  for (const [e, t] of i) {
    if (![...s.values()].some((t) => t.who === e)) {
      o("Other", e, "", `sent you ${t} version${t === 1 ? "" : "s"}`);
    }
  }
  const c = (e) =>
    e
      .replace(/[()\[\]]/g, "")
      .replace(/\b(mix|master|ref|v\d+|new|edit|final|demo|rough|unfinished)\b.*$/i, "")
      .trim();
  const d = (e) =>
    e && e.length < 27 && !(PROF ? !e.replace(new RegExp(RX_ART.source, "gi"), "").trim() : /^(lil\s*)?maj$/i.test(e));
  for (const e of t.versions) {
    const t = e.name.replace(/\.[a-z0-9]+$/i, "");
    for (const e of t.matchAll(/\b(?:ft\.?|feat\.?)\s+([^()\-]+?)(?=\)|\s+-|\s*\(|$)/gi)) {
      e[1]
        .split(/\s+(?:x|&|and)\s+|,/i)
        .map(c)
        .filter(d)
        .forEach((e) => o("Feature", "", e, "ft. in the file name"));
    }
    for (const e of t.matchAll(/\bprod\.?\s*(?:by\s+)?([^()\-]+?)(?=\)|\s+-|$)/gi)) {
      e[1]
        .split(/\s+(?:x|&|and)\s+|,/i)
        .map(c)
        .filter(d)
        .forEach((e) => o("Producer", "", e, "prod. in the file name"));
    }
  }
  const u = beatFor(t);
  if (u && u.beat) {
    const e = u.beat_name || u.beat;
    const t =
      e.match(/\(?\s*prod\.?\s*(?:by\s+)?([^()\-]+?)\s*\)?(?:$|\s-|\s\()/i) ||
      e.match(/^([^-]+?)\s+-\s+.*\btype beat\b/i);
    if (t && d(t[1].trim())) {
      o("Producer", "", t[1].trim(), "from the beat in the session, matched by sound");
    }
  }
  const p = sessionsFor(t);
  if (p.length) {
    o(
      "Project file",
      "",
      p[0].volume && p[0].volume !== "Mac" ? "You (drive “" + p[0].volume + "”)" : "You (" + macName() + ")",
      p[0].name + (p[0].modified ? ", saved " + fmtD(p[0].modified) : ""),
    );
  } else {
    const e = t.versions
      .filter(
        (e) =>
          e.src === "G" &&
          e.who &&
          !l(e) &&
          r(e) &&
          !n.has(r(e)) &&
          /rough|ref|demo|vox|mix|bounce|session/i.test(e.name),
      )
      .pop();
    if (e) {
      o("Project file", r(e), "", "probably with them: they sent the " + (/mix/i.test(e.name) ? "mixes" : "roughs"));
    }
  }
  return [...s.values()];
}
function creditsFor(e, t) {
  const s = noteOf(e) || {};
  const a = (s.credits || []).map((e) => ({
    ...e,
    ok: true,
  }));
  const n = new Set(s.creditsNo || []);
  const o = new Set(a.map(ckey));
  return [...a, ...suggestCredits(e, t).filter((e) => !o.has(ckey(e)) && !n.has(ckey(e)))];
}
function creditsPane(e, t) {
  const s = creditsFor(e, t);
  const a = s.length
    ? `<table class="ctab crd"><tbody>${s.map((t) => `<tr class="${t.ok ? "" : "sug"}"><td><b>${esc(t.role)}</b></td><td>${((e) => esc(e.name || nick(e.who) || e.who) + (e.who && (e.name || nick(e.who)) ? ` <span class="note">${esc(e.who)}</span>` : ""))(t)}${t.why ? `<div class="note">${t.ok ? "" : "Suggested: "}${esc(t.why)}</div>` : ""}</td><td class="cact">${t.ok ? `<button class="btn" type="button" data-crm="${esc(e)}" data-ck="${esc(ckey(t))}">Remove</button>` : `<button class="btn primary" type="button" data-cok="${esc(e)}" data-ck="${esc(ckey(t))}">Confirm</button><button class="btn" type="button" data-cno="${esc(e)}" data-ck="${esc(ckey(t))}">Not right</button>`}</td></tr>`).join("")}</tbody></table>`
    : '<p class="note">No credits yet. Add who recorded, mixed, mastered or produced it.</p>';
  const n = contacts()
    .slice(0, 300)
    .map((e) => `<option value="${esc(e.email)}">${esc(nick(e.email) || "")}</option>`)
    .join("");
  return `<div class="pane"><p class="note">Who did what on this song. Suggestions come from who emailed you each version, the file names, and where the project file is. Only confirmed credits count.</p>${a}\n    <form class="nrow cadd" data-cadd="${esc(e)}"><select name="role" aria-label="Role">${CROLES.map((e) => `<option>${esc(e)}</option>`).join("")}</select><input name="who" list="cpeople" placeholder="Name or email" aria-label="Name or email" required><datalist id="cpeople">${n}</datalist><button class="btn primary" type="submit">Add credit</button></form></div>`;
}
function creditsByPerson() {
  const e = new Map();
  for (const [t, s] of songs) {
    if (s.role !== "hidden") {
      for (const a of noteOf(t)?.credits || []) {
        const n = (a.who || a.name || "").toLowerCase();
        if (n) {
          if (!e.has(n)) {
            e.set(n, {
              who: a.who,
              name: a.name || nick(a.who) || a.who,
              items: [],
            });
          }
          e.get(n).items.push({
            role: a.role,
            title: s.title,
            k: t,
          });
        }
      }
    }
  }
  return [...e.values()].sort((e, t) => t.items.length - e.items.length);
}
function creditsSheet() {
  const e = [["Song", "Role", "Name", "Email", "Added"]];
  for (const [t, s] of songs) {
    for (const a of noteOf(t)?.credits || []) {
      e.push([s.title, a.role, a.name || nick(a.who) || "", a.who || "", a.at || ""]);
    }
  }
  return e
    .map((e) => e.map((e) => (/[",\n]/.test(e) ? '"' + String(e).replace(/"/g, '""') + '"' : e)).join(","))
    .join("\n");
}
$("out").addEventListener("click", (e) => {
  const t = e.target.closest("[data-cok]");
  const s = e.target.closest("[data-cno]");
  const a = e.target.closest("[data-crm]");
  const n = t || s || a;
  if (!n) {
    return;
  }
  const o = n.dataset.cok || n.dataset.cno || n.dataset.crm;
  const i = songs.get(o);
  const r = noteOf(o) || {};
  const l = n.dataset.ck;
  if (t) {
    const e = suggestCredits(o, i).find((e) => ckey(e) === l);
    if (e) {
      writeNote(o, {
        credits: [
          ...(r.credits || []),
          {
            role: e.role,
            who: e.who,
            name: e.name,
            why: e.why,
            at: new Date().toISOString().slice(0, 10),
          },
        ],
      });
    }
  }
  if (s) {
    writeNote(o, {
      creditsNo: [...new Set([...(r.creditsNo || []), l])],
    });
  }
  if (a) {
    writeNote(o, {
      credits: (r.credits || []).filter((e) => ckey(e) !== l),
    });
  }
  draw();
});
$("out").addEventListener("submit", (e) => {
  const t = e.target.closest("[data-cadd]");
  if (!t) {
    return;
  }
  e.preventDefault();
  const s = t.dataset.cadd;
  const a = noteOf(s) || {};
  const n = t.who.value.trim();
  if (!n) {
    return;
  }
  const o = /@/.test(n);
  writeNote(s, {
    credits: [
      ...(a.credits || []),
      {
        role: t.role.value,
        who: o ? n.toLowerCase() : "",
        name: o ? nick(n) || "" : n,
        why: "added by you",
        at: new Date().toISOString().slice(0, 10),
      },
    ],
  });
  draw();
});
let copying = false;
async function copyInboxSongs() {
  if (!copying && window.MV?.uploadToVault) {
    copying = true;
    try {
      const e = [];
      for (const t of songs.values()) {
        if (t.role === "artist" || t.role === "mix") {
          const s = new Set(t.versions.filter((e) => e.src === "V").map((e) => normName(e.name)));
          for (const a of t.versions) {
            if (a.acct && !s.has(normName(a.name))) {
              s.add(normName(a.name));
              e.push([t, a]);
            }
          }
        }
      }
      let t = 0;
      for (const [s, a] of e) {
        try {
          const n = await window.MV.attachment(a);
          await window.MV.uploadToVault(
            new File([n.bytes], a.name, {
              type: n.type,
            }),
            s.title,
          );
          t++;
          if (t % 5 == 0 || t === e.length) {
            toast(`Copying songs from ${a.acct} into your Vault · ${t} of ${e.length}`);
          }
        } catch (e) {
          if (e?.code === "needs_reauth" || /popup/i.test(e?.type || "")) {
            break;
          }
        }
      }
      if (t) {
        syncVault();
      }
    } finally {
      copying = false;
    }
  }
}
// ====================================================================================================
// Gmail sweep: finding new songs
// ====================================================================================================
// Emails the scans have already saved show at once, and the list updates while a scan is still running
// (a scan can take minutes, and a phone may pause it), instead of only when it finishes.
function gmailRowsUpdate() {
  const e = window.MV?.gmailRowsNow?.();
  if (!e) {
    return;
  }
  const t = e.length + ":" + (e[e.length - 1]?.mid || "");
  if (t !== gmailRowsUpdate.sig && e.length >= liveRows.length) {
    gmailRowsUpdate.sig = t;
    liveRows = e;
    buildModel();
    draw();
  }
}
// A song with nothing playable: look it up in Gmail right now and play what's found
const gmailLooked = new Set();
async function findInGmail(key, song) {
  if (!window.MV?.gmailFind || !song || gmailLooked.has(key) || OFFLINE) {
    return;
  }
  gmailLooked.add(key);
  // Search words for a name: the song part only (no artist, no "mix 2", "v3", file type...)
  const wordsOf = (name) => {
    const a = splitArtists(name);
    return VPAT.reduce((s, re) => s.replace(re, " "), String(a ? a.rest : name))
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .split(" ")
      .filter((w) => w.length > 1);
  };
  // Try, in order: the names of the bounces the session folder lists, then the song name, then the song name
  // with extra words dropped from the end ("Nails N Flight vivid edit" -> "Nails Flight"), never under 2 words
  // (or one long word).
  const tries = [];
  const add = (w) => {
    const q = w.slice(0, 6).join(" ");
    if (q && !tries.includes(q)) {
      tries.push(q);
    }
  };
  for (const v of song.versions) {
    for (const b of v.bounces || []) {
      add(wordsOf(b));
    }
  }
  const tw = wordsOf(song.title);
  for (let n = Math.min(tw.length, 6); n >= 1; n--) {
    if (n >= 2 || (tw[0] || "").length >= 5) {
      add(tw.slice(0, n));
    }
  }
  if (!tries.length) {
    return;
  }
  toast(`Looking for “${song.title}” in your Gmail…`);
  try {
    let n = 0;
    for (const q of tries.slice(0, 6)) {
      n = (await window.MV.gmailFind(q))?.found || 0;
      if (n) {
        break;
      }
    }
    if (!n) {
      toast(`No emailed copy of “${song.title}” found in Gmail.`);
      return;
    }
    gmailRowsUpdate.sig = "";
    gmailRowsUpdate();
    const t = songs.get(key) || [...songs.values()].find((x) => x.title === song.title);
    const v = t && mainVersion(key, t);
    if (v && playable(v)) {
      toast(`Found ${n} email${n > 1 ? "s" : ""} with “${song.title}”.`);
      unlockAudio();
      play(v, 0, key);
    } else {
      // found, but filed under a differently named song: point to it
      const other = [...songs.entries()].find(([k, x]) => k !== key && x.versions.some((y) => y.src === "G" && tries.some((q) => q.split(" ").every((w) => y.name.toLowerCase().includes(w.toLowerCase())))));
      toast(other ? `It’s in Gmail, listed as “${other[1].title}”. Search for that name.` : `Found it in Gmail, but couldn’t match it to this song yet.`);
    }
  } catch (e) {
    gmailLooked.delete(key);
    toast("Couldn’t search Gmail right now. Try again in a minute.");
  }
}
async function sweepGmail() {
  if (window.MV && !window.MV.onGmailRows) {
    let tm = 0;
    window.MV.onGmailRows = () => {
      clearTimeout(tm);
      tm = setTimeout(gmailRowsUpdate, 300);
    };
    gmailRowsUpdate();
  }
  if (!OFFLINE && navigator.onLine && window.MV?.gmailSince) {
    try {
      const e = await window.MV.gmailSince(D.swept || "2026-10-19");
      const t = e.map((e) => e.tid + e.name).join("|");
      if (t !== sweepGmail.sig) {
        sweepGmail.sig = t;
        liveRows = e;
        buildModel();
        draw();
      }
    } catch (e) {}
  }
}
async function sweepDrive() {
  if (!OFFLINE && navigator.onLine && mcp && !PROF) {
    try {
      const e = new Date(Date.parse((D.swept || "2026-10-19") + "T00:00:00Z") - 172800000)
        .toISOString()
        .replace(/\.\d+Z$/, "Z");
      const t = `(mimeType contains 'audio/' or title contains '.wav' or title contains '.mp3' or title contains '.m4a' or title contains '.aif' or title contains '.flac') and (createdTime > '${e}' or modifiedTime > '${e}')`;
      const s = String(ACCT || "")
        .toLowerCase()
        .replace(/\./g, "");
      const a = (await search(t))
        .filter((e) => AUDIO.test(e.title || "") && !/\[(vocals|drums|bass|other)\]/i.test(e.title))
        .map((e) => ({
          ...e,
          mine:
            e.ownedByMe ??
            String(e.owner || "")
              .toLowerCase()
              .replace(/\./g, "") === s,
        }));
      const n = a
        .map((e) => e.id)
        .sort()
        .join("|");
      if (n !== sweepDrive.sig) {
        const e = sweepDrive.sig != null ? a.filter((e) => !(sweepDrive.ids || new Set()).has(e.id)) : [];
        sweepDrive.sig = n;
        sweepDrive.ids = new Set(a.map((e) => e.id));
        driveRows = a;
        buildModel();
        draw();
        if (e.length) {
          toast(
            `${e.length} new song file${e.length === 1 ? "" : "s"} from Drive / email links: ${e
              .slice(0, 2)
              .map((e) => e.title)
              .join(", ")}${e.length > 2 ? "…" : ""}`,
          );
        }
      }
    } catch (e) {}
  }
}
addEventListener("mv-inboxes", async () => {
  sweepGmail.sig = "";
  await sweepGmail();
  copyInboxSongs();
});
setTimeout(sweepGmail, 1500);
setInterval(sweepGmail, 240000);
setTimeout(sweepDrive, 2500);
setInterval(sweepDrive, 240000);
addEventListener("focus", () => {
  if (Date.now() - (sweepDrive.at || 0) > 60000) {
    sweepDrive.at = Date.now();
    sweepDrive();
  }
});
addEventListener("focus", () => {
  if (Date.now() - (sweepGmail.at || 0) > 60000) {
    sweepGmail.at = Date.now();
    sweepGmail();
  }
});
const _sync0 = $("refresh").onclick;
$("refresh").onclick = () => {
  sweepGmail();
  if (_sync0) {
    _sync0();
  }
};
let bgOpen = false;
let bgLast = null;
const ago = (e) => {
  if (!e) {
    return "—";
  }
  const t = Math.round((Date.now() - new Date(e)) / 60000);
  if (t < 1) {
    return "just now";
  } else if (t < 60) {
    return t + " min ago";
  } else {
    return Math.round(t / 60) + " h ago";
  }
};
async function bgFetch() {
  if (OFFLINE || !navigator.onLine) {
    return null;
  }
  if (window.MV?.macStatus && !/Android|iPhone/i.test(navigator.userAgent)) {
    try {
      const e = await window.MV.macStatus();
      if (e.full && e.full.updated) {
        return {
          ...e.full,
          live: true,
        };
      }
    } catch (e) {}
  }
  if (!mcp) {
    return null;
  }
  try {
    const e = (await search(`parentId = '${D.vault.index}' and title = 'status.json'`))[0];
    if (!e) {
      return null;
    }
    const t = await mcp.callTool(
      DRIVE,
      "download_file_content",
      {
        fileId: e.id,
      },
      {
        cache: {
          staleTime: 30000,
        },
      },
    );
    return JSON.parse(
      new TextDecoder().decode(Uint8Array.from(atob(t.payload?.content || ""), (e) => e.charCodeAt(0))),
    );
  } catch (e) {
    return null;
  }
}
async function bgBar() {
  const e = await bgFetch();
  if (e) {
    bgLast = e;
  }
  const t = bgLast;
  let s = $("bgbar");
  if (!s) {
    s = document.createElement("div");
    s.id = "bgbar";
    s.className = "bgbar";
    document.querySelector("header.top .status").after(s);
    s.addEventListener("click", (e) => {
      if (e.target.closest(".bgsum")) {
        bgOpen = !bgOpen;
        bgBar();
      }
    });
  }
  if (!t) {
    s.innerHTML =
      '<button class="bgsum" type="button"><span class="mi"><i class="dot"></i>Background: waiting for your Mac to report in</span></button>';
    return;
  }
  if (t.mac_name || t.mac) {
    MACNAME = MACNAME || t.mac_name || t.mac;
  }
  if (t.settings?.bounce && String(t.settings.updated || "") > String(macSettings.updated || "")) {
    macSettings = {
      pause_all: !!t.settings.pause_all,
      bounce: {
        ...MS_DEFAULT.bounce,
        ...t.settings.bounce,
      },
      lyrics: {
        ...MS_DEFAULT.lyrics,
        ...(t.settings.lyrics || {}),
      },
      updated: t.settings.updated,
    };
  }
  const a = Date.now() - new Date(t.updated) > 240000;
  const n = t.lyrics || {};
  const o = t.autobounce || {};
  const i = t.watcher || {};
  const r = n.state
    ? n.state === "running"
      ? `transcribing “${n.song}”`
      : n.state === "paused"
        ? `paused · ${n.reason}`
        : "all caught up"
    : "not started";
  const l =
    o.state !== "running"
      ? "not connected"
      : o.bouncing?.length
        ? `bouncing “${o.bouncing[0]}”`
        : o.queued?.length
          ? `${o.queued.length} queued`
          : "ready";
  const c = (e, t) => `<i class="dot ${a ? "" : e ? "live" : t ? "warn" : ""}"></i>`;
  const d = [
    `<span class="mi"><b>${esc(t.mac_name || t.mac || "Mac")}</b></span>`,
    `<span class="mi">${c(true)}Watcher${i.recent?.[0] ? ` · last copy ${ago(i.recent[0].at)}` : ""}</span>`,
    `<span class="mi">${c(n.state === "running", n.state === "paused")}Lyrics · ${esc(r)}${n.todo ? ` · ${n.done || 0}/${n.todo}` : ""}</span>`,
    `<span class="mi">${c(o.state === "running", o.state !== "running")}AutoBounce · ${esc(l)}${o.errors?.length ? ` · ${o.errors.length} need attention` : ""}</span>`,
    `<span class="mi">${c(t.audiosearch?.state === "ready", t.audiosearch?.state === "indexing" || t.audiosearch?.state === "paused")}Audio search · ${t.audiosearch ? (t.audiosearch.state === "ready" ? `ready · ${t.audiosearch.files || 0} files` : t.audiosearch.state === "indexing" ? `indexing “${esc(t.audiosearch.song || "")}”` : esc(t.audiosearch.reason || t.audiosearch.state)) : "starting"}</span>`,
    `<span class="mi">${c(t.pro_tools)}Pro Tools ${t.pro_tools ? "open" : "closed"}</span>`,
    `<span class="mi muted">${a ? `${esc(t.mac_name || t.mac || "Mac")} offline or asleep · last seen ${ago(t.updated)}` : t.live ? "live" : `updated ${ago(t.updated)}`}${t.load == null || a ? "" : ` · CPU load ${t.load}`}</span>`,
  ];
  const u = bgOpen
    ? `<div class="bgdet">\n    <div><b>Watcher</b> copies new bounces into the Vault${i.since ? ` · running since ${fmtD(i.since)}` : ""}${i.renamed ? ` · renamed ${i.renamed} files to their original names` : ""}\n      <div class="note">Watching: ${(i.watching || []).map((e) => esc(e.replace(/^\/Users\/[^/]+/, "~"))).join(" · ") || "—"}</div>\n      ${(i.recent || []).length ? `<ul>${i.recent.map((e) => `<li>${esc(e.name)} <small>${ago(e.at)}</small></li>`).join("")}</ul>` : '<div class="note">No new bounces copied since it started.</div>'}</div>\n    <div><b>Lyrics</b> ${n.state === "running" ? `working on “${esc(n.song)}” · started ${ago(n.started)}` : n.state === "paused" ? `paused while ${esc(n.reason)}; runs when you step away` : n.state === "idle" ? "every song is transcribed" : "starting"}${n.todo ? ` · ${n.done || 0} of ${n.todo} songs on the new engine` : ""}</div>\n    <div><b>AutoBounce</b> ${o.state === "running" ? `${o.bouncing?.length ? `bouncing ${o.bouncing.map(esc).join(", ")}` : "idle"}${o.queued?.length ? ` · queued: ${o.queued.map(esc).join(", ")}` : ""}` : "not connected" + (o.error ? ` · ${esc(o.error)}` : "")}\n      ${(o.errors || []).length ? `<ul>${o.errors.map((e) => `<li>${esc(e.name)} <small>${esc(e.error || "")}</small></li>`).join("")}</ul>` : ""}</div>\n    ${macSettings.pause_all ? "<div><b>Paused by you.</b> Nothing runs in the background until you turn it back on in settings.</div>" : ""}<div><b>Pro Tools</b> ${t.pro_tools ? "open" : "closed"} · bounce requests go ${macSettings.bounce.when === "now" ? "<b>right away</b>" : `<b>when Pro Tools is free</b> (not playing, you away ${macSettings.bounce.free_idle_minutes} min${macSettings.bounce.switch_ok ? "" : ", no session open"})`} · lyrics ${macSettings.lyrics.when === "anytime" ? "anytime" : "only when you’re away"}</div>\n    <div class="nrow"><button class="btn primary" type="button" id="bgset">Bounce & lyrics settings</button></div>\n  </div>`
    : "";
  setTimeout(() => {
    const e = $("bgset");
    if (e) {
      e.onclick = openMacSettings;
    }
  });
  s.innerHTML = `<button class="bgsum" type="button" aria-expanded="${bgOpen}">${d.join("")}<span class="mi muted">${bgOpen ? "Hide" : "Details"}</span></button>${u}`;
}
$("bgbtn").onclick = openMacSettings;
if (PROF) {
  $("bgbtn").hidden = true;
}
setTimeout(bgBar, 2500);
setInterval(() => {
  if (!document.hidden) {
    bgBar();
  }
}, 30000);
const MS_DEFAULT = {
  pause_all: false,
  bounce: {
    when: "free",
    free_idle_minutes: 2,
    switch_ok: false,
    auto_on_save: false,
    auto_idle_minutes: 20,
    open_pro_tools: true,
    main_output: "",
  },
  lyrics: {
    when: "away",
    idle_minutes: 5,
  },
};
let macSettings = JSON.parse(JSON.stringify(MS_DEFAULT));
function openMacSettings() {
  const e = $("msform");
  const t = macSettings.bounce;
  const s = macSettings.lyrics;
  e.pause_all.checked = !!macSettings.pause_all;
  e.when.value = t.when;
  e.free_idle_minutes.value = Math.min(10, t.free_idle_minutes);
  e.auto_on_save.checked = t.auto_on_save;
  e.auto_idle_minutes.value = t.auto_idle_minutes;
  e.main_output.value = t.main_output || "";
  e.lwhen.value = s.when;
  e.lidle.value = s.idle_minutes;
  $("msnote").textContent = window.MV?.putIndexJSON
    ? "Your Mac picks these up within a minute, from anywhere."
    : "Open the " + APPNAME + " app to change these; this view can only read them.";
  $("mswatch").hidden = /Android|iPhone|iPad/i.test(navigator.userAgent);
  $("macset").showModal();
}
$("msclose").onclick = () => $("macset").close();
$("msform").addEventListener("submit", async (e) => {
  e.preventDefault();
  const t = e.target;
  macSettings = {
    pause_all: t.pause_all.checked,
    bounce: {
      when: t.when.value,
      free_idle_minutes: Math.min(10, +t.free_idle_minutes.value || 0),
      switch_ok: false,
      auto_on_save: t.auto_on_save.checked,
      auto_idle_minutes: +t.auto_idle_minutes.value || 20,
      open_pro_tools: true,
      main_output: t.main_output.value.trim(),
    },
    lyrics: {
      when: t.lwhen.value,
      idle_minutes: +t.lidle.value || 5,
    },
    updated: new Date().toISOString(),
  };
  notes.set("macSettings", macSettings);
  if (ndb && uid) {
    try {
      await ndb
        .collection("data/users/" + uid)
        .doc("macSettings")
        .set(macSettings);
    } catch (e) {}
  }
  try {
    await window.MV?.putIndexJSON?.("mac-settings.json", macSettings);
    toast("Saved. Your Mac applies it within a minute.");
  } catch (e) {
    toast("Couldn’t reach your Drive: " + (e?.message || e?.code));
  }
  $("macset").close();
});
const FP = (() => {
  const e = 8000;
  const t = 1024;
  const s = 256;
  const a = 480;
  const n = new Float32Array(t);
  for (let e = 0; e < t; e++) {
    n[e] = 0.5 - Math.cos((Math.PI * 2 * e) / 1023) * 0.5;
  }
  const o = new Uint32Array(t);
  for (let e = 0, s = 0; e < t; e++) {
    o[e] = s;
    let t = 512;
    while (s & t) {
      s ^= t;
      t >>= 1;
    }
    s |= t;
  }
  const i = new Float64Array(512);
  const r = new Float64Array(512);
  for (let e = 0; e < 512; e++) {
    i[e] = Math.cos((Math.PI * 2 * e) / t);
    r[e] = -Math.sin((Math.PI * 2 * e) / t);
  }
  function l(e, s) {
    const n = new Float64Array(t);
    const l = new Float64Array(t);
    for (let s = 0; s < t; s++) {
      n[o[s]] = e[s];
    }
    for (let e = 2; e <= t; e <<= 1) {
      const s = e >> 1;
      const a = t / e;
      for (let o = 0; o < t; o += e) {
        for (let e = 0, t = 0; e < s; e++, t += a) {
          const a = o + e;
          const c = a + s;
          const d = n[c] * i[t] - l[c] * r[t];
          const u = n[c] * r[t] + l[c] * i[t];
          n[c] = n[a] - d;
          l[c] = l[a] - u;
          n[a] += d;
          l[a] += u;
        }
      }
    }
    for (let e = 0; e < a; e++) {
      s[e] = Math.log(Math.hypot(n[e], l[e]) + 0.000001);
    }
  }
  function c(e) {
    if (e.length < t) {
      return [];
    }
    const o = 1 + Math.floor((e.length - t) / s);
    const i = [];
    const r = new Float64Array(t);
    for (let c = 0; c < o; c++) {
      for (let a = 0; a < t; a++) {
        r[a] = e[c * s + a] * n[a];
      }
      const o = new Float32Array(a);
      l(r, o);
      let d = 0;
      for (let e = 0; e < a; e++) {
        d += o[e];
      }
      d /= a;
      for (let e = 0; e < a; e++) {
        o[e] -= d;
      }
      i.push(o);
    }
    return i;
  }
  function d(e) {
    const t = e.length;
    if (!t) {
      return [];
    }
    const s = e.map((e) => {
      const t = new Float32Array(a);
      for (let s = 0; s < a; s++) {
        let n = e[s];
        for (let t = 1; t <= 12; t++) {
          if (s - t >= 0 && e[s - t] > n) {
            n = e[s - t];
          }
          if (s + t < a && e[s + t] > n) {
            n = e[s + t];
          }
        }
        t[s] = n;
      }
      return t;
    });
    const n = [];
    for (let o = 0; o < t; o++) {
      for (let i = 8; i < a; i++) {
        const a = e[o][i];
        if (a <= 0.5) {
          continue;
        }
        let r = s[o][i];
        for (let e = 1; e <= 6; e++) {
          if (o - e >= 0 && s[o - e][i] > r) {
            r = s[o - e][i];
          }
          if (o + e < t && s[o + e][i] > r) {
            r = s[o + e][i];
          }
        }
        if (a === r) {
          n.push([o, i, a]);
        }
      }
    }
    const o = Math.max(1, Math.round(31.25));
    const i = [];
    for (let e = 0; e < t; e += o) {
      const t = n.map((e, t) => t).filter((t) => n[t][0] >= e && n[t][0] < e + o);
      if (t.length > 40) {
        t.sort((e, t) => n[t][2] - n[e][2] || e - t);
        t.length = 40;
      }
      i.push(...t);
    }
    return i
      .map((e) => n[e])
      .sort((e, t) => e[0] - t[0] || e[1] - t[1])
      .map(([e, t]) => [e, t]);
  }
  function u(e) {
    const t = [];
    for (let s = 0; s < e.length; s++) {
      const [a, n] = e[s];
      let o = 0;
      for (let i = s + 1; i < e.length; i++) {
        const [s, r] = e[i];
        const l = s - a;
        if (l <= 0) {
          continue;
        }
        if (l > 63) {
          break;
        }
        const c = r - n;
        if (!(Math.abs(c) > 127) && (t.push([((n << 15) | ((c + 128) << 6) | l) >>> 0, a]), ++o >= 8)) {
          break;
        }
      }
    }
    return t;
  }
  return {
    SR: e,
    HOP: s,
    spectrogram: c,
    peaks: d,
    hashes: u,
    decode: async function (t, s = 30) {
      const a = await t.arrayBuffer();
      const n = new (window.AudioContext || window.webkitAudioContext)();
      let o;
      try {
        o = await n.decodeAudioData(a.slice(0));
      } catch (a) {
        n.close?.();
        return (async function (t, s = 15) {
          const a = document.createElement(t.type.startsWith("video") ? "video" : "audio");
          a.src = URL.createObjectURL(t);
          a.playsInline = true;
          await new Promise((e, t) => {
            a.onloadedmetadata = e;
            a.onerror = () => t(new Error("This file type can’t be read here."));
          });
          const n = new (window.AudioContext || window.webkitAudioContext)({
            sampleRate: 48000,
          });
          const o = n.createMediaElementSource(a);
          const i = n.createScriptProcessor(4096, 1, 1);
          const r = n.createGain();
          r.gain.value = 0;
          const l = [];
          i.onaudioprocess = (e) => l.push(new Float32Array(e.inputBuffer.getChannelData(0)));
          o.connect(i);
          i.connect(r);
          r.connect(n.destination);
          await a.play();
          await new Promise((e) => {
            a.onended = e;
            setTimeout(e, Math.min(s, a.duration || s) * 1000 + 300);
          });
          a.pause();
          i.disconnect();
          await n.close();
          const c = l.reduce((e, t) => e + t.length, 0);
          const d = new Float32Array(c);
          let u = 0;
          for (const e of l) {
            d.set(e, u);
            u += e.length;
          }
          const p = new OfflineAudioContext(1, Math.ceil((c / 48000) * e), e);
          const m = p.createBuffer(1, c, 48000);
          m.copyToChannel(d, 0);
          const f = p.createBufferSource();
          f.buffer = m;
          f.connect(p.destination);
          f.start();
          return (await p.startRendering()).getChannelData(0);
        })(t, s);
      } finally {
        n.close?.();
      }
      const i = Math.min(o.duration, s);
      const r = new OfflineAudioContext(1, Math.ceil(i * e), e);
      const l = r.createBufferSource();
      l.buffer = o;
      l.connect(r.destination);
      l.start(0, 0, i);
      return (await r.startRendering()).getChannelData(0);
    },
    fingerprint: (e) => u(d(c(e))),
  };
})();
const AS_URL = "http://127.0.0.1:47649/match";
function idSay(e) {
  $("idout").innerHTML = e;
}
// ====================================================================================================
// Identify a song
// ====================================================================================================
async function identify(e, t) {
  if (e.length < FP.SR * 3) {
    idSay('<p class="note">That’s under 3 seconds of sound. Try a longer clip.</p>');
    return;
  }
  idSay(`<p class="note"><span class="spin"></span>Reading ${esc(t)}…</p>`);
  const s = FP.fingerprint(e);
  let a = null;
  let n = "";
  if (!/Android|iPhone|iPad/i.test(navigator.userAgent)) {
    try {
      const e = await fetch(AS_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Maj-Vault": "1",
        },
        body: JSON.stringify({
          hashes: s,
        }),
      });
      a = await e.json();
      n = "this Mac";
    } catch (e) {}
  }
  if (!a) {
    if (!mcp) {
      idSay(`<p class="note">Open the ${APPNAME} app to search by sound.</p>`);
      return;
    }
    idSay('<p class="note"><span class="spin"></span>Asking your Mac through Drive. This takes 5–30 seconds…</p>');
    try {
      const e = await getQueueFolder(true);
      const t = "q" + Date.now().toString(36);
      await mcp.callTool(
        DRIVE,
        "create_file",
        {
          title: t + ".fpq",
          parentId: e,
          contentMimeType: "application/json",
          disableConversionToGoogleType: true,
          base64Content: btoa(
            JSON.stringify({
              hashes: s,
            }),
          ),
        },
        {
          cache: false,
        },
      );
      for (let s = 0; s < 40 && !a; s++) {
        await new Promise((e) => setTimeout(e, 2500));
        const s = (await search(`parentId = '${e}' and title = '${t}.fpr'`))[0];
        if (s) {
          const e = await mcp.callTool(
            DRIVE,
            "download_file_content",
            {
              fileId: s.id,
            },
            {
              cache: false,
            },
          );
          a = JSON.parse(
            new TextDecoder().decode(Uint8Array.from(atob(e.payload?.content || ""), (e) => e.charCodeAt(0))),
          );
        }
      }
      n = "your Mac";
    } catch (e) {
      idSay(`<p class="note">Couldn’t reach your Drive: ${esc(e?.message || e?.code || "")}</p>`);
      return;
    }
    if (!a) {
      idSay('<p class="note">Your Mac didn’t answer. It may be asleep or offline. Check the Background bar.</p>');
      return;
    }
  }
  if (!a.ok) {
    idSay(`<p class="note">${esc(a.message || "No answer")}</p>`);
    return;
  }
  const o = (a.results || []).filter((e) => e.confidence !== "weak");
  if (!o.length) {
    idSay(
      `<p class="note">No match in your ${a.files || ""} songs. If it’s new, your Mac indexes it within a few minutes of it landing in the Vault.</p>`,
    );
    return;
  }
  const i = (e) => Math.floor(e / 60) + ":" + String(Math.floor(e % 60)).padStart(2, "0");
  idSay(
    o
      .map((e, t) => {
        const s = [...songs.keys()].find((t) => t.endsWith("|" + songKey(e.f)) || t.endsWith("|" + songKey(e.s)));
        return `<div class="idres ${t ? "" : "top"}"><div><b>${esc(s ? songs.get(s).title : e.s)}</b> <span class="b ${e.confidence === "strong" ? "v" : "g"}">${e.confidence} match</span><div class="note">${esc(e.f)} · at ${i(e.at)} · found by ${n}</div></div>${s ? `<button class="btn primary" type="button" data-idgo="${esc(s)}" data-idf="${esc(e.f)}" data-idat="${e.at}">Play from ${i(e.at)}</button>` : ""}</div>`;
      })
      .join(""),
  );
}
$("idout").addEventListener("click", (e) => {
  const t = e.target.closest("[data-idgo]");
  if (!t) {
    return;
  }
  const s = t.dataset.idgo;
  const a = songs.get(s);
  $("ident").close();
  jumpTo(s);
  const n = a.versions.find((e) => normName(e.name) === normName(t.dataset.idf) && playable(e)) || bestLatest(a);
  if (n) {
    unlockAudio();
    play(n, +t.dataset.idat, s);
  }
});
$("idbtn").onclick = () => {
  idSay("");
  $("ident").showModal();
};
$("idclose").onclick = () => {
  stopListen();
  $("ident").close();
};
$("idfile").addEventListener("change", async (e) => {
  const t = e.target.files[0];
  e.target.value = "";
  if (t) {
    try {
      identify(await FP.decode(t, 30), "“" + t.name + "”");
    } catch (e) {
      idSay(`<p class="note">Couldn’t read that file: ${esc(e?.message || "")}</p>`);
    }
  }
});
let listenStop = null;
function stopListen() {
  if (listenStop) {
    listenStop();
  }
  listenStop = null;
}
$("idrec").onclick = async () => {
  if (listenStop) {
    stopListen();
    return;
  }
  let e;
  try {
    e = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: true,
      },
    });
  } catch (e) {
    idSay(
      `<p class="note">Microphone isn’t allowed here. Pick a clip instead, or allow the mic for ${APPNAME} in your browser settings.</p>`,
    );
    return;
  }
  const t = new (window.AudioContext || window.webkitAudioContext)();
  const s = t.createMediaStreamSource(e);
  const a = t.createScriptProcessor(4096, 1, 1);
  const n = t.createGain();
  n.gain.value = 0;
  const o = [];
  const i = $("idlevel");
  const r = i.getContext("2d");
  let l = false;
  a.onaudioprocess = (e) => {
    const t = e.inputBuffer.getChannelData(0);
    o.push(new Float32Array(t));
    let s = 0;
    for (const e of t) {
      s = Math.max(s, Math.abs(e));
    }
    i.width = i.clientWidth;
    r.clearRect(0, 0, i.width, i.height);
    r.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--accent");
    r.fillRect(0, 8, i.width * Math.min(1, s * 1.6), 20);
  };
  s.connect(a);
  a.connect(n);
  n.connect(t.destination);
  const c = Date.now();
  const d = setInterval(() => {
    $("idrect").textContent = `Listening… ${Math.max(0, 10 - Math.floor((Date.now() - c) / 1000))} s · tap to stop`;
  }, 250);
  $("idrec").classList.add("on");
  idSay('<p class="note">Hold your phone near the speaker.</p>');
  const u = async () => {
    if (l) {
      return;
    }
    l = true;
    clearInterval(d);
    a.disconnect();
    e.getTracks().forEach((e) => e.stop());
    $("idrec").classList.remove("on");
    $("idrect").textContent = "Listen (10 s)";
    const s = t.sampleRate;
    await t.close();
    const n = o.reduce((e, t) => e + t.length, 0);
    const i = new Float32Array(n);
    let r = 0;
    for (const e of o) {
      i.set(e, r);
      r += e.length;
    }
    const c = new OfflineAudioContext(1, Math.max(1, Math.ceil((n / s) * FP.SR)), FP.SR);
    const u = c.createBuffer(1, Math.max(1, n), s);
    u.copyToChannel(i, 0);
    const p = c.createBufferSource();
    p.buffer = u;
    p.connect(c.destination);
    p.start();
    identify((await c.startRendering()).getChannelData(0), "what I heard");
  };
  listenStop = u;
  setTimeout(() => {
    if (listenStop === u) {
      listenStop = null;
      u();
    }
  }, 10000);
};
setTimeout(() => {
  try {
    const e = new URLSearchParams(location.search).get("song");
    if (e && songs.has(e)) {
      jumpTo(e);
      toast("Tap the song name to play it.");
      history.replaceState(null, "", location.pathname);
    }
  } catch (e) {}
}, 800);
const OFFLINE = !!window.MV_OFFLINE;
const OFFKEY = window.MV_CLIENTS || (window.MV_CONFIG || {}).mode === "clients" ? "mc-" : "";
const OFF_CAPS = [0, 250, 500, 1000, 2000];
const localWhen = (e) => {
  try {
    return new Date(e).toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch (t) {
    return String(e).slice(0, 16);
  }
};
const offPrefs = (() => {
  const e = {
    cap: 500,
    auto: true,
    wifi: true,
  };
  try {
    return {
      ...e,
      ...JSON.parse(localStorage.getItem("mv-offline") || "{}"),
    };
  } catch (t) {
    return e;
  }
})();
const saveOffPrefs = () => {
  try {
    localStorage.setItem("mv-offline", JSON.stringify(offPrefs));
  } catch (e) {}
};
let offIdx = {};
const offReady = (async () => {
  try {
    offIdx = (await metaGet("audio-index")) || {};
  } catch (e) {
    offIdx = {};
  }
})();
const offUsed = () => Object.values(offIdx).reduce((e, t) => e + (t.size || 0), 0);
const isSaved = (e) => !!e && !!offIdx[normName(e.name)];
const songSaved = (e) => e.versions.some(isSaved);
let offSaveT = null;
const offFlush = () => {
  clearTimeout(offSaveT);
  offSaveT = setTimeout(() => metaPut("audio-index", offIdx), 400);
};
async function offEvict(e = 0) {
  const t = offPrefs.cap * 1000000;
  let s = offUsed();
  for (const [a] of Object.entries(offIdx).sort((e, t) => (e[1].at || "").localeCompare(t[1].at || ""))) {
    if (s + e <= t) {
      break;
    }
    s -= offIdx[a].size || 0;
    delete offIdx[a];
    await idbDo("audio", "readwrite", (e) => e.delete(a));
  }
  offFlush();
}
async function offKeep(e, t) {
  if (!offPrefs.cap || !t || !t.size) {
    return false;
  }
  const s = normName(e.name);
  const a = offPrefs.cap * 1000000;
  return (
    !(t.size > a * 0.2) &&
    (offIdx[s] || (await offEvict(t.size)),
    await cachePut(s, t),
    (offIdx[s] = {
      size: t.size,
      at: new Date().toISOString(),
      name: e.name,
    }),
    offFlush(),
    true)
  );
}
const offTouch = (e) => {
  const t = normName(e.name);
  if (offIdx[t]) {
    offIdx[t].at = new Date().toISOString();
    offFlush();
  }
};
const onWifi = () => {
  const e = navigator.connection;
  return !e || !e.type || (!/cellular/.test(e.type) && !e.saveData);
};
function offPick(e, t) {
  let s = null;
  try {
    s = mainVersion(e, t);
  } catch (e) {}
  if (!s) {
    return null;
  }
  const a = (e) => Date.parse(e.date || 0) || 0;
  return (
    t.versions
      .filter(
        (e) =>
          playable(e) &&
          Math.abs(a(e) - a(s)) < 1800000 &&
          songKey(e.name) === songKey(s.name) &&
          !speedInfo(e.name) == !speedInfo(s.name),
      )
      .sort(
        (e, t) =>
          /\.(mp3|m4a)$/i.test(t.name) - /\.(mp3|m4a)$/i.test(e.name) ||
          (e.size || 9000000000) - (t.size || 9000000000),
      )[0] || s
  );
}
let offBusy = false;
async function offAuto() {
  await offReady;
  if (
    !OFFLINE &&
    !offBusy &&
    offPrefs.auto &&
    offPrefs.cap &&
    navigator.onLine &&
    (!offPrefs.wifi || onWifi()) &&
    mcp
  ) {
    offBusy = true;
    try {
      const e = offPrefs.cap * 1000000 * 0.6;
      const t = [...songs]
        .filter(([, e]) => e.role === "artist" && e.versions.some(playable))
        .sort((e, t) => (t[1].last || "").localeCompare(e[1].last || ""))
        .slice(0, 25);
      for (const [s, a] of t) {
        if (!navigator.onLine || (document.hidden && !navigator.onLine)) {
          break;
        }
        const t = offPick(s, a);
        if (t && !isSaved(t)) {
          if (offUsed() + (t.size || 8000000) > e) {
            break;
          }
          try {
            const e = await fetchAudio(t);
            await offKeep(t, e);
          } catch (e) {}
          await new Promise((e) => setTimeout(e, 1500));
        }
      }
    } finally {
      offBusy = false;
      offBar();
    }
  }
}
function offAfterPlay(e) {
  if (OFFLINE || !offPrefs.cap || isSaved(e) || (offPrefs.wifi && !onWifi())) {
    offTouch(e);
  } else {
    setTimeout(async () => {
      if (nowV === e) {
        try {
          await offKeep(e, await fetchAudio(e));
          offBar();
          markSaved();
        } catch (e) {}
      }
    }, 4000);
  }
}
const markSaved = () =>
  document.querySelectorAll("#out .song").forEach((e) => {
    const t = songs.get(e.dataset.k);
    e.classList.toggle("saved", !!t && !!songSaved(t));
  });
let snapT = null;
function offSnapshot() {
  if (!OFFLINE && window.MV) {
    clearTimeout(snapT);
    snapT = setTimeout(async () => {
      try {
        const e = {
          at: new Date().toISOString(),
          email: window.MV_EMAIL || "",
          D: D,
          liveRows: liveRows,
          vaultFiles: vaultFiles,
          driveRows: driveRows,
          sessions: sessions,
          sessVols: sessVols,
          sessUpdated: sessUpdated,
          MACNAME: MACNAME,
          manifest: [...manifest.entries()],
          analysis: anIdx.size
            ? {
                updated: anUpdated,
                files: Object.fromEntries(anIdx),
              }
            : null,
          beats: beatsIdx,
          waves: [...wavesIdx.entries()],
          notesDocs: window.MV?.notesDump?.() || null,
          albumsDoc: albumsDoc,
          mailPeople: mailPeople,
        };
        const t = await new Response(
          new Blob([JSON.stringify(e)]).stream().pipeThrough(new CompressionStream("gzip")),
        ).blob();
        await metaPut(OFFKEY + "offline-snapshot", t);
        await metaPut(OFFKEY + "offline-at", {
          at: e.at,
          email: e.email,
          songs: songs.size,
          bytes: t.size,
        });
        offBar();
      } catch (e) {}
    }, 3000);
  }
}
function offRestore(e) {
  const t = e || window.MV_OFFLINE;
  if (t) {
    liveRows = t.liveRows || [];
    vaultFiles = t.vaultFiles || [];
    driveRows = t.driveRows || [];
    sessions = t.sessions || sessions;
    sessVols = t.sessVols || sessVols;
    sessUpdated = t.sessUpdated || "";
    if (t.MACNAME) {
      MACNAME = t.MACNAME;
    }
    manifest = new Map(t.manifest || []);
    beatsIdx = t.beats || {};
    for (const [e, s] of t.waves || []) {
      wavesIdx.set(e, s);
    }
    if (t.analysis) {
      setAnalysis(t.analysis);
    }
    if (t.albumsDoc) {
      albumsDoc = t.albumsDoc;
    }
    if (t.mailPeople) {
      mailPeople = t.mailPeople;
    }
  }
}
function offBar() {
  const e = $("offinfo");
  if (!e) {
    return;
  }
  const t = Object.keys(offIdx).length;
  const s = offUsed() / 1000000;
  e.textContent = t ? String(t) : "";
  e.title = `${t} song${t === 1 ? "" : "s"} saved offline · ${s < 1 ? s.toFixed(1) : Math.round(s)} of ${offPrefs.cap || 0} MB`;
}
async function openOffline() {
  await offReady;
  const e = await metaGet(OFFKEY + "offline-at").catch(() => null);
  const t = await navigator.storage?.estimate?.().catch(() => null);
  const s = $("offdlg");
  const a = Object.values(offIdx).sort((e, t) => (t.at || "").localeCompare(e.at || ""));
  s.querySelector("#offbody").innerHTML =
    `\n    <p class="note">${e ? `Your whole list (every song, version, note and album) is saved on this device as of ${esc(localWhen(e.at))}, so it opens and searches with no connection. It takes ${(e.bytes / 1000000).toFixed(1)} MB.` : "Your list is saved on this device after the next sync."}</p>\n    <label>Space for songs to play offline<select id="offcap">${OFF_CAPS.map((e) => `<option value="${e}"${e === offPrefs.cap ? " selected" : ""}>${e ? (e >= 1000 ? e / 1000 + " GB" : e + " MB") : "None (list only)"}</option>`).join("")}</select></label>\n    <label class="ck"><input type="checkbox" id="offauto"${offPrefs.auto ? " checked" : ""}> Save my newest songs automatically (up to 25, smallest version of each)</label>\n    <label class="ck"><input type="checkbox" id="offwifi"${offPrefs.wifi ? " checked" : ""}> Only download on Wi-Fi</label>\n    <p class="note">${a.length} song${a.length === 1 ? "" : "s"} saved, ${(offUsed() / 1000000).toFixed(0)} MB${t && t.quota ? ` · this device lets the app use up to ${(t.quota / 1000000000).toFixed(1)} GB` : ""}. Songs you played longest ago are removed first when it's full.</p>\n    <div class="offlist">${a
      .slice(0, 40)
      .map((e) => `<div>${esc(e.name)} <small class="note">${(e.size / 1000000).toFixed(1)} MB</small></div>`)
      .join(
        "",
      )}${a.length > 40 ? `<div class="note">and ${a.length - 40} more</div>` : ""}</div>\n    <div class="nrow"><button class="btn" type="button" id="offnow"${OFFLINE ? " disabled" : ""}>Save newest songs now</button><button class="btn" type="button" id="offclear">Remove saved songs</button></div>`;
  s.querySelector("#offcap").onchange = async (e) => {
    offPrefs.cap = +e.target.value;
    saveOffPrefs();
    await offEvict(0);
    openOffline();
    offBar();
  };
  s.querySelector("#offauto").onchange = (e) => {
    offPrefs.auto = e.target.checked;
    saveOffPrefs();
  };
  s.querySelector("#offwifi").onchange = (e) => {
    offPrefs.wifi = e.target.checked;
    saveOffPrefs();
  };
  s.querySelector("#offnow").onclick = () => {
    const e = offPrefs.wifi;
    offPrefs.wifi = false;
    offAuto().finally(() => {
      offPrefs.wifi = e;
      openOffline();
      markSaved();
    });
    toast("Saving your newest songs…");
  };
  s.querySelector("#offclear").onclick = async () => {
    for (const e of Object.keys(offIdx)) {
      await idbDo("audio", "readwrite", (t) => t.delete(e));
    }
    offIdx = {};
    offFlush();
    fetched.clear();
    openOffline();
    offBar();
    markSaved();
    toast("Saved songs removed. Your list stays available offline.");
  };
  if (!s.open) {
    s.showModal();
  }
}
(() => {
  const e = document.querySelector("header .status");
  if (!e || !window.MV) {
    return;
  }
  const t = Object.assign(document.createElement("button"), {
    className: "kbd",
    type: "button",
    id: "offbtn",
    title: "Offline songs and space",
  });
  t.innerHTML = '<span id="offinfo">Offline</span>';
  t.onclick = openOffline;
  e.append(t);
  offReady.then(offBar);
  const s = Object.assign(document.createElement("dialog"), {
    id: "offdlg",
    className: "dlg",
  });
  s.innerHTML =
    '<div class="dlg"><h2>Offline</h2><div id="offbody"></div><div class="acts"><button class="btn" type="button" id="offclose">Done</button></div></div>';
  document.body.append(s);
  s.querySelector("#offclose").onclick = () => s.close();
  try {
    navigator.storage?.persist?.();
  } catch (e) {}
  addEventListener("online", () => {
    if (OFFLINE) {
      $("banner").innerHTML =
        '<div class="banner">You’re back online. <button class="btn" type="button" onclick="location.reload()">Reload to sync</button></div>';
    } else {
      setTimeout(offAuto, 5000);
    }
  });
  addEventListener("offline", () => {
    if (!OFFLINE) {
      toast("You’re offline. Saved songs (⬇) still play; everything else is in your list.");
    }
  });
})();
(() => {
  const e = {
    refresh: ["refresh", "Refresh"],
    askbtn: ["spark", "Ask the Vault"],
    bgbtn: ["cpu", "Background work on your Mac"],
    impbtn: ["plus", "Add songs from this device"],
    cmdbtn: ["search", "Jump to (⌘K)"],
    vocbtn: ["book", "Lyrics dictionary"],
    idbtn: ["ear", "Identify a song"],
    offbtn: ["cloud", "Offline"],
  };
  const t = (t) => {
    if (!t || t.dataset.ico) {
      return;
    }
    let s = e[t.id];
    if (!s && /^\s*settings\s*$/i.test(t.textContent)) {
      s = ["gear", "Settings"];
    }
    if (!s) {
      return;
    }
    t.dataset.ico = 1;
    t.classList.add("hib");
    t.title = s[1];
    t.setAttribute("aria-label", s[1]);
    const a = t.id === "offbtn" ? t.querySelector("#offinfo") : null;
    t.innerHTML = ICON[s[0]] || "";
    if (a) {
      a.classList.add("hibn");
      t.append(a);
    }
  };
  const s = document.querySelector("header .status");
  if (s) {
    s.querySelectorAll("button, label").forEach(t);
    new MutationObserver((e) => e.forEach((e) => e.addedNodes.forEach((e) => e.nodeType === 1 && t(e)))).observe(s, {
      childList: true,
    });
  }
})();
let popEl = null;
function closePop() {
  if (popEl) {
    popEl.remove();
    popEl = null;
    document.removeEventListener("pointerdown", popOutside, true);
  }
}
// ====================================================================================================
// Menus and pop-ups
// ====================================================================================================
function popOutside(e) {
  if (!!popEl && !popEl.contains(e.target) && !e.target.closest(".popbtn,[data-qadd]")) {
    closePop();
  }
}
function popMenu(e, t, s, a = {}) {
  closePop();
  const n = matchMedia("(max-width:640px)").matches;
  const o = a.search !== false && t.filter((e) => !e.sep && !e.head).length > 8;
  popEl = document.createElement("div");
  popEl.className = "pop" + (n ? " sheet" : "");
  popEl.setAttribute("role", "menu");
  popEl.innerHTML = `${a.title ? `<div class="pophd">${esc(a.title)}</div>` : ""}${o ? '<input class="popq" type="search" placeholder="Search" aria-label="Search">' : ""}<div class="popl">${t.map((e, t) => (e.sep ? "<hr>" : e.head ? `<div class="poph">${esc(e.head)}</div>` : `<button type="button" role="menuitem" class="popi${e.on ? " on" : ""}${e.add ? " add" : ""}" data-i="${t}">${e.icon ? `<span class="popic">${e.icon}</span>` : ""}<span class="popt">${esc(e.label)}${e.note ? `<small>${esc(e.note)}</small>` : ""}</span>${e.on ? '<span class="popck">✓</span>' : ""}</button>`)).join("")}</div>`;
  ([...document.querySelectorAll("dialog[open]")].pop() || document.body).append(popEl);
  if (!n) {
    const t = e.getBoundingClientRect();
    const s = Math.max(220, Math.min(320, popEl.offsetWidth));
    const a = popEl.offsetHeight;
    let n = Math.min(innerWidth - s - 10, Math.max(10, t.right - s));
    let o = t.bottom + 6;
    if (o + a > innerHeight - 10) {
      o = Math.max(10, t.top - a - 6);
    }
    Object.assign(popEl.style, {
      left: n + "px",
      top: o + "px",
      width: s + "px",
    });
  }
  const i = popEl.querySelector(".popq");
  if (i) {
    i.focus();
    i.oninput = () => {
      const e = i.value.toLowerCase();
      popEl
        .querySelectorAll(".popi")
        .forEach((t) => (t.hidden = !t.textContent.toLowerCase().includes(e) && !t.classList.contains("add")));
    };
  } else {
    popEl.querySelector(".popi")?.focus({
      preventScroll: true,
    });
  }
  popEl.addEventListener("click", (e) => {
    const a = e.target.closest(".popi");
    if (!a) {
      return;
    }
    const n = t[+a.dataset.i];
    closePop();
    s(n);
  });
  popEl.addEventListener("keydown", (t) => {
    const s = [...popEl.querySelectorAll(".popi:not([hidden])")];
    const a = s.indexOf(document.activeElement);
    if (t.key === "Escape") {
      t.preventDefault();
      t.stopPropagation();
      closePop();
      e.focus?.();
    } else if (t.key === "ArrowDown") {
      t.preventDefault();
      (s[a + 1] || s[0])?.focus();
    } else if (t.key === "ArrowUp") {
      t.preventDefault();
      (s[a - 1] || s[s.length - 1])?.focus();
    } else if (t.key === "Enter" && document.activeElement === i) {
      t.preventDefault();
      s[0]?.click();
    }
  });
  setTimeout(() => document.addEventListener("pointerdown", popOutside, true), 0);
}
const POPSEL =
  "#monin, #stfmt, #mxfmt, select.mvsel, select.oadd, select.asg, #stalb, #stmood, select[data-cmerge], #sort, #csort, #cvmood, #pcmp, #offcap, #vxfmt, select[data-nf], #voct, select[name=role]";
function popSelect(e) {
  if (e.dataset.pop) {
    return;
  }
  e.dataset.pop = 1;
  const t = document.createElement("button");
  t.type = "button";
  t.className = "popbtn" + (e.classList.contains("mvsel") ? " more" : "");
  t.setAttribute("aria-haspopup", "menu");
  t.setAttribute("aria-label", e.getAttribute("aria-label") || e.title || "Choose");
  const s = () => {
    const t = e.options[e.selectedIndex] || e.options[0];
    if (e.classList.contains("mvsel")) {
      return "⋯";
    } else if (t) {
      return t.textContent;
    } else {
      return "";
    }
  };
  t.innerHTML = `<span>${esc(s())}</span>${e.classList.contains("mvsel") ? "" : '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'}`;
  e.after(t);
  e.classList.add("popsrc");
  const a = () => {
    const a = t.querySelector("span");
    const l = s();
    if (a && a.textContent !== l) {
      a.textContent = l;
    }
    if (t.hidden !== e.hidden) {
      t.hidden = e.hidden;
    }
  };
  e._relabel = a;
  e.addEventListener("change", a);
  new MutationObserver(a).observe(e, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["hidden", "disabled"],
  });
  t.onclick = (a) => {
    a.stopPropagation();
    const n = e.options[0] && e.options[0].value === "" ? e.options[0].textContent : "";
    const o = [...e.options]
      .filter((e) => e.value !== "" || !n)
      .map((e) => ({
        label: e.textContent.replace(/^\+\s*/, ""),
        value: e.value,
        on: e.selected && e.value !== "",
        add: /^__new|^__none/.test(e.value) || /^\+/.test(e.textContent),
      }));
    popMenu(
      t,
      o,
      (a) => {
        e.value = a.value;
        e.dispatchEvent(
          new Event("input", {
            bubbles: true,
          }),
        );
        e.dispatchEvent(
          new Event("change", {
            bubbles: true,
          }),
        );
        t.querySelector("span").textContent = s();
      },
      {
        title: n.replace(/…$/, "") || e.getAttribute("aria-label") || "",
      },
    );
  };
}
function popAll(e = document) {
  e.querySelectorAll(POPSEL).forEach(popSelect);
}
function quickOrg(e) {
  const t = songs.get(e);
  if (!t) {
    return "";
  }
  const s = moodsOf(e, t);
  const a = albumsOf(e);
  return `<div class="qorg" data-qk="${esc(e)}">${s.map((e) => `<span class="qchip mood" style="--c:${colsFor(e, e)[0]}">${esc(e)}<button type="button" data-qmoodrm="${esc(e)}" aria-label="Remove ${esc(e)}">×</button></span>`).join("")}${a.map((e) => `<span class="qchip alb">💿 ${esc(e.title)}</span>`).join("")}${(noteOf(e)?.tags || []).map((e) => `<span class="qchip tag">#${esc(e)}<button type="button" data-qtagrm="${esc(e)}" aria-label="Remove ${esc(e)}">×</button></span>`).join("")}<button type="button" class="qchip qadd" data-qadd="${esc(e)}" aria-label="Add a mood, album or tag">＋ Mood / album</button></div>`;
}
function refreshQuick(e) {
  document.querySelectorAll(`.qorg[data-qk="${CSS.escape(e)}"]`).forEach((t) => {
    t.outerHTML = quickOrg(e);
  });
}
setInterval(() => document.querySelectorAll("select.popsrc").forEach((e) => e._relabel?.()), 1000);
new MutationObserver((e) => {
  for (const t of e) {
    for (const e of t.addedNodes) {
      if (e.nodeType === 1) {
        if (e.matches?.(POPSEL)) {
          popSelect(e);
        } else if (e.querySelector) {
          popAll(e);
        }
      }
    }
  }
}).observe(document.body, {
  childList: true,
  subtree: true,
});
setTimeout(popAll, 0);
addEventListener(
  "scroll",
  () => {
    if (popEl && !popEl.classList.contains("sheet")) {
      closePop();
    }
  },
  {
    passive: true,
  },
);
document.addEventListener(
  "click",
  (e) => {
    const t = e.target.closest("[data-vpick]");
    if (t) {
      t.closest(".ver")?.querySelector("input[type=checkbox]")?.click();
      return;
    }
    const s = e.target.closest("[data-more]");
    if (!s) {
      return;
    }
    e.stopPropagation();
    const a = s.previousElementSibling?.classList.contains("mhid")
      ? s.previousElementSibling
      : s.parentElement.querySelector(".mhid");
    if (!a) {
      return;
    }
    const n = [];
    for (const e of a.children) {
      if (e.matches("select")) {
        const t = [...e.options].filter((e) => e.value);
        if (t.length) {
          n.push(
            {
              head: e.getAttribute("aria-label") || e.title || "",
            },
            ...t.map((t) => ({
              label: t.textContent.replace(/^\+\s*/, ""),
              value: {
                sel: e,
                v: t.value,
              },
            })),
          );
        }
        continue;
      }
      if (e.matches(".popbtn")) {
        continue;
      }
      const t = e.getAttribute("aria-label") || e.title || e.textContent.trim();
      if (t) {
        n.push({
          label: t,
          icon: e.querySelector("svg")?.outerHTML || "",
          on: e.classList.contains("on") || e.getAttribute("aria-pressed") === "true",
          value: {
            el: e,
          },
        });
      }
    }
    popMenu(
      s,
      n,
      (e) => {
        const t = e.value;
        if (t.sel) {
          t.sel.value = t.v;
          t.sel.dispatchEvent(
            new Event("change", {
              bubbles: true,
            }),
          );
        } else {
          t.el.click();
        }
      },
      {
        search: n.length > 12,
      },
    );
  },
  true,
);
document.addEventListener("click", async (e) => {
  const t = e.target.closest("[data-qtagrm]");
  if (t) {
    const e = t.closest("[data-qk]").dataset.qk;
    setTag([e], t.dataset.qtagrm, false);
    refreshQuick(e);
    return;
  }
  const s = e.target.closest("[data-qmoodrm]");
  if (s) {
    const e = s.closest("[data-qk]").dataset.qk;
    setMood([e], s.dataset.qmoodrm, false);
    refreshQuick(e);
    return;
  }
  const a = e.target.closest("[data-qadd]");
  if (!a) {
    return;
  }
  const n = a.dataset.qadd;
  const o = songs.get(n);
  const i = new Set(moodsOf(n, o));
  const r = new Set(albumsOf(n).map((e) => e.id));
  popMenu(
    a,
    [
      {
        head: "Mood",
      },
      ...allMoods().map(([e]) => ({
        label: e,
        value: "m:" + e,
        on: i.has(e),
        icon: `<i class="dot" style="background:${colsFor(e, e)[0]}"></i>`,
      })),
      {
        label: "New mood…",
        value: "m:__new",
        add: true,
      },
      {
        sep: true,
      },
      {
        head: "Album",
      },
      ...albumsDoc.albums.map((e) => ({
        label: e.title,
        value: "a:" + e.id,
        on: r.has(e.id),
        icon: "💿",
      })),
      {
        label: "New album…",
        value: "a:__new",
        add: true,
      },
      {
        sep: true,
      },
      {
        label: "Add a tag…",
        value: "t:__new",
        add: true,
      },
    ],
    async (e) => {
      const [t, s] = [e.value[0], e.value.slice(2)];
      if (t === "m") {
        const e = s === "__new" ? await askText("New mood") : s;
        if (e) {
          setMood([n], e, !i.has(e));
        }
      }
      if (t === "a") {
        if (s === "__new") {
          const e = await askText("Album name");
          if (e) {
            makeAlbum(e, [n]);
          }
        } else if (r.has(s)) {
          const e = albumsDoc.albums.find((e) => e.id === s);
          e.keys = albumKeys(e).filter((e) => e !== n);
          saveAlbums(`Taken out of “${e.title}”.`);
        } else {
          addToAlbum(s, [n]);
        }
      }
      if (t === "t") {
        const e = await askText("Tag");
        if (e) {
          setTag([n], e);
        }
      }
      refreshQuick(n);
      draw();
    },
    {
      title: o.plate || o.title,
    },
  );
});
const curRate = () => {
  const e = $("audio");
  return {
    rate: Math.round((e.playbackRate || 1) * 100) / 100,
    keep: !!e.preservesPitch,
  };
};
// ====================================================================================================
// Speed and varispeed
// ====================================================================================================
function speedTag(e, t) {
  const s = Math.log2(e) * 12;
  if (t) {
    return `${e.toFixed(2)}x`;
  } else {
    return `${e.toFixed(2)}x varispeed ${s >= 0 ? "+" : ""}${s.toFixed(1)}st`;
  }
}
function wsola(e, t) {
  const s = 2048;
  const a = Math.round(t * 512);
  const n = new Float32Array(s).map((e, t) => 0.5 - Math.cos((Math.PI * 2 * t) / s) * 0.5);
  const o = Math.ceil(e.length / t) + s;
  const i = new Float32Array(o);
  const r = new Float32Array(o);
  let l = 0;
  let c = 0;
  let d = 0;
  while (l + s + 512 < e.length && c + s < o) {
    let t = 0;
    if (c) {
      let a = -Infinity;
      const n = d + 512;
      for (let o = -512; o <= 512; o += 8) {
        const i = l + o;
        if (i < 0) {
          continue;
        }
        let r = 0;
        for (let t = 0; t < s; t += 16) {
          r += e[i + t] * e[n + t];
        }
        if (r > a) {
          a = r;
          t = o;
        }
      }
    }
    const o = Math.max(0, l + t);
    for (let t = 0; t < s; t++) {
      i[c + t] += e[o + t] * n[t];
      r[c + t] += n[t];
    }
    d = o;
    l += a;
    c += 512;
  }
  for (let e = 0; e < c; e++) {
    if (r[e] > 0.001) {
      i[e] /= r[e];
    }
  }
  return i.subarray(0, Math.min(c, Math.ceil(e.length / t)));
}
async function renderSpeed(e, t, s, a) {
  const n = new (window.AudioContext || window.webkitAudioContext)(
    a
      ? {
          sampleRate: a,
        }
      : undefined,
  );
  const o = await n.decodeAudioData(await e.arrayBuffer());
  n.close?.();
  const i = [];
  if (s) {
    for (let e = 0; e < o.numberOfChannels; e++) {
      i.push(wsola(o.getChannelData(e), t));
      await new Promise((e) => setTimeout(e));
    }
  } else {
    const e = Math.ceil(o.length / t);
    const s = new OfflineAudioContext(o.numberOfChannels, e, o.sampleRate);
    const a = s.createBufferSource();
    a.buffer = o;
    a.playbackRate.value = t;
    a.connect(s.destination);
    a.start();
    const n = await s.startRendering();
    for (let e = 0; e < n.numberOfChannels; e++) {
      i.push(n.getChannelData(e));
    }
  }
  return {
    chans: i,
    sr: o.sampleRate,
  };
}
function wavOf({ chans: e, sr: t }, s = 24) {
  const a = e[0].length;
  const n = e.length;
  const o = s / 8;
  const i = a * n * o;
  const r = new DataView(new ArrayBuffer(44 + i));
  const l = (e, t) => [...t].forEach((t, s) => r.setUint8(e + s, t.charCodeAt(0)));
  l(0, "RIFF");
  r.setUint32(4, 36 + i, true);
  l(8, "WAVEfmt ");
  r.setUint32(16, 16, true);
  r.setUint16(20, 1, true);
  r.setUint16(22, n, true);
  r.setUint32(24, t, true);
  r.setUint32(28, t * n * o, true);
  r.setUint16(32, n * o, true);
  r.setUint16(34, s, true);
  l(36, "data");
  r.setUint32(40, i, true);
  let c = 44;
  const d = 2 ** (s - 1) - 1;
  for (let t = 0; t < a; t++) {
    for (let a = 0; a < n; a++) {
      const n = Math.round(Math.max(-1, Math.min(1, e[a][t])) * d);
      if (s === 16) {
        r.setInt16(c, n, true);
      } else {
        r.setUint8(c, n & 255);
        r.setUint8(c + 1, (n >> 8) & 255);
        r.setUint8(c + 2, (n >> 16) & 255);
      }
      c += o;
    }
  }
  return new Blob([r.buffer], {
    type: "audio/wav",
  });
}
let lameP = null;
const loadLame = () =>
  (lameP ||= new Promise((e, t) => {
    if (window.lamejs) {
      return e();
    }
    const s = document.createElement("script");
    s.src = window.MV ? "vendor/lame.min.js" : "https://cdnjs.cloudflare.com/ajax/libs/lamejs/1.2.1/lame.min.js";
    s.onload = e;
    s.onerror = () => {
      lameP = null;
      t({
        message: "the MP3 encoder didn’t load",
      });
    };
    document.head.append(s);
  }));
async function mp3Of({ chans: e, sr: t }, s = 320) {
  await loadLame();
  const a = Math.min(2, e.length);
  const n = new lamejs.Mp3Encoder(a, t, s);
  const o = [];
  const i = 23040;
  const r = (e) => {
    const t = new Int16Array(e.length);
    for (let s = 0; s < e.length; s++) {
      t[s] = Math.max(-32768, Math.min(32767, e[s] * 32767));
    }
    return t;
  };
  const l = r(e[0]);
  const c = a > 1 ? r(e[1]) : null;
  for (let e = 0; e < l.length; e += i) {
    const t = c ? n.encodeBuffer(l.subarray(e, e + i), c.subarray(e, e + i)) : n.encodeBuffer(l.subarray(e, e + i));
    if (t.length) {
      o.push(new Uint8Array(t));
    }
    if (e % (i * 20) == 0) {
      await new Promise((e) => setTimeout(e));
    }
  }
  o.push(new Uint8Array(n.flush()));
  return new Blob(o, {
    type: "audio/mpeg",
  });
}
async function bounceSpeed(e) {
  const t = nowV;
  const s = nowKey;
  const a = songs.get(s);
  if (!t) {
    return;
  }
  const { rate: n, keep: o } = curRate();
  if (n === 1) {
    toast("Set a speed first. At 1.00× this is the same file.");
    return;
  }
  const i = $("vxfmt")?.value || "mp3";
  const r = $("vxst");
  const l = t.name.replace(/^\d{4}-\d{2}-\d{2} \d{4} · /, "").replace(/\.[^.]+$/, "");
  const c = `${l} (${speedTag(n, o)}).${i === "wav" ? "wav" : "mp3"}`;
  const d = (e) => {
    r.textContent = e;
    r.hidden = !e;
    document.querySelectorAll("#vxbar button").forEach((t) => (t.disabled = !!e));
  };
  try {
    d("Getting the file…");
    const r = curBlob || (await fetchAudio(t));
    d(o ? "Stretching (keeps the pitch)… this takes a moment" : "Rendering at your speed…");
    const u = anOf(t)?.fmt || fmtLocal.get(normName(t.name)) || {};
    const p = await renderSpeed(r, n, o, u.rate || undefined);
    d(i === "wav" ? "Writing the WAV…" : "Encoding MP3 (320 kbps)…");
    const m = i === "wav" ? wavOf(p, u.bits === 16 ? 16 : 24) : await mp3Of(p);
    d("");
    if (e === "dl") {
      await saveBlob(c, m, $("vxdl"));
      return;
    }
    if (!window.MV?.uploadToVault) {
      toast("Sending a new file works in the Maj Vault app. Downloading it here, so you can send it yourself.");
      await saveBlob(c, m, $("vxdl"));
      return;
    }
    d("Saving it to the song’s Vault folder…");
    const f = await window.MV.uploadToVault(
      new File([m], c, {
        type: m.type,
      }),
      a?.title || l,
    );
    d("");
    const h = {
      id: f.id,
      name: c,
      size: m.size,
      src: "V",
      date: new Date().toISOString(),
      song: a?.title || l,
    };
    fetched.set(normName(c), m);
    a?.versions.unshift(h);
    picked.clear();
    picked.set(h.id, h);
    updTray();
    sendSongKey = s;
    $("subj").value = "";
    $("msg").value = "";
    $("to").value = (noteOf(s)?.sendTo || []).join(", ");
    openSend();
    toast(`Saved “${c}” as a new version. Only it is sent.`);
  } catch (e) {
    d("");
    toast("Couldn’t make that file: " + (e?.message || e?.code || e));
  }
}
// ====================================================================================================
// Player: full screen
// ====================================================================================================
function npDates(e, t) {
  const s = t.versions.filter((e) => e.date).sort((e, t) => e.date.localeCompare(t.date));
  if (!s.length) {
    return "";
  }
  const a = s[0];
  const n = s[s.length - 1];
  const o = (e) => fmtD(e.slice(0, 10));
  const i = (() => {
    const e = Date.parse(n.date) - Date.parse(a.date);
    const t = Math.round(e / 86400000);
    if (t < 1) {
      return "same day";
    }
    if (t < 45) {
      return t + " day" + (t === 1 ? "" : "s");
    }
    const s = Math.round(t / 30.44);
    if (s < 12) {
      return s + " months";
    } else {
      return Math.floor(s / 12) + " yr" + (s % 12 ? " " + (s % 12) + " mo" : "");
    }
  })();
  const r = nowV && (nowV.id || nowV.gmail + "|" + nowV.name);
  const l =
    s.length > 1
      ? `<div class="npvl" role="list">${[...s]
          .reverse()
          .map((e) => {
            const t = e.id || e.gmail + "|" + e.name;
            return `<button type="button" role="listitem" class="npv${t === r ? " on" : ""}" data-npv="${esc(t)}"${playable(e) ? "" : " disabled"} title="${esc(e.name)}"><b>${esc(fmtD(e.date.slice(0, 10)).replace(/, \d{4}$/, (t) => (e.date.slice(0, 4) === new Date().getFullYear() + "" ? "" : t)))}</b><small>${esc(versionLabel(e.name))}${e === a ? " · original" : e === n ? " · newest" : ""}</small></button>`;
          })
          .join("")}</div>`
      : "";
  return `<div class="npdates">${s.length > 1 ? `<span><small>Original</small><b>${esc(o(a.date))}</b></span><i aria-hidden="true">→</i><span><small>Newest</small><b>${esc(o(n.date))}</b></span><span class="npspan">${esc(i)} · ${s.length} versions</span>` : `<span><small>Only version</small><b>${esc(o(a.date))}</b></span>`}</div>${l}`;
}
function setLook(e, t) {
  const s = document.documentElement;
  if (e) {
    s.dataset.skin = e;
    try {
      localStorage.setItem("mv-skin", e);
    } catch (e) {}
  }
  if (t) {
    if (t === "auto") {
      delete s.dataset.theme;
      try {
        localStorage.removeItem("theme");
      } catch (e) {}
    } else {
      s.dataset.theme = t;
      try {
        localStorage.setItem("theme", t);
      } catch (e) {}
    }
  }
  vizOn = false;
  document
    .querySelector("meta[name=theme-color]")
    ?.setAttribute("content", getComputedStyle(s).getPropertyValue("--bg").trim());
}
function openLook(e) {
  const t = document.documentElement;
  const s = t.dataset.skin || "graphite";
  const a = t.dataset.theme || "auto";
  const n = (e, t) => `<i class="dot" style="background:linear-gradient(135deg,${e} 50%,${t} 50%)"></i>`;
  popMenu(
    e,
    [
      {
        head: "Look",
      },
      {
        label: "Graphite",
        note: "Calm greys, a touch of purple",
        value: "s:graphite",
        on: s === "graphite",
        icon: n("#28282d", "#b4a3ff"),
      },
      {
        label: "Purple",
        note: "The original",
        value: "s:purple",
        on: s === "purple",
        icon: n("#141022", "#a47cff"),
      },
      {
        sep: true,
      },
      {
        head: "Brightness",
      },
      {
        label: "Match my device",
        value: "m:auto",
        on: a === "auto",
      },
      {
        label: "Dark",
        value: "m:dark",
        on: a === "dark",
      },
      {
        label: "Light",
        value: "m:light",
        on: a === "light",
      },
    ],
    (e) => (e.value[0] === "s" ? setLook(e.value.slice(2)) : setLook(null, e.value.slice(2))),
    {
      title: "Appearance",
    },
  );
}
(() => {
  const e = document.querySelector("#pextra .vsp");
  if (!e) {
    return;
  }
  const t = document.createElement("div");
  t.id = "vxbar";
  t.className = "vxbar";
  t.innerHTML = `<span class="vl">Export at this speed</span><select id="vxfmt" aria-label="File type"><option value="mp3">MP3 320 (small, attaches to email)</option><option value="wav">WAV (full quality)</option></select><button class="btn" type="button" id="vxdl">${ICON.dl}<span>Download</span></button><button class="btn primary" type="button" id="vxsend">${ICON.send}<span>Send this</span></button><span class="note" id="vxst" hidden></span>`;
  e.after(t);
  const s = () => {
    t.hidden = curRate().rate === 1;
  };
  $("audio").addEventListener("ratechange", s);
  s();
  $("vxdl").onclick = () => bounceSpeed("dl");
  $("vxsend").onclick = () => bounceSpeed("send");
})();
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-npv]");
  if (!t) {
    return;
  }
  const s = nowKey;
  const a = songs.get(s);
  const n = a?.versions.find((e) => (e.id || e.gmail + "|" + e.name) === t.dataset.npv);
  if (!n || n === nowV) {
    return;
  }
  if (abSwitch(n)) {
    return;
  }
  const o = $("audio");
  const i = o.currentTime;
  const r = !o.paused;
  if (ab.k !== s) {
    t.classList.add("wait");
    abPrep(s, true).then(() => {
      t.classList.remove("wait");
      if (!abSwitch(n)) {
        play(n, i, s);
        if (!r) {
          setTimeout(() => o.pause(), 400);
        }
      }
    });
  } else {
    play(n, i, s);
    if (!r) {
      setTimeout(() => o.pause(), 400);
    }
  }
});
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-npinfo]")) {
    $("pfind").click();
  }
});
(() => {
  const e = document.querySelector("header .status");
  if (!e) {
    return;
  }
  const t = Object.assign(document.createElement("button"), {
    type: "button",
    id: "lookbtn",
    className: "kbd ibtn",
    title: "Look: Graphite or Purple, dark or light",
  });
  t.setAttribute("aria-label", "Appearance");
  t.innerHTML =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/></svg>';
  t.onclick = (e) => {
    e.stopPropagation();
    openLook(t);
  };
  e.append(t);
})();
const INSTRX =
  /\b(inst|instrumental|beat\s*only|no\s*vox|novox|acap+el+a|a\s*cappella)\b|\[(vocals|drums|bass|other)\]| - (drums|bass|other|vocals|instrumentals?) - /i;
const isInst = (e) =>
  !!e &&
  (INSTRX.test(e.name) ||
    (() => {
      const t = anOf(e);
      return t && t.voice != null && t.voice < 0.2;
    })());
function instHint() {
  const e =
    $("insthint") ||
    (() => {
      const e = document.createElement("div");
      e.id = "insthint";
      e.className = "insthint";
      $("lyrnow").before(e);
      return e;
    })();
  const t = nowV;
  const s = nowKey && songs.get(nowKey);
  if (!t || !s || !isInst(t)) {
    e.hidden = true;
    return;
  }
  const a = [...s.versions]
    .filter((e) => playable(e) && !isInst(e))
    .sort((e, t) => (t.date || "").localeCompare(e.date || ""))[0];
  const n = /\[(vocals)\]|acap/i.test(t.name)
    ? "Vocals only"
    : /\[(drums|bass|other)\]| - (drums|bass|other) - /i.exec(t.name)?.[0]
      ? "One stem"
      : "Instrumental";
  e.hidden = false;
  e.innerHTML = `<span>${n} playing</span>${a ? '<button type="button" data-fullsong>Play with vocals</button>' : ""}`;
  e.querySelector("[data-fullsong]")?.addEventListener("click", (e) => {
    e.stopPropagation();
    play(a, $("audio").currentTime, nowKey);
  });
}
$("audio").addEventListener("loadedmetadata", instHint);
const STEM_LOOK = {
  vocals: ["🎤", "Vocals", "#ff8fb8"],
  drums: ["🥁", "Drums", "#ffc46b"],
  bass: ["🎸", "Bass", "#7fd8ff"],
  other: ["✨", "Music", "#b4a3ff"],
};
const MIX_DEF = () => ({
  vol: 0.8,
  pan: 0,
  lo: 0,
  mid: 0,
  hi: 0,
  space: 0,
  echo: 0,
  mute: false,
  solo: false,
});
let mix = null;
const mixKey = (e) => "mv-mix-" + e;
function mixLoad(e) {
  try {
    return JSON.parse(localStorage.getItem(mixKey(e)) || "null");
  } catch (e) {
    return null;
  }
}
function mixSave() {
  if (mix) {
    try {
      localStorage.setItem(
        mixKey(mix.k),
        JSON.stringify({
          st: mix.st,
          master: mix.master,
        }),
      );
    } catch (e) {}
  }
}
// ====================================================================================================
// Player: rooms and A/B compare
// ====================================================================================================
function roomIR(e, t = 2.2) {
  const s = Math.round(e.sampleRate * t);
  const a = e.createBuffer(2, s, e.sampleRate);
  for (let e = 0; e < 2; e++) {
    const t = a.getChannelData(e);
    for (let e = 0; e < s; e++) {
      t[e] = (Math.random() * 2 - 1) * Math.pow(1 - e / s, 3.2);
    }
  }
  return a;
}
function mixGraph(e, t, s, a, n) {
  const o = e.createGain();
  o.gain.value = a.vol;
  o.connect(n);
  const i = e.createConvolver();
  i.buffer = roomIR(e);
  const r = e.createGain();
  r.gain.value = 0.9;
  i.connect(r).connect(o);
  const l = e.createDelay(2);
  l.delayTime.value = (60 / (a.bpm || 90)) * 0.75;
  const c = e.createGain();
  c.gain.value = 0.32;
  const d = e.createBiquadFilter();
  d.type = "lowpass";
  d.frequency.value = 4200;
  l.connect(d).connect(c).connect(l);
  d.connect(o);
  const u = Object.values(s).some((e) => e.solo);
  const p = {};
  for (const [a, n] of Object.entries(t)) {
    const t = s[a];
    const r = e.createBiquadFilter();
    const c = e.createBiquadFilter();
    const d = e.createBiquadFilter();
    const m = e.createGain();
    const f = e.createStereoPanner();
    const h = e.createGain();
    const g = e.createGain();
    r.type = "lowshelf";
    r.frequency.value = 180;
    c.type = "peaking";
    c.frequency.value = 1400;
    c.Q.value = 0.8;
    d.type = "highshelf";
    d.frequency.value = 6500;
    r.connect(c).connect(d).connect(m).connect(f).connect(o);
    f.connect(h).connect(i);
    f.connect(g).connect(l);
    p[a] = {
      buf: n,
      lo: r,
      mid: c,
      hi: d,
      g: m,
      pan: f,
      sp: h,
      ec: g,
    };
    mixApply(p[a], t, u);
  }
  return {
    bus: o,
    nodes: p,
  };
}
function mixApply(e, t, s) {
  e.lo.gain.value = t.lo;
  e.mid.gain.value = t.mid;
  e.hi.gain.value = t.hi;
  e.pan.pan.value = t.pan;
  e.g.gain.value = t.mute || (s && !t.solo) ? 0 : t.vol;
  e.sp.gain.value = t.space * 0.9;
  e.ec.gain.value = t.echo * 0.6;
}
async function openMixer(e) {
  const t = songs.get(e);
  const s = (stemReq.get(e) || [])
    .slice()
    .reverse()
    .find((e) => e.state === "done" && e.base && stemFiles.get(e.base));
  if (!s) {
    toast("Split the stems first (the Stems button on a version).");
    return;
  }
  const a = stemFiles.get(s.base);
  $("audio").pause();
  const n = mixLoad(e);
  const o = n?.st || {};
  STEMS.forEach(
    (e) =>
      (o[e] = {
        ...MIX_DEF(),
        ...(o[e] || {}),
      }),
  );
  const i = anOf(t.versions.find((e) => anOf(e)?.bpm))?.bpm?.bpm || 90;
  mixClose();
  mix = {
    k: e,
    s: t,
    row: s,
    files: a,
    st: o,
    master: {
      vol: 0.9,
      bpm: i,
      ...(n?.master || {}),
    },
    bufs: {},
    pos: 0,
    playing: false,
  };
  const r = $("mixdlg") || mixDialog();
  r.querySelector(".mxtitle").textContent = t.plate || t.title;
  r.querySelector(".mxfile").textContent = s.file;
  r.querySelector(".mxstrips").innerHTML = STEMS.map((e) => mixStrip(e)).join("");
  r.querySelector(".mxload").hidden = false;
  if (!r.open) {
    r.showModal();
  }
  try {
    mix.ac = new AudioContext();
    let e = 0;
    await Promise.all(
      a.map(async (t) => {
        const s = stemOf(t.title);
        const n = stemV.get(t.id) || {
          src: "V",
          id: t.id,
          name: t.title,
        };
        const o = await fetchAudio(n);
        mix.bufs[s] = await mix.ac.decodeAudioData(await o.arrayBuffer());
        r.querySelector(".mxload").textContent = `Loading stems… ${++e} of ${a.length}`;
      }),
    );
    mix.len = Math.max(...Object.values(mix.bufs).map((e) => e.duration));
    r.querySelector(".mxload").hidden = true;
    mixTick();
  } catch (e) {
    r.querySelector(".mxload").textContent = "Couldn’t load the stems: " + (e?.message || e?.code || e);
  }
}
function mixStrip(e) {
  const [t, s, a] = STEM_LOOK[e];
  const n = mix.st[e];
  const o = (t, a, o, i, r) =>
    `<label class="mxk"><span>${a}</span><input type="range" min="${o}" max="${i}" step="${r}" value="${n[t]}" data-mx="${e}" data-k="${t}" aria-label="${s} ${a}"></label>`;
  return `<div class="mxs${n.mute ? " muted" : ""}${n.solo ? " solo" : ""}" style="--sc:${a}" data-stem="${e}">\n    <div class="mxh"><span class="mxi" aria-hidden="true">${t}</span><b>${s}</b><button type="button" class="mxb" data-mxt="mute" aria-pressed="${n.mute}" title="Mute">M</button><button type="button" class="mxb" data-mxt="solo" aria-pressed="${n.solo}" title="Solo">S</button></div>\n    <label class="mxvol"><span class="sr">${s} level</span><input type="range" min="0" max="1.2" step="0.01" value="${n.vol}" data-mx="${e}" data-k="vol"></label>\n    <div class="mxeq"><span class="mxl">EQ</span>${o("lo", "Low", -12, 12, 0.5)}${o("mid", "Mid", -12, 12, 0.5)}${o("hi", "High", -12, 12, 0.5)}</div>\n    <div class="mxfx"><span class="mxl">Effects</span>${o("space", "Space", 0, 1, 0.01)}${o("echo", "Echo", 0, 1, 0.01)}${o("pan", "Pan", -1, 1, 0.05)}</div>\n    <div class="mxpre">${[
    [
      "Clean",
      {
        lo: 0,
        mid: 0,
        hi: 0,
        space: 0,
        echo: 0,
      },
    ],
    [
      "Warm",
      {
        lo: 3,
        mid: -1,
        hi: -3,
        space: 0.15,
        echo: 0,
      },
    ],
    [
      "Airy",
      {
        lo: -2,
        mid: 0,
        hi: 4,
        space: 0.35,
        echo: 0.1,
      },
    ],
    [
      "Radio",
      {
        lo: -12,
        mid: 5,
        hi: -10,
        space: 0.05,
        echo: 0,
      },
    ],
  ]
    .map(([e, t]) => `<button type="button" class="chip" data-mxp='${JSON.stringify(t)}'>${e}</button>`)
    .join("")}</div></div>`;
}
function mixDialog() {
  const e = Object.assign(document.createElement("dialog"), {
    id: "mixdlg",
    className: "mixdlg",
  });
  e.innerHTML =
    '<div class="mxwrap"><div class="mxtop"><div><b class="mxtitle"></b><div class="note mxfile"></div></div><button type="button" class="ib" id="mxclose" aria-label="Close mixer">✕</button></div>\n    <div class="mxtr"><button type="button" class="mxplay" id="mxplay" aria-label="Play">▶</button><input type="range" id="mxpos" min="0" max="1000" value="0" aria-label="Position"><span class="note" id="mxtime">0:00</span></div>\n    <div class="note mxload">Loading stems…</div><div class="mxstrips"></div>\n    <div class="mxbot"><label class="mxmv"><span>Master</span><input type="range" id="mxmaster" min="0" max="1.2" step="0.01" value="0.9"></label><button type="button" class="btn" id="mxreset">Reset</button><select id="mxfmt" aria-label="File type"><option value="mp3">MP3 320</option><option value="wav">WAV</option></select><button type="button" class="btn primary" id="mxexp">Download this mix</button></div></div>';
  document.body.append(e);
  e.addEventListener("close", mixClose);
  e.querySelector("#mxclose").onclick = () => e.close();
  e.querySelector("#mxplay").onclick = () => mix && (mix.playing ? mixPause() : mixPlay());
  e.querySelector("#mxpos").oninput = (e) => {
    if (!mix?.len) {
      return;
    }
    const t = mix.playing;
    mixPause();
    mix.pos = (e.target.value / 1000) * mix.len;
    if (t) {
      mixPlay();
    } else {
      mixTick();
    }
  };
  e.querySelector("#mxmaster").oninput = (e) => {
    if (mix) {
      mix.master.vol = +e.target.value;
      if (mix.g) {
        mix.g.bus.gain.value = mix.master.vol;
      }
      mixSave();
    }
  };
  e.querySelector("#mxreset").onclick = () => {
    if (mix) {
      STEMS.forEach((e) => (mix.st[e] = MIX_DEF()));
      e.querySelector(".mxstrips").innerHTML = STEMS.map(mixStrip).join("");
      mixLive();
      mixSave();
    }
  };
  e.querySelector("#mxexp").onclick = mixExport;
  e.addEventListener("input", (e) => {
    const t = e.target.closest("[data-mx]");
    if (t && mix) {
      mix.st[t.dataset.mx][t.dataset.k] = +t.value;
      mixLive();
      mixSave();
    }
  });
  e.addEventListener("dblclick", (e) => {
    const t = e.target.closest("[data-mx]");
    if (!t || !mix || (t.dataset.k, 0)) {
      return;
    }
    const s = MIX_DEF()[t.dataset.k];
    t.value = s;
    mix.st[t.dataset.mx][t.dataset.k] = s;
    mixLive();
    mixSave();
  });
  e.addEventListener("click", (e) => {
    const t = e.target.closest("[data-mxt]");
    const s = e.target.closest("[data-mxp]");
    const a = e.target.closest("[data-stem]");
    if (!mix || !a) {
      return;
    }
    const n = a.dataset.stem;
    if (t) {
      mix.st[n][t.dataset.mxt] = !mix.st[n][t.dataset.mxt];
    } else {
      if (!s) {
        return;
      }
      Object.assign(mix.st[n], JSON.parse(s.dataset.mxp));
    }
    a.outerHTML = mixStrip(n);
    mixLive();
    mixSave();
  });
  return e;
}
function mixLive() {
  if (!mix?.g) {
    return;
  }
  const e = Object.values(mix.st).some((e) => e.solo);
  for (const [t, s] of Object.entries(mix.g.nodes)) {
    mixApply(s, mix.st[t], e);
  }
}
function mixPlay() {
  if (!mix?.len) {
    return;
  }
  mix.ac.resume();
  if (mix.pos >= mix.len - 0.05) {
    mix.pos = 0;
  }
  mix.g = mixGraph(mix.ac, mix.bufs, mix.st, mix.master, mix.ac.destination);
  const e = mix.ac.currentTime + 0.05;
  mix.srcs = Object.entries(mix.g.nodes).map(([, t]) => {
    const s = mix.ac.createBufferSource();
    s.buffer = t.buf;
    s.connect(t.lo);
    s.start(e, mix.pos);
    return s;
  });
  mix.t0 = e - mix.pos;
  mix.playing = true;
  $("mxplay").textContent = "❚❚";
  $("mxplay").setAttribute("aria-label", "Pause");
  mix.raf = requestAnimationFrame(function e() {
    if (mix?.playing) {
      mix.pos = mix.ac.currentTime - mix.t0;
      if (mix.pos >= mix.len) {
        mixPause();
        mix.pos = 0;
      }
      mixTick();
      mix.raf = requestAnimationFrame(e);
    }
  });
}
function mixPause() {
  if (!mix) {
    return;
  }
  (mix.srcs || []).forEach((e) => {
    try {
      e.stop();
    } catch (e) {}
  });
  mix.srcs = [];
  try {
    mix.g?.bus.disconnect();
  } catch (e) {}
  mix.playing = false;
  cancelAnimationFrame(mix.raf);
  const e = $("mxplay");
  if (e) {
    e.textContent = "▶";
    e.setAttribute("aria-label", "Play");
  }
}
function mixTick() {
  if (!mix) {
    return;
  }
  const e = (e) => `${Math.floor(e / 60)}:${String(Math.floor(e % 60)).padStart(2, "0")}`;
  $("mxpos").value = mix.len ? (mix.pos / mix.len) * 1000 : 0;
  $("mxtime").textContent = `${e(mix.pos)} / ${e(mix.len || 0)}`;
}
function mixClose() {
  if (mix) {
    mixPause();
    try {
      mix.ac?.close();
    } catch (e) {}
    mix = null;
  }
}
async function mixExport() {
  if (!mix?.len) {
    return;
  }
  const e = $("mxexp");
  const t = e.textContent;
  e.disabled = true;
  e.textContent = "Mixing…";
  try {
    const t = Object.values(mix.bufs)[0].sampleRate;
    const s = new OfflineAudioContext(2, Math.ceil(mix.len * t), t);
    const a = mixGraph(s, mix.bufs, mix.st, mix.master, s.destination);
    for (const e of Object.values(a.nodes)) {
      const t = s.createBufferSource();
      t.buffer = e.buf;
      t.connect(e.lo);
      t.start(0);
    }
    const n = await s.startRendering();
    const o = {
      chans: [n.getChannelData(0), n.getChannelData(1)],
      sr: n.sampleRate,
    };
    e.textContent = "Encoding…";
    const i = $("mxfmt").value;
    const r = i === "wav" ? wavOf(o, 24) : await mp3Of(o);
    const l = STEMS.filter((e) => JSON.stringify(mix.st[e]) !== JSON.stringify(MIX_DEF())).map((e) =>
      STEM_LOOK[e][1].toLowerCase(),
    );
    await saveBlob(`${mix.row.file.replace(/\.[^.]+$/, "")} (stem mix${l.length ? " " + l.join(" ") : ""}).${i}`, r, e);
  } catch (e) {
    toast("Couldn’t make the mix: " + (e?.message || e));
  } finally {
    e.disabled = false;
    e.textContent = t;
  }
}
const ab = {
  k: null,
  base: null,
  els: new Map(),
  on: null,
  t: null,
  prep: null,
};
const hear = (e, t) => {
  const s = e === $("audio") ? mainGain : e._g;
  if (s) {
    s.gain.cancelScheduledValues(actx.currentTime);
    s.gain.setTargetAtTime(t ? 1 : 0, actx.currentTime, 0.004);
  } else {
    e.muted = !t;
  }
};
const vid = (e) => e.id || e.gmail + "|" + e.name;
function abReset() {
  clearInterval(ab.t);
  ab.t = null;
  for (const e of ab.els.values()) {
    try {
      e._g?.disconnect();
      e.pause();
      URL.revokeObjectURL(e.src);
      e.removeAttribute("src");
      e.load();
    } catch (e) {}
  }
  ab.els.clear();
  ab.k = ab.base = ab.on = ab.prep = null;
  hear($("audio"), true);
}
function abPrep(e, t) {
  const s = songs.get(e);
  const a = $("audio");
  if (!s || !nowV) {
    return Promise.resolve();
  }
  if (ab.k === e && ab.prep) {
    return ab.prep;
  }
  if (!t && offPrefs.wifi && !onWifi() && !s.versions.every((e) => fetched.has(normName(e.name)))) {
    return Promise.resolve();
  }
  abReset();
  ab.k = e;
  ab.base = nowV;
  const n = s.versions
    .filter((e) => playable(e) && e !== ab.base)
    .sort((e, t) => (t.date || "").localeCompare(e.date || ""))
    .slice(0, 7);
  ab.prep = Promise.all(
    n.map(async (t) => {
      try {
        const s = await fetchAudio(t);
        if (ab.k !== e) {
          return;
        }
        const n = new Audio();
        n.preload = "auto";
        n.muted = true;
        if (actx && actx.state === "running") {
          abWire(n);
        }
        n.src = URL.createObjectURL(s);
        n.preservesPitch = n.webkitPreservesPitch = a.preservesPitch;
        ab.els.set(vid(t), n);
        n.addEventListener("loadedmetadata", () => abSync(true), {
          once: true,
        });
      } catch (e) {}
    }),
  );
  ab.t = setInterval(() => abSync(false), 200);
  return ab.prep;
}
function abSync(e) {
  const t = $("audio");
  if (ab.k) {
    for (const [s, a] of ab.els) {
      if (a.readyState < 1) {
        continue;
      }
      if (a.playbackRate !== t.playbackRate) {
        a.playbackRate = t.playbackRate;
      }
      if (a.preservesPitch !== t.preservesPitch) {
        a.preservesPitch = a.webkitPreservesPitch = t.preservesPitch;
      }
      const n = Math.min(t.currentTime, (a.duration || 1000000000) - 0.05);
      const o = s === ab.on;
      const i = a.currentTime - n;
      const r = Math.abs(i);
      if (a._fix && !t.paused) {
        a._fix = false;
        if (r > 0.008 && r < 0.5) {
          a._lag = Math.max(0, Math.min(0.3, (a._lag || 0.03) - i));
        }
      }
      if (t.paused) {
        if (!a.paused) {
          a.pause();
        }
        if (r > 0.02) {
          a.currentTime = n;
        }
      } else if (a.paused && n < (a.duration || 1000000000) - 0.1) {
        a.currentTime = n;
        a.play().catch(() => {});
      } else if (e || r > (o ? 0.25 : 0.015)) {
        a.currentTime = n + (t.paused ? 0 : (a._lag ?? 0.03));
        a._fix = true;
      }
    }
  }
}
function abWire(e) {
  if (!e._g) {
    e._src = actx.createMediaElementSource(e);
    e._g = actx.createGain();
    e._g.gain.value = 0;
    e._src.connect(e._g).connect(actx.destination);
    e.muted = false;
  }
}
function abSwitch(e) {
  const t = $("audio");
  const s = nowKey;
  if (!ab.k || ab.k !== s) {
    return false;
  }
  if (e === ab.base) {
    hear(t, true);
    for (const e of ab.els.values()) {
      hear(e, false);
    }
    ab.on = null;
  } else {
    const s = ab.els.get(vid(e));
    if (!s || s.readyState < 3) {
      return false;
    }
    if (!s._g) {
      audioGraph();
      for (const e of ab.els.values()) {
        abWire(e);
      }
      setTimeout(() => abSync(true), 60);
      setTimeout(() => abSwitch(e), 260);
      return true;
    }
    if (Math.abs(s.currentTime - t.currentTime) > 0.15) {
      s.currentTime = t.currentTime + (s._lag ?? 0.03);
    }
    if (!t.paused && s.paused) {
      s.play().catch(() => {});
    }
    hear(s, true);
    hear(t, false);
    for (const e of ab.els.values()) {
      if (e !== s) {
        hear(e, false);
      }
    }
    ab.on = vid(e);
  }
  nowV = e;
  markPlaying();
  window.mvNpRefresh?.();
  instHint();
  return true;
}
$("audio").addEventListener("loadstart", () => {
  if (ab.k && !ab.keep) {
    abReset();
  }
});
$("audio").addEventListener("seeked", () => abSync(true));
$("audio").addEventListener("pause", () => abSync(true));
$("audio").addEventListener("play", () => abSync(true));
const AIH = !PROF && !CLIENTS && !window.MV_CONFIG?.product;
const aiKeys = (() => {
  try {
    return JSON.parse(localStorage.getItem("mv-ai") || "{}");
  } catch (e) {
    return {};
  }
})();
const saveAiKeys = () => {
  try {
    localStorage.setItem("mv-ai", JSON.stringify(aiKeys));
  } catch (e) {}
};
let webLyr = [];
async function loadWebLyr() {
  try {
    const e = await metaGet("lyrics-web");
    if (e) {
      webLyr = e.songs || [];
    }
  } catch (e) {}
  try {
    const e = (await search(`parentId = '${D.vault.index}'`)).find((e) => e.title === "lyrics-web.json");
    if (!e) {
      return;
    }
    const t = await mcp.callTool(
      DRIVE,
      "download_file_content",
      {
        fileId: e.id,
      },
      {
        cache: false,
      },
    );
    let s = t.payload?.content || "";
    try {
      s = decodeURIComponent(escape(atob(s)));
    } catch (e) {}
    const a = JSON.parse(s);
    webLyr = a.songs || [];
    metaPut("lyrics-web", a);
    if (lyrics) {
      setLyrics(
        lastLyr || {
          songs: [],
        },
      );
    }
  } catch (e) {}
}
// ====================================================================================================
// Lyrics in the cloud (Groq)
// ====================================================================================================
async function saveWebLyr(e) {
  webLyr = [e, ...webLyr.filter((t) => songKey(t.f) !== songKey(e.f))];
  const t = {
    updated: new Date().toISOString().slice(0, 16),
    songs: webLyr,
  };
  metaPut("lyrics-web", t);
  setLyrics(
    lastLyr || {
      songs: [],
      updated: t.updated,
    },
  );
  if (window.MV?.putIndexJSON) {
    await window.MV.putIndexJSON("lyrics-web.json", t);
  }
}
async function mono16(e) {
  const t = new AudioContext();
  const s = await t.decodeAudioData(await e.arrayBuffer());
  t.close?.();
  const a = new OfflineAudioContext(1, Math.ceil(s.duration * 16000), 16000);
  const n = a.createBufferSource();
  n.buffer = s;
  n.connect(a.destination);
  n.start();
  return (await a.startRendering()).getChannelData(0);
}
const lineRows = (e) =>
  e
    .map((e) => {
      const t = e.text.trim();
      if (!t) {
        return null;
      }
      const s = e.words && e.words.length === t.split(/\s+/).length ? e.words.map((e) => +e.toFixed(2)) : null;
      if (s) {
        return [+e.start.toFixed(2), t, s];
      } else {
        return [+e.start.toFixed(2), t];
      }
    })
    .filter(Boolean);
const spread = (e, t, s) => {
  const a = s.trim().split(/\s+/).length;
  const n = Math.max(0.2, (t - e) / a);
  return Array.from(
    {
      length: a,
    },
    (t, s) => e + s * n,
  );
};
async function groqTranscribe(e, t, s) {
  if (!aiKeys.groq) {
    throw {
      message: "Add your Groq key in AI helpers first.",
    };
  }
  t("Getting the file…");
  const a = s || (await mono16(await fetchAudio(e)));
  t("Making a small copy to send…");
  const n = await mp3Of(
    {
      chans: [window.mvVoxFocus ? await window.mvVoxFocus(a) : a],
      sr: 16000,
    },
    64,
  );
  const o = new FormData();
  o.append(
    "file",
    new File([n], "song.mp3", {
      type: "audio/mpeg",
    }),
  );
  o.append("model", "whisper-large-v3");
  o.append("response_format", "verbose_json");
  o.append("timestamp_granularities[]", "word");
  o.append("timestamp_granularities[]", "segment");
  o.append("temperature", "0");
  o.append("language", "en");
  o.append("prompt", lyrPrompt(e));
  t("Transcribing with Groq…");
  const i = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + aiKeys.groq,
    },
    body: o,
  });
  if (!i.ok) {
    const e = await i.json().catch(() => ({}));
    throw {
      status: i.status,
      message:
        i.status === 401
          ? "Groq didn’t accept the key. Check it in AI helpers."
          : i.status === 429
            ? "Groq’s free limit is used up for now. Try again later or use this device."
            : "Groq: " + (e.error?.message || i.status),
    };
  }
  const r = await i.json();
  const l = r.words || [];
  const c =
    /^(thank you( for watching)?\.?|you|\.+|♪+|music|\[music\]|\(music\)|subtitles by.*|thanks for watching!?|bye\.?)$/i;
  let d = "";
  r.segments = (r.segments || [])
    .filter((e) => {
      const t = String(e.text || "").trim();
      return (
        !!t &&
        !c.test(t) &&
        (!((e.no_speech_prob ?? 0) > 0.6) || !((e.avg_logprob ?? 0) < -0.8)) &&
        !((e.compression_ratio ?? 0) > 2.6) &&
        t.toLowerCase() !== d &&
        ((d = t.toLowerCase()), true)
      );
    })
    .map((e) => ({
      ...e,
      text: " " + applyVocab(lyrFix(String(e.text).trim())),
    }));
  return (r.segments || []).map((e) => {
    const t = l.filter((t) => t.start >= e.start - 0.05 && t.start < e.end).map((e) => e.start);
    return {
      start: e.start,
      text: e.text,
      words: t.length === e.text.trim().split(/\s+/).length ? t : spread(e.start, e.end, e.text),
    };
  });
}
async function localTranscribe(e, t) {
  t("Getting the file…");
  const s = await mono16(await fetchAudio(e));
  t("Loading the transcriber (first time downloads about 150 MB, then it’s saved)…");
  const a = new Worker(
    URL.createObjectURL(
      new Blob(
        [
          "import {pipeline, env} from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1';\n    env.allowLocalModels = false;\n    self.onmessage = async e => { try {\n      const dev = ('gpu' in navigator) ? 'webgpu' : 'wasm';\n      const asr = await pipeline('automatic-speech-recognition', 'onnx-community/whisper-base', {device: dev, dtype: dev === 'webgpu' ? 'fp32' : 'q8', progress_callback: p => p.status === 'progress' && self.postMessage({p: Math.round(p.progress || 0), f: p.file})});\n      self.postMessage({s: 'Listening…'});\n      const out = await asr(e.data, {chunk_length_s: 30, stride_length_s: 5, return_timestamps: true});\n      self.postMessage({done: out.chunks || []});\n    } catch (err) { self.postMessage({err: String(err && err.message || err)}); } };",
        ],
        {
          type: "text/javascript",
        },
      ),
    ),
    {
      type: "module",
    },
  );
  return new Promise((e, n) => {
    a.onmessage = (s) => {
      const o = s.data;
      if (o.p != null) {
        t(`Loading the transcriber… ${o.p}%`);
      } else if (o.s) {
        t(o.s);
      } else if (o.err) {
        a.terminate();
        n({
          message: o.err,
        });
      } else if (o.done) {
        a.terminate();
        e(
          o.done.map((e) => ({
            start: e.timestamp[0] || 0,
            text: e.text,
            words: spread(e.timestamp[0] || 0, e.timestamp[1] || (e.timestamp[0] || 0) + 3, e.text),
          })),
        );
      }
    };
    a.onerror = (e) => {
      a.terminate();
      n({
        message: e.message || "the transcriber couldn’t start here",
      });
    };
    a.postMessage(s, [s.buffer]);
  });
}
async function webTranscribe(e, t, s) {
  const a = songs.get(e);
  const n = bestLatest(a);
  if (!n) {
    toast("No playable version to transcribe.");
    return;
  }
  const o = s?.closest(".pane")?.querySelector(".trnote");
  const i = (e) => {
    if (o) {
      o.textContent = e;
    }
  };
  if (s) {
    s.disabled = true;
  }
  try {
    const e = t === "groq" ? await groqTranscribe(n, i) : await localTranscribe(n, i);
    const s = lineRows(e);
    if (!s.length) {
      throw {
        message: "No words were heard in that version.",
      };
    }
    await saveWebLyr({
      s: a.title,
      f: n.name,
      k: songKey(n.name),
      d: (n.date || "").slice(0, 10),
      l: s,
      src: t === "groq" ? "groq" : "device",
      at: new Date().toISOString().slice(0, 16),
    });
    toast(`Lyrics ready for “${a.plate || a.title}”.`);
    draw();
  } catch (e) {
    i("Couldn’t transcribe: " + (e?.message || e));
    toast("Couldn’t transcribe: " + (e?.message || e));
  } finally {
    if (s) {
      s.disabled = false;
    }
  }
}
function transcribeButtons(e) {
  if (AIH) {
    return `<div class="trbtns"><button class="btn" type="button" data-trk="${esc(e)}" data-trh="device">Transcribe on this device</button><button class="btn" type="button" data-trk="${esc(e)}" data-trh="groq"${aiKeys.groq ? "" : ' title="Add your Groq key in AI helpers"'}>Transcribe with Groq (fast)</button></div><p class="note trnote">On this device is private and free, but slower; Groq takes seconds and gets a small copy of this one song.</p>`;
  } else {
    return "";
  }
}
document.addEventListener("click", async (e) => {
  const t = e.target.closest("[data-macredo]");
  if (!t) {
    return;
  }
  const s = t.dataset.macredo;
  const a = gmailOnlyPicks().find((e) => e.k === s);
  if (a) {
    t.disabled = true;
    t.textContent = "Sending…";
    try {
      const e = await fetchAudio(a.v);
      await window.MV.uploadToVault(
        new File([e], a.v.name.replace(/^\d{4}-\d{2}-\d{2} \d{4} · /, ""), {
          type: e.type || "audio/mpeg",
        }),
        a.s.title,
      );
      t.textContent = "Sent. Your Mac transcribes it next.";
    } catch (e) {
      t.textContent = "Couldn’t send: " + (e?.message || e);
    }
  }
});
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-trk]");
  if (t) {
    if (t.dataset.trh !== "groq" || aiKeys.groq) {
      webTranscribe(t.dataset.trk, t.dataset.trh, t);
    } else {
      openAiHelpers();
    }
  }
});
const STOPW = new Set(
  "the and you your that this with from just like what when then they them have want know need cause gonna wanna gotta yeah ayy baby girl shawty money bitch fuck shit nigga niggas really never always every some more about been were will would could should cant dont aint im its it's i'm you're thats imma".split(
    " ",
  ),
);
// ====================================================================================================
// Cover maker
// ====================================================================================================
function coverIdea(e) {
  const t = songs.get(e);
  const s = (t.plate || t.title)
    .replace(/^(lil\s*)?maj\s*[-x&]\s*/i, "")
    .replace(/\b(final|mix|master|v\d+|bounce)\b/gi, "")
    .replace(/\s+-\s+[^-]*(,|&|\blil\b|\bmaj\b)[^-]*$/i, "")
    .replace(/\s*\((ft|feat)[^)]*\)/i, "")
    .trim();
  const a = moodsOf(e, t).slice(0, 2);
  const n = anOf(t.versions.find((e) => anOf(e)?.styles));
  const o = n?.styles?.[0]?.[0] || "";
  const i = lyrLines(e, t) || [];
  const r = new Map();
  for (const [, e] of i) {
    for (const t of e
      .toLowerCase()
      .replace(/[^a-z\s']/g, " ")
      .split(/\s+/)) {
      if (t.length >= 4 && !STOPW.has(t)) {
        r.set(t, (r.get(t) || 0) + 1);
      }
    }
  }
  const l = [...r]
    .sort((e, t) => t[1] - e[1])
    .slice(0, 5)
    .map((e) => e[0]);
  return `Album cover art for a ${o || "hip hop"} song called "${s}"${a.length ? `, ${a.join(" and ")} mood` : ""}${l.length ? `, imagery: ${l.join(", ")}` : ""}. Cinematic, moody lighting, film grain, striking composition, no text, no letters, no logos.`;
}
async function aiCover(e) {
  if (!aiKeys.cfUrl || !aiKeys.cfKey) {
    openAiHelpers();
    return null;
  }
  const t = await askText("Picture idea (only this short text is sent)", coverIdea(e));
  if (!t) {
    return null;
  }
  toast("Painting the cover… about 5 seconds");
  const s = await fetch(aiKeys.cfUrl.replace(/\/$/, ""), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-key": aiKeys.cfKey,
    },
    body: JSON.stringify({
      prompt: t,
      steps: 6,
      seed: Math.floor(Math.random() * 1000000),
    }),
  });
  if (!s.ok) {
    throw {
      message:
        s.status === 401
          ? "Your Cloudflare Worker didn’t accept the password. Check it in AI helpers."
          : s.status === 429
            ? "Cloudflare’s free allowance for today is used up. It resets every evening (midnight UTC)."
            : "Cloudflare: " + s.status,
    };
  }
  const a = await s.json();
  if (!a.image) {
    throw {
      message: a.error || "no image came back",
    };
  }
  return new Blob([Uint8Array.from(atob(a.image), (e) => e.charCodeAt(0))], {
    type: "image/jpeg",
  });
}
const WORKER_JS = `// Maj Vault covers: paste into a Cloudflare Worker, add a Workers AI binding named AI, and a secret named KEY.\nexport default {\n  async fetch(req, env) {\n    const cors = {'Access-Control-Allow-Origin': '${location.origin}', 'Access-Control-Allow-Headers': 'content-type, x-key', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Vary': 'Origin'};\n    if (req.method === 'OPTIONS') return new Response(null, {headers: cors});\n    if (req.method !== 'POST' || req.headers.get('x-key') !== env.KEY) return new Response(JSON.stringify({error: 'not allowed'}), {status: 401, headers: cors});\n    const {prompt, steps = 6, seed} = await req.json();\n    const out = await env.AI.run('@cf/black-forest-labs/flux-1-schnell', {prompt: String(prompt || '').slice(0, 1500), steps: Math.min(8, Math.max(1, steps)), seed});\n    return new Response(JSON.stringify({image: out.image}), {headers: {...cors, 'content-type': 'application/json'}});\n  }\n};`;
function openAiHelpers() {
  if (!AIH) {
    toast("AI helpers aren’t part of this version.");
    return;
  }
  let e = $("aidlg");
  if (!e) {
    e = Object.assign(document.createElement("dialog"), {
      id: "aidlg",
      className: "dlg aidlg",
    });
    document.body.append(e);
  }
  e.innerHTML = `<h2>AI helpers</h2>\n    <p class="note">Your keys stay in this browser on this device. Nothing is sent until you press a Transcribe or Make with AI button.</p>\n    <section><h3>Groq: fast online transcriber</h3><p class="note">Used only when you press “Transcribe with Groq” on a song your Mac hasn’t done. Groq gets a small mono copy of that one song. The free plan allows hours of audio a day.</p>\n      <label>API key<input id="aigroq" type="password" autocomplete="off" spellcheck="false" placeholder="gsk_…" value="${esc(aiKeys.groq || "")}"></label></section>\n    <section><h3>Background work, no Mac needed</h3><p class="note">While the app is open on any device, it works through your songs one at a time: lyrics through Groq, tempo and key right here. Wi-Fi only if you chose that in Offline. On phones it waits while you're listening.</p>\n      <label class="ck"><input type="checkbox" id="aicw"${aiKeys.cloudWork !== false ? " checked" : ""}> Analyse my songs in the background</label></section>\n    <section><h3>Cloudflare: album covers</h3><p class="note">Makes a cover from a short picture idea you approve (never lyrics or audio). The free allowance is roughly 200 covers a day.</p>\n      <details><summary>Set up your Worker (2 minutes, once)</summary><ol class="aisteps">\n        <li>Cloudflare dashboard → <b>Workers &amp; Pages</b> → <b>Create</b> → <b>Start with Hello World</b> → name it <code>maj-covers</code> → <b>Deploy</b>.</li>\n        <li><b>Edit code</b>, delete everything, paste the script below, <b>Deploy</b>.</li>\n        <li>Worker → <b>Settings</b> → <b>Bindings</b> → <b>Add</b> → <b>Workers AI</b>, name it <code>AI</code>.</li>\n        <li><b>Settings</b> → <b>Variables and Secrets</b> → <b>Add</b> → type <b>Secret</b>, name <code>KEY</code>, value: the password below.</li>\n        <li>Copy the Worker’s address (ends in <code>.workers.dev</code>) into the box below.</li></ol>\n        <div class="nrow"><button class="btn" type="button" id="aicopyjs">Copy the script</button><button class="btn" type="button" id="aicopypw">Copy the password</button></div></details>\n      <label>Worker address<input id="aicfurl" type="url" autocomplete="off" spellcheck="false" placeholder="https://maj-covers.you.workers.dev" value="${esc(aiKeys.cfUrl || "")}"></label>\n      <label>Password (the KEY secret)<input id="aicfkey" type="password" autocomplete="off" spellcheck="false" value="${esc(aiKeys.cfKey || "")}"></label></section>\n    <div class="acts"><button class="btn" type="button" id="aitest">Test both</button><span class="note" id="aitestout"></span><button class="btn primary" type="button" id="aisave">Save</button></div>`;
  if (!aiKeys.cfKey) {
    aiKeys.cfKey = [...crypto.getRandomValues(new Uint8Array(18))]
      .map((e) => e.toString(36).padStart(2, "0"))
      .join("")
      .slice(0, 28);
    e.querySelector("#aicfkey").value = aiKeys.cfKey;
  }
  const t = () => {
    aiKeys.cloudWork = e.querySelector("#aicw").checked;
    aiKeys.groq = e.querySelector("#aigroq").value.trim();
    aiKeys.cfUrl = e.querySelector("#aicfurl").value.trim();
    aiKeys.cfKey = e.querySelector("#aicfkey").value.trim();
  };
  e.querySelector("#aicopyjs").onclick = (e) => copyText(WORKER_JS, e.target);
  e.querySelector("#aicopypw").onclick = (e) => {
    t();
    copyText(aiKeys.cfKey, e.target);
  };
  e.querySelector("#aisave").onclick = () => {
    t();
    saveAiKeys();
    e.close();
    toast("AI helpers saved on this device.");
    draw();
  };
  e.querySelector("#aitest").onclick = async () => {
    t();
    const s = e.querySelector("#aitestout");
    s.textContent = "Testing…";
    const a = [];
    if (aiKeys.groq) {
      try {
        const e = await fetch("https://api.groq.com/openai/v1/models", {
          headers: {
            Authorization: "Bearer " + aiKeys.groq,
          },
        });
        a.push(e.ok ? "Groq ✓" : `Groq ✗ (${e.status === 401 ? "key not accepted" : e.status})`);
      } catch (e) {
        a.push("Groq ✗ (couldn’t reach it)");
      }
    }
    if (aiKeys.cfUrl) {
      try {
        const e = await fetch(aiKeys.cfUrl.replace(/\/$/, ""), {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-key": aiKeys.cfKey,
          },
          body: JSON.stringify({
            prompt: "a single small purple circle on grey, minimal",
            steps: 1,
          }),
        });
        a.push(
          e.ok ? "Covers ✓" : `Covers ✗ (${e.status === 401 ? "password doesn’t match the KEY secret" : e.status})`,
        );
      } catch (e) {
        a.push("Covers ✗ (couldn’t reach the Worker; check the address and that you pressed Deploy)");
      }
    }
    s.textContent = a.join(" · ") || "Add a key first.";
  };
  if (!e.open) {
    e.showModal();
  }
}
if (AIH) {
  (() => {
    const e = document.querySelector("header .status");
    if (!e) {
      return;
    }
    const t = Object.assign(document.createElement("button"), {
      type: "button",
      id: "aibtn",
      className: "kbd ibtn",
      title: "AI helpers: transcribe and covers",
    });
    t.setAttribute("aria-label", "AI helpers");
    t.innerHTML = ICON.spark;
    t.onclick = openAiHelpers;
    e.insertBefore(t, $("lookbtn") || null);
  })();
  const e = $("coverdlg");
  if (e) {
    const t = e.querySelector("#cvupload");
    const s = Object.assign(document.createElement("button"), {
      type: "button",
      id: "cvai",
      className: "btn",
    });
    s.textContent = "✦ Make with AI";
    (t?.parentElement || e).insertBefore(s, t || null);
  }
  setTimeout(loadWebLyr, 6000);
}
const ST = {
  proj: null,
  bufs: new Map(),
  peaks: new Map(),
  ac: null,
  playing: false,
  pos: 0,
  t0: 0,
  srcs: [],
  raf: 0,
  sel: null,
  undo: [],
  redo: [],
  pps: 40,
  snap: true,
  loop: false,
  graph: null,
};
const stUid = () => Math.random().toString(36).slice(2, 9);
const stKey = (e) => "mv-studio-" + e;
const TRK_DEF = (e) => ({
  id: stUid(),
  name: e,
  vol: 0.85,
  pan: 0,
  mute: false,
  solo: false,
  lo: 0,
  mid: 0,
  hi: 0,
  space: 0,
  echo: 0,
  clips: [],
});
// Region colours, Logic-style: blue, green, amber, pink, violet, orange
const TRK_COL = ["#4d8fe0", "#45b07a", "#e0a23a", "#d65c8e", "#8a6fe0", "#e0773d"];
const srcId = (e) => (e.kind === "u" ? "u:" + e.key : "v:" + (e.id || e.name));
function stSave() {
  try {
    localStorage.setItem(stKey(ST.proj.k), JSON.stringify(ST.proj));
  } catch (e) {}
}
function stSnap() {
  ST.undo.push(JSON.stringify(ST.proj));
  if (ST.undo.length > 60) {
    ST.undo.shift();
  }
  ST.redo = [];
}
function stChange(e) {
  stSnap();
  e();
  stSave();
  stDraw();
  if (ST.playing) {
    stStop(true);
    stPlay();
  }
}
const stBeat = () => 60 / (ST.proj.bpm || 120);
const stOff = () => ST.proj.gridOff || 0;
const stSnapT = (e) =>
  ST.snap ? Math.max(0, Math.round((e - stOff()) / (stBeat() / 4)) * (stBeat() / 4) + stOff()) : e;
const stBarOf = (e) => {
  const t = (e - stOff()) / stBeat();
  if (t < 0) {
    return "Intro";
  } else {
    return `${Math.floor(t / 4) + 1}.${Math.floor(((t % 4) + 4) % 4) + 1}`;
  }
};
// ====================================================================================================
// Studio: multitrack editor
// ====================================================================================================
function stMagnet(e, t) {
  let s = null;
  let a = 10 / ST.pps;
  const n = [ST.pos, 0];
  for (const e of ST.proj.tracks) {
    for (const s of e.clips) {
      if (s.id !== t) {
        n.push(s.start, s.start + s.len);
      }
    }
  }
  for (const t of n) {
    const n = Math.abs(t - e);
    if (n < a) {
      a = n;
      s = t;
    }
  }
  return s ?? stSnapT(e);
}
function stFirstHit(e) {
  const t = ST.peaks.get(srcId(e.src));
  const s = ST.bufs.get(srcId(e.src));
  if (!t || !s) {
    return 0;
  }
  const a = t.length / s.duration;
  const n = Math.floor(e.off * a);
  const o = Math.min(t.length, Math.ceil((e.off + e.len) * a));
  let i = 0;
  for (let e = n; e < o; e++) {
    i = Math.max(i, t[e]);
  }
  if (!i) {
    return 0;
  }
  if (e.rev) {
    for (let e = o - 1; e >= n; e--) {
      if (t[e] > i * 0.35) {
        return (o - 1 - e) / a;
      }
    }
    return 0;
  }
  for (let e = n; e < o; e++) {
    if (t[e] > i * 0.35) {
      return (e - n) / a;
    }
  }
  return 0;
}
function stAlignHit(e) {
  const [, t] = stFindClip(e);
  if (!t) {
    return;
  }
  const s = stFirstHit(t);
  const a = stBeat();
  stChange(() => {
    t.start = Math.max(0, Math.round((t.start + s - stOff()) / a) * a + stOff() - s);
  });
  toast("Lined its first hit up with the nearest beat.");
}
function stAlignBar(e) {
  const [, t] = stFindClip(e);
  if (!t) {
    return;
  }
  const s = stBeat() * 4;
  stChange(() => {
    t.start = Math.max(0, Math.round((t.start - stOff()) / s) * s + stOff());
  });
}
function stCloseGaps(e) {
  const t = ST.proj.tracks.find((t) => t.id === e);
  if (t) {
    stChange(() => {
      let e = null;
      for (const s of [...t.clips].sort((e, t) => e.start - t.start)) {
        if (e != null && s.start > e) {
          s.start = e;
        }
        e = s.start + s.len;
      }
    });
    toast("Closed the gaps on this track.");
  }
}
function stAutoGrid() {
  const e = ST.proj.tracks[0];
  const t = e && [...e.clips].sort((e, t) => e.start - t.start)[0];
  if (!t) {
    return;
  }
  const s = t.start + stFirstHit(t);
  stChange(() => {
    ST.proj.gridOff = +(s % (stBeat() * 4)).toFixed(3);
  });
  toast(`Bar 1 now starts on the song’s first hit (${stMM(s)}).`);
}
function stCut(e, t) {
  const [s, a] = stFindClip(e);
  if (!a) {
    return;
  }
  const n = ST.pos;
  if (n <= a.start + 0.01 || n >= a.start + a.len - 0.01) {
    toast("Put the playhead inside the clip first (tap the timeline where you want the cut).");
  } else {
    stChange(() => {
      const e = n - a.start;
      if (t === "after") {
        if (a.rev) {
          a.off += a.len - e;
        }
        a.len = e;
        a.fout = 0;
      } else {
        if (!a.rev) {
          a.off += e;
        }
        a.start = n;
        a.len -= e;
        a.fin = 0;
      }
    });
  }
}
const stEnd = () => Math.max(1, ...ST.proj.tracks.flatMap((e) => e.clips.map((e) => e.start + e.len)));
const stMM = (e) => `${Math.floor(e / 60)}:${String(Math.floor(e % 60)).padStart(2, "0")}.${Math.floor((e * 10) % 10)}`;
function stFindClip(e) {
  for (const t of ST.proj.tracks) {
    const s = t.clips.find((t) => t.id === e);
    if (s) {
      return [t, s];
    }
  }
  return [null, null];
}
async function stLoad(e) {
  const t = srcId(e);
  if (ST.bufs.has(t)) {
    return ST.bufs.get(t);
  }
  let s = null;
  if (e.kind === "u") {
    s = await cacheGet("studio:" + e.key);
  } else {
    const t = stVersion(e) || {
      src: "V",
      id: e.id,
      name: e.name,
    };
    s = await fetchAudio(t);
  }
  if (!s) {
    throw {
      message: `“${e.name}” isn’t on this device any more`,
    };
  }
  const a = await ST.ac.decodeAudioData(await s.arrayBuffer());
  ST.bufs.set(t, a);
  ST.peaks.set(t, stPeaks(a));
  return a;
}
function stVersion(e) {
  for (const t of songs.values()) {
    const s = t.versions.find((t) => (e.id && t.id === e.id) || t.name === e.name);
    if (s) {
      return s;
    }
  }
  return stemV.get(e.id) || null;
}
function stPeaks(e) {
  const t = Math.ceil(e.duration * 100);
  const s = e.length / t;
  const a = new Float32Array(t);
  const n = [...Array(e.numberOfChannels)].map((t, s) => e.getChannelData(s));
  for (let o = 0; o < t; o++) {
    let t = 0;
    const i = Math.floor(o * s);
    const r = Math.min(e.length, Math.floor((o + 1) * s));
    for (const e of n) {
      for (let s = i; s < r; s += 4) {
        const a = Math.abs(e[s]);
        if (a > t) {
          t = a;
        }
      }
    }
    a[o] = t;
  }
  return a;
}
async function stAddSource(e, t, s) {
  const a = await stLoad(e);
  stChange(() => {
    let n = ST.proj.tracks.find((e) => e.id === t);
    if (!n) {
      n = TRK_DEF(e.name.replace(/\.[^.]+$/, "").slice(0, 28));
      ST.proj.tracks.push(n);
    }
    const o = {
      id: stUid(),
      src: e,
      start: s ?? 0,
      off: 0,
      len: a.duration,
      gain: 1,
      fin: 0,
      fout: 0,
      rev: false,
    };
    n.clips.push(o);
    ST.sel = o.id;
  });
}
const ST_ACCEPT =
  "audio/*,video/*,.wav,.mp3,.m4a,.aac,.aif,.aiff,.flac,.ogg,.opus,.wma,.mp4,.m4v,.mov,.mkv,.avi,.wmv,.flv,.webm,.3gp,.mts,.m2ts,.ts,.mpg,.mpeg,.vob,.amr";
const isVideo = (e) =>
  /^video\//.test(e.type) || /\.(mp4|m4v|mov|mkv|avi|wmv|flv|webm|3gp|mts|m2ts|ts|mpg|mpeg|vob)$/i.test(e.name);
let ffP = null;
async function ffmpegLoad(e) {
  if (ffP) {
    return ffP;
  }
  if (!window.MV) {
    throw {
      message: "this video format needs the Maj Vault app (it can’t be read in this view)",
    };
  }
  ffP = (async () => {
    const { FFmpeg: t } = await import(new URL("vendor/ffmpeg/index.js", location.href).href);
    const s = new t();
    const a = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm/";
    const n = async (t, s, a) => {
      const n = await fetch(t);
      if (!a) {
        return URL.createObjectURL(
          new Blob([await n.arrayBuffer()], {
            type: s,
          }),
        );
      }
      const o = +n.headers.get("content-length") || 32000000;
      const i = n.body.getReader();
      const r = [];
      let l = 0;
      while (true) {
        const { done: t, value: s } = await i.read();
        if (t) {
          break;
        }
        r.push(s);
        l += s.length;
        e?.(`Getting the video converter (first time only)… ${Math.min(99, Math.round((l / o) * 100))}%`);
      }
      return URL.createObjectURL(
        new Blob(r, {
          type: s,
        }),
      );
    };
    await s.load({
      coreURL: await n(a + "ffmpeg-core.js", "text/javascript"),
      wasmURL: await n(a + "ffmpeg-core.wasm", "application/wasm", true),
    });
    return s;
  })().catch((e) => {
    ffP = null;
    throw e;
  });
  return ffP;
}
async function ffmpegAudio(e, t, s) {
  const a = await ffmpegLoad(s);
  const n = "in" + (e.name.match(/\.[a-z0-9]{2,5}$/i) || [".bin"])[0].toLowerCase();
  const o = "out." + t;
  s?.("Taking the audio out of the video…");
  const i = ({ progress: e }) => s?.(`Taking the audio out… ${Math.max(0, Math.min(100, Math.round(e * 100)))}%`);
  a.on("progress", i);
  try {
    await a.writeFile(n, new Uint8Array(await e.arrayBuffer()));
    const s =
      t === "wav"
        ? ["-i", n, "-vn", "-ac", "2", "-c:a", "pcm_s24le", o]
        : ["-i", n, "-vn", "-ac", "2", "-c:a", "libmp3lame", "-b:a", "320k", o];
    if ((await a.exec(s)) !== 0) {
      throw {
        message: "there’s no audio track in that file, or the format isn’t supported",
      };
    }
    const i = await a.readFile(o);
    return new Blob([i.buffer], {
      type: t === "wav" ? "audio/wav" : "audio/mpeg",
    });
  } finally {
    a.off("progress", i);
    try {
      await a.deleteFile(n);
      await a.deleteFile(o);
    } catch (e) {}
  }
}
const stImpFmt = () => {
  try {
    return localStorage.getItem("mv-st-fmt") || "mp3";
  } catch (e) {
    return "mp3";
  }
};
async function stImport(e, t) {
  const s = stImpFmt();
  const a = isVideo(e);
  const n = e.name.replace(/\.[^.]+$/, "");
  if (!a) {
    try {
      await ST.ac.decodeAudioData(await e.arrayBuffer());
      return {
        blob: e,
        name: e.name,
      };
    } catch (e) {}
  }
  if (a) {
    try {
      t?.("Reading the video’s audio…");
      const a = await ST.ac.decodeAudioData(await e.arrayBuffer());
      t?.(s === "wav" ? "Writing the WAV…" : "Encoding MP3 320…");
      const o = {
        chans: [a.getChannelData(0), a.numberOfChannels > 1 ? a.getChannelData(1) : a.getChannelData(0)],
        sr: a.sampleRate,
      };
      return {
        blob: s === "wav" ? wavOf(o, 24) : await mp3Of(o),
        name: `${n} (audio).${s}`,
      };
    } catch (e) {}
  }
  return {
    blob: await ffmpegAudio(e, s, t),
    name: `${n}${a ? " (audio)" : ""}.${s}`,
  };
}
async function stUpload(e) {
  const t = await new Promise((e) => {
    const t = Object.assign(document.createElement("input"), {
      type: "file",
      accept: ST_ACCEPT,
    });
    t.onchange = () => e(t.files[0]);
    t.click();
  });
  if (!t) {
    return;
  }
  if (t.size > 1500000000) {
    toast("That file is over 1.5 GB. Trim it first or use a smaller export.");
    return;
  }
  const s = $("studiodlg").querySelector(".stmsg");
  const a = (e) => {
    s.hidden = !e;
    s.textContent = e || "";
  };
  try {
    const { blob: s, name: n } = await stImport(t, a);
    a("");
    const o = stUid();
    await cachePut("studio:" + o, s);
    await stAddSource(
      {
        kind: "u",
        key: o,
        name: n,
      },
      e,
      ST.pos,
    );
    toast(`Added “${n}” at ${stMM(ST.pos)}.${isVideo(t) ? " Only the audio was kept." : ""} Drag it to move it.`);
  } catch (e) {
    a("");
    toast("Couldn’t use that file: " + (e?.message || e));
  }
}
async function stSaveSource(e, t) {
  const s = await cacheGet("studio:" + e.key);
  if (s) {
    saveBlob(e.name, s, t);
  }
}
// Samples from a link: the Studio asks the Mac (through the Drive _queue, like stems) to get the sound of an
// Instagram, TikTok, YouTube or Snapchat link. The Mac saves it as a WAV in <Vault>/Samples and answers in
// l<id>.link.status; the clip then lands on the chosen track at the playhead. Public links only.
const LINK_HOSTS = /(^|\.)(instagram\.com|instagr\.am|tiktok\.com|youtube\.com|youtu\.be|snapchat\.com)$/i;
function linkSite(u) {
  try {
    const h = new URL(u).hostname;
    return /insta/i.test(h) ? "Instagram" : /tiktok/i.test(h) ? "TikTok" : /you/i.test(h) ? "YouTube" : "Snapchat";
  } catch (e) {
    return "";
  }
}
function linkOk(u) {
  try {
    const x = new URL(u);
    return x.protocol === "https:" && LINK_HOSTS.test(x.hostname) && u.length < 2000;
  } catch (e) {
    return false;
  }
}
async function readDriveJson(id) {
  const t = await mcp.callTool(DRIVE, "download_file_content", { fileId: id }, { cache: false });
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.payload?.content || ""), (e) => e.charCodeAt(0))));
}
async function driveFind(q) {
  const r = await mcp.callTool(DRIVE, "search_files", { query: q, pageSize: 10, excludeContentSnippets: true }, { cache: false });
  return r.payload?.files || [];
}
async function stPickSample(anchor, trackId) {
  if (!mcp) {
    toast("Sign in first.");
    return;
  }
  const pos = ST.pos;
  try {
    const dir = (await driveFind(`parentId = '${D.vault.root}' and title = 'Samples'`))[0];
    const files = dir
      ? (await search(`parentId = '${dir.id}' and mimeType contains 'audio'`)).sort((a, b) =>
          String(b.createdTime || b.modifiedTime || "").localeCompare(String(a.createdTime || a.modifiedTime || "")),
        )
      : [];
    if (!files.length) {
      toast("No samples yet. Use “From a link…” to grab one.");
      return;
    }
    popMenu(
      anchor,
      [{ head: "Samples" }, ...files.slice(0, 60).map((f) => ({ label: f.title.replace(/\.[^.]+$/, ""), value: { kind: "v", id: f.id, name: f.title } }))],
      (s) => stAddSource(s.value, trackId, pos).catch((e) => toast("Couldn’t load it: " + (e?.message || e))),
      { title: "Samples" },
    );
  } catch (e) {
    toast("Couldn’t list your samples: " + (e?.message || e?.code || e));
  }
}
async function stFromLink(trackId) {
  if (!mcp) {
    toast("Sign in first.");
    return;
  }
  let url = await askText("Paste a link from Instagram, TikTok, YouTube or Snapchat");
  if (!url) {
    return;
  }
  url = url.trim().split(/\s+/).find((w) => /^https?:\/\//i.test(w)) || url.trim();
  if (/^http:\/\//i.test(url)) {
    url = "https://" + url.slice(7);
  }
  if (!linkOk(url)) {
    toast("That isn’t an Instagram, TikTok, YouTube or Snapchat link. Copy the link from the app’s Share button and paste it here.");
    return;
  }
  const pos = ST.pos;
  const msgEl = $("studiodlg").querySelector(".stmsg");
  const say = (m) => {
    msgEl.hidden = !m;
    msgEl.textContent = m || "";
  };
  const site = linkSite(url);
  const id = "l" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  try {
    say(`Sending the ${site} link to ${macName()}…`);
    const q = await getQueueFolder(true);
    const body = JSON.stringify({ id, url, app: CLIENTS ? "clients" : "vault", fmt: "wav", at: new Date().toISOString().slice(0, 16) });
    await mcp.callTool(
      DRIVE,
      "create_file",
      {
        title: id + ".link",
        parentId: q,
        contentMimeType: "application/json",
        disableConversionToGoogleType: true,
        base64Content: btoa(unescape(encodeURIComponent(body))),
      },
      { cache: false },
    );
    say(`Waiting for ${macName()} to get the sound from ${site}…`);
    const until = Date.now() + 5 * 60000;
    let st = null;
    while (Date.now() < until) {
      await new Promise((r) => setTimeout(r, 3000));
      if (!$("studiodlg").open) {
        toast(`Still getting the ${site} sound. Open the Studio again in a minute: it’ll be in Samples.`);
        return;
      }
      const f = (await driveFind(`parentId = '${q}' and title = '${id}.link.status'`))[0];
      if (!f) {
        continue;
      }
      st = await readDriveJson(f.id).catch(() => null);
      if (!st) {
        continue;
      }
      if (st.state === "error") {
        throw { message: st.message || "it didn’t work" };
      }
      if (st.state === "done" && st.name) {
        const file = (await driveFind(`title = '${st.name.replace(/'/g, "\\'")}' and mimeType contains 'audio'`))[0];
        if (file) {
          say("");
          await stAddSource({ kind: "v", id: file.id, name: st.name }, trackId, pos);
          toast(`Added “${st.title || st.name}” at ${stMM(pos)}. Drag it anywhere, then Save as new version.`);
          return;
        }
        say(`Got it. Waiting for Google Drive to finish uploading “${st.title || st.name}”…`);
        continue;
      }
      say(st.message || `Getting the sound from ${site}…`);
    }
    throw { message: `${macName()} didn’t answer in 5 minutes. Is it on and is Maj Vault running there?` };
  } catch (e) {
    say("");
    toast("Couldn’t get that sound: " + (e?.message || e?.code || e));
  }
}
function stPickVault(e, t) {
  const s = songs
    .get(ST.proj.k)
    .versions.filter(playable)
    .map((e) => ({
      label: versionLabel(e.name) + " · " + fmtD((e.date || "").slice(0, 10)),
      note: e.name,
      value: {
        kind: "v",
        id: e.id,
        name: e.name,
      },
    }));
  const a = (stemReq.get(ST.proj.k) || [])
    .flatMap((e) => (e.base && stemFiles.get(e.base)) || [])
    .map((e) => ({
      label: (STEM_LOOK[stemOf(e.title)] || ["", stemOf(e.title)])[1] + " stem",
      note: e.title,
      value: {
        kind: "v",
        id: e.id,
        name: e.title,
      },
    }));
  popMenu(
    e,
    [
      {
        label: "Audio or video from this device…",
        note: "Videos keep only their sound, as " + (stImpFmt() === "wav" ? "WAV" : "MP3 320"),
        value: "up",
        add: true,
      },
      {
        label: "From a link…",
        note: "Instagram, TikTok, YouTube or Snapchat. " + macName() + " grabs the sound as WAV",
        value: "link",
        add: true,
      },
      {
        label: "Samples you grabbed…",
        note: "Sounds you got from links before",
        value: "samples",
      },
      {
        label: "Videos convert to: " + (stImpFmt() === "wav" ? "WAV (switch to MP3)" : "MP3 320 (switch to WAV)"),
        value: "fmt",
      },
      {
        sep: true,
      },
      {
        head: "This song",
      },
      ...s,
      ...(a.length
        ? [
            {
              head: "Stems",
            },
            ...a,
          ]
        : []),
      {
        sep: true,
      },
      {
        label: "Another song…",
        value: "other",
        add: true,
      },
    ],
    (s) => {
      if (s.value === "up") {
        stUpload(t);
      } else if (s.value === "link") {
        stFromLink(t);
      } else if (s.value === "samples") {
        stPickSample(e, t);
      } else if (s.value === "fmt") {
        try {
          localStorage.setItem("mv-st-fmt", stImpFmt() === "wav" ? "mp3" : "wav");
        } catch (e) {}
        toast("Videos now convert to " + (stImpFmt() === "wav" ? "WAV." : "MP3 320."));
      } else if (s.value === "other") {
        const s = [...songs]
          .filter(([, e]) => e.versions.some(playable))
          .sort((e, t) => (t[1].last || "").localeCompare(e[1].last || ""))
          .map(([e, t]) => ({
            label: t.plate || t.title,
            value: e,
          }));
        popMenu(
          e,
          s,
          (e) => {
            const s = bestLatest(songs.get(e.value));
            if (s) {
              stAddSource(
                {
                  kind: "v",
                  id: s.id,
                  name: s.name,
                },
                t,
                ST.pos,
              ).catch((e) => toast("Couldn’t load it: " + (e?.message || e)));
            }
          },
          {
            title: "Pick a song",
          },
        );
      } else {
        stAddSource(s.value, t, ST.pos).catch((e) => toast("Couldn’t load it: " + (e?.message || e)));
      }
    },
    {
      title: "Add audio",
    },
  );
}
function stGraph(e, t) {
  const s = ST.proj;
  const a = e.createGain();
  a.gain.value = s.master;
  a.connect(t);
  const n = e.createConvolver();
  n.buffer = roomIR(e);
  n.connect(a);
  const o = e.createDelay(4);
  o.delayTime.value = stBeat() * 0.75;
  const i = e.createGain();
  i.gain.value = 0.33;
  const r = e.createBiquadFilter();
  r.type = "lowpass";
  r.frequency.value = 4500;
  o.connect(r).connect(i).connect(o);
  r.connect(a);
  const l = s.tracks.some((e) => e.solo);
  const c = new Map();
  for (const t of s.tracks) {
    const s = e.createBiquadFilter();
    const i = e.createBiquadFilter();
    const r = e.createBiquadFilter();
    const d = e.createGain();
    const u = e.createStereoPanner();
    const p = e.createGain();
    const m = e.createGain();
    s.type = "lowshelf";
    s.frequency.value = 180;
    i.type = "peaking";
    i.frequency.value = 1400;
    i.Q.value = 0.8;
    r.type = "highshelf";
    r.frequency.value = 6500;
    s.connect(i).connect(r).connect(d).connect(u).connect(a);
    u.connect(p).connect(n);
    u.connect(m).connect(o);
    const f = t.tune?.on ? tuneNode(e, t) : null;
    if (f) {
      f.connect(s);
    }
    const h = {
      lo: s,
      mid: i,
      hi: r,
      g: d,
      pan: u,
      sp: p,
      ec: m,
      tn: f,
      in: f || s,
    };
    stStrip(h, t, l);
    c.set(t.id, h);
  }
  return {
    bus: a,
    strips: c,
  };
}
function stStrip(e, t, s) {
  e.lo.gain.value = t.lo;
  e.mid.gain.value = t.mid;
  e.hi.gain.value = t.hi;
  e.pan.pan.value = t.pan;
  e.g.gain.value = t.mute || (s && !t.solo) ? 0 : t.vol;
  e.sp.gain.value = t.space * 0.9;
  e.ec.gain.value = t.echo * 0.6;
}
function stLive() {
  if (!ST.graph) {
    return;
  }
  const e = ST.proj.tracks.some((e) => e.solo);
  for (const t of ST.proj.tracks) {
    const s = ST.graph.strips.get(t.id);
    if (s) {
      stStrip(s, t, e);
    }
  }
  ST.graph.bus.gain.value = ST.proj.master;
}
function revBuf(e, t) {
  const s = e.createBuffer(t.numberOfChannels, t.length, t.sampleRate);
  for (let e = 0; e < t.numberOfChannels; e++) {
    const a = t.getChannelData(e);
    const n = s.getChannelData(e);
    for (let e = 0, t = a.length; e < t; e++) {
      n[e] = a[t - 1 - e];
    }
  }
  return s;
}
const revCache = new Map();
function stSchedule(e, t, s, a, n) {
  const o = [];
  for (const i of ST.proj.tracks) {
    for (const r of i.clips) {
      let l = ST.bufs.get(srcId(r.src));
      if (!l) {
        continue;
      }
      if (r.rev) {
        const e = srcId(r.src);
        if (!revCache.has(e)) {
          revCache.set(e, revBuf(ST.ac, l));
        }
        l = revCache.get(e);
      }
      if (r.start + r.len <= s) {
        continue;
      }
      const c = Math.max(0, s - r.start);
      const d = a + Math.max(0, r.start - s) / n;
      const u = r.rev ? l.duration - (r.off + r.len) + c : r.off + c;
      const p = r.len - c;
      const m = e.createBufferSource();
      m.buffer = l;
      m.playbackRate.value = n;
      const f = e.createGain();
      const h = f.gain;
      m.connect(f).connect(t.strips.get(i.id).in);
      const g = p / n;
      const b = Math.max(0, (r.fin || 0) - c) / n;
      const v = (r.fout || 0) / n;
      h.setValueAtTime(b > 0 ? 0 : r.gain, d);
      if (b > 0) {
        h.linearRampToValueAtTime(r.gain, d + b);
      }
      if (v > 0 && v < g) {
        h.setValueAtTime(r.gain, d + g - v);
        h.linearRampToValueAtTime(0, d + g);
      }
      m.start(d, Math.max(0, u), Math.max(0.001, p));
      o.push(m);
    }
  }
  return o;
}
function stPlay() {
  if (!ST.ac) {
    return;
  }
  ST.ac.resume();
  $("audio").pause();
  const e = stEnd();
  if (ST.pos >= e - 0.02) {
    ST.pos = 0;
  }
  ST.graph = stGraph(ST.ac, ST.ac.destination);
  const t = ST.ac.currentTime + 0.06;
  const s = ST.proj.speed;
  ST.srcs = stSchedule(ST.ac, ST.graph, ST.pos, t, s);
  ST.t0 = t;
  ST.from = ST.pos;
  ST.playing = true;
  stTransport();
  const a = () => {
    if (!ST.playing) {
      return;
    }
    ST.pos = ST.from + Math.max(0, ST.ac.currentTime - ST.t0) * ST.proj.speed;
    const e = ST.loopR;
    if (ST.loop && e && ST.pos >= e[1]) {
      stStop(true);
      ST.pos = e[0];
      stPlay();
      return;
    }
    if (ST.pos >= stEnd()) {
      stStop();
      ST.pos = 0;
    }
    stHead();
    ST.raf = requestAnimationFrame(a);
  };
  ST.raf = requestAnimationFrame(a);
}
function stStop(e) {
  ST.srcs.forEach((e) => {
    try {
      e.stop();
    } catch (e) {}
  });
  ST.srcs = [];
  try {
    ST.graph?.bus.disconnect();
  } catch (e) {}
  ST.graph = null;
  ST.playing = false;
  cancelAnimationFrame(ST.raf);
  stTransport();
}
function stSeek(e) {
  const t = ST.playing;
  stStop(true);
  ST.pos = Math.max(0, e);
  if (t) {
    stPlay();
  } else {
    stTransport();
    stHead();
  }
}
async function stRender(e) {
  const t = ST.proj;
  const s = stEnd();
  const a = Math.max(...[...ST.bufs.values()].map((e) => e.sampleRate), 44100);
  const n = t.keep ? 1 : t.speed;
  const o = new OfflineAudioContext(2, Math.ceil((s / n + 2.5) * a), a);
  o._mvOk = !!t.tracks.some((e) => e.tune?.on) && (await stWorklets(o));
  stSchedule(o, stGraph(o, o.destination), 0, 0, n);
  const i = await o.startRendering();
  let r = [i.getChannelData(0), i.getChannelData(1)];
  let l = r[0].length - 1;
  while (l > a && Math.abs(r[0][l]) < 0.0001 && Math.abs(r[1][l]) < 0.0001) {
    l--;
  }
  r = r.map((e) => e.subarray(0, Math.min(e.length, l + Math.round(a * 0.25))));
  if (t.keep && t.speed !== 1) {
    r = r.map((e) => wsola(e, t.speed));
  }
  let c = 0;
  for (const e of r) {
    for (let t = 0; t < e.length; t += 2) {
      c = Math.max(c, Math.abs(e[t]));
    }
  }
  if (c > 0.99) {
    r = r.map((e) => e.map((e) => (e * 0.98) / c));
  }
  const d = {
    chans: r,
    sr: a,
  };
  if (e === "wav") {
    return wavOf(d, 24);
  } else {
    return await mp3Of(d);
  }
}
async function stExport(e) {
  const t = ST.proj;
  const s = songs.get(t.k);
  const a = $("stfmt").value;
  const n = $(e === "save" ? "stsave" : e === "send" ? "stsend" : "stdl");
  const o = n.innerHTML;
  const i = (s.plate || s.title).replace(/[\\/:*?"<>|]/g, "-");
  const r = `Studio ${fmtD(new Date().toISOString().slice(0, 10)).replace(/, \d{4}$/, "")}${t.speed !== 1 ? " " + t.speed.toFixed(2) + "x" : ""}`;
  const l = e === "dl" ? r : await askText("Name this version", t.lastName || r);
  if (l == null) {
    return;
  }
  t.lastName = l;
  stSave();
  const c = (t.from && s.versions.find((e) => normName(e.name) === t.from)) || bestLatest(s);
  const d = `${c ? c.name.replace(/^\d{4}-\d{2}-\d{2} \d{4} · /, "").replace(/\.[^.]+$/, "") : i} (studio ${l.replace(/[\\/:*?"<>|()]/g, "-")} ${((u = new Date()), `${u.getFullYear()}-${String(u.getMonth() + 1).padStart(2, "0")}-${String(u.getDate()).padStart(2, "0")} ${String(u.getHours()).padStart(2, "0")}${String(u.getMinutes()).padStart(2, "0")}`)}).${a === "wav" ? "wav" : "mp3"}`;
  var u;
  n.disabled = true;
  n.textContent = "Rendering…";
  try {
    stStop();
    const o = await stRender(a);
    if (e === "dl") {
      await saveBlob(d, o, n);
      return;
    }
    if (!window.MV?.uploadToVault) {
      toast("Saving to your Vault works in the Maj Vault app. Downloading it instead.");
      await saveBlob(d, o, n);
      return;
    }
    n.textContent = "Saving to your Vault…";
    const i = {
      id: (
        await window.MV.uploadToVault(
          new File([o], d, {
            type: o.type,
          }),
          s.title,
        )
      ).id,
      name: d,
      size: o.size,
      src: "V",
      date: new Date().toISOString().slice(0, 16),
      song: s.title,
      studio: true,
    };
    fetched.set(normName(d), o);
    s.versions.push(i);
    s.last = i.date;
    {
      const e = Object.entries(noteOf(t.k)?.studio || {})
        .sort((e, t) => (t[1].at || "").localeCompare(e[1].at || ""))
        .slice(0, 11);
      const s = JSON.parse(JSON.stringify(t));
      s.at = new Date().toISOString().slice(0, 16);
      s.made = normName(d);
      delete s.lastName;
      await writeNote(t.k, {
        studio: Object.fromEntries([[normName(d), s], ...e]),
      });
    }
    await nameVersion(t.k, i, l);
    if (e === "send") {
      $("studiodlg").close();
      picked.clear();
      picked.set(i.id, i);
      updTray();
      sendSongKey = t.k;
      $("subj").value = "";
      $("msg").value = "";
      $("to").value = (noteOf(t.k)?.sendTo || []).join(", ");
      openSend();
    }
    toast(`Saved “${d}” as a new version of ${s.plate || s.title}.`);
  } catch (e) {
    toast("Couldn’t render: " + (e?.message || e));
  } finally {
    n.disabled = false;
    n.innerHTML = o;
  }
}
const KEYN = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
const keyName = (e) => (e ? KEYN[e.tonic] + (e.mode === "minor" ? " minor" : " major") : "—");
const keyShortN = (e) => (e ? KEYN[e.tonic] + (e.mode === "minor" ? "m" : "") : "—");
function fft(e, t) {
  const s = e.length;
  for (let a = 1, n = 0; a < s; a++) {
    let o = s >> 1;
    for (; n & o; o >>= 1) {
      n ^= o;
    }
    n ^= o;
    if (a < n) {
      [e[a], e[n]] = [e[n], e[a]];
      [t[a], t[n]] = [t[n], t[a]];
    }
  }
  for (let a = 2; a <= s; a <<= 1) {
    const n = (Math.PI * -2) / a;
    const o = Math.cos(n);
    const i = Math.sin(n);
    for (let n = 0; n < s; n += a) {
      let s = 1;
      let r = 0;
      for (let l = 0; l < a / 2; l++) {
        const c = e[n + l];
        const d = t[n + l];
        const u = e[n + l + a / 2] * s - t[n + l + a / 2] * r;
        const p = e[n + l + a / 2] * r + t[n + l + a / 2] * s;
        e[n + l] = c + u;
        t[n + l] = d + p;
        e[n + l + a / 2] = c - u;
        t[n + l + a / 2] = d - p;
        const m = s * o - r * i;
        r = s * i + r * o;
        s = m;
      }
    }
  }
}
function detectTempoKey(e) {
  const t = e.sampleRate;
  const s = [...Array(e.numberOfChannels)].map((t, s) => e.getChannelData(s));
  const a = e.length;
  const n = (e) => s.reduce((t, s) => t + s[e], 0) / s.length;
  const o = Math.round(t / 100);
  const i = Math.floor(a / o);
  const r = new Float32Array(i);
  let l = 0;
  for (let e = 0; e < i; e++) {
    let t = 0;
    for (let s = e * o; s < (e + 1) * o; s += 2) {
      const e = n(s);
      t += e * e;
    }
    t = Math.sqrt(t);
    r[e] = Math.max(0, t - l);
    l = t;
  }
  let c = 0;
  let d = 120;
  for (let e = 70; e <= 180; e += 0.5) {
    const t = 6000 / e;
    let s = 0;
    for (let e = Math.ceil(t * 2); e < i; e++) {
      const a = e - t;
      const n = r[Math.floor(a)];
      const o = r[Math.floor(a) + 1] || 0;
      const i = a - Math.floor(a);
      s += r[e] * (n * (1 - i) + o * i);
    }
    s *= 1 + Math.exp(-(((e - 120) / 40) ** 2)) * 0.15;
    if (s > c) {
      c = s;
      d = e;
    }
  }
  const u = 8192;
  const p = new Float64Array(12);
  const m = new Float32Array(u).map((e, t) => 0.5 - Math.cos((Math.PI * 2 * t) / u) * 0.5);
  const f = Math.max(u, Math.floor(a / 48));
  for (let e = Math.floor(a * 0.05); e + u < a * 0.95; e += f) {
    const s = new Float64Array(u);
    const a = new Float64Array(u);
    for (let t = 0; t < u; t++) {
      s[t] = n(e + t) * m[t];
    }
    fft(s, a);
    for (let e = Math.ceil((u * 60) / t); e < Math.min(u / 2, (u * 2000) / t); e++) {
      const n = (e * t) / u;
      const o = Math.round(Math.log2(n / 440) * 12 + 69);
      p[((o % 12) + 12) % 12] += Math.hypot(s[e], a[e]);
    }
  }
  const h = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
  const g = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
  const b = (e, t) => {
    const s = e.reduce((e, t) => e + t) / 12;
    const a = p.reduce((e, t) => e + t) / 12;
    let n = 0;
    let o = 0;
    let i = 0;
    for (let r = 0; r < 12; r++) {
      const l = e[(r - t + 12) % 12] - s;
      const c = p[r] - a;
      n += l * c;
      o += l * l;
      i += c * c;
    }
    return n / Math.sqrt(o * i || 1);
  };
  let v = {
    tonic: 0,
    mode: "major",
  };
  let y = -2;
  for (let e = 0; e < 12; e++) {
    for (const [t, s] of [
      ["major", h],
      ["minor", g],
    ]) {
      const a = b(s, e);
      if (a > y) {
        y = a;
        v = {
          tonic: e,
          mode: t,
        };
      }
    }
  }
  return {
    bpm: Math.round(d),
    key: v,
    sure: y,
  };
}
const WORKLETS =
  "\nclass MvTune extends AudioWorkletProcessor {\n  constructor(){ super(); const sr = sampleRate; this.scale = [1,0,1,0,1,1,0,1,0,1,0,1]; this.tonic = 0; this.amount = 1; this.speed = 0.05; this.cents = 0; this.on = true;\n    this.dec = Math.max(1, Math.round(sr / 12000)); this.dsr = sr / this.dec; this.D = 512; this.det = new Float32Array(this.D); this.dp = 0; this.acc = 0; this.ac = 0; this.hop = 0;\n    this.L = Math.round(sr * 0.12); this.line = new Float32Array(this.L); this.w = 0; this.W = Math.round(sr * 0.028); this.ph = 0; this.ratio = 1; this.want = 1;\n    this.port.onmessage = e => Object.assign(this, e.data); }\n  yin(){ const D = this.D, buf = new Float32Array(D); for (let i = 0; i < D; i++) buf[i] = this.det[(this.dp + i) % D];\n    const tMin = Math.floor(this.dsr / 1100), tMax = Math.min(D / 2, Math.ceil(this.dsr / 70)), d = new Float32Array(tMax + 1); let run = 0; d[0] = 1;\n    for (let t = 1; t <= tMax; t++) { let s = 0; for (let i = 0; i < D / 2; i++) { const x = buf[i] - buf[i + t]; s += x * x; } run += s; d[t] = s * t / (run || 1); }\n    let e = 0; for (let i = 0; i < D / 2; i++) e += buf[i] * buf[i]; if (e / (D / 2) < 2e-5) return 0;\n    for (let t = tMin; t <= tMax; t++) if (d[t] < 0.14) { while (t + 1 <= tMax && d[t + 1] < d[t]) t++; const a = d[t - 1], b = d[t], c = d[t + 1] ?? b, den = a - 2 * b + c; const tt = t + (den ? (a - c) / (2 * den) : 0); return this.dsr / tt; }\n    return 0; }\n  target(f){ const m = 69 + 12 * Math.log2(f / 440) - this.cents / 100; let best = m, bd = 99;\n    for (let n = Math.floor(m) - 2; n <= Math.ceil(m) + 2; n++) if (this.scale[((n - this.tonic) % 12 + 12) % 12]) { const dd = Math.abs(n - m); if (dd < bd) { bd = dd; best = n; } }\n    return Math.pow(2, (best - m) * this.amount / 12); }\n  process(ins, outs){ const inp = ins[0], out = outs[0]; if (!inp || !inp.length) return true; const n = inp[0].length, L = this.L, W = this.W;\n    for (let i = 0; i < n; i++) { let x = 0; for (const c of inp) x += c[i]; x /= inp.length;\n      this.acc += x; if (++this.ac >= this.dec) { this.det[this.dp] = this.acc / this.dec; this.dp = (this.dp + 1) % this.D; this.acc = 0; this.ac = 0; if (++this.hop >= 64) { this.hop = 0; const f = this.on ? this.yin() : 0; this.want = f ? this.target(f) : 1; } }\n      const k = this.speed <= 0.001 ? 1 : Math.min(1, 1 / (this.speed * sampleRate)); this.ratio += (this.want - this.ratio) * k;\n      this.line[this.w] = x; let y = x;\n      if (this.on && Math.abs(this.ratio - 1) > 1e-4) { this.ph += (1 - this.ratio) / W; this.ph -= Math.floor(this.ph); const p2 = (this.ph + 0.5) % 1, rd = p => { const dl = 2 + p * W, pos = this.w - dl, i0 = Math.floor(pos), fr = pos - i0, a = this.line[(i0 + L) % L], b = this.line[(i0 + 1 + L) % L]; return a + (b - a) * fr; };\n        const g1 = Math.sin(Math.PI * this.ph) ** 2, g2 = Math.sin(Math.PI * p2) ** 2; y = rd(this.ph) * g1 + rd(p2) * g2; }\n      this.w = (this.w + 1) % L; for (const c of out) c[i] = y; }\n    return true; } }\nregisterProcessor('mv-tune', MvTune);\nclass MvRec extends AudioWorkletProcessor {\n  constructor(){ super(); this.on = false; this.port.onmessage = e => { this.on = e.data.on; }; }\n  process(ins){ const inp = ins[0]; if (this.on && inp && inp.length) this.port.postMessage([inp[0].slice(0), (inp[1] || inp[0]).slice(0)]); return true; } }\nregisterProcessor('mv-rec', MvRec);";
const workletURL = URL.createObjectURL(
  new Blob([WORKLETS], {
    type: "text/javascript",
  }),
);
async function stWorklets(e) {
  e._mv ||= e.audioWorklet
    ? e.audioWorklet.addModule(workletURL).then(
        () => true,
        () => false,
      )
    : Promise.resolve(false);
  return e._mv;
}
const SCALES = {
  major: [1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1],
  minor: [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0],
  chromatic: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
};
const TUNE_DEF = () => ({
  on: false,
  amount: 1,
  speed: 0.04,
  scale: "song",
});
function tuneMsg(e) {
  const t = {
    ...TUNE_DEF(),
    ...(e.tune || {}),
  };
  const s = ST.proj.key || {
    tonic: 0,
    mode: "minor",
  };
  return {
    on: !!t.on,
    amount: t.amount,
    speed: t.speed,
    tonic: t.scale === "chromatic" ? 0 : s.tonic,
    scale: t.scale === "chromatic" ? SCALES.chromatic : SCALES[s.mode === "minor" ? "minor" : "major"],
    cents: Math.log2(ST.proj.speed || 1) * 1200,
  };
}
function tuneNode(e, t) {
  if (!e._mvOk) {
    return null;
  }
  const s = new AudioWorkletNode(e, "mv-tune", {
    numberOfInputs: 1,
    numberOfOutputs: 1,
    outputChannelCount: [2],
  });
  s.port.postMessage(tuneMsg(t));
  return s;
}
const REC = {
  stream: null,
  src: null,
  node: null,
  mon: null,
  monTune: null,
  parts: null,
  from: 0,
  track: null,
  devId: null,
  monitor: true,
};
try {
  REC.devId = localStorage.getItem("mv-st-in") || null;
} catch (e) {}
REC.monitor = false;
REC.monChosen = false;
REC.monVol = 0.9;
REC.phones = null;
const PHONES =
  /head ?(phone|set)|ear ?(bud|pod|phone)|airpods|\bbuds\b|beats|wh-|wf-|bose|sennheiser|jabra|skullcandy|sony|galaxy buds|pixel buds|bluetooth|\bbt\b/i;
async function recPhones() {
  let e = [];
  let t = [];
  try {
    const s = await navigator.mediaDevices.enumerateDevices();
    e = s.filter((e) => e.kind === "audiooutput");
    t = s.filter((e) => e.kind === "audioinput");
  } catch (e) {}
  const s = [
    e.find((e) => e.deviceId === "default") || e[0],
    t.find((e) => e.deviceId === (REC.devId || "default")) || t[0],
  ].find((e) => e && PHONES.test(e.label || ""));
  REC.phones = s ? (s.label || "Headphones").replace(/^Default - /, "") : null;
  if (!REC.monChosen) {
    REC.monitor = !!REC.phones;
    recMonitor();
  }
  monPanelDraw();
  return REC.phones;
}
try {
  navigator.mediaDevices?.addEventListener?.("devicechange", () => {
    if ($("studiodlg")?.open) {
      recPhones();
    }
  });
} catch (e) {}
async function micConsent() {
  try {
    if (localStorage.getItem("mv-mic-ok") === "1") {
      return true;
    }
  } catch (e) {}
  return new Promise((e) => {
    const t = Object.assign(document.createElement("dialog"), {
      className: "dlg micdlg",
    });
    t.innerHTML =
      '<h2>Use your microphone</h2>\n      <p>The Studio records from the microphone or audio interface you choose, only while the record button is on.</p>\n      <ul class="miclist"><li>Takes stay on this device. Nothing is uploaded unless you press <b>Save as new version</b> or <b>Send</b>.</li>\n        <li>Your browser asks once for permission. You can take it back any time in the browser’s site settings.</li>\n        <li>A red bar and a pulsing record button show whenever it’s recording.</li></ul>\n      <label class="ck"><input type="checkbox" id="micagree"> Everyone I record knows and agrees to be recorded.</label>\n      <div class="acts"><button class="btn" type="button" value="no">Not now</button><button class="btn primary" type="button" value="ok" id="micgo" disabled>Allow microphone</button></div>';
    ($("studiodlg") || document.body).append(t);
    t.showModal();
    t.querySelector("#micagree").onchange = (e) => {
      t.querySelector("#micgo").disabled = !e.target.checked;
    };
    t.addEventListener("click", (s) => {
      const a = s.target.closest("button[value]");
      if (!a) {
        return;
      }
      const n = a.value === "ok";
      if (n) {
        try {
          localStorage.setItem("mv-mic-ok", "1");
        } catch (e) {}
      }
      t.close();
      t.remove();
      e(n);
    });
    t.addEventListener("cancel", () => {
      t.remove();
      e(false);
    });
  });
}
async function micState() {
  try {
    return (
      await navigator.permissions.query({
        name: "microphone",
      })
    ).state;
  } catch (e) {
    return "prompt";
  }
}
async function recInputs() {
  try {
    return (await navigator.mediaDevices.enumerateDevices()).filter((e) => e.kind === "audioinput");
  } catch (e) {
    return [];
  }
}
async function recOpen() {
  if (REC.stream) {
    return;
  }
  if (!(await micConsent())) {
    throw {
      message: "the microphone wasn’t turned on",
    };
  }
  const e = {
    echoCancellation: false,
    noiseSuppression: false,
    autoGainControl: false,
    channelCount: {
      ideal: 1,
    },
    latency: {
      ideal: 0.005,
    },
  };
  if (REC.devId) {
    e.deviceId = {
      exact: REC.devId,
    };
  }
  try {
    REC.stream = await navigator.mediaDevices.getUserMedia({
      audio: e,
    });
  } catch (e) {
    if (REC.devId) {
      REC.devId = null;
      return recOpen();
    }
    throw {
      message:
        e?.name === "NotAllowedError"
          ? "the microphone isn’t allowed. Allow it in the browser’s site settings, then try again."
          : "no microphone was found",
    };
  }
  await stWorklets(ST.ac);
  ST.ac._mvOk = await ST.ac._mv;
  REC.src = ST.ac.createMediaStreamSource(REC.stream);
  REC.node = new AudioWorkletNode(ST.ac, "mv-rec");
  REC.node.port.onmessage = (e) => {
    if (REC.parts) {
      REC.parts.push(e.data);
    }
  };
  REC.src.connect(REC.node);
  const t = ST.ac.createGain();
  t.gain.value = 0;
  REC.node.connect(t).connect(ST.ac.destination);
  REC.meter = ST.ac.createAnalyser();
  REC.meter.fftSize = 512;
  REC.src.connect(REC.meter);
  await recPhones();
  recMonitor();
  monMeter();
}
function recMonitor() {
  if (!REC.src) {
    return;
  }
  try {
    REC.monTune?.disconnect();
    REC.mon?.disconnect();
  } catch (e) {}
  const e = ST.proj.tracks.find((e) => e.arm);
  REC.mon = ST.ac.createGain();
  REC.mon.gain.value = REC.monitor ? REC.monVol * (e ? e.vol : 0.85) : 0;
  REC.monTune = e && e.tune?.on ? tuneNode(ST.ac, e) : null;
  if (REC.monTune) {
    REC.src.connect(REC.monTune).connect(REC.mon);
  } else {
    REC.src.connect(REC.mon);
  }
  REC.mon.connect(ST.ac.destination);
}
function recClose() {
  cancelAnimationFrame(REC.raf);
  try {
    REC.meter?.disconnect();
    REC.stream?.getTracks().forEach((e) => e.stop());
    REC.src?.disconnect();
    REC.node?.disconnect();
    REC.mon?.disconnect();
    REC.monTune?.disconnect();
  } catch (e) {}
  Object.assign(REC, {
    stream: null,
    src: null,
    node: null,
    mon: null,
    monTune: null,
    parts: null,
  });
}
async function recStart() {
  let e = ST.proj.tracks.find((e) => e.arm);
  if (!e) {
    stChange(() => {
      e = TRK_DEF("Vocals");
      e.arm = true;
      e.tune = {
        ...TUNE_DEF(),
        on: false,
      };
      ST.proj.tracks.push(e);
    });
    e = ST.proj.tracks.find((e) => e.arm);
  }
  try {
    await recOpen();
  } catch (e) {
    toast("Can’t record: " + (e?.message || e));
    return;
  }
  recMonitor();
  if (ST.proj.speed !== 1) {
    ST.recSpeed = ST.proj.speed;
    ST.proj.speed = 1;
    stDraw();
    toast("Recording plays the song at normal speed. Your speed comes back after.");
  }
  stStop(true);
  REC.parts = [];
  REC.track = e.id;
  REC.from = ST.pos;
  REC.node.port.postMessage({
    on: true,
  });
  ST.rec = true;
  stPlay();
  $("strec")?.setAttribute("aria-pressed", "true");
  $("studiodlg").classList.add("recording");
}
async function recStop() {
  if (!ST.rec) {
    return;
  }
  ST.rec = false;
  REC.node?.port.postMessage({
    on: false,
  });
  stStop();
  $("strec")?.setAttribute("aria-pressed", "false");
  $("studiodlg").classList.remove("recording");
  if (ST.recSpeed) {
    ST.proj.speed = ST.recSpeed;
    ST.recSpeed = null;
    stSave();
  }
  const e = REC.parts || [];
  REC.parts = null;
  const t = e.reduce((e, t) => e + t[0].length, 0);
  if (t < ST.ac.sampleRate * 0.3) {
    stDraw();
    return;
  }
  const s = new Float32Array(t);
  const a = new Float32Array(t);
  let n = 0;
  for (const [t, o] of e) {
    s.set(t, n);
    a.set(o, n);
    n += t.length;
  }
  const o = REC.stream?.getAudioTracks()[0];
  const i = o?.getSettings?.().latency || 0.01;
  const r = Math.min(0.5, (ST.ac.outputLatency || 0) + (ST.ac.baseLatency || 0) + i + (ST.latFix || 0));
  const l = wavOf(
    {
      chans: [s, a],
      sr: ST.ac.sampleRate,
    },
    24,
  );
  const c = stUid();
  const d = `Take ${(ST.proj.tracks.find((e) => e.id === REC.track)?.clips.length || 0) + 1} ${new Date().toTimeString().slice(0, 5)}.wav`;
  await cachePut("studio:" + c, l);
  const u = await ST.ac.decodeAudioData(await l.arrayBuffer());
  const p = {
    kind: "u",
    key: c,
    name: d,
  };
  ST.bufs.set(srcId(p), u);
  ST.peaks.set(srcId(p), stPeaks(u));
  stChange(() => {
    const e = ST.proj.tracks.find((e) => e.id === REC.track) || ST.proj.tracks.at(-1);
    const t = {
      id: stUid(),
      src: p,
      start: REC.from,
      off: Math.min(r, u.duration - 0.1),
      len: Math.max(0.1, u.duration - r),
      gain: 1,
      fin: 0,
      fout: 0,
      rev: false,
    };
    e.clips.push(t);
    ST.sel = t.id;
  });
  toast(
    `Recorded ${d.replace(".wav", "")} (${(t / ST.ac.sampleRate).toFixed(1)} s), lined up for ${Math.round(r * 1000)} ms of delay.`,
  );
}
async function monPanel() {
  const e = $("studiodlg");
  let t = $("monpanel");
  if (t && !t.hidden) {
    t.hidden = true;
    $("stin").setAttribute("aria-pressed", "false");
    return;
  }
  if (!t) {
    t = Object.assign(document.createElement("section"), {
      id: "monpanel",
      className: "monpanel",
    });
    t.setAttribute("aria-label", "Monitoring");
    e.querySelector(".sthdr").after(t);
    t.addEventListener("click", async (e) => {
      const s = e.target.closest("[data-mon]");
      if (!s) {
        return;
      }
      const a = s.dataset.mon;
      if (a === "allow") {
        try {
          await recOpen();
        } catch (e) {
          toast("Microphone: " + (e?.message || e));
        }
        monPanelDraw();
      } else if (a === "toggle") {
        const e = !REC.monitor;
        if (e && !REC.phones && !(await monWarn())) {
          return;
        }
        REC.monitor = e;
        REC.monChosen = true;
        recMonitor();
        monPanelDraw();
      } else if (a === "close") {
        t.hidden = true;
        $("stin").setAttribute("aria-pressed", "false");
      } else if (a === "phones") {
        recPhones();
      }
    });
    t.addEventListener("change", async (e) => {
      if (e.target.id === "monin") {
        REC.devId = e.target.value || null;
        try {
          localStorage.setItem("mv-st-in", REC.devId || "");
        } catch (e) {}
        const t = !!REC.stream;
        recClose();
        if (t) {
          try {
            await recOpen();
          } catch (e) {
            toast("Can’t use that input: " + (e?.message || e));
          }
        }
        recPhones();
      }
      if (e.target.id === "monlat") {
        ST.latFix = (+e.target.value || 0) / 1000;
        try {
          localStorage.setItem("mv-st-lat", ST.latFix);
        } catch (e) {}
      }
    });
    t.addEventListener("input", (e) => {
      if (e.target.id === "monvol") {
        REC.monVol = +e.target.value;
        recMonitor();
      }
    });
  }
  t.hidden = false;
  $("stin").setAttribute("aria-pressed", "true");
  await recPhones();
  monPanelDraw();
}
function monWarn() {
  return new Promise((e) => {
    const t = Object.assign(document.createElement("dialog"), {
      className: "dlg micdlg",
    });
    t.innerHTML =
      '<h2>No headphones found</h2><p>Hearing yourself through speakers sends your voice back into the microphone. That makes a loud squeal (feedback) and puts the song into your take.</p><p>Plug in headphones first. If you’re already wearing some the app doesn’t recognise, you can turn it on anyway.</p><div class="acts"><button class="btn" type="button" value="no">Keep it off</button><button class="btn" type="button" value="ok">I’m wearing headphones</button></div>';
    $("studiodlg").append(t);
    t.showModal();
    t.addEventListener("click", (s) => {
      const a = s.target.closest("button[value]");
      if (a) {
        t.close();
        t.remove();
        e(a.value === "ok");
      }
    });
    t.addEventListener("cancel", () => {
      t.remove();
      e(false);
    });
  });
}
async function monPanelDraw() {
  const e = $("monpanel");
  if (!e || e.hidden) {
    return;
  }
  const t = REC.stream ? "granted" : await micState();
  const s = await recInputs();
  const a = REC.devId || s[0]?.deviceId || "";
  const n = ST.proj?.tracks.find((e) => e.arm);
  e.innerHTML = `<div class="monh"><b>Monitoring</b><button type="button" class="ib" data-mon="close" aria-label="Close monitoring">✕</button></div>\n    <div class="mongrid">\n      <label class="monrow"><span>Microphone</span><select id="monin" aria-label="Microphone">${s.length ? s.map((e, t) => `<option value="${esc(e.deviceId)}"${e.deviceId === a ? " selected" : ""}>${esc(e.label || "Input " + (t + 1))}</option>`).join("") : '<option value="">Default microphone</option>'}</select></label>\n      <div class="monrow"><span>Level</span><div class="monmeter" aria-hidden="true"><i id="monlvl"></i></div>${t === "granted" ? "" : `<button type="button" class="btn primary" data-mon="allow">${t === "denied" ? "Microphone blocked: how to allow" : "Allow microphone"}</button>`}</div>\n      <div class="monrow"><span>Hear yourself</span><button type="button" class="swt" data-mon="toggle" role="switch" aria-checked="${REC.monitor}"><i></i></button><input type="range" id="monvol" min="0" max="1.5" step="0.01" value="${REC.monVol}" aria-label="Monitor volume"${REC.monitor ? "" : " disabled"}><span class="note">${n?.tune?.on ? "with Tune on " + esc(n.name) : n ? "through " + esc(n.name) : "arm a track (●) to record"}</span></div>\n      <div class="monrow"><span>Headphones</span><span class="${REC.phones ? "ok" : "note"}">${REC.phones ? "🎧 " + esc(REC.phones) : "None found"}</span><button type="button" class="chip" data-mon="phones">Check again</button></div>\n      <label class="monrow"><span>Line-up nudge</span><input type="number" id="monlat" step="1" value="${Math.round((ST.latFix || 0) * 1000)}"> <span class="note">ms. If takes land late, raise it; early, lower it.</span></label>\n    </div>\n    ${REC.monitor && !REC.phones ? '<div class="monwarn">⚠ You’re hearing yourself without headphones found. Speakers will feed back into the microphone (a loud squeal) and leak the song into your take.</div>' : REC.monitor ? "" : '<div class="note monnote">Hearing yourself is off. It turns on by itself when headphones are plugged in.</div>'}\n    ${t === "denied" ? '<div class="monwarn">The browser has blocked the microphone for this site. Open the site settings (the icon left of the address), allow Microphone, then reload.</div>' : ""}\n    <p class="note monlegal">Takes stay on this device until you save or send them. Only record people who’ve agreed. Microphone access can be removed any time in the browser’s site settings.</p>`;
  monMeter();
}
function monMeter() {
  cancelAnimationFrame(REC.raf);
  if (!REC.meter) {
    return;
  }
  const e = new Float32Array(REC.meter.fftSize);
  const t = () => {
    const s = $("monlvl");
    if (!s || !REC.meter) {
      return;
    }
    REC.meter.getFloatTimeDomainData(e);
    let a = 0;
    for (const t of e) {
      a = Math.max(a, Math.abs(t));
    }
    const n = Math.log10(a || 0.000001) * 20;
    s.style.width = Math.max(0, Math.min(100, ((n + 60) / 60) * 100)) + "%";
    s.classList.toggle("hot", n > -3);
    REC.raf = requestAnimationFrame(t);
  };
  t();
}
try {
  ST.latFix = +localStorage.getItem("mv-st-lat") || 0;
} catch (e) {}
function stAutoTempoKey(e) {
  const t = ST.proj;
  const s = songs.get(t.k);
  if (!t || !s) {
    return;
  }
  const a = e || t.bpmSrc !== "you";
  const n = e || t.keySrc !== "you";
  if (!a && !n) {
    return;
  }
  const o = [...(t.tracks[0]?.clips || [])].sort((e, t) => t.len - e.len)[0];
  const i = o && o.src.kind === "v" ? stVersion(o.src) : null;
  const r = (i && anOf(i)) || anOf(s.versions.find((e) => anOf(e)?.bpm || anOf(e)?.key));
  const l = (s, i, r) => {
    const l = JSON.stringify([t.bpm, t.key]);
    stSnap();
    if (a && s) {
      t.bpm = Math.round(s * 10) / 10;
      t.bpmSrc = r;
    }
    if (n && i) {
      t.key = {
        tonic: i.tonic,
        mode: i.mode === "minor" ? "minor" : "major",
      };
      t.keySrc = r;
    }
    if (JSON.stringify([t.bpm, t.key]) === l) {
      ST.undo.pop();
    } else {
      if (e || r !== "mac" || !t.gridOff) {
        const e = o;
        if (e) {
          const s = e.start + stFirstHit(e);
          if (s > 0.03 && s < 12) {
            t.gridOff = +(s % (stBeat() * 4)).toFixed(3);
          }
        }
      }
      stSave();
      stDraw();
      stRetune();
      if (e || r === "here") {
        toast(`${t.bpm} BPM · ${keyName(t.key)}${r === "mac" ? " (from your Mac’s analysis)" : " (worked out here)"}.`);
      }
    }
  };
  if (
    r &&
    (r.bpm?.bpm || r.key) &&
    !e &&
    (l(r.bpm?.bpm, r.key && r.key.tonic != null ? r.key : null, "mac"), (!a || r.bpm?.bpm) && (!n || r.key))
  ) {
    return;
  }
  const c = o && ST.bufs.get(srcId(o.src));
  if (!c) {
    return;
  }
  const d = $("studiodlg")?.querySelector(".stmsg");
  if (d) {
    d.hidden = false;
    d.textContent = "Listening for tempo and key…";
  }
  setTimeout(() => {
    try {
      const e = detectTempoKey(c);
      l(e.bpm, e.key, "here");
    } catch (e) {}
    if (d) {
      d.hidden = true;
    }
  }, 30);
}
function stRetune() {
  if (ST.graph) {
    for (const e of ST.proj.tracks) {
      const t = ST.graph.strips.get(e.id);
      t?.tn?.port.postMessage(tuneMsg(e));
    }
  }
  if (REC.monTune) {
    const e = ST.proj.tracks.find((e) => e.arm);
    if (e) {
      REC.monTune.port.postMessage(tuneMsg(e));
    }
  }
}
function stSplit(e, t) {
  const [s, a] = stFindClip(e);
  return (
    !!a &&
    !(t <= a.start + 0.01) &&
    !(t >= a.start + a.len - 0.01) &&
    (stChange(() => {
      const e = t - a.start;
      const n = {
        ...a,
        id: stUid(),
        start: t,
        off: a.rev ? a.off : a.off + e,
        len: a.len - e,
        fin: 0,
      };
      if (a.rev) {
        a.off = a.off + (a.len - e);
      }
      a.len = e;
      a.fout = 0;
      s.clips.push(n);
      ST.sel = n.id;
    }),
    true)
  );
}
function stSlice(e, t) {
  const [s, a] = stFindClip(e);
  if (!a) {
    return;
  }
  const n = stBeat() * t;
  let o = 0;
  stChange(() => {
    const e = [];
    for (let t = a.start; t < a.start + a.len - 0.01; t += n) {
      const s = Math.min(n, a.start + a.len - t);
      const i = t - a.start;
      e.push({
        ...a,
        id: stUid(),
        start: t,
        off: a.rev ? a.off + a.len - i - s : a.off + i,
        len: s,
        fin: 0,
        fout: 0,
      });
      o++;
    }
    s.clips.splice(s.clips.indexOf(a), 1, ...e);
    ST.sel = e[0]?.id;
  });
  toast(
    `Chopped into ${o} slices of ${t === 1 ? "1 beat" : t + " beats"}. Drag slices to rearrange, Delete to drop one, D to repeat one.`,
  );
}
function stDup(e) {
  const [t, s] = stFindClip(e);
  if (s) {
    stChange(() => {
      const e = {
        ...s,
        id: stUid(),
        start: s.start + s.len,
      };
      t.clips.push(e);
      ST.sel = e.id;
    });
  }
}
function stDel(e) {
  const [t, s] = stFindClip(e);
  if (s) {
    stChange(() => {
      t.clips.splice(t.clips.indexOf(s), 1);
      ST.sel = null;
    });
  }
}
function stUndo(e = true) {
  const t = e ? ST.undo : ST.redo;
  const s = e ? ST.redo : ST.undo;
  if (t.length) {
    s.push(JSON.stringify(ST.proj));
    ST.proj = JSON.parse(t.pop());
    stSave();
    stDraw();
  }
}
const stSessOf = (e, t) => (t && noteOf(e)?.studio?.[normName(t.name)]) || null;
function stChoice(e, t, s, a) {
  return new Promise((n) => {
    const o = Object.assign(document.createElement("dialog"), {
      className: "dlg micdlg",
    });
    o.innerHTML = `<h2>${esc(e)}</h2><p>${esc(t)}</p><div class="acts"><button class="btn" type="button" value="b">${esc(a)}</button><button class="btn primary" type="button" value="a">${esc(s)}</button></div>`;
    document.body.append(o);
    o.showModal();
    o.addEventListener("click", (e) => {
      const t = e.target.closest("button[value]");
      if (t) {
        o.close();
        o.remove();
        n(t.value);
      }
    });
    o.addEventListener("cancel", () => {
      o.remove();
      n(null);
    });
  });
}
async function openStudio(e, t) {
  const s = songs.get(e);
  if (!s) {
    return;
  }
  $("audio").pause();
  let a = null;
  try {
    a = JSON.parse(localStorage.getItem(stKey(e)) || "null");
  } catch (e) {}
  const n = stSessOf(e, t);
  if (n) {
    a = JSON.parse(JSON.stringify(n));
    a.k = e;
    toast(`Opened the Studio session that made “${versionLabel(t.name)}”.`);
  } else if (t && a && a.tracks?.some((e) => e.clips.length) && a.from && a.from !== normName(t.name)) {
    const e = await stChoice(
      "Open in Studio",
      `You have a Studio session for this song from another version. Start fresh from “${versionLabel(t.name)}”, or keep working on your last session?`,
      "Start fresh from this version",
      "Keep my last session",
    );
    if (e == null) {
      return;
    }
    if (e === "a") {
      a = null;
    }
  } else if (t && a && !a.from && a.tracks?.[0]?.clips?.[0]?.src?.name !== t.name) {
    a = null;
  }
  t = t || bestLatest(s);
  const o = Math.round(anOf(t)?.bpm?.bpm || anOf(s.versions.find((e) => anOf(e)?.bpm))?.bpm?.bpm || 120);
  ST.proj =
    a && a.tracks?.length
      ? a
      : {
          k: e,
          bpm: o,
          bpmSrc: anOf(t)?.bpm?.bpm ? "mac" : "guess",
          key:
            anOf(t)?.key?.tonic != null
              ? {
                  tonic: anOf(t).key.tonic,
                  mode: anOf(t).key.mode,
                }
              : null,
          keySrc: anOf(t)?.key ? "mac" : "guess",
          speed: 1,
          keep: false,
          master: 0.9,
          from: t ? normName(t.name) : "",
          tracks: [TRK_DEF("Song")],
        };
  ST.undo = [];
  ST.redo = [];
  ST.sel = null;
  ST.pos = 0;
  ST.loop = false;
  ST.loopR = ST.proj.loopR || null;
  ST.bufs.clear();
  ST.peaks.clear();
  revCache.clear();
  try {
    ST.ac?.close();
  } catch (e) {}
  recClose();
  ST.ac = new AudioContext({
    latencyHint: "interactive",
  });
  stWorklets(ST.ac).then((e) => {
    if (ST.ac) {
      ST.ac._mvOk = e;
    }
  });
  const i = $("studiodlg") || stDialog();
  i.querySelector(".sttitle").textContent = s.plate || s.title;
  i.querySelectorAll(".stsheet").forEach((x) => (x.hidden = true));
  i.querySelector("#stloop")?.setAttribute("aria-pressed", "false");
  stTransport();
  if (!i.open) {
    i.showModal();
    i.querySelector(".stwrap").focus({ preventScroll: true });   // no focus ring on the first button
  }
  const r = i.querySelector(".stmsg");
  r.hidden = false;
  r.textContent = "Loading audio…";
  try {
    const e = [...new Map(ST.proj.tracks.flatMap((e) => e.clips.map((e) => [srcId(e.src), e.src]))).values()];
    if (a && a.tracks?.some((e) => e.clips.length)) {
      let t = 0;
      for (const s of e) {
        r.textContent = `Loading audio… ${++t} of ${e.length}`;
        try {
          await stLoad(s);
        } catch (e) {
          toast(String(e?.message || e));
        }
      }
    } else if (t) {
      await stLoad({
        kind: "v",
        id: t.id,
        name: t.name,
      });
      const e = ST.bufs.get(
        srcId({
          kind: "v",
          id: t.id,
          name: t.name,
        }),
      );
      ST.proj.tracks[0].clips = [
        {
          id: stUid(),
          src: {
            kind: "v",
            id: t.id,
            name: t.name,
          },
          start: 0,
          off: 0,
          len: e.duration,
          gain: 1,
          fin: 0,
          fout: 0,
          rev: false,
        },
      ];
      ST.proj.tracks[0].name = versionLabel(t.name).replace(/ · (MP3|WAV)$/, "");
      const s = stFirstHit(ST.proj.tracks[0].clips[0]);
      if (s > 0.03 && s < 12) {
        ST.proj.gridOff = +(s % (stBeat() * 4)).toFixed(3);
      }
      stSave();
    }
    r.hidden = true;
    stAutoTempoKey(false);
  } catch (e) {
    r.textContent = "Couldn’t load the song: " + (e?.message || e?.code || e);
  }
  stDraw();
}
// Studio icons: one stroke style, 24px grid
const STI = (() => {
  const S = (d, f) => `<svg viewBox="0 0 24 24" width="20" height="20" ${f ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"'} aria-hidden="true">${d}</svg>`;
  return {
    down: S('<path d="M6 9l6 6 6-6"/>'),
    home: S('<rect x="5" y="5" width="2.4" height="14" rx="1"/><path d="M19 6v12l-9.5-6z"/>', true),
    back: S('<path d="M11 6l-7 6 7 6zM20 6l-7 6 7 6z"/>', true),
    fwd: S('<path d="M13 6l7 6-7 6zM4 6l7 6-7 6z"/>', true),
    end: S('<rect x="16.6" y="5" width="2.4" height="14" rx="1"/><path d="M5 6v12l9.5-6z"/>', true),
    cycle: S('<path d="M4 12a6 6 0 0 1 6-6h8M15 3l3 3-3 3M20 12a6 6 0 0 1-6 6H6M9 21l-3-3 3-3"/>'),
    follow: S('<path d="M12 4v16M5 9l-3 3 3 3M19 9l3 3-3 3"/>'),
    mic: S('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
    undo: S('<path d="M9 7L4 12l5 5M4 12h10a6 6 0 0 1 0 12"/>'),
    redo: S('<path d="M15 7l5 5-5 5M20 12H10a6 6 0 0 0 0 12"/>'),
    share: S('<path d="M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>'),
    dl: S('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'),
    plus: S('<path d="M12 5v14M5 12h14"/>'),
    minus: S('<path d="M5 12h14"/>'),
    x: S('<path d="M6 6l12 12M18 6L6 18"/>'),
    snap: S('<path d="M5 4h4v8a3 3 0 0 0 6 0V4h4v8a7 7 0 0 1-14 0z"/><path d="M5 8h4M15 8h4"/>'),
    marker: S('<path d="M6 21V4h11l-2 4 2 4H6"/>'),
    split: S('<path d="M12 3v18M7 8l-3 4 3 4M17 8l3 4-3 4"/>'),
    trash: S('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
    more: S('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>', true),
  };
})();
function stDialog() {
  const e = Object.assign(document.createElement("dialog"), {
    id: "studiodlg",
    className: "studiodlg",
  });
  // Layout (Logic-style): title + actions, a control bar (transport, LCD, modes), the whole-song overview, then one
  // scroll area where the ruler stays pinned on top and the track headers stay pinned on the left, so headers and
  // lanes always line up. Clip tools show at the bottom only while a clip is selected. Song, Share and Track
  // settings open as sheets. Every control keeps its id, so the handlers below are the same ones as before.
  e.innerHTML = `<div class="stwrap" tabindex="-1">
    <div class="sthdr">
      <div class="stttl"><button type="button" class="stic" id="stclose" aria-label="Close Studio" title="Close">${STI.down}</button>
        <div class="stname"><b class="sttitle"></b><span class="stsub">Studio · saved as you go</span></div></div>
      <div class="stctl">
        <div class="sttr" role="group" aria-label="Transport">
          <button type="button" class="stic" id="sthome" title="Go to the start (Return)" aria-label="Go to the start">${STI.home}</button>
          <button type="button" class="stic" id="stbk" title="Back one bar (←)" aria-label="Back one bar">${STI.back}</button>
          <button type="button" class="stplay" id="stplay" aria-label="Play (Space)"></button>
          <button type="button" class="strec" id="strec" aria-pressed="false" title="Record on the armed track (R)" aria-label="Record"><i></i></button>
          <button type="button" class="stic" id="stfw" title="Forward one bar (→)" aria-label="Forward one bar">${STI.fwd}</button>
          <button type="button" class="stic stdesk" id="stendb" title="Go to the end (End)" aria-label="Go to the end">${STI.end}</button>
        </div>
        <button type="button" class="stlcd" id="stlcd" title="Tempo, key, speed and master level" aria-haspopup="dialog">
          <span class="lcdpos"><b id="stbar">1.1</b><span id="sttime">0:00.0</span></span>
          <span class="lcdsong"><span><b id="stbpmv">120</b> bpm</span><span><b id="stkeyv">—</b></span></span>
        </button>
        <div class="stmodes" role="group" aria-label="Modes">
          <button type="button" class="stic" id="stloop" aria-pressed="false" title="Cycle: loop the yellow range (C)" aria-label="Cycle">${STI.cycle}</button>
          <button type="button" class="stic" id="stfollow" aria-pressed="false" title="Catch: scroll with the playhead" aria-label="Catch playhead">${STI.follow}</button>
          <button type="button" class="stic" id="stin" aria-pressed="false" title="Microphone and monitoring" aria-label="Microphone and monitoring">${STI.mic}</button>
        </div>
      </div>
      <div class="stact">
        <button type="button" class="stic" id="stundo" title="Undo (⌘Z)" aria-label="Undo">${STI.undo}</button>
        <button type="button" class="stic" id="stredo" title="Redo (⇧⌘Z)" aria-label="Redo">${STI.redo}</button>
        <button type="button" class="stic" id="stshare" title="Download or send" aria-label="Download or send" aria-haspopup="dialog">${STI.share}</button>
        <button type="button" class="stsave" id="stsave">Save version</button>
      </div>
    </div>
    <div class="stov" id="stov" title="The whole song. Tap or drag to jump anywhere."><canvas id="stovc" height="28"></canvas><div class="stovw" id="stovw"></div><div class="stovh" id="stovh"></div></div>
    <div class="stmsg" role="status">Loading…</div>
    <div class="starea"><div class="stscroll" id="stscroll"><div class="stgrid">
      <div class="stcorner"><span>Tracks</span></div>
      <div class="struler" id="struler" aria-label="Ruler: cycle range, markers and bars"><div class="strcyc" id="strcyc"><i class="stcyc" id="stcyc" hidden><b data-ce="l"></b><b data-ce="r"></b></i></div><div class="strmk" id="strmk"></div><div class="strbars" id="strbars"></div><i class="strhead" id="strhead"></i></div>
      <div class="stheads" id="stheads"></div>
      <div class="stlanes" id="stlanes"><div class="sthead" id="sthead"></div></div>
    </div></div></div>
    <div class="stbot">
      <div class="stdeck" id="stdeck">
        <button type="button" class="stbtn" id="sttrack">${STI.plus}<span>Track</span></button>
        <button type="button" class="stbtn" id="stadd">${STI.plus}<span>Audio</span></button>
        <button type="button" class="stbtn" id="stmark" title="Add a marker at the playhead (M)">${STI.marker}<span>Marker</span></button>
        <span class="stsp"></span>
        <button type="button" class="stic" id="stsnap" aria-pressed="true" title="Snap to the grid, the playhead and other clips" aria-label="Snap">${STI.snap}</button>
        <button type="button" class="stic" id="stzo" title="Zoom out" aria-label="Zoom out">${STI.minus}</button>
        <button type="button" class="stic" id="stzi" title="Zoom in" aria-label="Zoom in">${STI.plus}</button>
      </div>
      <div class="sttools" id="sttools" hidden></div>
    </div>
    <section class="stsheet" id="stsong" hidden aria-label="Song settings"><header><b>Song</b><button type="button" class="stic" data-shclose aria-label="Close">${STI.x}</button></header>
      <div class="strow"><span>Tempo</span><label class="stnum"><input type="number" id="stbpm" min="40" max="240" step="0.1" aria-label="Tempo in BPM"> bpm</label></div>
      <div class="strow"><span>Key</span><button type="button" class="stfield" id="stkeyb" title="Song key, used by Tune"><b class="stkeyl">—</b></button></div>
      <div class="strow"><span>Speed</span><input type="range" id="stspeed" min="0.5" max="1.5" step="0.01" aria-label="Speed"><output id="stspo">1.00×</output></div>
      <label class="strow ck"><span>Keep pitch in render</span><input type="checkbox" id="stkeep"></label>
      <div class="strow"><span>Master</span><input type="range" id="stmaster" min="0" max="1.3" step="0.01" aria-label="Master level"></div>
      <div class="strow"><span>Grid</span><button type="button" class="stfield" id="stgrid" title="Line bar 1 up with the song’s first hit">Line bar 1 up with the first hit</button></div>
    </section>
    <section class="stsheet" id="stshr" hidden aria-label="Download or send"><header><b>Download or send</b><button type="button" class="stic" data-shclose aria-label="Close">${STI.x}</button></header>
      <div class="strow"><span>File type</span><select id="stfmt" aria-label="File type"><option value="mp3">MP3 320</option><option value="wav">WAV 24-bit</option></select></div>
      <div class="stshbtns"><button type="button" class="stbtn" id="stdl">${STI.dl}<span>Download</span></button><button type="button" class="stbtn" id="stsend">${STI.share}<span>Send</span></button></div>
    </section>
    <section class="stsheet" id="sttrk" hidden aria-label="Track settings"></section>
  </div>`;
  document.body.append(e);
  const t = (t) => e.querySelector(t);
  e.addEventListener("close", () => {
    if (ST.rec) {
      recStop();
    }
    recClose();
    stStop();
    try {
      ST.ac?.close();
    } catch (e) {}
    ST.ac = null;
    ST.bufs.clear();
    ST.peaks.clear();
    revCache.clear();
  });
  t("#stclose").onclick = () => e.close();
  t("#stlcd").onclick = () => stSheet("stsong");
  t("#stshare").onclick = () => stSheet("stshr");
  e.addEventListener("click", (x) => {
    if (x.target.closest("[data-shclose]")) {
      stSheet(null);
      return;
    }
    // tapping outside an open sheet closes it (menus that open from a sheet are left alone)
    const open = e.querySelector(".stsheet:not([hidden])");
    if (open && !x.target.closest(".stsheet,#stlcd,#stshare,.sthn,.popmenu,.pop,[role=menu]")) {
      stSheet(null);
    }
  });
  t("#stmark").onclick = () => stAddMarker();
  t("#stplay").onclick = () => (ST.playing ? stStop() : stPlay());
  t("#sthome").onclick = () => {
    stSeek(0);
    t("#stscroll").scrollLeft = 0;
  };
  t("#stendb").onclick = () => stSeek(stEnd());
  const s = (e) => {
    const t = stBeat() * 4;
    const s = (ST.pos - stOff()) / t;
    const a = e < 0 ? Math.ceil(s - 0.02) - 1 : Math.floor(s + 0.02) + 1;
    stSeek(Math.max(0, a * t + stOff()));
    stShow(ST.pos);
  };
  t("#stbk").onclick = () => s(-1);
  t("#stfw").onclick = () => s(1);
  t("#stfollow").onclick = () => {
    ST.follow = !ST.follow;
    t("#stfollow").setAttribute("aria-pressed", ST.follow);
    if (ST.follow) {
      stShow(ST.pos, true);
    }
  };
  t("#stgrid").onclick = stAutoGrid;
  const a = (e) => {
    const s = t("#stov").getBoundingClientRect();
    const a = Math.max(0, Math.min(1, (e.clientX - s.left) / s.width)) * stEnd();
    stSeek(a);
    stShow(a, true);
  };
  t("#stov").addEventListener("pointerdown", (e) => {
    e.preventDefault();
    a(e);
    const t = (e) => a(e);
    const s = () => {
      removeEventListener("pointermove", t);
      removeEventListener("pointerup", s);
    };
    addEventListener("pointermove", t);
    addEventListener("pointerup", s);
  });
  t("#stscroll").addEventListener("scroll", stOvWin, {
    passive: true,
  });
  const n = () => {
    if (ST.follow && ST.playing) {
      ST.follow = false;
      t("#stfollow").setAttribute("aria-pressed", "false");
    }
  };
  t("#stscroll").addEventListener("wheel", n, {
    passive: true,
  });
  t("#stscroll").addEventListener("touchstart", n, {
    passive: true,
  });
  t("#stscroll").addEventListener("pointerdown", (e) => {
    if (e.target === t("#stscroll") || (e.target === t("#stlanes") && e.offsetX < 0)) {
      stSeek(0);
    }
  });
  t("#stloop").onclick = () => {
    ST.loop = !ST.loop;
    if (ST.loop && !ST.proj.loopR) {
      // no range yet: the selected clip, or four bars from the playhead
      const [, c] = stFindClip(ST.sel);
      const a = c ? c.start : stSnapT(ST.pos);
      ST.proj.loopR = [a, c ? c.start + c.len : a + stBeat() * 16];
      stSave();
    }
    ST.loopR = ST.proj.loopR;
    t("#stloop").setAttribute("aria-pressed", ST.loop);
    stRulerMarks();
    if (ST.loop && ST.loopR && (ST.pos < ST.loopR[0] || ST.pos >= ST.loopR[1])) {
      stSeek(ST.loopR[0]);
    }
  };
  t("#stbpm").onchange = (e) =>
    stChange(() => {
      ST.proj.bpm = Math.max(40, Math.min(240, +e.target.value || 120));
      ST.proj.bpmSrc = "you";
    });
  t("#stkeyb").onclick = (e) => {
    const t = ST.proj.key;
    popMenu(
      e.currentTarget,
      [
        {
          label: "Detect tempo and key again",
          note: "Listens to the song’s first track",
          value: "auto",
          add: true,
        },
        {
          sep: true,
        },
        ...["minor", "major"].flatMap((e) =>
          KEYN.map((s, a) => ({
            label: s + (e === "minor" ? " minor" : " major"),
            value: a + ":" + e,
            on: t && t.tonic === a && t.mode === e,
          })),
        ),
      ],
      (e) => {
        if (e.value === "auto") {
          stAutoTempoKey(true);
        } else {
          const [t, s] = e.value.split(":");
          stChange(() => {
            ST.proj.key = {
              tonic: +t,
              mode: s,
            };
            ST.proj.keySrc = "you";
          });
          stRetune();
        }
      },
      {
        title: "Song key",
      },
    );
  };
  t("#strec").onclick = () => (ST.rec ? recStop() : recStart());
  t("#stin").onclick = () => monPanel();
  t("#stspeed").oninput = (e) => {
    ST.proj.speed = Math.round(+e.target.value * 100) / 100;
    t("#stspo").textContent = ST.proj.speed.toFixed(2) + "×";
    stSave();
    if (ST.playing) {
      stStop(true);
      stPlay();
    }
  };
  t("#stspeed").ondblclick = (e) => {
    e.target.value = 1;
    e.target.oninput(e);
  };
  t("#stkeep").onchange = (e) => {
    ST.proj.keep = e.target.checked;
    stSave();
  };
  t("#stmaster").oninput = (e) => {
    ST.proj.master = +e.target.value;
    stLive();
    stSave();
  };
  t("#stundo").onclick = () => stUndo(true);
  t("#stredo").onclick = () => stUndo(false);
  t("#stsnap").onclick = () => {
    ST.snap = !ST.snap;
    t("#stsnap").setAttribute("aria-pressed", ST.snap);
  };
  t("#stzi").onclick = () => {
    ST.pps = Math.min(400, ST.pps * 1.5);
    stDraw();
  };
  t("#stzo").onclick = () => {
    ST.pps = Math.max(6, ST.pps / 1.5);
    stDraw();
  };
  t("#stadd").onclick = (e) => stPickVault(e.currentTarget, null);
  t("#sttrack").onclick = () => stChange(() => ST.proj.tracks.push(TRK_DEF("Track " + (ST.proj.tracks.length + 1))));
  t("#stdl").onclick = () => stExport("dl");
  t("#stsend").onclick = () => stExport("send");
  t("#stsave").onclick = () => stExport("save");
  t("#struler").addEventListener("pointerdown", (x) => {
    if (x.button > 0) {
      return;
    }
    x.preventDefault();
    const L = t("#stlanes").getBoundingClientRect();
    const at = (ev) => Math.max(0, (ev.clientX - L.left) / ST.pps);
    const row = x.target.closest("#strcyc") ? "cyc" : x.target.closest("#strmk") ? "mk" : "bars";
    const x0 = x.clientX;
    let moved = false;
    let move = (ev) => stSeek(at(ev));
    let done = () => {};
    if (row === "cyc") {
      const P = ST.proj;
      const edge = x.target.dataset.ce;
      const inside = x.target.closest("#stcyc") && !edge;
      const r0 = P.loopR ? [...P.loopR] : null;
      const t0 = stSnapT(at(x));
      stSnap();
      move = (ev) => {
        if (Math.abs(ev.clientX - x0) < 4 && !moved) {
          return;
        }
        moved = true;
        const tt = stSnapT(at(ev));
        if (edge === "l" && r0) {
          P.loopR = [Math.min(tt, r0[1] - stBeat()), r0[1]];
        } else if (edge === "r" && r0) {
          P.loopR = [r0[0], Math.max(tt, r0[0] + stBeat())];
        } else if (inside && r0) {
          const d = tt - t0;
          const a = Math.max(0, r0[0] + d);
          P.loopR = [a, a + (r0[1] - r0[0])];
        } else {
          P.loopR = [Math.min(t0, tt), Math.max(t0, tt, Math.min(t0, tt) + stBeat())];
        }
        ST.loopR = P.loopR;
        stRulerMarks();
      };
      done = () => {
        if (!moved) {
          ST.undo.pop();
          if (inside || edge) {
            t("#stloop").click();   // tap the range: cycle on/off
          } else if (!P.loopR) {
            // tap an empty strip: four bars from here
            P.loopR = [t0, t0 + stBeat() * 16];
            ST.loopR = P.loopR;
            ST.loop = false;
            t("#stloop").click();
          }
        } else {
          if (!ST.loop) {
            t("#stloop").click();
          }
          stSave();
        }
        stRulerMarks();
      };
    } else if (row === "mk") {
      const b = x.target.closest(".stmk");
      if (!b) {
        // tap the marker strip: move the playhead like the bars strip
        stSeek(at(x));
      } else {
        const k = (ST.proj.markers || []).find((m) => m.id === b.dataset.mk);
        const k0 = k.t;
        stSnap();
        move = (ev) => {
          if (Math.abs(ev.clientX - x0) < 5 && !moved) {
            return;
          }
          moved = true;
          k.t = Math.max(0, stSnapT(k0 + (ev.clientX - x0) / ST.pps));
          b.style.left = k.t * ST.pps + "px";
        };
        done = () => {
          if (moved) {
            stSave();
            stRulerMarks();
          } else {
            ST.undo.pop();
            stMarkerMenu(b, k);
          }
        };
      }
    } else {
      stSeek(at(x));
    }
    const up = () => {
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
      done();
    };
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
  });
  const o = () => matchMedia("(pointer:coarse)").matches;
  const i = (e, t, s) => {
    const a = e.getBoundingClientRect();
    const n = s.clientX - a.left;
    const i = s.clientY - a.top;
    const r = a.width;
    const l = o() ? 20 : 11;
    const c = o() ? 16 : 7;
    const d = (t.fin || 0) * ST.pps;
    const u = r - (t.fout || 0) * ST.pps;
    const gy = 14 + (stGainY(t.gain ?? 1) / 100) * (a.height - 16);   // same place the line is drawn
    // the level line is dragged with a mouse; on touch it would fight with moving the clip (Level slider instead)
    if (!o() && ST.sel === t.id && Math.abs(i - gy) < 6 && n > c && n < r - c && i > l + 4) {
      return "gain";
    }
    if (i < l + 4 && Math.abs(n - d) < l && n < r / 2) {
      return "fin";
    } else if (i < l + 4 && Math.abs(n - u) < l && n > r / 2) {
      return "fout";
    } else if (n < c && r > c * 3) {
      return "l";
    } else if (n > r - c && r > c * 3) {
      return "r";
    } else {
      return "move";
    }
  };
  const r = {
    gain: "ns-resize",
    fin: "nw-resize",
    fout: "ne-resize",
    l: "w-resize",
    r: "e-resize",
    move: "grab",
  };
  t("#stlanes").addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || ST.drag) {
      return;
    }
    const t = e.target.closest(".stclip");
    if (!t) {
      return;
    }
    const [, s] = stFindClip(t.dataset.id);
    if (s) {
      t.style.cursor = r[i(t, s, e)];
    }
  });
  t("#stlanes").addEventListener(
    "touchmove",
    (e) => {
      if (ST.drag) {
        e.preventDefault();
      }
    },
    {
      passive: false,
    },
  );
  {
    const e = new Map();
    let s = null;
    t("#stlanes").addEventListener(
      "pointerdown",
      (t) => {
        if (t.pointerType === "touch") {
          e.set(t.pointerId, [t.clientX, t.clientY]);
          if (e.size === 2) {
            const a =
              t.target.closest(".stclip") ||
              [...e.values()].map(([e, t]) => document.elementFromPoint(e, t)?.closest(".stclip")).find(Boolean);
            const n = [...e.values()];
            s = a
              ? {
                  cl: a,
                  at: Date.now(),
                  start: n.map((e) => [...e]),
                  ax: (n[0][0] + n[1][0]) / 2,
                }
              : null;
            clearTimeout(ST.lp);
            if (ST.drag) {
              ST.drag = null;
              ST.undo.pop();
            }
          } else if (e.size > 2) {
            s = null;
          }
        }
      },
      true,
    );
    addEventListener(
      "pointermove",
      (t) => {
        if (s && e.has(t.pointerId)) {
          s.start.find(Boolean);
          e.set(t.pointerId, [t.clientX, t.clientY]);
          if (
            [...e.values()].some((e, t) => s.start[t] && Math.hypot(e[0] - s.start[t][0], e[1] - s.start[t][1]) > 14)
          ) {
            s = null;
          }
        }
      },
      true,
    );
    const a = (a) => {
      if (e.has(a.pointerId) && (e.delete(a.pointerId), !e.size && s)) {
        const e = s;
        s = null;
        if (Date.now() - e.at < 500) {
          const s = t("#stlanes").getBoundingClientRect();
          setTimeout(() => stClipMenu(e.cl, e.cl.dataset.id, (e.ax - s.left) / ST.pps), 0);
        }
      }
    };
    addEventListener("pointerup", a, true);
    addEventListener("pointercancel", a, true);
  }
  t("#stlanes").addEventListener("pointerdown", (s) => {
    const a = s.target.closest(".stclip");
    const n = t("#stlanes").getBoundingClientRect();
    ST.lastPtr = s.pointerType;
    if (!a) {
      if (!s.target.closest(".stlane")) {
        return;
      }
      const e = s.clientX;
      const t = s.clientY;
      const a = (s) => {
        removeEventListener("pointerup", a);
        if (Math.abs(s.clientX - e) + Math.abs(s.clientY - t) < 8) {
          ST.sel = null;
          stSeek(Math.max(0, (s.clientX - n.left) / ST.pps));
          stDraw();
        }
      };
      addEventListener("pointerup", a);
      return;
    }
    if (!s.isPrimary || s.button > 0) {
      return;
    }
    const [o, r] = stFindClip(a.dataset.id);
    const l = s.pointerType !== "mouse";
    const c = ST.sel === r.id;
    const d = i(a, r, s);
    const u = () => {
      ST.sel = r.id;
      stTools();
      e.querySelectorAll(".stclip").forEach((e) => e.classList.toggle("on", e.dataset.id === r.id));
    };
    const p = s.clientX;
    const m = s.clientY;
    const f = {
      ...r,
    };
    const h = ST.bufs.get(srcId(r.src));
    const g = h ? h.duration : f.off + f.len;
    let b = false;
    const v = (e) => {
      ST.drag = e;
      u();
      stSnap();
      a.classList.add("drag");
      if (l) {
        try {
          navigator.vibrate?.(8);
        } catch (e) {}
      }
    };
    if ((!l || !!c || d === "move") && (!l || d !== "move")) {
      if (!l) {
        s.preventDefault();
      }
      v(d);
    }
    if (!!l && (d === "move" || !c)) {
      clearTimeout(ST.lp);
      ST.lp = setTimeout(() => v("move"), 320);
    }
    const y = () => {
      const t = e.querySelector(`.stclip[data-id="${r.id}"]`);
      if (t) {
        t.style.left = r.start * ST.pps + "px";
        t.style.width = Math.max(4, r.len * ST.pps) + "px";
        const e = t.querySelector(".stf.in");
        const s = t.querySelector(".stf.out");
        if (e) {
          e.style.width = (r.fin || 0) * ST.pps + "px";
        }
        if (s) {
          s.style.width = (r.fout || 0) * ST.pps + "px";
        }
      }
      return t;
    };
    let scrolled = false;
    const A = (e) => {
      if (!ST.drag) {
        if (Math.abs(e.clientX - p) + Math.abs(e.clientY - m) > 8) {
          clearTimeout(ST.lp);
          scrolled = true;   // a swipe: the view scrolls, the clip is left alone
        }
        return;
      }
      const t = (e.clientX - p) / ST.pps;
      if (!b && Math.abs(e.clientX - p) + Math.abs(e.clientY - m) < 3) {
        return;
      }
      b = true;
      const s = ST.drag;
      const a = ST.snap ? (e) => stMagnet(e, r.id) : (e) => e;
      if (s === "gain") {
        const el = document.querySelector(`.stclip[data-id="${r.id}"]`);
        const H = el ? el.clientHeight : 76;
        r.gain = Math.round(Math.max(0, Math.min(2, (f.gain ?? 1) - ((e.clientY - m) / H) * 2)) * 100) / 100;
        if (Math.abs(r.gain - 1) < 0.03) {
          r.gain = 1;   // a little catch at 0 dB
        }
        if (el) {
          el.style.setProperty("--gy", stGainY(r.gain));
          stPaintClip(el);
        }
        stTip(e, s, r);
        return;
      }
      if (s === "fin") {
        r.fin = Math.max(0, Math.min(r.len - (r.fout || 0), f.fin + t));
        if (r.fin < 4 / ST.pps) {
          r.fin = 0;
        }
        stEnsureFades(r);
        y();
      } else if (s === "fout") {
        r.fout = Math.max(0, Math.min(r.len - (r.fin || 0), f.fout - t));
        if (r.fout < 4 / ST.pps) {
          r.fout = 0;
        }
        stEnsureFades(r);
        y();
      } else if (s === "l") {
        const e = r.rev ? f.start - (g - f.off - f.len) : f.start - f.off;
        const s = Math.max(0, a(Math.min(f.start + f.len - 0.05, Math.max(e, f.start + t))));
        const n = s - f.start;
        r.start = s;
        r.len = f.len - n;
        if (!r.rev) {
          r.off = f.off + n;
        }
        r.fin = Math.min(r.fin || 0, r.len);
        y();
      } else if (s === "r") {
        const e = r.rev ? f.len + f.off : g - f.off;
        r.len = Math.max(0.05, Math.min(e, a(f.start + f.len + t) - f.start));
        if (r.rev) {
          r.off = f.off + f.len - r.len;
        }
        r.fout = Math.min(r.fout || 0, r.len);
        y();
      } else {
        const s = Math.max(0, f.start + t);
        if (ST.snap) {
          const e = stMagnet(s, r.id);
          const t = stMagnet(s + r.len, r.id) - r.len;
          r.start = Math.max(0, Math.abs(e - s) <= Math.abs(t - s) ? e : t);
        } else {
          r.start = s;
        }
        const a = y();
        const n = document.elementsFromPoint(e.clientX, e.clientY).find((e) => e.classList?.contains("stlane"));
        const o = n && ST.proj.tracks.find((e) => e.id === n.dataset.t);
        const i = stFindClip(r.id)[0];
        if (o && o !== i) {
          i.clips.splice(i.clips.indexOf(r), 1);
          o.clips.push(r);
          if (a) {
            n.append(a);
          }
        }
      }
      stTip(e, s, r);
    };
    const w = (ev) => {
      clearTimeout(ST.lp);
      removeEventListener("pointermove", A);
      removeEventListener("pointerup", w);
      removeEventListener("pointercancel", w);
      stTip();
      const e = ST.drag;
      ST.drag = null;
      a.classList.remove("drag");
      if (e || !l) {
        if (e && !b) {
          ST.undo.pop();
        }
        if (b) {
          stSave();
          stDraw();
          if (ST.playing) {
            stStop(true);
            stPlay();
          }
        } else {
          stTools();
        }
      } else if (!scrolled && ev?.type !== "pointercancel") {
        u();   // a tap selects; a swipe or a cancelled touch doesn't
      }
    };
    addEventListener("pointermove", A);
    addEventListener("pointerup", w);
    addEventListener("pointercancel", w);
  });
  e.addEventListener("dragover", (t) => {
    if ([...(t.dataTransfer?.items || [])].some((e) => e.kind === "file")) {
      t.preventDefault();
      e.classList.add("drop");
    }
  });
  e.addEventListener("dragleave", (t) => {
    if (t.target === e) {
      e.classList.remove("drop");
    }
  });
  e.addEventListener("drop", async (s) => {
    const a = [...(s.dataTransfer?.files || [])];
    if (!a.length) {
      return;
    }
    s.preventDefault();
    e.classList.remove("drop");
    const n = s.target.closest?.(".stlane");
    const o = t("#stlanes").getBoundingClientRect();
    const i = Math.max(0, stSnapT((s.clientX - o.left) / ST.pps));
    const r = t(".stmsg");
    const l = (e) => {
      r.hidden = !e;
      r.textContent = e || "";
    };
    for (const e of a) {
      try {
        const { blob: t, name: s } = await stImport(e, l);
        const a = stUid();
        await cachePut("studio:" + a, t);
        await stAddSource(
          {
            kind: "u",
            key: a,
            name: s,
          },
          n?.dataset.t || null,
          i,
        );
      } catch (t) {
        toast(`Couldn’t use “${e.name}”: ${t?.message || t}`);
      }
    }
    l("");
  });
  t("#stlanes").addEventListener("contextmenu", (e) => {
    const s = e.target.closest(".stclip");
    if (!s) {
      return;
    }
    e.preventDefault();
    if (ST.lastPtr && ST.lastPtr !== "mouse") {
      return;
    }
    const a = t("#stlanes").getBoundingClientRect();
    ST.sel = s.dataset.id;
    stClipMenu(s, s.dataset.id, (e.clientX - a.left) / ST.pps);
  });
  t("#stlanes").addEventListener("dblclick", (e) => {
    const s = e.target.closest(".stclip");
    if (!s) {
      return;
    }
    const a = t("#stlanes").getBoundingClientRect();
    stSplit(s.dataset.id, stSnapT((e.clientX - a.left) / ST.pps));
  });
  {
    const e = new Map();
    let s = 0;
    let a = 0;
    t("#stscroll").addEventListener("pointerdown", (t) => {
      if (t.pointerType === "touch" && (e.set(t.pointerId, t.clientX), e.size === 2)) {
        const [t, n] = [...e.values()];
        s = Math.abs(t - n);
        a = ST.pps;
      }
    });
    t("#stscroll").addEventListener("pointermove", (t) => {
      if (e.has(t.pointerId) && (e.set(t.pointerId, t.clientX), e.size === 2 && s > 20)) {
        const [t, n] = [...e.values()];
        ST.pps = Math.max(6, Math.min(400, (a * Math.abs(t - n)) / s));
        stDraw(true);
      }
    });
    const n = (t) => {
      e.delete(t.pointerId);
      if (e.size < 2 && s) {
        s = 0;
        stDraw();
      }
    };
    t("#stscroll").addEventListener("pointerup", n);
    t("#stscroll").addEventListener("pointercancel", n);
  }
  t("#stscroll").addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        ST.pps = Math.max(6, Math.min(400, ST.pps * (e.deltaY < 0 ? 1.15 : 0.87)));
        stDraw();
      }
    },
    {
      passive: false,
    },
  );
  e.addEventListener("click", (t) => {
    if (!t.target.closest("#stheads,#sttrk")) {
      return;
    }
    const s = t.target.closest("[data-t]");
    if (!s) {
      return;
    }
    const a = ST.proj.tracks.find((e) => e.id === s.dataset.t);
    const n = t.target.closest("button");
    if (n && a) {
      if (n.dataset.tm) {
        a[n.dataset.tm] = !a[n.dataset.tm];
        stSave();
        stLive();
        stDraw();
      } else if (n.dataset.tarm != null) {
        const e = !a.arm;
        ST.proj.tracks.forEach((e) => (e.arm = false));
        a.arm = e;
        stSave();
        stDraw();
        recMonitor();
        if (e && !REC.stream) {
          recOpen().catch((e) => toast("Can’t use the microphone: " + (e?.message || e)));
        }
      } else if (n.dataset.ttog != null) {
        stChange(() => {
          a.tune = {
            ...TUNE_DEF(),
            ...(a.tune || {}),
            on: !a.tune?.on,
          };
        });
        recMonitor();
        stOpenTrack(a.id);   // refresh the sheet (On/Off label)
      } else if (n.dataset.tsc != null) {
        stChange(() => {
          a.tune = {
            ...TUNE_DEF(),
            ...(a.tune || {}),
          };
          a.tune.scale = a.tune.scale === "chromatic" ? "song" : "chromatic";
        });
        stRetune();
        stOpenTrack(a.id);
      } else if (n.dataset.tfx != null) {
        const sh = $("sttrk");
        if (!sh.hidden && sh.dataset.t === a.id) {
          sh.hidden = true;
        } else {
          stOpenTrack(a.id);
        }
      } else if (n.dataset.tadd != null) {
        stPickVault(n, a.id);
      } else if (n.dataset.tdel != null) {
        if (ST.proj.tracks.length > 1) {
          stChange(() => ST.proj.tracks.splice(ST.proj.tracks.indexOf(a), 1));
        }
      } else if (n.dataset.tpre) {
        stChange(() => Object.assign(a, JSON.parse(n.dataset.tpre)));
        stLive();
      }
    }
  });
  e.addEventListener("input", (e) => {
    if (!e.target.closest("#stheads,#sttrk")) {
      return;
    }
    const t = e.target.closest("[data-tt]");
    if (t) {
      const e = ST.proj.tracks.find((e) => e.id === t.closest("[data-t]").dataset.t);
      e.tune = {
        ...TUNE_DEF(),
        ...(e.tune || {}),
      };
      e.tune[t.dataset.tt] = +t.value;
      stSave();
      stRetune();
      return;
    }
    const s = e.target.closest("[data-tk]");
    if (!s) {
      return;
    }
    const tr = ST.proj.tracks.find((e) => e.id === s.closest("[data-t]").dataset.t);
    tr[s.dataset.tk] = +s.value;
    if (s.dataset.tk === "vol") {
      // header fader and sheet fader stay in step
      document.querySelectorAll(`#studiodlg [data-t="${tr.id}"] [data-tk="vol"]`).forEach((x) => x !== s && (x.value = s.value));
    }
    stLive();
    stSave();
  });
  e.addEventListener("change", (e) => {
    if (!e.target.closest("#stheads,#sttrk")) {
      return;
    }
    const t = e.target.closest(".stnm");
    if (!t) {
      return;
    }
    const s = ST.proj.tracks.find((e) => e.id === t.closest("[data-t]").dataset.t);
    s.name = t.value.trim() || s.name;
    stSave();
    stDraw();
  });
  e.addEventListener("dblclick", (e) => {
    if (!e.target.closest("#stheads,#sttrk")) {
      return;
    }
    const t = e.target.closest("[data-tk]");
    if (!t) {
      return;
    }
    const s = ST.proj.tracks.find((e) => e.id === t.closest("[data-t]").dataset.t);
    const a = TRK_DEF("")[t.dataset.tk];
    t.value = a;
    s[t.dataset.tk] = a;
    stLive();
    stSave();
  });
  t("#sttools").addEventListener("click", (e) => {
    const t = e.target.closest("[data-ct]");
    if (!t || !ST.sel) {
      return;
    }
    const [, s] = stFindClip(ST.sel);
    if (!s) {
      return;
    }
    const a = t.dataset.ct;
    if (a === "done") {
      ST.sel = null;
      stDraw();
      return;
    }
    if (a === "split") {
      if (!stSplit(s.id, stSnapT(ST.pos))) {
        toast("Move the playhead inside the clip, then split.");
      }
    } else if (a === "slice") {
      popMenu(
        t,
        [
          {
            label: "Every beat",
            value: 1,
          },
          {
            label: "Every 2 beats",
            value: 2,
          },
          {
            label: "Every bar (4 beats)",
            value: 4,
          },
          {
            label: "Every half beat",
            value: 0.5,
          },
        ],
        (e) => stSlice(s.id, e.value),
        {
          title: `Chop at ${ST.proj.bpm} BPM`,
        },
      );
    } else if (a === "dup") {
      stDup(s.id);
    } else if (a === "del") {
      stDel(s.id);
    } else if (a === "rev") {
      stChange(() => {
        s.rev = !s.rev;
      });
    } else if (a === "here") {
      stChange(() => {
        s.start = stSnapT(ST.pos);
      });
    } else if (a === "file") {
      stSaveSource(s.src, t);
    } else if (a === "more") {
      stClipMenu(t, s.id, ST.pos);
    } else if (a === "cutb") {
      stCut(s.id, "before");
    } else if (a === "cuta") {
      stCut(s.id, "after");
    } else if (a === "align") {
      const [e] = stFindClip(s.id);
      popMenu(
        t,
        [
          {
            label: "First hit on the nearest beat",
            note: "Best for samples and one-shots",
            value: "hit",
          },
          {
            label: "Start on the nearest bar",
            value: "bar",
          },
          {
            label: "Start at the playhead",
            value: "here",
          },
          {
            label: "Close the gaps on this track",
            value: "gaps",
          },
        ],
        (t) =>
          t.value === "hit"
            ? stAlignHit(s.id)
            : t.value === "bar"
              ? stAlignBar(s.id)
              : t.value === "gaps"
                ? stCloseGaps(e.id)
                : stChange(() => {
                    s.start = stSnapT(ST.pos);
                  }),
        {
          title: "Align",
        },
      );
    }
  });
  t("#sttools").addEventListener("input", (e) => {
    const t = e.target.closest("[data-cv]");
    if (!t || !ST.sel) {
      return;
    }
    const [, s] = stFindClip(ST.sel);
    s[t.dataset.cv] = +t.value;
    stSave();
    stDraw(true);
  });
  t("#sttools").addEventListener("change", () => {
    if (ST.playing) {
      stStop(true);
      stPlay();
    }
  });
  e.addEventListener(
    "keydown",
    (e) => {
      if (e.target.matches("input[type=text],input[type=number],.stnm")) {
        return;
      }
      const s = e.metaKey || e.ctrlKey;
      if (e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        if (ST.playing) {
          stStop();
        } else {
          stPlay();
        }
      } else if (s && e.key.toLowerCase() === "z") {
        e.preventDefault();
        stUndo(!e.shiftKey);
      } else if (s || (e.key !== "Delete" && e.key !== "Backspace") || !ST.sel) {
        if (!s && e.key.toLowerCase() === "s" && ST.sel) {
          stSplit(ST.sel, stSnapT(ST.pos));
        } else if (!s && e.key.toLowerCase() === "d" && ST.sel) {
          stDup(ST.sel);
        } else if (!s && e.key.toLowerCase() === "m") {
          stAddMarker();
        } else if (s || (e.key.toLowerCase() !== "l" && e.key.toLowerCase() !== "c")) {
          if (s || e.key.toLowerCase() !== "r") {
            if (e.key === "Home" || e.key === "Enter") {
              e.preventDefault();
              t("#sthome").click();
            } else if (e.key === "End") {
              e.preventDefault();
              stSeek(stEnd());
              stShow(ST.pos);
            } else if (!s && e.key.toLowerCase() === "a" && ST.sel) {
              stAlignHit(ST.sel);
            } else {
              if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") {
                return;
              }
              e.preventDefault();
              if (e.shiftKey) {
                stSeek(ST.pos + (e.key === "ArrowLeft" ? -1 : 1) * stBeat());
              } else {
                t(e.key === "ArrowLeft" ? "#stbk" : "#stfw").click();
              }
            }
          } else {
            t("#strec").click();
          }
        } else {
          t("#stloop").click();
        }
      } else {
        e.preventDefault();
        stDel(ST.sel);
      }
      e.stopPropagation();
    },
    true,
  );
  return e;
}
const IC_PLAY =
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';
const IC_PAUSE =
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>';
function stTransport() {
  const e = $("stplay");
  if (e) {
    e.innerHTML = ST.playing ? IC_PAUSE : IC_PLAY;
    e.setAttribute("aria-label", ST.playing ? "Pause (Space)" : "Play (Space)");
    stHead();
  }
}
function stShow(e, t) {
  const s = $("stscroll");
  if (!s) {
    return;
  }
  const a = e * ST.pps;
  const w = stViewW();
  if (t) {
    s.scrollLeft = a - w / 2;
  } else if (a > s.scrollLeft + w - 40 || a < s.scrollLeft + 10) {
    s.scrollLeft = a - 60;
  }
  stOvWin();
}
function stOvWin() {
  const e = $("stscroll");
  const t = $("stovw");
  if (!e || !t) {
    return;
  }
  const s = (stEnd() || 1) * ST.pps;
  t.style.left = Math.max(0, (e.scrollLeft / s) * 100) + "%";
  t.style.width = Math.min(100, (stViewW() / s) * 100) + "%";
}
function stOvDraw() {
  const e = $("stovc");
  if (!e || !ST.proj) {
    return;
  }
  const t = (e.width = Math.max(200, e.clientWidth * (devicePixelRatio || 1)));
  const s = (e.height = (devicePixelRatio || 1) * 44);
  const a = e.getContext("2d");
  const n = stEnd();
  const o = new Float32Array(t);
  for (const e of ST.proj.tracks) {
    if (!e.mute) {
      for (const s of e.clips) {
        const a = ST.peaks.get(srcId(s.src));
        const i = ST.bufs.get(srcId(s.src));
        if (!a || !i) {
          continue;
        }
        const r = a.length / i.duration;
        for (let i = Math.floor((s.start / n) * t); i < Math.min(t, Math.ceil(((s.start + s.len) / n) * t)); i++) {
          const l = (i / t) * n - s.start;
          const c = Math.floor((s.rev ? s.off + s.len - l : s.off + l) * r);
          o[i] = Math.max(o[i], (a[c] || 0) * s.gain * e.vol);
        }
      }
    }
  }
  a.clearRect(0, 0, t, s);
  a.fillStyle = getComputedStyle(e).color;
  for (let e = 0; e < t; e++) {
    const t = Math.max(1, Math.min(1, o[e]) * (s - 6));
    a.fillRect(e, (s - t) / 2, 1, t);
  }
  stOvWin();
}
function stHead() {
  const e = $("sthead");
  if (!e) {
    return;
  }
  e.style.transform = `translateX(${ST.pos * ST.pps}px)`;
  const rh = $("strhead");
  if (rh) {
    rh.style.transform = `translateX(${ST.pos * ST.pps}px)`;
  }
  $("sttime").textContent = stMM(ST.pos);
  const t = $("stbar");
  if (t) {
    t.textContent = stBarOf(ST.pos);
  }
  const s = $("stovh");
  if (s) {
    s.style.left = Math.min(100, (ST.pos / (stEnd() || 1)) * 100) + "%";
  }
  if (ST.playing && ST.follow) {
    const e = $("stscroll");
    const t = ST.pos * ST.pps;
    if (t > e.scrollLeft + stViewW() - 40 || t < e.scrollLeft) {
      e.scrollLeft = t - 40;
    }
  }
}
function stClipMenu(e, t, s) {
  const [a, n] = stFindClip(t);
  if (!n) {
    return;
  }
  ST.sel = t;
  stTools();
  const o = (s = Math.max(n.start, Math.min(n.start + n.len, s))) > n.start + 0.02 && s < n.start + n.len - 0.02;
  const i = stMM(s);
  popMenu(
    e,
    [
      ...(o
        ? [
            {
              label: `Split here (${i})`,
              value: "split",
            },
            {
              label: "Delete everything after here",
              value: "after",
            },
            {
              label: "Delete everything before here",
              value: "before",
            },
            {
              sep: true,
            },
          ]
        : []),
      {
        label: "Line up its first hit with the beat",
        value: "hit",
      },
      {
        label: "Snap its start to the nearest bar",
        value: "bar",
      },
      {
        label: "Move it to the playhead",
        value: "here",
      },
      {
        label: "Close the gaps on this track",
        value: "gaps",
      },
      {
        sep: true,
      },
      {
        label: "Repeat it",
        value: "dup",
      },
      {
        label: n.rev ? "Play it forwards" : "Reverse it",
        value: "rev",
      },
      {
        label: "Chop it into beats…",
        value: "slice",
      },
      {
        label: "Delete this clip",
        value: "del",
      },
    ],
    (e) => {
      const o = e.value;
      if (o === "split") {
        stSplit(t, ST.snap ? stSnapT(s) : s);
      } else if (o === "after" || o === "before") {
        ST.pos = s;
        stCut(t, o);
      } else if (o === "hit") {
        stAlignHit(t);
      } else if (o === "bar") {
        stAlignBar(t);
      } else if (o === "gaps") {
        stCloseGaps(a.id);
      } else if (o === "here") {
        stChange(() => {
          n.start = stSnapT(ST.pos);
        });
      } else if (o === "dup") {
        stDup(t);
      } else if (o === "del") {
        stDel(t);
      } else if (o === "rev") {
        stChange(() => {
          n.rev = !n.rev;
        });
      } else if (o === "slice") {
        $("sttools").querySelector('[data-ct="slice"]')?.click();
      }
    },
    {
      title: n.src.name.replace(/\.[^.]+$/, ""),
      search: false,
    },
  );
}
function stEnsureFades(e) {
  const t = document.querySelector(`.stclip[data-id="${e.id}"]`);
  if (t) {
    for (const e of ["in", "out"]) {
      if (!t.querySelector(".stf." + e)) {
        t.insertAdjacentHTML("beforeend", `<i class="stf ${e}"></i>`);
      }
    }
  }
}
function stTip(e, t, s) {
  let a = $("sttip");
  if (!e) {
    if (a) {
      a.hidden = true;
    }
    return;
  }
  if (!a) {
    a = Object.assign(document.createElement("div"), {
      id: "sttip",
      className: "sttip",
    });
    $("studiodlg").append(a);
  }
  const n = (e) => (e < 1 ? Math.round(e * 1000) + " ms" : e.toFixed(2) + " s");
  a.textContent =
    t === "gain"
      ? "Level " + (s.gain > 0.001 ? (20 * Math.log10(s.gain) >= 0 ? "+" : "") + (20 * Math.log10(s.gain)).toFixed(1) + " dB" : "off")
      : t === "fin"
      ? "Fade in " + n(s.fin)
      : t === "fout"
        ? "Fade out " + n(s.fout)
        : t === "l" || t === "r"
          ? `${stMM(s.start)} → ${stMM(s.start + s.len)} · ${n(s.len)}`
          : `${stBarOf(s.start)} · ${stMM(s.start)}`;
  a.hidden = false;
  a.style.left = Math.min(innerWidth - 150, e.clientX + 14) + "px";
  a.style.top = Math.max(8, e.clientY - 44) + "px";
}
// Markers: named spots on the ruler (Hook, Verse...). Saved with the project.
async function stAddMarker() {
  if (!ST.proj) {
    return;
  }
  const n = (ST.proj.markers || []).length + 1;
  const name = await askText("Marker name", ["Intro", "Verse", "Hook", "Bridge", "Outro"][n - 1] || "Marker " + n);
  if (name == null) {
    return;
  }
  stChange(() => {
    ST.proj.markers = ST.proj.markers || [];
    ST.proj.markers.push({ id: stUid(), t: stSnapT(ST.pos), name: String(name).trim().slice(0, 24) || "Marker " + n });
  });
}
function stMarkerMenu(anchor, k) {
  popMenu(
    anchor,
    [
      { label: "Go here", value: "go" },
      { label: "Loop to the next marker", value: "loop" },
      { label: "Rename", value: "ren" },
      { label: "Delete", value: "del" },
    ],
    async (s) => {
      if (s.value === "go") {
        stSeek(k.t);
        stShow(k.t);
      } else if (s.value === "loop") {
        const next = (ST.proj.markers || []).map((m) => m.t).filter((x) => x > k.t + 0.01).sort((a, b) => a - b)[0] ?? stEnd();
        ST.proj.loopR = [k.t, next];
        ST.loopR = ST.proj.loopR;
        ST.loop = true;
        $("stloop")?.setAttribute("aria-pressed", "true");
        stSave();
        stRulerMarks();
        stSeek(k.t);
      } else if (s.value === "ren") {
        const n = await askText("Marker name", k.name);
        if (n != null && String(n).trim()) {
          stChange(() => (k.name = String(n).trim().slice(0, 24)));
        }
      } else if (s.value === "del") {
        stChange(() => (ST.proj.markers = ST.proj.markers.filter((m) => m.id !== k.id)));
      }
    },
    { title: k.name },
  );
}
function stTools() {
  const e = $("sttools");
  const deck = $("stdeck");
  const [t, s] = stFindClip(ST.sel);
  if (!s) {
    e.hidden = true;
    e.innerHTML = "";
    if (deck) {
      deck.hidden = false;
    }
    return;
  }
  if (deck) {
    deck.hidden = true;
  }
  e.hidden = false;
  const a = (k, label, min, max, step) =>
    `<label class="stk"><span>${label}</span><input type="range" data-cv="${k}" min="${min}" max="${max}" step="${step}" value="${s[k] ?? (k === "gain" ? 1 : 0)}"></label>`;
  const b = (ct, icon, label, title, extra = "") =>
    `<button type="button" class="stbtn" data-ct="${ct}" title="${title}"${extra}>${icon || ""}<span>${label}</span></button>`;
  e.innerHTML = `<div class="sttoolsh"><b class="stcn">${esc(s.src.name.replace(/\.[^.]+$/, "").slice(0, 40))}</b><button type="button" class="stdone" data-ct="done">Done</button></div>
    <div class="sttoolsr">${b("split", STI.split, "Split", "Split at the playhead (S)")}${b("cutb", "", "Cut before", "Delete the part before the playhead")}${b("cuta", "", "Cut after", "Delete the part after the playhead")}${b("align", "", "Align", "Line it up (A)")}${b("slice", "", "Chop", "Chop into beats")}${b("dup", "", "Repeat", "Repeat right after (D)")}${b("rev", "", "Reverse", "Play it backwards", ` aria-pressed="${!!s.rev}"`)}${b("here", "", "To playhead", "Move its start to the playhead")}${s.src.kind === "u" ? b("file", STI.dl, "Audio file", "Save this audio as a file") : ""}${b("del", STI.trash, "Delete", "Delete (⌫)")}${b("more", STI.more, "More", "Every option")}</div>
    <div class="sttoolss">${a("gain", "Level", 0, 2, 0.01)}${a("fin", "Fade in", 0, Math.min(8, s.len / 2), 0.01)}${a("fout", "Fade out", 0, Math.min(8, s.len / 2), 0.01)}</div>`;
}
// Width of the lanes you can see (the scroll area minus the pinned track headers)
function stViewW() {
  const s = $("stscroll");
  const h = $("stheads");
  return s ? Math.max(80, s.clientWidth - (h ? h.offsetWidth : 0)) : 600;
}
// Track settings sheet (volume, pan, EQ, effects, Tune, presets): opened from a track header
function stTrackSheetHTML(e, i) {
  const pre = [
    ["Clean", { lo: 0, mid: 0, hi: 0, space: 0, echo: 0 }],
    ["Warm", { lo: 3, mid: -1, hi: -3, space: 0.15, echo: 0 }],
    ["Airy", { lo: -2, mid: 0, hi: 4, space: 0.35, echo: 0.1 }],
    ["Radio", { lo: -12, mid: 5, hi: -10, space: 0.05, echo: 0 }],
  ];
  const sl = (k, label, min, max, step) =>
    `<div class="strow"><span>${label}</span><input type="range" data-tk="${k}" min="${min}" max="${max}" step="${step}" value="${e[k]}" aria-label="${label}"></div>`;
  return `<header style="--tc:${TRK_COL[i % TRK_COL.length]}"><i class="sthc"></i><input class="stnm" value="${esc(e.name)}" aria-label="Track name"><button type="button" class="stic" data-shclose aria-label="Close">${STI.x}</button></header>
    ${sl("vol", "Volume", 0, 1.3, 0.01)}${sl("pan", "Pan", -1, 1, 0.05)}
    <h4>EQ</h4>${sl("lo", "Low", -12, 12, 0.5)}${sl("mid", "Mid", -12, 12, 0.5)}${sl("hi", "High", -12, 12, 0.5)}
    <h4>Effects</h4>${sl("space", "Space", 0, 1, 0.01)}${sl("echo", "Echo", 0, 1, 0.01)}
    <h4>Tune <button type="button" class="stchip" data-ttog aria-pressed="${!!e.tune?.on}">${e.tune?.on ? "On" : "Off"}</button></h4>
    <div class="strow"><span>Amount</span><input type="range" data-tt="amount" min="0" max="1" step="0.01" value="${e.tune?.amount ?? 1}" aria-label="Tune amount"></div>
    <div class="strow" title="Left: hard, robotic. Right: slow, natural"><span>Retune</span><input type="range" data-tt="speed" min="0" max="0.25" step="0.005" value="${e.tune?.speed ?? 0.04}" aria-label="Retune speed"></div>
    <div class="strow"><span>Notes</span><button type="button" class="stfield" data-tsc>${(e.tune?.scale || "song") === "chromatic" ? "Every note" : "Song key (" + keyShortN(ST.proj.key) + ")"}</button></div>
    <h4>Presets</h4><div class="stchips">${pre.map(([n, v]) => `<button type="button" class="stchip" data-tpre='${JSON.stringify(v)}'>${n}</button>`).join("")}</div>
    <div class="stshbtns"><button type="button" class="stbtn" data-tadd>${STI.plus}<span>Add audio</span></button>${ST.proj.tracks.length > 1 ? `<button type="button" class="stbtn danger" data-tdel>${STI.trash}<span>Remove track</span></button>` : ""}</div>`;
}
function stOpenTrack(id) {
  const sh = $("sttrk");
  const i = ST.proj.tracks.findIndex((x) => x.id === id);
  if (!sh || i < 0) {
    return;
  }
  sh.dataset.t = id;
  sh.innerHTML = stTrackSheetHTML(ST.proj.tracks[i], i);
  if (sh.hidden) {
    stSheet("sttrk");   // opens it (and closes the others); a refresh leaves it open
  }
}
// One sheet open at a time (Song, Share, Track)
function stSheet(id) {
  const d = $("studiodlg");
  if (!d) {
    return;
  }
  d.querySelectorAll(".stsheet").forEach((x) => (x.hidden = x.id !== id || !x.hidden));
  $("stlcd")?.setAttribute("aria-expanded", String(!$("stsong").hidden));
  $("stshare")?.setAttribute("aria-expanded", String(!$("stshr").hidden));
}
function stDraw(e) {
  const t = $("studiodlg");
  if (!t || !ST.proj) {
    return;
  }
  const s = ST.proj;
  const a = ST.pps;
  const n = stEnd();
  const o = Math.max((n + 16) * a, stViewW());
  t.querySelector("#stbpm").value = s.bpm;
  t.querySelector("#stbpmv").textContent = Math.round(s.bpm * 10) / 10;
  const kl = keyShortN(s.key) + (s.keySrc === "you" ? "" : s.key ? " · auto" : "");
  t.querySelector("#stkeyv").textContent = keyShortN(s.key);
  t.querySelectorAll(".stkeyl").forEach((x) => (x.textContent = kl));
  t.querySelector("#stspeed").value = s.speed;
  t.querySelector("#stspo").textContent = s.speed.toFixed(2) + "×";
  t.querySelector("#stkeep").checked = !!s.keep;
  t.querySelector("#stmaster").value = s.master;
  t.querySelector("#stlcd").classList.toggle("spd", Math.abs(s.speed - 1) > 0.004);
  const i = t.querySelector("#stlanes");
  i.style.width = o + "px";
  t.querySelector("#struler").style.width = o + "px";
  const r = stBeat() * 4;
  const l = a * r < 40 ? 4 : a * r < 80 ? 2 : 1;
  if (!e) {
    t.querySelector("#strbars").innerHTML = Array.from(
      { length: Math.ceil(o / a / r) + 1 },
      (e, t) => (t % l ? "" : `<span style="left:${(t * r + (s.gridOff || 0)) * a}px">${t + 1}</span>`),
    ).join("");
  }
  stRulerMarks();
  i.style.setProperty("--beat", stBeat() * a + "px");
  i.style.setProperty("--bar", r * a + "px");
  i.style.setProperty("--goff", (s.gridOff || 0) * a + "px");
  const c = s.tracks
    .map(
      (e, t) =>
        `<div class="stlane" data-t="${e.id}" style="--tc:${TRK_COL[t % TRK_COL.length]}">${e.clips
          .map((e) => {
            const g = e.gain ?? 1;
            return `<div class="stclip${e.id === ST.sel ? " on" : ""}${e.rev ? " rev" : ""}" data-id="${e.id}" style="left:${e.start * a}px;width:${Math.max(4, e.len * a)}px;--gy:${stGainY(g)}"><canvas></canvas><span class="stcl">${esc(e.src.name.replace(/\.[^.]+$/, ""))}</span><i class="stgain" title="Level: drag up or down"></i><i class="stf in" style="width:${(e.fin || 0) * a}px"></i><i class="stf out" style="width:${(e.fout || 0) * a}px"></i><b class="stedge" data-edge="l"></b><b class="stedge" data-edge="r"></b></div>`;
          })
          .join("")}</div>`,
    )
    .join("");
  i.querySelectorAll(".stlane").forEach((e) => e.remove());
  i.insertAdjacentHTML("beforeend", c);
  i.querySelectorAll(".stclip").forEach((e) => stPaintClip(e));
  if (!e) {
    t.querySelector("#stheads").innerHTML = s.tracks
      .map(
        (e, t) =>
          `<div class="sth" data-t="${e.id}" style="--tc:${TRK_COL[t % TRK_COL.length]}"><button type="button" class="sthn" data-tfx title="Track settings: volume, EQ, effects, Tune"><i class="sthc"></i><span>${esc(e.name)}</span>${e.tune?.on ? '<em title="Tune is on">♪</em>' : ""}</button>
      <div class="sthb"><button type="button" class="mxb" data-tm="mute" aria-pressed="${e.mute}" title="Mute">M</button><button type="button" class="mxb" data-tm="solo" aria-pressed="${e.solo}" title="Solo">S</button><button type="button" class="mxb rec" data-tarm aria-pressed="${!!e.arm}" title="Record on this track" aria-label="Record on this track"><i></i></button></div>
      <input type="range" class="stvol" data-tk="vol" min="0" max="1.3" step="0.01" value="${e.vol}" aria-label="${esc(e.name)} volume"></div>`,
      )
      .join("");
    const sh = $("sttrk");
    if (sh && !sh.hidden && sh.dataset.t) {
      const k = s.tracks.findIndex((x) => x.id === sh.dataset.t);
      if (k < 0) {
        sh.hidden = true;
      } else if (!sh.contains(document.activeElement)) {
        sh.innerHTML = stTrackSheetHTML(s.tracks[k], k);
      }
    }
  }
  if (!e) {
    stTools();
    stOvDraw();
  }
  stHead();
}
// Clip level line: 0 at the bottom, 1 (0 dB) at the middle, 2 (+6 dB) at the top
const stGainY = (g) => Math.round((1 - Math.min(2, Math.max(0, g)) / 2) * 1000) / 10;
function stPaintClip(e) {
  const [, t] = stFindClip(e.dataset.id);
  if (!t) {
    return;
  }
  const a = ST.pps;
  const s = ST.peaks.get(srcId(t.src));
  const n = e.querySelector("canvas");
  const o = Math.min(8000, Math.max(4, Math.round(t.len * a)));
  const H = Math.max(24, e.clientHeight - 16) || 56;
  n.width = o;
  n.height = H;
  if (!s) {
    return;
  }
  const i = n.getContext("2d");
  i.fillStyle = "rgba(255,255,255,.62)";
  const r = s.length / ST.bufs.get(srcId(t.src)).duration;
  for (let e = 0; e < o; e++) {
    const a = (e / o) * t.len;
    const n = Math.floor((t.rev ? t.off + t.len - a : t.off + a) * r);
    const l = Math.min(1, (s[n] || 0) * (t.gain ?? 1));
    const c = Math.max(1, l * (H - 4));
    i.fillRect(e, H / 2 - c / 2, 1, c);
  }
}
// Ruler: cycle range (top strip) and markers (middle strip)
function stRulerMarks() {
  const s = ST.proj;
  const a = ST.pps;
  const c = $("stcyc");
  if (c) {
    const r = s.loopR;
    c.hidden = !r;
    if (r) {
      c.style.left = r[0] * a + "px";
      c.style.width = Math.max(6, (r[1] - r[0]) * a) + "px";
      c.classList.toggle("on", !!ST.loop);
    }
  }
  const m = $("strmk");
  if (m) {
    m.innerHTML = (s.markers || [])
      .slice()
      .sort((x, y) => x.t - y.t)
      .map((k) => `<button type="button" class="stmk" data-mk="${k.id}" style="left:${k.t * a}px" title="${esc(k.name)}: tap for options, drag to move">${esc(k.name)}</button>`)
      .join("");
  }
}
function stSyncRows() {}
function studioCard(e, t) {
  if (!t.versions.some(playable)) {
    return "";
  }
  let s = false;
  try {
    s = !!localStorage.getItem(stKey(e));
  } catch (e) {}
  return `<div class="stems2 stcard"><div class="s2h"><div><b>Studio</b><span class="note">${s ? "Your project is saved. Pick up where you left off." : "Change the speed, add EQ, reverb and echo, chop the beat, drop samples on top, then save it as a new version."}</span></div><button class="btn primary" type="button" data-studiok="${esc(e)}">${IC_STUDIO}<span>${s ? "Open Studio" : "Open in Studio"}</span></button></div></div>`;
}
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-studiok]");
  if (t) {
    if (document.body.classList.contains("np-open")) {
      $("npgrab")?.click();
    }
    openStudio(
      t.dataset.studiok,
      t.dataset.studiov ? songs.get(t.dataset.studiok)?.versions.find((e) => vid(e) === t.dataset.studiov) : null,
    );
  }
});
const LYR_FIXES = [
  [/\bwag one\b/gi, "wagwan"],
  [/\bwhat gwan\b/gi, "wagwan"],
  [/\bwah gwan\b/gi, "wagwan"],
  [/\b(ah|uh|all) lie\b/gi, "ahlie"],
  [/\bmans? (dem|them)\b/gi, "mandem"],
  [/\bman them\b/gi, "mandem"],
  [/\bgirl dem\b/gi, "gyaldem"],
  [/\bgal dem\b/gi, "gyaldem"],
  [/\bwaste man\b/gi, "wasteman"],
  [/\bthe six\b/gi, "the 6"],
  [/\bt dot\b/gi, "T-Dot"],
  [/\bop's\b/gi, "opps"],
  [/\bdone know\b/gi, "dun know"],
  [/\bwall ahi\b/gi, "wallahi"],
  [/\bwalla he\b/gi, "wallahi"],
  [/\bbuck tee\b/gi, "bucktee"],
];
const lyrFix = (e) => LYR_FIXES.reduce((e, [t, s]) => e.replace(t, s), e);
const LYR_BASE =
  "Toronto rap and melodic rap lyrics, Lil Maj. Slang and patois spelled as said: mandem, gyal, gyaldem, ting, wagwan, ahlie, styll, bare, cro, fam, ends, opps, wasteman, yute, mans, dun know, nuff, skrrt, bando, plug, blicky, 6ix, the 6, T-Dot, Scarborough, wallahi, yeah yeah, uh, ayy.";
function lyrPrompt(e) {
  const t = [
    ...String(e.name)
      .replace(/\.[^.]+$/, "")
      .matchAll(/\b(?:ft\.?|feat\.?|x|prod\.?(?: by)?)\s+([A-Z][\w$ ]{1,24})/gi),
  ].map((e) => e[1].trim());
  const s = Object.keys(vocab.terms || {})
    .filter((e) => !LYR_BASE.toLowerCase().includes(e.toLowerCase()))
    .slice(0, 30);
  return [
    LYR_BASE,
    t.length ? "On this song: " + [...new Set(t)].join(", ") + "." : "",
    s.length ? s.join(", ") + "." : "",
  ]
    .filter(Boolean)
    .join(" ")
    .slice(0, 800);
}
const MACQ = {
  busy: false,
  done: 0,
  err: "",
  freeGB: null,
};
const macLyrOn = () => AIH && (window.MV_CONFIG?.mode === "clients" ? aiKeys.macLyr === true : aiKeys.macLyr !== false);
function macHasLyr(e, t) {
  const s = new Set(((lastLyr && lastLyr.songs) || []).map((e) => songKey(e.f)));
  return t.versions.some((e) => s.has(songKey(e.name))) || s.has(songKey(t.title));
}
function macTodo() {
  return gmailOnlyPicks()
    .filter((e) => !macHasLyr(e.k, e.s) && !cwSkip.has("mac:" + normName(e.v.name)))
    .sort((e, t) => (t.s.last || "").localeCompare(e.s.last || ""));
}
async function macTick() {
  if (
    MACQ.busy ||
    !macLyrOn() ||
    OFFLINE ||
    !navigator.onLine ||
    !window.MV?.uploadToVault ||
    (offPrefs.wifi && !onWifi())
  ) {
    return;
  }
  const e = macTodo();
  if (!e.length) {
    return;
  }
  if (MACQ.freeGB == null || MACQ.done % 20 == 0) {
    try {
      const e = await window.MV.driveQuota();
      MACQ.freeGB = e ? (e.limit - e.usage) / 1000000000 : 99;
    } catch (e) {
      MACQ.freeGB = 99;
    }
  }
  if (MACQ.freeGB < 2) {
    MACQ.err = "Stopped: less than 2 GB left in your Drive.";
    return;
  }
  const t = e[0];
  MACQ.busy = true;
  try {
    let e = await fetchAudio(t.v);
    let s = t.v.name.replace(/^\d{4}-\d{2}-\d{2} \d{4} · /, "");
    if (e.size > 10000000 && !/\.mp3$/i.test(s)) {
      const t = new AudioContext();
      const a = await t.decodeAudioData(await e.arrayBuffer());
      t.close?.();
      e = await mp3Of({
        chans: [a.getChannelData(0), a.numberOfChannels > 1 ? a.getChannelData(1) : a.getChannelData(0)],
        sr: a.sampleRate,
      });
      s = s.replace(/\.[^.]+$/, "") + ".mp3";
    }
    await window.MV.uploadToVault(
      new File([e], s, {
        type: "audio/mpeg",
      }),
      t.s.title,
    );
    MACQ.done++;
    MACQ.freeGB -= e.size / 1000000000;
    MACQ.err = "";
  } catch (e) {
    cwSkip.add("mac:" + normName(t.v.name));
    cwSaveSkip();
    MACQ.err = `Skipped “${t.s.title}”: ${String(e?.message || e).slice(0, 60)}`;
  } finally {
    MACQ.busy = false;
  }
}
// ====================================================================================================
// Background work on the Mac
// ====================================================================================================
function macLoop() {
  macTick().finally(() => setTimeout(macLoop, macLyrOn() && macTodo().length ? 6000 : 60000));
}
if (AIH) {
  setTimeout(macLoop, 20000);
}
let webAn = new Map();
const CW = {
  busy: false,
  done: 0,
  now: "",
  err: "",
  pausedUntil: 0,
  dirtyLyr: 0,
  dirtyAn: 0,
};
const cwSkip = (() => {
  try {
    return new Set(JSON.parse(localStorage.getItem("mv-cw-skip") || "[]"));
  } catch (e) {
    return new Set();
  }
})();
const cwSaveSkip = () => {
  try {
    localStorage.setItem("mv-cw-skip", JSON.stringify([...cwSkip].slice(-3000)));
  } catch (e) {}
};
const cwOn = () => AIH && aiKeys.cloudWork !== false;
const CAMELOT = (e, t) => (t === "minor" ? ((((e + 3) % 12) * 7 + 7) % 12) + 1 + "A" : ((e * 7 + 7) % 12) + 1 + "B");
function webAnEntry(e) {
  const t = e.key;
  return {
    bpm: {
      bpm: e.bpm,
      conf: 0.6,
      sources: ["this app"],
    },
    key: {
      key: KEYN[t.tonic].replace("♯", "#").replace("♭", "b") + " " + t.mode,
      tonic: t.tonic,
      mode: t.mode,
      camelot: CAMELOT(t.tonic, t.mode),
      conf: Math.max(0.3, Math.min(0.9, e.sure || 0.5)),
      sources: ["this app"],
    },
    src: "web",
  };
}
function mergeWebAn() {
  let e = 0;
  for (const [t, s] of webAn) {
    if (!anIdx.has(t)) {
      anIdx.set(t, s);
      e++;
    }
  }
  if (e) {
    applyAn();
  }
  return e;
}
async function loadWebAn() {
  try {
    const e = await metaGet("analysis-web");
    if (e) {
      webAn = new Map(Object.entries(e.files || {}));
    }
  } catch (e) {}
  try {
    const e = (await search(`parentId = '${D.vault.index}'`)).find((e) => e.title === "analysis-web.json");
    if (e) {
      const t = await mcp.callTool(
        DRIVE,
        "download_file_content",
        {
          fileId: e.id,
        },
        {
          cache: false,
        },
      );
      let s = t.payload?.content || "";
      try {
        s = decodeURIComponent(escape(atob(s)));
      } catch (e) {}
      const a = JSON.parse(s);
      for (const [e, t] of Object.entries(a.files || {})) {
        if (!webAn.has(e)) {
          webAn.set(e, t);
        }
      }
      metaPut("analysis-web", {
        files: Object.fromEntries(webAn),
      });
    }
  } catch (e) {}
  if (mergeWebAn()) {
    draw();
  }
}
async function cwFlush(e) {
  if (CW.dirtyAn && (e || CW.dirtyAn >= 5)) {
    const e = {
      updated: new Date().toISOString().slice(0, 16),
      files: Object.fromEntries(webAn),
    };
    metaPut("analysis-web", e);
    CW.dirtyAn = 0;
    try {
      await window.MV?.putIndexJSON?.("analysis-web.json", e);
    } catch (e) {}
  }
  if (CW.dirtyLyr && (e || CW.dirtyLyr >= 3)) {
    CW.dirtyLyr = 0;
    const e = {
      updated: new Date().toISOString().slice(0, 16),
      songs: webLyr,
    };
    try {
      await window.MV?.putIndexJSON?.("lyrics-web.json", e);
    } catch (e) {}
  }
}
function cwTodo() {
  const e = [];
  const t = new Set(webLyr.filter((e) => e.none).map((e) => songKey(e.f)));
  for (const [s, a] of songs) {
    if (a.role !== "artist") {
      continue;
    }
    let n = null;
    try {
      n = mainVersion(s, a);
    } catch (e) {}
    if (!n || !playable(n) || isInst(n)) {
      n = a.versions.filter((e) => playable(e) && !isInst(e)).pop();
    }
    if (!n) {
      continue;
    }
    const o = normName(n.name);
    if (cwSkip.has(o)) {
      continue;
    }
    const i = !!aiKeys.groq && (!lyrLines(s, a) || !!window.mvThin?.(lyrFor(s, a))) && !t.has(songKey(n.name));
    const r = !anOf(n)?.bpm && !webAn.has(o);
    if (i || r) {
      e.push({
        k: s,
        s: a,
        v: n,
        id: o,
        needL: i,
        needA: r,
      });
    }
  }
  return e.sort((e, t) => (t.s.last || "").localeCompare(e.s.last || ""));
}
// ====================================================================================================
// Background work in the cloud
// ====================================================================================================
async function cwTick() {
  if (CW.busy || !cwOn() || OFFLINE || !navigator.onLine || Date.now() < CW.pausedUntil || !mcp) {
    return;
  }
  if (offPrefs.wifi && !onWifi()) {
    return;
  }
  if (!$("audio").paused && !$("audio").src.startsWith("data:") && /Android|iPhone/i.test(navigator.userAgent)) {
    return;
  }
  const e = cwTodo();
  cwStatus(e.length);
  if (!e.length) {
    await cwFlush(true);
    return;
  }
  const t = e[0];
  CW.busy = true;
  CW.now = t.s.plate || t.s.title;
  cwStatus(e.length);
  try {
    const e = await mono16(await fetchAudio(t.v));
    if (t.needA) {
      try {
        const s = detectTempoKey({
          sampleRate: 16000,
          numberOfChannels: 1,
          length: e.length,
          getChannelData: () => e,
        });
        webAn.set(t.id, webAnEntry(s));
        CW.dirtyAn++;
        mergeWebAn();
      } catch (e) {}
    }
    if (t.needL) {
      const s = await groqTranscribe(t.v, () => {}, e);
      const a = lineRows(s);
      const n = {
        s: t.s.title,
        f: t.v.name,
        k: songKey(t.v.name),
        d: (t.v.date || "").slice(0, 10),
        l: a,
        src: "groq",
        deep: 1,
        at: new Date().toISOString().slice(0, 16),
        ...(a.length
          ? {}
          : {
              none: true,
            }),
      };
      webLyr = [n, ...webLyr.filter((e) => songKey(e.f) !== songKey(n.f))];
      metaPut("lyrics-web", {
        songs: webLyr,
      });
      CW.dirtyLyr++;
      setLyrics(
        lastLyr || {
          songs: [],
        },
      );
      if (!a.length) {
        cwSkip.add(t.id);
      }
    }
    CW.done++;
    CW.err = "";
  } catch (e) {
    if (e?.status === 429) {
      CW.pausedUntil = Date.now() + 900000;
      CW.err = "Groq’s free limit is used up for now; it carries on in 15 minutes.";
    } else if (e?.status === 401) {
      CW.pausedUntil = Date.now() + 86400000;
      CW.err = "Groq didn’t accept your key. Check it in AI helpers.";
    } else if (e?.code !== "offline" && navigator.onLine) {
      cwSkip.add(t.id);
      cwSaveSkip();
      CW.err = `Skipped “${CW.now}”: ${String(e?.message || e?.code || e).slice(0, 80)}`;
    } else {
      CW.pausedUntil = Date.now() + 60000;
    }
  } finally {
    CW.busy = false;
    CW.now = "";
    cwSaveSkip();
    await cwFlush(false);
    cwStatus(cwTodo().length);
  }
}
function cwStatus(e) {
  let t = $("cwstat");
  const s = document.querySelector("header .status");
  if (!s || !AIH) {
    return;
  }
  if (!t) {
    t = Object.assign(document.createElement("button"), {
      id: "cwstat",
      type: "button",
      className: "kbd cwstat",
    });
    t.onclick = openCloudWork;
    s.prepend(t);
  }
  const a = (cwOn() && (aiKeys.groq || e)) || macLyrOn();
  t.hidden = !a || (!e && !CW.busy && !CW.err && (!macLyrOn() || !macTodo().length));
  t.innerHTML = `<span class="dot ${CW.err ? "warn" : CW.busy ? "live" : ""}"></span>${CW.busy ? `Working on “${esc(CW.now.slice(0, 26))}” · ${e} left` : CW.err ? esc(CW.err.slice(0, 60)) : `${e} songs to analyse`}`;
}
function openCloudWork() {
  const e = cwTodo();
  const t = e.filter((e) => e.needL).length;
  const s = e.filter((e) => e.needA).length;
  popMenu(
    $("cwstat") || document.body,
    [
      {
        head: "Lyrics, tempo and key, without your Mac",
      },
      {
        label: `${t} songs need lyrics${aiKeys.groq ? "" : " (add your Groq key)"}`,
        value: "x",
      },
      {
        label: `${s} need tempo and key`,
        value: "x",
      },
      {
        label: `${CW.done} done this session`,
        value: "x",
      },
      ...(CW.err
        ? [
            {
              label: CW.err,
              value: "x",
            },
          ]
        : []),
      {
        sep: true,
      },
      {
        head: "Best lyrics, from your Mac",
      },
      ...(macLyrOn()
        ? [
            {
              label: `${macTodo().length} Gmail-only songs left to send to your Mac`,
              note: `${MACQ.done} sent this session${MACQ.err ? " · " + MACQ.err : ""}`,
              value: "x",
            },
            {
              label: "Stop sending songs to my Mac",
              value: "macoff",
            },
          ]
        : [
            {
              label: `Send my ${macTodo().length} Gmail-only songs to my Mac`,
              note: `About ${((macTodo().length * 6) / 1000).toFixed(1)} GB in your Drive. Your Mac pulls out the vocals first, so these come out the most accurate`,
              value: "macon",
              add: true,
            },
          ]),
      {
        sep: true,
      },
      {
        label: cwOn() ? "Pause it on this device" : "Turn it on",
        value: "tog",
        add: true,
      },
      {
        label: "AI helpers…",
        value: "ai",
      },
      ...(cwSkip.size
        ? [
            {
              label: `Try the ${cwSkip.size} skipped songs again`,
              value: "retry",
            },
          ]
        : []),
    ],
    (e) => {
      if (e.value === "tog") {
        aiKeys.cloudWork = !cwOn();
        saveAiKeys();
        toast(cwOn() ? "On: it works through your songs while the app is open." : "Paused on this device.");
        cwStatus(cwTodo().length);
      }
      if (e.value === "macon" || e.value === "macoff") {
        aiKeys.macLyr = e.value === "macon";
        saveAiKeys();
        toast(
          macLyrOn()
            ? "On: songs go to your Vault one at a time, and your Mac transcribes them as they arrive."
            : "Stopped.",
        );
        cwStatus(cwTodo().length);
      }
      if (e.value === "ai") {
        openAiHelpers();
      }
      if (e.value === "retry") {
        cwSkip.clear();
        cwSaveSkip();
        CW.err = "";
        cwStatus(cwTodo().length);
      }
    },
    {
      title: "Background work",
      search: false,
    },
  );
}
function cwLoop() {
  const e = cwTodo()[0];
  cwTick().finally(() => setTimeout(cwLoop, e ? (e.needL ? 8000 : document.hidden ? 4000 : 1500) : 30000));
}
if (AIH) {
  setTimeout(loadWebAn, 7000);
  setTimeout(cwLoop, 12000);
  addEventListener("pagehide", () => cwFlush(true));
}
const WSTEM = {
  busy: null,
};
function injectWebStems() {
  for (const e of notes.values()) {
    const t = e?.stemsWeb;
    if (!e?.key || !t?.files?.length) {
      continue;
    }
    stemFiles.set(
      t.base,
      t.files.map((e) => ({
        id: e.id,
        title: e.title,
        modifiedTime: t.at || "",
        fileSize: e.size,
      })),
    );
    const s = stemReq.get(e.key) || [];
    if (!s.some((e) => e.id === "web:" + t.base)) {
      stemReq.set(e.key, [
        ...s,
        {
          id: "web:" + t.base,
          file: t.file,
          state: "done",
          base: t.base,
        },
      ]);
    }
  }
}
async function webStems(e) {
  if (WSTEM.busy) {
    toast("One split at a time. The current one is still going.");
    return;
  }
  const t = songs.get(e);
  let s = null;
  try {
    s = mainVersion(e, t);
  } catch (e) {}
  if (!s) {
    return;
  }
  if (!window.MV?.uploadToVault) {
    toast("Splitting stems here works in the Maj Vault app.");
    return;
  }
  const a = s.name.replace(/^\d{4}-\d{2}-\d{2} \d{4} · /, "").replace(/\.[^.]+$/, "");
  const n = {
    id: "webjob",
    file: s.name,
    state: "running",
    message: "Getting the song…",
  };
  stemReq.set(e, [...(stemReq.get(e) || []).filter((e) => e.id !== "webjob"), n]);
  WSTEM.busy = e;
  draw();
  const o = (t) => {
    n.message = t;
    document.querySelectorAll(`[data-stemsk="${CSS.escape(e)}"]`).forEach((e) => (e.title = t));
    $("toast");
  };
  try {
    const n = await fetchAudio(s);
    const i = new AudioContext();
    const r = await i.decodeAudioData(await n.arrayBuffer());
    i.close?.();
    const l = new OfflineAudioContext(2, Math.ceil(r.duration * 44100), 44100);
    const c = l.createBufferSource();
    c.buffer = r;
    c.connect(l.destination);
    c.start();
    const d = await l.startRendering();
    const u = d.getChannelData(0).slice();
    const p = (d.numberOfChannels > 1 ? d.getChannelData(1) : d.getChannelData(0)).slice();
    const m = new Worker(new URL("vendor/demucs-worker.js", location.href), {
      type: "module",
    });
    const f = await new Promise((e, s) => {
      m.onmessage = (a) => {
        const n = a.data;
        if (n.phase === "download") {
          o(`Getting the stem model (first time only)… ${Math.round(n.p * 100)}%`);
        } else if (n.phase === "load") {
          o("Starting the stem splitter…");
        } else if (n.phase === "split") {
          o(`Splitting… ${Math.round((n.p || 0) * 100)}%`);
          cwStemToast(t, n.p);
        } else if (n.phase === "done") {
          m.terminate();
          e(n.stems);
        } else if (n.phase === "error") {
          m.terminate();
          s({
            message: n.message,
          });
        }
      };
      m.onerror = (e) => {
        m.terminate();
        s({
          message: e.message || "the splitter could not start on this device",
        });
      };
      m.postMessage(
        {
          left: u,
          right: p,
        },
        [u.buffer, p.buffer],
      );
    });
    const h = [];
    for (const e of ["vocals", "drums", "bass", "other"]) {
      o(`Saving ${e}…`);
      const s = await mp3Of({
        chans: [f[e].left, f[e].right],
        sr: 44100,
      });
      const n = `${a} [${e}].mp3`;
      const i = await window.MV.uploadToVault(
        new File([s], n, {
          type: "audio/mpeg",
        }),
        t.title,
      );
      fetched.set(normName(n), s);
      h.push({
        id: i.id,
        title: n,
        size: s.size,
      });
    }
    await writeNote(e, {
      stemsWeb: {
        base: a,
        file: s.name,
        files: h,
        at: new Date().toISOString().slice(0, 16),
      },
    });
    stemReq.set(
      e,
      (stemReq.get(e) || []).filter((e) => e.id !== "webjob"),
    );
    injectWebStems();
    draw();
    toast(`Stems ready for “${t.plate || t.title}”. Open the mixer from the stems icon.`);
  } catch (e) {
    n.state = "error";
    n.message = "Couldn’t split here: " + (e?.message || e);
    draw();
    toast(n.message);
  } finally {
    WSTEM.busy = null;
  }
}
function cwStemToast(e, t) {
  const s = $("cwstat");
  if (s) {
    s.hidden = false;
    s.innerHTML = `<span class="dot live"></span>Splitting “${esc((e.plate || e.title).slice(0, 24))}” · ${Math.round((t || 0) * 100)}%`;
  }
}
if (OFFLINE) {
  offRestore();
} else if (window.MV_WARM) {
  offRestore(window.MV_WARM);
}
addEventListener("mv-token", () => {
  if (!OFFLINE && mcp && (vaultState === "error" || !lastSync || Date.now() - lastSync > 30000)) {
    syncVault();
  }
});
buildModel();
draw();
if (D.lyrgz) {
  gunzipB64(D.lyrgz)
    .then((e) => {
      if (!lyrics) {
        setLyrics(JSON.parse(e));
      }
    })
    .catch(() => {});
}
(async () => {
  startNotes();
  if (OFFLINE) {
    document.body.classList.add("offline-mode");
  }
  if (OFFLINE) {
    metaGet("lyrics").then((e) => {
      if (e && !lyrics) {
        setLyrics(e.data);
      }
    });
    const e = window.MV_OFFLINE.at;
    setStatus("warn", `Offline · your Vault as of ${localWhen(e)}`);
    $("tools").hidden = false;
    buildModel();
    draw();
    return;
  }
  try {
    mcp = await window.claude?.use?.("mcp");
  } catch (e) {
    mcp = null;
  }
  if (!mcp) {
    setStatus("warn", "History only. The live Vault opens inside claude.ai.");
    $("refresh").hidden = true;
    return;
  }
  $("tools").hidden = false;
  metaGet("lyrics").then((e) => {
    if (e && !lyrics) {
      setLyrics(e.data);
    }
  });
  await syncVault();
  polling = setInterval(() => {
    if (document.visibilityState === "visible" && vaultState !== "error") {
      syncVault();
    }
  }, 120000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && lastSync && Date.now() - lastSync > 60000) {
      syncVault();
    }
  });
})();
