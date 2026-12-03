import asyncio
import time
from collections import deque


class SlidingWindowRateLimiter:
    """Process-local RPM limiter. Use Redis for multi-worker/multi-instance deployments."""

    def __init__(self, requests_per_minute: int, concurrency: int):
        self.rpm = max(1, requests_per_minute)
        self.timestamps: deque[float] = deque()
        self.lock = asyncio.Lock()
        self.semaphore = asyncio.Semaphore(max(1, concurrency))

    async def acquire(self) -> None:
        while True:
            async with self.lock:
                now = time.monotonic()
                while self.timestamps and now - self.timestamps[0] >= 60:
                    self.timestamps.popleft()
                if len(self.timestamps) < self.rpm:
                    self.timestamps.append(now)
                    return
                wait_for = max(0.05, 60 - (now - self.timestamps[0]))
            await asyncio.sleep(wait_for)
