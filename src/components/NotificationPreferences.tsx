import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { browserAlertPermission, browserAlertsEnabled, disableBrowserAlerts, requestBrowserAlerts, type BrowserAlertPermission } from '@/lib/browser-notifications';
import WebPushPreferences from '@/components/WebPushPreferences';

export default function NotificationPreferences() {
  const {user}=useAuth();
  const [saving,setSaving]=useState(false);
  const [browserPermission,setBrowserPermission]=useState<BrowserAlertPermission>(()=>browserAlertPermission());
  const [browserEnabled,setBrowserEnabled]=useState(false);
  const [browserSaving,setBrowserSaving]=useState(false);
  useEffect(()=>{
    setBrowserPermission(browserAlertPermission());
    setBrowserEnabled(!!user?.id && browserAlertsEnabled(user.id));
  },[user?.id]);
  const {data,error,isLoading,refetch}=useQuery({
    queryKey:['notification-preferences',user?.id],enabled:!!user,
    queryFn:async()=>{
      const {data,error}=await supabase.from('notification_preferences').select('messages,reminders,email').eq('user_id',user!.id).maybeSingle();
      if(error) throw new Error('Unable to load notification preferences.');
      return data ?? {messages:true,reminders:true,email:true};
    },
  });
  const save=async(key:'messages'|'reminders',value:boolean)=>{
    if(!data || saving)return;
    setSaving(true);
    try {
      const next={...data,[key]:value};
      const {error}=await supabase.rpc('set_notification_preferences',{p_messages:next.messages,p_reminders:next.reminders});
      if(error)throw error;
      await refetch();toast.success('Notification preferences saved.');
    } catch {toast.error('Unable to save your preferences. Please try again.');}
    finally {setSaving(false);}
  };
  const enableBrowserAlerts=async()=>{
    if(!user?.id || browserSaving)return;
    setBrowserSaving(true);
    try {
      const permission=await requestBrowserAlerts(user.id);
      setBrowserPermission(permission);
      setBrowserEnabled(permission==='granted' && browserAlertsEnabled(user.id));
      if(permission==='granted')toast.success('Browser alerts enabled.');
      else if(permission==='denied')toast.error('Browser notifications are blocked. Change this site\'s notification permission in your browser settings.');
      else toast.error('Browser alerts could not be enabled.');
    } finally {setBrowserSaving(false);}
  };
  const turnOffBrowserAlerts=()=>{
    if(user?.id)disableBrowserAlerts(user.id);
    setBrowserEnabled(false);
    toast.success('Browser alerts disabled.');
  };
  const saveEmail=async(value:boolean)=>{
    if(saving)return;
    setSaving(true);
    try {
      const {error}=await supabase.rpc('set_email_notifications' as never,{p_enabled:value} as never);
      if(error)throw error;
      await refetch();toast.success('Notification preferences saved.');
    } catch {toast.error('Unable to save your preferences. Please try again.');}
    finally {setSaving(false);}
  };
  return <section className="px-4 py-4 space-y-4"><h2 className="text-sm font-semibold">In-app notifications</h2><p className="text-sm text-muted-foreground">Choose which new updates appear in FLEXS, and whether they are also sent to you by email. Existing notifications remain available. Due reminders are delivered within a few minutes, even when the app is closed. SMS is not enabled; Web Push is managed separately below.</p>
    {isLoading ? <p role="status">Loading preferences…</p> : error ? <div role="alert"><p>{error.message}</p><Button variant="outline" onClick={()=>void refetch()}>Retry preferences</Button></div> : data && <>
      <label className="flex justify-between gap-4 items-center text-sm">Messages and quote decisions<Switch aria-label="Message notifications" disabled={saving} checked={data.messages} onCheckedChange={value=>void save('messages',value)} /></label>
      <label className="flex justify-between gap-4 items-center text-sm">Due follow-up reminders<Switch aria-label="Reminder notifications" disabled={saving} checked={data.reminders} onCheckedChange={value=>void save('reminders',value)} /></label>
      <label className="flex justify-between gap-4 items-center text-sm">Also send them by email<Switch aria-label="Email notifications" disabled={saving} checked={data.email ?? true} onCheckedChange={value=>void saveEmail(value)} /></label>
    </>}
    <div className="border-t pt-4 space-y-2">
      <h3 className="text-sm font-semibold">Browser alerts</h3>
      <p className="text-sm text-muted-foreground">Optional alerts appear only when FLEXS is open in a background tab. They contain no customer details. They are not device push and stop when all FLEXS tabs are closed.</p>
      {browserPermission==='unsupported' ? <p className="text-sm text-muted-foreground">Browser alerts are not supported in this browser.</p>
        : browserPermission==='denied' ? <p className="text-sm text-muted-foreground">Browser notifications are blocked. Change this site's notification permission in your browser settings.</p>
        : browserEnabled ? <Button type="button" variant="outline" disabled={browserSaving} onClick={turnOffBrowserAlerts}>Turn off browser alerts</Button>
        : <Button type="button" variant="outline" disabled={browserSaving || !user} onClick={()=>void enableBrowserAlerts()}>{browserSaving ? 'Enabling…' : 'Enable browser alerts'}</Button>}
    </div>
    {user?.id && <WebPushPreferences userId={user.id} />}
  </section>;
}
