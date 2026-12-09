import os

from collections import deque
from math import ceil
from threading import Lock
from time import monotonic

from fastapi import Depends, HTTPException, Request

from security import current_user

# ==================================================
# THREAD-SAFE IN-MEMORY RATE LIMITER
# ==================================================

class RateLimiter:

    def __init__(self, max_keys=10000):

        self.requests = {}
        self.lock = Lock()
        self.max_keys = max_keys
        self.last_cleanup = monotonic()

    def check(
        self,
        key,
        limit,
        window_seconds
    ):

        with self.lock:

            now = monotonic()

            # Periodically remove expired records.

            if now - self.last_cleanup >= 60:

                expired_keys = []

                for stored_key, record in self.requests.items():

                    timestamps, window = record

                    while timestamps and (
                        now - timestamps[0] >= window
                    ):
                        timestamps.popleft()

                    if not timestamps:
                        expired_keys.append(stored_key)

                for expired_key in expired_keys:
                    self.requests.pop(expired_key, None)

                self.last_cleanup = now

            # Prevent unlimited memory growth.

            if key not in self.requests:

                if len(self.requests) >= self.max_keys:

                    raise HTTPException(
                        status_code=503,
                        detail=(
                            "Server is temporarily busy. "
                            "Please try again later."
                        )
                    )

                self.requests[key] = (
                    deque(),
                    window_seconds
                )

            timestamps, _ = self.requests[key]

            # Remove requests outside the time window.

            while timestamps and (
                now - timestamps[0] >= window_seconds
            ):
                timestamps.popleft()

            # Reject requests exceeding the limit.

            if len(timestamps) >= limit:

                retry_after = max(
                    1,
                    ceil(
                        window_seconds
                        - (now - timestamps[0])
                    )
                )

                raise HTTPException(
                    status_code=429,
                    detail=(
                        "Too many requests. "
                        f"Please retry after {retry_after} seconds."
                    ),
                    headers={
                        "Retry-After": str(retry_after)
                    }
                )

            timestamps.append(now)

limiter = RateLimiter()

PUBLIC_DEMO_MODE = (
    os.getenv("PUBLIC_DEMO_MODE", "false").lower() == "true"
)

# ==================================================
# IP-BASED RATE LIMITING
# ==================================================

def ip_rate_limit(
    scope,
    limit,
    window_seconds
):

    def dependency(request: Request):

        ip_address = (
            request.client.host
            if request.client
            else "unknown"
        )

        key = (
            "ip",
            scope,
            ip_address
        )

        limiter.check(
            key,
            limit,
            window_seconds
        )

    return dependency

# ==================================================
# AUTHENTICATED USER RATE LIMITING
# ==================================================

def user_rate_limit(
    scope,
    limit,
    window_seconds
):

    def dependency(
        user=Depends(current_user)
    ):

        key = (
            "user",
            scope,
            user.id
        )

        limiter.check(
            key,
            limit,
            window_seconds
        )

    return dependency

# ==================================================
# CONFIGURED RATE LIMITS
# ==================================================

login_limit = ip_rate_limit(
    "login",
    10,
    60
)

register_limit = ip_rate_limit(
    "register",
    5,
    300
)

ai_limit = user_rate_limit(
    "ai_agents",
    5 if PUBLIC_DEMO_MODE else 15,
    60
)

orchestrator_limit = user_rate_limit(
    "orchestrator",
    2 if PUBLIC_DEMO_MODE else 3,
    300
)

compiler_limit = user_rate_limit(
    "compiler",
    10,
    60
)

resume_upload_limit = user_rate_limit(
    "resume_upload",
    5,
    60
)