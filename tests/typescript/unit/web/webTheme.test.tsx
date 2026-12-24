// Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
// Caracal, a product of Garudex Labs
//
// Regression coverage for direct loads, shared console controls and example fields.

import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { DcrField } from '@/components/console/DcrField'
import { CountBadge, Field, LockBadge } from '@/components/ui/Primitives'
import { FilterMenu } from '@/components/ui/FilterMenu'
import { Tabs, SegmentedTabs } from '@/components/ui/Tabs'

function web(path: string) {
  return readFileSync(new URL('../../../../apps/web/' + path, import.meta.url), 'utf8')
}

const css = web('src/styles/globals.css')

describe('shared web theme', () => {
  it('ships both font families with the global stylesheet for direct, same-origin loads', () => {
    for (const [name, family] of [
      ['geist', 'Geist Variable'],
      ['geist-mono', 'Geist Mono Variable'],
    ]) {
      expect(css).toContain(`@import "@fontsource-variable/${name}/index.css"`)
      expect(css).toContain(`"${family}"`)
    }
    expect(web('src/routes/index.tsx')).not.toContain('fonts.googleapis.com')
  })

  it('restores the saved theme before mounting even when inline scripts are blocked', () => {
    const head = web('index.html').split('</head>')[0]
    expect(head).toContain('<script src="/theme.js"></script>')
    for (const theme of ['light', 'dark', null]) {
      const classes = new Set(['dark'])
      runInNewContext(web('public/theme.js'), {
        localStorage: { getItem: (key: string) => (key === 'theme' ? theme : null) },
        document: { documentElement: { classList: { remove: (name: string) => classes.delete(name) } } },
      })
      expect(classes.has('dark')).toBe(theme !== 'light')
    }
  })

  it('sets the native scheme on the theme root and uses a visible thin scrollbar thumb', () => {
    expect(css).toMatch(/:root\s*{[^}]*color-scheme: light;/)
    expect(css).toMatch(/\.dark\s*{[^}]*color-scheme: dark;/)
    expect(css).toContain('scrollbar-color: var(--muted-foreground) transparent')
  })

  it('covers inline footer animations, utility animations and transitions under reduced motion', () => {
    const reduce = css.split('@media (prefers-reduced-motion: reduce)')[1]
    expect(reduce).toMatch(/\*[^{}]*{[^}]*animation: none !important;/)
    expect(reduce).toContain('transition: none !important;')
  })

  it('uses a readable amber badge for both collapsed and expanded approval counts', () => {
    const html = renderToStaticMarkup(createElement(CountBadge, { tone: 'warning', children: '99+' }))
    expect(html).toContain('bg-amber-500 text-black')
    expect(html).toContain('text-xs')
    const sidebar = web('src/components/console/Sidebar.tsx')
    expect(sidebar.match(/<CountBadge tone="warning"/g)).toHaveLength(2)
    expect(sidebar).not.toContain('text-[10px]')
  })

  it('keeps muted text on muted backgrounds readable in both themes', () => {
    // Achromatic OKLCH has linear luminance L cubed.
    for (const selector of [':root', '.dark']) {
      const theme = css.split(selector + ' {')[1].split('}')[0]
      const luminance = (name: string) => {
        const token = theme.split('--' + name + ': ')[1]
        const value = token.match(/^oklch\(([\d.]+) 0 0\)/)
        return Number(value?.[1]) ** 3
      }
      const fg = luminance('muted-foreground')
      const bg = luminance('muted')
      expect((Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('keeps field hints and placeholders legible with and without a prefix', () => {
    for (const prefix of [undefined, 'resource://']) {
      const html = renderToStaticMarkup(createElement(Field, { label: 'Identifier', info: 'Help', prefix }))
      expect(html).toMatch(/<button[^>]+size-6[^>]+cursor-help/)
      expect(html).toMatch(/placeholder:text-muted-foreground( |")/)
    }
    const dcr = renderToStaticMarkup(createElement(DcrField, { enabled: true, onChange: () => {} }))
    expect(dcr).toMatch(/size-6[^>]+cursor-help/)
    expect(dcr).toMatch(/role="switch"[^>]+h-6/)
  })

  it('uses the shared small text size for lock, filter and tab counts', () => {
    const item = { id: 'active', label: 'Active', count: 1 }
    const onChange = () => {}
    const controls = [
      createElement(LockBadge),
      createElement(FilterMenu, { groups: [{ ...item, value: 'active', options: [{ id: 'all', label: 'All' }, item], onChange }] }),
      createElement(Tabs, { tabs: [item], active: item.id, onChange }),
      createElement(SegmentedTabs, { segments: [{ ...item, key: item.id, panel: null }] }),
    ]
    for (const control of controls) expect(renderToStaticMarkup(control)).toMatch(/<span class="[^"]*text-xs/)
  })

  it.each([
    ['routes/$accountId.$orgId.$zoneId.app.zones.tsx', ['Pied Piper Production', 'pied-piper-production']],
    ['components/console/PolicySetComposer.tsx', ['PiperNet baseline']],
    ['routes/$accountId.$orgId.$zoneId.app.settings.operator.tsx', ['PiperNet AI', 'pipernetai', 'https://api.pipernet.example/v1']],
  ] as const)('shows consistent example names and identifiers in %s', (path, values) => {
    const source = web('src/' + path)
    for (const value of values) expect(source).toContain(`placeholder="${value}"`)
  })
})
