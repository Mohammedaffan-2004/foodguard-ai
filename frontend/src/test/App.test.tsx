import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from '../App'

describe('FoodGuard AI App', () => {
  it('renders FoodGuard ERP navigation and dashboard heading', () => {
    render(<App />)
    expect(screen.getAllByText(/FoodGuard/i).length).toBeGreaterThan(0)
    expect(screen.getByText('QC Operations & Lot Ledger')).toBeInTheDocument()
  })
})
