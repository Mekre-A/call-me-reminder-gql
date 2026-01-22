import { Badge } from "@/components/ui/badge"
import { useNow } from "@/lib/hooks/use-now"
import { REMINDER_STATUS_LABEL, type ReminderDTO } from "@/lib/types/reminder"

function formatRemaining(ms: number) {
  if (ms <= 0) return "due now"

  const totalSeconds = Math.floor(ms / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  if (hours > 0) return `in ${hours}h ${minutes}m`
  if (minutes > 0) return `in ${minutes}m ${seconds}s`
  return `in ${seconds}s`
}

export function TimeRemaining({
  reminder
}: {
  reminder: ReminderDTO
}) {
  if (reminder.status !== REMINDER_STATUS_LABEL.SCHEDULED) return null

  const dueMs = new Date(reminder.scheduledAtIso).getTime()
  const nowMs = useNow(1000);
  const remaining = dueMs - nowMs

  return (
    <Badge variant="outline" className="font-normal tabular-nums">
      {formatRemaining(remaining)}
    </Badge>
  )
}
