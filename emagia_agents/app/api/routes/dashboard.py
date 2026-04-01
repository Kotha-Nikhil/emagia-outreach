"""Dashboard API routes — stats and activity feed"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models.database import (
    get_db,
    AgentEvent,
    Prospect,
    Company,
    Campaign,
    KnowledgeDocument,
    CampaignStatus,
)

router = APIRouter()


@router.get("/stats")
async def get_dashboard_stats(db: Session = Depends(get_db)):
    """Aggregated dashboard statistics from the database."""
    leads_companies = db.query(func.count(Company.id)).scalar() or 0
    leads_prospects = db.query(func.count(Prospect.id)).scalar() or 0
    leads_discovered = leads_companies + leads_prospects

    def _count_events(event_type: str) -> int:
        return db.query(func.count(AgentEvent.id)).filter(
            AgentEvent.event_type == event_type
        ).scalar() or 0

    emails_generated = _count_events("email_generated") + _count_events("draft_created")
    emails_drafted = _count_events("gmail_draft_created")
    linkedin_generated = _count_events("linkedin_dm_generated") + _count_events("draft_created")
    intent_found = _count_events("intent_processed") + _count_events("intent_classified")

    active_campaigns = db.query(func.count(Campaign.id)).filter(
        Campaign.status == CampaignStatus.ACTIVE
    ).scalar() or 0

    knowledge_docs = db.query(func.count(KnowledgeDocument.id)).scalar() or 0

    return {
        "leads_discovered": leads_discovered,
        "leads_discovered_trend": "",
        "emails_generated": emails_generated,
        "emails_drafted_to_gmail": emails_drafted,
        "linkedin_messages_generated": linkedin_generated,
        "intent_signals_found": intent_found,
        "high_intent_signals": 0,
        "meetings_scheduled": 0,
        "meetings_this_week": 0,
        "active_campaigns": active_campaigns,
        "knowledge_docs_uploaded": knowledge_docs,
        "pipeline_summary": {
            "leads": leads_discovered,
            "contacted": emails_generated + linkedin_generated,
            "responded": 0,
            "meetings": 0,
            "conversion_rate": 0.0,
        },
    }


@router.get("/activity")
async def get_activity_feed(db: Session = Depends(get_db), limit: int = 20):
    """Return the most recent agent events for an activity feed."""
    rows = (
        db.query(AgentEvent)
        .order_by(AgentEvent.created_at.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": r.id,
            "agent_type": r.agent_type,
            "event_type": r.event_type,
            "payload": r.payload,
            "model_used": r.model_used,
            "latency_ms": r.latency_ms,
            "input_summary": r.input_summary,
            "output_summary": r.output_summary,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]
