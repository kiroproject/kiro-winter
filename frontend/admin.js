const endpoint = "/api/admin/kiro-winter/config";
const definitions = [
  ["global", [
    ["enabled", "enable", "enable_hint"],
  ]],
  ["snow", [
    ["snow", "snow_enabled", "snow_enabled_hint"],
    ["snowMax", "snow_max", "snow_max_hint", ["Off", "Light", "Medium", "Heavy"]],
    ["snowDefault", "snow_default", "snow_default_hint", ["Off", "Light", "Medium", "Heavy"]],
  ]],
  ["drifts", [
    ["drifts", "drifts_enabled", "drifts_enabled_hint"],
    ["depthMax", "depth_max", "depth_max_hint", ["Off", "Low", "Medium", "High"]],
    ["depthDefault", "depth_default", "depth_default_hint", ["Off", "Low", "Medium", "High"]],
    ["plow", "plow", "plow_hint"],
  ]],
];

const fallback = {
  title: "Зимнее оформление",
  description: "Общие ограничения и значения по умолчанию для зимних эффектов магазина.",
  global: "Оформление",
  snow: "Снегопад",
  drifts: "Сугробы и уборка",
  enable: "Включить зимнее оформление",
  enable_hint: "Разрешить зимние эффекты и настройки в кабинете пользователей.",
  snow_enabled: "Разрешить снегопад",
  snow_enabled_hint: "Без снегопада сугробы и снегоуборщик недоступны.",
  snow_max: "Максимальная интенсивность",
  snow_max_hint: "Ограничивает также ранее сохранённый выбор пользователя.",
  snow_default: "Интенсивность по умолчанию",
  snow_default_hint: "При системном ограничении движения снегопад отключается.",
  drifts_enabled: "Разрешить накопление снега",
  drifts_enabled_hint: "Снег постепенно скапливается вдоль нижнего края экрана.",
  depth_max: "Максимальная высота сугробов",
  depth_max_hint: "Ограничивает выбор и ранее сохранённые настройки.",
  depth_default: "Высота сугробов по умолчанию",
  depth_default_hint: "Применяется, пока пользователь не выбрал свой вариант.",
  plow: "Снегоуборщик",
  plow_hint: "Разрешить уборку снега нажатием на логотип на главной странице.",
  loading: "Загружаем настройки…",
  load_error: "Не удалось загрузить настройки.",
  retry: "Повторить",
  saving: "Сохраняем изменения…",
  saved: "Настройки сохранены для всех пользователей.",
  save_error: "Не удалось сохранить изменения.",
  unsaved: "Есть несохранённые изменения.",
  off: "Выключен",
  light: "Лёгкий",
  medium: "Умеренный",
  heavy: "Сильный",
  low: "Низкие",
  high: "Высокие",
};

function makeRequest(config, signal) {
  const headers = { Accept: "application/json" };
  if (config) {
    const token = document.cookie.match(/(?:^|;\s*)rw_webapp_csrf=([^;]+)/);
    headers["X-CSRF-Token"] = token ? decodeURIComponent(token[1]) : "";
    headers["Content-Type"] = "application/json";
  }
  return fetch(endpoint, {
    headers,
    credentials: "same-origin",
    cache: "no-store",
    signal,
    method: config ? "PUT" : "GET",
    body: config ? JSON.stringify(config) : undefined,
  }).then(async (response) => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (!data.ok || !data.config) throw new Error("Invalid response");
    return data.config;
  });
}

export function mountView(view, target, props = {}) {
  const root = document.createElement("div");
  root.className = "kiro-winter-admin";
  const controller = new AbortController();
  let live = true;
  target.replaceChildren(root);

  const t = (name) => {
    const key = `admin_kiro_winter_${name}`;
    return props.at?.(key, {}, fallback[name]) || fallback[name] || name;
  };
  const setMessage = (node, message, kind = "") => {
    node.textContent = message;
    node.dataset.state = kind;
    node.hidden = !message;
  };

  async function load() {
    if (!live) return;
    root.replaceChildren();
    const loading = document.createElement("p");
    loading.className = "kiro-winter-admin__message";
    loading.setAttribute("role", "status");
    loading.textContent = t("loading");
    root.append(loading);
    let saved;
    try {
      saved = await makeRequest(null, controller.signal);
    } catch {
      if (!live || controller.signal.aborted) return;
      const error = document.createElement("div");
      error.className = "admin-card kiro-winter-admin__card";
      error.innerHTML = '<div class="admin-card-body"><p class="kiro-winter-admin__message" role="alert"></p><button class="admin-btn admin-btn-sm" type="button"></button></div>';
      error.querySelector("p").textContent = t("load_error");
      const retry = error.querySelector("button");
      retry.textContent = t("retry");
      retry.addEventListener("click", load);
      root.replaceChildren(error);
      return;
    }
    if (!live) return;

    const config = { ...saved };
    let timer = 0;
    let saving = false;
    let failed = false;
    let generation = 0;
    const controls = {};
    const status = document.createElement("p");
    status.className = "kiro-winter-admin__message";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.hidden = true;

    const intro = document.createElement("section");
    intro.className = "admin-card kiro-winter-admin__card kiro-winter-admin__intro";
    intro.innerHTML = '<div class="admin-card-body"><h2></h2><p></p></div>';
    intro.querySelector("h2").textContent = t("title");
    intro.querySelector("p").textContent = t("description");
    root.replaceChildren(intro);

    function scheduleSave() {
      generation++;
      failed = false;
      setMessage(status, t("unsaved"), "pending");
      clearTimeout(timer);
      timer = window.setTimeout(save, 350);
    }

    async function save() {
      if (!live || saving) return;
      saving = true;
      const requestGeneration = generation;
      const snapshot = { ...config };
      sync();
      setMessage(status, t("saving"), "saving");
      try {
        const result = await makeRequest(snapshot, controller.signal);
        if (!live) return;
        saved = result;
        failed = false;
        if (requestGeneration === generation) setMessage(status, t("saved"), "success");
        else scheduleSave();
      } catch {
        if (!live || controller.signal.aborted) return;
        failed = true;
        setMessage(status, t("save_error"), "error");
        if (!root.querySelector(".kiro-winter-admin__retry")) {
          const retry = document.createElement("button");
          retry.type = "button";
          retry.className = "admin-btn admin-btn-sm kiro-winter-admin__retry";
          retry.textContent = t("retry");
          retry.addEventListener("click", () => {
            retry.remove();
            save();
          });
          status.after(retry);
        }
      } finally {
        saving = false;
        if (live) sync();
      }
    }

    function sync() {
      config.snowDefault = Math.min(config.snowDefault, config.snowMax);
      config.depthDefault = Math.min(config.depthDefault, config.depthMax);
      for (const [name, input] of Object.entries(controls)) {
        const unavailable = !config.enabled ||
          (!config.snow && ["snowMax", "snowDefault", "drifts", "depthMax", "depthDefault", "plow"].includes(name)) ||
          (!config.drifts && ["depthMax", "depthDefault", "plow"].includes(name));
        input.disabled = saving || unavailable;
        if (input.tagName === "SELECT") {
          input.value = String(config[name]);
          if (name.endsWith("Default")) {
            const max = config[name.replace("Default", "Max")];
            for (const option of input.options) option.disabled = Number(option.value) > max;
          }
        } else {
          const checked = Boolean(config[name]);
          input.setAttribute("aria-checked", String(checked));
          input.dataset.state = checked ? "checked" : "unchecked";
          input.firstElementChild.dataset.state = input.dataset.state;
        }
      }
      const retry = root.querySelector(".kiro-winter-admin__retry");
      if (retry) retry.disabled = saving;
    }

    for (const [group, fields] of definitions) {
      const card = document.createElement("section");
      card.className = "admin-card kiro-winter-admin__card";
      const head = document.createElement("div");
      head.className = "admin-card-head";
      const heading = document.createElement("h3");
      heading.textContent = t(group);
      head.append(heading);
      const body = document.createElement("div");
      body.className = "admin-card-body";
      for (const [name, labelKey, hintKey, optionKeys] of fields) {
        const row = document.createElement("div");
        row.className = "admin-setting";
        const id = `kiro-winter-${name}`;
        const meta = document.createElement("label");
        meta.className = "admin-setting-meta";
        meta.htmlFor = id;
        const strong = document.createElement("strong");
        strong.textContent = t(labelKey);
        const hint = document.createElement("small");
        hint.textContent = t(hintKey);
        meta.append(strong, hint);
        const control = document.createElement("div");
        control.className = "admin-setting-control";
        const input = document.createElement(optionKeys ? "select" : "button");
        input.id = id;
        controls[name] = input;
        if (optionKeys) {
          input.className = "input kiro-winter-admin__select";
          optionKeys.forEach((key, index) => {
            if (index || !name.endsWith("Max")) input.add(new Option(t(key.toLowerCase()), index));
          });
          input.addEventListener("change", () => {
            config[name] = Number(input.value);
            sync();
            scheduleSave();
          });
        } else {
          input.type = "button";
          input.className = "admin-switch-root";
          input.setAttribute("role", "switch");
          input.innerHTML = '<span class="admin-switch-thumb"></span>';
          input.addEventListener("click", () => {
            config[name] = !config[name];
            sync();
            scheduleSave();
          });
        }
        control.append(input);
        row.append(meta, control);
        body.append(row);
      }
      card.append(head, body);
      root.append(card);
    }
    root.append(status);
    sync();
  }

  load();
  return { root, ctrl: controller, update(next) { props = next; } };
}

export function updateView(state, props) {
  state?.update?.(props);
}

export function unmountView(state) {
  state.ctrl.abort();
  state.root.remove();
}
