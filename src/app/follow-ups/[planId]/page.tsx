import type { Metadata } from "next";
import { PlanEditor } from "./plan-editor";
export const metadata: Metadata = { title: "Edit plan" };
export const generateStaticParams = () => [{ planId: "default" }];
export default async function Page({ params }: { params: Promise<{ planId: string }> }) {
  return <PlanEditor planId={(await params).planId} />;
}
