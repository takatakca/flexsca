import { dateFnsLocale } from "@/lib/dates";
import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Loader2,
  Plus,
  Check,
  Clock,
  CalendarDays,
  AlertTriangle,
  X,
  BellRing,
} from "lucide-react";
import { createFollowUp } from "@/lib/follow-ups";
import { errorMessage } from "@/lib/errors";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import {
  format,
  formatDistanceToNow,
  isPast,
  differenceInHours,
  differenceInMinutes,
} from "date-fns";
import { toast } from "sonner";
import remindersEmptyImg from "@/assets/reminders-empty.png";

interface Reminder {
  id: string;
  lead_id: string;
  remind_at: string;
  note: string | null;
  status: string;
  created_at: string;
  leads?: {
    category: string;
    location_text: string;
    customer_name: string | null;
  };
}

interface LeadOption {
  id: string;
  category: string;
  customer_name: string | null;
}

function getDueLabel(remindAt: string): { label: string; isOverdue: boolean } {
  const target = new Date(remindAt);
  const now = new Date();

  if (isPast(target)) {
    const minsAgo = differenceInMinutes(now, target);
    if (minsAgo < 60) return { label: `${minsAgo}m overdue`, isOverdue: true };
    const hrsAgo = differenceInHours(now, target);
    if (hrsAgo < 24) return { label: `${hrsAgo}h overdue`, isOverdue: true };
    return { label: formatDistanceToNow(target, { addSuffix: true }) + " overdue", isOverdue: true };
  }

  const minsUntil = differenceInMinutes(target, now);
  if (minsUntil < 60) return { label: `Due in ${minsUntil}m`, isOverdue: false };
  const hrsUntil = differenceInHours(target, now);
  if (hrsUntil < 24) return { label: `Due in ${hrsUntil}h`, isOverdue: false };
  return { label: `Due ${formatDistanceToNow(target, { addSuffix: true })}`, isOverdue: false };
}

export default function Reminders() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [leads, setLeads] = useState<LeadOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const [showTip, setShowTip] = useState(true);
  const [newReminder, setNewReminder] = useState(() => ({
    request_id: crypto.randomUUID(),
    lead_id: "",
    remind_at: "",
    note: "",
  }));
  const navigate = useNavigate();
  const { user } = useAuth();

  const fetchReminders = useCallback(async () => {
    if (!user) return;
    try {
      setError(false);
      const collection = await supabase.rpc("collect_due_follow_ups");
      if (collection.error) throw collection.error;
      const { data, error } = await supabase.from("reminders").select("id,lead_id,remind_at,note,status,created_at").eq("user_id",user.id).order("remind_at", { ascending: true });
      if (error) throw error;
      const ids = [...new Set((data ?? []).map(r => r.lead_id))];
      const visible = ids.length ? await supabase.from("leads_safe").select("id,category,location_text,customer_name").in("id",ids) : {data:[],error:null};
      if (visible.error) throw visible.error;
      const byId = new Map((visible.data ?? []).map(l => [l.id,l]));
      setReminders((data ?? []).map(r => ({...r,leads:byId.get(r.lead_id)})));
    } catch { setError(true); }
    finally { setLoading(false); }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    void fetchReminders();
    const interval = window.setInterval(() => void fetchReminders(),30000);

    supabase
      .from("leads_safe")
      .select("id, category, customer_name")
      .then(({ data }) => {
        if (data) setLeads(data);
      });
    return () => window.clearInterval(interval);
  }, [user, fetchReminders]);

  const handleMarkDone = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const { error } = await supabase
      .from("reminders")
      .update({ status: "done" })
      .eq("id", id);

    if (!error) {
      setReminders((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: "done" } : r))
      );
      toast.success("Reminder marked as done");
    } else toast.error("Unable to complete this reminder.");
  };

  const handleCreate = async () => {
    if (!user || !newReminder.lead_id || !newReminder.remind_at || saving) return;
    setSaving(true);
    try {
      await createFollowUp({leadId:newReminder.lead_id,remindAt:newReminder.remind_at,note:newReminder.note,requestId:newReminder.request_id});
      toast.success("Reminder created");
      setDialogOpen(false);
      setNewReminder({lead_id:"",remind_at:"",note:"",request_id:crypto.randomUUID()});
      await fetchReminders();
    } catch (e) { toast.error(errorMessage(e,"Unable to create your reminder.")); }
    finally { setSaving(false); }
  };

  const handleReminderClick = (leadId: string) => {
    navigate(`/app/leads/${leadId}`);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary mb-3" />
        <p className="text-muted-foreground font-medium">Loading reminders…</p>
      </div>
    );
  }

  if (error) return <div role="alert" className="p-6 space-y-4"><p>Unable to load your reminders. Please try again.</p><Button onClick={() => void fetchReminders()}>Retry reminders</Button></div>;

  const openReminders = reminders.filter((r) => r.status === "open");
  const overdueReminders = openReminders.filter((r) => isPast(new Date(r.remind_at)));
  const upcomingReminders = openReminders.filter((r) => !isPast(new Date(r.remind_at)));
  const doneReminders = reminders.filter((r) => r.status === "done");
  const isEmpty = openReminders.length === 0 && doneReminders.length === 0;

  return (
    <div className="space-y-0">
      {/* Dismissable tip banner */}
      {showTip && (
        <div className="mx-4 mt-4 rounded-xl bg-accent border border-primary/10 p-4 relative">
          <button
            onClick={() => setShowTip(false)}
            aria-label="Dismiss" className="absolute top-3 right-3 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="flex items-start gap-3 pr-6">
            <BellRing className="h-8 w-8 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-foreground mb-0.5">
                Set a reminder
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Use the reminder action on a request or choose New reminder below. Due follow-ups appear in Notifications when you open or refresh the app.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Empty state */}
      {isEmpty && (
        <div className="flex flex-col items-center justify-center py-16 px-8 text-center">
          <img
            src={remindersEmptyImg}
            alt="No reminders"
            className="h-40 w-40 mb-6 object-contain"
          />
          <h2 className="text-xl font-bold text-foreground mb-2">Reminders</h2>
          <p className="text-muted-foreground text-sm max-w-xs">
            Reminders you create will appear here.
          </p>
        </div>
      )}

      {/* Reminder list */}
        <div className="p-4 space-y-4">
          {/* Create button */}
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="w-full rounded-xl h-11">
                <Plus className="h-4 w-4 mr-2" /> New reminder
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create reminder</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <Select
                  value={newReminder.lead_id}
                  onValueChange={(v) =>
                    setNewReminder((prev) => ({ ...prev, lead_id: v, request_id:crypto.randomUUID() }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a lead" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover z-50">
                    {leads.map((lead) => (
                      <SelectItem key={lead.id} value={lead.id}>
                        {lead.category}
                        {lead.customer_name ? ` — ${lead.customer_name}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Input
                  aria-label="Reminder date and time"
                  type="datetime-local"
                  value={newReminder.remind_at}
                  onChange={(e) =>
                    setNewReminder((prev) => ({
                      ...prev,
                      request_id: crypto.randomUUID(),
                      remind_at: e.target.value,
                    }))
                  }
                />

                <Textarea
                  maxLength={2000}
                  placeholder="Add a note (optional)"
                  value={newReminder.note}
                  onChange={(e) =>
                    setNewReminder((prev) => ({ ...prev, note: e.target.value, request_id:crypto.randomUUID() }))
                  }
                  rows={3}
                />

                <Button
                  onClick={handleCreate}
                  disabled={saving || !newReminder.lead_id || !newReminder.remind_at}
                  className="w-full rounded-xl"
                >
                  {saving ? "Saving…" : "Create reminder"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {/* Overdue */}
          {overdueReminders.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-destructive uppercase tracking-wide flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5" />
                Overdue ({overdueReminders.length})
              </h3>
              {overdueReminders.map((reminder) => (
                <ReminderCard
                  key={reminder.id}
                  reminder={reminder}
                  onMarkDone={handleMarkDone}
                  onClick={() => handleReminderClick(reminder.lead_id)}
                />
              ))}
            </div>
          )}

          {/* Upcoming */}
          {upcomingReminders.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                Upcoming ({upcomingReminders.length})
              </h3>
              {upcomingReminders.map((reminder) => (
                <ReminderCard
                  key={reminder.id}
                  reminder={reminder}
                  onMarkDone={handleMarkDone}
                  onClick={() => handleReminderClick(reminder.lead_id)}
                />
              ))}
            </div>
          )}

          {/* Done */}
          {doneReminders.length > 0 && (
            <div className="space-y-3 pt-4">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                Completed ({doneReminders.length})
              </h3>
              {doneReminders.map((reminder) => (
                <ReminderCard
                  key={reminder.id}
                  reminder={reminder}
                  onMarkDone={handleMarkDone}
                  onClick={() => handleReminderClick(reminder.lead_id)}
                />
              ))}
            </div>
          )}
        </div>
    </div>
  );
}

function ReminderCard({
  reminder,
  onMarkDone,
  onClick,
}: {
  reminder: Reminder;
  onMarkDone: (e: React.MouseEvent, id: string) => void;
  onClick: () => void;
}) {
  const isDone = reminder.status === "done";
  const dueInfo = !isDone ? getDueLabel(reminder.remind_at) : null;
  const leadData = reminder.leads;

  return (
    <Card
      className={`p-4 cursor-pointer hover:shadow-md transition-shadow active:scale-[0.98] transition-transform ${
        isDone ? "bg-muted/40" : ""
      } ${dueInfo?.isOverdue ? "border-destructive/50" : ""}`}
      onClick={onClick}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <CalendarDays className="h-4 w-4 text-muted-foreground shrink-0" />
            <span className="text-sm font-medium text-foreground truncate">
              {leadData?.category || "Lead"}
            </span>
            {dueInfo?.isOverdue && (
              <Badge variant="destructive" className="text-xs shrink-0">
                Overdue
              </Badge>
            )}
            {isDone && (
              <Badge variant="secondary" className="text-xs shrink-0">
                Done
              </Badge>
            )}
          </div>

          {leadData?.customer_name && (
            <p className="text-xs text-muted-foreground mb-1">
              {leadData.customer_name}
            </p>
          )}

          {reminder.note && (
            <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
              {reminder.note}
            </p>
          )}

          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {format(new Date(reminder.remind_at), "PPp", { locale: dateFnsLocale() })}
            </span>
            {dueInfo && (
              <span
                className={
                  dueInfo.isOverdue
                    ? "text-destructive font-medium"
                    : "text-primary font-medium"
                }
              >
                {dueInfo.label}
              </span>
            )}
          </div>
        </div>

        {!isDone && (
          <Button
            aria-label="Mark reminder done"
            size="icon"
            variant="outline"
            className="shrink-0 h-9 w-9 rounded-full ml-2"
            onClick={(e) => onMarkDone(e, reminder.id)}
          >
            <Check className="h-4 w-4" />
          </Button>
        )}
      </div>
    </Card>
  );
}
