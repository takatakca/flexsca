import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { notifyBrowserUnreadIncrease } from '@/lib/browser-notifications';

export function useUnreadNotifications() {
  const {user}=useAuth();
  const previous = useRef<{userId:string;count:number}|null>(null);
  const query = useQuery({
    queryKey:['unread-notifications',user?.id],enabled:!!user,refetchInterval:30000,
    queryFn:async()=>{
      const collected=await supabase.rpc('collect_due_follow_ups');
      if(collected.error) throw new Error('Unable to refresh due follow-ups.');
      const {count,error}=await supabase.from('notifications').select('id',{count:'exact',head:true}).eq('user_id',user!.id).is('read_at',null);
      if(error) throw new Error('Unable to load unread updates.');
      return count ?? 0;
    },
  });

  useEffect(()=>{
    if(!user?.id){previous.current=null;return;}
    if(query.data===undefined)return;
    const last=previous.current;
    previous.current={userId:user.id,count:query.data};
    if(last?.userId===user.id) notifyBrowserUnreadIncrease(user.id,last.count,query.data);
  },[query.data,user?.id]);

  return query;
}
