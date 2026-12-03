import asyncio
import random
from email.utils import parsedate_to_datetime
from datetime import datetime, timezone
from typing import Any, Awaitable, Callable

import httpx

from .rate_limiter import SlidingWindowRateLimiter


def _retry_after(response: httpx.Response | None, attempt: int) -> float:
    if response is not None:
        value = response.headers.get("retry-after")
        if value:
            try:
                return min(60.0, max(0.0, float(value)))
            except ValueError:
                try:
                    target = parsedate_to_datetime(value)
                    if target.tzinfo is None:
                        target = target.replace(tzinfo=timezone.utc)
                    return min(60.0, max(0.0, (target - datetime.now(timezone.utc)).total_seconds()))
                except Exception:
                    pass
    return min(20.0, (2 ** attempt) + random.uniform(0.1, 0.8))


class ProviderClient:
    """Shared provider gate: RPM, concurrency, timeout and bounded 429/5xx retries."""

    def __init__(self, rpm: int = 10, concurrency: int = 2, retries: int = 3, timeout: float = 20):
        self.limiter = SlidingWindowRateLimiter(rpm, concurrency)
        self.retries = retries
        self.timeout = timeout

    async def call(self, operation: Callable[[], Awaitable[Any]], retries: int | None = None) -> Any:
        last_error: Exception | None = None
        retry_count = self.retries if retries is None else max(0, retries)
        for attempt in range(retry_count + 1):
            await self.limiter.acquire()
            async with self.limiter.semaphore:
                try:
                    return await asyncio.wait_for(operation(), timeout=self.timeout)
                except httpx.HTTPStatusError as exc:
                    last_error = exc
                    status = exc.response.status_code
                    if status not in (429, 500, 502, 503, 504) or attempt >= retry_count:
                        raise
                    delay = _retry_after(exc.response, attempt)
                except (httpx.TimeoutException, asyncio.TimeoutError) as exc:
                    last_error = exc
                    if attempt >= retry_count:
                        raise
                    delay = min(20.0, (2 ** attempt) + random.uniform(0.1, 0.8))
            await asyncio.sleep(delay)
        raise last_error or RuntimeError("Provider call failed")
