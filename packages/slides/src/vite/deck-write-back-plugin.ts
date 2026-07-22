import { writeFile } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { isAbsolute, relative, resolve } from 'node:path'
import type { Plugin } from 'vite'

export interface DeckWriteBackOptions {
  /** Path (absolute or relative to Vite root) of the deck file to persist to. */
  deckPath?: string
  /** POST endpoint. Default '/__write-deck'. */
  endpoint?: string
}

/** @internal Not part of the public API — use `deckWriteBackPlugin` instead. */
export async function handleWriteBack(
  cfg: { deckPath: string; root: string },
  body: string
): Promise<{ ok: boolean; error?: string }> {
  const abs = isAbsolute(cfg.deckPath) ? cfg.deckPath : resolve(cfg.root, cfg.deckPath)
  const rel = relative(cfg.root, abs)
  if (rel.startsWith('..') || isAbsolute(rel)) {
    return { ok: false, error: 'deck path escapes project root' }
  }
  await writeFile(abs, body, 'utf8')
  return { ok: true }
}

const MAX_BODY = 5_000_000

/** DEV-ONLY plugin: POST <endpoint> writes the request body to the deck file. */
export function deckWriteBackPlugin(options: DeckWriteBackOptions = {}): Plugin {
  const endpoint = options.endpoint ?? '/__write-deck'
  const deckPath = options.deckPath ?? 'src/deck.mdx'

  return {
    name: '@atom63/slides:deck-write-back',
    apply: 'serve',
    configureServer(server) {
      const deckAbs = isAbsolute(deckPath) ? deckPath : resolve(server.config.root, deckPath)
      const write = async (req: IncomingMessage, res: ServerResponse) => {
        let body = ''
        for await (const chunk of req) {
          body += chunk
          if (body.length > MAX_BODY) {
            res.statusCode = 413
            res.end()
            return
          }
        }
        // A GUI Save writes the deck file, which Vite would otherwise full-reload
        // — dropping you out of the editor (the editor already holds this content
        // in state, so the reload is pure disruption). Unwatch the deck file
        // around our own write so the change event never fires, then re-watch
        // shortly after so EXTERNAL edits (you / your agent editing deck.mdx)
        // still hot-reload normally.
        server.watcher.unwatch(deckAbs)
        try {
          const result = await handleWriteBack({ deckPath, root: server.config.root }, body)
          res.statusCode = result.ok ? 200 : 400
          res.setHeader('content-type', 'application/json')
          res.end(JSON.stringify(result))
        } finally {
          // In `finally` so a failed write (EACCES, ENOENT) can't leave the deck
          // permanently unwatched — that silently killed HMR for external edits.
          setTimeout(() => server.watcher.add(deckAbs), 250)
        }
      }

      server.middlewares.use((req, res, next) => {
        if (req.method !== 'POST' || req.url?.split('?')[0] !== endpoint) return next()
        // Connect middleware is `() => void`: handing it an async function meant a
        // rejected write became an unhandled rejection AND the request hung with no
        // response. Route failures into connect's error path instead.
        void write(req, res).catch((error: unknown) => {
          next(error)
        })
      })
    },
  }
}
