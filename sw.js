/* Anwar-e-Ishaq Academy — service worker (v13).
   Same cache-first (stale-while-revalidate) navigation fix as v12, so the
   installed app opens INSTANTLY even on a slow connection; the network
   refreshes the cache in the background. Cache bumped to aei-v21: navigation is network-first (cache is only an
   offline fallback) so an installed app can never keep showing a stale
   page with old "link baqi hai" badges after a fix goes live.
   Same-origin files only; Firebase, fonts and other external requests go
   straight to the network. */
var CACHE = "aei-v21";
var SHELL = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return c.addAll(SHELL.map(function(u){ return new Request(u,{cache:"reload"}); }));
  }).catch(function(){}).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(keys){ return Promise.all(keys.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); })); }).then(function(){ return self.clients.claim(); }));
});
function refreshInBackground(req){
  fetch(req).then(function(res){
    if(res && res.ok){ var copy = res.clone(); caches.open(CACHE).then(function(c){ c.put(req, copy); }); }
  }).catch(function(){});
}
self.addEventListener("fetch", function(e){
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith("/student-config.json")) return; /* hamesha fresh config, cache nahi */
  if (req.mode === "navigate") {
    /* Network-first: fix live hote hi installed app ko naya page mile.
       Cache sirf offline fallback hai. */
    e.respondWith(
      fetch(req).then(function(res){
        if(res && res.ok){ var copy = res.clone(); caches.open(CACHE).then(function(c){ c.put("./index.html", copy); }); }
        return res;
      }).catch(function(){ return caches.match("./index.html"); })
    );
    return;
  }
  e.respondWith(
    caches.match(req).then(function(cached){
      refreshInBackground(req);
      return cached || fetch(req).then(function(res){
        if(res && res.ok){ var copy = res.clone(); caches.open(CACHE).then(function(c){ c.put(req, copy); }); }
        return res;
      });
    })
  );
});
