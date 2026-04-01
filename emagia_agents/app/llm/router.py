"""LLM router – per-agent model configuration with DB → env → global fallback."""
import os
import logging
from typing import Dict, Tuple

from app.llm.client import BaseLLMClient, OllamaClient, GeminiClient, OpenAIClient
from app.models.database import AppSetting, SessionLocal
from app.config import settings

logger = logging.getLogger(__name__)


class LLMRouter:
    AGENT_CONFIG_KEYS: Dict[str, Tuple[str, str]] = {
        "email": ("LLM_EMAIL_PROVIDER", "LLM_EMAIL_MODEL"),
        "linkedin": ("LLM_LINKEDIN_PROVIDER", "LLM_LINKEDIN_MODEL"),
        "intent": ("LLM_INTENT_PROVIDER", "LLM_INTENT_MODEL"),
        "lead_scoring": ("LLM_LEAD_SCORING_PROVIDER", "LLM_LEAD_SCORING_MODEL"),
        "enrichment": ("LLM_ENRICHMENT_PROVIDER", "LLM_ENRICHMENT_MODEL"),
    }

    def get_llm(self, agent_type: str) -> BaseLLMClient:
        provider = None
        model = None

        db = SessionLocal()
        try:
            prov_row = db.query(AppSetting).filter(
                AppSetting.key == f"llm_{agent_type}_provider"
            ).first()
            model_row = db.query(AppSetting).filter(
                AppSetting.key == f"llm_{agent_type}_model"
            ).first()
            if prov_row:
                provider = prov_row.value
            if model_row:
                model = model_row.value
        except Exception:
            logger.debug("Could not read AppSetting for agent %s", agent_type)
        finally:
            db.close()

        if not provider and agent_type in self.AGENT_CONFIG_KEYS:
            prov_env, model_env = self.AGENT_CONFIG_KEYS[agent_type]
            provider = os.environ.get(prov_env) or provider
            model = os.environ.get(model_env) or model

        if not provider:
            provider = os.environ.get("LLM_PROVIDER") or getattr(settings, "llm_provider", "ollama")
        if not model:
            model = os.environ.get("LLM_MODEL")

        provider = (provider or "ollama").lower()

        if provider == "google":
            api_key = getattr(settings, "google_api_key", None)
            if not api_key:
                logger.warning("google_api_key not set; falling back to Ollama")
            else:
                return GeminiClient(api_key=api_key, model=model or "gemini-2.0-flash")

        if provider == "openai":
            api_key = getattr(settings, "openai_api_key", None)
            if not api_key:
                logger.warning("openai_api_key not set; falling back to Ollama")
            else:
                return OpenAIClient(api_key=api_key, model=model or "gpt-4o-mini")

        return OllamaClient(
            base_url=getattr(settings, "ollama_base_url", "http://localhost:11434"),
            model=model or getattr(settings, "ollama_model", "llama3"),
        )


llm_router = LLMRouter()
