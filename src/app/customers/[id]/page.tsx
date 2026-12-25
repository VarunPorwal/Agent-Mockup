import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { customerById, customers } from "@/lib/data";
import { CustomerPage } from "./customer-page";
export const generateStaticParams = () => customers.map((c) => ({ id: c.id }));
export const dynamicParams = false;
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> { return { title: customerById[(await params).id]?.name ?? "Customer" }; }
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; if (!customerById[id]) notFound();
  return <CustomerPage id={id} />;
}
