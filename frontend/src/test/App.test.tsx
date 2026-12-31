import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from '@/App'

describe('FoodGuard AI App', () => {
  it('renders FoodGuard AI navigation and dashboard heading', () => {
    render(<App />)
    expect(screen.getAllByText('FoodGuard AI').length).toBeGreaterThan(0)
    expect(screen.getByText('Welcome to FoodGuard AI')).toBeInTheDocument()
  })
})
