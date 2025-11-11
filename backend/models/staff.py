from dataclasses import dataclass, field
from datetime import datetime, timezone


@dataclass
class Staff:
    name: str
    email: str
    password: str
    department: str = None
    contact: str = None
    role: str = field(default='staff')
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
