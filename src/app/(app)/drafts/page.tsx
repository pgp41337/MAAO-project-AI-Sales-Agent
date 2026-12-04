"use client";
import Link from "next/link";
import { Mail } from "lucide-react";
import { useOpps } from "@/components/OppList";
import { Empty, Spinner } from "@/components/ui";
import { fmtDate } from "@/lib/util";

export default function Drafts() {
  const { rows } = useOpps();
  if (!rows) return <div className="flex justify-center py-20"><Spinner className="h-6 w-6 text-accent" /></div>;
  const drafts = rows.flatMap((r) => r.emails.map((e) => ({ ...e, opp: r })));
  return (
    <div className="mx-auto max-w-[1100px]"><h1 className="h1">Drafts</h1><p className="muted mb-5 mt-1">Every outreach email across your opportunities.</p>
      {!drafts.length ? <Empty icon={<Mail className="h-8 w-8 text-accent" />} title="No drafts yet" text="Generate emails from the Outreach stage of an opportunity." /> :
      <div className="glass divide-y divide-slate-100">{drafts.map((d) => (
        <Link key={d.opp.id + d.personaId} href={`/opportunities/${d.opp.id}#outreach`} className="flex flex-wrap items-center gap-3 px-4 py-3 hover:bg-white/60">
          <div className="min-w-0 flex-1"><div className="truncate font-medium text-navy-900">{d.subject}</div><div className="text-xs text-ink-muted">{d.opp.company} · {d.role}</div></div>
          <span className={d.sent ? "chip bg-emerald-50 text-emerald-700" : d.draft ? "chip bg-accent-soft text-accent" : "chip bg-slate-100 text-slate-600"}>{d.sent ? "Sent" : d.draft ? "Gmail draft" : "Draft"}</span>
          <span className="w-24 text-right text-xs text-ink-muted">{fmtDate(d.opp.updatedAt)}</span></Link>))}</div>}
    </div>
  );
}
