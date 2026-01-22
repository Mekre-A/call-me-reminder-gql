"use client";

import { PageShell } from "@/components/page-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { ReminderList } from "@/components/reminders/reminder-list";

import { useReminders } from "@/lib/hooks/use-reminders";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { useDeleteReminder } from "@/lib/hooks/use-reminder-mutations";
import { REMINDER_STATUS_LABEL, ReminderStatus } from "@/lib/types/reminder";

export default function DashboardPage() {
  const [statusFilter, setStatusFilter] = useState<"all" | ReminderStatus>("all");
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query, 300);
  const { data, isLoading, isError, refetch, isFetching } = useReminders({ status: statusFilter, q: debouncedQuery });
  const reminders = data ?? [];

  const deleteMutation = useDeleteReminder();

  async function handleDelete(id: string) {
    await deleteMutation.mutateAsync(id);
  }
  console.log(reminders)
  return (
    <PageShell title="Upcoming reminders" description="Create a reminder and we’ll call you when it’s time.">

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={statusFilter} onValueChange={(v) => setStatusFilter(v as "all" | ReminderStatus)} className="w-full sm:w-auto">
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value={REMINDER_STATUS_LABEL.SCHEDULED}>Scheduled</TabsTrigger>
            <TabsTrigger value={REMINDER_STATUS_LABEL.COMPLETED}>Completed</TabsTrigger>
            <TabsTrigger value={REMINDER_STATUS_LABEL.FAILED}>Failed</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="w-full sm:w-80">
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search title or message…" />
        </div>
      </div>

      <div className="mt-6">
        {isLoading || isFetching ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1 space-y-2">
                      <Skeleton className="h-4 w-48" />
                      <Skeleton className="h-4 w-full max-w-xl" />
                      <div className="flex gap-2 pt-2">
                        <Skeleton className="h-3 w-32" />
                        <Skeleton className="h-3 w-24" />
                        <Skeleton className="h-3 w-28" />
                      </div>
                    </div>
                    <Skeleton className="h-8 w-8 rounded-md" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : isError ? (
          <Card className="border-dashed">
            <CardContent className="py-14 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border bg-background">
              <span className="text-lg">❌</span>
              </div>
              <div className="text-base font-semibold">Something went wrong</div>
              <Button onClick={() => refetch()} className="mt-4">
                Retry
              </Button>
            </CardContent>
          </Card>
        ) : (
          <ReminderList reminders={reminders} onDelete={handleDelete} disableDelete={deleteMutation.isPending} />
        )}
      </div>
    </PageShell>
  );
}
