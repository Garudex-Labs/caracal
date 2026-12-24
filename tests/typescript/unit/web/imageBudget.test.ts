// Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
// Caracal, a product of Garudex Labs
//
// Guard the on-disk sizes of the images shipped with the web console.

import { readdirSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const publicDir = new URL('../../../../apps/web/public/', import.meta.url)

describe('console image budgets', () => {
  it('keeps the complete guided setup under 512 KiB', () => {
    const steps = new URL('steps/', publicDir)
    const images = readdirSync(steps).filter((name) => /\.(png|jpe?g|webp|avif)$/i.test(name))
    expect(images).toHaveLength(6)
    const total = images.reduce((sum, name) => sum + statSync(new URL(name, steps)).size, 0)
    expect(total).toBeLessThan(512 * 1024)
  })

  it.each(['launcher', 'control', 'security'])('keeps each %s image variant under 384 KiB', (name) => {
    const variants = readdirSync(publicDir).filter((file) => file.startsWith(name + '.') || file.startsWith(name + '-'))
    expect(variants.length).toBeGreaterThan(0)
    for (const file of variants) {
      expect(statSync(new URL(file, publicDir)).size, file).toBeLessThan(384 * 1024)
    }
  })
})
