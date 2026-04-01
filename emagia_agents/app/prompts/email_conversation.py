"""Email conversation prompt builder"""
import logging
from app.models.schemas import CompanyContext

logger = logging.getLogger(__name__)


def _load_product_context(product_key: str = None) -> str:
    """Load selected product's features and pain points from the DB."""
    if not product_key:
        return ""
    try:
        from app.prompts.templates import get_product_info
        product = get_product_info(product_key)
        if not product or product.get("name") == "Our Product":
            return ""
        parts = [f"SELECTED PRODUCT: {product['name']}"]
        if product.get("description"):
            parts.append(f"Description: {product['description']}")
        if product.get("key_features"):
            features = product["key_features"]
            if isinstance(features, list) and features:
                parts.append("Key capabilities: " + "; ".join(features[:5]))
        if product.get("pain_points"):
            pains = product["pain_points"]
            if isinstance(pains, list) and pains:
                parts.append("Problems it solves: " + "; ".join(pains[:4]))
        return "\n".join(parts)
    except Exception as e:
        logger.debug("Could not load product context: %s", e)
        return ""


def _load_company_context() -> str:
    """Load company profile from AppSetting for the prompt."""
    try:
        import json
        from app.models.database import SessionLocal, AppSetting
        db = SessionLocal()
        try:
            row = db.query(AppSetting).filter_by(key="company_profile").first()
            if not row:
                return ""
            profile = json.loads(row.value)
            parts = [
                f"OUR COMPANY: {profile.get('name', 'Emagia')} -- {profile.get('tagline', '')}",
            ]
            stats = profile.get("stats", {})
            if stats:
                parts.append(f"Track record: {stats.get('ar_processed', '')} in AR processed across {stats.get('countries', '')} countries")
            outcomes = profile.get("key_outcomes", {})
            if outcomes:
                parts.append(
                    f"Customer outcomes: {outcomes.get('dso_reduction', '')} DSO reduction, "
                    f"{outcomes.get('auto_cash_application', '')} auto cash application, "
                    f"{outcomes.get('customer_onboarding_speed', '')} onboarding"
                )
            recognition = profile.get("recognition", [])
            if recognition:
                parts.append(f"Recognition: {'; '.join(recognition[:2])}")
            return "\n".join(parts)
        finally:
            db.close()
    except Exception as e:
        logger.debug("Could not load company context: %s", e)
        return ""


def build_email_prompt(
    prospect,
    company_context: CompanyContext,
    conversation_stage: str,
    thread_summary: str = None,
    rag_context: str = "",
    product_key: str = None,
) -> str:
    """Build prompt for email generation"""

    stage_value = conversation_stage.value if hasattr(conversation_stage, 'value') else conversation_stage

    prospect_name = getattr(prospect, 'name', 'Unknown')
    prospect_title = getattr(prospect, 'title', None) or "Not specified"
    prospect_problem = getattr(prospect, 'problem_category', None) or "General finance automation"

    company_info = _load_company_context()
    product_info = _load_product_context(product_key)

    prompt = f"""You are a B2B sales professional writing a professional email for Emagia, an enterprise autonomous finance company.

{company_info}

PROSPECT:
- Name: {prospect_name}
- Title: {prospect_title}
- Company: {company_context.name}
- Industry: {company_context.industry or "Not specified"}
- Problem Category: {prospect_problem}

CONVERSATION STAGE: {stage_value}

"""

    if product_info:
        prompt += f"{product_info}\n\n"

    if rag_context:
        prompt += f"ADDITIONAL PRODUCT KNOWLEDGE:\n{rag_context}\n\n"

    if thread_summary:
        prompt += f"PREVIOUS EMAIL THREAD:\n{thread_summary}\n\n"

    stage_guidance = {
        "not_contacted": "Focus on problem awareness and insight. Reference a specific pain point the prospect likely faces. Introduce Emagia briefly.",
        "first_touch_sent": "Follow up gently. Provide value -- cite a real stat (e.g., 30%+ DSO reduction, 95% auto-cash posting) or reference a relevant capability.",
        "replied": "Respond to their specific question or concern. Move toward a demo or brief call.",
        "meeting_booked": "Confirm meeting details and prepare them for the conversation. Mention what you'll cover.",
    }

    prompt += f"""INSTRUCTIONS:
1. Write a SHORT, CLEAR B2B email (3-4 paragraphs max)
2. Stage guidance: {stage_guidance.get(stage_value, "Professional follow-up")}
3. Focus on ONE main idea per email
4. Reference specific Emagia capabilities and outcomes where relevant
5. For early stage: Focus on the prospect's likely pain point and how Emagia solves it
6. For later stage: Focus on demo, specific use case, or next step
7. Always include an easy way to say "no" or "not now"
8. Use professional but conversational tone
9. Include a clear, soft call-to-action

Return the email in this JSON format:
{{
  "subject": "Subject line (max 60 chars)",
  "body_text": "Plain text version",
  "body_html": "HTML version (simple, clean)",
  "call_to_action": "CTA text"
}}"""

    return prompt
