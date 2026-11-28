"""Optional LLM with safe fallback. The response always says where the text came from."""
import httpx

from app.core.config import settings

SYSTEM = (
    "You are KisanVoice, an assistant for Indian farmers. Answer ONLY from the provided context. "
    "Be short and simple. Do not give pesticide brand names or doses. If the context does not "
    "answer the question, say so and suggest a local agriculture officer. Reply in the requested language."
)


def _prompt(question: str, context: str, lang: str, vision: str | None) -> str:
    language = "Hindi" if lang == "hi" else "English"
    return (f"Language: {language}\nPhoto analysis: {vision or 'none'}\n\n"
            f"Context:\n{context}\n\nFarmer's question: {question}")


def _gemini(prompt: str) -> str:
    r = httpx.post(
        f"https://generativelanguage.googleapis.com/v1beta/models/{settings.llm_model}:generateContent",
        headers={"x-goog-api-key": settings.gemini_api_key},
        json={"system_instruction": {"parts": [{"text": SYSTEM}]},
              "contents": [{"parts": [{"text": prompt}]}]},
        timeout=20)
    r.raise_for_status()
    return r.json()["candidates"][0]["content"]["parts"][0]["text"]


def _groq(prompt: str) -> str:
    r = httpx.post(
        "https://api.groq.com/openai/v1/chat/completions",
        headers={"Authorization": f"Bearer {settings.groq_api_key}"},
        json={"model": settings.llm_model,
              "messages": [{"role": "system", "content": SYSTEM}, {"role": "user", "content": prompt}]},
        timeout=20)
    r.raise_for_status()
    return r.json()["choices"][0]["message"]["content"]


def generate(question: str, context: str, lang: str, local_text: str, vision: str | None = None) -> dict:
    """Returns {"text", "source": "local" | "llm:<provider>", "fallback_reason"}."""
    provider = settings.llm_provider
    key = {"gemini": settings.gemini_api_key, "groq": settings.groq_api_key}.get(provider, "")
    if not provider or not key:
        return {"text": local_text, "source": "local", "fallback_reason": None}
    if not settings.llm_model:
        return {"text": local_text, "source": "local", "fallback_reason": "llm_model_not_set"}
    try:
        call = _gemini if provider == "gemini" else _groq
        return {"text": call(_prompt(question, context, lang, vision)),
                "source": f"llm:{provider}", "fallback_reason": None}
    except Exception as e:  # network, quota, bad key, bad response shape
        return {"text": local_text, "source": "local", "fallback_reason": type(e).__name__}
