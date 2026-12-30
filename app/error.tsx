"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(JSON.stringify({ event: "ui_error", digest: error.digest })); }, [error.digest]);
  return <main className="grid min-h-screen place-items-center px-5"><div className="max-w-md rounded-3xl border border-rose-300/20 bg-[#0c2032] p-8 text-center"><h1 className="text-2xl font-black text-white">حدث خطأ غير متوقع</h1><p className="mt-3 leading-7 text-[#91a5bd]">لم تُخصم أي مبالغ بسبب هذه الصفحة. حاول مرة أخرى، وإذا استمرت المشكلة تواصل معنا.</p><Button onClick={reset} className="mt-6">إعادة المحاولة</Button></div></main>;
}
