from __future__ import annotations

import asyncio

import strawberry
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from strawberry.fastapi import GraphQLRouter
from strawberry.fastapi.context import BaseContext
from sqlmodel import Session

from db import create_db_and_tables, get_session
from scheduler import run_once

# GraphQL resolvers
from gql.reminders.resolvers import ReminderQuery, ReminderMutation



app = FastAPI(title="Call Me Reminder API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def on_startup():
    create_db_and_tables()
    asyncio.create_task(scheduler_loop())


async def scheduler_loop():
    while True:
        try:
            run_once()
        except Exception as e:
            print("Scheduler error:", e)
        await asyncio.sleep(5)


@app.get("/health")
def health_check():
    return {"status": "ok"}


# ----------------------------
# GraphQL setup (BaseContext)
# ----------------------------

class Context(BaseContext):
    def __init__(self, request: Request, session: Session):
        super().__init__()
        self.request = request
        self.session = session


async def get_context(request: Request) -> Context:
    gen = get_session()
    session = next(gen)

    # store generator so middleware can close it
    request.state._session_gen = gen

    return Context(request=request, session=session)


@app.middleware("http")
async def close_session_middleware(request: Request, call_next):
    try:
        return await call_next(request)
    finally:
        gen = getattr(request.state, "_session_gen", None)
        if gen is not None:
            try:
                gen.close()
            except Exception:
                pass


@strawberry.type
class Query(ReminderQuery):
    pass


@strawberry.type
class Mutation(ReminderMutation):
    pass


schema = strawberry.Schema(query=Query, mutation=Mutation)

graphql_app = GraphQLRouter(
    schema,
    graphiql=True,
    context_getter=get_context,
)

app.include_router(graphql_app, prefix="/graphql")

