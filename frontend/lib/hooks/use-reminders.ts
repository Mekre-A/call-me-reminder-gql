import { useQuery } from "@tanstack/react-query";
import { listReminders, getReminder } from "@/lib/api/reminders";
import type { ReminderStatus } from "@/lib/types/reminder";

export function useReminders(params: { status?: ReminderStatus | "all"; q?: string }) {
  const status = params.status ?? "all";
  const q = (params.q ?? "").trim();

  return useQuery({
    queryKey: ["reminders", status, q],
    queryFn: ({ signal }) =>
      listReminders({
        status: status === "all" ? undefined : (status as ReminderStatus),
        q,
        signal,
      }),
  });
}

export function useReminder(id?: string) {
  return useQuery({
    queryKey: ["reminder", id ?? ""],
    enabled: !!id,
    queryFn: ({ signal }) => getReminder(id!, { signal }),
  });
}
