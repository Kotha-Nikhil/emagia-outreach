"""Lead scoring engine with FIT/TIMING/ACCESS/INTENT dimensions."""
import json
import logging
from typing import Optional

logger = logging.getLogger(__name__)


class LeadScorer:
    """
    Scores leads across 4 dimensions (1-10 each):
    - FIT: How well the company matches ideal customer profile
    - TIMING: Signals suggesting they need a solution now
    - ACCESS: Can we reach the right decision maker
    - INTENT: Have they shown buying behavior
    """

    def score_lead(self, company: dict, contacts: list = None, signals: dict = None) -> dict:
        contacts = contacts or []
        signals = signals or {}

        fit = self._score_fit(company)
        timing = self._score_timing(signals)
        access = self._score_access(contacts)
        intent = self._score_intent(signals)
        total = round((fit + timing + access + intent) / 4, 1)

        return {
            "total_score": total,
            "fit": fit,
            "timing": timing,
            "access": access,
            "intent": intent,
            "tier": "A" if total >= 7 else "B" if total >= 4 else "C",
            "recommended_action": self._recommend_action(total, timing, intent),
        }

    def _score_fit(self, company: dict) -> int:
        score = 5
        emp = company.get("employee_count", "")
        if emp:
            try:
                parts = emp.replace("+", "").split("-")
                low = int(parts[0].strip().replace(",", ""))
                if 100 <= low <= 5000:
                    score += 2
                elif low < 50 or low > 10000:
                    score -= 2
            except (ValueError, IndexError):
                pass
        if company.get("industry"):
            score += 1
        if company.get("website"):
            score += 1
        return min(max(score, 1), 10)

    def _score_timing(self, signals: dict) -> int:
        score = 3
        if signals.get("recent_funding"):
            score += 3
        if signals.get("hiring_finance"):
            score += 2
        if signals.get("leadership_change"):
            score += 2
        return min(max(score, 1), 10)

    def _score_access(self, contacts: list) -> int:
        score = 2
        for c in contacts:
            title = (c.get("title") or "").lower()
            if any(t in title for t in ["cfo", "cro", "ceo", "coo"]):
                score += 3
                break
            elif any(t in title for t in ["vp", "vice president", "director"]):
                score += 2
                break
        for c in contacts:
            if c.get("email"):
                score += 2
                break
        for c in contacts:
            if c.get("linkedin_url"):
                score += 1
                break
        return min(max(score, 1), 10)

    def _score_intent(self, signals: dict) -> int:
        score = 1
        if signals.get("social_post_pain_point"):
            score += 4
        if signals.get("competitor_mentioned"):
            score += 2
        if signals.get("content_engagement"):
            score += 2
        if signals.get("event_attendance"):
            score += 1
        return min(max(score, 1), 10)

    def _recommend_action(self, total: float, timing: int, intent: int) -> str:
        if total >= 7 and timing >= 7:
            return "IMMEDIATE: High-fit, high-timing. Send personalized outreach today."
        elif total >= 7:
            return "NURTURE: Great fit but no urgency signal. Add to drip sequence."
        elif intent >= 7:
            return "RESPOND: Showing intent. Research and reach out within 48h."
        else:
            return "MONITOR: Add to watchlist. Re-score monthly."


lead_scorer = LeadScorer()
