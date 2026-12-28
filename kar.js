// Kar yağışı efekti. index.html içindeki </body> etiketinden önce yüklenir.
(function () {
  var YOGUNLUK = 1;
  var HIZ = 1;
  var RENK = "255, 255, 255";

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText =
    "position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:3";
  document.body.appendChild(canvas);
  var ctx = canvas.getContext("2d");
  var w, h, taneler = [], onceki = 0;

  function yeniTane(y) {
    var r = Math.random() * 2.5 + 1;
    return {
      x: Math.random() * w,
      y: y,
      r: r,
      hiz: 15 + r * 14,
      faz: Math.random() * Math.PI * 2,
      saydam: Math.random() * 0.5 + 0.4
    };
  }

  function boyutlandir() {
    var oran = window.devicePixelRatio || 1;
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * oran;
    canvas.height = h * oran;
    ctx.setTransform(oran, 0, 0, oran, 0, 0);
    var adet = Math.round((w * h / 12000) * YOGUNLUK);
    taneler = [];
    for (var i = 0; i < adet; i++) taneler.push(yeniTane(Math.random() * h));
  }

  function ciz(zaman) {
    var dt = Math.min((zaman - onceki) / 1000, 0.05);
    onceki = zaman;
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < taneler.length; i++) {
      var t = taneler[i];
      t.y += t.hiz * HIZ * dt;
      t.x += Math.sin(zaman / 1000 + t.faz) * 12 * dt;
      if (t.y > h + t.r) taneler[i] = t = yeniTane(-t.r);
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(" + RENK + "," + t.saydam + ")";
      ctx.fill();
    }
    requestAnimationFrame(ciz);
  }

  window.addEventListener("resize", boyutlandir);
  boyutlandir();
  requestAnimationFrame(ciz);
})();
