"use client";

import { useState, useEffect } from "react";
import { agentsApiUrl } from "@/lib/api/agents";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toaster";
import { Save, RotateCcw } from "lucide-react";

interface ModelConfig {
  provider: string;
  model_name: string;
  temperature: number;
  max_tokens: number;
  api_key_set: boolean;
}

const defaultConfig: ModelConfig = {
  provider: "openai",
  model_name: "gpt-4o-mini",
  temperature: 0.7,
  max_tokens: 2048,
  api_key_set: false,
};

export default function ModelConfigManager() {
  const [config, setConfig] = useState<ModelConfig>(defaultConfig);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  useEffect(() => { loadConfig(); }, []);

  const loadConfig = async () => {
    setLoading(true);
    try {
      const response = await fetch(agentsApiUrl("settings/model-config"));
      if (response.ok) setConfig(await response.json());
    } catch {
      /* agents API down — keep defaultConfig; avoid console.error (Next dev overlay) */
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await fetch(agentsApiUrl("settings/model-config"), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      if (response.ok) toast({ title: "Model configuration saved!", variant: "success" });
      else toast({ title: "Failed to save configuration", variant: "error" });
    } catch (e: unknown) {
      toast({ title: e instanceof Error ? e.message : "Error", variant: "error" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        {[1, 2, 3].map(i => <Skeleton key={i} height={80} className="rounded-[var(--radius-lg)]" />)}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={loadConfig}><RotateCcw size={14} /> Reset</Button>
        <Button variant="primary" size="sm" onClick={handleSave} disabled={saving}><Save size={14} /> {saving ? "Saving..." : "Save Config"}</Button>
      </div>

      <Card hover={false}>
        <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-4">LLM Provider</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select
            label="Provider"
            value={config.provider}
            onChange={v => setConfig({ ...config, provider: v })}
            options={[
              { value: "openai", label: "OpenAI" },
              { value: "anthropic", label: "Anthropic" },
              { value: "google", label: "Google (Gemini)" },
            ]}
          />
          <Input
            label="Model Name"
            value={config.model_name}
            onChange={e => setConfig({ ...config, model_name: e.target.value })}
            placeholder="gpt-4o-mini"
          />
        </div>
      </Card>

      <Card hover={false}>
        <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-4">Generation Parameters</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[var(--text-tertiary)] mb-1">Temperature ({config.temperature})</label>
            <input
              type="range"
              min={0}
              max={2}
              step={0.1}
              value={config.temperature}
              onChange={e => setConfig({ ...config, temperature: parseFloat(e.target.value) })}
              className="w-full accent-[var(--accent-primary)]"
            />
            <div className="flex justify-between text-[10px] text-[var(--text-tertiary)] mt-1">
              <span>Precise (0)</span>
              <span>Creative (2)</span>
            </div>
          </div>
          <Input
            label="Max Tokens"
            type="number"
            value={String(config.max_tokens)}
            onChange={e => setConfig({ ...config, max_tokens: parseInt(e.target.value) || 0 })}
          />
        </div>
      </Card>

      <Card hover={false}>
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">API Key Status</h3>
            <p className="text-xs text-[var(--text-tertiary)] mt-1">API keys are configured via environment variables</p>
          </div>
          <Badge variant={config.api_key_set ? "success" : "warning"}>
            {config.api_key_set ? "Configured" : "Not Set"}
          </Badge>
        </div>
      </Card>
    </div>
  );
}
