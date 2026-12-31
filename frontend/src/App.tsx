import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ThemeProvider } from '@/context/ThemeContext'
import { DashboardLayout } from '@/layouts/DashboardLayout'
import { AboutSettingsPage } from '@/pages/AboutSettingsPage'
import { AnalyticsPage } from '@/pages/AnalyticsPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { FoodScannerPage } from '@/pages/FoodScannerPage'
import { HistoryPage } from '@/pages/HistoryPage'
import { InspectionDetailPage } from '@/pages/InspectionDetailPage'
import { ReportsPage } from '@/pages/ReportsPage'

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <DashboardLayout>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/scanner" element={<FoodScannerPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/history/:inspectionId" element={<InspectionDetailPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/about" element={<AboutSettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </DashboardLayout>
      </BrowserRouter>
    </ThemeProvider>
  )
}
