"""Intent listener prompt builder"""
import logging

logger = logging.getLogger(__name__)


def _load_product_catalog() -> str:
    """Load product names and descriptions from the DB for prompt injection."""
    try:
        from app.prompts.templates import get_all_products
        products = get_all_products()
        if not products:
            return "(No products configured yet.)"
        lines = []
        for key, p in products.items():
            lines.append(f"- {p['name']}: {p.get('description', '')[:200]}")
        return "\n".join(lines)
    except Exception as e:
        logger.debug("Could not load product catalog for prompt: %s", e)
        return "(Product catalog unavailable.)"


def build_intent_classification_prompt(item_text: str, keywords: list) -> str:
    """Build prompt for intent classification"""

    product_catalog = _load_product_catalog()

    prompt = f"""You are an intent classification system for Emagia, an enterprise autonomous finance company specializing in Order-to-Cash (O2C) solutions.

OUR PRODUCTS:
{product_catalog}

PROBLEM CATEGORIES WE SOLVE:
- Accounts Receivable Automation
- Collections Management
- Cash Application
- Credit Risk Management
- Deductions Management
- Order Management
- Cash Flow Forecasting
- Document Processing (IDP)
- B2B Payments
- Generative AI for Finance

KEYWORDS TO MATCH: {', '.join(keywords)}

CONTENT TO ANALYZE:
{item_text}

INSTRUCTIONS:
1. Determine if this content shows INTENT (someone discussing problems our products solve)
2. Score intent from 1-5 (1=no intent, 5=strong buying/pain signal)
3. Map to the most relevant problem category from the list above
4. Map to the most relevant product from our catalog
5. Assess urgency (high/medium/low) based on language and context

Return JSON:
{{
  "is_relevant": true/false,
  "intent_score": 1-5,
  "problem_category": "category name",
  "related_product": "product name",
  "urgency": "high/medium/low",
  "reasoning": "brief explanation"
}}"""

    return prompt
