from __future__ import annotations

from datetime import datetime
from typing import Optional

import strawberry

from gql.reminders.app_types import GQLReminderStatus


@strawberry.input
class ReminderCreateInput:
    title: str
    message: str
    phone: str
    scheduled_at: datetime
    timezone: str


@strawberry.input
class ReminderUpdateInput:
    title: Optional[str] = None
    message: Optional[str] = None
    phone: Optional[str] = None
    scheduled_at: Optional[datetime] = None
    timezone: Optional[str] = None

    status: Optional[GQLReminderStatus] = None
    last_error: Optional[str] = None
