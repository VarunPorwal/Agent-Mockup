// Turns examples.xlsx into typed JSON. Run with: npm run data
import { readFileSync, writeFileSync } from "node:fs";
import * as XLSX from "xlsx";

const wb = XLSX.read(readFileSync(new URL("../examples.xlsx", import.meta.url)));
const rows = (name) => XLSX.utils.sheet_to_json(wb.Sheets[name], { defval: null });

const out = {
  invoices: rows("Invoices").map((r) => ({
    id: r["Invoice"], customer: r["Customer"], contact: r["Contact"],
    invoiceDate: r["Invoice date"], dueDate: r["Due date"], amount: r["Amount (Rs)"],
  })),
  replies: rows("Customer replies").map((r) => ({
    customer: r["Customer"], invoices: r["Invoice(s)"].split(",").map((s) => s.trim()), text: r["What they wrote"],
  })),
  payments: rows("Bank payments").map((r) => ({
    date: r["Date"], narration: r["Bank narration"], ref: r["Reference"], amount: r["Amount (Rs)"],
  })),
};
writeFileSync(new URL("../src/data/workbook.json", import.meta.url), JSON.stringify(out, null, 2) + "\n");
console.log(Object.entries(out).map(([k, v]) => `${k}: ${v.length}`).join(", "));
