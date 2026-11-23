from fastapi import Depends, Header, HTTPException
from supabase import create_client
from .config import get_settings
from .supabase_client import get_supabase


def require_admin(authorization: str | None = Header(default=None)) -> dict:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Sign in required")
    token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise HTTPException(status_code=401, detail="Sign in required")
    settings = get_settings()
    try:
        # Validate the access token with Supabase Auth, not by trusting client claims.
        auth_client = create_client(settings.supabase_url, settings.supabase_anon_key)
        user_response = auth_client.auth.get_user(token)
        user = user_response.user
    except Exception as exc:
        raise HTTPException(status_code=401, detail="Invalid or expired session") from exc
    if not user or str(user.id) != settings.admin_user_id:
        raise HTTPException(status_code=403, detail="Administrator access only")
    return {"id": str(user.id), "email": user.email}
