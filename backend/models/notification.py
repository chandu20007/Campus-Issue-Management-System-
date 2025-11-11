from dataclasses import dataclass, field
from datetime import datetime, timezone


@dataclass
class Notification:
    user_id: str
    message: str
    complaint_id: str = None
    is_read: bool = False
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
