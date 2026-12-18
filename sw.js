/* Anwar-e-Ishaq Academy — service worker (v13).
   Same cache-first (stale-while-revalidate) navigation fix as v12, so the
   installed app opens INSTANTLY even on a slow connection; the network
   refreshes the cache in the background. Cache bumped to aei-v14 so the
   v13 page (with the Netlify-badge hide) replaces the old cache on activate.
   Same-origin files only; Firebase, fonts and other external requests go
   straight to the network. */
var CACHE = "aei-v14";
var SHELL = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(SHELL); }).catch(function(){}).then(function(){ return self.skipWaiting(); }));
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
  if (req.mode === "navigate") {
    e.respondWith(
      caches.match("./index.html").then(function(cached){
        refreshInBackground(req);
        if (cached) return cached;
        return fetch(req).then(function(res){
          if(res && res.ok){ var copy = res.clone(); caches.open(CACHE).then(function(c){ c.put(req, copy); }); }
          return res;
        }).catch(function(){ return caches.match("/"); });
      })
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
