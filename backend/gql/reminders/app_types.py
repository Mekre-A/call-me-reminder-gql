from __future__ import annotations

from datetime import datetime
from typing import Optional, List

import strawberry

from models import Reminder, ReminderStatus

# Reuse your existing enum
GQLReminderStatus = strawberry.enum(ReminderStatus)


@strawberry.type
class ReminderType:
    id: strawberry.ID
    title: str
    message: str
    phone: str

    scheduled_at: datetime
    timezone: str
    status: GQLReminderStatus

    created_at: datetime
    updated_at: datetime
    last_error: Optional[str]

    @staticmethod
    def from_model(r: Reminder) -> "ReminderType":
        return ReminderType(
            id=str(r.id),
            title=r.title,
            message=r.message,
            phone=r.phone,
            scheduled_at=r.scheduled_at,
            timezone=r.timezone,
            status=r.status,  # direct enum
            created_at=r.created_at,
            updated_at=r.updated_at,
            last_error=r.last_error,
        )

@strawberry.type
class PageInfo:
    has_next_page: bool
    end_cursor: Optional[str]

@strawberry.type
class ReminderConnection:
    items: List["ReminderType"]
    page_info: PageInfo

