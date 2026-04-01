"""Settings API routes — products, templates, and knowledge base (DB-backed)"""
from fastapi import APIRouter, HTTPException, UploadFile, File, Depends
from pydantic import BaseModel
from typing import List, Optional
import json
from datetime import datetime
from sqlalchemy.orm import Session

from app.models.database import (
    get_db,
    ProductSetting,
    TemplateSetting,
    KnowledgeDocument,
    AppSetting,
)

router = APIRouter()


# ==================== Pydantic request models ====================

class ProductCreate(BaseModel):
    key: str
    name: str
    short_name: str = ""
    description: str = ""
    key_features: List[str] = []
    pain_points: List[str] = []
    use_cases: List[str] = []
    target_audience: str = ""
    blog_links: List[str] = []


class TemplateCreate(BaseModel):
    key: str
    name: str
    subject: Optional[str] = None
    body: Optional[str] = None
    message: Optional[str] = None


class KnowledgeStats(BaseModel):
    total_docs: int
    total_chunks: int


class AppSettingUpdate(BaseModel):
    key: str
    value: str


# ==================== Helpers ====================

def _product_to_dict(p: ProductSetting) -> dict:
    return {
        "key": p.id,
        "name": p.name,
        "short_name": p.short_name or "",
        "description": p.description or "",
        "key_features": json.loads(p.key_features or "[]"),
        "pain_points": json.loads(p.pain_points or "[]"),
        "use_cases": json.loads(p.use_cases or "[]"),
        "target_audience": p.target_audience or "",
        "blog_links": json.loads(p.blog_links or "[]"),
    }


def _template_to_dict(t: TemplateSetting) -> dict:
    d: dict = {"key": t.id, "name": t.name}
    if t.type == "email":
        d["subject"] = t.subject or ""
        d["body"] = t.body or ""
    else:
        d["message"] = t.message or ""
    return d


def _doc_to_dict(d: KnowledgeDocument) -> dict:
    return {
        "id": d.id,
        "filename": d.filename,
        "file_type": d.file_type or "unknown",
        "uploaded_at": d.uploaded_at.isoformat() if d.uploaded_at else "",
        "chunks_count": d.chunk_count or 0,
        "status": d.status or "ready",
    }


# ==================== Products API ====================

@router.get("/products")
async def get_all_products(db: Session = Depends(get_db)):
    """Get all products"""
    rows = db.query(ProductSetting).order_by(ProductSetting.name).all()
    return [_product_to_dict(r) for r in rows]


@router.get("/products/{product_key}")
async def get_product(product_key: str, db: Session = Depends(get_db)):
    """Get a single product by key"""
    row = db.query(ProductSetting).filter_by(id=product_key).first()
    if not row:
        raise HTTPException(status_code=404, detail="Product not found")
    return _product_to_dict(row)


@router.put("/products/{product_key}")
async def update_product(product_key: str, product: ProductCreate, db: Session = Depends(get_db)):
    """Update a product"""
    row = db.query(ProductSetting).filter_by(id=product_key).first()
    if not row:
        row = ProductSetting(id=product_key)
        db.add(row)
    row.name = product.name
    row.short_name = product.short_name
    row.description = product.description
    row.key_features = json.dumps(product.key_features)
    row.pain_points = json.dumps(product.pain_points)
    row.use_cases = json.dumps(product.use_cases)
    row.target_audience = product.target_audience
    row.blog_links = json.dumps(product.blog_links)
    row.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(row)
    return _product_to_dict(row)


@router.post("/products")
async def create_product(product: ProductCreate, db: Session = Depends(get_db)):
    """Create a new product"""
    if db.query(ProductSetting).filter_by(id=product.key).first():
        raise HTTPException(status_code=400, detail="Product already exists")
    row = ProductSetting(
        id=product.key,
        name=product.name,
        short_name=product.short_name,
        description=product.description,
        key_features=json.dumps(product.key_features),
        pain_points=json.dumps(product.pain_points),
        use_cases=json.dumps(product.use_cases),
        target_audience=product.target_audience,
        blog_links=json.dumps(product.blog_links),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return _product_to_dict(row)


@router.delete("/products/{product_key}")
async def delete_product(product_key: str, db: Session = Depends(get_db)):
    """Delete a product"""
    row = db.query(ProductSetting).filter_by(id=product_key).first()
    if not row:
        raise HTTPException(status_code=404, detail="Product not found")
    db.delete(row)
    db.commit()
    return {"success": True}


# ==================== Email Templates API ====================

@router.get("/email-templates")
async def get_all_email_templates(db: Session = Depends(get_db)):
    """Get all email templates"""
    rows = db.query(TemplateSetting).filter_by(type="email").order_by(TemplateSetting.name).all()
    return [_template_to_dict(r) for r in rows]


@router.get("/email-templates/{template_key}")
async def get_email_template(template_key: str, db: Session = Depends(get_db)):
    """Get a single email template"""
    row = db.query(TemplateSetting).filter_by(id=template_key, type="email").first()
    if not row:
        raise HTTPException(status_code=404, detail="Template not found")
    return _template_to_dict(row)


@router.put("/email-templates/{template_key}")
async def update_email_template(template_key: str, template: TemplateCreate, db: Session = Depends(get_db)):
    """Update an email template"""
    row = db.query(TemplateSetting).filter_by(id=template_key, type="email").first()
    if not row:
        row = TemplateSetting(id=template_key, type="email")
        db.add(row)
    row.name = template.name
    row.subject = template.subject or ""
    row.body = template.body or ""
    row.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(row)
    return _template_to_dict(row)


@router.post("/email-templates")
async def create_email_template(template: TemplateCreate, db: Session = Depends(get_db)):
    """Create a new email template"""
    if db.query(TemplateSetting).filter_by(id=template.key, type="email").first():
        raise HTTPException(status_code=400, detail="Template already exists")
    row = TemplateSetting(
        id=template.key,
        type="email",
        name=template.name,
        subject=template.subject or "",
        body=template.body or "",
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return _template_to_dict(row)


# ==================== LinkedIn Templates API ====================

@router.get("/linkedin-templates")
async def get_all_linkedin_templates(db: Session = Depends(get_db)):
    """Get all LinkedIn templates"""
    rows = db.query(TemplateSetting).filter_by(type="linkedin").order_by(TemplateSetting.name).all()
    return [_template_to_dict(r) for r in rows]


@router.get("/linkedin-templates/{template_key}")
async def get_linkedin_template(template_key: str, db: Session = Depends(get_db)):
    """Get a single LinkedIn template"""
    row = db.query(TemplateSetting).filter_by(id=template_key, type="linkedin").first()
    if not row:
        raise HTTPException(status_code=404, detail="Template not found")
    return _template_to_dict(row)


@router.put("/linkedin-templates/{template_key}")
async def update_linkedin_template(template_key: str, template: TemplateCreate, db: Session = Depends(get_db)):
    """Update a LinkedIn template"""
    row = db.query(TemplateSetting).filter_by(id=template_key, type="linkedin").first()
    if not row:
        row = TemplateSetting(id=template_key, type="linkedin")
        db.add(row)
    row.name = template.name
    row.message = template.message or ""
    row.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(row)
    return _template_to_dict(row)


@router.post("/linkedin-templates")
async def create_linkedin_template(template: TemplateCreate, db: Session = Depends(get_db)):
    """Create a new LinkedIn template"""
    if db.query(TemplateSetting).filter_by(id=template.key, type="linkedin").first():
        raise HTTPException(status_code=400, detail="Template already exists")
    row = TemplateSetting(
        id=template.key,
        type="linkedin",
        name=template.name,
        message=template.message or "",
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return _template_to_dict(row)


# ==================== Knowledge Base API ====================

@router.get("/knowledge/documents")
async def get_knowledge_documents(db: Session = Depends(get_db)):
    """Get all knowledge base documents"""
    rows = db.query(KnowledgeDocument).order_by(KnowledgeDocument.uploaded_at.desc()).all()
    return [_doc_to_dict(r) for r in rows]


@router.get("/knowledge/stats")
async def get_knowledge_stats(db: Session = Depends(get_db)):
    """Get knowledge base statistics"""
    from sqlalchemy import func
    total_docs = db.query(func.count(KnowledgeDocument.id)).scalar() or 0
    total_chunks = db.query(func.coalesce(func.sum(KnowledgeDocument.chunk_count), 0)).scalar()
    return KnowledgeStats(total_docs=total_docs, total_chunks=int(total_chunks))


@router.post("/knowledge/upload")
async def upload_knowledge_documents(
    files: List[UploadFile] = File(...),
    db: Session = Depends(get_db),
):
    """Upload documents to knowledge base"""
    uploaded = []
    for file in files:
        doc_id = f"doc_{datetime.now().strftime('%Y%m%d%H%M%S')}_{db.query(KnowledgeDocument).count()}"
        ext = file.filename.split(".")[-1].lower() if file.filename else "unknown"
        content = await file.read()
        estimated_chunks = max(1, len(content) // 1000)

        row = KnowledgeDocument(
            id=doc_id,
            filename=file.filename or "unknown",
            file_type=ext,
            chunk_count=estimated_chunks,
            status="ready",
        )
        db.add(row)
        uploaded.append(_doc_to_dict(row))

    db.commit()
    return {"uploaded_count": len(uploaded), "documents": uploaded}


@router.delete("/knowledge/documents/{doc_id}")
async def delete_knowledge_document(doc_id: str, db: Session = Depends(get_db)):
    """Delete a knowledge base document"""
    row = db.query(KnowledgeDocument).filter_by(id=doc_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Document not found")
    db.delete(row)
    db.commit()
    return {"success": True}


@router.post("/knowledge/reindex")
async def reindex_knowledge_base(db: Session = Depends(get_db)):
    """Reindex all documents in knowledge base"""
    rows = db.query(KnowledgeDocument).all()
    for row in rows:
        row.status = "ready"
    db.commit()
    return {"success": True, "reindexed": len(rows)}


# ==================== App Settings API ====================

@router.get("/app-settings")
async def get_all_app_settings(db: Session = Depends(get_db)):
    """Get all app settings"""
    rows = db.query(AppSetting).all()
    return {r.key: json.loads(r.value) for r in rows}


@router.get("/app-settings/{key}")
async def get_app_setting(key: str, db: Session = Depends(get_db)):
    """Get a single app setting"""
    row = db.query(AppSetting).filter_by(key=key).first()
    if not row:
        raise HTTPException(status_code=404, detail="Setting not found")
    return {"key": row.key, "value": json.loads(row.value)}


@router.put("/app-settings/{key}")
async def set_app_setting(key: str, body: AppSettingUpdate, db: Session = Depends(get_db)):
    """Create or update an app setting"""
    row = db.query(AppSetting).filter_by(key=key).first()
    if not row:
        row = AppSetting(key=key)
        db.add(row)
    row.value = body.value
    row.updated_at = datetime.utcnow()
    db.commit()
    return {"key": row.key, "value": json.loads(row.value)}
