from dataclasses import dataclass, field
from datetime import datetime, timezone


@dataclass
class Complaint:
    user_id: str
    title: str
    description: str
    department: str = None                # department (AI or explicit)
    priority: str = "Medium"            # set by AI
    status: str = "Pending"             # Pending, In Progress, Resolved
    # ai_score removed (confidence not stored)
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    resolved_at: datetime = None
