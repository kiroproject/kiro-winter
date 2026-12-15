const url = "/api/admin/kiro-winter/config";
const snow = ["Выключен", "Лёгкий", "Умеренный", "Сильный"];
const drifts = ["Выключены", "Низкие", "Средние", "Высокие"];
const groups = [
  [
    "Зимнее оформление",
    [
      [
        "enabled",
        "Включить для всего магазина",
        "Если выключить, эффекты и пункт настроек исчезнут у всех. Личный выбор сохранится.",
      ],
    ],
  ],
  [
    "Ёлка",
    [
      [
        "tree",
        "Разрешить ёлку",
        "Выключите, чтобы убрать ёлку у всех пользователей.",
      ],
      [
        "treeDefault",
        "Вид по умолчанию",
        "",
        ["Выключена", "С огоньками", "Заснеженная"],
      ],
    ],
  ],
  [
    "Снегопад",
    [
      [
        "snow",
        "Разрешить снегопад",
        "Без снегопада сугробы и снегоуборщик недоступны.",
      ],
      [
        "snowMax",
        "Максимальная интенсивность",
        "Ограничивает и ранее сохранённый выбор.",
        snow,
      ],
      [
        "snowDefault",
        "По умолчанию",
        "При системном ограничении движения снег по умолчанию выключен.",
        snow,
      ],
    ],
  ],
  [
    "Сугробы и уборка",
    [
      [
        "drifts",
        "Разрешить накопление снега",
        "Снег будет скапливаться у нижнего края экрана.",
      ],
      ["depthMax", "Максимальная высота", "", drifts],
      ["depthDefault", "Высота по умолчанию", "", drifts],
      [
        "plow",
        "Снегоуборщик",
        "При нажатии на логотип на главной, если включены сугробы.",
      ],
    ],
  ],
];
async function request(config, signal) {
  const headers = { Accept: "application/json" };
  if (config) {
    const token = document.cookie.match(/(?:^|;\s*)rw_webapp_csrf=([^;]+)/);
    headers["X-CSRF-Token"] = token ? decodeURIComponent(token[1]) : "";
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(url, {
    headers,
    credentials: "same-origin",
    cache: "no-store",
    signal,
    method: config ? "PUT" : "GET",
    body: config ? JSON.stringify(config) : undefined,
  });
  if (!res.ok) throw Error();
  const data = await res.json();
  if (!data.ok || !data.config) throw Error();
  return data.config;
}
export function mountView(view, target) {
  const root = document.createElement("div");
  const ctrl = new AbortController();
  root.style.cssText =
    "display:grid;gap:16px;min-width:0;color:var(--admin-text);font-size:13px";
  target.replaceChildren(root);
  async function load() {
    root.textContent = "Загружаем настройки…";
    let saved;
    try {
      saved = await request(null, ctrl.signal);
    } catch {
      if (ctrl.signal.aborted) return;
      root.innerHTML =
        '<p role="alert">Не удалось загрузить настройки.</p><button class="admin-btn" type="button">Повторить</button>';
      root.querySelector("button").onclick = load;
      return;
    }
    const cfg = { ...saved };
    let busy = false;
    root.innerHTML =
      '<div style="line-height:1.55;color:var(--admin-muted)">Ограничения действуют для всех. Значения по умолчанию применяются, если пользователь ещё не выбрал свои. Настройки обновляются при открытии страницы или возвращении в приложение.</div>';
    const controls = {};
    for (const [title, fields] of groups) {
      const section = document.createElement("section");
      section.className = "admin-card";
      section.innerHTML =
        '<div class="admin-card-head"><h3>' + title + "</h3></div>";
      for (const [name, label, hint, options] of fields) {
        const row = document.createElement("div");
        row.className = "admin-setting";
        row.innerHTML =
          '<label class="admin-setting-meta" for="winter-' +
          name +
          '"><strong>' +
          label +
          "</strong>" +
          (hint ? "<small>" + hint + "</small>" : "") +
          '</label><div class="admin-setting-control"></div>';
        const input = document.createElement(options ? "select" : "button");
        controls[name] = input;
        input.id = "winter-" + name;
        if (options) {
          input.className = "input";
          input.style.cssText = "width:100%;min-width:0;min-height:36px;padding:7px 10px;border:1px solid var(--admin-border);border-radius:8px;color:var(--admin-text);background:var(--admin-surface-2);font:inherit";
          options.forEach((v, i) => {
            if (i || !name.endsWith("Max")) input.add(new Option(v, i));
          });
          input.onchange = () => {
            cfg[name] = Number(input.value);
            sync();
          };
        } else {
          input.type = "button";
          input.className = "admin-switch-root";
          input.setAttribute("role", "switch");
          input.innerHTML = '<span class="admin-switch-thumb"></span>';
          input.onclick = () => {
            cfg[name] = !cfg[name];
            sync();
          };
        }
        row.lastElementChild.append(input);
        section.append(row);
      }
      root.append(section);
    }
    const bar = document.createElement("div");
    bar.style.cssText =
      "display:flex;align-items:center;flex-wrap:wrap;gap:10px";
    bar.innerHTML =
      '<span role="status" style="flex:1;min-width:130px"></span><button type="button" class="admin-btn">Отменить</button><button type="button" class="admin-btn admin-btn-primary">Сохранить</button>';
    root.append(bar);
    const status = bar.firstChild,
      [cancel, save] = bar.querySelectorAll("button");
    function sync(message) {
      for (const key of ["snow", "depth"])
        cfg[key + "Default"] = Math.min(cfg[key + "Default"], cfg[key + "Max"]);
      for (const [name, input] of Object.entries(controls)) {
        const disabled =
          busy ||
          (!cfg.enabled && name !== "enabled") ||
          (!cfg.tree && name === "treeDefault") ||
          (!cfg.snow && ["drifts", "snowDefault", "snowMax"].includes(name)) ||
          ((!cfg.snow || !cfg.drifts) &&
            ["depthDefault", "depthMax", "plow"].includes(name));
        input.disabled = disabled;
        input.closest(".admin-setting").style.opacity = disabled ? ".58" : "1";
        if (input.tagName === "SELECT") {
          input.value = cfg[name];
          const max = cfg[name.replace("Default", "Max")];
          for (const o of input.options)
            o.disabled = name.endsWith("Default") && Number(o.value) > max;
        } else {
          input.dataset.state = input.firstChild.dataset.state = cfg[name]
            ? "checked"
            : "unchecked";
          input.setAttribute("aria-checked", String(cfg[name]));
        }
      }
      const dirty = Object.keys(saved).some((k) => cfg[k] !== saved[k]);
      save.disabled = cancel.disabled = busy || !dirty;
      status.textContent =
        message || (dirty ? "Есть несохранённые изменения" : "");
    }
    cancel.onclick = () => {
      Object.assign(cfg, saved);
      sync();
    };
    save.onclick = async () => {
      busy = true;
      sync("Сохраняем…");
      try {
        saved = await request(cfg, ctrl.signal);
        busy = false;
        sync("Настройки сохранены для всех");
      } catch {
        busy = false;
        sync("Не удалось сохранить. Повторите попытку.");
      }
    };
    sync();
  }
  load();
  return { root, ctrl };
}
export function updateView() {}
export function unmountView(st) {
  st.ctrl.abort();
  st.root.remove();
}
