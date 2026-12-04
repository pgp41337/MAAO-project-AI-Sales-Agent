"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Logo, Spinner } from "@/components/ui";
import { supabaseBrowser, supabaseConfigured } from "@/lib/supabase/client";

export default function Login() {
  const router = useRouter(); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const google = supabaseConfigured();
  useEffect(() => { const e = new URLSearchParams(location.search).get("error"); if (e) setErr(e); }, []);
  const go = async () => {
    setBusy(true); setErr("");
    if (google) {
      const send = process.env.NEXT_PUBLIC_GMAIL_SEND_ENABLED === "true";
      const { error } = await supabaseBrowser().auth.signInWithOAuth({ provider: "google", options: {
        redirectTo: `${location.origin}/auth/callback`,
        scopes: `https://www.googleapis.com/auth/gmail.compose${send ? " https://www.googleapis.com/auth/gmail.send" : ""}`,
        queryParams: { access_type: "offline", prompt: "consent" } } });
      if (error) { setErr(error.message); setBusy(false); }
    } else {
      const r = await fetch("/api/auth/demo", { method: "POST" });
      if (r.ok) { router.push("/"); router.refresh(); } else { setErr("Could not start demo session"); setBusy(false); }
    }
  };
  return (
    <div className="grid min-h-screen place-items-center p-6">
      <div className="glass-strong w-full max-w-[420px] p-9 text-center">
        <div className="flex justify-center"><Logo /></div>
        <h1 className="mt-8 text-2xl font-semibold tracking-tight text-navy-900">From company name to approved pitch in minutes.</h1>
        <p className="muted mt-3">Research prospects, match the right products from your combined portfolio, and create personalised outreach — with you approving every step.</p>
        <button onClick={go} disabled={busy} className="btn-primary mt-8 h-12 w-full text-[15px]">
          {busy ? <Spinner /> : google ? <svg viewBox="0 0 24 24" className="h-4 w-4"><path fill="#fff" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z" /><path fill="#fff" opacity=".8" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z" /><path fill="#fff" opacity=".6" d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2L6.4 14z" /><path fill="#fff" opacity=".9" d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.8-2.8A10 10 0 0 0 3.1 7.4L6.4 10C7.2 7.7 9.4 5.9 12 5.9z" /></svg> : null}
          {google ? "Continue with Google" : "Continue to local demo"}
        </button>
        {!google && <p className="mt-3 text-xs text-ink-muted">Google sign-in is not configured (no Supabase keys). You’ll get a private local demo account stored on this server.</p>}
        {err && <p className="mt-3 text-sm text-rose-600">{err}</p>}
      </div>
    </div>
  );
}
