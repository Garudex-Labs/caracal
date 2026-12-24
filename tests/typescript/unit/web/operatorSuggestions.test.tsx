// Copyright (C) 2026 Garudex Labs. All Rights Reserved.
// Caracal, a product of Garudex Labs
// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { NewChatHero } from '@/components/console/NewChatHero'

vi.mock('@/platform/api/hooks', () => ({
  useApplications: () => ({ data: [{ id: 'app1' }] }),
  useOperatorAiStatus: () => ({
    data: {
      providers: [
        { id: 'first', model: 'Primary', available: true },
        { id: 'offline', model: 'Offline', available: false },
        { id: 'other', model: 'Backup', available: true },
      ],
    },
  }),
}))

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function welcome() {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
  const props = {
    value: '',
    onChange: vi.fn(),
    onSubmit: vi.fn(),
    onPick: vi.fn(),
    pending: false,
    zoneId: 'z1',
    model: null,
    onModelChange: vi.fn(),
    controls: {
      mode: 'agent' as const,
      onModeChange: vi.fn(),
      modePending: false,
      autopilot: false,
      onAutopilotChange: vi.fn(),
      autopilotPending: false,
      autopilotAvailable: true,
    },
  }
  const view = render(<NewChatHero {...props} />)
  return { ...view, props }
}

it('sends the complete last suggestion to the composer and blocks repeat picks while pending', () => {
  const { props, rerender } = welcome()
  const prompt = 'Why was a request denied?'
  const last = screen.getByRole('button', { name: prompt })
  fireEvent.click(last)
  expect(props.onPick).toHaveBeenCalledWith(prompt)
  rerender(<NewChatHero {...props} value={prompt} />)
  const input = screen.getByLabelText('Message the Operator')
  fireEvent.keyDown(input, { key: 'Enter', shiftKey: true })
  expect(props.onSubmit).not.toHaveBeenCalled()
  fireEvent.keyDown(input, { key: 'Enter' })
  expect(props.onSubmit).toHaveBeenCalledOnce()
  rerender(<NewChatHero {...props} value={prompt} pending />)
  expect(last.hasAttribute('disabled')).toBe(true)
  fireEvent.click(last)
  expect(props.onPick).toHaveBeenCalledOnce()
})

it('keeps model and approval choices usable without submitting a suggestion', () => {
  const { props } = welcome()
  fireEvent.click(screen.getByText('Primary'))
  expect(screen.queryByText('Offline')).toBeNull()
  fireEvent.change(screen.getByLabelText('Search models'), { target: { value: 'back' } })
  fireEvent.click(screen.getByText('Backup'))
  expect(props.onModelChange).toHaveBeenCalledWith('other')
  expect(screen.queryByRole('listbox')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Approval mode' }))
  fireEvent.click(screen.getByRole('menuitemradio', { name: 'Autopilot' }))
  expect(props.controls.onAutopilotChange).toHaveBeenCalledWith(true)
  fireEvent.click(screen.getByRole('button', { name: 'Operation mode' }))
  fireEvent.keyDown(document, { key: 'Escape' })
  expect(screen.queryByRole('menu')).toBeNull()
  expect(props.onSubmit).not.toHaveBeenCalled()
  expect(props.onPick).not.toHaveBeenCalled()
})
