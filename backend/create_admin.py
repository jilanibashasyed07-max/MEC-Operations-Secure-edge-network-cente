from app.database.database import SessionLocal
from app.services.admin_provisioning import provision_admin_from_environment


def main() -> None:
    db = SessionLocal()
    try:
        created = provision_admin_from_environment(db)
    except ValueError as exc:
        db.rollback()
        raise SystemExit(str(exc)) from exc
    finally:
        db.close()

    if created:
        print("Admin account created.")
    else:
        print("No account created; credentials are unset or the account already exists.")


if __name__ == "__main__":
    main()
