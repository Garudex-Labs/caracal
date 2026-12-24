// Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
// Caracal, a product of Garudex Labs
//
// Checks the activity table with long event data and loaded-event sorting.
// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui/Toast'
import { Route } from '@/routes/$accountId.$orgId.$zoneId.app.audit'

vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (options: object) => ({ options, useSearch: () => ({}), useNavigate: vi.fn() }),
  useSearch: () => ({}),
  Link: 'a',
}))
vi.mock('@/components/console/ZoneScope', () => ({
  ZoneScopedPage: ({ children }: { children: (zone: { id: string }) => ReactNode }) => children({ id: 'z1' }),
}))
vi.mock('@/platform/api/hooks', () => ({
  useApplications: () => ({ data: [] }),
  useAuditFeed: () => ({
    isLoading: false,
    data: {
      pages: [
        {
          rows: ['allow', 'deny'].map((decision, i) => ({
            id: String(i),
            event_type: 'token_exchange',
            decision,
            occurred_at: new Date(2000 - i * 1000).toISOString(),
            metadata_json: { application_name: 'Long name '.repeat(20) },
          })),
        },
      ],
    },
  }),
}))

afterEach(cleanup)

it('bounds long event and actor cells and sorts loaded events by occurrence', () => {
  const Audit = Route.options.component!
  render(<Audit />)
  const table = screen.getByRole<HTMLTableElement>('table')
  const first = () => table.tBodies[0].rows[0].cells
  expect(first()[0].className).toContain('max-w-0')
  expect(first()[1].className).toContain('max-w-0')
  expect(first()[3].firstElementChild?.className).toContain('whitespace-nowrap')
  expect(first()[2].textContent).toBe('allow')
  fireEvent.click(screen.getByRole('button', { name: 'Sort by Occurred' }))
  expect(first()[2].textContent).toBe('deny')
})

it('keeps the full actor available and opens the matching decision after filtering', () => {
  const Audit = Route.options.component!
  render(
    <ToastProvider>
      <Audit />
    </ToastProvider>,
  )
  const search = screen.getByPlaceholderText(/Filter loaded events/)
  fireEvent.change(search, { target: { value: 'token denied' } })
  const table = screen.getByRole<HTMLTableElement>('table')
  expect(table.tBodies[0].rows).toHaveLength(1)
  const row = table.tBodies[0].rows[0]
  expect(row.cells[1].querySelector('[title]')?.getAttribute('title')).toBe('Long name '.repeat(20))
  fireEvent.click(screen.getByRole('button', { name: 'View details for Token denied' }))
  const drawer = screen.getByRole('dialog')
  expect(drawer.textContent).toContain('Token denied')
  expect(drawer.textContent).toContain('What happened')
  fireEvent.keyDown(document, { key: 'Escape' })
  expect(screen.queryByRole('dialog')).toBeNull()
  fireEvent.change(search, { target: { value: 'long name' } })
  expect(table.tBodies[0].rows).toHaveLength(2)
})
