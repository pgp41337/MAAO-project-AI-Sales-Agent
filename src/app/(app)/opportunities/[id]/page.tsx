import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { getOpp } from "@/lib/store";
import { Workspace } from "@/components/workspace/Workspace";

export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: { id: string } }) {
  const user = await getUser(); if (!user) redirect("/login");
  const opp = await getOpp(user.id, params.id);
  if (!opp) notFound();
  return <Workspace initial={opp} />;
}
