// Biriken ve kürenebilen kar. Kullanım: </body> etiketinden önce
// <script src="kar.js"></script>
(function () {
  // AYARLAR
  var YOGUNLUK = 1;            // 0.5 = az, 2 = yoğun
  var HIZ = 1;                 // düşme hızı
  var RENK = "255, 255, 255";  // aşağıda gündüz/geceye göre seçilir
  var BIRIKME = 1;             // birikme hızı
  var EN_YUKSEK = window.innerWidth < 600 ? 30 : 60; // telefonda daha alçak
  var KUREK = 35;              // küreğin yarı genişliği (piksel)

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var ADIM = 6; // kar yığınının sütun genişliği
  var canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText =
    "position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:9999";
  document.body.appendChild(canvas);
  var ctx = canvas.getContext("2d");
  var w = 0, h = 0, taneler = [], yigin = [], onceki = 0;
  var kureme = false, sonX = 0;

  function yeniTane(y) {
    var r = Math.random() * 2.5 + 1;
    return { x: Math.random() * w, y: y, r: r, hiz: 15 + r * 14,
             faz: Math.random() * Math.PI * 2, saydam: Math.random() * 0.5 + 0.4 };
  }

  function boyutlandir() {
    var oran = window.devicePixelRatio || 1;
    var eskiW = w;
    w = document.documentElement.clientWidth;
    h = window.innerHeight;
    canvas.width = w * oran;
    canvas.height = h * oran;
    ctx.setTransform(oran, 0, 0, oran, 0, 0);
    var sutun = Math.ceil(w / ADIM) + 1;
    while (yigin.length < sutun) {
      var n = yigin.length;
      yigin.push(EN_YUKSEK * (0.3 + 0.12 * Math.sin(n / 9) + 0.07 * Math.sin(n / 3.7)));
    }
    yigin.length = sutun;
    if (w !== eskiW) {
      taneler = [];
      var adet = Math.round((w * h / 12000) * YOGUNLUK);
      for (var i = 0; i < adet; i++) taneler.push(yeniTane(Math.random() * h));
    }
  }

  function ekle(i, miktar) {
    if (i >= 0 && i < yigin.length) yigin[i] += miktar;
  }

  // Dik yerler komşu sütunlara doğru kayar
  function yumusat() {
    for (var i = 0; i < yigin.length - 1; i++) {
      var fark = yigin[i] - yigin[i + 1];
      if (Math.abs(fark) > 4) {
        var akan = (fark - (fark > 0 ? 4 : -4)) * 0.25;
        yigin[i] -= akan;
        yigin[i + 1] += akan;
      }
    }
  }

  function kure(x, y) {
    var yon = x >= sonX ? 1 : -1;
    var bas = Math.floor((Math.min(x, sonX) - KUREK) / ADIM);
    var son = Math.ceil((Math.max(x, sonX) + KUREK) / ADIM);
    var kalan = 0; // kürek geçtiği yeri tamamen temizler
    var toplanan = 0;
    for (var i = Math.max(0, bas); i <= Math.min(yigin.length - 1, son); i++) {
      if (yigin[i] > kalan) {
        toplanan += yigin[i] - kalan;
        yigin[i] = kalan;
      }
    }
    // Toplanan karı küreğin önüne it; ekran dışına taşan kar atılmış olur
    var on = yon > 0 ? son + 1 : bas - 1;
    for (var k = 0; k < 6; k++) ekle(on + yon * k, toplanan * (6 - k) / 21);
    sonX = x;
  }

  function karUstunde(x, y) {
    var i = Math.round(x / ADIM);
    return yigin[i] > 3 && y > h - yigin[i] - 25;
  }

  // Fare ve parmakla küreme
  function basla(x, y, olay) {
    if (!karUstunde(x, y)) return;
    kureme = true;
    sonX = x;
    olay.preventDefault(); // metin seçimini engeller
    kure(x, y);
  }
  function bitir() { kureme = false; }

  window.addEventListener("mousedown", function (e) {
    if (e.button === 0) basla(e.clientX, e.clientY, e);
  });
  window.addEventListener("mousemove", function (e) {
    if (kureme) kure(e.clientX, e.clientY);
  });
  window.addEventListener("mouseup", bitir);
  window.addEventListener("touchstart", function (e) {
    var p = e.touches[0];
    if (karUstunde(p.clientX, p.clientY)) { kureme = true; sonX = p.clientX; }
  }, { passive: true });
  window.addEventListener("touchmove", function (e) {
    if (!kureme) return;
    e.preventDefault(); // kürerken sayfa kaymasın
    kure(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: false });
  window.addEventListener("touchend", bitir);
  window.addEventListener("touchcancel", bitir);

  function ciz(zaman) {
    var dt = Math.min((zaman - onceki) / 1000, 0.05);
    onceki = zaman;
    ctx.clearRect(0, 0, w, h);
    RENK = document.documentElement.classList.contains("gece") ? "205, 220, 245" : "255, 255, 255";

    for (var i = 0; i < taneler.length; i++) {
      var t = taneler[i];
      t.y += t.hiz * HIZ * dt;
      t.x += Math.sin(zaman / 1000 + t.faz) * 12 * dt;
      var s = Math.round(t.x / ADIM);
      var zemin = h - (yigin[s] || 0);
      if (t.y >= zemin) {
        if (yigin[s] < EN_YUKSEK) {
          var miktar = t.r * BIRIKME;
          ekle(s - 1, miktar);
          ekle(s, miktar * 2);
          ekle(s + 1, miktar);
        }
        taneler[i] = t = yeniTane(-t.r);
      }
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r * 1.6, 0, Math.PI * 2);
      var isik = ctx.createRadialGradient(t.x, t.y, 0, t.x, t.y, t.r * 1.6);
      isik.addColorStop(0, "rgba(" + RENK + "," + (t.saydam + 0.1) + ")");
      isik.addColorStop(1, "rgba(" + RENK + ",0)");
      ctx.fillStyle = isik;
      ctx.fill();
    }

    yumusat();
    var tepe = Math.max.apply(null, yigin.concat(1));
    var gece = document.documentElement.classList.contains("gece");
    var dolgu = ctx.createLinearGradient(0, h - tepe, 0, h);
    dolgu.addColorStop(0, gece ? "#dbe6fa" : "#ffffff");
    dolgu.addColorStop(1, gece ? "#93a9d1" : "#cfdef2");
    ctx.beginPath();
    ctx.moveTo(0, h + 2);
    ctx.lineTo(0, h - yigin[0]);
    for (var j = 1; j < yigin.length; j++) {
      var ox = (j - 0.5) * ADIM, oy = h - (yigin[j - 1] + yigin[j]) / 2;
      ctx.quadraticCurveTo((j - 1) * ADIM, h - yigin[j - 1], ox, oy);
    }
    ctx.lineTo(w, h - yigin[yigin.length - 1]);
    ctx.lineTo(w, h + 2);
    ctx.fillStyle = dolgu;
    ctx.fill();

    requestAnimationFrame(ciz);
  }

  window.addEventListener("resize", boyutlandir);
  boyutlandir();
  requestAnimationFrame(ciz);
})();
