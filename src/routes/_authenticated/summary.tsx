import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Loader2, Copy, Download, Save, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { generateSummary } from "@/lib/ai.functions";
import { DocPicker } from "@/components/DocPicker";

export const Route = createFileRoute("/_authenticated/summary")({
  component: SummaryPage,
  head: () => ({ meta: [{ title: "Summary — StudyAI" }] }),
});

function SummaryPage() {
  const qc = useQueryClient();
  const gen = useServerFn(generateSummary);
  const [docId, setDocId] = useState<string>("");
  const [markdown, setMarkdown] = useState("");
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");

  const { data: saved } = useQuery({
    queryKey: ["summaries"],
    queryFn: async () => (await supabase.from("summaries").select("*").order("created_at", { ascending: false })).data ?? [],
  });

  async function run() {
    if (!docId) return toast.error("Select a material first");
    setBusy(true);
    try {
      const { data: doc } = await supabase.from("documents").select("*").eq("id", docId).single();
      if (!doc) throw new Error("Not found");
      setTitle(doc.title);
      const { markdown } = await gen({ data: { content: doc.content, title: doc.title } });
      setMarkdown(markdown);
      toast.success("Summary ready!");
    } catch (e: any) { toast.error(e?.message ?? "Failed"); } finally { setBusy(false); }
  }

  async function save() {
    if (!markdown) return;
    const { data: userData } = await supabase.auth.getUser();
    await supabase.from("summaries").insert({
      user_id: userData.user!.id, document_id: docId || null, title, content: markdown,
    });
    toast.success("Saved");
    qc.invalidateQueries({ queryKey: ["summaries"] });
    qc.invalidateQueries({ queryKey: ["dashboard-stats"] });
  }

  function download() {
    const blob = new Blob([markdown], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${title || "summary"}.md`; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl md:text-4xl font-bold">AI Summary</h1>
        <p className="mt-2 text-muted-foreground">Instant topic overview, definitions and revision notes.</p>
      </div>

      <div className="rounded-3xl border bg-card p-6 space-y-4">
        <DocPicker value={docId} onChange={setDocId} />
        <button onClick={run} disabled={busy || !docId}
          className="rounded-full gradient-brand text-white px-6 py-2.5 text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          Generate Summary
        </button>
      </div>

      {markdown && (
        <div className="rounded-3xl border bg-card p-6">
          <div className="flex flex-wrap gap-2 mb-4">
            <IconBtn onClick={() => { navigator.clipboard.writeText(markdown); toast.success("Copied"); }} icon={<Copy className="h-4 w-4" />}>Copy</IconBtn>
            <IconBtn onClick={download} icon={<Download className="h-4 w-4" />}>Download</IconBtn>
            <IconBtn onClick={save} icon={<Save className="h-4 w-4" />} primary>Save</IconBtn>
          </div>
          <article className="prose prose-neutral dark:prose-invert max-w-none prose-headings:font-display">
            <ReactMarkdown>{markdown}</ReactMarkdown>
          </article>
        </div>
      )}

      {saved && saved.length > 0 && (
        <div>
          <h2 className="font-display text-2xl font-bold mb-4">Saved summaries</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {saved.map((s: any) => (
              <button key={s.id} onClick={() => { setMarkdown(s.content); setTitle(s.title); }}
                className="text-left rounded-2xl border bg-card p-5 hover:shadow-md transition">
                <div className="font-semibold truncate">{s.title}</div>
                <div className="text-xs text-muted-foreground mt-1">{new Date(s.created_at).toLocaleDateString()}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function IconBtn({ onClick, icon, children, primary }: { onClick: () => void; icon: React.ReactNode; children: React.ReactNode; primary?: boolean }) {
  return (
    <button onClick={onClick} className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium ${primary ? "gradient-brand text-white" : "border bg-background hover:bg-accent"}`}>
      {icon} {children}
    </button>
  );
}
