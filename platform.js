/*
 * Maj Vault / Maj Clients: platform layer.
 * Copyright (c) 2026 Adil Majarali. All rights reserved.
 *
 * Sign-in with Google, the encrypted vault (vault.bin), Gmail / Drive API calls with pacing and retries,
 * the offline copy, Settings, and loading app.js once signed in. Exposes window.MV for the app and modules.
 */
(() => {
  "use strict";

  const e = window.MV_CONFIG || {};
  if (!/\.apps\.googleusercontent\.com$/.test(e.googleClientId || "") || !!/PASTE/.test(e.googleClientId)) {
    e.googleClientId = "924061174537-5cd2ul30pd928aejnf6c5mhi8kjdur0n.apps.googleusercontent.com";
  }
  const t = e.scopes
    ? e.scopes.join(" ")
    : [
        "https://www.googleapis.com/auth/drive",
        "https://www.googleapis.com/auth/drive.appdata",
        "https://www.googleapis.com/auth/gmail.readonly",
        "https://www.googleapis.com/auth/gmail.send",
        "https://www.googleapis.com/auth/gmail.compose",
        "openid",
        "email",
      ].join(" ");
  const n = "https://www.googleapis.com/drive/v3";
  const a = "https://www.googleapis.com/upload/drive/v3";
  const o = "https://gmail.googleapis.com/gmail/v1/users/me";
  const i = "http://127.0.0.1:47647";
  const s = (e) => {
    try {
      return localStorage.getItem(e);
    } catch (e) {
      return null;
    }
  };
  const r = (e, t) => {
    try {
      if (t == null) {
        localStorage.removeItem(e);
      } else {
        localStorage.setItem(e, t);
      }
    } catch (e) {}
  };
  let c = null;
  let l = 0;
  let d = null;
  let m = null;
  let p = s("mv-email") || "";
  const u = () => s("mv-trust") !== "0";
  try {
    const e = JSON.parse(s("mv-tok") || "null");
    if (e && u() && e.exp > Date.now() + 60000) {
      c = e.t;
      l = e.exp;
    }
  } catch (e) {}
  const f = () => {
    if (u() && c) {
      r(
        "mv-tok",
        JSON.stringify({
          t: c,
          exp: l,
        }),
      );
    } else {
      r("mv-tok", null);
    }
  };
  const g = new Promise((e) => {
    const t = document.createElement("script");
    t.src = "https://accounts.google.com/gsi/client";
    t.async = true;
    t.onload = e;
    t.onerror = e;
    document.head.append(t);
  });
  async function h() {
    await g;
    if (!d && window.google?.accounts?.oauth2) {
      d = google.accounts.oauth2.initTokenClient({
        client_id: e.googleClientId,
        scope: t,
        include_granted_scopes: true,
        callback: (e) => {
          const t = m;
          m = null;
          if (e.error) {
            t?.rej(e);
          } else {
            c = e.access_token;
            l = Date.now() + (e.expires_in - 120) * 1000;
            f();
            x();
            t?.res(c);
            dispatchEvent(new Event("mv-token"));
          }
        },
        error_callback: (e) => {
          const t = m;
          m = null;
          t?.rej(e);
        },
      });
    }
  }
  function y(e) {
    return new Promise(async (t, n) => {
      await h();
      if (!d) {
        return n({
          code: "gis_unavailable",
          message: "Google sign-in did not load. Check your connection.",
        });
      }
      m = {
        res: t,
        rej: n,
      };
      d.requestAccessToken({
        prompt: e ?? "",
        login_hint: p || undefined,
      });
    });
  }
  async function w() {
    if (c && Date.now() < l) {
      return c;
    }
    if (m) {
      return new Promise((e, t) => {
        const n = m;
        m = {
          res: (t) => {
            n.res(t);
            e(t);
          },
          rej: (e) => {
            n.rej(e);
            t(e);
          },
        };
      });
    }
    ye();
    throw {
      code: "needs_reauth",
      message: "Tap “Reconnect Google” at the top.",
    };
  }
  const __gq = {
    cool: 0,
    log: [],
  };
  const __gc = (e) =>
    /gmail\.googleapis\.com/.test(e) ? (/\/send(\?|$)/.test(e) ? 100 : /\/threads\//.test(e) ? 10 : 5) : 0;
  async function v(e, t = {}, n) {
    const k = __gc(e);
    const pri = k >= 100;
    for (let i = 0; ; i++) {
      if (k) {
        const now = Date.now();
        if (__gq.cool > now) {
          await new Promise((r) => setTimeout(r, __gq.cool - now));
        }
        if (!pri) {
          while (true) {
            const q = Date.now();
            __gq.log = __gq.log.filter((x) => x[0] > q - 60000);
            if (__gq.log.reduce((s, x) => s + x[1], 0) + k <= 9000) {
              break;
            }
            await new Promise((r) => setTimeout(r, 1500));
          }
        }
        __gq.log.push([Date.now(), k]);
      }
      try {
        return await __v0(e, t, n);
      } catch (x) {
        const rl =
          x &&
          (x.status === 429 ||
            (x.status === 403 && /rate|quota|limit/i.test(x.message || "")) ||
            (x.status >= 500 && x.status < 600));
        if (!rl || i >= 5) {
          throw rl
            ? {
                ...x,
                message: "Google is busy (too many requests in the last minute). Wait a minute and try again.",
              }
            : x;
        }
        const wt = Math.min(32000, 2 ** i * 1000) + Math.random() * 500;
        if (k) {
          __gq.cool = Date.now() + wt;
        }
        try {
          dispatchEvent(
            new CustomEvent("mv-busy", {
              detail: {
                wait: wt,
                send: pri,
              },
            }),
          );
        } catch (_) {}
        await new Promise((r) => setTimeout(r, wt));
      }
    }
  }
  async function __v0(e, t = {}, n) {
    const a = await w();
    let o;
    try {
      o = await fetch(e, {
        ...t,
        headers: {
          ...(t.headers || {}),
          Authorization: "Bearer " + a,
        },
      });
    } catch (e) {
      throw {
        code: "network",
        message: "couldn’t reach Google (no connection, or Google refused the request from this page)",
      };
    }
    if (o.status === 401) {
      c = null;
      r("mv-tok", null);
      ye();
      throw {
        code: "needs_reauth",
        message: "Google sign-in expired. Tap “Reconnect Google”.",
      };
    }
    if (!o.ok) {
      let e = o.statusText;
      try {
        e = (await o.json()).error?.message || e;
      } catch (e) {}
      throw {
        code: o.status === 429 ? "rate_limited" : o.status >= 500 ? "server_unavailable" : "google_refused",
        status: o.status,
        retryable: o.status >= 500 || o.status === 429,
        message: e,
      };
    }
    if (n) {
      return o;
    } else if (o.status === 204) {
      return {};
    } else {
      return o.json();
    }
  }
  addEventListener(
    "pointerdown",
    (e) => {
      if (!m && !!p && !document.getElementById("mvgate")) {
        if ((c && Date.now() > l - 600000) || (!c && u())) {
          y("")
            .then(() => document.getElementById("mvrec")?.remove())
            .catch(() => {});
        }
      }
    },
    true,
  );
  let b = null;
  function x() {
    navigator.serviceWorker?.controller?.postMessage({
      type: "token",
      token: c,
      exp: l,
    });
  }
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker
      .register("sw.js")
      .then((e) => {
        b = e;
        x();
      })
      .catch(() => {});
    navigator.serviceWorker.addEventListener("message", (e) => {
      if (e.data?.type === "need-token") {
        w()
          .then((t) =>
            e.ports[0]?.postMessage({
              token: t,
            }),
          )
          .catch(() =>
            e.ports[0]?.postMessage({
              token: null,
            }),
          );
      }
    });
  }
  navigator.serviceWorker?.addEventListener("controllerchange", x);
  const $ = () => !!navigator.serviceWorker?.controller;
  const S = (e) => ({
    id: e.id,
    title: e.name,
    name: e.name,
    parentId: (e.parents || [])[0] || "",
    parents: e.parents,
    createdTime: e.createdTime,
    modifiedTime: e.modifiedTime,
    mimeType: e.mimeType,
    fileSize: e.size ? +e.size : undefined,
    size: e.size ? +e.size : undefined,
    md5: e.md5Checksum || "",
    viewUrl: e.webViewLink,
    ownedByMe: e.ownedByMe,
    owner: e.owners?.[0]?.emailAddress || "",
    sharedBy: e.sharingUser?.emailAddress || "",
  });
  async function T(e) {
    const t = await v(`${n}/files/${encodeURIComponent(e)}?alt=media`, {}, true);
    return {
      blob: await t.blob(),
      type: t.headers.get("content-type") || "",
    };
  }
  function k(e) {
    let t = "";
    for (let n = 0; n < e.length; n += 32768) {
      t += String.fromCharCode.apply(null, e.subarray(n, n + 32768));
    }
    return btoa(t);
  }
  function C(e, t = []) {
    if (e) {
      if (e.filename && e.body?.attachmentId) {
        t.push({
          filename: e.filename,
          id: e.body.attachmentId,
          mimeType: e.mimeType,
          size: e.body.size,
        });
      }
      (e.parts || []).forEach((e) => C(e, t));
      return t;
    } else {
      return t;
    }
  }
  const j = (e, t) => (e.payload?.headers || []).find((e) => e.name.toLowerCase() === t)?.value || "";
  const I = (e) => ({
    id: e.id,
    threadId: e.threadId,
    date: new Date(+e.internalDate).toISOString(),
    sizeEstimate: e.sizeEstimate,
    subject: j(e, "subject"),
    sender: j(e, "from"),
    snippet: e.snippet,
    attachments: C(e.payload),
    viewUrl: `https://mail.google.com/mail/u/0/#all/${e.threadId}`,
  });
  const _ = "filename,mimeType,body/attachmentId,body/size";
  const O = `id,threadId,labelIds,internalDate,sizeEstimate,${`payload(headers,${_},parts(${_},parts(${_},parts(${_},parts(${_})))))`}`;
  async function M({ threadId: e }) {
    const t = await v(
      `${o}/threads/${encodeURIComponent(e)}?format=full&fields=${encodeURIComponent(`id,messages(${O})`)}`,
    );
    return {
      id: t.id,
      messages: (t.messages || []).map(I),
    };
  }
  const U = (e) => {
    e = e.replace(/-/g, "+").replace(/_/g, "/");
    e += "=".repeat((4 - (e.length % 4)) % 4);
    return Uint8Array.from(atob(e), (e) => e.charCodeAt(0));
  };
  async function D(e, t) {
    const {
      head: n,
      B: a,
      atts: i,
    } = (function ({ to: e, bcc: t, subject: n, body: a, htmlBody: o, attachments: i }) {
      const s = "mv" + Math.random().toString(36).slice(2);
      const r = "alt" + Math.random().toString(36).slice(2);
      const c = (e) => e.replace(/.{1,76}/g, "$&\r\n");
      var l;
      return {
        head: [
          `To: ${e.join(", ").replace(/[\r\n]/g, "")}`,
          ...(t && t.length ? [`Bcc: ${t.join(", ").replace(/[\r\n]/g, "")}`] : []),
          `Subject: ${((l = n || ""), /^[\x20-\x7e]*$/.test(l) ? l : "=?UTF-8?B?" + btoa(unescape(encodeURIComponent(l))) + "?=")}`,
          "MIME-Version: 1.0",
          `Content-Type: multipart/mixed; boundary="${s}"`,
          "",
          `--${s}`,
          `Content-Type: multipart/alternative; boundary="${r}"`,
          "",
          `--${r}`,
          "Content-Type: text/plain; charset=UTF-8",
          "Content-Transfer-Encoding: base64",
          "",
          c(btoa(unescape(encodeURIComponent(a || "")))),
          `--${r}`,
          "Content-Type: text/html; charset=UTF-8",
          "Content-Transfer-Encoding: base64",
          "",
          c(btoa(unescape(encodeURIComponent(o || a || "")))),
          `--${r}--`,
        ].join("\r\n"),
        B: s,
        atts: i || [],
      };
    })(e);
    const s = [n];
    for (const e of i) {
      const t = e.content?.$file;
      const n = new Uint8Array(await t.data.arrayBuffer());
      const o = String(e.filename || t.name || "song").replace(/["\\\r\n]/g, "_");
      const i = /^[\x20-\x7e]*$/.test(o) ? `"${o}"` : `"=?UTF-8?B?${btoa(unescape(encodeURIComponent(o)))}?="`;
      s.push(
        `\r\n--${a}\r\nContent-Type: ${e.mimeType || t.type || "application/octet-stream"}; name=${i}\r\nContent-Disposition: attachment; filename=${i}\r\nContent-Transfer-Encoding: base64\r\n\r\n`,
        k(n).replace(/.{1,76}/g, "$&\r\n"),
      );
    }
    s.push(`\r\n--${a}--\r\n`);
    const r = new Blob(s, {
      type: "message/rfc822",
    });
    if (r.size > 35000000) {
      throw {
        code: "too_big",
        message: "the email would be over Gmail’s 35 MB limit. Use the Drive link option.",
      };
    }
    const c = t ? "drafts" : "messages/send";
    if (r.size < 4000000) {
      const e = k(new Uint8Array(await r.arrayBuffer()))
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
      return v(`${o}/${c}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          t
            ? {
                message: {
                  raw: e,
                },
              }
            : {
                raw: e,
              },
        ),
      });
    }
    let l = null;
    for (const e of ["https://www.googleapis.com", "https://gmail.googleapis.com"]) {
      try {
        return await v(`${e}/upload/gmail/v1/users/me/${c}?uploadType=media`, {
          method: "POST",
          headers: {
            "Content-Type": "message/rfc822",
          },
          body: r,
        });
      } catch (e) {
        l = e;
        if (e?.code && e.code !== "network") {
          throw e;
        }
      }
    }
    throw {
      code: "too_big",
      message: `the file is too big for Gmail to take from a web page (${(r.size / 1000000).toFixed(0)} MB). Pick “Drive link” instead.`,
      cause: l,
    };
  }
  const R = new Map();
  let E = null;
  let q = null;
  let B = null;
  const P = (e) => {
    let t = document.getElementById("mvscan");
    if (e) {
      if (!t) {
        t = Object.assign(document.createElement("div"), {
          id: "mvscan",
        });
        document.body.append(t);
      }
      t.textContent = e;
    } else {
      t?.remove();
    }
  };
  // Gmail scan, saved as it goes: each page of results is read straight away, progress is written to
  // catalog.json every 15 seconds, and a scan that's cut off (tab closed, phone asleep) carries on from there
  // next time instead of starting over. Emails that fail to load are kept in e.retry and tried first next time.
  // one email -> catalog rows, one per audio attachment
  function gmailRowsOf(e, a, u) {
    const i = (a.labelIds || []).includes("SENT");
            for (const t of C(a.payload).filter((e) => /\.(mp3|wav|m4a|aif|aiff|flac)$/i.test(e.filename))) {
              e.rows.push({
                name: t.filename,
                date: new Date(+a.internalDate).toISOString().slice(0, 16),
                ts: +a.internalDate,
                tid: a.threadId,
                mid: a.id,
                aid: t.id,
                sent: i,
                size: +t.size || 0,
                who: j(a, i ? "to" : "from")
                  .replace(/.*<([^>]+)>.*/, "$1")
                  .split(",")[0]
                  .trim(),
                subject: j(a, "subject"),
                to: i
                  ? [j(a, "to"), j(a, "cc")]
                      .join(",")
                      .split(",")
                      .map((e) =>
                        e
                          .replace(/.*<([^>]+)>.*/, "$1")
                          .trim()
                          .toLowerCase(),
                      )
                      .filter(Boolean)
                  : [
                      j(a, "from")
                        .replace(/.*<([^>]+)>.*/, "$1")
                        .trim()
                        .toLowerCase(),
                    ],
                view: `https://mail.google.com/mail/u/${u}/#all/${a.threadId}`,
              });
            }
  }
  async function L(e, t, n, a) {
    e.rows = e.rows || [];
    e.ids = e.ids || [];
    const full = !e.swept || !e.v2;
    const since = (e.v2 && e.swept) || a || "2015-01-01";
    const s = `has:attachment after:${new Date(new Date(since).getTime() - 86400000).toISOString().slice(0, 10).replace(/-/g, "/")} (filename:mp3 OR filename:wav OR filename:m4a OR filename:aif OR filename:aiff OR filename:flac)`;
    const d = n ? ` (${n})` : "";
    const u = n ? encodeURIComponent(n) : "0";
    const m = new Set(e.ids);
    const failed = [];
    let seen = 0;
    let added = 0;
    let lastSave = Date.now();
    const save = () => {
      try {
        window.MV.onGmailRows?.();   // the app shows what's been found so far, without waiting for the end
      } catch (x) {}
      e.ids = [...m];
      e.retry = [...new Set([...(e.retry || []).filter((x) => !m.has(x)), ...failed])].slice(0, 5000);
      clearTimeout(B);
      return window.MV.putIndexJSON("catalog.json", q).catch(() => {});
    };
    const readMany = async (ids, label) => {
      for (let k = 0; k < ids.length; k += 10) {
        await Promise.all(
          ids.slice(k, k + 10).map(async (n) => {
            try {
              const a = await t(`${o}/messages/${n}?format=full&fields=${encodeURIComponent(O)}`);
              gmailRowsOf(e, a, u);
            m.add(n);
              added++;
            } catch (e) {
              failed.push(n);
            }
          }),
        );
        if (label) {
          P(label());
        }
        if (Date.now() - lastSave > 15000) {
          lastSave = Date.now();
          await save();
        }
      }
    };
    const retry = (e.retry || []).filter((x) => !m.has(x));
    if (retry.length) {
      e.retry = [];
      await readMany(retry, () => `Picking up emails that didn’t load last time${d}…`);
    }
    let c;
    let reachedEnd = false;
    let pages = 0;
    // a short record of each scan, kept in catalog.json, so a scan that stalls can be looked into
    const note = (extra) => {
      e.scanLog = [{ at: new Date().toISOString().slice(0, 16), full, since, pages, seen, added, failed: failed.length, ...extra }, ...(e.scanLog || [])].slice(0, 10);
    };
    try {
    for (let pg = 0; pg < (full ? 200 : 10); pg++) {
      pages++;
      const r = await t(`${o}/messages?q=${encodeURIComponent(s)}&maxResults=100${c ? "&pageToken=" + c : ""}`);
      const ids = (r.messages || []).map((x) => x.id);
      seen += ids.length;
      const fresh = ids.filter((x) => !m.has(x));
      if (full) {
        P(`Checking Gmail for songs${d}… ${seen} emails looked at, ${added} new`);
      }
      if (fresh.length) {
        await readMany(fresh, full || fresh.length > 30 ? () => `Checking Gmail for songs${d}… ${seen} emails looked at, ${added} new` : null);
      }
      c = r.nextPageToken;
      if (!c) {
        reachedEnd = true;
        break;
      }
    }
    } catch (err) {
      note({ error: String(err?.message || err?.status || err).slice(0, 200) });
      P(null);
      await save();
      throw err;
    }
    note({ end: reachedEnd });
    P(null);
    if (reachedEnd) {
      e.swept = new Date().toISOString().slice(0, 10);   // only move the start date once everything up to now is read
      e.v2 = true;
    }
    e.ids = [...m];
    clearTimeout(B);
    B = setTimeout(save, 1500);
    return e.rows;
  }
  const A = {};
  function V(t) {
    return new Promise((n, a) => {
      google.accounts.oauth2
        .initTokenClient({
          client_id: e.googleClientId,
          scope: "https://www.googleapis.com/auth/gmail.readonly openid email",
          callback: (e) => (e.error ? a(e) : n(e)),
          error_callback: a,
        })
        .requestAccessToken({
          prompt: t ? "" : "select_account",
          login_hint: t || undefined,
        });
    });
  }
  const z = (e) => async (t) => {
    const n = await fetch(t, {
      headers: {
        Authorization: "Bearer " + e,
      },
    });
    if (!n.ok) {
      throw {
        code: n.status === 401 ? "needs_reauth" : "upstream_error",
        message: n.statusText,
      };
    }
    return n.json();
  };
  async function G(e) {
    if (!E) {
      throw {
        message: "Linking more inboxes is for artist Vaults.",
      };
    }
    await h();
    const t = await V(e);
    const n = ((await z(t.access_token)("https://www.googleapis.com/oauth2/v3/userinfo")).email || "").toLowerCase();
    if (!n) {
      throw {
        message: "Couldn’t read that account’s address.",
      };
    }
    if (n === (p || "").toLowerCase()) {
      throw {
        message: "That’s the account you’re signed in with. Pick another one.",
      };
    }
    A[n] = {
      t: t.access_token,
      exp: Date.now() + (t.expires_in - 120) * 1000,
    };
    q.inboxes = q.inboxes || {};
    q.inboxes[n] = q.inboxes[n] || {
      rows: [],
      ids: [],
      swept: "",
    };
    E.inboxes = [...new Set([...(E.inboxes || []), n])];
    await H("vault-profile.json", E);
    await L(q.inboxes[n], z(t.access_token), n, E.since);
    return n;
  }
  async function N() {
    for (const e of E?.inboxes || []) {
      let t = A[e];
      if (!t || Date.now() > t.exp) {
        const n = await V(e);
        t = A[e] = {
          t: n.access_token,
          exp: Date.now() + (n.expires_in - 120) * 1000,
        };
      }
      await L(q.inboxes[e], z(t.t), e, E.since);
    }
  }
  async function F(e, t) {
    return (
      await v(`${n}/files?fields=id`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: e,
          mimeType: "application/vnd.google-apps.folder",
          parents: t ? [t] : undefined,
        }),
      })
    ).id;
  }
  async function J(e) {
    const t = await v(`${n}/files?spaces=appDataFolder&q=${encodeURIComponent(`name = '${e}'`)}&fields=files(id)`);
    const a = t.files?.[0]?.id;
    if (!a) {
      return null;
    }
    try {
      return await (await v(`${n}/files/${a}?alt=media`, {}, true)).json();
    } catch (e) {
      return null;
    }
  }
  async function H(e, t) {
    const o = await v(`${n}/files?spaces=appDataFolder&q=${encodeURIComponent(`name = '${e}'`)}&fields=files(id)`);
    const i = o.files?.[0]?.id;
    const s = JSON.stringify(t);
    if (i) {
      return v(`${a}/files/${i}?uploadType=media`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: s,
      });
    }
    const r = new FormData();
    r.append(
      "metadata",
      new Blob(
        [
          JSON.stringify({
            name: e,
            parents: ["appDataFolder"],
          }),
        ],
        {
          type: "application/json",
        },
      ),
    );
    r.append(
      "file",
      new Blob([s], {
        type: "application/json",
      }),
    );
    return v(a + "/files?uploadType=multipart&fields=id", {
      method: "POST",
      body: r,
    });
  }
  function Y(e, t) {
    return new Promise((n) => {
      const a = e.querySelector(".card");
      a.innerHTML = `<div class="mk">V</div><h1>Set up your Vault</h1><p>This decides which songs are yours. You can change it later in Settings.</p><div class="pv"><b>Everything stays with you.</b> Your Vault is a private folder in your own Google Drive. No one else, including the app’s maker, can see your songs, emails or notes.</div>\n        <form id="mvprof" class="pf">\n          <label>Your artist name<input name="artist" required placeholder="e.g. LB Spiffy" value="${(t?.artist || "").replace(/"/g, "&quot;")}"></label>\n          <label>Other ways your name shows up in file names <small>comma separated</small><input name="aliases" placeholder="e.g. Spiffy, LB, LBSpiffy" value="${(t?.aliases || []).slice(1).join(", ").replace(/"/g, "&quot;")}"></label>\n          <label>Names to never count as you <small>optional: a brother, a producer tag</small><input name="exclude" placeholder="e.g. LB Beats" value="${(t?.exclude || []).join(", ").replace(/"/g, "&quot;")}"></label>\n          <label>Other Gmail accounts you get songs in <small>optional, comma separated. You’ll sign in to each once.</small><input name="others" type="text" inputmode="email" autocomplete="off" placeholder="e.g. myoldemail@gmail.com" value="${(t?.others || []).join(", ")}"></label>\n          <label>Look back to <small>year</small><input name="since" type="number" min="2005" max="2030" value="${(t?.since || "2016").slice(0, 4)}"></label>\n          <button type="submit">Build my Vault</button></form>`;
      a.querySelector("#mvprof").onsubmit = (e) => {
        e.preventDefault();
        const t = new FormData(e.target);
        const a = (e) =>
          String(t.get(e) || "")
            .split(",")
            .map((e) => e.trim())
            .filter(Boolean);
        const o = String(t.get("artist")).trim();
        n({
          artist: o,
          aliases: [...new Set([o, ...a("aliases")])],
          exclude: a("exclude"),
          others: a("others").map((e) => e.toLowerCase()),
          since: `${t.get("since") || 2016}-01-01`,
          email: p,
          created: new Date().toISOString(),
        });
      };
    });
  }
  async function W(e, t) {
    let n;
    try {
      n = await fetch(`${i}/${e}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Maj-Vault": "1",
        },
        body: JSON.stringify(t),
      });
    } catch (e) {
      throw {
        code: "server_not_connected",
        message: "The Maj Vault helper isn’t running on this Mac.",
      };
    }
    const a = await n.json().catch(() => ({}));
    if (!n.ok || a.ok === false) {
      throw {
        code: "tool_error",
        message: a.message || "Mac helper error",
        result: {
          payload: a,
        },
      };
    }
    return a;
  }
  window.MV_editProfile = async () => {
    const e = document.createElement("div");
    e.id = "mvgate";
    e.innerHTML = '<div class="card"></div>';
    document.body.append(e);
    const t = await Y(e, E);
    Object.assign(E, {
      artist: t.artist,
      aliases: t.aliases,
      exclude: t.exclude,
      since: t.since,
    });
    await H("vault-profile.json", E);
    location.reload();
  };
  const X = {
    "Google Drive": {
      search_files: async function ({ query: e, pageSize: t = 100, pageToken: a }) {
        const o = new URL(n + "/files");
        o.searchParams.set(
          "q",
          String(e || "")
            .replace(/parentId\s*=\s*'([^']+)'/g, "'$1' in parents")
            .replace(/\btitle\b(\s*(=|contains))/g, "name$1") + " and trashed = false",
        );
        o.searchParams.set(
          "fields",
          "nextPageToken,files(id,name,parents,createdTime,modifiedTime,mimeType,size,md5Checksum,webViewLink,ownedByMe,owners(emailAddress),sharingUser(emailAddress))",
        );
        o.searchParams.set("pageSize", Math.min(1000, t * 5));
        if (a) {
          o.searchParams.set("pageToken", a);
        }
        const i = await v(o);
        return {
          files: (i.files || []).map(S),
          nextPageToken: i.nextPageToken,
        };
      },
      download_file_content: async ({ fileId: e }) => {
        const { blob: t, type: n } = await T(e);
        return {
          content: k(new Uint8Array(await t.arrayBuffer())),
          mimeType: n,
        };
      },
      share_file: async ({ fileId: e, emailAddress: t, role: a, anyone: i }) => {
        if (i) {
          return v(`${n}/files/${encodeURIComponent(e)}/permissions?fields=id`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              type: "anyone",
              role: "reader",
              allowFileDiscovery: false,
            }),
          });
        }
        const o = {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            type: "user",
            role: a || "reader",
            emailAddress: t,
          }),
        };
        try {
          return await v(`${n}/files/${encodeURIComponent(e)}/permissions?sendNotificationEmail=false&fields=id`, o);
        } catch (t) {
          if (!/no google account|notify people/i.test(t?.message || "")) {
            throw t;
          }
          return {
            ...(await v(
              `${n}/files/${encodeURIComponent(e)}/permissions?sendNotificationEmail=true&emailMessage=${encodeURIComponent("Shared with you so you can listen and download.")}&fields=id`,
              o,
            )),
            notified: true,
          };
        }
      },
      create_file: async function ({ title: e, parentId: t, contentMimeType: o, base64Content: i, content: s }) {
        const r = {
          name: e,
          parents: t ? [t] : undefined,
          mimeType: o,
        };
        if (o === "application/vnd.google-apps.folder") {
          return v(n + "/files?fields=id,name", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(r),
          });
        }
        let c =
          s?.$file?.data || (i ? new Blob([Uint8Array.from(atob(i), (e) => e.charCodeAt(0))]) : new Blob([s || ""]));
        const l = new FormData();
        l.append(
          "metadata",
          new Blob([JSON.stringify(r)], {
            type: "application/json",
          }),
        );
        l.append("file", c);
        return v(a + "/files?uploadType=multipart&fields=id,name", {
          method: "POST",
          body: l,
        });
      },
    },
    Gmail: {
      get_thread: M,
      get_message: async function ({ messageId: t, messageFormat: n }) {
        if (n === "RAW") {
          if (e.product) {
            throw {
              message: "not available",
            };
          }
          return v(`${o}/messages/${encodeURIComponent(t)}?format=raw`);
        }
        return I(await v(`${o}/messages/${encodeURIComponent(t)}?format=full&fields=${encodeURIComponent(O)}`));
      },
      send_message: (e) => D(e, false),
      create_draft: (e) => D(e, true),
    },
  };
  const Q = {
    async callTool(e, t, n) {
      if (e === "host:majvault") {
        return {
          payload: await W(t, n),
        };
      }
      const a = X[e]?.[t];
      if (!a) {
        throw {
          code: "not_in_manifest",
          message: `${e} ${t} isn’t available`,
        };
      }
      return {
        payload: await a(n || {}),
      };
    },
    listTools: async () =>
      Object.entries(X).flatMap(([e, t]) =>
        Object.keys(t).map((t) => ({
          server: e,
          name: t,
        })),
      ),
  };
  const K = e.mode === "clients" ? "maj-clients-notes.json" : "maj-vault-notes.json";
  let Z = null;
  let ee = {};
  let te = [];
  let ne = null;
  let ae = new Set();
  async function oe() {
    if (!Z) {
      const e = await v(`${n}/files?spaces=appDataFolder&q=${encodeURIComponent(`name = '${K}'`)}&fields=files(id)`);
      Z = e.files?.[0]?.id || null;
    }
    if (!Z) {
      return {};
    }
    const e = await v(`${n}/files/${Z}?alt=media`, {}, true);
    try {
      return (await e.json()).docs || {};
    } catch (e) {
      return {};
    }
  }
  const ie = new Map();
  function se(e, t) {
    ie.set(e, {
      body: t,
      at: Date.now(),
    });
  }
  function re(e) {
    const t = {
      ...e,
    };
    const n = Date.now();
    for (const [a, o] of ie) {
      if (n - o.at > 1200000) {
        ie.delete(a);
        continue;
      }
      const i = e[a];
      if (o.body === undefined || !i || String(o.body?.updated || "") >= String(i?.updated || "")) {
        if (o.body === undefined) {
          delete t[a];
        } else {
          t[a] = o.body;
        }
      }
    }
    return t;
  }
  async function ce() {
    if (!navigator.onLine) {
      return;
    }
    let e;
    try {
      e = await oe();
    } catch (e) {
      setTimeout(() => ce().catch(() => {}), 15000);
      return;
    }
    const t = re(e);
    const n = [...ae];
    for (const e of n) {
      if (ee[e] === undefined) {
        delete t[e];
      } else {
        t[e] = ee[e];
      }
    }
    ee = t;
    try {
      await (async function (e) {
        const t = JSON.stringify({
          updated: new Date().toISOString(),
          docs: e,
        });
        try {
          localStorage.setItem("mv-notes-pending", ae.size ? "1" : "");
        } catch (e) {}
        if (Z) {
          await v(`${a}/files/${Z}?uploadType=media`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
            },
            body: t,
          });
        } else {
          const e = new FormData();
          e.append(
            "metadata",
            new Blob(
              [
                JSON.stringify({
                  name: K,
                  parents: ["appDataFolder"],
                }),
              ],
              {
                type: "application/json",
              },
            ),
          );
          e.append(
            "file",
            new Blob([t], {
              type: "application/json",
            }),
          );
          Z = (
            await v(a + "/files?uploadType=multipart&fields=id", {
              method: "POST",
              body: e,
            })
          ).id;
        }
      })(t);
      n.forEach((e) => ae.delete(e));
    } catch (e) {
      if (e?.code !== "network") {
        throw e;
      }
    }
    de();
  }
  const le = () => ({
    docs: Object.entries(ee).map(([e, t]) => ({
      id: e,
      data: () => t,
    })),
  });
  const de = () =>
    te.forEach((e) => {
      try {
        e(le());
      } catch (e) {}
    });
  async function me() {
    if (!ae.size && navigator.onLine) {
      try {
        ee = re(await oe());
        de();
      } catch (e) {}
    }
  }
  addEventListener("online", () => {
    if (ae.size) {
      ce().catch(() => {});
    }
  });
  addEventListener("focus", me);
  setInterval(me, 90000);
  const pe = {
    collection: () => ({
      doc: (e) => ({
        set: async (t) => {
          ee[e] = t;
          ae.add(e);
          se(e, t);
          clearTimeout(ne);
          await new Promise((e, t) => {
            ne = setTimeout(() => ce().then(e, t), 600);
          });
        },
        get: async () => ({
          exists: e in ee,
          data: () => ee[e],
        }),
        delete: async () => {
          delete ee[e];
          ae.add(e);
          ee[e] = undefined;
          se(e, undefined);
          await ce();
        },
      }),
      onSnapshot: (e, t) => {
        te.push(e);
        me()
          .then(() => e(le()))
          .catch((e) => t?.(e));
        return () => {
          te = te.filter((t) => t !== e);
        };
      },
    }),
  };
  const ue = {
    quick: "claude-haiku-5-5",
    default: "claude-sonnet-5-5",
    complex: "claude-opus-5-5",
  };
  async function fe(e, t = {}) {
    const n = s("mv-anthropic-key");
    if (!n) {
      throw {
        code: "not_granted",
        message: "Add your Claude API key in Settings.",
      };
    }
    const a =
      typeof e == "string"
        ? [
            {
              role: "user",
              content: e,
            },
          ]
        : e;
    const o = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": n,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({
        model: ue[t.modelTier || "default"],
        max_tokens: 1500,
        messages: a,
        stream: !!t.onText,
      }),
    });
    if (!o.ok) {
      const e = await o.json().catch(() => ({}));
      throw {
        code: o.status === 429 ? "rate_limited" : "upstream_error",
        message: e.error?.message || o.statusText,
      };
    }
    if (!t.onText) {
      const e = await o.json();
      return {
        text: (e.content || []).map((e) => e.text || "").join(""),
        truncated: e.stop_reason === "max_tokens",
      };
    }
    const i = o.body.getReader();
    const r = new TextDecoder();
    let c = "";
    let l = "";
    while (true) {
      const { done: e, value: n } = await i.read();
      if (e) {
        break;
      }
      let a;
      for (
        c += r.decode(n, {
          stream: true,
        });
        (a = c.indexOf("\n")) >= 0;

      ) {
        const e = c.slice(0, a).trim();
        c = c.slice(a + 1);
        if (e.startsWith("data:")) {
          try {
            const n = JSON.parse(e.slice(5));
            if (n.type === "content_block_delta" && n.delta?.text) {
              l += n.delta.text;
              t.onText({
                text: l,
                delta: n.delta.text,
              });
            }
          } catch (e) {}
        }
      }
    }
    return {
      text: l,
      truncated: false,
    };
  }
  const ge = Object.assign(fe, {
    json: async (e, t) => {
      const n = await fe(e + "\n\nReply with JSON only, no prose.", t);
      return JSON.parse(n.text.replace(/^```(json)?|```$/gm, "").trim());
    },
  });
  function he(e, t) {
    const n = URL.createObjectURL(t);
    const a = Object.assign(document.createElement("a"), {
      href: n,
      download: e,
    });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(n), 60000);
  }
  window.claude = {
    use: async (t) =>
      ({
        mcp: Q,
        db: pe,
        downloads: {
          save: async ({ filename: e, data: t }) => {
            he(e, t instanceof Blob ? t : new Blob([t]));
            return {
              status: "saved",
            };
          },
        },
        user: {
          isOwner: async () => true,
          canEdit: async () => true,
          id: async () => "me",
          me: async () => ({
            id: "me",
            name: p,
          }),
        },
        sample: e.product || E || !s("mv-anthropic-key") ? null : ge,
      })[t] ?? null,
  };
  window.MV = {
    standalone: true,
    gfetch: (e, t) => v(e, t),
    streamUrl: (e) => (e.id && $() ? `stream/drive/${encodeURIComponent(e.id)}` : null),
    downloadUrl: (e) =>
      e.id && $()
        ? `stream/drive/${encodeURIComponent(e.id)}?dl=${encodeURIComponent(e.name.replace(/^\d{4}-\d{2}-\d{2} \d{4} · /, ""))}`
        : null,
    attachment: async (e) => {
      if (e.id) {
        const { blob: t, type: n } = await T(e.id);
        return {
          bytes: new Uint8Array(await t.arrayBuffer()),
          type: n || "audio/mpeg",
          name: e.name,
        };
      }
      if (e.acct) {
        return (async function (e) {
          let t = A[e.acct];
          if (!t || Date.now() > t.exp) {
            const n = await V(e.acct);
            t = A[e.acct] = {
              t: n.access_token,
              exp: Date.now() + (n.expires_in - 120) * 1000,
            };
          }
          const n = await z(t.t)(`${o}/messages/${e.mid}/attachments/${encodeURIComponent(e.aid)}`);
          return {
            bytes: U(n.data || ""),
            type: "audio/mpeg",
            name: e.name,
          };
        })(e);
      } else {
        return (async function (e) {
          const t = await M({
            threadId: e.tid,
          });
          const n = (e) =>
            String(e || "")
              .toLowerCase()
              .replace(/\s+/g, " ")
              .trim();
          const a = n(e.name);
          const i = (e) =>
            n(e)
              .replace(/\.[a-z0-9]{2,4}$/, "")
              .replace(/[^a-z0-9]/g, "");
          const s = i(e.name);
          const r = (e) =>
            e.attachments.find((e) => n(e.filename) === a) ||
            e.attachments.find(
              (e) => ((e) => /\.(mp3|wav|aif|aiff|m4a|flac)$/i.test(e.filename || ""))(e) && i(e.filename) === s,
            );
          const c = (e.mid && t.messages.find((t) => t.id === e.mid && r(t))) || t.messages.find(r);
          if (!c) {
            throw {
              message: `“${e.name}” wasn’t found in its email, so nothing was attached (no other file is ever used instead)`,
            };
          }
          const l = r(c);
          const d = await v(`${o}/messages/${c.id}/attachments/${encodeURIComponent(l.id)}`);
          return {
            bytes: U(d.data || ""),
            type: l.mimeType || "audio/mpeg",
            name: l.filename,
          };
        })(e);
      }
    },
    linkInbox: (e) => G(e),
    rescanInboxes: () => N(),
    inboxes: () => E?.inboxes || [],
    saveFile: he,
    uploadToVault: (e, t) =>
      (async function (e, t) {
        const o = window.__VAULT__?.vault;
        if (!o?.songs) {
          throw {
            message: "Your Vault folder isn’t ready yet.",
          };
        }
        const i = t.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
        const s = await v(
          `${n}/files?q=${encodeURIComponent(`name = '${i}' and '${o.songs}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`)}&fields=files(id,capabilities/canAddChildren)`,
        ).catch(() => ({}));
        const r = (s.files || []).find((e) => e.capabilities?.canAddChildren)?.id || (await F(t, o.songs));
        const c = {
          name: e.name,
          parents: [r],
        };
        const l = await w();
        const d = await fetch(`${a}/files?uploadType=resumable&fields=id,name`, {
          method: "POST",
          headers: {
            Authorization: "Bearer " + l,
            "Content-Type": "application/json; charset=UTF-8",
            "X-Upload-Content-Type": e.type || "application/octet-stream",
          },
          body: JSON.stringify(c),
        });
        const m = d.ok && d.headers.get("Location");
        if (m) {
          const t = await fetch(m, {
            method: "PUT",
            body: e,
          });
          if (!t.ok) {
            throw {
              message: "Upload failed (" + t.status + ")",
            };
          }
          return t.json();
        }
        const p = new FormData();
        p.append(
          "metadata",
          new Blob([JSON.stringify(c)], {
            type: "application/json",
          }),
        );
        p.append("file", e);
        return v(a + "/files?uploadType=multipart&fields=id,name", {
          method: "POST",
          body: p,
        });
      })(e, t),
    sendLimit: 24000000,
    // Everything the Gmail scans have saved so far, for showing at once (the scan itself may take a while)
    gmailRowsNow: () =>
      E && q
        ? [
            ...(q.rows || []),
            ...Object.entries(q.inboxes || {}).flatMap(([e, t]) => (t.rows || []).map((t) => ({ ...t, acct: e }))),
          ]
        : null,
    // Look one song up in Gmail right now (when it has nothing playable), add what's found to the saved list
    gmailFind: async (words) => {
      if (!E || !q || !words) {
        return { added: 0, found: 0 };
      }
      q.rows = q.rows || [];
      const m = new Set(q.ids || []);
      const qs = `has:attachment (filename:mp3 OR filename:wav OR filename:m4a OR filename:aif OR filename:aiff OR filename:flac) ${words}`;
      const r = await v(`${o}/messages?q=${encodeURIComponent(qs)}&maxResults=50`);
      let added = 0;
      const found = (r.messages || []).length;
      for (const { id } of r.messages || []) {
        if (m.has(id)) {
          continue;   // already in the saved list
        }
        try {
          const a = await v(`${o}/messages/${id}?format=full&fields=${encodeURIComponent(O)}`);
          const before = q.rows.length;
          gmailRowsOf(q, a, "0");
          m.add(id);
          added += q.rows.length - before;
        } catch (e) {}
      }
      if (added) {
        q.ids = [...m];
        clearTimeout(B);
        B = setTimeout(() => window.MV.putIndexJSON("catalog.json", q).catch(() => {}), 500);
      }
      return { added, found };
    },
    gmailSince: async function (e) {
      if (E) {
        return (async function () {
          const e = await L(q, (e) => v(e), "", E.since);
          const t = Object.entries(q.inboxes || {}).flatMap(([e, t]) =>
            (t.rows || []).map((t) => ({
              ...t,
              acct: e,
            })),
          );
          return [...e, ...t];
        })();
      }
      const t = `has:attachment after:${e.replace(/-/g, "/")} (filename:mp3 OR filename:wav OR filename:m4a OR filename:aif OR filename:aiff OR filename:flac)`;
      const n = [];
      let a;
      for (let e = 0; e < 5; e++) {
        const e = await v(`${o}/messages?q=${encodeURIComponent(t)}&maxResults=100${a ? "&pageToken=" + a : ""}`);
        n.push(...(e.messages || []).map((e) => e.id));
        a = e.nextPageToken;
        if (!a) {
          break;
        }
      }
      const i = n.filter((e) => !R.has(e));
      for (let e = 0; e < i.length; e += 8) {
        await Promise.all(
          i.slice(e, e + 8).map(async (e) => {
            const t = await v(`${o}/messages/${e}?format=full&fields=${encodeURIComponent(O)}`);
            const n = (t.labelIds || []).includes("SENT");
            const a = C(t.payload)
              .filter((e) => /\.(mp3|wav|m4a|aif|aiff|flac)$/i.test(e.filename))
              .map((e) => ({
                name: e.filename,
                date: new Date(+t.internalDate).toISOString().slice(0, 16),
                tid: t.threadId,
                sent: n,
                size: +e.size || 0,
                who: j(t, n ? "to" : "from")
                  .replace(/.*<([^>]+)>.*/, "$1")
                  .split(",")[0]
                  .trim(),
                subject: j(t, "subject"),
                view: `https://mail.google.com/mail/u/0/#all/${t.threadId}`,
              }));
            R.set(e, a);
          }),
        );
      }
      return n.flatMap((e) => R.get(e) || []);
    },
    mailPeople: async function (e = 600) {
      const t = [];
      let n;
      for (let a = 0; a < 6 && t.length < e; a++) {
        const e = await v(
          `${o}/messages?q=${encodeURIComponent("in:sent")}&maxResults=100${n ? "&pageToken=" + n : ""}`,
        );
        t.push(...(e.messages || []).map((e) => e.id));
        n = e.nextPageToken;
        if (!n) {
          break;
        }
      }
      const a = [];
      const i = (e) => {
        const t = e.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>/);
        if (t) {
          return {
            name: t[1].trim(),
            email: t[2].trim(),
          };
        } else {
          return {
            name: "",
            email: e.trim(),
          };
        }
      };
      for (let e = 0; e < t.length; e += 10) {
        await Promise.all(
          t.slice(e, e + 10).map(async (e) => {
            try {
              const n = await v(
                `${o}/messages/${e}?format=metadata&metadataHeaders=To&metadataHeaders=Cc&fields=${encodeURIComponent("internalDate,payload/headers")}`,
              );
              const s = new Date(+n.internalDate).toISOString().slice(0, 16);
              for (const e of n.payload?.headers || []) {
                if (/^(to|cc)$/i.test(e.name)) {
                  t = e.value;
                  for (const n of String(t || "")
                    .split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
                    .map((e) => e.trim())
                    .filter(Boolean)) {
                    a.push({
                      ...i(n),
                      date: s,
                      w: 2,
                    });
                  }
                }
              }
            } catch (e) {}
            var t;
          }),
        );
      }
      return a;
    },
    notesDump: () => ee,
    driveQuota: async () => {
      const e = (await v(`${n}/about?fields=storageQuota`)).storageQuota || {};
      if (e.limit) {
        return {
          limit: +e.limit,
          usage: +e.usage,
        };
      } else {
        return null;
      }
    },
    putIndexJSON: async (t, o) => {
      const i = e.indexFolder;
      const s = JSON.stringify(o, null, 1);
      const r = await v(
        `${n}/files?q=${encodeURIComponent(`name = '${t}' and '${i}' in parents and trashed = false`)}&fields=files(id)`,
      );
      const c = r.files?.[0]?.id;
      if (c) {
        return v(`${a}/files/${c}?uploadType=media`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: s,
        });
      }
      const l = new FormData();
      l.append(
        "metadata",
        new Blob(
          [
            JSON.stringify({
              name: t,
              parents: [i],
            }),
          ],
          {
            type: "application/json",
          },
        ),
      );
      l.append(
        "file",
        new Blob([s], {
          type: "application/json",
        }),
      );
      return v(a + "/files?uploadType=multipart&fields=id", {
        method: "POST",
        body: l,
      });
    },
    macStatus: () =>
      fetch(i + "/status", {
        method: "POST",
        headers: {
          "X-Maj-Vault": "1",
        },
      }).then((e) => e.json()),
  };
  function ye() {
    if (document.getElementById("mvrec")) {
      return;
    }
    const e = Object.assign(document.createElement("button"), {
      id: "mvrec",
      type: "button",
      textContent: u() && p ? "Tap to refresh from Google" : "Reconnect Google",
    });
    e.onclick = () =>
      y("")
        .then(() => e.remove())
        .catch(() => {});
    document.body.append(e);
  }
  function we(e) {
    const t = document.getElementById("mvinbn");
    if (t) {
      t.textContent =
        e?.message ||
        e?.error_description ||
        (e?.type === "popup_closed" ? "Sign-in was closed." : "That didn’t work. Try again.");
    }
  }
  function ve() {
    let t = document.getElementById("mvset");
    if (!t) {
      t = document.createElement("dialog");
      t.id = "mvset";
      t.innerHTML =
        '<div class="dlg"><h2>Settings</h2>\n        <div class="row"><b>Google</b><span class="note" id="mvsetg"></span><div class="nrow"><button class="btn" type="button" id="mvswitch">Switch account</button><button class="btn" type="button" id="mvout">Sign out</button></div></div>\n        <div class="row" id="mvkeyrow"><b>Claude API key</b><span class="note">For Ask the Vault, smart notes and auto-tags. Stays on this device only.</span><input id="mvkey" type="password" autocomplete="off" placeholder="sk-ant-…"></div>\n        <div class="row" id="mvinbrow" hidden><b>Your Gmail accounts</b><span class="note" id="mvinbn"></span><div class="nrow"><button class="btn" type="button" id="mvinbadd">Add another Gmail</button><button class="btn" type="button" id="mvinbscan">Check them for new songs</button></div></div>\n        <div class="row" id="mvprofrow" hidden><b>Your names</b><span class="note" id="mvprofn"></span><div class="nrow"><button class="btn" type="button" id="mvprofe">Change names</button></div></div>\n        <div class="row"><b>This device</b><span class="note">Trusted: the app opens straight to your songs and stays signed in. Turn off on shared or studio computers.</span><label class="ck"><input type="checkbox" id="mvtrust"> Keep me signed in on this device</label></div>\n        <div class="row"><b>Mac helper</b><span class="note" id="mvhelp">Checking…</span></div>\n        <div class="nrow"><button class="btn primary" type="button" id="mvsave">Save</button><button class="btn" type="button" id="mvclose">Close</button></div></div>';
      document.body.append(t);
      t.querySelector("#mvclose").onclick = () => t.close();
      t.querySelector("#mvsave").onclick = () => {
        r("mv-trust", t.querySelector("#mvtrust").checked ? "1" : "0");
        f();
        if (!u()) {
          r("mv-owner", null);
        }
        r("mv-anthropic-key", t.querySelector("#mvkey").value.trim() || null);
        t.close();
        location.reload();
      };
      t.querySelector("#mvswitch").onclick = () => y("select_account").then(() => location.reload());
      t.querySelector("#mvout").onclick = () => {
        try {
          google.accounts.oauth2.revoke(c, () => {});
        } catch (e) {}
        c = null;
        ["mv-email", "mv-tok", "mv-owner"].forEach((e) => r(e, null));
        location.reload();
      };
    }
    t.querySelector("#mvsetg").textContent = p ? "Signed in as " + p : "Signed in";
    t.querySelector("#mvtrust").checked = u();
    if (E) {
      t.querySelector("#mvinbrow").hidden = false;
      const e = () => {
        t.querySelector("#mvinbn").textContent =
          [p, ...(E.inboxes || [])].join(" · ") + ". Songs in every one of these are found and added to your Vault.";
      };
      e();
      t.querySelector("#mvinbadd").onclick = async (t) => {
        const n = t.target;
        n.disabled = true;
        n.textContent = "Opening Google…";
        try {
          const t = await G();
          e();
          window.dispatchEvent(new CustomEvent("mv-inboxes"));
          n.textContent = "Added " + t;
        } catch (e) {
          n.textContent = "Add another Gmail";
          we(e);
        }
        n.disabled = false;
      };
      t.querySelector("#mvinbscan").onclick = async (e) => {
        const t = e.target;
        t.disabled = true;
        t.textContent = "Checking…";
        try {
          await N();
          window.dispatchEvent(new CustomEvent("mv-inboxes"));
          t.textContent = "Up to date";
        } catch (e) {
          t.textContent = "Check them for new songs";
          we(e);
        }
        t.disabled = false;
      };
    }
    if (E) {
      t.querySelector("#mvprofrow").hidden = false;
      t.querySelector("#mvprofn").textContent =
        "Counts as you: " + E.aliases.join(", ") + (E.exclude.length ? " · never: " + E.exclude.join(", ") : "");
      t.querySelector("#mvprofe").onclick = () => {
        t.close();
        window.MV_editProfile();
      };
    }
    t.querySelector("#mvkey").value = s("mv-anthropic-key") || "";
    if (e.product || E) {
      t.querySelector("#mvkeyrow").hidden = true;
    }
    fetch(i + "/ping", {
      method: "POST",
      headers: {
        "X-Maj-Vault": "1",
      },
    })
      .then((e) => e.json())
      .then((e) => {
        t.querySelector("#mvhelp").textContent =
          `Running on this Mac (${e.version || "ok"}). Show in Finder and Open project are on.`;
      })
      .catch(() => {
        t.querySelector("#mvhelp").textContent = /Android|iPhone/i.test(navigator.userAgent)
          ? "Finder actions are Mac-only."
          : "Not running on this computer. Run the Maj Vault installer on your Mac.";
      });
    t.showModal();
  }
  document.head.append(
    Object.assign(document.createElement("style"), {
      textContent:
        '\n  #mvgate{position:fixed;inset:0;z-index:50;display:grid;place-items:center;padding:24px;background:radial-gradient(800px 400px at 20% -10%,#2a1f4d,transparent 60%),#0a0812;color:#ece8f8;font:15px/1.5 "Geist",system-ui,sans-serif}\n  #mvgate .card{max-width:380px;width:100%;display:grid;gap:16px;text-align:center}\n  #mvgate .mk{width:64px;height:64px;margin:0 auto;border-radius:18px;background:conic-gradient(from 210deg,#a47cff,#d48bff,#a47cff);box-shadow:0 0 40px rgb(164 124 255/.45);display:grid;place-items:center;font:700 26px "Unbounded",system-ui;color:#120a24}\n  #mvgate h1{font:700 26px "Unbounded",system-ui;margin:0;display:block;text-align:center}\n  #mvgate p{margin:0;color:#9a91b6}\n  #mvgate button{font:600 15px "Geist",system-ui;padding:13px 18px;border-radius:12px;border:0;cursor:pointer;background:linear-gradient(135deg,#a47cff,#d48bff);color:#120a24}\n  #mvgate .err{color:#ff6b8a;min-height:1.5em}\n  #mvgate .pv{font-size:13px;line-height:1.5;text-align:left;color:#c9c1e3;background:#14101f;border:1px solid #2c2442;border-radius:12px;padding:10px 12px}#mvgate .pv b{color:#ece8f8}\n  #mvgate .lg{font-size:13px}#mvgate .lg a{color:#c7b6ff}\n  #mvrec{position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:40;font:600 13px "Geist",system-ui;padding:8px 14px;border-radius:999px;border:0;background:#a47cff;color:#120a24;box-shadow:0 8px 24px -8px rgb(164 124 255/.6);cursor:pointer}\n  #mvset .row{display:grid;gap:6px;margin:12px 0}\n  #mvgate .pf{display:grid;gap:12px;text-align:left}\n  #mvgate .pf label{display:grid;gap:5px;font-weight:600;font-size:14px}\n  #mvgate .pf small{font-weight:400;color:#9a91b6}\n  #mvgate .pf input{font:15px "Geist",system-ui;padding:11px 12px;border-radius:10px;border:1px solid #2c2442;background:#14101f;color:#ece8f8}\n  #mvscan{position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:40;font:600 13px "Geist",system-ui;padding:8px 14px;border-radius:999px;background:#1c1530;color:#ece8f8;border:1px solid #a47cff;box-shadow:0 8px 24px -8px rgb(164 124 255/.6)}\n  #mvset input{font:14px var(--mono,monospace);padding:10px;border-radius:10px;border:1px solid var(--line);background:var(--panel2);color:var(--fg)}',
    }),
  );
  const be = (e) =>
    new Promise((t) => {
      try {
        const n = indexedDB.open("majvault", 1);
        n.onupgradeneeded = () => {
          n.result.createObjectStore("audio");
          n.result.createObjectStore("meta");
        };
        n.onsuccess = () => {
          try {
            const a = n.result.transaction("meta", "readonly").objectStore("meta").get(e);
            a.onsuccess = () => t(a.result || null);
            a.onerror = () => t(null);
          } catch (e) {
            t(null);
          }
        };
        n.onerror = () => t(null);
      } catch (e) {
        t(null);
      }
    });
  async function xe() {
    const t = document.createElement("div");
    t.id = "mvgate";
    t.innerHTML = `<div class="card"><div class="mk">${e.mode === "clients" ? "C" : "V"}</div><h1>${e.appName || "Vault"}</h1><p>${e.mode === "clients" ? "Every client and artist you’ve sent songs to, every version, from your Gmail, Drive and session folders. Private to you." : "Every song you made, every version, from your Gmail, Drive and studio drives. Private to your Google account."}</p><button type="button" id="mvsign">Sign in with Google</button>${e.product ? "" : '<div class="pv"><b>Private to you.</b> Google’s sign-in may show the name “Maj Vault”: that’s only the app’s name for now. Your songs, emails and files stay in your own Google account. Nobody else can see them, including the person who made the app. You can remove access any time at myaccount.google.com/permissions.</div>'}<div class="err" id="mverr" role="alert"></div>${e.product ? '<p class="lg"><a href="../">About</a> · <a href="../privacy.html">Privacy</a> · <a href="../terms.html">Terms</a></p>' : ""}</div>`;
    document.body.append(t);
    const a = async (a) => {
      t.querySelector("#mverr").textContent = "";
      t.querySelector("#mvsign").textContent = "Opening Google…";
      try {
        await y(a);
        const o = await v("https://www.googleapis.com/oauth2/v3/userinfo").catch(() => ({}));
        if (o.email) {
          p = o.email;
          r("mv-email", p);
        }
        const i = p
          ? [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(p.toLowerCase())))]
              .map((e) => e.toString(16).padStart(2, "0"))
              .join("")
          : "";
        window.MV_EMAIL = p;
        t.querySelector("#mvsign").textContent = "Loading your songs…";
        if (e.mode === "clients") {
          if (!e.ownerHash || i !== e.ownerHash) {
            throw {
              message: "Maj Clients is private to its owner. Sign in with that Google account.",
            };
          }
          window.__VAULT__ = await (async function (t) {
            const a = e.indexFolder;
            let o = await J("clients-profile.json").catch(() => null);
            if (!o || !o.vault) {
              t.querySelector(".card").innerHTML =
                '<div class="mk">C</div><h1>Setting up Maj Clients</h1><p>Making a private “Maj Clients” folder in your Google Drive…</p>';
              const e = await F("Maj Clients");
              o = {
                vault: {
                  root: e,
                  index: await F("_index", e),
                },
                since: "2015-01-01",
                created: new Date().toISOString(),
              };
              await H("clients-profile.json", o);
            }
            if (!o.vault.songs) {
              // Studio versions saved from Maj Clients go here, one folder per song (made once)
              o.vault.songs = await F("Songs", o.vault.root);
              await H("clients-profile.json", o);
            }
            E = {
              clients: true,
              since: o.since || "2015-01-01",
              inboxes: [],
            };
            window.MV_CLIENTS = true;
            e.indexFolder = o.vault.index;
            const i = await v(
              `${n}/files?q=${encodeURIComponent(`name = 'catalog.json' and '${o.vault.index}' in parents and trashed = false`)}&fields=files(id)`,
            ).catch(() => ({}));
            q = {
              rows: [],
              ids: [],
              swept: "",
            };
            if (i.files?.[0]) {
              try {
                q = Object.assign(q, await (await v(`${n}/files/${i.files[0].id}?alt=media`, {}, true)).json());
              } catch (e) {}
            }
            const s = [];
            try {
              let e;
              for (let t = 0; t < 10; t++) {
                const t = await v(
                  `${n}/files?q=${encodeURIComponent("mimeType contains 'audio/' and trashed = false")}&fields=nextPageToken,files(id,name,createdTime,modifiedTime,ownedByMe)&pageSize=1000${e ? "&pageToken=" + e : ""}`,
                );
                for (const e of t.files || []) {
                  s.push([
                    "artist",
                    e.name.replace(/\.[^.]+$/, ""),
                    [
                      [
                        "D",
                        e.name,
                        (e.createdTime || "").slice(0, 16),
                        e.id,
                        "",
                        "",
                        "",
                        e.ownedByMe ? "owned" : "",
                        "",
                      ],
                    ],
                  ]);
                }
                e = t.nextPageToken;
                if (!e) {
                  break;
                }
              }
            } catch (e) {}
            return {
              h: s,
              x: [],
              vault: {
                root: o.vault.root,
                index: a,
                own: o.vault.index,
                songs: o.vault.songs,
              },
              scan: {},
              lyrgz: "",
              swept: q.swept || E.since,
              groups: [],
            };
          })(t);
          if (u()) {
            r("mv-owner", "1");
          }
        } else {
          window.__VAULT__ =
            e.ownerHash && i === e.ownerHash
              ? await (async function () {
                  const t = e.indexFolder;
                  const a = await v(
                    `${n}/files?q=${encodeURIComponent(`name = 'vault-key.txt' and '${t}' in parents and trashed = false`)}&fields=files(id)&orderBy=modifiedTime desc`,
                  );
                  const o = a.files?.[0];
                  if (!o) {
                    throw {
                      message: "Your Vault key isn’t in Drive (Maj Vault/_index/vault-key.txt).",
                    };
                  }
                  const i = (await (await v(`${n}/files/${o.id}?alt=media`, {}, true)).text()).trim();
                  const s = await crypto.subtle.importKey(
                    "raw",
                    Uint8Array.from(atob(i), (e) => e.charCodeAt(0)),
                    "AES-GCM",
                    false,
                    ["decrypt"],
                  );
                  const r = new Uint8Array(
                    await (
                      await fetch("vault.bin", {
                        cache: "no-cache",
                      })
                    ).arrayBuffer(),
                  );
                  const c = await crypto.subtle.decrypt(
                    {
                      name: "AES-GCM",
                      iv: r.slice(0, 12),
                      additionalData: new TextEncoder().encode("maj-vault-1"),
                    },
                    s,
                    r.slice(12),
                  );
                  const l = await new Response(
                    new Blob([c]).stream().pipeThrough(new DecompressionStream("gzip")),
                  ).text();
                  return JSON.parse(l);
                })()
              : await (async function (t) {
                  let a = await J("vault-profile.json").catch(() => null);
                  if (!a || !a.vault) {
                    a = await Y(t, a);
                    t.querySelector(".card").innerHTML =
                      `<div class="mk">V</div><h1>Building your Vault</h1><p>Making a private “${a.artist} Vault” folder in your Google Drive…</p>`;
                    const e = await F(`${a.artist} Vault`);
                    const [n, o, i, s, r] = await Promise.all(
                      ["Songs", "Mix Credits", "Needs a look", "From Gmail", "_index"].map((t) => F(t, e)),
                    );
                    a.vault = {
                      root: e,
                      songs: n,
                      mix: o,
                      review: i,
                      gmail: s,
                      index: r,
                    };
                    await H("vault-profile.json", a);
                  }
                  E = a;
                  window.MV_PROFILE = a;
                  e.indexFolder = a.vault.index;
                  const o = await v(
                    `${n}/files?q=${encodeURIComponent(`name = 'catalog.json' and '${a.vault.index}' in parents and trashed = false`)}&fields=files(id)`,
                  ).catch(() => ({}));
                  q = {
                    rows: [],
                    ids: [],
                    swept: "",
                  };
                  if (o.files?.[0]) {
                    try {
                      q = Object.assign(q, await (await v(`${n}/files/${o.files[0].id}?alt=media`, {}, true)).json());
                    } catch (e) {}
                  }
                  const i = (a.others || []).filter(
                    (e) => !(a.inboxes || []).includes(e) && e !== (p || "").toLowerCase(),
                  );
                  if (i.length) {
                    await new Promise((e) => {
                      const n = t.querySelector(".card");
                      n.innerHTML = `<div class="mk">V</div><h1>Connect your other Gmail</h1><p>Sign in to each one once. Only file names, dates and the audio are read.</p><div class="pf" id="mvinb">${i.map((e) => `<button type="button" data-inb="${e.replace(/"/g, "&quot;")}">Connect ${e.replace(/</g, "&lt;")}</button>`).join("")}<button type="button" id="mvinbdone" style="background:transparent;color:#ece8f8;border:1px solid #2c2442">Done</button><div class="err" id="mvinberr"></div></div>`;
                      n.querySelector("#mvinbdone").onclick = e;
                      n.querySelectorAll("[data-inb]").forEach(
                        (e) =>
                          (e.onclick = async () => {
                            e.disabled = true;
                            e.textContent = "Reading " + e.dataset.inb + "…";
                            try {
                              await G(e.dataset.inb);
                              e.textContent = "✓ " + e.dataset.inb;
                            } catch (t) {
                              e.disabled = false;
                              e.textContent = "Connect " + e.dataset.inb;
                              n.querySelector("#mvinberr").textContent =
                                t?.message ||
                                (t?.type === "popup_closed" ? "Sign-in was closed." : "Couldn’t connect that one.");
                            }
                          }),
                      );
                    });
                  }
                  const s = [];
                  try {
                    let e;
                    for (let t = 0; t < 10; t++) {
                      const t = await v(
                        `${n}/files?q=${encodeURIComponent("mimeType contains 'audio/' and trashed = false")}&fields=nextPageToken,files(id,name,createdTime,modifiedTime,ownedByMe)&pageSize=1000${e ? "&pageToken=" + e : ""}`,
                      );
                      for (const e of t.files || []) {
                        s.push([
                          "artist",
                          e.name.replace(/\.[^.]+$/, ""),
                          [
                            [
                              "D",
                              e.name,
                              (e.createdTime || "").slice(0, 10),
                              e.id,
                              "",
                              "",
                              "",
                              e.ownedByMe ? "owned" : "",
                              "",
                            ],
                          ],
                        ]);
                      }
                      e = t.nextPageToken;
                      if (!e) {
                        break;
                      }
                    }
                  } catch (e) {}
                  return {
                    h: s,
                    x: [],
                    vault: a.vault,
                    scan: {},
                    lyrgz: "",
                    swept: q.swept || a.since,
                    groups: [],
                  };
                })(t);
        }
        if (e.ownerHash && i === e.ownerHash && u()) {
          r("mv-owner", "1");
        }
        t.remove();
        Se();
      } catch (e) {
        t.querySelector("#mvsign").textContent = "Sign in with Google";
        t.querySelector("#mverr").textContent =
          (navigator.onLine && e?.code !== "network") || !t.querySelector("#mvoffline")
            ? e?.message ||
              e?.error_description ||
              (e?.type === "popup_closed" ? "Sign-in was closed." : "Sign-in didn’t finish. Try again.")
            : "No connection. Tap “Open offline” to use the copy on this device.";
      }
    };
    t.querySelector("#mvsign").onclick = () => a(p ? "" : "consent");
    if (u() && p && s("mv-owner") === "1" && navigator.onLine) {
      be((e.mode === "clients" ? "mc-" : "") + "offline-snapshot").then(async (e) => {
        if (e && document.getElementById("mvgate")) {
          try {
            const n = JSON.parse(await new Response(e.stream().pipeThrough(new DecompressionStream("gzip"))).text());
            if (!n.D || (n.email && n.email !== p)) {
              if (c) {
                a("");
              }
              return;
            }
            window.MV_WARM = n;
            window.__VAULT__ = n.D;
            window.MV_EMAIL = p;
            if (n.notesDocs) {
              ee = n.notesDocs;
            }
            t.remove();
            Se();
            if (!c) {
              ye();
            }
          } catch (e) {
            if (c) {
              a("");
            }
          }
        } else if (c && document.getElementById("mvgate")) {
          a("");
        }
      });
    } else if (c && p && navigator.onLine) {
      a("");
    }
    be((e.mode === "clients" ? "mc-" : "") + "offline-at").then((n) => {
      if (!n) {
        return;
      }
      const a = Object.assign(document.createElement("button"), {
        type: "button",
        id: "mvoffline",
        textContent: `Open offline · as of ${new Date(n.at).toLocaleString([], {
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        })}`,
      });
      a.style.cssText = "background:transparent;color:#ece8f8;border:1px solid #2c2442;margin-top:8px";
      a.onclick = () =>
        (async function (t) {
          const n = await be((e.mode === "clients" ? "mc-" : "") + "offline-snapshot");
          if (!n) {
            throw {
              message: "No copy saved on this device yet. Sign in once while online.",
            };
          }
          const a = JSON.parse(await new Response(n.stream().pipeThrough(new DecompressionStream("gzip"))).text());
          window.MV_OFFLINE = a;
          window.__VAULT__ = a.D;
          p = a.email || p;
          window.MV_EMAIL = p;
          if (a.notesDocs) {
            ee = a.notesDocs;
          }
          t.remove();
          Se();
        })(t).catch((e) => {
          t.querySelector("#mverr").textContent = e?.message || "Couldn’t open the saved copy.";
        });
      t.querySelector("#mvsign").after(a);
      if (!navigator.onLine) {
        a.click();
      }
    });
  }
  let $e = false;
  function Se() {
    if ($e) {
      return;
    }
    $e = true;
    // The main app (app.js) only loads after sign-in. The page names the file in <script id="app-main" data-src>.
    const e = document.getElementById("app-main");
    const t = document.createElement("script");
    if (e.dataset.src) {
      t.src = e.dataset.src;
    } else {
      t.textContent = e.textContent;
    }
    document.body.append(t);
    const n = document.querySelector("header .status");
    if (n) {
      const e = Object.assign(document.createElement("button"), {
        className: "kbd",
        type: "button",
        textContent: "Settings",
      });
      e.onclick = ve;
      n.append(e);
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", xe);
  } else {
    xe();
  }
})();
