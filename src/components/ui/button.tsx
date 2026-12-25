import { cn } from "@/lib/format";

type Variant = "primary" | "secondary" | "ghost" | "danger";
const styles: Record<Variant, string> = {
  primary: "bg-side text-white hover:bg-[#23426a] active:scale-[.97]",
  secondary: "border border-[#d0d4da] bg-surface text-ink hover:border-pencil-line hover:bg-soft active:scale-[.97]",
  ghost: "text-muted hover:bg-ink/6 hover:text-ink",
  danger: "text-problem hover:bg-problem-bg",
};
export const buttonClass = (v: Variant = "secondary", size: "sm" | "md" = "md", extra?: string) =>
  cn("tap inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-control font-medium", size === "sm" ? "h-8 px-2.5 text-[0.8125rem]" : "h-9 px-3.5 text-body", styles[v], extra);

export function Button({ variant = "secondary", size = "md", className, ...p }: React.ComponentProps<"button"> & { variant?: Variant; size?: "sm" | "md" }) {
  return <button type="button" className={buttonClass(variant, size, className)} {...p} />;
}
export const Kbd = ({ children }: { children: React.ReactNode }) => (
  <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-line bg-surface px-1 font-sans text-small text-muted">{children}</kbd>
);
export const inputClass = "tap h-9 w-full rounded-control border border-line bg-surface px-3 text-body text-ink placeholder:text-muted hover:border-pencil-line focus:border-promised focus:outline-2 focus:-outline-offset-1 focus:outline-promised";
