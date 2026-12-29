import type { HttpBindings } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'
import { AccountService } from './auth/service.js'
import type { AccountRepository } from './persistence/repository.js'
import { createApiRouter, type ApiOptions } from './routers/api.js'

/**
 * Was der Browser auf der Seite zulässt. Skripte und Verbindungen gehen nur
 * zum eigenen Server, einbetten darf die Seite niemand. Eingebettete Stile
 * bleiben erlaubt: Naive UI setzt sie zur Laufzeit.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

export interface ServerOptions extends ApiOptions {
  setupCodeHash: string | null
  publicDirectory: string
  /** Leerlauffrist aus `STOCKPORTFOLIO_SESSION_IDLE_DAYS`; fehlt sie, gilt der Default. */
  sessionIdleMs?: number
}

export function createServerApp(
  repository: AccountRepository,
  options: ServerOptions,
): Hono<{ Bindings: HttpBindings }> {
  const app = new Hono<{ Bindings: HttpBindings }>()
  const service = new AccountService(
    repository,
    options.setupCodeHash,
    Date.now,
    options.sessionIdleMs,
  )

  app.use('*', async (context, next) => {
    await next()
    context.header('Content-Security-Policy', contentSecurityPolicy)
    context.header('X-Frame-Options', 'DENY')
    context.header('X-Content-Type-Options', 'nosniff')
  })
  app.get('/healthz', (context) => context.json({ status: 'ok' }))
  app.get('/admin/users', (context) => context.redirect('/#/admin/users', 302))
  app.route('/', createApiRouter(service, repository, options))

  // Die Hash-Navigation lädt immer index.html; echte Dateien liefert der
  // statische Handler direkt aus. API-Fehler bleiben JSON-Antworten.
  app.use('/*', serveStatic({ root: options.publicDirectory }))
  app.get('*', serveStatic({ root: options.publicDirectory, path: 'index.html' }))
  return app
}
