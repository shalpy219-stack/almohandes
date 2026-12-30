"use client";

import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function LogoutButton() {
  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/";
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-[#a9b9cf] transition hover:border-[#1597ff]/35 hover:text-[#1597ff]"
    >
      <LogOut className="size-4" />
      خروج
    </button>
  );
}
