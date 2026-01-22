export type ReminderStatus = "SCHEDULED" | "COMPLETED" | "FAILED";

export const REMINDER_STATUS_LABEL: Record<ReminderStatus, string> = {
  SCHEDULED: "SCHEDULED",
  COMPLETED: "COMPLETED",
  FAILED: "FAILED",
};

export type ReminderDTO = {
  id: string;
  title: string;
  message: string;
  phone: string;
  scheduledAtIso: string;
  timezone: string;
  status: ReminderStatus;
  createdAtIso: string;
  updatedAtIso: string;
  lastError?: string | null;
};

type ReminderBase = Omit<ReminderDTO, "scheduledAtIso" | "createdAtIso" | "updatedAtIso"> & {
  lastError: string | null;
};

export type GqlReminder = ReminderBase & {
  scheduledAt: string;
  createdAt: string;
  updatedAt: string;
};