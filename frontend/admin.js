const endpoint = "/api/admin/kiro-winter/config";
const MAX_IMAGE_BYTES = 512 * 1024;
const definitions = [
  ["global", [
    ["enabled", "enable", "enable_hint"],
  ]],
  ["snow", [
    ["snow", "snow_enabled", "snow_enabled_hint"],
    ["snowMax", "snow_max", "snow_max_hint", ["Off", "Light", "Medium", "Heavy"]],
    ["snowDefault", "snow_default", "snow_default_hint", ["Off", "Light", "Medium", "Heavy"]],
  ]],
  ["appearance", [
    ["snowflakeStyle", "snowflake_style", "snowflake_style_hint", ["mixed", "dots", "crystals"], "string"],
    ["snowflakeSize", "snowflake_size", "snowflake_size_hint", ["small", "medium_size", "large"], "one-based"],
    ["snowflakeColor", "snowflake_color", "snowflake_color_hint", null, "color"],
  ]],
  ["drifts", [
    ["drifts", "drifts_enabled", "drifts_enabled_hint"],
    ["depthMax", "depth_max", "depth_max_hint", ["Off", "Low", "Medium", "High"]],
    ["depthDefault", "depth_default", "depth_default_hint", ["Off", "Low", "Medium", "High"]],
    ["plow", "plow", "plow_hint"],
    ["plowImage", "plow_image", "plow_image_hint", null, "image"],
  ]],
];

const fallback = {
  title: "Зимнее оформление",
  description: "Общие ограничения и значения по умолчанию для зимних эффектов магазина.",
  global: "Оформление",
  snow: "Снегопад",
  appearance: "Внешний вид",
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
  snowflake_style: "Форма снежинок",
  snowflake_style_hint: "Выберите вид частиц, которые будут падать на странице.",
  snowflake_size: "Размер снежинок",
  snowflake_size_hint: "Размер частиц снегопада для всех пользователей.",
  snowflake_color: "Цвет снежинок",
  snowflake_color_hint: "Цвет применяется к точкам и кристаллическим снежинкам.",
  mixed: "Смешанные",
  dots: "Мягкие точки",
  crystals: "Кристаллы",
  small: "Мелкий",
  medium_size: "Средний",
  large: "Крупный",
  plow_image: "Изображение снегоуборщика",
  plow_image_hint: "PNG или WebP с прозрачным фоном, не больше 512 КБ. Если файл не задан, используется встроенный рисунок.",
  choose_image: "Выбрать изображение",
  drop_image: "Перетащите изображение снегоуборщика сюда",
  one_file: "Выберите или перетащите один файл за раз.",
  clear_image: "Вернуть встроенный рисунок",
  image_too_large: "Файл больше 512 КБ. Выберите изображение меньшего размера.",
  image_type_error: "Поддерживаются только файлы PNG и WebP.",
  image_read_error: "Не удалось прочитать изображение.",
  loading: "Загружаем настройки…",
  load_error: "Не удалось загрузить настройки.",
  retry: "Повторить",
  saving: "Сохраняем изменения…",
  save: "Сохранить настройки",
  saved: "Настройки сохранены для всех пользователей.",
  invalid_config: "Сервер отклонил параметры. Проверьте значения и попробуйте снова.",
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
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new Error(data?.error || `HTTP ${response.status}`);
    if (!data?.ok || !data.config) throw new Error("Invalid response");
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
    let saving = false;
    let dirty = false;
    let imageReadGeneration = 0;
    const controls = {};
    const status = document.createElement("p");
    status.className = "kiro-winter-admin__message";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.hidden = true;
    const actions = document.createElement("div");
    actions.className = "kiro-winter-admin__actions";
    const saveButton = document.createElement("button");
    saveButton.type = "button";
    saveButton.className = "admin-btn kiro-winter-admin__save";
    saveButton.textContent = t("save");

    const intro = document.createElement("section");
    intro.className = "admin-card kiro-winter-admin__card kiro-winter-admin__intro";
    intro.innerHTML = '<div class="admin-card-body"><h2></h2><p></p></div>';
    intro.querySelector("h2").textContent = t("title");
    intro.querySelector("p").textContent = t("description");
    root.replaceChildren(intro);

    function markDirty() {
      dirty = true;
      setMessage(status, t("unsaved"), "pending");
      sync();
    }

    async function save() {
      if (!live || saving || !dirty) return;
      saving = true;
      const snapshot = { ...config };
      sync();
      setMessage(status, t("saving"), "saving");
      try {
        const result = await makeRequest(snapshot, controller.signal);
        if (!live) return;
        saved = result;
        dirty = false;
        Object.assign(config, result);
        setMessage(status, t("saved"), "success");
      } catch (error) {
        if (!live || controller.signal.aborted) return;
        const message = error.message === "invalid_winter_config" ? t("invalid_config") : t("save_error");
        setMessage(status, message, "error");
      } finally {
        saving = false;
        if (live) { sync(); syncSaveButton(); }
      }
    }

    function syncSaveButton() {
      saveButton.disabled = saving || !dirty;
      saveButton.textContent = saving ? t("saving") : t("save");
    }
    saveButton.addEventListener("click", save);

    function sync() {
      config.snowDefault = Math.min(config.snowDefault, config.snowMax);
      config.depthDefault = Math.min(config.depthDefault, config.depthMax);
      for (const [name, input] of Object.entries(controls)) {
        const unavailable = !config.enabled ||
          (!config.snow && ["snowMax", "snowDefault", "snowflakeStyle", "snowflakeSize", "snowflakeColor", "drifts", "depthMax", "depthDefault", "plow", "plowImage"].includes(name)) ||
          (!config.drifts && ["depthMax", "depthDefault", "plow", "plowImage"].includes(name));
        input.disabled = saving || unavailable;
        if (input.type === "file") {
          const preview = input.parentElement.querySelector(".kiro-winter-admin__image-preview");
          const clear = input.parentElement.querySelector(".kiro-winter-admin__image-clear");
          const choose = input.parentElement.querySelector(".kiro-winter-admin__image-choose");
          preview.hidden = !config[name];
          if (config[name] && preview.src !== config[name]) preview.src = config[name];
          else if (!config[name]) preview.removeAttribute("src");
          clear.hidden = !config[name];
          clear.disabled = saving || unavailable;
          choose.disabled = saving || unavailable;
        } else if (input.tagName === "SELECT") {
          input.value = String(config[name]);
          if (name.endsWith("Default")) {
            const max = config[name.replace("Default", "Max")];
            for (const option of input.options) option.disabled = Number(option.value) > max;
          }
        } else if (input.type === "color") {
          input.value = config[name];
        } else {
          const checked = Boolean(config[name]);
          input.setAttribute("aria-checked", String(checked));
          input.dataset.state = checked ? "checked" : "unchecked";
          input.firstElementChild.dataset.state = input.dataset.state;
        }
      }
      syncSaveButton();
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
      for (const [name, labelKey, hintKey, optionKeys, controlType] of fields) {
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
        const input = document.createElement(
          controlType === "image" || controlType === "color"
            ? "input"
            : optionKeys ? "select" : "button",
        );
        input.id = id;
        controls[name] = input;
        if (controlType === "image") {
          input.type = "file";
          input.accept = "image/png,image/webp,.png,.webp";
          input.className = "kiro-winter-admin__file";
          const drop = document.createElement("section");
          drop.className = "import-drop kiro-winter-admin__import-drop";
          drop.setAttribute("aria-label", t("plow_image"));
          drop.innerHTML = '<span class="kiro-winter-admin__upload-symbol" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4m0 0L7 9m5-5 5 5"/><path d="M20 16.5v2A1.5 1.5 0 0 1 18.5 20h-13A1.5 1.5 0 0 1 4 18.5v-2"/></svg></span><strong class="kiro-winter-admin__drop-title"></strong><p class="kiro-winter-admin__drop-hint"></p>';
          drop.querySelector(".kiro-winter-admin__drop-title").textContent = t("drop_image");
          drop.querySelector(".kiro-winter-admin__drop-hint").textContent = t("plow_image_hint");
          input.setAttribute("aria-describedby", `kiro-winter-${name}-hint`);
          hint.id = `kiro-winter-${name}-hint`;
          const preview = document.createElement("img");
          preview.className = "kiro-winter-admin__image-preview";
          preview.alt = t("plow_image_preview");
          preview.hidden = true;
          const clear = document.createElement("button");
          clear.type = "button";
          clear.className = "admin-btn admin-btn-sm kiro-winter-admin__image-clear";
          clear.textContent = t("clear_image");
          clear.hidden = true;
          const choose = document.createElement("button");
          choose.type = "button";
          choose.className = "admin-btn admin-btn-sm kiro-winter-admin__image-choose";
          choose.textContent = t("choose_image");
          choose.addEventListener("click", () => input.click());
          clear.addEventListener("click", () => {
            imageReadGeneration++;
            config[name] = null;
            input.value = "";
            sync();
            markDirty();
          });
          function readImage(file) {
            const readGeneration = ++imageReadGeneration;
            if (!new Set(["image/png", "image/webp"]).has(file.type)) {
              setMessage(status, t("image_type_error"), "error");
              input.value = "";
              return;
            }
            if (file.size > MAX_IMAGE_BYTES) {
              setMessage(status, t("image_too_large"), "error");
              input.value = "";
              return;
            }
            const reader = new FileReader();
            reader.onerror = () => {
              if (!live || readGeneration !== imageReadGeneration) return;
              setMessage(status, t("image_read_error"), "error");
              input.value = "";
            };
            reader.onload = () => {
              if (!live || readGeneration !== imageReadGeneration || typeof reader.result !== "string") return;
              config[name] = reader.result;
              sync();
              markDirty();
            };
            reader.readAsDataURL(file);
          }
          function acceptFiles(files) {
            if (!files?.length || input.disabled) return;
            if (files.length !== 1) {
              setMessage(status, t("one_file"), "error");
              return;
            }
            readImage(files[0]);
            input.value = "";
          }
          input.addEventListener("change", () => acceptFiles(input.files));
          drop.addEventListener("dragover", (event) => {
            event.preventDefault();
            if (!input.disabled) drop.classList.add("is-dragging");
          });
          drop.addEventListener("dragleave", (event) => {
            if (!drop.contains(event.relatedTarget)) drop.classList.remove("is-dragging");
          });
          drop.addEventListener("drop", (event) => {
            event.preventDefault();
            drop.classList.remove("is-dragging");
            acceptFiles(event.dataTransfer?.files);
          });
          drop.append(input, preview, clear, choose);
          control.append(drop);
        } else if (controlType === "color") {
          input.type = "color";
          input.className = "kiro-winter-admin__color";
          input.addEventListener("input", () => {
            config[name] = input.value;
            markDirty();
          });
          control.append(input);
        } else if (optionKeys) {
          input.className = "input kiro-winter-admin__select";
          optionKeys.forEach((key, index) => {
            if (index || !name.endsWith("Max")) {
              const value = controlType === "string" ? key : controlType === "one-based" ? index + 1 : index;
              input.add(new Option(t(key.toLowerCase()), value));
            }
          });
          input.addEventListener("change", () => {
            config[name] = controlType === "string" ? input.value : Number(input.value);
            sync();
            markDirty();
          });
        } else {
          input.type = "button";
          input.className = "admin-switch-root";
          input.setAttribute("role", "switch");
          input.innerHTML = '<span class="admin-switch-thumb"></span>';
          input.addEventListener("click", () => {
            config[name] = !config[name];
            sync();
            markDirty();
          });
        }
        if (!control.contains(input)) control.append(input);
        row.append(meta, control);
        body.append(row);
      }
      card.append(head, body);
      root.append(card);
    }
    actions.append(status, saveButton);
    root.append(actions);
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
