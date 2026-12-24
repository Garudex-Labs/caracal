// Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
// Caracal, a product of Garudex Labs
//
// Exercises the real overlay portals and notification history together.
// @vitest-environment jsdom
import { StrictMode, useState } from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { Disclosure } from '@/components/ui/Disclosure'
import { Drawer, Modal } from '@/components/ui/Overlay'
import { ToastProvider } from '@/components/ui/Toast'
import { useToast } from '@/components/ui/toastContext'
import { clearNotifications, useNotifications } from '@/platform/state/notifications'

afterEach(() => {
  cleanup()
  clearNotifications()
  vi.useRealTimers()
})

function Form() {
  const toast = useToast()
  const history = useNotifications()
  return (
    <>
      <span>{history.filter((item) => !item.read).length} unread</span>
      <Modal open title="New application" onClose={() => {}}>
        <input autoFocus defaultValue="Audit demo" />
        <button onClick={() => toast({ tone: 'error', title: 'Could not create application', description: 'private details' })}>
          Submit
        </button>
        <button onClick={() => toast({ tone: 'success', title: 'Copied' })}>Copy</button>
      </Modal>
    </>
  )
}

it('announces a failed submission inside the modal without broadcasting details, moving focus or consuming history', () => {
  vi.useFakeTimers()
  render(
    <ToastProvider>
      <Form />
    </ToastProvider>,
  )
  const dialog = screen.getByRole('dialog')
  fireEvent.click(screen.getByText('Submit'))
  expect(within(dialog).getByRole('alert').textContent).toBe('Could not create application')
  const visible = screen.getAllByText('Could not create application').find((node) => !dialog.contains(node))
  expect(visible?.closest('[aria-hidden=true]')?.parentElement).toBe(document.body)
  expect(document.body.textContent).not.toContain('private details')
  expect(document.activeElement).toBe(screen.getByDisplayValue('Audit demo'))
  expect(screen.getByText('1 unread')).toBeTruthy()
  fireEvent.click(screen.getByText('Copy'))
  expect(within(dialog).getByRole('status').textContent).toBe('Copied')
  act(() => vi.advanceTimersByTime(4000))
  expect(screen.queryByText('Copied')).toBeNull()
  expect(within(dialog).getByRole('alert').textContent).toBe('Could not create application')
  act(() => vi.advanceTimersByTime(4000))
  expect(screen.queryByText('Could not create application')).toBeNull()
  expect(screen.getByText('2 unread')).toBeTruthy()
})

function Stack() {
  const [open, setOpen] = useState(false)
  const [nested, setNested] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>Launch</button>
      <Drawer open={open} title="Details" onClose={() => setOpen(false)}>
        <button onClick={() => setNested(true)}>Edit</button>
        <button disabled>Unavailable</button>
        <button hidden>Hidden</button>
        <Modal open={nested} title="Edit name" onClose={() => setNested(false)}>
          <input autoFocus />
        </Modal>
      </Drawer>
    </>
  )
}

it('wraps Tab in both directions and restores each opener on successive Escapes, including React autoFocus', () => {
  render(
    <StrictMode>
      <Stack />
    </StrictMode>,
  )
  const launch = screen.getByText('Launch')
  launch.focus()
  fireEvent.click(launch)
  const close = screen.getByRole('button', { name: 'Close' })
  const edit = screen.getByText('Edit')
  expect(document.activeElement).toBe(close)
  fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })
  expect(document.activeElement).toBe(edit)
  fireEvent.keyDown(edit, { key: 'Tab' })
  expect(document.activeElement).toBe(close)
  edit.focus()
  fireEvent.click(edit)
  expect(document.activeElement).toBe(screen.getByRole('textbox'))
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
  expect(screen.getAllByRole('dialog')).toHaveLength(1)
  expect(document.activeElement).toBe(edit)
  expect(document.body.style.overflow).toBe('hidden')
  fireEvent.keyDown(edit, { key: 'Escape' })
  expect(document.activeElement).toBe(launch)
  expect(document.body.style.overflow).toBe('')
})

it('keeps an empty non-dismissible modal focused and shields the underlying dialog', () => {
  const close = vi.fn()
  render(
    <>
      <Modal open title="Parent" onClose={close} />
      <Modal open title="Busy" dismissible={false} onClose={close} />
    </>,
  )
  const busy = screen.getByRole('dialog', { name: 'Busy' })
  expect(document.activeElement).toBe(busy)
  expect(fireEvent.keyDown(busy, { key: 'Tab' })).toBe(false)
  fireEvent.keyDown(busy, { key: 'Escape' })
  expect(close).not.toHaveBeenCalled()
})

it('contains focus until an advanced sheet finishes closing and restores its trigger', async () => {
  const close = vi.fn()
  render(
    <Modal open title="Parent" onClose={close}>
      <Disclosure title="Advanced">
        <input />
      </Disclosure>
    </Modal>,
  )
  const trigger = screen.getByRole('button', { name: 'Advanced' })
  trigger.focus()
  fireEvent.click(trigger)
  const sheet = screen.getByRole('dialog', { name: 'Advanced' })
  trigger.focus()
  await Promise.resolve()
  expect(document.activeElement).toBe(within(sheet).getByRole('button', { name: 'Back' }))
  fireEvent.keyDown(sheet, { key: 'Escape' })
  fireEvent.keyDown(sheet, { key: 'Escape' })
  // Without AnimationEvent in jsdom, React listens for the prefixed event.
  fireEvent(sheet, new Event('AnimationEvent' in window ? 'animationend' : 'webkitAnimationEnd', { bubbles: true }))
  expect(close).not.toHaveBeenCalled()
  expect(document.activeElement).toBe(trigger)
})
