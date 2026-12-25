// Copyright (C) 2026 Garudex Labs. All Rights Reserved.
// Caracal, a product of Garudex Labs
//
// Exercise the public auth and legal routes with real router navigation.
// @vitest-environment jsdom

import { createMemoryHistory, createRootRoute, createRouter, RouterProvider } from '@tanstack/react-router'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import { ToastProvider } from '@/components/ui/Toast'
import { Route as legal } from '@/routes/legal'
import { Route as onboarding } from '@/routes/onboarding'
import { Route as reset } from '@/routes/reset'
import { Route as signIn } from '@/routes/sign-in'
import { Route as signUp } from '@/routes/sign-up'

vi.mock('@/platform/auth/guards', () => ({ hasSession: async () => false, requirePendingOnboarding: async () => {} }))
vi.mock('@/editions/community/auth/client', () => ({ authClient: { useSession: () => ({ data: null }) } }))
vi.mock('@/components/auth/AnimatedCharacters', () => ({ AnimatedCharacters: () => null }))

const providers = { email: true, social: ['google', 'github'], passwordReset: true }

function visit(url: string, request = vi.fn(async () => Response.json(providers))) {
  vi.stubGlobal('fetch', request)
  vi.stubGlobal('scrollTo', vi.fn())
  const root = createRootRoute()
  const routes = { '/sign-in': signIn, '/sign-up': signUp, '/legal': legal, '/onboarding': onboarding, '/reset': reset }
  const routeTree = root.addChildren(Object.entries(routes).map(([path, route]) => route.update({ path, getParentRoute: () => root })))
  const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: [url] }) })
  render(
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>,
  )
  return router
}

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
})

it.each(['/sign-in', '/sign-up', '/reset'])('uses the theme-aware Caracal mark on %s', async (path) => {
  visit(path)
  const home = (await screen.findAllByRole('link', { name: 'Caracal' })).find((link) => link.textContent === 'Caracal')!
  expect([...home.querySelectorAll('img')].map((img) => img.getAttribute('src'))).toEqual(['/caracal_sq_light.png', '/caracal_sq.png'])
})

it.each(['/sign-in', '/sign-up'])('keeps email usable while one provider request is pending on %s', async (path) => {
  const response = Promise.withResolvers<Response>()
  const request = vi.fn(() => response.promise)
  visit(path, request)
  await waitFor(() => expect(request).toHaveBeenCalled())
  await screen.findByRole('status')
  const email = await screen.findByRole('textbox', { name: 'Email' })
  await act(async () => {
    fireEvent.change(email, { target: { value: 'alice@example.com' } })
  })
  expect(screen.queryByText(/Continue with|Forgot/)).toBeNull()
  await act(async () => response.resolve(Response.json(providers)))
  expect(await screen.findAllByRole('button', { name: /Continue with/ })).toHaveLength(2)
  expect(screen.getByDisplayValue('alice@example.com')).toBe(email)
  expect(Boolean(screen.queryByRole('link', { name: /Forgot/ }))).toBe(path === '/sign-in')
  expect(request).toHaveBeenCalledTimes(1)
})

it('keeps email sign-in available if discovery fails', async () => {
  visit(
    '/sign-in',
    vi.fn(async () => new Response(null, { status: 503 })),
  )
  await screen.findByRole('textbox', { name: 'Email' })
  await waitFor(() => expect(screen.queryByRole('status')).toBeNull())
  expect(screen.queryByText(/Continue with|Forgot/)).toBeNull()
})

it('links to existing documents and restores the selected section through history', async () => {
  const router = visit('/sign-in')
  const nav = within(await screen.findByRole('navigation'))
  expect(nav.getAllByRole('link').map((link) => link.textContent)).toEqual(['Privacy', 'Licensing'])
  expect(nav.getByText('Licensing').getAttribute('href')).toBe('/legal?section=license')
  fireEvent.click(nav.getByText('Privacy'))
  await screen.findByRole('heading', { name: 'Privacy' })
  expect(router.state.location.href).toBe('/legal?section=privacy')
  fireEvent.click(screen.getByText('Licensing'))
  await screen.findByRole('heading', { name: 'Licensing' })
  router.history.back()
  await screen.findByRole('heading', { name: 'Privacy' })
})

it('defaults unknown sections to Licensing and spans the odd source link across both columns', async () => {
  visit('/legal?section=unknown')
  await screen.findByRole('heading', { name: 'Licensing' })
  const last = screen.getByRole('link', { name: /Governance/ })
  expect(last.className).toContain('sm:last:odd:col-span-2')
})

it('uses the approved profile and zone examples', async () => {
  visit('/onboarding')
  const name = await screen.findByPlaceholderText('Richard Hendricks')
  expect(screen.getByPlaceholderText('richard')).toBeTruthy()
  fireEvent.change(name, { target: { value: 'Richard Hendricks' } })
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
  await screen.findByPlaceholderText('Pied Piper Production')
})

it.each(['/sign-in', '/sign-up'])('uses the Pied Piper account example on %s', async (path) => {
  visit(path)
  await screen.findByPlaceholderText('richard.hendricks@piedpiper.example')
  if (path === '/sign-up') expect(screen.getByPlaceholderText('Richard Hendricks')).toBeTruthy()
})
