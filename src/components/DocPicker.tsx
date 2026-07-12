import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function DocPicker({ value, onChange, label = "Material" }: {
  value: string; onChange: (v: string) => void; label?: string;
}) {
  const { data } = useQuery({
    queryKey: ["documents-picker"],
    queryFn: async () => (await supabase.from("documents").select("id,title").order("created_at", { ascending: false })).data ?? [],
  });
  return (
    <label className="block">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 w-full rounded-xl border bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/40">
        <option value="">— Select a material —</option>
        {(data ?? []).map((d: any) => <option key={d.id} value={d.id}>{d.title}</option>)}
      </select>
    </label>
  );
}
