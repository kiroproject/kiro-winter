import json
from pathlib import Path

from aiohttp import web
from sqlalchemy import text

from bot.app.web.context import get_session_factory
from bot.app.web.session import extract_authenticated_user_id
from bot.plugins.spec import WEB_SCOPE_WEBAPP, Plugin
from db.migrator.engine import Migration


DEFAULTS = {
    "enabled": True, "snow": True, "drifts": True, "plow": True,
    "snowDefault": 2, "depthDefault": 2,
    "snowMax": 3, "depthMax": 3,
}


def upgrade(connection):
    connection.execute(text("""
        CREATE TABLE IF NOT EXISTS ext_kiro_winter_config (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            data JSONB NOT NULL
        )
    """))


def valid(config):
    if not isinstance(config, dict) or config.keys() != DEFAULTS.keys():
        return False
    for name, default in DEFAULTS.items():
        value = config[name]
        if type(value) is not type(default):
            return False
        if type(default) is int:
            low = 1 if name.endswith("Max") else 0
            if not low <= value <= 3:
                return False
    return (config["snowDefault"] <= config["snowMax"]
            and config["depthDefault"] <= config["depthMax"])


def reply(config):
    return web.json_response({"ok": True, "config": config}, headers={"Cache-Control": "no-store"})


async def read_config(request):
    async with get_session_factory(request)() as session:
        data = await session.scalar(text("SELECT data FROM ext_kiro_winter_config WHERE id = 1"))
    if isinstance(data, str):
        data = json.loads(data)
    return reply({k: (data or {}).get(k, v) for k, v in DEFAULTS.items()})


async def customer(request):
    if not extract_authenticated_user_id(request):
        raise web.HTTPUnauthorized()
    return await read_config(request)


async def admin(request):
    if not request.get("admin_authorized", False):
        raise web.HTTPForbidden()
    if request.method != "PUT":
        return await read_config(request)
    try:
        config = await request.json()
    except (ValueError, TypeError):
        config = None
    if not valid(config):
        return web.json_response({"ok": False, "error": "invalid_winter_config"}, status=400)
    async with get_session_factory(request)() as session:
        await session.execute(text("""
            INSERT INTO ext_kiro_winter_config (id, data) VALUES (1, CAST(:data AS JSONB))
            ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data
        """), {"data": json.dumps(config)})
        await session.commit()
    return reply(config)


class Winter(Plugin):
    name = "kiro-winter"
    version = "1.2.4"
    plugin_api_min_version = plugin_api_max_version = 1

    def migrations(self):
        return [Migration(id="kiro-winter.0001_config", description="Global winter preferences", upgrade=upgrade)]

    def setup(self, ctx):
        pass

    def locales_dir(self):
        return Path(__file__).parent.parent / "locales"

    def setup_web(self, ctx, app, *, scope):
        if scope == WEB_SCOPE_WEBAPP:
            app.router.add_get("/api/plugins/kiro-winter/config", customer)
            app.router.add_get("/api/admin/kiro-winter/config", admin)
            app.router.add_put("/api/admin/kiro-winter/config", admin)


plugin = Winter()
