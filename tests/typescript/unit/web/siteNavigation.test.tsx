/*
Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
Caracal, a product of Garudex Labs

Regression tests for the shared public navigation, edition selector and marketing destinations.
*/
// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { ComponentType, ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { SiteShell } from '@/components/SiteShell'
import { Route as Home } from '@/routes/index'
import { Route as Docs } from '@/routes/docs'
import { Route as Enterprise } from '@/routes/enterprise'
import { Route as Community } from '@/routes/community'
import { Route as Pricing } from '@/routes/pricing'

vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (options: object) => ({ options }),
  useRouterState: () => '/',
  Link: ({ to, children, onClick }: { to: string; children: ReactNode; onClick?: () => void }) => (
    <a
      href={to}
      onClick={(event) => {
        event.preventDefault()
        onClick?.()
      }}
    >
      {children}
    </a>
  ),
}))

function renderPage(route?: { options: { component?: ComponentType } }) {
  const Page = route?.options.component
  render(<SiteShell>{Page && <Page />}</SiteShell>)
  return within(screen.getByRole('main'))
}

beforeEach(() => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
})

afterEach(() => {
  cleanup()
  document.documentElement.classList.remove('dark')
  vi.unstubAllGlobals()
})

describe('public navigation', () => {
  it('uses the theme-specific Caracal marks on the phone home link', () => {
    renderPage()
    const brand = screen.getByText('Caracal').closest('a')!
    expect(Array.from(brand.querySelectorAll('img'), (img) => img.getAttribute('src'))).toEqual([
      '/caracal_sq_light.png',
      '/caracal_sq.png',
    ])
    expect(brand.textContent).toBe('Caracal')
  })

  it('exposes Pricing and Sign in in both layouts and dismisses the phone menu on navigation', () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }))
    const links = screen.getAllByRole('link', { name: /pricing/i })
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['/pricing', '/pricing'])
    expect(screen.getAllByRole('link', { name: 'Sign in' })).toHaveLength(2)
    fireEvent.click(links[0])
    expect(screen.getAllByRole('link', { name: /pricing/i })).toHaveLength(1)
  })

  it('keeps the social icons readable on the gradient', () => {
    renderPage()
    for (const name of ['GitHub', 'X / Twitter']) {
      const icon = screen.getByRole('link', { name })
      expect(icon.classList.contains('text-foreground')).toBe(true)
      expect(Number(icon.querySelector('svg')?.getAttribute('width'))).toBeGreaterThanOrEqual(16)
    }
  })

  it('dismisses the phone menu on Escape or an outside press', () => {
    renderPage()
    const menu = screen.getByRole('button', { name: 'Menu' })
    fireEvent.click(menu)
    const link = screen.getAllByText('Community')[0]
    link.focus()
    fireEvent.keyDown(link, { key: 'Escape' })
    expect(document.activeElement).toBe(menu)
    expect(menu.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(menu)
    fireEvent.pointerDown(document.body)
    expect(menu.getAttribute('aria-expanded')).toBe('false')
  })

  it('links the license badge directly to the repository license', () => {
    renderPage()
    expect(screen.getByRole('link', { name: /Apache 2.0 License/ }).getAttribute('href')).toBe(
      'https://github.com/Garudex-Labs/caracal/blob/main/LICENSE',
    )
  })

  it('uses the same booking page for both demo links and the enterprise call', () => {
    renderPage(Home)
    const demo = 'https://calendly.com/ryanmadhuwala/caracal'
    expect(screen.getAllByRole('link', { name: /Request a demo/ }).map((a) => a.getAttribute('href'))).toEqual([demo, demo])
    cleanup()
    expect(renderPage(Enterprise).getByRole('link', { name: 'Book an enterprise call' }).getAttribute('href')).toBe(demo)
  })

  it('opens Resources without hover and restores focus on Escape', () => {
    const main = renderPage()
    const trigger = main.getByRole('button', { name: /RESOURCES/ })
    fireEvent.click(trigger)
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    const link = main.getByRole('link', { name: 'Community' })
    link.focus()
    fireEvent.keyDown(link, { key: 'Escape' })
    expect(main.queryByText('Community')).toBeNull()
    expect(document.activeElement).toBe(trigger)
    fireEvent.click(trigger)
    fireEvent.pointerDown(document.body)
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
  })

  it('keeps mouse hover available without cancelling a click when the pointer leaves', () => {
    const main = renderPage()
    const trigger = main.getByRole('button', { name: /RESOURCES/ })
    fireEvent.pointerEnter(trigger, { pointerType: 'mouse' })
    expect(main.getByText('Legal')).toBeTruthy()
    fireEvent.click(trigger)
    fireEvent.pointerLeave(trigger, { pointerType: 'mouse' })
    fireEvent.click(main.getByText('Legal'))
    expect(main.queryByText('Legal')).toBeNull()
  })

  it('dismisses README editions on Escape, outside press and focus leaving the selector', () => {
    const main = renderPage(Home)
    const trigger = main.getByRole('button', { name: 'Open Source' })
    fireEvent.click(trigger)
    const option = main.getByRole('button', { name: /Enterprise/ })
    option.focus()
    fireEvent.keyDown(option, { key: 'Escape' })
    expect(main.queryByText('Coming soon')).toBeNull()
    expect(document.activeElement).toBe(trigger)
    fireEvent.click(trigger)
    fireEvent.pointerDown(document.body)
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(trigger)
    fireEvent.focusIn(main.getByText('Start'))
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
  })

  it('describes the adoption review instead of promising enterprise docs', () => {
    const main = renderPage(Docs)
    const review = main.getByRole('link', { name: /adoption readiness/i })
    expect(review.getAttribute('href')).toBe('https://docs.caracal.run/security/adoption-review/')
    expect(main.queryByText('Enterprise Docs')).toBeNull()
  })

  it('uses complete, punctuated public descriptions', () => {
    expect(renderPage(Enterprise).getByText('Team and role management')).toBeTruthy()
    cleanup()
    expect(renderPage(Community).getByText(/Search before asking\./)).toBeTruthy()
    cleanup()
    expect(renderPage(Pricing).getByText(/Start free\. Scale/)).toBeTruthy()
  })
})
