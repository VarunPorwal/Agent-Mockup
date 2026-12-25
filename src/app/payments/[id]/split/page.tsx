import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { payments } from "@/lib/data";
import { SplitEditor } from "./split-editor";
export const metadata: Metadata = { title: "Split a payment" };
export const generateStaticParams = () => payments.map((p) => ({ id: p.id }));
export const dynamicParams = false;
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!payments.some((p) => p.id === id)) notFound();
  return <SplitEditor id={id} />;
}
