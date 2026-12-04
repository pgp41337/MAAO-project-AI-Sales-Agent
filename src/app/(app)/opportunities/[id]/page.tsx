import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { getOpp } from "@/lib/store";
import { Workspace } from "@/components/workspace/Workspace";
import { LocalWorkspace } from "@/components/workspace/LocalWorkspace";

export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: { id: string } }) {
  const user = await getUser(); if (!user) redirect("/login");
  const opp = await getOpp(user.id, params.id);
  return opp ? <Workspace initial={opp} /> : <LocalWorkspace id={params.id} />;
}
