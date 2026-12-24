/*
Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
Caracal, a product of Garudex Labs

Regression tests for responsive Console navigation, disclosures and guided setup.
*/
// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, expect, it, vi } from 'vitest'

import { ConsoleLayout } from '@/components/console/ConsoleLayout'
import { Route } from '@/routes/$accountId.$orgId.$zoneId.app.settings'
import { appLink } from '@/platform/nav/appLink'
import { SETTINGS_GROUPS } from '@/platform/nav/settingsNav'

const navigate = vi.fn()
const systemView = vi.fn(() => false)
const advance = vi.fn()

vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (options: object) => ({ options }),
  useRouterState: () => '/app',
  useLocation: () => '/app/settings/profile',
  useNavigate: () => navigate,
  Link: ({ to, ...props }: { to: string }) => <a href={to} {...props} />,
  Outlet: () => null,
}))
vi.mock('@/platform/api/hooks', () => ({
  useSystemZoneView: () => systemView(),
  useActiveZone: () => ({ activeZone: { id: 'z1' }, zones: [{ id: 'z2', name: 'Sandbox', slug: 'very-long-zone-slug'.repeat(6) }] }),
  useApplications: () => ({ data: [{}] }),
  useResources: () => ({}),
  useProviders: () => ({}),
  usePolicySets: () => ({}),
  useSystemZoneId: () => ({}),
  useConsoleVersion: () => ({}),
}))
vi.mock('@/platform/state/guideAccount', () => ({
  useGuide: () => ({ ready: true, status: 'seen', advance }),
}))
vi.mock('@/components/ui', () => ({
  LockBadge: () => null,
  InteractiveOnboardingChecklist: ({ open }: { open: boolean }) => (open ? <div>Checklist</div> : null),
}))
vi.mock('@/components/console/Sidebar', () => ({ Sidebar: () => null }))
vi.mock('@/components/console/PlatformStatus', () => ({ PlatformStatus: () => null }))
vi.mock('@/components/console/ModulePage', () => ({
  ModulePage: ({ children }: { children: ReactNode }) => children,
}))

afterEach(() => {
  cleanup()
  systemView.mockReturnValue(false)
  vi.clearAllMocks()
})

it('keeps search and the four utility controls outside desktop-only containers', () => {
  render(<ConsoleLayout />)
  for (const name of ['Open command palette', 'Dark mode', 'Customize', 'Contact us', 'Caracal Operator']) {
    expect(screen.getByLabelText(name).closest('.hidden'), name).toBeNull()
  }
  expect(screen.getByLabelText('Caracal Operator').getAttribute('href')).toBe(appLink('/ai'))
  fireEvent.click(screen.getByLabelText('Dark mode'))
  expect(screen.getByLabelText('Light mode')).toBeTruthy()
  fireEvent.click(screen.getByLabelText('Light mode'))
})

it('bounds long zone hints in phone search and closes the palette on Escape', () => {
  const original = HTMLElement.prototype.scrollIntoView
  HTMLElement.prototype.scrollIntoView = vi.fn()
  try {
    render(<ConsoleLayout />)
    fireEvent.click(screen.getByLabelText('Open command palette'))
    expect(screen.getByText(/very-long-zone-slug/).classList.contains('truncate')).toBe(true)
    fireEvent.keyDown(screen.getByLabelText('Search commands'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  } finally {
    HTMLElement.prototype.scrollIntoView = original
  }
})

it('keeps the notification panel within phone gutters beside setup', () => {
  render(<ConsoleLayout />)
  const bell = screen.getByLabelText('Notifications')
  fireEvent.click(bell)
  expect(bell.nextElementSibling?.classList.contains('max-w-[calc(100vw-2rem)]')).toBe(true)
})

it('returns focus to the navigation trigger on Escape', () => {
  render(<ConsoleLayout />)
  const trigger = screen.getByLabelText('Open navigation')
  fireEvent.click(trigger)
  expect(trigger.getAttribute('aria-expanded')).toBe('true')
  fireEvent.keyDown(document, { key: 'Escape' })
  expect(trigger.getAttribute('aria-expanded')).toBe('false')
  expect(document.activeElement).toBe(trigger)
})

it('keeps Operator and setup out of system-zone navigation', () => {
  systemView.mockReturnValue(true)
  render(<ConsoleLayout />)
  expect(screen.queryByLabelText('Caracal Operator')).toBeNull()
  expect(screen.queryByLabelText('Open guided setup')).toBeNull()
})

it('opens setup from the header without a fixed overlay on rail links', () => {
  render(<ConsoleLayout />)
  const launcher = screen.getByLabelText('Open guided setup')
  expect(launcher.closest('header')).toBeTruthy()
  expect(launcher.closest('.fixed')).toBeNull()
  fireEvent.click(launcher)
  expect(screen.getByText('Checklist')).toBeTruthy()
})

it('does not offer a language switch or promise unavailable translations', () => {
  render(<ConsoleLayout />)
  expect(screen.queryByLabelText('Change language')).toBeNull()
  expect(screen.queryByText(/more languages coming soon/i)).toBeNull()
})

it('keeps checkbox interaction outside the trigger and returns focus on Escape', () => {
  render(<ConsoleLayout />)
  const trigger = screen.getByLabelText('Customize')
  fireEvent.click(trigger)
  const input = screen.getByRole('checkbox', { name: 'Applications' })
  expect(input.closest('button')).toBeNull()
  fireEvent.click(input)
  expect(screen.getByRole('checkbox', { name: 'Applications', checked: false })).toBe(input)
  input.focus()
  fireEvent.keyDown(input, { key: 'Escape' })
  expect(document.activeElement).toBe(trigger)
  expect(trigger.getAttribute('aria-expanded')).toBe('false')
  expect(screen.queryByText('Customize sidebar')).toBeNull()
})

it('exposes a separate contact link and closes on outside pointer input', () => {
  render(<ConsoleLayout />)
  fireEvent.click(screen.getByLabelText('Contact us'))
  const link = screen.getByRole('link', { name: 'Book an enterprise call' })
  expect(link.closest('button')).toBeNull()
  fireEvent.pointerDown(link)
  expect(link.isConnected).toBe(true)
  fireEvent.pointerDown(screen.getByLabelText('Dark mode'))
  expect(link.isConnected).toBe(false)
})

it('offers the same grouped settings in a compact picker below the side-by-side breakpoint', () => {
  const SettingsLayout = Route.options.component!
  render(<SettingsLayout />)
  const picker = screen.getByRole('combobox', { name: 'Settings section' }) as HTMLSelectElement
  expect(picker.value).toBe('profile')
  expect(picker.classList.contains('xl:hidden')).toBe(true)
  expect(screen.getByRole('complementary').classList.contains('hidden')).toBe(true)
  expect(Array.from(picker.options, (option) => option.value)).toEqual(
    SETTINGS_GROUPS.flatMap((group) => group.items.map((item) => item.id)),
  )
  fireEvent.change(picker, { target: { value: 'security' } })
  expect(navigate).toHaveBeenCalledWith({ to: appLink('/settings/security') })
})
