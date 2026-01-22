import { GqlReminder, ReminderDTO, ReminderStatus } from "@/lib/types/reminder";
import { normalizeUtcIso } from "../utils";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") ||
  "http://127.0.0.1:8000";

const GRAPHQL_URL = `${API_BASE_URL}/graphql`;

type GqlResponse<T> = { data?: T; errors?: Array<{ message: string }> };

type GqlOptions = {
  signal?: AbortSignal;
};

async function gql<T>(
  query: string,
  variables?: Record<string, any>,
  options?: GqlOptions
): Promise<T> {
  const res = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({ query, variables }),
    signal: options?.signal,
  });

  const json: GqlResponse<T> = await res.json().catch(() => ({}) as any);

  if (!res.ok) {
    throw new Error(`Request failed (${res.status})`);
  }

  if (json.errors?.length) {
    throw new Error(json.errors[0].message || "GraphQL request failed");
  }

  if (!json.data) {
    throw new Error("No data returned from GraphQL");
  }

  return json.data;
}

type RemindersPageResponse = {
  remindersPage: {
    items: GqlReminder[];
    pageInfo: {
      hasNextPage: boolean;
      endCursor: string | null;
    };
  };
};

type ReminderResponse = {
  reminder: GqlReminder;
};

type CreateReminderResponse = {
  createReminder: GqlReminder;
};

type UpdateReminderResponse = {
  updateReminder: GqlReminder;
};

type DeleteReminderResponse = {
  deleteReminder: boolean;
};

type ReminderUpdateInputGql = Partial<{
  title: string;
  message: string;
  phone: string;
  scheduledAt: string;
  timezone: string;
  status: ReminderStatus;
  lastError: string | null;
}>;

function mapFromApi(r: GqlReminder): ReminderDTO {
  return {
    id: r.id,
    title: r.title,
    message: r.message,
    phone: r.phone,
    scheduledAtIso: normalizeUtcIso(r.scheduledAt),
    timezone: r.timezone,
    status: r.status as ReminderStatus,
    createdAtIso: normalizeUtcIso(r.createdAt),
    updatedAtIso: normalizeUtcIso(r.updatedAt),
    lastError: r.lastError ?? null,
  };
}

// ✅ accepts opts (signal)
export async function getReminder(
  id: string,
  opts?: { signal?: AbortSignal }
): Promise<ReminderDTO> {
  const query = `
    query ($id: ID!) {
      reminder(id: $id) {
        id
        title
        message
        phone
        scheduledAt
        timezone
        status
        createdAt
        updatedAt
        lastError
      }
    }
  `;

  const data = await gql<ReminderResponse>(query, { id }, opts);
  return mapFromApi(data.reminder);
}

// ✅ accepts signal via opts
export async function listReminders(
  params: { status?: ReminderStatus; q?: string; signal?: AbortSignal }
): Promise<ReminderDTO[]> {
  const status =
    typeof params.status === "string" &&
    (params.status as string).toLowerCase() === "all"
      ? undefined
      : params.status;

  const query = `
    query ($first: Int!, $status: ReminderStatus, $q: String) {
      remindersPage(first: $first, status: $status, q: $q) {
        items {
          id
          title
          message
          phone
          scheduledAt
          timezone
          status
          createdAt
          updatedAt
          lastError
        }
      }
    }
  `;

  const variables: {
    first: number;
    status: ReminderStatus | null;
    q: string | null;
  } = {
    first: 10,
    status: status ?? null,
    q: params.q ?? null,
  };

  const data = await gql<RemindersPageResponse>(query, variables, {
    signal: params.signal,
  });

  const items = data.remindersPage?.items ?? [];
  return Array.isArray(items) ? items.map(mapFromApi) : [];
}

// (Optional) you can add signal to mutations too, but not required for race conditions
export async function createReminder(input: {
  title: string;
  message: string;
  phone: string;
  scheduledAtIso: string;
  timezone: string;
}): Promise<ReminderDTO> {
  const mutation = `
    mutation ($input: ReminderCreateInput!) {
      createReminder(input: $input) {
        id
        title
        message
        phone
        scheduledAt
        timezone
        status
        createdAt
        updatedAt
        lastError
      }
    }
  `;

  const variables = {
    input: {
      title: input.title,
      message: input.message,
      phone: input.phone,
      scheduledAt: input.scheduledAtIso,
      timezone: input.timezone,
    },
  };

  const data = await gql<CreateReminderResponse>(mutation, variables);
  return mapFromApi(data.createReminder);
}

export async function updateReminder(input: {
  id: string;
  patch: Partial<{
    title: string;
    message: string;
    phone: string;
    scheduledAtIso: string;
    timezone: string;
    status: ReminderStatus;
    lastError: string | null;
  }>;
}): Promise<ReminderDTO> {
  const mutation = `
    mutation ($id: ID!, $input: ReminderUpdateInput!) {
      updateReminder(id: $id, input: $input) {
        id
        title
        message
        phone
        scheduledAt
        timezone
        status
        createdAt
        updatedAt
        lastError
      }
    }
  `;

  const gqlInput: ReminderUpdateInputGql = {};
  if (input.patch.title !== undefined) gqlInput.title = input.patch.title;
  if (input.patch.message !== undefined) gqlInput.message = input.patch.message;
  if (input.patch.phone !== undefined) gqlInput.phone = input.patch.phone;
  if (input.patch.timezone !== undefined) gqlInput.timezone = input.patch.timezone;
  if (input.patch.status !== undefined) gqlInput.status = input.patch.status;
  if (input.patch.lastError !== undefined) gqlInput.lastError = input.patch.lastError;

  if (input.patch.scheduledAtIso !== undefined) {
    gqlInput.scheduledAt = input.patch.scheduledAtIso;
  }

  const data = await gql<UpdateReminderResponse>(mutation, {
    id: input.id,
    input: gqlInput,
  });

  return mapFromApi(data.updateReminder);
}

export async function deleteReminder(id: string): Promise<void> {
  const mutation = `
    mutation ($id: ID!) {
      deleteReminder(id: $id)
    }
  `;

  await gql<DeleteReminderResponse>(mutation, { id });
}
