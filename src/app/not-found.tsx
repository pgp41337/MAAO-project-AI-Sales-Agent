import Link from "next/link";
import { Logo } from "@/components/ui";
export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center p-6">
      <div className="glass-strong max-w-md p-9 text-center">
        <div className="flex justify-center"><Logo /></div>
        <h1 className="mt-6 text-2xl font-semibold text-navy-900">Page not found</h1>
        <p className="muted mt-2">The page you’re looking for doesn’t exist or was removed.</p>
        <Link href="/" className="btn-primary mt-6">Start a new pitch</Link>
      </div>
    </div>
  );
}
