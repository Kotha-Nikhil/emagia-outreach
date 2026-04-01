"""Agent API routes"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Dict, Any
from app.models.schemas import (
    LinkedInDMInput,
    LinkedInDMOutput,
    EmailConversationInput,
    EmailConversationOutput,
    IntentListenerInput,
    IntentListenerOutput,
)
from app.agents import LinkedInDMAgent, EmailConversationAgent, IntentListenerAgent
from app.rag.vector_store import VectorStore
from app.models.database import get_db, ProductSetting, TemplateSetting
import json

router = APIRouter()


def get_vector_store():
    """Dependency for vector store"""
    return VectorStore()


@router.get("/products")
async def list_products(db: Session = Depends(get_db)) -> List[Dict[str, Any]]:
    """List available products for selection"""
    rows = db.query(ProductSetting).order_by(ProductSetting.name).all()
    return [
        {
            "key": r.id,
            "name": r.name,
            "short_name": r.short_name or "",
            "description": (r.description[:100] + "...") if r.description and len(r.description) > 100 else (r.description or ""),
        }
        for r in rows
    ]


@router.get("/email-templates")
async def list_email_templates(db: Session = Depends(get_db)) -> List[Dict[str, str]]:
    """List available email templates"""
    rows = db.query(TemplateSetting).filter_by(type="email").order_by(TemplateSetting.name).all()
    return [{"key": r.id, "name": r.name} for r in rows]


@router.get("/linkedin-templates")
async def list_linkedin_templates(db: Session = Depends(get_db)) -> List[Dict[str, str]]:
    """List available LinkedIn message templates"""
    rows = db.query(TemplateSetting).filter_by(type="linkedin").order_by(TemplateSetting.name).all()
    return [{"key": r.id, "name": r.name} for r in rows]


@router.post("/linkedin-dm", response_model=LinkedInDMOutput)
async def generate_linkedin_dm(
    input_data: LinkedInDMInput,
    db: Session = Depends(get_db),
    vector_store: VectorStore = Depends(get_vector_store),
):
    """Generate a personalized LinkedIn DM"""
    agent = LinkedInDMAgent(db=db, vector_store=vector_store)
    try:
        output = agent.process(input_data)
        return output
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/email-conversation", response_model=EmailConversationOutput)
async def generate_email(
    input_data: EmailConversationInput,
    db: Session = Depends(get_db),
    vector_store: VectorStore = Depends(get_vector_store),
):
    """Generate a professional email"""
    agent = EmailConversationAgent(db=db, vector_store=vector_store)
    try:
        output = agent.process(input_data)
        return output
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/intent-listener", response_model=IntentListenerOutput)
async def process_intent(
    input_data: IntentListenerInput,
    db: Session = Depends(get_db),
    vector_store: VectorStore = Depends(get_vector_store),
):
    """Process intent signals from feeds"""
    agent = IntentListenerAgent(db=db, vector_store=vector_store)
    try:
        output = agent.process(input_data)
        return output
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
