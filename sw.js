/*
 * Maj Vault service worker. Copyright (c) 2026 Adil Majarali. All rights reserved.
 * Streams Drive audio with seeking (adds your sign-in) and keeps the app shell for instant, offline opening.
 */
const SHELL = "mv-shell-538862ad04",
  FILES = [
    "./",
    "index.html",
    "app.js",
    "app.css",
    "platform.js",
    "modules/group.js",
    "modules/crm.js",
    "modules/live.js",
    "modules/np.js",
    "modules/comments.js",
    "modules/tidy.js",
    "modules/npui.js",
  "modules/sheet.js",
    "modules/meters.js",
    "modules/trim.js",
    "config.js",
    "manifest.webmanifest",
    "icon-192.png",
    "icon-512.png",
    "vault.bin",
  ];
let token = null,
  exp = 0;
async function getToken() {
  if (token && Date.now() < exp) return token;
  const e = await self.clients.matchAll({ type: "window" });
  for (const t of e) {
    const e = await new Promise((e) => {
      const n = new MessageChannel();
      (n.port1.onmessage = (t) => e(t.data?.token || null)),
        t.postMessage({ type: "need-token" }, [n.port2]),
        setTimeout(() => e(null), 4e3);
    });
    if (e) return (token = e), (exp = Date.now() + 3e6), e;
  }
  return null;
}
async function stream(e, t, n) {
  const a = await getToken();
  if (!a) return new Response("Sign in again", { status: 401 });
  const s = { Authorization: "Bearer " + a },
    o = e.headers.get("range");
  o && (s.Range = o);
  const i = await fetch(`https://www.googleapis.com/drive/v3/files/${t}?alt=media`, { headers: s });
  if (!n) return i;
  const r = new Headers(i.headers);
  return (
    r.set("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(n)}`),
    new Response(i.body, { status: i.status, headers: r })
  );
}
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(SHELL)
      .then((e) => e.addAll(FILES))
      .then(() => self.skipWaiting()),
  );
}),
  self.addEventListener("activate", (e) => {
    e.waitUntil(
      caches
        .keys()
        .then((e) =>
          Promise.all(e.filter((e) => e.startsWith("mv-shell-") && e !== SHELL).map((e) => caches.delete(e))),
        )
        .then(() => self.clients.claim()),
    );
  }),
  self.addEventListener("message", (e) => {
    "token" === e.data?.type && ((token = e.data.token), (exp = e.data.exp || 0));
  }),
  self.addEventListener("fetch", (e) => {
    const t = new URL(e.request.url);
    if (t.origin === location.origin) {
      if ("POST" === e.request.method && /\/share$/.test(t.pathname))
        return void e.respondWith(
          (async () => {
            const t = await e.request.formData(),
              n = await caches.open("mv-share");
            for (const e of t.getAll("audio"))
              e &&
                e.size &&
                (await n.put(
                  `share/${Date.now()}-${Math.random()}`,
                  new Response(e, {
                    headers: {
                      "content-type": e.type || "audio/mpeg",
                      "x-name": encodeURIComponent(e.name || "shared.m4a"),
                    },
                  }),
                ));
            return Response.redirect("./?shared=1", 303);
          })(),
        );
      const n = t.pathname.match(/\/stream\/drive\/([^/]+)$/);
      if (n) return void e.respondWith(stream(e.request, n[1], t.searchParams.get("dl")));
      "GET" === e.request.method &&
        e.respondWith(
          fetch(e.request, { cache: "no-cache" })
            .then((t) => {
              if (t.ok) {
                const n = t.clone();
                caches.open(SHELL).then((t) => t.put(e.request, n));
              }
              return t;
            })
            .catch(() => caches.match(e.request, { ignoreSearch: !0 }).then((e) => e || caches.match("index.html"))),
        );
    }
  });
