import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { motion } from "framer-motion";
import { GraduationCap, Loader2, Mail, Lock, User } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";

const searchSchema = z.object({ mode: z.enum(["login", "signup"]).optional() });

export const Route = createFileRoute("/auth")({
  validateSearch: (s) => searchSchema.parse(s),
  component: AuthPage,
  head: () => ({ meta: [{ title: "Sign in — StudyAI" }] }),
});

function AuthPage() {
  const { mode } = Route.useSearch();
  const navigate = useNavigate();
  const [tab, setTab] = useState<"login" | "signup">(mode ?? "login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [forgot, setForgot] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/dashboard" });
    });
  }, [navigate]);

  async function handleGoogle() {
    setLoading(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin + "/auth" });
      if (result.error) throw result.error;
      if (result.redirected) return;
      navigate({ to: "/dashboard" });
    } catch (e: any) {
      toast.error(e?.message ?? "Google sign-in failed");
    } finally { setLoading(false); }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (forgot) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + "/auth" });
        if (error) throw error;
        toast.success("Password reset email sent");
        setForgot(false);
        return;
      }
      if (tab === "signup") {
        if (password !== confirm) throw new Error("Passwords don't match");
        if (password.length < 6) throw new Error("Password must be at least 6 characters");
        const { error } = await supabase.auth.signUp({
          email, password,
          options: { emailRedirectTo: window.location.origin + "/dashboard", data: { name } },
        });
        if (error) throw error;
        toast.success("Account created! Check your email if confirmation is required.");
        navigate({ to: "/dashboard" });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: "/dashboard" });
      }
    } catch (e: any) {
      toast.error(e?.message ?? "Something went wrong");
    } finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen grid md:grid-cols-2">
      <div className="hidden md:flex flex-col justify-between p-10 gradient-brand text-white relative overflow-hidden">
        <Link to="/" className="flex items-center gap-2 font-display font-bold text-xl relative z-10">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white/20 backdrop-blur">
            <GraduationCap className="h-5 w-5" />
          </span>
          StudyAI
        </Link>
        <div className="relative z-10">
          <h2 className="font-display text-4xl font-bold leading-tight">Turn every page into a personal quiz.</h2>
          <p className="mt-4 text-white/80 max-w-md">Summaries, flashcards, quizzes and a 7-day study plan — from your own material.</p>
        </div>
        <div className="text-sm text-white/70 relative z-10">© {new Date().getFullYear()} StudyAI</div>
        <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-amber/40 blur-3xl" />
      </div>

      <div className="flex items-center justify-center p-6 md:p-10">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <div className="glass rounded-3xl p-8 shadow-xl">
            <h1 className="font-display text-3xl font-bold">
              {forgot ? "Reset password" : tab === "login" ? "Welcome back" : "Create your account"}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {forgot ? "We'll email you a reset link." : tab === "login" ? "Sign in to continue studying." : "Start learning in seconds."}
            </p>

            {!forgot && (
              <div className="mt-6 flex gap-2 rounded-full border p-1 bg-background/60">
                {(["login", "signup"] as const).map((t) => (
                  <button key={t} onClick={() => setTab(t)} type="button"
                    className={`flex-1 rounded-full py-2 text-sm font-medium transition ${tab === t ? "gradient-brand text-white shadow" : "text-muted-foreground"}`}>
                    {t === "login" ? "Login" : "Sign up"}
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {tab === "signup" && !forgot && (
                <Field icon={<User className="h-4 w-4" />} label="Name" value={name} onChange={setName} required placeholder="Ada Lovelace" />
              )}
              <Field icon={<Mail className="h-4 w-4" />} label="Email" value={email} onChange={setEmail} type="email" required placeholder="you@school.edu" />
              {!forgot && (
                <Field icon={<Lock className="h-4 w-4" />} label="Password" value={password} onChange={setPassword} type="password" required placeholder="••••••••" />
              )}
              {tab === "signup" && !forgot && (
                <Field icon={<Lock className="h-4 w-4" />} label="Confirm password" value={confirm} onChange={setConfirm} type="password" required placeholder="••••••••" />
              )}

              {tab === "login" && !forgot && (
                <button type="button" onClick={() => setForgot(true)} className="text-xs text-primary font-medium hover:underline">
                  Forgot password?
                </button>
              )}

              <button type="submit" disabled={loading}
                className="w-full rounded-full gradient-brand text-white py-3 text-sm font-semibold shadow-lg disabled:opacity-60 inline-flex items-center justify-center gap-2">
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {forgot ? "Send reset link" : tab === "login" ? "Sign in" : "Create account"}
              </button>

              {forgot && (
                <button type="button" onClick={() => setForgot(false)} className="w-full text-xs text-muted-foreground hover:text-foreground">
                  Back to login
                </button>
              )}
            </form>

            {!forgot && (
              <>
                <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
                  <div className="h-px flex-1 bg-border" /> OR <div className="h-px flex-1 bg-border" />
                </div>
                <button onClick={handleGoogle} disabled={loading}
                  className="w-full rounded-full border py-3 text-sm font-medium bg-card hover:bg-accent inline-flex items-center justify-center gap-3 disabled:opacity-60">
                  <GoogleIcon /> Continue with Google
                </button>
              </>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function Field({ icon, label, value, onChange, type = "text", required, placeholder }: {
  icon: React.ReactNode; label: string; value: string; onChange: (v: string) => void;
  type?: string; required?: boolean; placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <div className="mt-1.5 relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">{icon}</span>
        <input value={value} onChange={(e) => onChange(e.target.value)} type={type} required={required} placeholder={placeholder}
          className="w-full rounded-xl border bg-background px-10 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/40" />
      </div>
    </label>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
