import { signInReturnPath } from "@/lib/auth-navigation";
import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";

export default function AuthCallback() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const next = signInReturnPath(new URLSearchParams(location.search).get("next"));
    const retry = next ? `/auth/welcome?next=${encodeURIComponent(next)}` : "/auth/welcome";
    const handleCallback = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();

        if (error) throw error;

        if (session) {
          // An invited owner becomes an administrator on first sign-in; for everyone else this does nothing.
          await supabase.rpc("accept_admin_invite" as never).then(() => undefined, () => undefined);
          if (next) { navigate(next, { replace: true }); return; }
          // Check if user has completed onboarding
          const { data: profile } = await supabase
            .from("profiles")
            .select("onboarding_completed")
            .eq("id", session.user.id)
            .single();

          if (profile?.onboarding_completed) {
            navigate("/app/dashboard", { replace: true });
          } else {
            navigate("/onboarding", { replace: true });
          }
        } else {
          navigate(retry, { replace: true });
        }
      } catch (error) {
        console.error("Auth callback error:", error);
        navigate(retry, { replace: true });
      }
    };

    handleCallback();
  }, [navigate, location.search]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="text-center space-y-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
        <p className="text-muted-foreground">Signing you in…</p>
      </div>
    </div>
  );
}
