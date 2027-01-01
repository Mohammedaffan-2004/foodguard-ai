import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Download,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Upload,
  Video,
  VideoOff,
} from 'lucide-react'
import { BoundingBoxPreview } from '@/components/BoundingBoxPreview'
import { FreshnessBadge } from '@/components/FreshnessBadge'
import { getFriendlyApiError, getReportPdfUrl, resolveMediaUrl, scanFoodImage } from '@/services/api'
import type { InspectionRecord } from '@/types/food'

const SAMPLE_PRODUCE: { label: string; filename: string; bg: string; fg: string; spots?: string }[] = [
  { label: 'Sample: Fresh Apple', filename: 'sample_fresh_apple.png', bg: '#dc2626', fg: '#15803d' },
  { label: 'Sample: Overripe Banana', filename: 'sample_overripe_banana.png', bg: '#eab308', fg: '#78350f', spots: '#713f12' },
  { label: 'Sample: Spoiled Orange', filename: 'sample_spoiled_orange.png', bg: '#9a3412', fg: '#3f2e18', spots: '#292524' },
]

function buildSampleProduceFile(preset: (typeof SAMPLE_PRODUCE)[number]): Promise<File> {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 256
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#fafaf9'
    ctx.fillRect(0, 0, 256, 256)
    ctx.fillStyle = preset.bg
    ctx.beginPath()
    ctx.arc(128, 134, 72, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = preset.fg
    ctx.fillRect(124, 46, 8, 22)
    if (preset.spots) {
      ctx.fillStyle = preset.spots
      for (const [x, y, r] of [
        [105, 118, 14],
        [148, 145, 18],
        [122, 162, 11],
      ]) {
        ctx.beginPath()
        ctx.arc(x, y, r, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    canvas.toBlob(
      (blob) => resolve(new File([blob!], preset.filename, { type: 'image/png' })),
      'image/png'
    )
  })
}

export function FoodScannerPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [confidenceThreshold, setConfidenceThreshold] = useState<number>(0.3)
  const [webcamActive, setWebcamActive] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<InspectionRecord | null>(null)

  useEffect(() => {
    return () => {
      stopWebcam()
    }
  }, [])

  function handleFileSelected(file: File) {
    setError(null)
    setResult(null)
    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  async function startWebcam() {
    setError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      })
      streamRef.current = stream
      setWebcamActive(true)
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
        }
      }, 50)
    } catch {
      setError('Could not access webcam. Check browser camera permissions.')
    }
  }

  function stopWebcam() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setWebcamActive(false)
  }

  function captureFromWebcam() {
    const video = videoRef.current
    if (!video) return
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth || 640
    canvas.height = video.videoHeight || 480
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    canvas.toBlob(
      (blob) => {
        if (!blob) return
        const captured = new File([blob], `webcam_${Date.now()}.jpg`, { type: 'image/jpeg' })
        handleFileSelected(captured)
        stopWebcam()
      },
      'image/jpeg',
      0.92
    )
  }

  async function handleScan() {
    if (!selectedFile) return
    setScanning(true)
    setError(null)
    try {
      const data = await scanFoodImage(selectedFile, confidenceThreshold)
      setResult(data)
    } catch (err: unknown) {
      setError(getFriendlyApiError(err, 'Scan failed while waking or reaching the AI engine. Please retry.'))
    } finally {
      setScanning(false)
    }
  }

  function handleReset() {
    setSelectedFile(null)
    setPreviewUrl(null)
    setResult(null)
    setError(null)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">QC Produce Scanner</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Upload a fruit or vegetable photo, use a sample preset, or capture via webcam for freshness grading.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {SAMPLE_PRODUCE.map((preset) => (
            <button
              key={preset.filename}
              type="button"
              onClick={async () => {
                const file = await buildSampleProduceFile(preset)
                handleFileSelected(file)
              }}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]"
            >
              {preset.label}
            </button>
          ))}
          {result && (
            <a
              href={getReportPdfUrl(result.inspection_id)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-2 text-xs font-semibold hover:bg-[var(--bg-tertiary)]"
            >
              <Download className="h-4 w-4 text-[var(--accent-primary)]" />
              Download PDF Report
            </a>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Input & Preview */}
        <div className="space-y-4 lg:col-span-6">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">1. Image Input</h2>
              <div className="flex items-center gap-2">
                {!webcamActive ? (
                  <button
                    type="button"
                    onClick={startWebcam}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-tertiary)]"
                  >
                    <Video className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    Use Webcam
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopWebcam}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700"
                  >
                    <VideoOff className="h-3.5 w-3.5" />
                    Stop Camera
                  </button>
                )}
                {(previewUrl || result) && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-tertiary)]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Reset
                  </button>
                )}
              </div>
            </div>

            {webcamActive ? (
              <div className="space-y-3">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="max-h-[360px] w-full rounded-xl border border-[var(--border-subtle)] bg-black object-cover"
                />
                <button
                  type="button"
                  onClick={captureFromWebcam}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
                >
                  <Camera className="h-4 w-4" />
                  Capture Photo
                </button>
              </div>
            ) : result ? (
              <BoundingBoxPreview
                imageSrc={resolveMediaUrl(result.image_url)}
                detectedObjects={result.detected_objects}
              />
            ) : previewUrl ? (
              <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-tertiary)]">
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="block max-h-[380px] w-full object-contain"
                />
              </div>
            ) : (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  const f = e.dataTransfer.files?.[0]
                  if (f) handleFileSelected(f)
                }}
                onClick={() => fileInputRef.current?.click()}
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-secondary)] p-10 text-center transition-colors hover:border-[var(--accent-primary)]"
              >
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                  <Upload className="h-6 w-6" />
                </div>
                <p className="text-sm font-semibold">Drag &amp; drop a food image here</p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  or click to browse (JPG, PNG, WEBP · max 10 MB)
                </p>
                <p className="mt-3 text-[11px] text-[var(--text-muted)]">
                  Supported bounding-box produce: Apple, Banana, Orange, Broccoli, Carrot (plus
                  general produce freshness)
                </p>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) handleFileSelected(f)
              }}
            />

            {/* Controls */}
            <div className="mt-4 space-y-3 border-t border-[var(--border-subtle)] pt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--text-secondary)]">
                  Detection Confidence Threshold
                </span>
                <span className="font-mono font-semibold">
                  {Math.round(confidenceThreshold * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.15}
                max={0.85}
                step={0.05}
                value={confidenceThreshold}
                onChange={(e) => setConfidenceThreshold(Number(e.target.value))}
                className="w-full accent-[var(--accent-primary)]"
              />

              <button
                type="button"
                disabled={!selectedFile || scanning}
                onClick={handleScan}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--accent-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {scanning ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analyzing Food Quality...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Scan Food &amp; Analyze Freshness
                  </>
                )}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
              {error}
            </div>
          )}
        </div>

        {/* Right: Results & Recommendations */}
        <div className="space-y-4 lg:col-span-6">
          {!result ? (
            <div className="flex h-full min-h-[360px] flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-8 text-center">
              <CheckCircle2 className="mb-3 h-10 w-10 text-[var(--accent-primary)] opacity-70" />
              <h2 className="text-base font-semibold">Inspection Results Appear Here</h2>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-[var(--text-muted)]">
                Upload or capture an image and click <strong>Scan Food &amp; Analyze Freshness</strong>{' '}
                to see detected produce, freshness classification, confidence scores, and storage
                recommendations.
              </p>
            </div>
          ) : (
            <>
              {/* Freshness Summary Card */}
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-xs">
                  <span>
                    <strong className="text-[var(--text-muted)]">ERP Disposition:</strong>{' '}
                    <span className="font-bold">
                      {result.freshness_status === 'Fresh'
                        ? 'APPROVED FOR INVENTORY'
                        : result.freshness_status === 'Moderately Fresh'
                          ? 'QUARANTINE · PRIORITY SALE'
                          : 'REJECTED · DISCARD LOT'}
                    </span>
                  </span>
                  <span className="font-mono text-[var(--text-secondary)]">
                    Shelf-Life:{' '}
                    {result.freshness_status === 'Fresh'
                      ? '5–7 days'
                      : result.freshness_status === 'Moderately Fresh'
                        ? '1–2 days'
                        : '0 days'}
                  </span>
                </div>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs text-[var(--text-muted)]">
                      Lot ID: {result.inspection_id}
                    </p>
                    <h2 className="mt-0.5 text-xl font-bold">{result.food_category}</h2>
                  </div>
                  <FreshnessBadge status={result.freshness_status} size="md" />
                </div>

                <p className="mt-3 text-sm text-[var(--text-secondary)]">
                  {result.quality_summary}
                </p>

                {result.uncertainty_warning && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{result.uncertainty_warning}</span>
                  </div>
                )}

                {/* Confidence Bars */}
                <div className="mt-4 space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
                  <ConfidenceBar
                    label="Freshness Confidence"
                    value={result.freshness_confidence}
                    color="bg-emerald-600"
                  />
                  {result.detected_objects[0]?.freshness_probabilities?.fresh !== undefined && (
                    <ConfidenceBar
                      label="Model P(Fresh)"
                      value={result.detected_objects[0].freshness_probabilities.fresh}
                      color="bg-teal-600"
                    />
                  )}
                  {result.detected_objects[0]?.freshness_probabilities?.spoiled !== undefined && (
                    <ConfidenceBar
                      label="Model P(Spoiled)"
                      value={result.detected_objects[0].freshness_probabilities.spoiled}
                      color="bg-red-500"
                    />
                  )}
                </div>
              </div>

              {/* Recommendations Card */}
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-5 space-y-4">
                <h3 className="text-base font-semibold">Smart Storage &amp; Handling Guidance</h3>

                <div className="rounded-xl bg-[var(--accent-soft)] p-3.5 text-xs text-[var(--text-primary)]">
                  <span className="font-semibold">Refrigeration: </span>
                  {result.recommendations.refrigeration_guidance}
                </div>

                <TipGroup title="Storage Recommendations" items={result.recommendations.storage_tips} />
                <TipGroup title="Handling Suggestions" items={result.recommendations.handling_tips} />
                <TipGroup
                  title="Freshness Preservation Tips"
                  items={result.recommendations.preservation_tips}
                />

                {result.recommendations.warnings.length > 0 && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">
                    <p className="mb-1 flex items-center gap-1.5 font-semibold">
                      <ShieldAlert className="h-4 w-4" /> Quality Warnings
                    </p>
                    <ul className="list-disc space-y-1 pl-4">
                      {result.recommendations.warnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <p className="border-t border-[var(--border-subtle)] pt-3 text-[11px] leading-relaxed text-[var(--text-muted)]">
                  {result.recommendations.disclaimer}
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function ConfidenceBar({
  label,
  value,
  color,
}: {
  label: string
  value: number
  color: string
}) {
  const pct = Math.round(value * 100)
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs">
        <span className="text-[var(--text-secondary)]">{label}</span>
        <span className="font-mono font-semibold">{pct}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-tertiary)]">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function TipGroup({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold text-[var(--text-primary)]">{title}</p>
      <ul className="list-disc space-y-1 pl-4 text-xs text-[var(--text-secondary)]">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}
