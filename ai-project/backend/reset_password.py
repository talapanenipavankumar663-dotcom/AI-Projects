
import getpass

from sqlalchemy import select

from app.core.database import SessionLocal
from app.models.user import User
from app.security.password import hash_password, verify_password


EMAIL = "admin2@nexusdemo.com"


def main():
    new_password = getpass.getpass("Enter your new password: ")
    confirm_password = getpass.getpass("Confirm your new password: ")

    if new_password != confirm_password:
        print("ERROR: Passwords do not match.")
        return

    if len(new_password) < 12:
        print("ERROR: Password must contain at least 12 characters.")
        return

    db = SessionLocal()

    try:
        user = db.scalar(
            select(User).where(User.email == EMAIL)
        )

        if not user:
            print(f"ERROR: Account not found: {EMAIL}")
            return

        if not user.is_active:
            print("ERROR: This account is inactive.")
            return

        user.password_hash = hash_password(new_password)
        db.commit()

        print("\nSUCCESS: Password updated.")
        print(f"Account: {user.email}")
        print("Password stored securely using Argon2.")

        if verify_password(new_password, user.password_hash):
            print("Password verification: PASSED")

    except Exception:
        db.rollback()
        print("ERROR: Password reset failed. Check the backend configuration.")
        raise

    finally:
        db.close()


if __name__ == "__main__":
    main()
