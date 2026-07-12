import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { motion } from "framer-motion";
import { UploadCloud, FileText, Trash2, Loader2, Search, ClipboardPaste } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { extractText, countWords } from "@/lib/extract";

export const Route = createFileRoute("/_authenticated/upload")({
  component: UploadPage,
  head: () => ({ meta: [{ title: "Upload — StudyAI" }] }),
});

function UploadPage() {
  const qc = useQueryClient();
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [pasteTitle, setPasteTitle] = useState("");
  const [pasteText, setPasteText] = useState("");
  const [search, setSearch] = useState("");

  const { data: docs } = useQuery({
    queryKey: ["documents"],
    queryFn: async () => {
      const { data, error } = await supabase.from("documents").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  async function handleFiles(files: FileList | File[]) {
  const arr = Array.from(files);
  setBusy(true);

  try {
    for (let i = 0; i < arr.length; i++) {
      const file = arr[i];

      setProgress(Math.round((i / arr.length) * 30));

      const content = await extractText(file);

      if (!content.trim()) {
        throw new Error(`No text extracted from ${file.name}`);
      }

      setProgress(50);

      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("http://127.0.0.1:5000/api/upload", {
        method: "POST",
        body: formData,
      });

     const result = await response.json();

if (!response.ok) {
  throw new Error(result.error);
}

setProgress(70);

// Save document in Supabase
const { data: userData } = await supabase.auth.getUser();

const { error: dbErr } = await supabase
  .from("documents")
  .insert({
    user_id: userData.user!.id,
    title: file.name.replace(/\.[^.]+$/, ""),
    file_path: null,
    file_type: file.type || file.name.split(".").pop(),
    content,
    word_count: countWords(content),
  });

if (dbErr) {
  throw dbErr;
}

setProgress(100);

toast.success(`${file.name} uploaded successfully`);

qc.invalidateQueries({ queryKey: ["documents"] });
qc.invalidateQueries({ queryKey: ["dashboard-stats"] });
    }

    setProgress(100);

    toast.success("Upload Complete!");

  } catch (e: any) {

    toast.error(e.message || "Upload Failed");

  } finally {

    setBusy(false);

    setTimeout(() => setProgress(0), 1000);

  }
}

  async function savePaste() {
    if (!pasteTitle.trim() || pasteText.trim().length < 20) {
      return toast.error("Add a title and at least 20 characters of notes.");
    }
    setBusy(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      const { error } = await supabase.from("documents").insert({
        user_id: userData.user!.id,
        title: pasteTitle,
        file_type: "text/plain",
        content: pasteText,
        word_count: countWords(pasteText),
      });
      if (error) throw error;
      toast.success("Notes saved");
      setPasteTitle(""); setPasteText("");
      qc.invalidateQueries({ queryKey: ["documents"] });
    } catch (e: any) { toast.error(e?.message ?? "Failed"); } finally { setBusy(false); }
  }

  async function del(id: string, path: string | null) {
    if (!confirm("Delete this material?")) return;
    if (path) await supabase.storage.from("study-materials").remove([path]);
    await supabase.from("documents").delete().eq("id", id);
    toast.success("Deleted");
    qc.invalidateQueries({ queryKey: ["documents"] });
  }

  const filtered = (docs ?? []).filter((d: any) => d.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="font-display text-3xl md:text-4xl font-bold">Upload material</h1>
        <p className="mt-2 text-muted-foreground">PDF, DOCX, TXT — or paste notes directly.</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <motion.div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); handleFiles(e.dataTransfer.files); }}
          className={`rounded-3xl border-2 border-dashed p-8 text-center transition ${dragging ? "border-primary bg-primary/5" : "border-border bg-card"}`}>
          <div className="mx-auto h-16 w-16 rounded-2xl gradient-brand text-white flex items-center justify-center shadow-lg">
            <UploadCloud className="h-8 w-8" />
          </div>
          <h3 className="mt-4 font-display text-xl font-bold">Drag & drop files</h3>
          <p className="mt-1 text-sm text-muted-foreground">or click to browse</p>
          <input id="file-in" type="file" multiple accept=".pdf,.docx,.txt,application/pdf,text/plain"
            className="hidden" onChange={(e) => e.target.files && handleFiles(e.target.files)} />
          <label htmlFor="file-in" className="mt-4 inline-flex cursor-pointer rounded-full gradient-brand text-white px-5 py-2.5 text-sm font-semibold shadow">
            {busy ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Processing…</> : "Browse files"}
          </label>
          {progress > 0 && (
            <div className="mt-6 h-2 rounded-full bg-muted overflow-hidden">
              <div className="h-full gradient-brand transition-all" style={{ width: `${progress}%` }} />
            </div>
          )}
        </motion.div>

        <div className="rounded-3xl border bg-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <ClipboardPaste className="h-5 w-5 text-primary" />
            <h3 className="font-display text-xl font-bold">Paste notes</h3>
          </div>
          <input value={pasteTitle} onChange={(e) => setPasteTitle(e.target.value)} placeholder="Title (e.g. Biology Ch 3)"
            className="w-full rounded-xl border bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/40" />
          <textarea value={pasteText} onChange={(e) => setPasteText(e.target.value)} rows={10} placeholder="Paste your study notes here…"
            className="mt-3 w-full rounded-xl border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/40 resize-y" />
          <button onClick={savePaste} disabled={busy}
            className="mt-3 w-full rounded-full gradient-brand text-white py-2.5 text-sm font-semibold disabled:opacity-60">
            Save notes
          </button>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-2xl font-bold">Your materials</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search…"
              className="rounded-full border bg-card pl-9 pr-4 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/40" />
          </div>
        </div>
        {filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-10">No materials yet.</p>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((d: any) => (
              <div key={d.id} className="rounded-2xl border bg-card p-5 group hover:shadow-md transition">
                <div className="flex items-start justify-between">
                  <FileText className="h-5 w-5 text-primary" />
                  <button onClick={() => del(d.id, d.file_path)} className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <h4 className="mt-3 font-semibold truncate">{d.title}</h4>
                <p className="mt-1 text-xs text-muted-foreground">{d.word_count} words · {new Date(d.created_at).toLocaleDateString()}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
