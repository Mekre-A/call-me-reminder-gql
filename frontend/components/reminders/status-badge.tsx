import { Badge } from "@/components/ui/badge"
import { REMINDER_STATUS_LABEL, type ReminderStatus } from "@/lib/types/reminder"

export function StatusBadge({ status }: { status: ReminderStatus }) {
  if (status === REMINDER_STATUS_LABEL.SCHEDULED) {
    return <Badge variant="secondary">Scheduled</Badge>
  }
  if (status === REMINDER_STATUS_LABEL.COMPLETED) {
    
    return <Badge>Completed</Badge>
  }
  return <Badge variant="destructive">Failed</Badge>
}