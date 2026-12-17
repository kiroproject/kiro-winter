const key = "kiro.winter.v2";
function preferences(policy) {
  const values = {
    snow: policy.snowDefault,
    depth: policy.depthDefault,
  };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) values.snow = 0;
  let saved = {};
  try {
    const raw = JSON.parse(localStorage.getItem(key));
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      for (const k of Object.keys(values))
        if (Number.isInteger(raw[k]) && raw[k] >= 0 && raw[k] <= 3)
          saved[k] = raw[k];
    } else if (localStorage.getItem("kiro.winter.enabled") === "false")
      saved = { snow: 0 };
  } catch {}
  const cfg = { ...values, ...saved };
  cfg.snow = policy.snow ? Math.min(cfg.snow, policy.snowMax) : 0;
  cfg.depth =
    policy.snow && policy.drifts ? Math.min(cfg.depth, policy.depthMax) : 0;
  return { cfg, saved };
}

function settings(target, props, policy) {
  const { cfg, saved } = preferences(policy);
  const row = document.createElement("div");
  row.className = "settings-row settings-row-language kiro-winter-settings__row";
  row.setAttribute("data-kiro-winter-settings", "");
  const panelId = `kiro-winter-options-${Math.random().toString(36).slice(2)}`;
  row.innerHTML = `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">${[0, 60, 120].map((a) => `<path transform="rotate(${a} 12 12)" d="M12 1V23M9 4L12 7L15 4M9 20L12 17L15 20"/>`).join("")}</svg>
 <button type="button" class="language-select-trigger" aria-expanded="false" aria-controls="${panelId}"><span class="language-select-copy"><strong></strong><small class="language-select-current"></small></span><svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" fill="none" stroke-width="1.6" aria-hidden="true"><path d="M5 6L8 3L11 6M5 10L8 13L11 10"/></svg></button><div id="${panelId}" class="kiro-winter-settings__panel" role="group" hidden></div>`;
  const button = row.querySelector("button"),
    panel = row.lastElementChild;
  button.onclick = () => {
    panel.hidden = !panel.hidden;
    button.setAttribute("aria-expanded", String(!panel.hidden));
  };
  button.setAttribute("aria-label", document.documentElement.lang.startsWith("en") ? "Winter theme settings" : "Настройки зимнего оформления");
  function onKeydown(event) {
    if (event.key === "Escape" && !panel.hidden) {
      panel.hidden = true;
      button.setAttribute("aria-expanded", "false");
      button.focus();
    }
  }
  row.addEventListener("keydown", onKeydown);
  function update({ language }) {
    const en = language?.startsWith("en");
    const off = en ? "Off" : "Выкл.";
    row.querySelector("strong").textContent = en
      ? "Winter theme"
      : "Зимнее оформление";
    const labels = en ? ["Snowfall", "Snowdrifts"] : ["Снегопад", "Сугробы"];
    const options = en
      ? [
          [off, "Light", "Medium", "Heavy"],
          [off, "Low", "Medium", "High"],
        ]
      : [
          [off, "Лёгкий", "Умеренный", "Сильный"],
          [off, "Низкие", "Средние", "Высокие"],
        ];
    panel.replaceChildren();
    const selects = {};
    function summary() {
      if (selects.depth) selects.depth.disabled = !cfg.snow;
      hint.hidden = !(policy.plow && cfg.snow && cfg.depth);
      row.querySelector("small").textContent = cfg.snow
        ? en
          ? options[0][cfg.snow] + " snow"
          : options[0][cfg.snow] + " снегопад"
        : off;
    }
    for (const [i, k] of ["snow", "depth"].entries()) {
      if (k === "depth" && !policy.drifts) continue;
      const label = document.createElement("label");
      label.className = "kiro-winter-settings__option";
      label.textContent = labels[i];
      const select = (selects[k] = document.createElement("select"));
      select.className = "kiro-winter-settings__select";
      options[i]
        .slice(0, policy[k + "Max"] + 1)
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
  const group = document.createElement("div");
  group.className = "settings-list settings-group kiro-winter-settings";
  group.append(row);
  target.append(group);
  return { update, dispose: () => { row.removeEventListener("keydown", onKeydown); group.remove(); } };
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
function colorWithAlpha(hex, alpha) {
  const value = /^#[\da-f]{6}$/i.test(hex || "") ? hex.slice(1) : "ffffff";
  const parts = [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16));
  return `rgba(${parts.join(",")},${alpha})`;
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
    const color = cfg.snowflakeColor || "#ffffff";
    const g = p.createRadialGradient(0, 0, 1, 0, 0, 16);
    g.addColorStop(0, color);
    g.addColorStop(0.38, colorWithAlpha(color, 0.6));
    g.addColorStop(1, colorWithAlpha(color, 0));
    p.fillStyle = g;
    p.fillRect(-16, -16, 32, 32);
    p.strokeStyle = color;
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
      p.fillStyle = color;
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
    frame,
    vibrationTimer = 0;
  const rand = Math.random;
  const sizeScale = [0.78, 1, 1.28][Math.max(0, Math.min(2, (cfg.snowflakeSize || 2) - 1))];
  const plowImage = cfg.plowImage ? new Image() : null;
  if (plowImage) plowImage.src = cfg.plowImage;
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
        const z = rand();
        const type = cfg.snowflakeStyle === "crystals"
          ? 2
          : cfg.snowflakeStyle === "dots"
            ? (z > 0.85 ? 1 : 0)
            : z > 0.9 ? 2 : z > 0.48 ? 1 : 0;
        return {
          x: rand() * w,
          y: rand() * h,
          z,
          type,
          phase: rand() * 6.28,
          size: (type === 2 ? 9 + rand() * 6 : 3 + z * 7) * sizeScale,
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
      const customPlowReady = plowImage?.complete && plowImage.naturalWidth;
      if (customPlowReady) {
        const imageHeight = Math.min(76, Math.max(48, h * 0.075));
        const ratio = plowImage.naturalWidth / plowImage.naturalHeight;
        const imageWidth = Math.min(148, Math.max(76, imageHeight * ratio));
        c.drawImage(plowImage, plow - imageWidth, h - imageHeight, imageWidth, imageHeight);
      } else {
        c.save();
        c.translate(0, h);
        truck(c, plow, time);
        c.restore();
      }
      c.save();
      c.translate(0, h);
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
      if (plow > w + 100) {
        plow = null;
        stopVibration();
      }
    }
  }
  function resume() {
    cancelAnimationFrame(frame);
    last = performance.now();
    if (!document.hidden) frame = requestAnimationFrame(draw);
  }
  function sweep() {
    if (plow !== null) return;
    plow = -8;
    startVibration();
  }
  function stopVibration() {
    clearInterval(vibrationTimer);
    vibrationTimer = 0;
    try { navigator.vibrate?.(0); } catch {}
  }
  function startVibration() {
    const telegramHaptics = window.Telegram?.WebApp?.HapticFeedback;
    const trigger = () => {
      try {
        if (typeof telegramHaptics?.impactOccurred === "function") {
          telegramHaptics.impactOccurred("light");
          return;
        }
        navigator.vibrate?.(110);
      } catch {}
    };
    const pulse = () => {
      trigger();
    };
    pulse();
    if (plow !== null) vibrationTimer = window.setInterval(pulse, 320);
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
    stopVibration();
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
  if (!policy.enabled || !policy.snow) return null;
  if (view === "winter-settings") return settings(target, props, policy);
  const { cfg } = preferences(policy);
  const root = target.closest(".phone-screen") || document;
  const header = root.querySelector(".home-brand");
  const logo =
    header?.querySelector(".brand-mark") ||
    header?.querySelector(".home-logo-slot");
  const stop = cfg.snow
    ? snowfall(cfg, policy.plow && cfg.depth ? logo : null)
    : null;
  return {
    dispose() {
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
