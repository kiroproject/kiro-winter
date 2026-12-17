# HTTP API KIRO Winter

Все маршруты используют сессию Minishop. При записи админка отправляет заголовок `X-CSRF-Token` со значением cookie `rw_webapp_csrf`. Успешный ответ содержит `ok: true` и объект `config`. Ответы с настройками не кешируются браузером.

| Метод и путь | Доступ | Действие |
| --- | --- | --- |
| `GET /api/plugins/kiro-winter/config` | Авторизованный клиент | Прочитать общие параметры |
| `GET /api/admin/kiro-winter/config` | Администратор | Загрузить форму |
| `PUT /api/admin/kiro-winter/config` | Администратор | Заменить все общие параметры |

## Тело PUT со стандартными значениями

```json
{
  "enabled": true,
  "snow": true,
  "drifts": true,
  "plow": true,
  "snowDefault": 2,
  "depthDefault": 2,
  "snowMax": 3,
  "depthMax": 3,
  "snowflakeStyle": "mixed",
  "snowflakeSize": 2,
  "snowflakeColor": "#ffffff",
  "plowImage": null
}
```

Все поля обязательны. Для снегопада и сугробов 0 отключает эффект, 1–3 задают уровень. Максимумы допускают только 1–3. Начальный уровень не должен превышать максимум.

`snowflakeStyle` принимает `mixed`, `dots` или `crystals`; `snowflakeSize` — число от 1 до 3; `snowflakeColor` — HEX-цвет `#RRGGBB`. `plowImage` равен `null` для встроенного снегоуборщика или содержит data URL PNG/WebP размером не более 512 КиБ. Сервер проверяет MIME-префикс, сигнатуру и размер изображения.

Неверный набор ключей, тип или диапазон возвращает HTTP 400 с ошибкой `invalid_winter_config`. Клиент без авторизации получает 401, запрос к административным маршрутам без прав администратора отклоняется. Личные предпочтения хранятся на устройстве и в запросы не передаются.
