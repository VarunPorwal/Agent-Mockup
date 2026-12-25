import type { Metadata } from "next";
import { Suspense } from "react";
import { Replies } from "./replies";
export const metadata: Metadata = { title: "Replies" };
export default function Page() { return <Suspense><Replies /></Suspense>; }
