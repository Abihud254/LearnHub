import { saveSettingsAction } from "@/app/admin/_actions";
import { getCurrentUser } from "@/lib/current-user";
import { getUserPreferences } from "@/lib/db";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const user = await getCurrentUser();
  const preferences = await getUserPreferences(user.id);
  const { saved } = await searchParams;
  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8"><div className="mx-auto max-w-3xl"><h1 className="text-3xl font-bold">Settings</h1><p className="mt-2 text-[#65736b]">Manage your profile, learning preferences, and account notifications.</p>{saved ? <p className="mt-4 rounded-xl bg-[#e8f5ec] px-4 py-3 text-sm font-semibold text-[#147245]">Settings saved.</p> : null}<form action={saveSettingsAction} className="mt-6 grid gap-5 rounded-2xl border border-[#dce6df] bg-white p-5 shadow-sm sm:p-6">
      <label className="grid gap-2 text-sm font-semibold">Full name<input name="name" defaultValue={user.name ?? ""} placeholder="e.g. Amina Njeri" className="rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label>
      <div className="grid gap-2 text-sm font-semibold">Phone number<input readOnly value={user.phone} className="rounded-xl border border-[#dce6df] bg-[#f4f7f4] px-3 py-3 font-normal text-[#65736b]" /></div>
      <label className="grid gap-2 text-sm font-semibold">Learning language<select name="language" defaultValue={preferences.language} className="rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal"><option>English</option><option>Swahili</option></select></label>
      <label className="flex items-center gap-3 rounded-xl border border-[#dce6df] p-4 text-sm font-semibold"><input type="checkbox" name="notifications" defaultChecked={preferences.notifications} />Learning notifications</label>
      <label className="flex items-center gap-3 rounded-xl border border-[#dce6df] p-4 text-sm font-semibold"><input type="checkbox" name="weeklySummary" defaultChecked={preferences.weekly_summary} />Weekly progress summary</label>
      <button className="rounded-xl bg-[#196c4b] px-5 py-3 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#14593f] active:translate-y-0">Save settings</button>
    </form></div></div>
  );
}
