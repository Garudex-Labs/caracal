// Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
// Caracal, a product of Garudex Labs
//
// Regression coverage for decision-specific audit titles outside the Audit page.

import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { ActivityFeed } from '@/routes/$accountId.$orgId.$zoneId.app.index'
import { SessionActivity } from '@/components/console/SessionActivity'

vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => () => ({}),
  Link: ({ children }: { children: ReactNode }) => children,
}))
const useSessionActivity = vi.hoisted(() => vi.fn())
vi.mock('@/platform/api/hooks', () => ({ useSessionActivity }))

describe.each([
  ['token_exchange', 'deny', 'Token denied'],
  ['token_exchange', 'allow', 'Token issued'],
  ['run_launch', 'deny', 'Workload launch denied'],
  ['run_launch', 'allow', 'Workload launch'],
  ['step_up_decided', 'rejected', 'Approval rejected'],
  ['step_up_decided', 'approved', 'Approval granted'],
])('%s with decision %s', (event_type, decision, title) => {
  const event = { id: 'evt-1', event_type, decision, request_id: null, metadata_json: null, occurred_at: '2026-01-01T00:00:00Z' }

  it('shows the decision in Dashboard recent activity', () => {
    const html = renderToStaticMarkup(createElement(ActivityFeed, { events: [event] }))
    expect(html).toContain(`>${title}<`)
  })

  it('shows the decision in Sessions activity', () => {
    useSessionActivity.mockReturnValue({ data: { rows: [event] } })
    const html = renderToStaticMarkup(createElement(SessionActivity, { zoneId: 'zone-1', sessionId: 'session-1' }))
    expect(html).toContain(`>${title}<`)
  })
})

it('distinguishes missing activity from a recorded event with zero latency', () => {
  const render = () => renderToStaticMarkup(createElement(SessionActivity, { zoneId: 'zone-1', sessionId: 'session-1' }))
  useSessionActivity.mockReturnValue({ isLoading: true })
  expect(render()).not.toContain('No recorded activity yet')
  useSessionActivity.mockReturnValue({ data: { rows: [] } })
  expect(render()).toContain('No recorded activity yet')
  useSessionActivity.mockReturnValue({
    data: {
      rows: [
        {
          id: 'evt-2',
          event_type: 'token_exchange',
          decision: 'deny',
          metadata_json: { latency_ms: 0 },
          occurred_at: '2026-01-01T00:00:00Z',
        },
      ],
    },
  })
  expect(render()).toContain('0ms')
  expect(useSessionActivity).toHaveBeenCalledWith('zone-1', 'session-1')
})
