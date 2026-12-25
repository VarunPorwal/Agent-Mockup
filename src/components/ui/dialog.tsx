"use client";
import { X } from "lucide-react";
import { Dialog as D } from "radix-ui";
import { cn } from "@/lib/format";

export function Dialog({ open, onClose, title, description, children, className, footer }: {
  open: boolean; onClose: () => void; title: string; description?: string; children: React.ReactNode; className?: string; footer?: React.ReactNode;
}) {
  return (
    <D.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-60 animate-fade bg-ink/30" />
        <D.Content {...(description ? {} : { "aria-describedby": undefined })} data-lenis-prevent
          className={cn("fixed z-60 flex flex-col overflow-hidden bg-surface shadow-glass outline-none max-md:inset-x-0 max-md:bottom-0 max-md:max-h-[92dvh] max-md:animate-sheet max-md:rounded-t-glass md:inset-0 md:m-auto md:h-fit md:max-h-[86vh] md:w-[560px] md:animate-pop md:rounded-glass", className)}>
          <header className="flex items-start gap-4 px-6 pt-5 pb-3">
            <div className="min-w-0 flex-1">
              <D.Title className="text-section font-semibold">{title}</D.Title>
              {description && <D.Description className="mt-0.5 text-body text-muted">{description}</D.Description>}
            </div>
            <D.Close aria-label="Close" className="tap -mr-2 grid size-8 place-items-center rounded-control text-muted hover:bg-soft hover:text-ink"><X size={18} /></D.Close>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-5">{children}</div>
          {footer && <footer className="flex flex-wrap items-center gap-2 border-t border-line px-6 py-4 max-md:pb-[max(16px,env(safe-area-inset-bottom))]">{footer}</footer>}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
