// Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
// Caracal, a product of Garudex Labs
//
// Check the web ESLint config against the route modules handled by TanStack's Vite plugin.

import { fileURLToPath } from 'node:url'
import { ESLint } from 'eslint'
import { expect, it } from 'vitest'

const eslint = new ESLint({ cwd: fileURLToPath(new URL('../../../../apps/web/', import.meta.url)) })

async function refreshWarnings(filePath: string, source: string) {
  const [result] = await eslint.lintText(source, { filePath })
  expect(result.errorCount).toBe(0)
  return result.messages.filter((message) => message.ruleId === 'react-refresh/only-export-components').map((message) => message.messageId)
}

const route = `function Page() {
  return <main />;
}
export const Route = createFileRoute("/")({ component: Page });
`

it('recognizes both TanStack route factories while still checking unrelated exports', async () => {
  expect(await refreshWarnings('src/routes/index.tsx', route)).toHaveLength(0)
  const root = route.replace('createFileRoute("/")', 'createRootRouteWithContext<Context>()')
  expect(await refreshWarnings('src/routes/__root.tsx', root)).toHaveLength(0)
  expect(await refreshWarnings('src/routes/index.tsx', route + 'export const data = {};\n')).toEqual(['namedExport'])
  expect(await refreshWarnings('src/components/Page.tsx', route)).toEqual(['localComponents'])
}, 20_000)
