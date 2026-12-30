import Link from "next/link";
import { ArrowRight, SearchX } from "lucide-react";
import { Navbar } from "@/components/navbar";

export default function NotFound() {
  return (
    <main className="min-h-screen">
      <Navbar />
      <section className="mx-auto flex min-h-[75vh] max-w-xl flex-col items-center justify-center px-5 text-center">
        <span className="grid size-16 place-items-center rounded-2xl bg-[#1597ff]/10 text-[#1597ff]">
          <SearchX className="size-8" />
        </span>
        <p className="mt-6 text-sm font-bold text-[#1597ff]">404</p>
        <h1 className="mt-2 text-4xl font-black text-white">الصفحة غير موجودة</h1>
        <p className="mt-4 leading-7 text-[#8fa3bc]">ربما تم تغيير الرابط أو حذف المنتج الذي تبحث عنه.</p>
        <Link href="/" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#1597ff] px-6 py-3 font-black text-[#061722]">
          العودة للرئيسية <ArrowRight className="size-4" />
        </Link>
      </section>
    </main>
  );
}
