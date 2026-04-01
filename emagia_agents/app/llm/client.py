"""LLM client with provider switching (Ollama / Google Gemini / OpenAI)"""
import httpx
from typing import Optional, List, Dict, Any
from app.config import settings
import json
import re
import logging

logger = logging.getLogger(__name__)


class BaseLLMClient:
    """Abstract base for LLM provider clients."""

    def chat_completion(
        self,
        messages: List[Dict[str, str]],
        system_prompt: Optional[str] = None,
        temperature: float = 0.7,
        json_mode: bool = False,
    ) -> str:
        raise NotImplementedError

    def structured_completion(
        self,
        prompt: str,
        system_prompt: str,
        schema_description: Optional[str] = None,
        temperature: float = 0.3,
    ) -> Dict[str, Any]:
        full_system = system_prompt
        if schema_description:
            full_system += f"\n\nExpected JSON schema:\n{schema_description}"

        messages = [{"role": "user", "content": prompt}]
        raw_response = self.chat_completion(
            messages=messages,
            system_prompt=full_system,
            temperature=temperature,
            json_mode=True,
        )
        return _parse_json_response(raw_response)


class OllamaClient(BaseLLMClient):
    """Client for the Ollama local LLM API."""

    def __init__(self, base_url: str = "http://localhost:11434", model: str = "llama3"):
        self.base_url = base_url
        self.model = model
        self.client = httpx.Client(timeout=120.0)

    def chat_completion(
        self,
        messages: List[Dict[str, str]],
        system_prompt: Optional[str] = None,
        temperature: float = 0.7,
        json_mode: bool = False,
    ) -> str:
        formatted_messages = []
        effective_system = system_prompt or ""

        if json_mode:
            json_instruction = (
                "Respond with STRICT JSON only. No markdown, no code blocks, "
                "no explanations. Just the raw JSON object."
            )
            effective_system = f"{effective_system}\n\n{json_instruction}" if effective_system else json_instruction

        if effective_system:
            formatted_messages.append({"role": "system", "content": effective_system})

        formatted_messages.extend(messages)

        payload = {
            "model": self.model,
            "messages": formatted_messages,
            "stream": False,
            "options": {"temperature": temperature},
        }

        try:
            response = self.client.post(f"{self.base_url}/api/chat", json=payload)
            response.raise_for_status()
            result = response.json()
            return result.get("message", {}).get("content", "")
        except Exception as e:
            raise Exception(f"Ollama API error: {e}")


class GeminiClient(BaseLLMClient):
    """Client for Google Gemini (Generative AI) API."""

    def __init__(self, api_key: str, model: str = "gemini-2.0-flash"):
        self.api_key = api_key
        self.model = model
        self.base_url = "https://generativelanguage.googleapis.com/v1beta"
        self.client = httpx.Client(timeout=120.0)

    def chat_completion(
        self,
        messages: List[Dict[str, str]],
        system_prompt: Optional[str] = None,
        temperature: float = 0.7,
        json_mode: bool = False,
    ) -> str:
        effective_system = system_prompt or ""
        if json_mode:
            json_instruction = (
                "Respond with STRICT JSON only. No markdown, no code blocks, "
                "no explanations. Just the raw JSON object."
            )
            effective_system = f"{effective_system}\n\n{json_instruction}" if effective_system else json_instruction

        contents: List[Dict[str, Any]] = []
        for msg in messages:
            role = "user" if msg["role"] in ("user", "system") else "model"
            contents.append({"role": role, "parts": [{"text": msg["content"]}]})

        payload: Dict[str, Any] = {
            "contents": contents,
            "generationConfig": {"temperature": temperature},
        }
        if effective_system:
            payload["systemInstruction"] = {"parts": [{"text": effective_system}]}
        if json_mode:
            payload["generationConfig"]["responseMimeType"] = "application/json"

        url = f"{self.base_url}/models/{self.model}:generateContent?key={self.api_key}"

        try:
            response = self.client.post(url, json=payload)
            response.raise_for_status()
            data = response.json()
            candidates = data.get("candidates", [])
            if candidates:
                parts = candidates[0].get("content", {}).get("parts", [])
                if parts:
                    return parts[0].get("text", "")
            return ""
        except Exception as e:
            raise Exception(f"Gemini API error: {e}")


class OpenAIClient(BaseLLMClient):
    """Client for the OpenAI Chat Completions API."""

    def __init__(self, api_key: str, model: str = "gpt-4o-mini"):
        self.api_key = api_key
        self.model = model
        self.client = httpx.Client(timeout=120.0)

    def chat_completion(
        self,
        messages: List[Dict[str, str]],
        system_prompt: Optional[str] = None,
        temperature: float = 0.7,
        json_mode: bool = False,
    ) -> str:
        formatted_messages = []
        effective_system = system_prompt or ""

        if json_mode:
            json_instruction = (
                "Respond with STRICT JSON only. No markdown, no code blocks, "
                "no explanations. Just the raw JSON object."
            )
            effective_system = f"{effective_system}\n\n{json_instruction}" if effective_system else json_instruction

        if effective_system:
            formatted_messages.append({"role": "system", "content": effective_system})
        formatted_messages.extend(messages)

        payload: Dict[str, Any] = {
            "model": self.model,
            "messages": formatted_messages,
            "temperature": temperature,
        }
        if json_mode:
            payload["response_format"] = {"type": "json_object"}

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

        try:
            response = self.client.post(
                "https://api.openai.com/v1/chat/completions",
                json=payload,
                headers=headers,
            )
            response.raise_for_status()
            data = response.json()
            return data["choices"][0]["message"]["content"]
        except Exception as e:
            raise Exception(f"OpenAI API error: {e}")


def _parse_json_response(raw: str) -> Dict[str, Any]:
    """Clean and parse a JSON string from an LLM response."""
    cleaned = raw.strip()

    if cleaned.startswith("```"):
        cleaned = cleaned.split("```")[1]
        if cleaned.startswith("json"):
            cleaned = cleaned[4:]
        cleaned = cleaned.strip()

    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        start = cleaned.find("{")
        if start >= 0:
            brace_count = 0
            end = start
            for i in range(start, len(cleaned)):
                if cleaned[i] == "{":
                    brace_count += 1
                elif cleaned[i] == "}":
                    brace_count -= 1
                    if brace_count == 0:
                        end = i + 1
                        break
            if end > start:
                try:
                    candidate = cleaned[start:end]
                    candidate = re.sub(r",\s*}", "}", candidate)
                    candidate = re.sub(r",\s*]", "]", candidate)
                    return json.loads(candidate)
                except Exception:
                    pass
        raise Exception(f"Failed to parse JSON from LLM response: {cleaned[:200]}")


def _build_llm_client() -> BaseLLMClient:
    """Build the appropriate LLM client based on settings.llm_provider."""
    provider = getattr(settings, "llm_provider", "ollama").lower()

    if provider == "google":
        api_key = getattr(settings, "google_api_key", None)
        if not api_key:
            logger.warning("google_api_key not set; falling back to Ollama")
        else:
            logger.info("Using Google Gemini LLM provider")
            return GeminiClient(api_key=api_key)

    if provider == "openai":
        api_key = getattr(settings, "openai_api_key", None)
        if not api_key:
            logger.warning("openai_api_key not set; falling back to Ollama")
        else:
            logger.info("Using OpenAI LLM provider")
            return OpenAIClient(api_key=api_key)

    logger.info("Using Ollama LLM provider (model=%s)", getattr(settings, "ollama_model", "llama3"))
    return OllamaClient(
        base_url=getattr(settings, "ollama_base_url", "http://localhost:11434"),
        model=getattr(settings, "ollama_model", "llama3"),
    )


# Global LLM client instance -- respects LLM_PROVIDER env var
llm_client = _build_llm_client()
