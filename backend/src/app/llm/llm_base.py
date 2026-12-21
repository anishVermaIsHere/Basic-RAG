import asyncio
import time

from openai import AsyncOpenAI, APIStatusError, APIConnectionError

from abc import ABC, abstractmethod


class LLMProvider(ABC):

    @abstractmethod
    def ask(self, message: str) -> str:
        pass

    @abstractmethod
    def stream(self, message: str):
        pass

    def check_health(self):
        pass