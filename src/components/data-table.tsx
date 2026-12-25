"use client";
import { createColumnHelper, createSortedRowModel, rowSortingFeature, sortFn_alphanumeric, sortFn_basic, tableFeatures, useTable, type ColumnDef } from "@tanstack/react-table";
import { ArrowDown, ArrowUp } from "lucide-react";
import { cn } from "@/lib/format";

const features = tableFeatures({ rowSortingFeature, sortedRowModel: createSortedRowModel(), sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic } });
export const columnsFor = <T extends object>() => createColumnHelper<typeof features, T>();
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Columns<T extends object> = ColumnDef<typeof features, T, any>[];
export interface ColMeta { right?: boolean; className?: string }

export function DataTable<T extends object>({ data, columns, rowId, selected, onOpen, label, mobile }: { data: T[]; columns: Columns<T>; rowId: (r: T) => string; selected?: string | null; onOpen: (r: T) => void; label: string; mobile: (r: T) => React.ReactNode }) {
  const table = useTable({ features, columns, data, getRowId: rowId });
  const rows = table.getRowModel().rows;
  return (<>
    <table aria-label={label} className="w-full table-fixed border-collapse max-md:hidden">
      <thead><tr className="border-b border-line">{table.getHeaderGroups()[0].headers.map((h) => {
        const m = h.column.columnDef.meta as ColMeta | undefined; const dir = h.column.getIsSorted();
        return <th key={h.id} scope="col" aria-sort={dir === "asc" ? "ascending" : dir === "desc" ? "descending" : undefined} className={cn("h-10 px-3 text-left font-medium text-muted first:pl-5 last:pr-5", m?.right && "text-right", m?.className)}>
          {h.column.getCanSort() ? <button type="button" onClick={h.column.getToggleSortingHandler()} className={cn("tap inline-flex items-center gap-1 hover:text-ink", dir && "text-ink")}><table.FlexRender header={h} />{dir === "asc" ? <ArrowUp size={13} aria-hidden /> : dir === "desc" ? <ArrowDown size={13} aria-hidden /> : null}</button> : <table.FlexRender header={h} />}</th>;
      })}</tr></thead>
      <tbody>{rows.map((r) => (
        <tr key={r.id} data-row={r.id} data-selected={selected === r.id} onClick={(e) => { if (!(e.target as HTMLElement).closest("a,button,input,label")) onOpen(r.original); }} className={cn("tap group h-12 cursor-pointer border-b border-line last:border-0", selected === r.id ? "bg-soft" : "hover:bg-soft")}>
          {r.getAllCells().map((c) => { const m = c.column.columnDef.meta as ColMeta | undefined; return <td key={c.id} className={cn("truncate px-3 first:pl-5 last:pr-5 first:transition-shadow first:duration-200 first:group-hover:shadow-[inset_3px_0_0_#14161c]", m?.right && "text-right", m?.className)}><table.FlexRender cell={c} /></td>; })}
        </tr>))}</tbody>
    </table>
    <ul className="divide-y divide-line md:hidden">{rows.map((r) => <li key={r.id} data-row={r.id}>{mobile(r.original)}</li>)}</ul>
  </>);
}
