"""Prospect enrichment — gathers additional context for personalized outreach."""
import logging
from typing import Optional

logger = logging.getLogger(__name__)


class ProspectEnricher:
    """
    Gathers prospect-specific context from multiple sources
    to inject into outreach generation prompts.
    """

    def __init__(self, web_search_service=None):
        self._web_search = web_search_service

    async def enrich(self, prospect: dict) -> dict:
        """
        Given basic prospect info, gather enrichment data.
        Each sub-search is wrapped so failures don't block generation.
        """
        context = {}
        context["recent_company_news"] = await self._search_company_news(
            prospect.get("company_name"), prospect.get("domain")
        )
        context["industry_context"] = await self._search_industry_trends(
            prospect.get("industry")
        )
        context["hiring_signals"] = await self._check_hiring_signals(
            prospect.get("company_name")
        )
        context["tech_signals"] = await self._check_tech_stack(
            prospect.get("domain")
        )
        context["social_signals"] = await self._get_social_signals(
            prospect.get("name"), prospect.get("company_name")
        )
        return context

    async def _search_company_news(self, company: Optional[str], domain: Optional[str]) -> str:
        if not company:
            return ""
        try:
            if self._web_search:
                results = self._web_search.search_all(f"{company} news", max_results=3)
                if results:
                    return "; ".join([r.get("title", "") for r in results[:3]])
        except Exception as e:
            logger.debug("Company news enrichment failed: %s", e)
        return ""

    async def _search_industry_trends(self, industry: Optional[str]) -> str:
        if not industry:
            return ""
        try:
            if self._web_search:
                results = self._web_search.search_all(f"{industry} trends 2025", max_results=2)
                if results:
                    return "; ".join([r.get("title", "") for r in results[:2]])
        except Exception as e:
            logger.debug("Industry trends enrichment failed: %s", e)
        return ""

    async def _check_hiring_signals(self, company: Optional[str]) -> str:
        if not company:
            return ""
        try:
            if self._web_search:
                results = self._web_search.search_all(
                    f"{company} hiring finance OR CFO OR accounts receivable", max_results=2
                )
                if results:
                    return "; ".join([r.get("title", "") for r in results[:2]])
        except Exception as e:
            logger.debug("Hiring signals enrichment failed: %s", e)
        return ""

    async def _check_tech_stack(self, domain: Optional[str]) -> str:
        """Placeholder for tech stack discovery (e.g. BuiltWith API)."""
        return ""

    async def _get_social_signals(self, name: Optional[str], company: Optional[str]) -> str:
        if not name and not company:
            return ""
        try:
            if self._web_search:
                query = f"{name} {company}" if name and company else (name or company)
                results = self._web_search.search_all(query, max_results=2)
                if results:
                    return "; ".join([r.get("title", "") for r in results[:2]])
        except Exception as e:
            logger.debug("Social signals enrichment failed: %s", e)
        return ""

    def format_context(self, enrichment: dict) -> str:
        """Format enrichment data into a prompt-ready string."""
        sections = []
        if enrichment.get("recent_company_news"):
            sections.append(f"- Recent company news: {enrichment['recent_company_news']}")
        if enrichment.get("industry_context"):
            sections.append(f"- Industry trends: {enrichment['industry_context']}")
        if enrichment.get("hiring_signals"):
            sections.append(f"- Hiring signals: {enrichment['hiring_signals']}")
        if enrichment.get("tech_signals"):
            sections.append(f"- Tech stack: {enrichment['tech_signals']}")
        if enrichment.get("social_signals"):
            sections.append(f"- Social activity: {enrichment['social_signals']}")
        return "\n".join(sections) if sections else ""
