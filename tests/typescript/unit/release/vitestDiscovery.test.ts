// Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
// Caracal, a product of Garudex Labs
//
// Package test filters also match the suffix of a copied checkout under .tmp.

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it, onTestFinished } from 'vitest'
import { createVitest } from 'vitest/node'

it('discovers only canonical suites even when a temporary checkout duplicates the web path', async () => {
  const root = mkdtempSync(join(tmpdir(), 'caracal-vitest-'))
  onTestFinished(() => rmSync(root, { recursive: true, force: true }))
  const web = 'tests/typescript/unit/web'
  const contract = 'tests/typescript/contract/sdk'
  for (const dir of [web, contract, `.tmp/copy/${web}`, `${web}/.tmp`, `backup/${web}`]) {
    mkdirSync(join(root, dir), { recursive: true })
    writeFileSync(join(root, dir, 'example.test.ts'), '')
  }

  const config = fileURLToPath(new URL('../../../../vitest.config.ts', import.meta.url))
  const vitest = await createVitest('test', { root, config, watch: false })
  try {
    const files = async (filters: string[]) =>
      (await vitest.globTestSpecifications(filters)).map((spec) => relative(root, spec.moduleId)).sort()
    expect(await files([web])).toEqual([join(web, 'example.test.ts')])
    expect(await files([])).toEqual([join(contract, 'example.test.ts'), join(web, 'example.test.ts')])
  } finally {
    await vitest.close()
  }
})
