// Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
// Caracal, a product of Garudex Labs
//
// Render the page frames with a connected zone and deliberately unsorted records.
// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createElement, type ComponentType, type ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { SiteShell } from '@/components/SiteShell'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { AuthSplitLayout } from '@/components/auth/AuthSplitLayout'
import { ResourceTable } from '@/components/console/ResourceWorkspace'
import { ModulePage } from '@/components/console/ModulePage'
import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { ToastProvider } from '@/components/ui/Toast'
import { SegmentedTabs } from '@/components/ui/Tabs'
import { Route as Dashboard } from '@/routes/$accountId.$orgId.$zoneId.app.index'
import { Route as Policies } from '@/routes/$accountId.$orgId.$zoneId.app.policies'
import { Route as Control } from '@/routes/$accountId.$orgId.$zoneId.app.services.control'
import { Route as Services } from '@/routes/$accountId.$orgId.$zoneId.app.services.index'
import { Route as Home } from '@/routes/index'
import { Route as Pricing } from '@/routes/pricing'

vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (options: object) => ({ options, useSearch: () => ({}) }),
  Link: ({ children, className }: { children: ReactNode; className: string }) => createElement('a', { className }, children),
  useRouterState: () => '/pricing',
  useSearch: () => ({}),
  useNavigate: () => vi.fn(),
}))

// jsdom has no WebGL context for the decorative empty-state background.
vi.mock('@/components/ui/neon-dither', () => ({ DitherBackdrop: () => null }))

// These editors have separate forms and API dependencies. The list tests never open them.
vi.mock('@/components/console/PolicyEditor', () => ({ PolicyEditorModal: () => null }))
vi.mock('@/components/console/PolicySetComposer', () => ({ PolicySetComposer: () => null }))

const state = vi.hoisted(() => ({ loading: false, noZone: false, error: false, retry: vi.fn() }))
vi.mock('@/platform/api/hooks', () => {
  const zone = { id: 'z1', slug: 'demo' }
  const records = ['Zulu', 'Alpha'].map((name, i) => ({
    id: name,
    name,
    scopes: [],
    createdAt: '2026-01-0' + (2 - i),
    created_at: '2026-01-0' + (2 - i),
  }))
  const mutation = () => ({})
  return {
    useConsoleStatus: () => ({ data: { configured: true, reachable: true } }),
    useActiveZone: () => (state.noZone ? { zones: [], activeZone: null } : { zones: [zone], activeZone: zone }),
    useZones: () => ({ isLoading: state.loading }),
    useApprovalCounts: () => ({ data: { pending: 2 } }),
    useZoneOverview: () =>
      state.error
        ? { isError: true, refetch: state.retry }
        : {
            data: {
              applications: { total: 1, expired: 1, expiring_soon: 1 },
              providers: { total: 0 },
              resources: { total: 1, unenforced: 1 },
              policy_sets: { total: 1, enforcing: 0 },
              decisions_24h: { allowed: 2, denied: 2 },
              sessions: { active: 3 },
              recent_events: [{ id: 'evt', event_type: 'token_exchange', decision: 'allow', occurred_at: '2026-01-01T00:00:00Z' }],
            },
          },
    usePolicies: () => ({ data: records }),
    usePolicySets: () => ({ data: records }),
    useControlKeys: () => ({ data: records }),
    useCreatePolicySet: mutation,
    useDeletePolicySet: mutation,
    useActivatePolicySet: mutation,
    useAddPolicySetVersion: mutation,
    useControlStatus: mutation,
    useEnableControl: mutation,
    useDisableControl: mutation,
    useCreateControlKey: mutation,
    useRotateControlKey: mutation,
    useRevokeControlKey: mutation,
    useIssueControlToken: mutation,
  }
})

afterEach(() => {
  state.loading = state.noZone = state.error = false
  cleanup()
  vi.unstubAllGlobals()
})

function page(route: { options: { component?: ComponentType } }) {
  return createElement(route.options.component!)
}

describe('Page structure', () => {
  it('aligns all four posture values even when the authority label wraps', () => {
    const { container } = render(page(Dashboard))
    expect(screen.getByText('Active Subject authority records')).toBeTruthy()
    expect(container.querySelectorAll('.row-span-3.grid-rows-subgrid')).toHaveLength(4)
  })

  it('keeps the Dashboard heading while the zone loads, fails or needs setup', () => {
    state.loading = true
    const view = render(page(Dashboard))
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Dashboard')
    state.loading = false
    state.noZone = true
    view.rerender(page(Dashboard))
    expect(screen.getByText('Create your first zone')).toBeTruthy()
    state.noZone = false
    state.error = true
    view.rerender(page(Dashboard))
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(state.retry).toHaveBeenCalledOnce()
    state.error = false
    view.rerender(page(Dashboard))
    expect(screen.getByText('2 approvals awaiting a decision')).toBeTruthy()
    expect(screen.getByText('No policy set active')).toBeTruthy()
    expect(screen.getByText('Token issued')).toBeTruthy()
  })

  it('keeps the Services breadcrumb, heading and help alongside the loaded catalog', () => {
    render(page(Services))
    expect(screen.getByRole('textbox', { name: 'Search services' })).toBeTruthy()
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'About Services' })).toBeTruthy()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Services')
    expect(document.title).toBe('Services · Caracal')
  })

  it('uses the current settings section for the heading and title', () => {
    render(
      <ModulePage title="Settings" breadcrumbs={[{ label: 'Settings' }, { label: 'Security' }]}>
        {null}
      </ModulePage>,
    )
    expect(document.title).toBe('Security · Caracal')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Security')
  })

  it.each([
    ['Home', Home],
    ['Pricing', Pricing],
  ] as const)('keeps one main heading inside %s content', (_, route) => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe = vi.fn()
        disconnect = vi.fn()
      },
    )
    render(<SiteShell>{page(route)}</SiteShell>)
    expect(screen.getByRole('main').contains(screen.getByRole('heading', { level: 1 }))).toBe(true)
  })

  it('titles sign-in from the current heading', () => {
    render(
      <AuthSplitLayout title="Sign in to Caracal" subtitle="" characters={{ typing: false, passwordLength: 0, revealed: false }}>
        {null}
      </AuthSplitLayout>,
    )
    expect(document.title).toBe('Sign in to Caracal')
  })

  it('titles password recovery from the current heading', () => {
    render(
      <AuthLayout title="Reset" subtitle="">
        {null}
      </AuthLayout>,
    )
    expect(document.title).toBe('Reset · Caracal')
  })

  it('titles onboarding from the current step', () => {
    render(
      <OnboardingLayout
        steps={[{ title: 'Zone', summary: '' }]}
        current={0}
        title="Create a zone"
        description=""
        signedInAs=""
        onSignOut={vi.fn()}
        onSubmit={vi.fn()}
        footer={null}
      >
        {null}
      </OnboardingLayout>,
    )
    expect(document.title).toBe('Create a zone · Caracal')
  })

  it.each([
    ['Policies', Policies],
    ['Control API', Control],
  ] as const)('keeps %s sorting in sync with the column headers', (label, route) => {
    const { container } = render(<ToastProvider>{page(route)}</ToastProvider>)
    expect(screen.getByRole('button', { name: 'Filter' })).toBeTruthy()
    expect(screen.getByRole('tablist', { name: label })).toBeTruthy()
    const rows = () => [...container.querySelectorAll('tbody tr')].map((row) => row.textContent)
    expect(rows()[0]).toContain('Alpha')
    fireEvent.click(screen.getByRole('button', { name: 'Filter' }))
    fireEvent.click(screen.getByRole('button', { name: 'Newest' }))
    expect(rows()[0]).toContain('Zulu')
    expect(container.querySelector('th[aria-sort="descending"]')?.textContent).toContain('Created')
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(rows()[0]).toContain('Alpha')
  })
})

describe('Tabs', () => {
  it('links tabs and panels, wraps focus and activates the selected Control API panel', () => {
    render(<ToastProvider>{page(Control)}</ToastProvider>)
    const tabs = screen.getAllByRole('tab')
    expect(tabs.map((tab) => tab.tabIndex)).toEqual([0, -1, -1, -1])
    tabs[0].focus()
    for (const [key, index] of [
      ['ArrowLeft', 3],
      ['ArrowRight', 0],
      ['End', 3],
      ['Home', 0],
      ['ArrowRight', 1],
    ] as const) {
      fireEvent.keyDown(document.activeElement!, { key })
      const tab = tabs[index]
      expect(document.activeElement).toBe(tab)
      expect(tab.getAttribute('aria-selected')).toBe('true')
      expect(tab.tabIndex).toBe(0)
      const panel = screen.getByRole('tabpanel')
      expect(panel.id).toBe(tab.getAttribute('aria-controls'))
      expect(panel.getAttribute('aria-labelledby')).toBe(tab.id)
    }
  })

  it('makes the same keyboard behavior available in segmented controls', () => {
    render(
      <SegmentedTabs
        label="Evidence"
        segments={[
          { key: 'a', label: 'A', panel: 'First' },
          { key: 'b', label: 'B', panel: 'Second' },
        ]}
      />,
    )
    fireEvent.keyDown(screen.getByRole('tab', { name: 'A' }), { key: 'ArrowRight' })
    expect(screen.getByRole('tabpanel').textContent).toBe('Second')
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'B' }))
  })
})

describe('Resource table controls', () => {
  const rows = [
    { id: 'Zulu', rank: 10 },
    { id: 'Alpha', rank: 2 },
  ]
  const props = {
    rows,
    loading: false,
    rowKey: (row: (typeof rows)[number]) => row.id,
    columns: [{ id: 'rank', header: 'Priority', sortable: true, cell: (row: (typeof rows)[number]) => row.id }],
    sortValues: { rank: (row: (typeof rows)[number]) => row.rank },
    search: { placeholder: 'Find a record', match: (row: (typeof rows)[number], q: string) => row.id.toLowerCase().includes(q) },
    empty: { title: 'Nothing yet', description: 'Create a record' },
  }
  it('sorts numbers numerically, clears an empty search and refreshes an open detail', () => {
    const detail = { title: props.rowKey, render: (row: (typeof rows)[number]) => 'Rank ' + row.rank }
    const view = render(<ResourceTable {...props} detail={detail} />)
    const sort = screen.getByText('Priority')
    const first = () => view.container.querySelector('tbody tr')?.textContent
    fireEvent.click(sort)
    expect(first()).toBe('Alpha')
    fireEvent.click(sort)
    expect(first()).toBe('Zulu')
    fireEvent.change(screen.getByPlaceholderText('Find a record'), { target: { value: 'missing' } })
    expect(screen.getByText('No matches')).toBeTruthy()
    fireEvent.click(screen.getByText('Clear filters'))
    fireEvent.click(screen.getByText('Zulu'))
    expect(screen.getByText('Rank 10')).toBeTruthy()
    view.rerender(<ResourceTable {...props} rows={[{ id: 'Zulu', rank: 20 }]} detail={detail} />)
    expect(screen.getByText('Rank 20')).toBeTruthy()
    view.rerender(<ResourceTable {...props} rows={[]} detail={detail} />)
    expect(screen.queryByText('Rank 20')).toBeNull()
    expect(screen.getByText('Nothing yet')).toBeTruthy()
  })
  it('prefetches on the final loaded page and stops when search has no matches', () => {
    const feed = { loadMore: vi.fn(), hasMore: true, fetching: false }
    render(<ResourceTable {...props} pageSize={1} feed={feed} />)
    expect(feed.loadMore).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText('Next'))
    expect(feed.loadMore).toHaveBeenCalledOnce()
    fireEvent.change(screen.getByPlaceholderText('Find a record'), { target: { value: 'missing' } })
    expect(feed.loadMore).toHaveBeenCalledOnce()
  })
})
