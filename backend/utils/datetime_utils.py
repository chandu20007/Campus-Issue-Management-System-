from datetime import datetime, timezone


def to_rfc3339(dt: datetime | None) -> str | None:
    if dt is None:
        return None
    # ensure timezone-aware
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    # Normalize to UTC and return RFC3339 with Z
    return dt.astimezone(timezone.utc).isoformat().replace('+00:00', 'Z')
