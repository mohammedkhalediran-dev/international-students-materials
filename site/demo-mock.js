(function () {
  var me = +new URLSearchParams(location.search).get("me") || 1, real = window.fetch;
  try { localStorage.setItem("ms.guest", "1"); localStorage.setItem("ms.authed", "1"); localStorage.setItem("ms.tour", "done"); } catch (e) {}
  if (navigator.serviceWorker) navigator.serviceWorker.register = function () { return Promise.reject(new Error("demo")); };
  window.fetch = function (url, o) {
    var u = new URL(typeof url === "string" ? url : url.url, location.href), i = u.pathname.indexOf("/api/");
    if (i < 0) return real.apply(this, arguments);
    var r = parent.server(me, u.pathname.slice(i + 5), u.searchParams, (o && o.method) || "GET", o && o.body ? JSON.parse(o.body) : null);
    return new Promise(function (ok) { setTimeout(function () { ok(new Response(JSON.stringify(r[1]), { status: r[0], headers: { "content-type": "application/json" } })); }, r[2] || 50); });
  };
  window.__errors = []; window.addEventListener("error", function (e) { parent.S.log.push("ERR " + me + " " + e.message); });
  window.addEventListener("unhandledrejection", function (e) { parent.S.log.push("REJ " + me + " " + (e.reason && e.reason.message)); });
  // كاميرا وميكروفون وهميان
  if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = function (c) {
    var ac = new AudioContext(), o = ac.createOscillator(), d = ac.createMediaStreamDestination(), g = ac.createGain(); g.gain.value = 0.001; o.connect(g); g.connect(d); o.start();
    var tracks = d.stream.getAudioTracks();
    if (c.video) { var cv = document.createElement("canvas"); cv.width = 480; cv.height = 640; var x = cv.getContext("2d"); setInterval(function () { x.fillStyle = me === 1 ? "#168C8C" : "#8c5a16"; x.fillRect(0, 0, 480, 640); x.fillStyle = "#fff"; x.font = "48px sans-serif"; x.fillText("camera " + me, 120, 300); x.fillText(String(Date.now() % 10000), 180, 380); }, 100); tracks = tracks.concat(cv.captureStream(10).getVideoTracks()); }
    return Promise.resolve(new MediaStream(tracks));
  };
})();
