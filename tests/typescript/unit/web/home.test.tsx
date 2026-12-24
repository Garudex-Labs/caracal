// Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
// Caracal, a product of Garudex Labs
//
// Regression tests for the public homepage command, supporter strip, and examples.

// @vitest-environment jsdom
import { createElement, type ComponentType } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Route } from '@/routes/index'

function showHome() {
  return render(createElement(Route.options.component as ComponentType))
}

const motion = new EventTarget()
const writeText = vi.fn()

beforeEach(() => {
  writeText.mockReset()
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  vi.stubGlobal('matchMedia', () => Object.assign(motion, { matches: false }))
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(private callback: (entries: { isIntersecting: boolean }[]) => void) {}
      observe() {
        this.callback([{ isIntersecting: true }])
      }
      disconnect() {}
    },
  )
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('Homepage', () => {
  it('only confirms the displayed command after the clipboard write succeeds', async () => {
    const pending = Promise.withResolvers<void>()
    writeText.mockReturnValueOnce(pending.promise)
    const { container } = showHome()
    expect(container.querySelector('code')?.textContent).toBe('caracal up')
    fireEvent.click(screen.getByRole('button', { name: /copy/i }))
    expect(writeText).toHaveBeenCalledWith('caracal up')
    expect(screen.queryByText('Copied')).toBeNull()
    pending.resolve()
    await screen.findByText('Copied')
    fireEvent.click(screen.getByText('Run'))
    expect(container.querySelector('code')?.textContent).toBe('caracal run -- node worker.js')
    expect(screen.queryByText('Copied')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /copy/i }))
    await screen.findByText('Copied')
    expect(writeText).toHaveBeenLastCalledWith('caracal run -- node worker.js')
  })

  it('does not report a late write against a different command', async () => {
    const pending = Promise.withResolvers<void>()
    writeText.mockReturnValueOnce(pending.promise)
    showHome()
    fireEvent.click(screen.getByRole('button', { name: /copy/i }))
    expect(writeText).toHaveBeenCalledWith('caracal up')
    fireEvent.click(screen.getByText('Run'))
    await act(async () => pending.resolve())
    expect(screen.getByRole('status').textContent).toBe('')
  })

  it.each(['denied', 'unavailable'])('reports a failed copy when clipboard access is %s', async (reason) => {
    if (reason === 'unavailable') vi.stubGlobal('navigator', {})
    else writeText.mockRejectedValueOnce(new Error('Denied'))
    showHome()
    fireEvent.click(screen.getByRole('button', { name: /copy/i }))
    await screen.findByText(/copy failed/i)
    expect(screen.queryByText('Copied')).toBeNull()
  })

  it('keeps the loop seam inside two equal groups, each at least as wide as the viewport of the strip', () => {
    const { container } = showHome()
    const track = container.querySelector('.marquee')!
    expect(track.classList.contains('min-w-[200%]')).toBe(true)
    expect(track.children).toHaveLength(2)
    const [first, second] = Array.from(track.children)
    expect(second.textContent).toBe(first.textContent)
    for (const group of [first, second]) {
      expect([...group.classList]).toEqual(expect.arrayContaining(['flex-1', 'gap-12', 'pr-12']))
    }
    expect(second.getAttribute('aria-hidden')).toBe('true')
    expect(second.classList.contains('motion-reduce:hidden')).toBe(true)
    expect(first.classList.contains('motion-reduce:flex-wrap')).toBe(true)
    expect(screen.getAllByRole('link', { name: 'Microsoft for Startups' })).toHaveLength(1)
  })

  it('chooses columns by available width and lets narrow audit rows wrap', () => {
    showHome()
    const section = screen.getByText('Features').closest('section')!
    expect(section.classList.contains('@container')).toBe(true)
    expect(section.querySelector('.grid')?.className).toContain('@xl:grid-cols-2 @5xl:grid-cols-3')
    expect(screen.getByText('10:45').parentElement?.classList.contains('flex-wrap')).toBe(true)
  })

  it('uses dark surfaces for the decision and approval chips', () => {
    showHome()
    for (const label of ['revoked', 'challenge', 'granted', '10:45']) {
      const chip = label === '10:45' ? screen.getByText(label).parentElement!.children[2] : screen.getByText(label)
      expect(chip.className).toMatch(/dark:bg-/)
      expect(chip.className).toMatch(/dark:text-/)
    }
  })

  it('stops the credential countdown when reduced motion is enabled', () => {
    vi.useFakeTimers()
    showHome()
    act(() => vi.advanceTimersByTime(1000))
    expect(screen.getByText('0:29')).toBeTruthy()
    act(() => {
      Object.assign(motion, { matches: true })
      motion.dispatchEvent(new Event('change'))
    })
    act(() => vi.advanceTimersByTime(5000))
    expect(screen.getByText('0:29')).toBeTruthy()
  })

  it('explains enterprise availability without a copyable placeholder command', () => {
    showHome()
    fireEvent.click(screen.getByText('Open Source'))
    fireEvent.click(screen.getByText('Enterprise'))
    expect(screen.getByText('Enterprise deployment is coming soon.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /copy/i })).toBeNull()
  })

  it('uses PiperNet scopes across policy, audit, and all SDK examples', () => {
    const { container } = showHome()
    expect(screen.getAllByText('pipernet:read')).toHaveLength(2)
    fireEvent.click(screen.getByText('GET A GOVERNED CLIENT'))
    for (const lang of ['TypeScript', 'Python', 'Go']) {
      if (lang !== 'TypeScript') {
        fireEvent.click(screen.getByText(lang === 'Python' ? /TypeScript$/ : 'Python', { selector: 'button' }))
        fireEvent.click(screen.getByText(lang, { selector: 'button' }))
      }
      expect(container.querySelector('pre')?.textContent).toContain('pipernet:read')
    }
  })
})
