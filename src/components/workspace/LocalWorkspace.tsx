"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { FolderOpen } from "lucide-react";
import { Workspace } from "./Workspace";
import { Empty, Spinner } from "../ui";
import { getLocal } from "@/lib/localStore";
import type { Opportunity } from "@/lib/types";

/** Demo mode on serverless hosts: open the opportunity from this browser's copy. */
export function LocalWorkspace({ id }: { id: string }) {
  const [o, setO] = useState<Opportunity | null | undefined>(undefined);
  useEffect(() => { setO(getLocal(id) ?? null); }, [id]);
  if (o === undefined) return <div className="flex justify-center py-20"><Spinner className="h-6 w-6 text-accent" /></div>;
  if (!o) return <Empty icon={<FolderOpen className="h-8 w-8 text-accent" />} title="Opportunity not found" text="It may have been deleted, or it was created in another browser while running in demo mode." action={<Link href="/opportunities" className="btn-primary mt-3">Back to my opportunities</Link>} />;
  return <Workspace initial={o} />;
}
