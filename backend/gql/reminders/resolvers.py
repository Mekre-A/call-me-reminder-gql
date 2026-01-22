from __future__ import annotations

from datetime import datetime, timezone
from typing import List, Optional, Tuple

import strawberry
from strawberry.types import Info
from strawberry.exceptions import StrawberryGraphQLError

from sqlmodel import Session, select, or_, and_

from models import Reminder, ReminderStatus
from gql.reminders.app_types import ReminderType, GQLReminderStatus, PageInfo, ReminderConnection
from gql.reminders.inputs import ReminderCreateInput, ReminderUpdateInput


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def validate_scheduled_at_future(dt: datetime) -> datetime:
    dt_utc = ensure_utc(dt)
    if dt_utc <= utc_now():
        raise StrawberryGraphQLError("scheduled_at must be in the future")
    return dt_utc


def get_reminder_or_404(session: Session, reminder_id: str) -> Reminder:
    reminder = session.get(Reminder, reminder_id)
    if not reminder:
        raise StrawberryGraphQLError("Reminder not found")
    return reminder


def encode_cursor(scheduled_at: datetime, rid: str) -> str:
    return f"{ensure_utc(scheduled_at).isoformat()}|{rid}"


def decode_cursor(cursor: str) -> Tuple[datetime, str]:
    try:
        scheduled_str, rid = cursor.split("|", 1)
        dt = datetime.fromisoformat(scheduled_str)
        dt = ensure_utc(dt)
        return dt, rid
    except Exception:
        raise StrawberryGraphQLError("Invalid cursor")


@strawberry.type
class ReminderQuery:
    @strawberry.field
    def reminders(
        self,
        info: Info,
        status: Optional[GQLReminderStatus] = None,
        q: Optional[str] = None,
    ) -> List[ReminderType]:
        session: Session = info.context.session

        stmt = select(Reminder)

        if status is not None:
            stmt = stmt.where(Reminder.status == ReminderStatus(status.value))

        if q:
            like = f"%{q.strip()}%"
            stmt = stmt.where(
                or_(
                    Reminder.title.ilike(like),
                    Reminder.message.ilike(like),
                    Reminder.phone.ilike(like),
                )
            )

        stmt = stmt.order_by(Reminder.scheduled_at.asc())
        reminders = session.exec(stmt).all()
        return [ReminderType.from_model(r) for r in reminders]

    @strawberry.field
    def reminder(self, info: Info, id: strawberry.ID) -> ReminderType:
        session: Session = info.context.session
        reminder = get_reminder_or_404(session, str(id))
        return ReminderType.from_model(reminder)

    @strawberry.field(name="remindersPage")
    def reminders_page(
        self,
        info: Info,
        first: int = 10,
        after: Optional[str] = None,
        status: Optional[GQLReminderStatus] = None,
        q: Optional[str] = None,
    ) -> ReminderConnection:
        if first < 1 or first > 100:
            raise StrawberryGraphQLError("first must be between 1 and 100")

        session: Session = info.context.session

        stmt = select(Reminder)

        if status is not None:
            stmt = stmt.where(Reminder.status == ReminderStatus(status.value))

        if q:
            like = f"%{q.strip()}%"
            stmt = stmt.where(
                or_(
                    Reminder.title.ilike(like),
                    Reminder.message.ilike(like),
                    Reminder.phone.ilike(like),
                )
            )

        stmt = stmt.order_by(Reminder.scheduled_at.asc(), Reminder.id.asc())

        if after:
            after_dt, after_id = decode_cursor(after)
            stmt = stmt.where(
                or_(
                    Reminder.scheduled_at > after_dt,
                    and_(
                        Reminder.scheduled_at == after_dt,
                        Reminder.id > after_id,
                    ),
                )
            )

        rows = session.exec(stmt.limit(first + 1)).all()

        has_next = len(rows) > first
        rows = rows[:first]

        end_cursor = None
        if rows:
            last = rows[-1]
            end_cursor = encode_cursor(last.scheduled_at, last.id)

        return ReminderConnection(
            items=[ReminderType.from_model(r) for r in rows],
            page_info=PageInfo(has_next_page=has_next, end_cursor=end_cursor),
        )


@strawberry.type
class ReminderMutation:
    @strawberry.mutation
    def create_reminder(self, info: Info, input: ReminderCreateInput) -> ReminderType:
        session: Session = info.context.session

        scheduled_at = validate_scheduled_at_future(input.scheduled_at)

        reminder = Reminder(
            title=input.title.strip(),
            message=input.message.strip(),
            phone=input.phone.strip(),
            scheduled_at=scheduled_at,
            timezone=input.timezone,
            status=ReminderStatus.SCHEDULED,
        )

        session.add(reminder)
        session.commit()
        session.refresh(reminder)
        return ReminderType.from_model(reminder)

    @strawberry.mutation
    def update_reminder(
        self,
        info: Info,
        id: strawberry.ID,
        input: ReminderUpdateInput,
    ) -> ReminderType:
        session: Session = info.context.session
        reminder = get_reminder_or_404(session, str(id))

        if input.scheduled_at is not None:
            reminder.scheduled_at = validate_scheduled_at_future(input.scheduled_at)
            reminder.status = ReminderStatus.SCHEDULED

        if input.title is not None:
            reminder.title = input.title.strip()
        if input.message is not None:
            reminder.message = input.message.strip()
        if input.phone is not None:
            reminder.phone = input.phone.strip()
        if input.timezone is not None:
            reminder.timezone = input.timezone

        if input.status is not None:
            reminder.status = ReminderStatus(input.status.value)

        if input.last_error is not None:
            reminder.last_error = input.last_error

        reminder.updated_at = utc_now()

        session.add(reminder)
        session.commit()
        session.refresh(reminder)
        return ReminderType.from_model(reminder)

    @strawberry.mutation
    def delete_reminder(self, info: Info, id: strawberry.ID) -> bool:
        session: Session = info.context.session
        reminder = get_reminder_or_404(session, str(id))
        session.delete(reminder)
        session.commit()
        return True
