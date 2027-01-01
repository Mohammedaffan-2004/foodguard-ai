import axios from 'axios'
import type {
  AnalyticsSummary,
  HealthResponse,
  InspectionListResponse,
  InspectionRecord,
  ModelStatusResponse,
} from '@/types/food'

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
const API_V1 = `${API_BASE}/api/v1`

const client = axios.create({
  baseURL: API_V1,
  timeout: 120000,
})

export function resolveMediaUrl(path: string): string {
  if (!path) return ''
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  return `${API_BASE}${path.startsWith('/') ? '' : '/'}${path}`
}

export async function getHealth(): Promise<HealthResponse> {
  const { data } = await client.get<HealthResponse>('/health')
  return data
}

export async function getModelStatus(): Promise<ModelStatusResponse> {
  const { data } = await client.get<ModelStatusResponse>('/models/status')
  return data
}

export async function scanFoodImage(
  file: File,
  confidenceThreshold = 0.3
): Promise<InspectionRecord> {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('confidence_threshold', String(confidenceThreshold))
  const { data } = await client.post<InspectionRecord>('/inspections/scan', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export async function listInspections(params?: {
  freshness?: string
  category?: string
  limit?: number
}): Promise<InspectionListResponse> {
  const { data } = await client.get<InspectionListResponse>('/inspections', { params })
  return data
}

export async function getInspection(inspectionId: string): Promise<InspectionRecord> {
  const { data } = await client.get<InspectionRecord>(`/inspections/${inspectionId}`)
  return data
}

export async function deleteInspection(inspectionId: string): Promise<void> {
  await client.delete(`/inspections/${inspectionId}`)
}

export function getFriendlyApiError(err: unknown, fallback = 'Service is waking up or temporarily unreachable.'): string {
  if (axios.isAxiosError(err)) {
    const detail = err.response?.data?.detail
    if (typeof detail === 'string' && detail.trim()) return detail
    if (err.code === 'ECONNABORTED') return 'Request timed out while waking the AI engine. Please retry.'
  }
  return fallback
}

export function getExportCsvUrl(): string {
  return `${API_V1}/inspections/export.csv`
}

export function getReportPdfUrl(inspectionId: string): string {
  return `${API_V1}/inspections/${inspectionId}/report`
}

export async function getAnalytics(): Promise<AnalyticsSummary> {
  const { data } = await client.get<AnalyticsSummary>('/analytics')
  return data
}
