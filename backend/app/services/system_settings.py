from sqlalchemy.orm import Session

from app.models.models import SystemSetting
from app.schemas.schemas import AdminConfiguration


SETTING_KEYS = {
    "registration_enabled": "system.registration_enabled",
    "access_token_minutes": "system.access_token_minutes",
    "latency_warning_ms": "network.latency_warning_ms",
    "packet_loss_warning_percent": "network.packet_loss_warning_percent",
    "password_min_length": "security.password_min_length",
}


class ConfigurationError(ValueError):
    pass


def get_admin_configuration(db: Session) -> dict:
    config = AdminConfiguration().model_dump()
    rows = db.query(SystemSetting).filter(SystemSetting.key.in_(SETTING_KEYS.values())).all()
    stored = {row.key: row.value for row in rows}

    try:
        for field, key in SETTING_KEYS.items():
            if key not in stored:
                continue
            value = stored[key]
            if field == "registration_enabled":
                if value.lower() not in ("true", "false"):
                    raise ValueError("expected true or false")
                config[field] = value.lower() == "true"
            elif field in ("access_token_minutes", "password_min_length"):
                config[field] = int(value)
            else:
                config[field] = float(value)
        return AdminConfiguration.model_validate(config).model_dump()
    except (TypeError, ValueError) as exc:
        raise ConfigurationError("Stored administrator configuration is invalid") from exc


def save_admin_configuration(db: Session, config: dict) -> None:
    for field, key in SETTING_KEYS.items():
        setting = db.query(SystemSetting).filter(SystemSetting.key == key).first()
        value = str(config[field]).lower() if isinstance(config[field], bool) else str(config[field])
        if setting:
            setting.value = value
        else:
            db.add(SystemSetting(key=key, value=value))
