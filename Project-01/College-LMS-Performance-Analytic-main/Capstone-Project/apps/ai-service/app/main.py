from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI(title="College LMS AI Service", version="0.1.0")

class AskRequest(BaseModel):
    question: str = Field(min_length=3, max_length=4000)

@app.get("/health")
def health():
    return {"status": "ok", "service": "college-lms-ai"}

@app.post("/api/v1/assistant/ask")
def ask(payload: AskRequest):
    # Deterministic educational fallback. Replace with a local Ollama or approved LLM adapter.
    q = payload.question.strip()
    answer = (
        f"Let's understand this step by step.\n\n"
        f"Topic: {q}\n\n"
        "1. Start with the definition and identify the key concepts.\n"
        "2. Connect each concept to a practical college or industry example.\n"
        "3. Draw a simple diagram or work through a small example.\n"
        "4. Summarize the important points and test your understanding with practice questions.\n\n"
        "This is the starter assistant response. Connect a language model provider to generate topic-specific explanations."
    )
    return {"answer": answer, "mode": "starter-fallback"}
