import { OppList } from "@/components/OppList";
export default function Page() {
  return <div className="mx-auto max-w-[1100px]"><h1 className="h1">Saved companies</h1><p className="muted mb-5 mt-1">Companies you starred for quick access.</p><OppList starredOnly /></div>;
}
