import { useEffect, useState } from 'react'
import { Cpu, Database, Leaf, ShieldCheck } from 'lucide-react'
import { getHealth, getModelStatus } from '@/services/api'
import type { HealthResponse, ModelStatusResponse } from '@/types/food'

export function AboutSettingsPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [models, setModels] = useState<ModelStatusResponse | null>(null)
  const [checked, setChecked] = useState(false)

  useEffect(() => {
    Promise.allSettled([
      getHealth().then(setHealth),
      getModelStatus().then(setModels),
    ]).finally(() => setChecked(true))
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">About FoodGuard AI &amp; System Status</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Intelligent Food Quality and Freshness Detection System — MCA Academic Project.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-[var(--accent-primary)]" />
            <h2 className="text-base font-semibold">Machine Learning Pipeline</h2>
          </div>
          <div className="space-y-2 text-xs text-[var(--text-secondary)]">
            <p>
              <strong>Object Detector:</strong>{' '}
              <span className="font-mono">{models?.detector.model || 'yolov8n.pt'}</span> (
              {models?.detector.loaded || (checked ? 'lazy / standby' : 'checking...')})
            </p>
            <p>
              <strong>Supported Bounding-Box Produce:</strong>{' '}
              {models?.detector.supported_classes || 'Banana, Apple, Orange, Broccoli, Carrot'}
            </p>
            <p>
              <strong>Freshness Classifier:</strong>{' '}
              <span className="font-mono">
                {models?.freshness.model || 'ausjahk/fruits-fresh-rotten-from-scratch'}
              </span>{' '}
              (ResNet-18 fine-tuned on fresh vs. rotten produce)
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-[var(--accent-primary)]" />
            <h2 className="text-base font-semibold">Backend &amp; Storage Status</h2>
          </div>
          <div className="space-y-2 text-xs text-[var(--text-secondary)]">
            <p>
              <strong>API Status:</strong> {health ? health.status.toUpperCase() : 'Offline'}
            </p>
            <p>
              <strong>Database Engine:</strong>{' '}
              <span className="font-mono">{health?.database || (checked ? 'Unavailable' : 'checking...')}</span>
            </p>
            <p>
              <strong>Environment:</strong> {health?.environment || (checked ? 'production' : 'checking...')}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-5 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[var(--accent-primary)]" />
          <h2 className="text-base font-semibold">Scope &amp; Food Safety Disclaimer</h2>
        </div>
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          FoodGuard AI analyzes visible surface characteristics of fruits and vegetables using
          computer vision. Visual inspection cannot detect invisible bacterial contamination,
          chemical residues, or internal spoilage and should be used as an assistive quality-triage
          tool alongside standard food-hygiene checks.
        </p>
        <div className="flex items-center gap-2 pt-2 text-xs text-[var(--text-muted)]">
          <Leaf className="h-4 w-4 text-[var(--accent-primary)]" />
          <span>Built with React, TypeScript, Tailwind CSS, FastAPI, Ultralytics YOLOv8, and PyTorch.</span>
        </div>
      </div>
    </div>
  )
}
