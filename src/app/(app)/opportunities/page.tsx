import { OppList } from "@/components/OppList";
export default function Page() {
  return <div className="mx-auto max-w-[1100px]"><h1 className="h1">My opportunities</h1><p className="muted mb-5 mt-1">Every researched company is saved here. Reopen one to continue where you left off.</p><OppList /></div>;
}
