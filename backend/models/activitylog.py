from dataclasses import dataclass, field
from datetime import datetime, timezone


@dataclass
class ActivityLog:
    user_id: str
    action: str
    complaint_id: str = None
    timestamp: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    details: str = None
