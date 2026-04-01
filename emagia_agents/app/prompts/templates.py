"""Template helpers that read from the database.

The canonical data lives in the `products` and `templates` SQLite tables
managed by the settings API.  These helpers provide a convenient interface
for the agent / prompt layer.
"""
import json
import logging
from typing import Optional

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# DB accessors (import lazily to avoid circular imports at module level)
# ---------------------------------------------------------------------------

def _get_session():
    from app.models.database import SessionLocal
    return SessionLocal()


def get_product_info(product_key: str) -> dict:
    """Get product information by key from the DB.

    Returns a safe default dict when the key is missing so callers never
    need to guard against ``None``.
    """
    from app.models.database import ProductSetting

    _DEFAULT_PRODUCT: dict = {
        "key": product_key,
        "name": "Our Product",
        "short_name": "",
        "description": "",
        "key_features": [],
        "pain_points": [],
        "blog_links": [],
    }

    db = _get_session()
    try:
        row = db.query(ProductSetting).filter_by(id=product_key).first()
        if not row:
            logger.warning("Product '%s' not found in DB; using safe default", product_key)
            return _DEFAULT_PRODUCT
        return {
            "key": row.id,
            "name": row.name,
            "short_name": row.short_name or "",
            "description": row.description or "",
            "key_features": json.loads(row.key_features or "[]"),
            "pain_points": json.loads(row.pain_points or "[]"),
            "blog_links": json.loads(row.blog_links or "[]"),
        }
    finally:
        db.close()


def get_all_products() -> dict:
    """Return all products as {key: info_dict}."""
    from app.models.database import ProductSetting
    db = _get_session()
    try:
        rows = db.query(ProductSetting).all()
        return {
            r.id: {
                "key": r.id,
                "name": r.name,
                "short_name": r.short_name or "",
                "description": r.description or "",
                "key_features": json.loads(r.key_features or "[]"),
                "pain_points": json.loads(r.pain_points or "[]"),
                "blog_links": json.loads(r.blog_links or "[]"),
            }
            for r in rows
        }
    finally:
        db.close()


def get_email_template(template_key: str) -> Optional[dict]:
    """Get email template by key from the DB."""
    from app.models.database import TemplateSetting
    db = _get_session()
    try:
        row = db.query(TemplateSetting).filter_by(id=template_key, type="email").first()
        if not row:
            return {"name": "AI-Generated Custom", "subject": None, "body": None}
        return {"key": row.id, "name": row.name, "subject": row.subject, "body": row.body}
    finally:
        db.close()


def get_linkedin_template(template_key: str) -> Optional[dict]:
    """Get LinkedIn template by key from the DB."""
    from app.models.database import TemplateSetting
    db = _get_session()
    try:
        row = db.query(TemplateSetting).filter_by(id=template_key, type="linkedin").first()
        if not row:
            return {"name": "AI-Generated Custom", "message": None}
        return {"key": row.id, "name": row.name, "message": row.message}
    finally:
        db.close()


def format_template(template: str, **kwargs) -> str:
    """Format a template string, leaving unfilled placeholders intact."""
    result = template
    for key, value in kwargs.items():
        if value:
            result = result.replace(f"{{{key}}}", str(value))
    return result
