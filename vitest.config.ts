// Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
// Caracal, a product of Garudex Labs
//
// Vitest workspace resolver configuration for TypeScript package sources.

import { fileURLToPath } from 'node:url'
import { configDefaults, defineConfig } from 'vitest/config'

const src = (path: string): string => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  test: {
    // Package filters match substrings, including paths in temporary copies of the repository.
    include: configDefaults.include.map((pattern) => `tests/typescript/${pattern}`),
    exclude: [...configDefaults.exclude, '**/.tmp/**'],
    coverage: {
      provider: 'v8',
      // A ratchet, not a target: set just under the measured level so coverage cannot silently
      // erode. Raise these when a change lifts the real numbers.
      thresholds: {
        statements: 80,
        branches: 73,
        functions: 72,
        lines: 82,
      },
      exclude: [
        'packages/core/ts/src/index.ts',
        'packages/serverCore/ts/src/index.ts',
        'packages/identity/ts/src/index.ts',
        'packages/oauth/ts/src/index.ts',
        'packages/revocation/ts/src/index.ts',
        'packages/sdk/ts/src/index.ts',
        'packages/admin/ts/src/index.ts',
        'packages/engine/src/index.ts',
        'packages/verify/ts/src/index.ts',
        'packages/backends/redis/ts/src/index.ts',
        'packages/adapters/fastmcp/ts/src/index.ts',
        'packages/adapters/express/ts/src/index.ts',
        'packages/core/ts/src/json.ts',
        'packages/sdk/ts/src/json.ts',
        'packages/verify/ts/src/types.ts',
        'packages/admin/ts/src/types.ts',
        'packages/identity/ts/src/scope.ts',
        'packages/revocation/ts/src/iface.ts',
        'apps/*/src/main.ts',
        // Element-anchored portals and canvas animation need layout and a real paint, which
        // jsdom does not provide.
        'apps/web/src/components/ui/OnboardingChecklist.tsx',
        'apps/web/src/components/ui/Overlay.tsx',
        'apps/web/src/components/ui/neon-dither.tsx',
      ],
    },
  },
  resolve: {
    alias: [
      { find: /^@\/(.*)$/, replacement: src('./apps/web/src/$1') },
      { find: /^react$/, replacement: src('./apps/web/node_modules/react/index.js') },
      { find: /^react\/jsx-runtime$/, replacement: src('./apps/web/node_modules/react/jsx-runtime.js') },
      { find: /^react\/jsx-dev-runtime$/, replacement: src('./apps/web/node_modules/react/jsx-dev-runtime.js') },
      { find: /^react-dom$/, replacement: src('./apps/web/node_modules/react-dom/index.js') },
      { find: /^react-dom\/server$/, replacement: src('./apps/web/node_modules/react-dom/server.node.js') },
      { find: /^react-dom\/client$/, replacement: src('./apps/web/node_modules/react-dom/client.js') },
      { find: /^@tanstack\/react-query$/, replacement: src('./apps/web/node_modules/@tanstack/react-query/build/modern/index.js') },
      { find: /^nodemailer$/, replacement: src('./apps/auth/node_modules/nodemailer/dist/esm/nodemailer.js') },
      { find: /^pg$/, replacement: src('./apps/runtime/node_modules/pg/lib/index.js') },
      { find: /^@caracalai\/engine\/runtime-config$/, replacement: src('./packages/engine/src/runtimeConfig.ts') },
      { find: /^@caracalai\/engine\/commands$/, replacement: src('./packages/engine/src/commands.ts') },
      { find: /^@caracalai\/engine\/crash$/, replacement: src('./packages/engine/src/crash.ts') },
      { find: /^@caracalai\/engine\/scrubCwdEnv$/, replacement: src('./packages/engine/src/scrubCwdEnv.ts') },
      { find: /^@caracalai\/sdk\/advanced$/, replacement: src('./packages/sdk/ts/src/advanced.ts') },
      { find: /^@caracalai\/admin$/, replacement: src('./packages/admin/ts/src/index.ts') },
      { find: /^@caracalai\/admin-audit$/, replacement: src('./packages/adminAudit/ts/src/index.ts') },
      { find: /^@caracalai\/core$/, replacement: src('./packages/core/ts/src/index.ts') },
      { find: /^@caracalai\/server-core$/, replacement: src('./packages/serverCore/ts/src/index.ts') },
      { find: /^@caracalai\/engine$/, replacement: src('./packages/engine/src/index.ts') },
      { find: /^@caracalai\/identity$/, replacement: src('./packages/identity/ts/src/index.ts') },
      { find: /^@caracalai\/express$/, replacement: src('./packages/adapters/express/ts/src/index.ts') },
      { find: /^@caracalai\/fastmcp$/, replacement: src('./packages/adapters/fastmcp/ts/src/index.ts') },
      { find: /^@caracalai\/oauth$/, replacement: src('./packages/oauth/ts/src/index.ts') },
      { find: /^@caracalai\/revocation$/, replacement: src('./packages/revocation/ts/src/index.ts') },
      { find: /^@caracalai\/revocation-redis$/, replacement: src('./packages/backends/redis/ts/src/index.ts') },
      { find: /^@caracalai\/sdk$/, replacement: src('./packages/sdk/ts/src/index.ts') },
      { find: /^@caracalai\/verify$/, replacement: src('./packages/verify/ts/src/index.ts') },
    ],
  },
})
