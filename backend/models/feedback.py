from dataclasses import dataclass, field
from datetime import datetime, timezone


@dataclass
class Feedback:
    complaint_id: str
    user_id: str
    rating: int         # 1–5 stars
    comment: str
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
