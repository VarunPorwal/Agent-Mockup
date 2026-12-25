import type { Metadata } from "next";
import { Learned } from "./learned";
export const metadata: Metadata = { title: "Learned" };
export default function Page() { return <Learned />; }
