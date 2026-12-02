
from langchain_google_genai import ChatGoogleGenerativeAI

from app.core.config import settings


llm = ChatGoogleGenerativeAI(
    model="gemini-3.5-flash-lite",
    google_api_key=settings.google_api_key,
    max_retries=2,
    timeout=90,
)


def generate_llm_response(prompt: str) -> str:
    """Generate a plain-text AI response using Google Gemini."""

    if not prompt or not prompt.strip():
        raise ValueError("Prompt cannot be empty")

    response = llm.invoke(prompt)
    content = response.content

    if isinstance(content, str):
        return content.strip()

    if isinstance(content, list):
        text_parts = [
            item["text"]
            for item in content
            if isinstance(item, dict)
            and item.get("type") == "text"
            and isinstance(item.get("text"), str)
        ]
        return "\n".join(text_parts).strip()

    raise TypeError("Gemini returned an unsupported response format")
