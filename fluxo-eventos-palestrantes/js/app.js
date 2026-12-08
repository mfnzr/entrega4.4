/* Motor da animação: linha do tempo, render(t) e controles. Depende de steps.js. */
/* ================= LINHA DO TEMPO ================= */
const INTRO = 4800,
  OUTRO = 7500;
let T0 = INTRO,
  acc = INTRO;
const S0 = {
  ui: {
    url: "localhost/events/1",
    visible: false,
    loads: 0,
    loadsT: -1e9,
    list: [{ n: "Ana Souza", t0: -1e9, rem: null }],
    options: ["Bruno Lima", "Carla Dias"],
    selected: null,
    msg: null,
    btn: "idle",
  },
  db: {
    rows: [{ id: 1, e: 1, s: 1, n: "Ana", t0: -1e9, rem: null }],
    note: null,
  },
};
const snaps = [{ t: -1, S: JSON.parse(JSON.stringify(S0)) }];
const CK = [{ t: 0, x: POS.idle[0], y: POS.idle[1], click: false }];
let cur = JSON.parse(JSON.stringify(S0)),
  subs = { ctrl: "", model: "" },
  lastC = [POS.idle[0], POS.idle[1]];
const wc = (h) =>
  h
    .replace(/<[^>]+>/g, " ")
    .trim()
    .split(/\s+/).length;
STEPS.forEach((st, i) => {
  st.dur = Math.max(st.dur, 900 + wc(st.desc) * 105);
  st.t = acc;
  acc += st.dur;
  st.end = acc;
  subs = Object.assign({}, subs, st.sub || {});
  st.subs = subs;
  (st.ev || [])
    .slice()
    .sort((a, b) => a[0] - b[0])
    .forEach(([at, fn]) => {
      const t = st.t + at * st.dur;
      fn(cur, t);
      snaps.push({ t, S: JSON.parse(JSON.stringify(cur)) });
    });
  if (st.cursor) {
    if (CK[CK.length - 1].t < st.t)
      CK.push({ t: st.t, x: lastC[0], y: lastC[1], click: false });
    st.cursor.forEach((k) => {
      const t = st.t + k.at * st.dur;
      CK.push({ t, x: k.x, y: k.y, click: !!k.click });
      lastC = [k.x, k.y];
    });
  }
});
const TOTAL = acc + OUTRO;
const CAPT_STEPS = STEPS.length;

/* ================= DOM ================= */
const $ = (id) => document.getElementById(id);
const stage = $("stage");
const cache = {};
function setH(id, html) {
  if (cache[id] !== html) {
    cache[id] = html;
    $(id).innerHTML = html;
  }
}
function setT(id, txt) {
  if (cache["t" + id] !== txt) {
    cache["t" + id] = txt;
    $(id).textContent = txt;
  }
}
const esc = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const sstep = (a, b, x) => {
  x = clamp((x - a) / (b - a));
  return x * x * (3 - 2 * x);
};

// nodes
(function () {
  let h = "";
  Object.entries(ND).forEach(([k, n]) => {
    h += `<div class="node" id="n_${k}" style="top:${n.y}px;height:${n.h}px;--ac:${n.ac}"><b>${n.name}</b><small id="s_${k}">${n.sub}</small>${k === "ctrl" ? '<span class="vw" id="vw">View</span>' : ""}<span class="bdg" id="b_${k}" style="display:none"></span></div>`;
  });
  ["router", "mw", "ctrl", "model"].forEach((k) => {
    const n = ND[k];
    h += `<div class="conn" style="top:${n.y + n.h}px;height:${ND[k === "router" ? "mw" : k === "mw" ? "ctrl" : k === "ctrl" ? "model" : "db"].y - (n.y + n.h)}px"></div>`;
  });
  $("nodes").innerHTML = h;
  $("acts").innerHTML = ACTS.map(
    (a, i) => `<span class="chip" id="ch${i}">${i + 1} ${a}</span>`,
  ).join("");
})();

// highlight
const KW = new Set([
  "public",
  "function",
  "if",
  "else",
  "return",
  "new",
  "class",
  "extends",
  "use",
  "static",
  "const",
  "await",
  "async",
  "true",
  "false",
  "null",
  "SELECT",
  "FROM",
  "WHERE",
  "AND",
  "INSERT",
  "INTO",
  "VALUES",
  "DELETE",
  "JOIN",
  "parent",
  "protected",
  "void",
  "bool",
  "foreach",
  "as",
  "count",
  "try",
  "catch",
  "array",
  "string",
  "require",
  "extract",
]);
function hlLine(s) {
  const re =
    /(\/\/.*|--.*)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|(\$[A-Za-z_]\w*)|([A-Za-z_][\w]*)|(→|✓|✗)/g;
  let out = "",
    last = 0,
    m;
  while ((m = re.exec(s))) {
    out += esc(s.slice(last, m.index));
    const x = m[0];
    if (m[1]) out += `<span class="cm">${esc(x)}</span>`;
    else if (m[2]) out += `<span class="st">${esc(x)}</span>`;
    else if (m[3]) out += `<span class="vr">${esc(x)}</span>`;
    else if (m[4]) {
      const nx = s[re.lastIndex];
      if (KW.has(x) || (KW.has(x.toUpperCase()) && /^[A-Z]+$/.test(x)))
        out += `<span class="kw">${x}</span>`;
      else if (/^[A-Z]/.test(x)) out += `<span class="cl">${x}</span>`;
      else if (nx === "(") out += `<span class="fn">${x}</span>`;
      else out += x;
    } else
      out += `<span class="${x === "✗" ? "" : "fn"}" style="${x === "✗" ? "color:#ff6b6b" : ""}">${x}</span>`;
    last = re.lastIndex;
  }
  return out + esc(s.slice(last));
}

function stepAt(t) {
  if (t < STEPS[0].t) return 0;
  for (let i = STEPS.length - 1; i >= 0; i--) if (t >= STEPS[i].t) return i;
  return 0;
}

function pathPts(keys) {
  const pts = [];
  const R = (k) => (k === "browser" ? [BRX, BRY] : REST[k]);
  for (let i = 0; i < keys.length; i++) {
    const a = R(keys[i]);
    if (i === 0) {
      pts.push(a);
      continue;
    }
    const p = R(keys[i - 1]);
    if (keys[i - 1] === "browser") {
      pts.push([BRX, a[1]], a);
    } else if (keys[i] === "browser") {
      pts.push([BRX, p[1]], [BRX, BRY]);
    } else pts.push(a);
  }
  // reverse case: starting from column node toward browser handled above
  return pts;
}
function along(pts, p) {
  const seg = [];
  let L = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    seg.push(d);
    L += d;
  }
  let d = p * L;
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i] || i === seg.length - 1) {
      const u = seg[i] ? clamp(d / seg[i]) : 1;
      return [
        pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u,
        pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u,
      ];
    }
    d -= seg[i];
  }
  return pts[pts.length - 1];
}
const GLOW = {
  req: "74,168,255",
  sql: "255,180,84",
  ret: "79,209,197",
  ok: "61,220,151",
  err: "255,107,107",
};

/* ================= RENDER ================= */
function render(t) {
  t = clamp(t, 0, TOTAL - 1);
  const i = stepAt(t),
    st = STEPS[i];
  const inSteps = t >= T0 && t < acc;
  const tt = t < T0 ? T0 : Math.min(t, acc - 1);
  // estado
  let S = snaps[0].S;
  for (let k = snaps.length - 1; k >= 0; k--) {
    if (snaps[k].t <= tt) {
      S = snaps[k].S;
      break;
    }
  }
  const ui = S.ui;

  // overlays
  $("intro").style.opacity =
    t < T0 - 700 ? 1 : 1 - clamp((t - (T0 - 700)) / 700);
  $("intro").style.display = $("intro").style.opacity == 0 ? "none" : "block";
  const oo = clamp((t - acc) / 700);
  $("outro").style.opacity = oo;
  $("outro").style.display = oo === 0 ? "none" : "block";

  // header
  const actNow = t >= acc ? 4 : st.act;
  ACTS.forEach((a, k) => {
    const el = $("ch" + k);
    const c = "chip" + (k === actNow ? " on" : k < actNow ? " done" : "");
    if (el.className !== c) el.className = c;
  });
  $("prog").firstElementChild.style.width = (t / TOTAL) * 900 + "px";

  // browser
  setT("url", ui.url);
  $("page").style.display = ui.visible ? "block" : "none";
  $("wait").style.display = ui.visible ? "none" : "flex";
  const dots = ".".repeat(1 + (Math.floor(t / 350) % 3));
  setT(
    "wait",
    inSteps || t < T0 ? "aguardando resposta do servidor" + dots : "",
  );
  // lista
  let li = "",
    k = 0;
  ui.list.forEach((it) => {
    if (it.rem !== null && t - it.rem >= 700) return;
    let a = clamp(1 - (t - it.t0) / 1100) * 0.55;
    let op = 1,
      st2 = "";
    if (it.rem !== null) {
      op = 1 - (t - it.rem) / 700;
      a = clamp((t - it.rem) / 300) * 0.35;
      st2 = "background:rgba(255,107,107," + a + ");";
    } else st2 = "background:rgba(61,220,151," + a + ");";
    li += `<div class="li" style="top:${112 + 32 * k}px;opacity:${op};${st2}"><span class="av">${it.n[0]}</span>${it.n}<span class="x">×</span></div>`;
    k++;
  });
  setH("list", li);
  const sel = $("sel");
  const stxt =
    ui.selected ||
    (ui.options.length ? "Selecione um palestrante…" : "Todos já associados");
  setT("sel", stxt);
  const sc = "sel" + (ui.selected ? " has" : "");
  if (sel.className !== sc) sel.className = sc;
  const loading = ui.btn === "loading";
  setH(
    "bAdd",
    loading
      ? '<span class="sp" style="transform:rotate(' +
          ((t * 0.5) % 360) +
          'deg)"></span>Enviando'
      : "Associar",
  );
  $("bAdd").style.opacity = loading ? 0.8 : 1;
  if (ui.msg) {
    const o = clamp((t - ui.msg.t0) / 260);
    setH(
      "alertBox",
      `<div class="alert ${ui.msg.k}" style="opacity:${o}">${ui.msg.tx}</div>`,
    );
  } else setH("alertBox", "");
  const lf = clamp(1 - (t - ui.loadsT) / 1100);
  setT("loads", "Páginas carregadas: " + ui.loads);
  $("loads").style.background =
    lf > 0 ? `rgba(61,220,151,${0.15 + 0.5 * lf})` : "#eef1f7";

  // nodes
  Object.keys(ND).forEach((k) => {
    setT(
      "s_" + k,
      k === "ctrl" || k === "model" ? st.subs[k] || "—" : ND[k].sub,
    );
  });

  // packet
  const pk = $("pk");
  let glow = {};
  let pos = null,
    p = 0;
  if (inSteps && st.path) {
    const pw = st.pw || [0.1, 0.92];
    p = clamp((t - st.t) / st.dur);
    const q = ease(clamp((p - pw[0]) / (pw[1] - pw[0])));
    const pts = pathPts(st.path);
    pos = along(pts, q);
    let op = 1;
    if (st.path[0] === "browser") op = sstep(pw[0] - 0.01, pw[0] + 0.06, p);
    if (st.path[st.path.length - 1] === "browser")
      op = Math.min(op, 1 - sstep(0.88, 1, q));
    pk.style.opacity = op;
    pk.className = st.kind;
    pk.textContent = st.label;
    pk.style.left = pos[0] + "px";
    pk.style.top = pos[1] + "px";
    // glow: destino e nós atravessados
    const dest = st.path[st.path.length - 1];
    if (dest !== "browser") glow[dest] = sstep(0.6, 1, q);
    st.path.forEach((kk) => {
      if (kk !== "browser" && kk !== dest) {
        const r = REST[kk];
        const d = Math.abs(r[1] - pos[1]) + Math.abs(r[0] - pos[0]);
        glow[kk] = Math.max(glow[kk] || 0, clamp(1 - d / 40));
      }
    });
    if (st.path[0] !== "browser" || true) {
      const o = st.path[0];
      if (o !== "browser") {
        const r = REST[o];
        const d = Math.abs(r[1] - pos[1]) + Math.abs(r[0] - pos[0]);
        glow[o] = Math.max(glow[o] || 0, clamp(1 - d / 40));
      }
    }
  } else {
    pk.style.opacity = 0;
    if (inSteps && st.active)
      glow[st.active] = sstep(0, 0.2, (t - st.t) / st.dur);
  }
  const gc = GLOW[st.kind] || GLOW.req;
  Object.keys(ND).forEach((k) => {
    const g = glow[k] || 0,
      n = $("n_" + k);
    n.style.boxShadow =
      g > 0.02 ? `0 0 ${16 * g}px rgba(${gc},${0.6 * g})` : "none";
    n.style.borderColor = g > 0.02 ? `rgba(${gc},${0.35 + 0.65 * g})` : "";
  });
  $("br").style.borderColor =
    inSteps &&
    st.path &&
    (st.path[0] === "browser" || st.path[st.path.length - 1] === "browser")
      ? "#4aa8ff"
      : "#3a4766";
  $("vw").className = "vw" + (inSteps && st.view && p > 0.55 ? " on" : "");

  // badges
  Object.keys(ND).forEach((k) => {
    const b = $("b_" + k);
    let shown = null;
    if (inSteps && st.badges)
      st.badges.forEach((x) => {
        if (x.node === k && (t - st.t) / st.dur >= x.at) shown = x;
      });
    if (shown) {
      b.style.display = "block";
      if (b.textContent !== shown.text) b.textContent = shown.text;
      const c = "bdg " + shown.kind;
      if (b.className !== c) b.className = c;
    } else b.style.display = "none";
  });

  // code
  const sf = (t - st.t) / 1000;
  setT("cfile", st.file);
  setT("ctag", st.tag || st.validation || "");
  $("ctag").style.display = st.tag || st.validation ? "block" : "none";
  const lines = st.code.split("\n");
  setH(
    "code",
    lines
      .map(
        (l, n) =>
          `<div class="${st.hl && st.hl.includes(n) ? "h" : ""}">${hlLine(l) || " "}</div>`,
      )
      .join(""),
  );
  $("code").style.opacity = inSteps ? clamp(0.25 + sf * 5) : 1;

  // db
  let rh = `<div class="tr hd" style="top:30px"><span class="c1">id</span><span class="c2">event_id</span><span class="c3">speaker_id</span><span>(palestrante)</span></div>`;
  let r = 0;
  S.db.rows.forEach((row) => {
    if (row.rem !== null && t - row.rem >= 900) return;
    let bg = "transparent",
      dec = "";
    if (row.rem !== null) {
      bg = `rgba(255,107,107,${0.35 * clamp(1 - (t - row.rem) / 900) + 0.1})`;
      dec = "text-decoration:line-through;opacity:.7;";
    } else {
      const a = clamp(1 - (t - row.t0) / 1300);
      bg = `rgba(61,220,151,${0.4 * a})`;
    }
    rh += `<div class="tr" style="top:${48 + 18 * r}px;background:${bg};${dec}"><span class="c1">${row.id}</span><span class="c2">${row.e}</span><span class="c3">${row.s}</span><span>${row.n}</span></div>`;
    r++;
  });
  setH("rows", rh);
  setT("dnote", S.db.note || "");
  $("dbp").style.borderColor = glow.db > 0.3 ? `rgba(${gc},.9)` : "";

  // caption
  setT("capAct", "ATO " + (st.act + 1) + " · " + ACTLONG[st.act]);
  setT("capN", "passo " + (i + 1) + "/" + CAPT_STEPS);
  setT("capV", st.validation ? "✔ " + st.validation : "");
  $("capV").style.display = st.validation ? "inline-block" : "none";
  setT("capT", st.title);
  setH("capD", st.desc);
  $("cap").style.opacity = 1;

  // cursor
  let cx = CK[0].x,
    cy = CK[0].y;
  if (t >= CK[CK.length - 1].t) {
    cx = CK[CK.length - 1].x;
    cy = CK[CK.length - 1].y;
  } else
    for (let j = 0; j < CK.length - 1; j++) {
      if (t >= CK[j].t && t < CK[j + 1].t) {
        const u = ease(clamp((t - CK[j].t) / (CK[j + 1].t - CK[j].t)));
        cx = CK[j].x + (CK[j + 1].x - CK[j].x) * u;
        cy = CK[j].y + (CK[j + 1].y - CK[j].y) * u;
        break;
      }
    }
  const cu = $("cur");
  cu.style.transform = `translate(${cx - 2}px,${cy - 1}px)`;
  cu.style.opacity = t >= T0 - 200 && t < acc ? 1 : 0;
  let rp = 0,
    rx = 0,
    ry = 0;
  CK.forEach((c) => {
    if (c.click && t >= c.t && t < c.t + 500) {
      rp = (t - c.t) / 500;
      rx = c.x;
      ry = c.y;
    }
  });
  const rip = $("rip");
  rip.style.opacity = rp > 0 ? (1 - rp) * 0.9 : 0;
  rip.style.transform = `translate(${rx}px,${ry}px) scale(${0.4 + rp * 1.4})`;
  rip.style.left = "0";
  rip.style.top = "0";
}

/* ================= LIVE ================= */
const cap = /[?&]cap=1/.test(location.search);
if (cap) document.body.classList.add("cap");
function fit() {
  if (cap) {
    stage.style.transform = "none";
    return;
  }
  const s = Math.min(innerWidth / 900, (innerHeight - 56) / 560);
  stage.style.transform = "scale(" + s + ")";
  $("box").style.width = 900 * s + "px";
  $("box").style.height = 560 * s + "px";
}
addEventListener("resize", fit);
fit();
let T = 0,
  playing = !cap,
  speed = 1,
  last = performance.now();
const sld = $("sld");
function fmt(ms) {
  const s = Math.floor(ms / 1000);
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
function loop(now) {
  const dt = now - last;
  last = now;
  if (playing) {
    T += dt * speed;
    if (T >= TOTAL) T = 0;
    sld.value = (T / TOTAL) * 1000;
  }
  render(T);
  setT("tm", fmt(T) + " / " + fmt(TOTAL));
  requestAnimationFrame(loop);
}
$("bPlay").onclick = () => {
  playing = !playing;
  $("bPlay").textContent = playing ? "Pausar" : "Continuar";
};
sld.oninput = () => {
  T = (sld.value / 1000) * TOTAL;
};
$("spd").onchange = (e) => {
  speed = +e.target.value;
};
$("bNext").onclick = () => {
  playing = false;
  $("bPlay").textContent = "Continuar";
  const i = stepAt(Math.max(T, T0));
  T =
    i + 1 < STEPS.length ? STEPS[i + 1].t + 10 : STEPS[STEPS.length - 1].t + 10;
};
$("bPrev").onclick = () => {
  playing = false;
  $("bPlay").textContent = "Continuar";
  const i = stepAt(Math.max(T, T0));
  T = T - STEPS[i].t > 1200 ? STEPS[i].t + 10 : i > 0 ? STEPS[i - 1].t + 10 : 0;
};
ACTS.forEach((a, k) => {
  $("ch" + k).style.cursor = "pointer";
  $("ch" + k).onclick = () => {
    if (cap) return;
    T = STEPS.find((s) => s.act === k).t + 10;
  };
});
if (cap) {
  window.render = render;
  window.TOTAL = TOTAL;
  render(0);
} else requestAnimationFrame(loop);
window.__info = {
  TOTAL,
  T0,
  acc,
  steps: STEPS.map((s) => [s.act, Math.round(s.t), Math.round(s.dur)]),
};
