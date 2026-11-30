"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useStore } from "@/components/StoreProvider";

export default function SettingsPage() {
  const { user, mode, logout, notify } = useStore();
  const router = useRouter();
  const [newsletter, setNewsletter] = useState(false);
  const [orderEmails, setOrderEmails] = useState(true);
  useEffect(() => { const saved = localStorage.getItem("magentapress-preferences"); if (saved) { const value = JSON.parse(saved) as { newsletter?: boolean; orderEmails?: boolean }; setNewsletter(Boolean(value.newsletter)); setOrderEmails(value.orderEmails !== false); } }, []);
  return <section><p className="eyebrow muted">Preferences & security</p><h2 className="editorial-title mt-3 text-4xl">Account settings</h2>
    <div className="mt-8 border-y border-line py-6"><h3 className="font-medium">Profile</h3><dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2"><div><dt className="muted">Name</dt><dd className="mt-1">{user?.displayName}</dd></div><div><dt className="muted">Email</dt><dd className="mt-1 break-all">{user?.email}</dd></div><div><dt className="muted">Data mode</dt><dd className="mt-1 capitalize">{mode}</dd></div><div><dt className="muted">Role</dt><dd className="mt-1">{user?.role || "Customer"}</dd></div></dl></div>
    <form className="border-b border-line py-6" onSubmit={event => { event.preventDefault(); localStorage.setItem("magentapress-preferences", JSON.stringify({ newsletter, orderEmails })); notify("Preferences saved in this browser.", "success"); }}><h3 className="font-medium">Communication</h3><label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3 text-sm"><input type="checkbox" checked={newsletter} onChange={event => setNewsletter(event.target.checked)} className="h-4 w-4 accent-[var(--action)]" />Occasional new-title announcements</label><label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm"><input type="checkbox" checked={orderEmails} onChange={event => setOrderEmails(event.target.checked)} className="h-4 w-4 accent-[var(--action)]" />Order and delivery emails</label><p className="mt-2 text-xs muted">This preference panel is browser-local. Production email delivery requires configured Cloud Messaging or an email provider.</p><button className="button button-secondary mt-4">Save preferences</button></form>
    <div className="py-6"><h3 className="font-medium">Session</h3><p className="mt-2 text-sm muted">Sign out on this device. Your server-side account remains unchanged.</p><button className="button button-secondary mt-4" onClick={async () => { await logout(); router.push("/"); }}><LogOut size={16} />Sign out</button></div>
  </section>;
}
