import asyncio
import time

from openai import OpenAI, AuthenticationError, AsyncOpenAI, APIStatusError, APIConnectionError
from fastapi import HTTPException

from app.llm.llm_base import LLMProvider
from app.core.config import settings


class OpenAIProvider(LLMProvider):
    def __init__(self, model: str = "gpt-6-luna"):
        self.client = OpenAI(api_key=settings.OPENAI_API_KEY)
        self.model = model

    def ask(self, message: str) -> str:
        try:
            response = self.client.responses.create(
                model=self.model,  # Make sure model name is correct (e.g. gpt-4o-mini)
                input=[
                    { 
                        "role": "user", 
                        "content": [
                            {
                                "type": "input_text",
                                "text": message
                            },
                        ] 
                    }
                ]
            )
            return response.output_text

        except AuthenticationError:
            raise HTTPException(
                status_code=502,
                detail="LLM provider authentication failed"
            )

    def stream(self, messages):
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                stream=True
            )

            for chunk in response:

                if not chunk.choices:
                    continue

                content = chunk.choices[0].delta.content

                if content:
                    yield content

        except AuthenticationError:
            raise HTTPException(
                status_code=502,
                detail="LLM provider authentication failed"
            )
    
    async def check_health(self):
        start = time.perf_counter()

        try:
            response = await asyncio.wait_for(
                self.client.chat.completions.create(
                    model=self.model,
                    messages=[
                        {"role": "user", "content": "Reply with OK"}
                    ],
                    max_tokens=10,
                ),
                timeout=10,
            )

            latency_ms = round(
                (time.perf_counter() - start) * 1000
            )

            content = (
                response.choices[0].message.content
                if response.choices
                else None
            )

            return {
                "status": "healthy" if content else "unhealthy",
                "model": self.model,
                "latency_ms": latency_ms,
            }

        except asyncio.TimeoutError:
            return {"status": "unhealthy", "reason": "timeout"}

        except APIConnectionError:
            return {"status": "unhealthy", "reason": "connection_error"}

        except APIStatusError as exc:
            return {
                "status": "unhealthy",
                "reason": "provider_error",
                "provider_status": exc.status_code,
            }
