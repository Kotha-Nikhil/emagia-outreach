"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Eye, EyeOff } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Registration failed");
        setLoading(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      console.error(err);
      setError("Unexpected error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="page-enter flex min-h-screen">
      {/* Left branding panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-[var(--accent-primary)] to-[var(--card-purple)] items-center justify-center p-12">
        <div className="text-center">
          <div className="w-20 h-20 rounded-[var(--radius-xl)] bg-white/20 backdrop-blur-sm flex items-center justify-center text-white font-bold text-2xl tracking-wide mx-auto mb-8">
            SCC
          </div>
          <h2 className="text-3xl font-bold text-white mb-3">Sales Command Center</h2>
          <p className="text-white/70 text-lg max-w-sm mx-auto">
            AI-powered outreach platform for intelligent lead discovery and engagement.
          </p>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center bg-[var(--bg-page)] p-6">
        <div className="w-full max-w-[420px] bg-[var(--bg-card)] rounded-[var(--radius-xl)] shadow-[var(--shadow-lg)] p-8">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-[var(--radius-md)] bg-gradient-to-br from-[var(--accent-primary)] to-[var(--card-purple)] flex items-center justify-center text-white font-bold text-sm">
              SCC
            </div>
            <span className="font-bold text-[var(--text-primary)]">Sales Command Center</span>
          </div>

          <h1 className="text-xl font-bold text-[var(--text-primary)] mb-2">Create your account</h1>
          <p className="text-sm text-[var(--text-secondary)] mb-6">
            Spin up AI-driven outreach, lead discovery, and booking in minutes.
          </p>

          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <Input
              label="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
            />
            <Input
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
            />
            <Input
              label="Password"
              type={showPw ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
              suffix={
                <button
                  type="button"
                  onClick={() => setShowPw((p) => !p)}
                  className="cursor-pointer hover:text-[var(--text-primary)] transition-colors"
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              }
            />
            {error && (
              <p role="alert" className="text-xs text-[var(--danger)]">{error}</p>
            )}
            <Button type="submit" className="w-full h-11" loading={loading}>
              Create account
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-[var(--text-tertiary)]">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-[var(--accent-primary)] hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
