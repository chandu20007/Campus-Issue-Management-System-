from dataclasses import dataclass, field
from datetime import datetime, timezone


@dataclass
class Department:
    name: str
    description: str
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
