"use client";

import { Printer } from "lucide-react";

export function AccountingPrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="secondary-action gap-2 print:hidden">
      <Printer className="size-4" />
      طباعة التقرير
    </button>
  );
}
