'use client'

import { PageHeader } from '@/components/page-header'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/utils/api-client'
import { useState } from 'react'
import { useTheme } from 'next-themes'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Slider } from '@/components/ui/slider'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Palette,
  Bot,
  Key,
  Zap,
  Globe,
  CheckCircle2,
  XCircle,
  Loader2,
  RefreshCw,
  Trash2,
  Copy,
  Check,
  Eye,
  EyeOff,
  Info,
} from 'lucide-react'
import { toast } from 'sonner'
import { MODEL_MAP } from '@/lib/ai/models'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'

interface SettingsData {
  ai: {
    provider: string; apiKeyMasked?: string; model: string; baseUrl: string;
    maxTokens: number | null; temperature: number;
  }
}

const AI_PROVIDERS = [
  { id: 'openai', name: 'OpenAI', desc: 'GPT models' },
  { id: 'anthropic', name: 'Anthropic', desc: 'Claude models' },
  { id: 'google', name: 'Google AI', desc: 'Gemini models' },
  { id: 'ollama', name: 'Ollama (Local)', desc: 'Models on your own machine' },
  { id: 'custom', name: 'Custom Provider', desc: 'Any OpenAI-compatible API' },
]

const defaults: SettingsData = {
  ai: { provider: 'openai', model: '', baseUrl: '', maxTokens: 4096, temperature: 0.7 },
}

// ─── API Tokens Card ───────────────────────────────────────────────────────

interface ServerListItem { id: string; name: string }
interface ApiKeyMeta { keyPrefix: string; createdAt: string; lastUsedAt: string | null }

function ApiTokensCard() {
  const [selectedServerId, setSelectedServerId] = useState<string>('')
  const [newKey, setNewKey] = useState<string | null>(null)
  const [shown, setShown] = useState(false)
  const [copied, setCopied] = useState(false)
  const [revokeOpen, setRevokeOpen] = useState(false)
  const queryClient = useQueryClient()

  const { data: servers, isLoading: serversLoading } = useQuery<ServerListItem[]>({
    queryKey: ['servers-list-for-tokens'],
    queryFn: async () => {
      const data = await api.get<any[]>('/api/servers?summary=true')
      return data.map((s: { id: string; name: string }) => ({ id: s.id, name: s.name }))
    },
  })

  const { data: apiKeyMeta, refetch: refetchMeta } = useQuery<ApiKeyMeta | null>({
    queryKey: ['api-key-meta-settings', selectedServerId],
    queryFn: () => api.get<ApiKeyMeta | null>(`/api/servers/${selectedServerId}/api-key`),
    enabled: !!selectedServerId,
  })

  const generateMutation = useMutation({
    mutationFn: () =>
      api.post<{ apiKey: string }>(`/api/servers/${selectedServerId}/api-key`),
    onSuccess: (data) => {
      setNewKey(data.apiKey)
      setShown(false)
      setCopied(false)
      toast.success('Token generated — copy it now!')
      refetchMeta()
      queryClient.invalidateQueries({ queryKey: ['config', selectedServerId] })
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to generate token')
    },
  })

  const revokeMutation = useMutation({
    mutationFn: () =>
      api.delete<void>(`/api/servers/${selectedServerId}/api-key`),
    onSuccess: () => {
      setNewKey(null)
      toast.success('Token revoked')
      refetchMeta()
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to revoke token')
    },
  })

  const handleCopy = async () => {
    if (!newKey) return
    await navigator.clipboard.writeText(newKey)
    setCopied(true)
    toast.success('Token copied')
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Card className="md:col-span-2">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Key className="size-4 text-muted-foreground" />
          API Tokens
        </CardTitle>
        <CardDescription>Generate bearer tokens to authenticate MCP clients with your servers</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Info banner */}
        <div className="flex items-start gap-3 rounded-lg border border-info/20 bg-info/5 px-3 py-2.5">
          <Info className="size-4 text-info shrink-0 mt-0.5" />
          <p className="text-xs text-info">
            Each MCP server has one active API token. Generate a token here and paste it into your MCP client
            config (<code className="font-mono">Authorization: Bearer &lt;token&gt;</code>). Rotating creates a new token and immediately invalidates the old one.
          </p>
        </div>

        {/* Server picker */}
        <div className="space-y-1.5">
          <Label className="text-sm font-medium">Select Server</Label>
          {serversLoading ? (
            <Skeleton className="h-9 w-full" />
          ) : (
            <Select value={selectedServerId} onValueChange={(v) => { setSelectedServerId(v); setNewKey(null) }}>
              <SelectTrigger className="h-9 w-full text-sm">
                <SelectValue placeholder="Choose an MCP server..." />
              </SelectTrigger>
              <SelectContent>
                {(servers ?? []).map(s => (
                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        {selectedServerId && (
          <>
            <Separator />
            {/* Current token status */}
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-sm font-medium">Current Token</Label>
                {apiKeyMeta ? (
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <Badge className="bg-success/10 text-success border-success/20 text-xs">Active</Badge>
                    <span>Prefix: <code className="font-mono">{apiKeyMeta.keyPrefix}…</code></span>
                    <span>Created {new Date(apiKeyMeta.createdAt).toLocaleDateString()}</span>
                    {apiKeyMeta.lastUsedAt && <span>· Used {new Date(apiKeyMeta.lastUsedAt).toLocaleDateString()}</span>}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">No token generated yet for this server.</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                {apiKeyMeta && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive hover:bg-destructive/10 gap-1.5 text-xs"
                    onClick={() => setRevokeOpen(true)}
                    disabled={revokeMutation.isPending}
                  >
                    {revokeMutation.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
                    Revoke
                  </Button>
                )}
                <Button
                  size="sm"
                  className="gap-1.5 text-xs"
                  onClick={() => generateMutation.mutate()}
                  disabled={generateMutation.isPending}
                >
                  {generateMutation.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
                  {apiKeyMeta ? 'Rotate Token' : 'Generate Token'}
                </Button>
              </div>
            </div>

            {/* Newly generated token reveal */}
            {newKey && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs text-warning">
                  <Info className="size-3.5" />
                  <span>Copy this token now — it will not be shown again after you leave this page.</span>
                </div>
                <div className="flex items-center gap-2 bg-muted rounded-lg px-3 py-2 border font-mono text-sm">
                  <span className="flex-1 text-success break-all">
                    {shown ? newKey : '•'.repeat(Math.min(newKey.length, 48))}
                  </span>
                  <button onClick={() => setShown(s => !s)} className="text-muted-foreground hover:text-foreground shrink-0" aria-label={shown ? "Hide API token" : "Show API token"}>
                    {shown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                  <Button variant="ghost" size="icon" className="size-7 shrink-0" onClick={handleCopy} aria-label="Copy token to clipboard">
                    {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
      <ConfirmDialog
        open={revokeOpen}
        onOpenChange={setRevokeOpen}
        title="Revoke API token?"
        description="All clients using this token will lose access immediately. This cannot be undone."
        confirmLabel="Revoke"
        onConfirm={() => revokeMutation.mutate()}
      />
    </Card>
  )
}

export function SettingsPage() {
  const queryClient = useQueryClient()
  const { theme: activeTheme, setTheme } = useTheme()
  const { data: settings, isLoading, isError, refetch, isFetching } = useQuery<SettingsData>({
    queryKey: ['settings'],
    queryFn: async () => { 
      const d = await api.get<any>('/api/settings'); 
      // map flat to nested
      return {
        ai: {
          ...defaults.ai,
          provider: d.aiProvider ?? defaults.ai.provider,
          model: d.aiModel ?? defaults.ai.model,
          apiKeyMasked: d.aiApiKeyMasked,
          baseUrl: d.aiBaseUrl ?? defaults.ai.baseUrl,
          maxTokens: d.aiMaxTokens ?? defaults.ai.maxTokens,
          temperature: d.aiTemperature ?? defaults.ai.temperature,
        },
      };
    },
    retry: 1,
  })

  const saveMutation = useMutation({
    mutationFn: (s: Record<string, unknown>) =>
      api.put<any>('/api/settings', s),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] })
      setLocalSettings(null)
      setTempApiKey('')
      toast.success('Settings saved')
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to save settings')
    },
  })

  const removeKeyMutation = useMutation({
    mutationFn: () => api.put<any>('/api/settings', { aiApiKey: null }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] })
      toast.success('API key removed')
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to remove the API key')
    },
  })

  const testAiMutation = useMutation({
    mutationFn: (d: { provider: string; apiKey: string; baseUrl: string }) =>
      api.post<{ ok: boolean; provider: string }>('/api/settings/test-ai', d),
    onSuccess: (data) => {
      if (data.ok) toast.success(`Connected to ${data.provider}`)
      else toast.error(`${data.provider} answered, but not as expected`)
    },
    onError: (err: any) => {
      toast.error(err.message || 'Connection test failed')
    },
  })

  const [localSettings, setLocalSettings] = useState<Partial<SettingsData> | null>(null)
  const [tempApiKey, setTempApiKey] = useState('')
  const [removeKeyOpen, setRemoveKeyOpen] = useState(false)
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle')

  const base = { ...defaults, ...(settings || {}) }
  const edited: SettingsData = {
    ...base,
    ai: { ...base.ai, ...localSettings?.ai },
  }

  const update = (section: string, key: string, value: unknown) => {
    setLocalSettings(prev => ({
      ...prev,
      [section]: { ...(prev?.[section as keyof SettingsData] as Record<string, unknown> ?? {}), [key]: value },
    }))
  }

  const handleSave = () => {
    // map nested to flat for API
    const aiSettings = (localSettings?.ai || {}) as Partial<SettingsData['ai']>;
    const payload: Record<string, unknown> = {};
    if (aiSettings.provider !== undefined) payload.aiProvider = aiSettings.provider;
    if (aiSettings.model !== undefined) payload.aiModel = aiSettings.model;
    if (aiSettings.baseUrl !== undefined) payload.aiBaseUrl = aiSettings.baseUrl;
    if (aiSettings.maxTokens !== undefined) payload.aiMaxTokens = aiSettings.maxTokens;
    if (aiSettings.temperature !== undefined) payload.aiTemperature = aiSettings.temperature;
    
    if (tempApiKey) {
      payload.aiApiKey = tempApiKey;
    }
    
    // Only save if there's something to save
    if (Object.keys(payload).length > 0) {
      saveMutation.mutate(payload)
    } else {
      setLocalSettings(null);
      toast.success('No changes to save');
    }
  }

  const handleTestAi = async () => {
    const key = tempApiKey || ''
    // With nothing typed, the server tests the saved key, which belongs to the saved provider.
    const canUseSavedKey = !!base.ai.apiKeyMasked && edited.ai.provider === base.ai.provider
    if (!key && !canUseSavedKey && edited.ai.provider !== 'ollama') { toast.error('Enter an API key first'); return }
    setTestStatus('testing')
    try {
      const res = await testAiMutation.mutateAsync({ provider: edited.ai.provider, apiKey: key, baseUrl: edited.ai.baseUrl })
      setTestStatus(res.ok ? 'success' : 'error')
    } catch {
      setTestStatus('error')
    }
    setTimeout(() => setTestStatus('idle'), 3000)
  }

  const hasChanges = localSettings !== null || tempApiKey !== ''

  if (isLoading) return <div className="space-y-6"><Skeleton className="h-8 w-48" /><div className="grid gap-6 md:grid-cols-2">{[0,1,2,3].map(i=><Skeleton key={i} className="h-64"/>)}</div></div>

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Appearance, AI provider and API tokens"
        actions={
          <>
            {hasChanges && <Button variant="ghost" size="sm" onClick={() => { setLocalSettings(null); setTempApiKey('') }}>Discard</Button>}
            <Button size="sm" onClick={handleSave} disabled={saveMutation.isPending || !hasChanges}>
              {saveMutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />} Save Changes
            </Button>
          </>
        }
      />

      {isError && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
          <p className="text-sm text-destructive">Could not load your saved settings. The AI settings below are defaults, not your saved values.</p>
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={isFetching ? 'size-4 animate-spin' : 'size-4'} /> Retry
          </Button>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {/* Appearance */}
        <Card className="md:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2"><Palette className="size-4 text-muted-foreground" />Appearance</CardTitle>
            <CardDescription>Saved in this browser as soon as you change it</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <Label htmlFor="theme-select" className="text-sm font-medium">Theme</Label>
              <Select value={activeTheme ?? 'dark'} onValueChange={setTheme}>
                <SelectTrigger className="w-32" id="theme-select"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="dark">Dark</SelectItem>
                  <SelectItem value="light">Light</SelectItem>
                  <SelectItem value="system">System</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* AI Configuration */}
        <Card className="md:col-span-2">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2"><Bot className="size-4 text-muted-foreground" />AI Configuration</CardTitle>
                <CardDescription>Choose the AI provider, key and model used to generate tools</CardDescription>
              </div>
              {hasChanges && <Badge variant="outline" className="text-xs">Unsaved changes</Badge>}
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Provider Selection */}
            <div className="space-y-3">
              <Label className="text-sm font-medium">AI Provider</Label>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                {AI_PROVIDERS.map(p => (
                  <button key={p.id} onClick={() => update('ai', 'provider', p.id)}
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-lg border text-center transition-colors ${edited.ai.provider === p.id ? 'border-primary bg-primary/5 text-primary' : 'border-border hover:border-muted-foreground/30 hover:bg-muted/50'}`}>
                    <span className="text-xs font-medium">{p.name}</span>
                    <span className="text-[10px] text-muted-foreground leading-tight">{p.desc}</span>
                  </button>
                ))}
              </div>
            </div>
            <Separator />
            {/* API Key */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium flex items-center gap-1.5"><Key className="size-3.5" />API Key</Label>
                {edited.ai.apiKeyMasked && !tempApiKey && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground font-mono">{edited.ai.apiKeyMasked}</span>
                    <Button variant="ghost" size="sm" className="h-7 text-destructive hover:text-destructive" onClick={() => setRemoveKeyOpen(true)} disabled={removeKeyMutation.isPending}>
                      {removeKeyMutation.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
                      Remove key
                    </Button>
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <Input type="password" placeholder={edited.ai.apiKeyMasked ? 'Enter new key to replace...' : 'Enter your API key...'} value={tempApiKey} onChange={e => setTempApiKey(e.target.value)} className="flex-1 h-9 text-sm font-mono" />
                <Button variant="outline" size="sm" onClick={handleTestAi} disabled={testStatus === 'testing'}>
                  {testStatus === 'testing' ? <Loader2 className="size-3.5 animate-spin" /> : testStatus === 'success' ? <CheckCircle2 className="size-3.5 text-success" /> : testStatus === 'error' ? <XCircle className="size-3.5 text-destructive" /> : <Zap className="size-3.5" />}
                  Test
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">API keys are encrypted at rest and masked in the UI.</p>
            </div>
            {/* Base URL for ollama/custom */}
            {(edited.ai.provider === 'ollama' || edited.ai.provider === 'custom') && (
              <div className="space-y-1.5">
                <Label className="text-sm font-medium flex items-center gap-1.5"><Globe className="size-3.5" />{edited.ai.provider === 'ollama' ? 'Ollama Server URL' : 'Custom Base URL'}</Label>
                <Input placeholder={edited.ai.provider === 'ollama' ? 'http://localhost:11434' : 'https://your-api.example.com/v1'} value={edited.ai.baseUrl} onChange={e => update('ai', 'baseUrl', e.target.value)} className="h-9 text-sm font-mono" />
              </div>
            )}
            <Separator />
            {/* Model + Parameters */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Model</Label>
                {MODEL_MAP[edited.ai.provider]?.length ? (
                  <Select value={edited.ai.model} onValueChange={v => update('ai', 'model', v)}>
                    <SelectTrigger className="h-9 w-full text-sm"><SelectValue placeholder="Select model..." /></SelectTrigger>
                    <SelectContent>{MODEL_MAP[edited.ai.provider].map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                  </Select>
                ) : <Input placeholder="Enter model name..." value={edited.ai.model} onChange={e => update('ai', 'model', e.target.value)} className="h-9 text-sm" />}
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Max Tokens</Label>
                <Input type="number" placeholder="4096" value={edited.ai.maxTokens ?? ''} onChange={e => update('ai', 'maxTokens', e.target.value ? Number(e.target.value) : null)} className="h-9 text-sm" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Temperature</Label>
                <div className="flex items-center gap-2"><Slider value={[edited.ai.temperature ?? 0.7]} onValueChange={v => update('ai', 'temperature', v[0])} min={0} max={2} step={0.1} className="flex-1" /><span className="text-xs font-mono text-muted-foreground w-8 text-right">{(edited.ai.temperature ?? 0.7).toFixed(1)}</span></div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* API Tokens */}
        <ApiTokensCard />
      </div>
      <ConfirmDialog
        open={removeKeyOpen}
        onOpenChange={setRemoveKeyOpen}
        title="Remove API key?"
        description="AI features stop working until you add another key. This does not cancel the key with your AI provider, so if it was exposed, delete it there too."
        confirmLabel="Remove key"
        onConfirm={() => removeKeyMutation.mutate()}
      />
    </div>
  )
}
