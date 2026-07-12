import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { LogOut, Save, User as UserIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/profile")({
  component: ProfilePage,
  head: () => ({ meta: [{ title: "Profile — StudyAI" }] }),
});

function ProfilePage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");

  const { data } = useQuery({
    queryKey: ["profile-full"],
    queryFn: async () => {
      const { data: userData } = await supabase.auth.getUser();
      const [prof, docs, results] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", userData.user!.id).maybeSingle(),
        supabase.from("documents").select("id"),
        supabase.from("quiz_results").select("score"),
      ]);
      const scores = (results.data ?? []).map((r: any) => Number(r.score));
      return {
        user: userData.user,
        profile: prof.data,
        docs: docs.data?.length ?? 0,
        quizzes: results.data?.length ?? 0,
        avg: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0,
      };
    },
  });

  async function save() {
    setSaving(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      await supabase.from("profiles").update({ name: name || data?.profile?.name }).eq("id", userData.user!.id);
      toast.success("Profile updated");
      qc.invalidateQueries({ queryKey: ["profile-full"] });
    } catch (e: any) { toast.error(e?.message ?? "Failed"); } finally { setSaving(false); }
  }

  async function signOut() {
    await qc.cancelQueries(); qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const displayName = name || data?.profile?.name || data?.user?.email?.split("@")[0] || "";
  const avatar = data?.profile?.avatar_url;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <h1 className="font-display text-3xl md:text-4xl font-bold">Profile</h1>

      <div className="rounded-3xl border bg-card p-8">
        <div className="flex items-center gap-6">
          {avatar ? (
            <img src={avatar} alt="" className="h-20 w-20 rounded-full object-cover border-4 border-primary/20" />
          ) : (
            <div className="h-20 w-20 rounded-full gradient-brand text-white flex items-center justify-center text-3xl font-bold font-display">
              {displayName.charAt(0).toUpperCase() || <UserIcon className="h-8 w-8" />}
            </div>
          )}
          <div>
            <div className="font-display text-2xl font-bold">{displayName}</div>
            <div className="text-sm text-muted-foreground">{data?.user?.email}</div>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4 mt-8">
          <Stat label="Documents uploaded" value={data?.docs ?? 0} />
          <Stat label="Quizzes taken" value={data?.quizzes ?? 0} />
          <Stat label="Average score" value={`${data?.avg ?? 0}%`} />
        </div>

        <div className="mt-8 space-y-3">
          <label className="block">
            <span className="text-xs font-medium text-muted-foreground">Display name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={data?.profile?.name ?? "Your name"}
              className="mt-1.5 w-full rounded-xl border bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/40" />
          </label>
          <div className="flex flex-wrap gap-2">
            <button onClick={save} disabled={saving}
              className="rounded-full gradient-brand text-white px-5 py-2 text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save changes
            </button>
            <button onClick={signOut}
              className="rounded-full border px-5 py-2 text-sm font-semibold inline-flex items-center gap-2 hover:bg-destructive hover:text-destructive-foreground hover:border-destructive transition">
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-2xl border bg-background p-5">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-2 text-2xl font-display font-bold">{value}</div>
    </div>
  );
}
