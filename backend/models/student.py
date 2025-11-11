from dataclasses import dataclass, field
from datetime import datetime, timezone


@dataclass
class Student:
    name: str
    email: str
    password: str
    age: int = None
    department: str = None
    year: int = None
    phone: str = None
    address: str = None
    role: str = field(default='student')
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
