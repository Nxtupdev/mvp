'use client'

import { useMemo, useState, useSyncExternalStore } from 'react'
import { useSearchParams } from 'next/navigation'
import { Check, X } from 'lucide-react'
import { useLocale } from '@/lib/i18n'

/**
 * Barra de la demo sin login (/demo/entrar): aviso fijo, bienvenida la
 * primera vez y una guía de cosas para probar. El progreso de la guía vive
 * en localStorage de cada visitante: todos comparten la misma cuenta demo,
 * así que no puede guardarse en la base.
 */

type Task = { key: string; href: string; newTab: boolean }

const STORAGE = 'nxtup_demo_guia'
const CHANGED = 'nxtup-demo-guia'

function subscribe(cb: () => void) {
  window.addEventListener('storage', cb)
  window.addEventListener(CHANGED, cb)
  return () => {
    window.removeEventListener('storage', cb)
    window.removeEventListener(CHANGED, cb)
  }
}

function readRaw(): string {
  try {
    return localStorage.getItem(STORAGE) ?? '[]'
  } catch {
    return '[]'
  }
}

export default function DemoBar({
  shopId,
  carlosId,
}: {
  shopId: string
  carlosId: string | null
}) {
  const { t } = useLocale()
  const params = useSearchParams()
  const raw = useSyncExternalStore(subscribe, readRaw, () => '[]')
  const done = useMemo<string[]>(() => {
    try {
      return JSON.parse(raw) as string[]
    } catch {
      return []
    }
  }, [raw])
  const [guideOpen, setGuideOpen] = useState(false)
  const [welcome, setWelcome] = useState(() => params.get('bienvenida') === '1')

  function closeWelcome() {
    setWelcome(false)
    const url = new URL(window.location.href)
    url.searchParams.delete('bienvenida')
    window.history.replaceState(null, '', url.pathname + url.search)
  }

  const tasks: Task[] = [
    { key: 'live', href: '/dashboard', newTab: false },
    { key: 'tv', href: `/display/${shopId}`, newTab: true },
    { key: 'kiosk', href: `/kiosk/${shopId}`, newTab: true },
    ...(carlosId
      ? [{ key: 'barber', href: `/barber/${shopId}/${carlosId}`, newTab: true }]
      : []),
    { key: 'cuentas', href: '/dashboard/cuentas', newTab: false },
    { key: 'stats', href: '/dashboard/stats?range=30d', newTab: false },
    { key: 'clients', href: '/dashboard/history', newTab: false },
    { key: 'settings', href: '/dashboard/settings', newTab: false },
  ]
  const count = tasks.filter(x => done.includes(x.key)).length

  function mark(key: string) {
    if (done.includes(key)) return
    try {
      localStorage.setItem(STORAGE, JSON.stringify([...done, key]))
      window.dispatchEvent(new Event(CHANGED))
    } catch {
      // modo privado: la guía sigue funcionando, solo no recuerda
    }
  }

  return (
    <>
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-2.5 bg-nxtup-active/15 border-b border-nxtup-active/30 text-sm">
        <p className="min-w-0">
          <span className="font-bold text-nxtup-active">{t('demo.bar.title')}</span>{' '}
          <span className="text-nxtup-muted">{t('demo.bar.body')}</span>
        </p>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="rounded-md border border-nxtup-active/50 px-3 py-1.5 text-xs font-bold hover:bg-nxtup-active/10 transition-colors"
          >
            {t('demo.bar.guide', { n: count, total: tasks.length })}
          </button>
          <form action="/auth/signout" method="POST">
            <input type="hidden" name="next" value="/signup" />
            <button
              type="submit"
              className="rounded-md bg-nxtup-active text-black px-3 py-1.5 text-xs font-bold hover:brightness-110 transition"
            >
              {t('demo.bar.signup')}
            </button>
          </form>
        </div>
      </div>

      {welcome && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-welcome-title"
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-nxtup-line bg-nxtup-bg p-6">
            <h2 id="demo-welcome-title" className="text-xl font-black tracking-tight mb-3">
              {t('demo.welcome.title')}
            </h2>
            <p className="text-nxtup-muted text-sm leading-relaxed mb-6">
              {t('demo.welcome.body')}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 sm:justify-end">
              <button
                type="button"
                onClick={closeWelcome}
                className="rounded-lg border border-nxtup-line px-4 py-2.5 text-sm font-bold hover:border-white transition-colors"
              >
                {t('demo.welcome.explore')}
              </button>
              <button
                type="button"
                onClick={() => {
                  closeWelcome()
                  setGuideOpen(true)
                }}
                className="rounded-lg bg-nxtup-active text-black px-4 py-2.5 text-sm font-bold hover:brightness-110 transition"
              >
                {t('demo.welcome.guide')}
              </button>
            </div>
          </div>
        </div>
      )}

      {guideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-guide-title"
          className="fixed inset-0 z-50 bg-black/60 flex justify-end"
          onClick={() => setGuideOpen(false)}
        >
          <div
            className="h-full w-full max-w-sm overflow-y-auto border-l border-nxtup-line bg-nxtup-bg p-6"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-1">
              <h2 id="demo-guide-title" className="text-xl font-black tracking-tight">
                {t('demo.guide.title')}
              </h2>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label={t('help.close')}
                className="text-nxtup-muted hover:text-white"
              >
                <X size={20} aria-hidden />
              </button>
            </div>
            <p className="text-nxtup-muted text-sm mb-5">
              {t('demo.guide.progress', { n: count, total: tasks.length })}
            </p>
            <ol className="flex flex-col gap-2">
              {tasks.map(task => {
                const isDone = done.includes(task.key)
                return (
                  <li key={task.key}>
                    <a
                      href={task.href}
                      target={task.newTab ? '_blank' : undefined}
                      rel={task.newTab ? 'noreferrer' : undefined}
                      onClick={() => {
                        mark(task.key)
                        if (!task.newTab) setGuideOpen(false)
                      }}
                      className={`flex items-start gap-3 rounded-xl border px-4 py-3 transition-colors ${
                        isDone
                          ? 'border-nxtup-active/40 bg-nxtup-active/5'
                          : 'border-nxtup-line hover:border-white'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border ${
                          isDone ? 'border-nxtup-active bg-nxtup-active text-black' : 'border-nxtup-dim'
                        }`}
                      >
                        {isDone && <Check size={12} aria-hidden />}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-bold">
                          {t(`demo.task.${task.key}.title`)}
                        </span>
                        <span className="block text-xs text-nxtup-muted">
                          {t(`demo.task.${task.key}.body`)}
                        </span>
                      </span>
                    </a>
                  </li>
                )
              })}
            </ol>
          </div>
        </div>
      )}
    </>
  )
}
