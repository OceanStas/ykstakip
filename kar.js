// İnce kar: kutuların üstünde ve altta birikir, sürükleyince kar topu olur
(function () {
  // AYARLAR
  var KUTULAR = ".card, .winter-head"; // üstünde kar birikecek kutular
  var KALINLIK = 7;       // kutulardaki en fazla kar (piksel)
  var ZEMIN = 10;         // alttaki en fazla kar (piksel)
  var BIRIKME = 0.8;      // birikme hızı
  var RENK = "#ececec";   // kar rengi
  var UCMA_HIZI = 900;    // top bundan hızlıysa kutudan düşer

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var ADIM = 6;
  var TABAN = window.innerWidth < 600 ? 70 : 0; // telefonda alttaki menü payı
  var canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText =
    "position:fixed;top:0;left:0;pointer-events:none;z-index:9999";
  document.body.appendChild(canvas);
  var ctx = canvas.getContext("2d");
  var w, h, taneler = [], kutular = [], toplar = [];
  var zemin = { el: null, kar: [] }, kayitlar = new WeakMap();
  var onceki = 0, sonTarama = -1000, sonX = 0, liste = [zemin], sonKontrol = -1000, kontrol = true;
  var TELEFON = window.innerWidth < 600;

  function yeniTane(y) {
    return { x: Math.random() * w, y: y, r: Math.random() * 1.3 + 0.7,
             hiz: Math.random() * 25 + 18, faz: Math.random() * 7,
             saydam: Math.random() * 0.35 + 0.25 };
  }

  function boyutlandir() {
    var oran = Math.min(window.devicePixelRatio || 1, TELEFON ? 1.5 : 2);
    var genislik = document.documentElement.clientWidth;
    h = window.innerHeight;
    canvas.width = genislik * oran;
    canvas.height = h * oran;
    canvas.style.width = genislik + "px";
    canvas.style.height = h + "px";
    ctx.setTransform(oran, 0, 0, oran, 0, 0);
    if (genislik !== w) {
      w = genislik;
      taneler = [];
      var adet = Math.round(w * h / (TELEFON ? 22000 : 14000));
      for (var i = 0; i < adet; i++) taneler.push(yeniTane(Math.random() * h));
    }
  }

  // Her yüzeyin ekrandaki yerini günceller
  function olc(y) {
    if (!y.el) {
      y.x = 0; y.gen = w; y.ust = h - TABAN; y.gorunur = true;
    } else {
      var k = y.el.getBoundingClientRect();
      y.x = k.left + 8; y.gen = k.width - 16; y.ust = k.top;
      y.gorunur = y.gen > 40 && k.top > 0 && k.top < h - TABAN;
      if (y.gorunur && kontrol) { // menü gibi bir şeyin altında kaldıysa çizme
        var ustteki = document.elementFromPoint(k.left + k.width / 2, k.top + 3);
        y.ortulu = !!ustteki && !y.el.contains(ustteki);
      }
      y.gorunur = y.gorunur && !y.ortulu;
    }
    var n = Math.max(1, Math.ceil(y.gen / ADIM));
    while (y.kar.length < n) y.kar.push(0);
    y.kar.length = n;
  }

  function tara() {
    kutular = Array.prototype.map.call(document.querySelectorAll(KUTULAR), function (el) {
      if (!kayitlar.has(el)) kayitlar.set(el, { el: el, kar: [] });
      return kayitlar.get(el);
    });
  }

  function yuzeyler() { return kutular.concat(zemin); }
  function sinir(y) { return y.el ? KALINLIK : ZEMIN; }

  function biriktir(y, x, miktar) {
    var i = Math.floor((x - y.x) / ADIM);
    for (var d = -2; d <= 2; d++) {
      var j = i + d;
      if (j >= 0 && j < y.kar.length)
        y.kar[j] = Math.min(sinir(y), y.kar[j] + miktar / (1 + Math.abs(d)));
    }
  }

  function yuzeyCiz(y) {
    if (!y.gorunur) return;
    var n = y.kar.length, i = 0;
    ctx.fillStyle = RENK;
    while (i < n) {
      if (y.kar[i] < 0.5) { i++; continue; }
      var j = i;
      while (j < n && y.kar[j] >= 0.5) j++;
      ctx.beginPath();
      ctx.moveTo(y.x + i * ADIM - 4, y.ust + 2);
      for (var k = i; k < j; k++) {
        var yanlar = ((y.kar[k - 1] || 0) + y.kar[k] * 2 + (y.kar[k + 1] || 0)) / 4;
        var px = y.x + (k + 0.5) * ADIM, py = y.ust - yanlar;
        ctx.quadraticCurveTo(px - ADIM / 2, py, px, py);
      }
      var son = Math.min(y.x + y.gen, y.x + j * ADIM);
      ctx.quadraticCurveTo(son + 4, y.ust - y.kar[j - 1], son + 4, y.ust + 2);
      if (!y.el) { ctx.lineTo(son + 4, h); ctx.lineTo(y.x + i * ADIM - 4, h); }
      ctx.fill();
      i = j;
    }
  }

  function yakalaYuzey(x, py) {
    return yuzeyler().filter(function (y) {
      var i = Math.floor((x - y.x) / ADIM);
      return y.gorunur && y.kar.slice(Math.max(0, i - 5), Math.max(0, i + 6)).some(function (v) { return v > 1; }) && py > y.ust - 22 && py < y.ust + 10;
    })[0];
  }

  var sonZaman = 0;

  // İmleç ya da parmak geçince topu hızıyla iter (tıklamak gerekmez)
  function it(x, py) {
    var simdi = performance.now(), gecen = (simdi - sonZaman) / 1000;
    var hiz = gecen > 0 && gecen < 0.1 ? (x - sonX) / Math.max(gecen, 0.008) : 0;
    var oncekiX = gecen < 0.1 ? sonX : x;
    sonX = x; sonZaman = simdi;
    hiz = Math.max(-1600, Math.min(1600, hiz));
    var top = toplar.filter(function (t) {
      return !t.dusuyor && t.yuzey.gorunur &&
        t.yuzey.x + t.dx > Math.min(oncekiX, x) - t.r - 14 &&
        t.yuzey.x + t.dx < Math.max(oncekiX, x) + t.r + 14 &&
        Math.abs(t.yuzey.ust - t.r - py) < t.r + 26;
    })[0];
    if (!top) {
      if (Math.abs(hiz) < 40) return false;
      var y = yakalaYuzey(x, py);
      if (!y) return false;
      top = { yuzey: y, dx: x - y.x + (hiz > 0 ? 8 : -8), hacim: 0, r: 3 };
      toplar.push(top);
      if (toplar.length > 6) toplar.shift();
    }
    // yavaş dokunuşta da top, imlecin ters yönüne doğru yuvarlanır
    if (Math.abs(hiz) < 150) hiz = (Math.abs(hiz) >= 40 ? hiz > 0 : top.yuzey.x + top.dx >= x) ? 150 : -150;
    top.vx = hiz * 0.8;
    return true;
  }

  function sil(top) { toplar.splice(toplar.indexOf(top), 1); }

  function hareket(top, dt) {
    var y = top.yuzey;
    // alttaki kardan yapılan toplar kısa sürede erir
    if (!y.el && !top.dusuyor) {
      top.omur = (top.omur || 0) + dt;
      if (top.omur > 1.5) { sil(top); return; }
    }
    if (top.dusuyor) {
      top.vy += 900 * dt;
      top.vx *= Math.exp(-1.5 * dt);
      top.px = Math.max(top.r, Math.min(w - top.r, top.px + top.vx * dt)); // ekranda kalır
      top.py += top.vy * dt;
      if (top.py >= zemin.ust - top.r) sil(top); // aşağı inince dağılır, birikmez
      return;
    }
    if (!top.vx) return;
    top.dx += top.vx * dt;
    var bas = Math.max(0, Math.floor((top.dx - top.r) / ADIM));
    var son = Math.min(y.kar.length, Math.ceil((top.dx + top.r) / ADIM));
    for (var i = bas; i < son; i++) { top.hacim += y.kar[i]; y.kar[i] = 0; }
    top.r = Math.min(24, 3 + Math.sqrt(top.hacim) * 0.9);
    top.vx *= Math.exp(-1.8 * dt); // sürtünme
    if (Math.abs(top.vx) < 6) top.vx = 0;
    var disarida = top.dx < 0 || top.dx > y.gen;
    if (!y.el) { if (disarida) { top.dx = Math.max(top.r, Math.min(y.gen - top.r, top.dx)); top.vx = 0; } }
    else if (disarida || Math.abs(top.vx) > UCMA_HIZI) {
      top.dusuyor = true;
      top.px = y.x + top.dx; top.py = y.ust - top.r;
      top.vy = Math.abs(top.vx) > UCMA_HIZI ? -160 : 0;
    }
  }

  window.addEventListener("mousemove", function (e) { it(e.clientX, e.clientY); });
  window.addEventListener("touchstart", function (e) {
    sonX = e.touches[0].clientX; sonZaman = performance.now();
  }, { passive: true });
  window.addEventListener("touchmove", function (e) {
    if (it(e.touches[0].clientX, e.touches[0].clientY)) e.preventDefault();
  }, { passive: false });
  window.addEventListener("resize", boyutlandir);

  function ciz(zaman) {
    // telefonda saniyede 30 kare yeterli
    if (TELEFON && zaman - onceki < 32) { requestAnimationFrame(ciz); return; }
    var dt = Math.min((zaman - onceki) / 1000, 0.05);
    onceki = zaman;
    if (zaman - sonTarama > 1000) { tara(); sonTarama = zaman; }
    liste = yuzeyler();
    kontrol = zaman - sonKontrol > 500;
    if (kontrol) sonKontrol = zaman;
    liste.forEach(olc);
    ctx.clearRect(0, 0, w, h);

    taneler.forEach(function (t, i) {
      var eskiY = t.y;
      t.y += t.hiz * dt;
      t.x += Math.sin(zaman / 1400 + t.faz) * 8 * dt;
      var konan = liste.filter(function (y) {
        return y.gorunur && t.x > y.x && t.x < y.x + y.gen && eskiY < y.ust && t.y >= y.ust;
      })[0];
      // tanelerin bir kısmı konar, gerisi yanından geçer
      if (konan && Math.random() < 0.6) { biriktir(konan, t.x, t.r * BIRIKME); taneler[i] = yeniTane(-3); return; }
      if (t.y > h) { taneler[i] = yeniTane(-3); return; }
      ctx.globalAlpha = t.saydam;
      ctx.fillStyle = RENK;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r, 0, 7);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    liste.forEach(yuzeyCiz);
    toplar.slice().forEach(function (top) {
      hareket(top, dt);
      var y = top.yuzey;
      if (!top.dusuyor && !y.gorunur) return;
      ctx.fillStyle = RENK;
      ctx.beginPath();
      if (top.dusuyor) ctx.arc(top.px, top.py, top.r, 0, 7);
      else ctx.arc(y.x + top.dx, y.ust - top.r + 1, top.r, 0, 7);
      ctx.fill();
    });
    requestAnimationFrame(ciz);
  }

  boyutlandir();
  requestAnimationFrame(ciz);
})();
