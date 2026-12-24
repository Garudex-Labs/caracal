// Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
// Caracal, a product of Garudex Labs
//
// Regression tests for the Operator landing screen before a conversation is open.

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createElement } from 'react'
import { renderToReadableStream, renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { Reasoning, ReasoningContent } from '@/components/ai-elements/reasoning'
import { ToastProvider } from '@/components/ui/Toast'
import { NewChatHero } from '@/components/console/NewChatHero'

const loadRenderer = vi.hoisted(() => vi.fn())
vi.mock('@/components/ai-elements/response', async (importOriginal) => {
  loadRenderer()
  return importOriginal()
})

const applications = vi.hoisted(() => vi.fn())
vi.mock('@/platform/api/hooks', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/platform/api/hooks')>()),
  useApplications: applications,
}))

function renderNewChat(hasApp = true) {
  applications.mockReturnValue({ data: hasApp ? [{ id: 'app1' }] : [] })
  return renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client: new QueryClient() },
      createElement(
        ToastProvider,
        null,
        createElement(NewChatHero, {
          value: '',
          onChange: vi.fn(),
          onSubmit: vi.fn(),
          onPick: vi.fn(),
          pending: false,
          zoneId: 'z1',
          model: null,
          onModelChange: vi.fn(),
          controls: {
            mode: 'ask',
            onModeChange: vi.fn(),
            modePending: false,
            autopilot: false,
            onAutopilotChange: vi.fn(),
            autopilotPending: false,
            autopilotAvailable: true,
          },
        }),
      ),
    ),
  )
}

describe('Operator new chat', () => {
  it('wraps complete suggestions instead of clipping the row behind a horizontal scroller', () => {
    const html = renderNewChat()
    const row = html.match(/<div class="([^"]*)"><button[^>]*title="Grant scoped access"/)
    expect(row?.[1]).toContain('flex-wrap')
    expect(row?.[1]).not.toContain('overflow-x-auto')
    expect(html).toContain('Rotate an application&#x27;s credentials')
    expect(html).toContain('Why was a request denied?')
  })

  it('leads with registration when the zone has no applications', () => {
    const html = renderNewChat(false)
    expect(html.indexOf('Register an application')).toBeGreaterThan(-1)
    expect(html.indexOf('Register an application')).toBeLessThan(html.indexOf('Grant access to a resource'))
    expect(applications).toHaveBeenCalledWith('z1')
  })

  it('defers the rich renderer until reasoning opens and renders partial markdown', async () => {
    expect(renderNewChat()).toContain('Register an application')
    expect(loadRenderer).not.toHaveBeenCalled()

    const stream = await renderToReadableStream(
      createElement(Reasoning, { open: true, children: createElement(ReasoningContent, { children: 'A partial **answer' }) }),
    )
    await stream.allReady
    const html = await new Response(stream).text()
    expect(loadRenderer).toHaveBeenCalledTimes(1)
    expect(html).toContain('font-semibold')
    expect(html).not.toContain('**answer')
  })
})
