/* Andresa Lima — movimento e interações (JavaScript puro, sem bibliotecas) */

/* ============ ÚNICO LUGAR PARA TROCAR ============
   Quando a agenda online da Andresa existir, cole o link em AGENDA_URL.
   Enquanto estiver vazio, todos os botões de agendar abrem o WhatsApp dela. */
const AGENDA_URL = "";
const WHATSAPP_URL = "https://wa.me/message/VJ3YAVE7MGMOE1";

(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const desktop = matchMedia("(min-width: 981px)");
  const fine = matchMedia("(pointer: fine)").matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => 1 - Math.pow(1 - t, 3);

  /* ---------- dados reais ---------- */
  $$("[data-book]").forEach(a => { a.href = AGENDA_URL || WHATSAPP_URL; a.target = "_blank"; a.rel = "noopener"; });
  $("#yr").textContent = new Date().getFullYear();
  /* status real do espaço: terça a sábado, 9h às 18h, no horário de Olinda */
  const status = $("#status"), statusTxt = $("#statusTxt");
  const dias = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  const tick = () => {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Recife", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map(p => [p.type, p.value]));
    const d = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts.weekday);
    const m = +parts.hour * 60 + +parts.minute;
    const workday = d >= 2 && d <= 6, open = workday && m >= 540 && m < 1080;
    let txt;
    if (open) txt = "Aberto agora · até 18h";
    else if (workday && m < 540) txt = "Fechado · abre hoje às 9h";
    else { let n = (d + 1) % 7; while (n < 2) n++; txt = `Fechado · abre ${n === (d + 1) % 7 ? "amanhã" : dias[n]} às 9h`; }
    statusTxt.textContent = txt;
    status.classList.toggle("open", open);
  };
  tick(); setInterval(tick, 60000);

  /* nome da abertura: cada letra vira um <span> para entrar em sequência */
  $$(".hero-word > span").forEach(w => {
    w.innerHTML = [...w.textContent].map((c, i) => `<span class="ch" style="--i:${i}">${c}</span>`).join("");
  });

  /* ---------- manifesto: palavras viram <span> ---------- */
  const manifest = $("[data-words]");
  const walk = node => [...node.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(p => {
        if (!p) return;
        if (/^\s+$/.test(p)) return frag.append(p);
        const s = document.createElement("span"); s.className = "w"; s.textContent = p; frag.append(s);
      });
      n.replaceWith(frag);
    } else if (n.nodeType === 1 && !n.classList.contains("pill")) walk(n);
  });
  walk(manifest);
  const words = $$(".w", manifest);

  /* ---------- abertura: contador 0 → 100 ---------- */
  const intro = $("#intro"), count = $("#introCount");
  const start = () => { intro.classList.add("out"); document.body.classList.add("ready"); };
  if (reduce) start();
  else {
    const t0 = performance.now(), dur = 950;
    (function run(t) {
      const p = clamp((t - t0) / dur), k = ease(p);
      count.textContent = String(Math.round(k * 100)).padStart(2, "0");
      intro.style.setProperty("--p", k);
      if (p < 1) requestAnimationFrame(run); else setTimeout(start, 180);
    })(t0);
  }

  /* ---------- revelação ao rolar ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in"); io.unobserve(e.target);
  }), { rootMargin: "0px 0px -12% 0px", threshold: 0.01 });
  $$(".up, .mask, .lines, #footWm").forEach(el => io.observe(el));

  /* ---------- indicador de seção no menu ---------- */
  const secs = $$("[data-label]"), whereN = $("#whereN"), whereT = $("#whereT");
  let curSec = -1;
  const setWhere = i => {
    if (i === curSec) return; curSec = i;
    whereT.style.transform = "translateY(-100%)"; whereT.style.opacity = 0;
    setTimeout(() => {
      whereN.textContent = String(i + 1).padStart(2, "0");
      whereT.textContent = secs[i].dataset.label;
      whereT.style.transition = "none"; whereT.style.transform = "translateY(100%)";
      requestAnimationFrame(() => { whereT.style.transition = ""; whereT.style.transform = ""; whereT.style.opacity = 1; });
    }, 250);
    $$(".menu a").forEach(a => a.classList.toggle("cur", a.dataset.for === secs[i].id));
  };

  /* ---------- procedimentos ---------- */
  const pList = $("#pList"), items = $$(".p-item", pList), panes = $$(".p-stage .pane");
  const caps = ["Sobrancelhas · antes e depois", "Lábios · resultado real", "Remoção a laser · em sessões"];
  const roman = ["i", "ii", "iii"];
  let activeP = -1;
  const setPane = i => {
    if (i === activeP) return; activeP = i;
    pList.classList.add("has-active");
    items.forEach((it, k) => it.classList.toggle("active", k === i));
    panes.forEach((p, k) => p.classList.toggle("on", k === i));
    $("#paneCap").textContent = caps[i];
    $("#paneIdx").textContent = `${roman[i]} / iii`;
  };
  items.forEach((it, i) => it.addEventListener("mouseenter", () => desktop.matches && setPane(i)));

  /* ---------- galeria horizontal: mede o trilho ---------- */
  const results = $("#resultados"), track = $("#hTrack"), hUi = $(".h-ui"), hCount = $("#hCount");
  const slidesForCount = $$(".h-slide", track);
  let hDist = 0;
  const measure = () => {
    if (desktop.matches && !reduce) {
      hDist = Math.max(0, track.scrollWidth - innerWidth);
      results.style.height = `${hDist + innerHeight}px`;
    } else { hDist = 0; results.style.height = ""; track.style.transform = ""; }
  };

  /* ---------- cena "fio a fio" ---------- */
  const scene = $("#cena"), sceneImg = $(".scene-img", scene), sceneWords = $$(".scene-word", scene);

  /* ---------- quadro a quadro da rolagem ---------- */
  const nav = $("#nav"), dock = $("#dock"), darks = $$("[data-theme='dark']");
  const finalSec = $("#agendar"), heroImg = $("#heroImg"), hero = $(".hero");
  const rails = $$("[data-rail]"), principles = $("#principios");
  const parEls = $$("[data-par]");
  const threads = $$(".thread");
  const tints = $$("[data-tint]");
  let curTint = "";
  let lastY = scrollY, ticking = false;

  function frame() {
    ticking = false;
    const y = scrollY, vh = innerHeight, vw = innerWidth, dsk = desktop.matches;

    /* menu */
    nav.classList.toggle("scrolled", y > 30);
    if (!document.body.classList.contains("menu-open")) {
      if (y > lastY + 4 && y > vh * .7) nav.classList.add("hide");
      else if (y < lastY - 4 || y < vh * .7) nav.classList.remove("hide");
    }
    lastY = y;
    nav.classList.toggle("on-dark", darks.some(s => { const r = s.getBoundingClientRect(); return r.top <= 38 && r.bottom >= 38; }) || scene.classList.contains("lit") && scene.getBoundingClientRect().top <= 0 && scene.getBoundingClientRect().bottom > vh);

    /* tom de fundo que muda com a leitura (as seções claras não têm borda dura) */
    let tint = tints[0].dataset.tint;
    tints.forEach(s => { if (s.getBoundingClientRect().top <= vh * .55) tint = s.dataset.tint; });
    if (tint !== curTint) { curTint = tint; document.body.style.setProperty("--tint", tint); }

    /* seção atual */
    let idx = 0;
    secs.forEach((s, i) => { if (s.getBoundingClientRect().top <= vh * .45) idx = i; });
    setWhere(idx);

    /* barra de agendar no celular */
    const fr = finalSec.getBoundingClientRect();
    dock.classList.toggle("show", y > hero.offsetHeight * .8 && fr.top > vh * .7);

    if (reduce) { words.forEach(w => w.classList.add("on")); sceneWords.forEach(w => w.classList.add("on")); return; }

    /* abertura: camadas em velocidades diferentes */
    if (y < vh * 1.2) {
      heroImg.style.translate = `0 ${(y * .12).toFixed(1)}px`;
      const k = dsk ? 1 : .18; /* no celular o nome quase não desliza, para não sair da tela */
      $(".hw-1").style.translate = `${(-y * .25 * k).toFixed(1)}px ${(y * .05).toFixed(1)}px`;
      $(".hw-2").style.translate = `${(y * .32 * k).toFixed(1)}px 0`;
    }

    /* manifesto */
    const mr = manifest.getBoundingClientRect();
    const n = Math.round(clamp((vh * .85 - mr.top) / (mr.height + vh * .25)) * words.length);
    words.forEach((w, i) => w.classList.toggle("on", i < n));

    /* cena: o arco cresce até virar tela */
    const sr = scene.getBoundingClientRect();
    const sp = clamp(-sr.top / (sr.height - vh));
    const g = ease(clamp(sp / .62));
    const w0 = dsk ? vw * .22 : vw * .62, h0 = vh * (dsk ? .46 : .44);
    const w1 = dsk ? Math.min(vw, vh * .62) : vw, h1 = vh;
    sceneImg.style.setProperty("--w", `${lerp(w0, w1, g).toFixed(1)}px`);
    sceneImg.style.setProperty("--h", `${lerp(h0, h1, g).toFixed(1)}px`);
    sceneImg.style.setProperty("--r", `${lerp(Math.min(w0, h0) / 2, 0, g).toFixed(1)}px`);
    sceneImg.style.setProperty("--shade", (g * .55).toFixed(2));
    scene.classList.toggle("lit", g > .85);
    sceneWords[0].classList.toggle("on", sp > .14);
    sceneWords[1].classList.toggle("on", sp > .38);
    sceneWords[2].classList.toggle("on", sp > .62);

    /* procedimentos: item no centro comanda a foto */
    if (dsk) {
      let best = 0, bestD = Infinity;
      items.forEach((it, i) => { const r = it.getBoundingClientRect(); const d = Math.abs(r.top + r.height / 2 - vh * .5); if (d < bestD) { bestD = d; best = i; } });
      const lr = pList.getBoundingClientRect();
      if (lr.top < vh * .7 && lr.bottom > vh * .3) setPane(best);
    }

    /* resultados: rolagem vertical vira movimento horizontal */
    if (hDist) {
      const rr = results.getBoundingClientRect();
      const hp = clamp(-rr.top / (rr.height - vh));
      track.style.transform = `translate3d(${(-hp * hDist).toFixed(1)}px,0,0)`;
      hUi.style.setProperty("--hp", hp.toFixed(3));
      let seen = 0;
      slidesForCount.forEach((s, i) => { if (s.getBoundingClientRect().left < vw * .6) seen = i + 1; });
      hCount.textContent = `${String(Math.max(1, seen)).padStart(2, "0")} / 03`;
    }

    /* princípios: faixas monumentais em sentidos opostos */
    const pr = principles.getBoundingClientRect();
    if (pr.bottom > 0 && pr.top < vh) {
      const t = (vh - pr.top) / (vh + pr.height);
      rails.forEach(r => { r.style.transform = `translate3d(${(parseFloat(r.dataset.rail) * (t * 40 - 20)).toFixed(2)}%,0,0)`; });
    }

    /* o fio se desenha conforme a cena entra */
    threads.forEach(t => {
      const r = t.getBoundingClientRect();
      t.style.setProperty("--t", clamp((vh * .95 - r.top) / (r.height + vh * .35)).toFixed(3));
    });

    /* fechamento: cortina */
    const fp = clamp(1 - (fr.top - vh * .15) / (vh * .7));
    finalSec.style.setProperty("--cx", ((dsk ? 5 : 3) * (1 - fp)).toFixed(2) + "%");
    finalSec.style.setProperty("--cr", ((dsk ? 32 : 24) * (1 - fp)).toFixed(1) + "px");

    /* parallax nas fotos internas (computador) */
    if (dsk) parEls.forEach(img => {
      const r = img.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      img.style.translate = `0 ${((r.top + r.height / 2 - vh / 2) * -(parseFloat(img.dataset.par) || .06)).toFixed(1)}px`;
    });
  }
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", () => { measure(); onScroll(); });
  addEventListener("load", () => { measure(); onScroll(); });
  measure(); frame();

  /* ---------- profundidade com o mouse na abertura ---------- */
  if (fine && !reduce) {
    const layers = $$("[data-depth]", hero);
    let mx = 0, my = 0, cx = 0, cy = 0;
    hero.addEventListener("mousemove", e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
    hero.addEventListener("mouseleave", () => { mx = 0; my = 0; });
    (function depth() {
      cx += (mx - cx) * .06; cy += (my - cy) * .06;
      if (scrollY < innerHeight) layers.forEach(l => { const d = parseFloat(l.dataset.depth); l.style.transform = `translate3d(${(cx * d).toFixed(2)}px,${(cy * d * .6).toFixed(2)}px,0)`; });
      requestAnimationFrame(depth);
    })();
  }

  /* ---------- cursor contextual (Arraste / Ampliar) ---------- */
  const cursor = $("#cursor");
  if (fine && !reduce) {
    let x = 0, yy = 0, tx = 0, ty = 0;
    addEventListener("mousemove", e => { tx = e.clientX; ty = e.clientY; }, { passive: true });
    $$("[data-cursor]").forEach(el => {
      el.addEventListener("mouseenter", () => { cursor.textContent = el.dataset.cursor; cursor.classList.add("on"); });
      el.addEventListener("mouseleave", () => cursor.classList.remove("on"));
    });
    (function follow() {
      x += (tx - x) * .2; yy += (ty - yy) * .2;
      cursor.style.translate = `${x.toFixed(1)}px ${yy.toFixed(1)}px`;
      requestAnimationFrame(follow);
    })();
  }

  /* ---------- botão-ímã dos feedbacks ---------- */
  const magnet = $("#magnet");
  if (fine && !reduce) {
    magnet.addEventListener("mousemove", e => {
      const r = magnet.getBoundingClientRect();
      magnet.style.transform = `translate(${((e.clientX - r.left - r.width / 2) * .25).toFixed(1)}px,${((e.clientY - r.top - r.height / 2) * .25).toFixed(1)}px)`;
    });
    magnet.addEventListener("mouseleave", () => { magnet.style.transform = ""; });
  }

  /* ---------- menu do celular ---------- */
  const burger = $("#burger"), sheet = $("#sheet");
  const setMenu = open => {
    document.body.classList.toggle("menu-open", open);
    burger.setAttribute("aria-expanded", open);
    $("#burgerTxt").textContent = open ? "Fechar" : "Menu";
    if (open) nav.classList.remove("hide");
  };
  burger.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
  $$("a", sheet).forEach(a => a.addEventListener("click", () => setMenu(false)));
  addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });

  /* ---------- antes e depois ---------- */
  const cmp = $("#cmp"), range = $("input", cmp);
  let touched = false;
  range.addEventListener("input", () => { touched = true; cmp.style.setProperty("--x", range.value + "%"); });
  /* na primeira vez que aparece, a linha balança sozinha para mostrar que dá para arrastar */
  if (!reduce) {
    const nudge = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; nudge.disconnect();
      const t0 = performance.now() + 500, dur = 2600;
      (function go(t) {
        if (touched) return;
        const p = clamp((t - t0) / dur);
        const x = 50 + Math.sin(p * Math.PI * 2) * 20 * (1 - p * .3) * (p < 1 ? 1 : 0);
        cmp.style.setProperty("--x", x.toFixed(2) + "%"); range.value = x;
        if (p < 1) requestAnimationFrame(go); else { cmp.style.setProperty("--x", "50%"); range.value = 50; }
      })(performance.now());
    }), { threshold: .6 });
    nudge.observe(cmp);
  }

  /* ---------- galeria ampliada ---------- */
  const shots = $$("[data-lb]");
  const lb = $("#lb"), lbImg = $("#lbImg"), lbCap = $("#lbCap");
  let cur = 0;
  const show = i => {
    cur = (i + shots.length) % shots.length;
    const img = $("img", shots[cur]);
    lbImg.src = img.src; lbImg.alt = img.alt;
    lbImg.style.animation = "none"; void lbImg.offsetWidth; lbImg.style.animation = "";
    lbCap.textContent = $(".cap-line b", shots[cur]).textContent + " · resultado real";
  };
  shots.forEach((b, i) => b.addEventListener("click", () => { cursor.classList.remove("on"); show(i); lb.showModal(); }));
  /* ampliar o antes e depois inteiro, com a legenda dizendo o que é antes e o que é depois */
  $$("[data-lb-src]").forEach(b => b.addEventListener("click", () => {
    lbImg.src = b.dataset.lbSrc; lbImg.alt = b.dataset.lbCap; lbCap.textContent = b.dataset.lbCap;
    lbImg.style.animation = "none"; void lbImg.offsetWidth; lbImg.style.animation = "";
    lb.showModal();
  }));
  $("#lbClose").addEventListener("click", () => lb.close());
  $("#lbPrev").addEventListener("click", () => show(cur - 1));
  $("#lbNext").addEventListener("click", () => show(cur + 1));
  lb.addEventListener("click", e => { if (e.target === lb) lb.close(); });
  lb.addEventListener("keydown", e => { if (e.key === "ArrowLeft") show(cur - 1); if (e.key === "ArrowRight") show(cur + 1); });
})();
