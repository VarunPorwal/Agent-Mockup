import Link from "next/link";
export default function NotFound() {
  return <div className="sheet mt-10 px-6 py-16 text-center"><h1 className="font-serif text-title font-medium">This page doesn&apos;t exist</h1><p className="mt-2 text-muted">The link may be old, or the address has a typo.</p><Link href="/today" className="mt-4 inline-block font-medium text-promised underline">Go to Today</Link></div>;
}
