const key = "kiro.winter.v2";
function preferences(policy) {
  const values = {
    snow: policy.snowDefault,
    depth: policy.depthDefault,
    tree: policy.treeDefault,
  };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) values.snow = 0;
  let saved = {};
  try {
    const raw = JSON.parse(localStorage.getItem(key));
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      for (const k of Object.keys(values))
        if (
          Number.isInteger(raw[k]) &&
          raw[k] >= 0 &&
          raw[k] <= (k === "tree" ? 2 : 3)
        )
          saved[k] = raw[k];
    } else if (localStorage.getItem("kiro.winter.enabled") === "false")
      saved = { snow: 0, tree: 0 };
  } catch {}
  const cfg = { ...values, ...saved };
  cfg.snow = policy.snow ? Math.min(cfg.snow, policy.snowMax) : 0;
  cfg.tree = policy.tree ? cfg.tree : 0;
  cfg.depth =
    policy.snow && policy.drifts ? Math.min(cfg.depth, policy.depthMax) : 0;
  return { cfg, saved };
}

function settings(target, props, policy) {
  const { cfg, saved } = preferences(policy);
  const row = document.createElement("div");
  row.className = "settings-row settings-row-language";
  row.innerHTML = `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">${[0, 60, 120].map((a) => `<path transform="rotate(${a} 12 12)" d="M12 1V23M9 4L12 7L15 4M9 20L12 17L15 20"/>`).join("")}</svg>
 <button type="button" class="language-select-trigger" aria-expanded="false"><span class="language-select-copy"><strong></strong><small class="language-select-current"></small></span><svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" fill="none" stroke-width="1.6" aria-hidden="true"><path d="M5 6L8 3L11 6M5 10L8 13L11 10"/></svg></button><div hidden style="grid-column:1/-1;padding:0 4px 6px"></div>`;
  const button = row.querySelector("button"),
    panel = row.lastElementChild;
  button.onclick = () => {
    panel.hidden = !panel.hidden;
    button.setAttribute("aria-expanded", String(!panel.hidden));
  };
  function update({ language }) {
    const en = language?.startsWith("en");
    const off = en ? "Off" : "Выкл.";
    row.querySelector("strong").textContent = en
      ? "Winter theme"
      : "Зимнее оформление";
    const labels = en
      ? ["Snowfall", "Snowdrifts", "Tree"]
      : ["Снегопад", "Сугробы", "Ёлка"];
    const options = en
      ? [
          [off, "Light", "Medium", "Heavy"],
          [off, "Low", "Medium", "High"],
          [off, "Lights", "Snow-covered"],
        ]
      : [
          [off, "Лёгкий", "Умеренный", "Сильный"],
          [off, "Низкие", "Средние", "Высокие"],
          [off, "С огоньками", "Заснеженная"],
        ];
    panel.replaceChildren();
    const selects = {};
    function summary() {
      if (selects.depth) selects.depth.disabled = !cfg.snow;
      hint.hidden = !(policy.plow && cfg.snow && cfg.depth);
      row.querySelector("small").textContent =
        [cfg.snow && (en ? "Snow" : "Снег"), cfg.tree && (en ? "Tree" : "Ёлка")]
          .filter(Boolean)
          .join(" · ") || off;
    }
    for (const [i, k] of ["snow", "depth", "tree"].entries()) {
      if (
        (k === "tree" && !policy.tree) ||
        (k === "snow" && !policy.snow) ||
        (k === "depth" && (!policy.snow || !policy.drifts))
      )
        continue;
      const label = document.createElement("label");
      label.style.cssText =
        "display:flex;align-items:center;justify-content:space-between;gap:6px;min-height:46px;font-size:14px";
      label.textContent = labels[i];
      const select = (selects[k] = document.createElement("select"));
      select.style.cssText =
        "font:inherit;color:inherit;background:var(--surface,Canvas);border:1px solid var(--border,#8886);border-radius:10px;padding:7px;max-width:60%";
      options[i]
        .slice(0, (k === "tree" ? 2 : policy[k + "Max"]) + 1)
        .forEach((v, n) => select.add(new Option(v, n)));
      select.value = cfg[k];
      select.onchange = () => {
        cfg[k] = Number(select.value);
        summary();
        try {
          saved[k] = cfg[k];
          localStorage.setItem(key, JSON.stringify(saved));
        } catch {}
      };
      label.append(select);
      panel.append(label);
    }
    const hint = document.createElement("small");
    summary();
    hint.textContent = en
      ? "Tap the home logo to clear the snow."
      : "Нажмите на логотип на главной, чтобы убрать снег.";
    panel.append(hint);
  }
  update(props);
  const main = target.closest(".phone-screen") || document;
  const anchor =
    main.querySelector(".settings-row-theme") ||
    main.querySelector(".settings-row-language");
  if (anchor) anchor.after(row);
  else target.append(row);
  return { update, dispose: () => row.remove() };
}

function pine(mode) {
  const el = document.createElement("div");
  el.setAttribute("aria-hidden", "true");
  el.style.cssText =
    "position:absolute;right:0;bottom:0;height:100%;max-height:235px;width:32%;pointer-events:none;z-index:-1";
  let branches = "";
  for (let i = 0; i < 6; i++) {
    const w = 17 + 7 * i;
    branches += `<g transform="translate(60 ${19 + i * 21})"><path fill="url(#kwgreen)" d="M0 -4 Q${w * 0.65} 26 ${w} 34l-12 -2 6 6 -19 -3Q0 45 -${w - 8} 37l5 -5 -13 2Q-${w * 0.65} 26 0 -4"/><path fill="#f3ffff" opacity="${mode === 2 ? 0.94 : 0.57}" d="M-${w} 34Q-${w * 0.55} 33 -3 25Q${w * 0.5} 36 ${w} 34Q${w * 0.6} 42 3 35Q-8 43 -${w} 34"/>`;
    if (mode === 1) {
      branches += `<path d="M-${w * 0.73} 24Q0 38 ${w * 0.73} 19" fill="none" stroke="#ffd28c" stroke-width="1.2"/>`;
      for (let j = 0; j <= i + 2; j++) {
        const t = j / (i + 2);
        branches += `<g transform="translate(${(t - 0.5) * w * 1.46} ${24 + 28 * t * (1 - t) - 5 * t})"><circle r="7" fill="url(#kwglow)"/><circle r="2.25" fill="${["#fff8cd", "#ff826d", "#ffdc61"][(i + j) % 3]}"/></g>`;
      }
    }
    branches += "</g>";
  }
  el.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 120 175" preserveAspectRatio="xMaxYMax meet"><defs><linearGradient id="kwgreen" x2=".35" y2="1"><stop stop-color="#65d9ad"/><stop offset="1" stop-color="#075c55"/></linearGradient><radialGradient id="kwglow"><stop stop-color="#ffe089"/><stop offset="1" stop-color="#ffae35" stop-opacity="0"/></radialGradient></defs><ellipse cx="60" cy="164" rx="56" ry="7" fill="#d2edff" opacity=".8"/><path fill="#865c42" d="M54 144h12v21H54z"/>${branches}<circle cx="60" cy="15" r="15" fill="url(#kwglow)"/><path fill="#ffe38b" d="M60 2l4 9 10 1-8 7 3 10-9-6-9 6 3-10-8-7 10-1Z"/></svg>`;
  return el;
}

function truck(c, x, t) {
  c.save();
  c.translate(x, -1);
  function shape(d, color) {
    c.fillStyle = color;
    c.fill(new Path2D(d));
  }
  function dot(x, y, r, color) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
  }
  shape("M-93 -22H-25L-12 -10V-6H-91Z", "#263449");
  shape("M-92 -36H-61V-17H-88Z", "#ff9228");
  shape("M-90 -32H-63V-29H-90Z", "#ffdf81");
  shape("M-60 -44H-37L-30 -29H-22V-15H-60Z", "#fa6d19");
  shape("M-56 -41H-40L-34 -29H-56Z", "#193c5b");
  shape("M-53 -41H-43L-52 -30H-56Z", "#79c9ec");
  shape("M-64 -47H-36V-43H-64Z", "#edf8ff");
  dot(-51, -50, 3, "#ffb300");
  dot(-51, -50, 7 + 3 * Math.sin(t * 12), "#ffc33755");
  shape("M-28 -27H-21V-22H-28Z", "#fff9bd");
  for (const a of [-76, -39]) {
    dot(a, -10, 10, "#101d2e");
    dot(a, -10, 6, "#a1b6c8");
    dot(a, -10, 3, "#344861");
    for (let i = 0; i < 6; i++)
      dot(
        a + 8 * Math.cos(x / 10 + i * 1.047),
        -10 + 8 * Math.sin(x / 10 + i * 1.047),
        1,
        "#667685",
      );
  }
  shape("M-19 -25Q-24 -9 -12 0H2Q-10 -9 -8 -27Z", "#e74629");
  shape("M-9 -27Q-10 -10 3 0H-2Q-14 -10 -12 -27Z", "#ffca53");
  c.restore();
}
function snowfall(cfg, logo) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText =
    "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:90";
  const c = canvas.getContext("2d");
  if (!c) return () => {};
  document.body.append(canvas);
  const sprites = [0, 1, 2].map((n) => {
    const s = document.createElement("canvas");
    s.width = s.height = 32;
    const p = s.getContext("2d");
    p.translate(16, 16);
    const g = p.createRadialGradient(0, 0, 1, 0, 0, 16);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.38, "#e5f7ff99");
    g.addColorStop(1, "#c6ebff00");
    p.fillStyle = g;
    p.fillRect(-16, -16, 32, 32);
    p.strokeStyle = "#fff";
    p.lineWidth = 2;
    p.lineCap = "round";
    if (n === 2)
      for (let i = 0; i < 6; i++) {
        p.rotate(Math.PI / 3);
        p.beginPath();
        p.moveTo(0, 0);
        p.lineTo(0, 12);
        p.moveTo(-3, 6);
        p.lineTo(0, 9);
        p.lineTo(3, 6);
        p.stroke();
      }
    else {
      p.fillStyle = "#fff";
      p.beginPath();
      p.arc(0, 0, 5, 0, Math.PI * 2);
      p.fill();
    }
    return s;
  });
  let w,
    h,
    flakes,
    bank,
    limit,
    time = 0,
    plow = null,
    last,
    frame;
  const rand = Math.random;
  function resize() {
    const old = bank;
    w = innerWidth;
    h = innerHeight;
    const scale = Math.min(2, devicePixelRatio, Math.sqrt(3000000 / (w * h)));
    canvas.width = w * scale;
    canvas.height = h * scale;
    c.setTransform(scale, 0, 0, scale, 0, 0);
    const count = Math.ceil(w / 5) + 2;
    const max = Math.min([0, 17, 30, 44][cfg.depth], h * 0.057);
    limit = Array.from(
      { length: count },
      (_, i) =>
        max *
        (0.76 +
          0.14 * Math.sin(i * 0.18) +
          0.09 * Math.cos(i * 0.39) +
          0.035 * Math.sin(i * 1.6)),
    );
    for (const label of document.querySelectorAll(".bottom-nav-label")) {
      const r = label.getBoundingClientRect();
      if (!r.width || r.bottom < h - 50) continue;
      for (let i = 0; i < count; i++) {
        const distance = Math.max(0, r.left - i * 5, i * 5 - r.right);
        limit[i] = Math.min(
          limit[i],
          Math.max(0, h - r.bottom - 2) + distance * 0.5,
        );
      }
    }
    bank = limit.map((v, i) =>
      old ? Math.min(v, old[Math.floor((i * old.length) / count)]) : v * 0.22,
    );
    flakes = Array.from(
      { length: Math.min(260, Math.ceil(w * [0, 0.13, 0.245, 0.4][cfg.snow])) },
      () => {
        const z = rand(),
          type = z > 0.9 ? 2 : z > 0.48 ? 1 : 0;
        return {
          x: rand() * w,
          y: rand() * h,
          z,
          type,
          phase: rand() * 6.28,
          size: type === 2 ? 9 + rand() * 6 : 3 + z * 7,
        };
      },
    );
  }
  function drift(offset, color) {
    c.beginPath();
    c.moveTo(0, h);
    const level = (i) =>
      h - Math.max(0, bank[i] - offset * (1 + 0.35 * Math.sin(i * 0.29)));
    c.lineTo(0, level(0));
    for (let i = 1; i < bank.length; i++)
      c.quadraticCurveTo(
        (i - 1) * 5,
        level(i - 1),
        i * 5 - 2.5,
        (level(i - 1) + level(i)) / 2,
      );
    c.lineTo(w, h);
    c.fillStyle = color;
    c.fill();
  }
  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (now - last < 30) return;
    const dt = Math.min(0.09, (now - last) / 1000);
    last = now;
    time += dt;
    c.clearRect(0, 0, w, h);
    if (plow !== null) {
      plow += (dt * (w + 200)) / 3.6;
      bank.fill(0, 0, Math.max(0, Math.ceil(plow / 5) + 1));
    }
    for (const f of flakes) {
      f.y += dt * (24 + f.z * 64);
      f.x =
        (f.x +
          w +
          dt *
            (10 * Math.sin(time * 0.7) +
              Math.sin(f.phase + time * (0.6 + f.z)) * 19)) %
        w;
      const i = Math.floor(f.x / 5);
      if (f.y >= h - bank[i]) {
        if (cfg.depth && plow === null) {
          for (
            let j = Math.max(0, i - 5);
            j <= Math.min(bank.length - 1, i + 5);
            j++
          )
            bank[j] = Math.min(
              limit[j],
              bank[j] + (1 - Math.abs(j - i) / 6) * 1.6,
            );
        }
        f.y = -8;
        f.x = rand() * w;
      }
      c.globalAlpha = 0.35 + f.z * 0.62;
      if (f.type === 2) {
        c.save();
        c.translate(f.x, f.y);
        c.rotate(time * 0.6 + f.phase);
        c.drawImage(sprites[2], -f.size / 2, -f.size / 2, f.size, f.size);
        c.restore();
      } else c.drawImage(sprites[f.type], f.x, f.y, f.size, f.size);
    }
    c.globalAlpha = 1;
    if (cfg.depth) {
      drift(0, "#f9fdff");
      drift(2, "#c0dfef");
      drift(6, "#ebf8ff");
    }
    if (plow !== null) {
      c.save();
      c.translate(0, h);
      truck(c, plow, time);
      if (cfg.depth && plow < w)
        for (let n = 0; n < 26; n++) {
          const a = (time * 2.7 + n * 0.618) % 1;
          c.globalAlpha = 1 - a;
          c.fillStyle = "#f3fcff";
          c.beginPath();
          c.arc(
            plow - 5 + a * (22 + (n % 7) * 4),
            -5 - (19 + (n % 8) * 4) * 4 * a * (1 - a),
            1 + (n % 4),
            0,
            Math.PI * 2,
          );
          c.fill();
        }
      c.restore();
      if (plow > w + 100) plow = null;
    }
  }
  function resume() {
    cancelAnimationFrame(frame);
    last = performance.now();
    if (!document.hidden) frame = requestAnimationFrame(draw);
  }
  function sweep() {
    if (plow === null) plow = -8;
  }
  function keyboard(e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      sweep();
    }
  }
  const attrs = ["role", "tabindex", "aria-label", "title"];
  const prev = attrs.map((k) => logo?.getAttribute(k));
  if (logo) {
    const text = document.documentElement.lang.startsWith("en")
      ? "Clear snow"
      : "Убрать снег";
    ["button", "0", text, text].forEach((v, i) =>
      logo.setAttribute(attrs[i], v),
    );
    logo.addEventListener("click", sweep);
    logo.addEventListener("keydown", keyboard);
  }
  resize();
  resume();
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", resume);
  return () => {
    cancelAnimationFrame(frame);
    canvas.remove();
    window.removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", resume);
    if (logo) {
      logo.removeEventListener("click", sweep);
      logo.removeEventListener("keydown", keyboard);
      attrs.forEach((k, i) =>
        prev[i] === null
          ? logo.removeAttribute(k)
          : logo.setAttribute(k, prev[i]),
      );
    }
  };
}
function apply(view, target, props, policy) {
  if (!policy.enabled || (!policy.tree && !policy.snow)) return null;
  if (view === "winter-settings") return settings(target, props, policy);
  const { cfg } = preferences(policy);
  const root = target.closest(".phone-screen") || document;
  const header = root.querySelector(".home-brand");
  const logo =
    header?.querySelector(".brand-mark") ||
    header?.querySelector(".home-logo-slot");
  const tree = cfg.tree && header ? pine(cfg.tree) : null;
  if (tree) header.append(tree);
  const stop = cfg.snow
    ? snowfall(cfg, policy.plow && cfg.depth ? logo : null)
    : null;
  return {
    dispose() {
      tree?.remove();
      stop?.();
    },
  };
}
export function mountView(view, target, props) {
  let current = null,
    disposed = false,
    pending = false,
    previous = "";
  async function refresh() {
    if (disposed || pending || document.hidden) return;
    pending = true;
    try {
      const { config } = await props.host.request("/config", {
        cache: "no-store",
      });
      if (disposed) return;
      const signature = JSON.stringify(config);
      if (previous === signature) return;
      current?.dispose();
      current = apply(view, target, props, config);
      previous = signature;
    } catch {
      // Do not show effects before the global permissions have been loaded.
    } finally {
      pending = false;
    }
  }
  refresh();
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("pageshow", refresh);
  return {
    update(next) {
      props = next;
      current?.update?.(props);
    },
    dispose() {
      disposed = true;
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("pageshow", refresh);
      current?.dispose();
    },
  };
}
export function updateView(state, props) {
  state?.update?.(props);
}
export function unmountView(state) {
  state?.dispose();
}
