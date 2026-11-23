from typing import Any
from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from .auth import require_admin
from .config import get_settings
from .supabase_client import get_supabase

settings = get_settings()
app = FastAPI(title="Yuri Portfolio API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

SECTIONS = {"skills", "projects", "experience", "education", "achievements", "blog", "testimonials"}
PUBLIC_SITE_SETTINGS = {"profile", "settings"}

class ContentInput(BaseModel):
    section: str
    title: str = Field(min_length=1, max_length=160)
    subtitle: str | None = None
    body: str | None = None
    data: dict[str, Any] = Field(default_factory=dict)
    highlights: list[str] | None = None
    tags: list[str] | None = None
    description: str | None = None
    coursework: list[str] | None = None
    excerpt: str | None = None
    read_time: str | None = Field(default=None, max_length=40)
    sort_order: int = 0
    is_published: bool = False


def _string_list(value: Any) -> list[str] | None:
    if not isinstance(value, list):
        return None
    return [entry for entry in value if isinstance(entry, str)]


def normalize_content_item(item: dict[str, Any]) -> dict[str, Any]:
    normalized = dict(item)
    data = dict(item.get("data") or {})
    for field in ("highlights", "tags", "coursework"):
        value = _string_list(item.get(field))
        if value is None:
            value = _string_list(data.get(field))
        normalized[field] = value
        if value is not None:
            data[field] = value

    section = item.get("section")
    description = item.get("description")
    if not isinstance(description, str) or not description.strip():
        description = item.get("body") if section in {"education", "achievements"} else None
    normalized["description"] = description

    excerpt = item.get("excerpt")
    if not isinstance(excerpt, str) or not excerpt.strip():
        excerpt = data.get("excerpt")
    if (not isinstance(excerpt, str) or not excerpt.strip()) and section == "blog":
        excerpt = item.get("body")
    normalized["excerpt"] = excerpt

    read_time = item.get("read_time")
    if not isinstance(read_time, str) or not read_time.strip():
        read_time = data.get("read_time")
    normalized["read_time"] = read_time
    if isinstance(excerpt, str):
        data["excerpt"] = excerpt
    if isinstance(read_time, str):
        data["read_time"] = read_time
    normalized["data"] = data
    return normalized


def content_payload(payload: ContentInput) -> dict[str, Any]:
    row = payload.model_dump()
    data = dict(row["data"])
    for field in ("highlights", "tags", "coursework"):
        value = row[field]
        if value is None:
            value = _string_list(data.get(field))
        row[field] = value
        if value is not None:
            data[field] = value

    if row["section"] in {"education", "achievements"}:
        row["description"] = row["description"] or row["body"]
        row["body"] = row["body"] or row["description"]

    if row["section"] == "blog":
        row["excerpt"] = row["excerpt"] or data.get("excerpt") or row["body"]
        if row["excerpt"] is not None:
            data["excerpt"] = row["excerpt"]
        if row["read_time"] is None:
            row["read_time"] = data.get("read_time")
        if row["read_time"] is not None:
            data["read_time"] = row["read_time"]

    row["data"] = data
    return row


def ensure_section(section: str) -> None:
    if section not in SECTIONS:
        raise HTTPException(status_code=422, detail="Unsupported content section")

@app.get("/api/health")
def health():
    return {"status": "ok", "service": "yuri-portfolio-api"}

@app.get("/api/content")
def public_content(section: str | None = Query(default=None)):
    query = get_supabase().table("content_items").select("*").eq("is_published", True)
    if section:
        ensure_section(section)
        query = query.eq("section", section)
    result = query.order("sort_order").execute()
    return {"items": [normalize_content_item(item) for item in result.data or []]}

@app.get("/api/site-settings/{key}")
def public_site_settings(key: str):
    if key not in PUBLIC_SITE_SETTINGS:
        raise HTTPException(status_code=404, detail="Site settings not found")
    result = get_supabase().table("site_settings").select("value").eq("key", key).limit(1).execute()
    return {"value": result.data[0]["value"] if result.data else {}}

@app.get("/api/admin/content")
def admin_content(section: str | None = None, _admin: dict = Depends(require_admin)):
    query = get_supabase().table("content_items").select("*")
    if section:
        ensure_section(section)
        query = query.eq("section", section)
    result = query.order("section").order("sort_order").execute()
    return {"items": [normalize_content_item(item) for item in result.data or []]}

@app.post("/api/admin/content")
def create_content(payload: ContentInput, _admin: dict = Depends(require_admin)):
    ensure_section(payload.section)
    result = get_supabase().table("content_items").insert(content_payload(payload)).execute()
    return normalize_content_item(result.data[0])

@app.patch("/api/admin/content/{item_id}")
def update_content(item_id: str, payload: ContentInput, _admin: dict = Depends(require_admin)):
    ensure_section(payload.section)
    result = get_supabase().table("content_items").update(content_payload(payload)).eq("id", item_id).execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Content item not found")
    return normalize_content_item(result.data[0])

@app.delete("/api/admin/content/{item_id}")
def delete_content(item_id: str, _admin: dict = Depends(require_admin)):
    result = get_supabase().table("content_items").delete().eq("id", item_id).execute()
    return {"deleted": True, "id": item_id}
