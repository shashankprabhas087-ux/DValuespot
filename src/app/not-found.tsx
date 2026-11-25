import Link from "next/link";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
      <div className="mb-4 rounded-full bg-slate-100 p-4 text-slate-500">
        <SearchX className="h-8 w-8" />
      </div>
      <Badge variant="demo" className="mb-2">404 — NOT FOUND</Badge>
      <h1 className="text-2xl font-bold text-slate-900">Page or stock not found</h1>
      <p className="mt-2 text-sm text-slate-500">
        The requested route or mock stock symbol does not exist in ValueSpot&apos;s simulated catalogue.
      </p>
      <div className="mt-6 flex gap-3">
        <Link href="/stocks">
          <Button>Browse Mock Stocks</Button>
        </Link>
        <Link href="/">
          <Button variant="outline">Back to Home</Button>
        </Link>
      </div>
    </div>
  );
}
