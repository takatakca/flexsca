import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { getLanguage } from "@/lib/i18n";
import {
  currentWebPushSubscription,
  getWebPushPublicKey,
  requestWebPushSubscription,
  webPushSupported,
} from "@/lib/web-push";

type Preferences = { new_leads: boolean; messages: boolean; reminders: boolean };
type Availability = "checking" | "unconfigured" | "unsupported" | "denied" | "ready" | "error";
const defaults: Preferences = { new_leads: false, messages: false, reminders: false };

export default function WebPushPreferences({ userId }: { userId: string }) {
  const french = getLanguage() === "fr";
  const publicKey = getWebPushPublicKey();
  const configured = publicKey.length > 0;
  const supported = webPushSupported();
  const [availability, setAvailability] = useState<Availability>("checking");
  const [deviceEnabled, setDeviceEnabled] = useState(false);
  const [hasSubscriptions, setHasSubscriptions] = useState(false);
  const [preferences, setPreferences] = useState<Preferences>(defaults);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const [preferenceResult, subscriptionResult] = await Promise.all([
      supabase.from("notification_preferences")
        .select("push_new_leads,push_messages,push_reminders").eq("user_id", userId).maybeSingle(),
      supabase.from("push_subscriptions").select("id,endpoint").eq("user_id", userId),
    ]);
    if (preferenceResult.error || subscriptionResult.error) throw new Error("Unable to load Web Push preferences.");
    const row = preferenceResult.data;
    setPreferences({
      new_leads: row?.push_new_leads ?? false,
      messages: row?.push_messages ?? false,
      reminders: row?.push_reminders ?? false,
    });
    const rows = subscriptionResult.data ?? [];
    setHasSubscriptions(rows.length > 0);
    const current = await currentWebPushSubscription();
    setDeviceEnabled(!!current && rows.some(item => item.endpoint === current.endpoint));
  }, [userId]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!configured) { setAvailability("unconfigured"); return; }
      if (!supported) { setAvailability("unsupported"); return; }
      try {
        await refresh();
        if (!active) return;
        setAvailability(Notification.permission === "denied" ? "denied" : "ready");
      } catch {
        if (active) setAvailability("error");
      }
    };
    void load();
    return () => { active = false; };
  }, [configured, supported, refresh]);

  const enableThisDevice = async () => {
    setBusy(true);
    try {
      const result = await requestWebPushSubscription(publicKey);
      if (!result.subscription) {
        setAvailability(result.permission === "denied" ? "denied" : "ready");
        toast.error(french ? "Autorisation de notifications non accordée." : "Notification permission was not granted.");
        return;
      }
      const keys = result.subscription.toJSON().keys;
      if (!keys?.p256dh || !keys.auth) throw new Error("The browser did not return a valid push subscription.");
      const { error } = await supabase.rpc("register_push_subscription", {
        p_endpoint: result.subscription.endpoint,
        p_p256dh: keys.p256dh,
        p_auth: keys.auth,
      });
      if (error) {
        await supabase.rpc("revoke_push_subscription", { p_endpoint: result.subscription.endpoint });
        await result.subscription.unsubscribe();
        throw error;
      }
      await refresh();
      setAvailability("ready");
      toast.success(french ? "Notifications Web Push activées sur cet appareil." : "Web Push enabled on this device.");
    } catch {
      toast.error(french ? "Impossible d'activer Web Push. Réessayez." : "Unable to enable Web Push. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const disableThisDevice = async () => {
    setBusy(true);
    try {
      const subscription = await currentWebPushSubscription();
      if (subscription) {
        const { error } = await supabase.rpc("revoke_push_subscription", {
          p_endpoint: subscription.endpoint,
        });
        if (error) throw error;
        await subscription.unsubscribe();
      }
      await refresh();
      toast.success(french ? "Cet appareil ne recevra plus les alertes Web Push." : "This device will no longer receive Web Push alerts.");
    } catch {
      toast.error(french ? "Impossible de désactiver cet appareil. Réessayez." : "Unable to disable this device. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const savePreference = async (key: keyof Preferences, value: boolean) => {
    if (!hasSubscriptions || busy) return;
    const next = { ...preferences, [key]: value };
    setBusy(true);
    try {
      const { error } = await supabase.rpc("set_push_notification_preferences", {
        p_new_leads: next.new_leads, p_messages: next.messages, p_reminders: next.reminders,
      });
      if (error) throw error;
      setPreferences(next);
      toast.success(french ? "Préférences Web Push enregistrées." : "Web Push preferences saved.");
    } catch {
      toast.error(french ? "Impossible d'enregistrer les préférences." : "Unable to save Web Push preferences.");
    } finally {
      setBusy(false);
    }
  };

  const label = (en: string, fr: string) => french ? fr : en;
  return <div className="border-t pt-4 space-y-3">
    <h3 className="text-sm font-semibold">Web Push</h3>
    <p className="text-sm text-muted-foreground">
      {label(
        "Optional notifications can arrive when FLEXS is closed. Push messages are generic and never include customer details, quotes or attachments. Choose each event type separately.",
        "Les notifications facultatives peuvent arriver lorsque FLEXS est fermé. Les messages push restent génériques et ne contiennent aucun renseignement client, soumission ou pièce jointe. Choisissez chaque type séparément."
      )}
    </p>
    {availability === "unconfigured" && <p className="text-sm text-muted-foreground">
      {label("Web Push is not configured by the administrator yet.", "Web Push n'est pas encore configuré par l'administrateur.")}
    </p>}
    {availability === "unsupported" && <p className="text-sm text-muted-foreground">
      {label("This browser does not support Web Push or is not using a secure connection.", "Ce navigateur ne prend pas Web Push en charge ou la connexion n'est pas sécurisée.")}
    </p>}
    {availability === "denied" && <p className="text-sm text-muted-foreground">
      {label("Notifications are blocked for this site. Change the permission in your browser settings.", "Les notifications sont bloquées pour ce site. Modifiez l'autorisation dans les paramètres du navigateur.")}
    </p>}
    {availability === "error" && <p role="alert" className="text-sm text-muted-foreground">
      {label("Unable to load Web Push status. Refresh and try again.", "Impossible de charger l'état de Web Push. Actualisez la page et réessayez.")}
    </p>}
    {availability === "checking" && <p role="status" className="text-sm text-muted-foreground">
      {label("Checking Web Push…", "Vérification de Web Push…")}
    </p>}
    {configured && supported && availability !== "error" && availability !== "checking" && (
      deviceEnabled
        ? <Button type="button" variant="outline" disabled={busy} onClick={() => void disableThisDevice()}>
            {label("Disable on this device", "Désactiver sur cet appareil")}
          </Button>
        : availability !== "denied" && <Button type="button" variant="outline" disabled={busy || !userId} onClick={() => void enableThisDevice()}>
            {busy ? label("Enabling…", "Activation…") : label("Enable on this device", "Activer sur cet appareil")}
          </Button>
    )}
    {configured && supported && <>
      <div className="space-y-3 pt-2">
        <label className="flex justify-between gap-4 items-center text-sm">
          {label("New matching leads", "Nouvelles demandes correspondantes")}
          <Switch aria-label={label("New matching leads push", "Alertes push pour nouvelles demandes")} disabled={!hasSubscriptions || busy} checked={preferences.new_leads} onCheckedChange={value => void savePreference("new_leads", value)} />
        </label>
        <label className="flex justify-between gap-4 items-center text-sm">
          {label("Messages and quote updates", "Messages et mises à jour de soumissions")}
          <Switch aria-label={label("Message push", "Alertes push de messages")} disabled={!hasSubscriptions || busy} checked={preferences.messages} onCheckedChange={value => void savePreference("messages", value)} />
        </label>
        <label className="flex justify-between gap-4 items-center text-sm">
          {label("Due follow-up reminders", "Rappels de suivi à échéance")}
          <Switch aria-label={label("Reminder push", "Alertes push de rappels")} disabled={!hasSubscriptions || busy} checked={preferences.reminders} onCheckedChange={value => void savePreference("reminders", value)} />
        </label>
        {!hasSubscriptions && <p className="text-xs text-muted-foreground">
          {label("Enable Web Push on at least one device to choose event preferences.", "Activez Web Push sur au moins un appareil pour choisir les préférences.")}
        </p>}
      </div>
    </>}
  </div>;
}
