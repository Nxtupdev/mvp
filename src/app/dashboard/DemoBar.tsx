'use client'

import { useMemo, useState, useSyncExternalStore } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowRight, Check, List, X } from 'lucide-react'
import { useLocale } from '@/lib/i18n'
import { DEMO_RETURN_FLAG } from '@/components/DemoBackPill'

/**
 * Barra de la demo sin login (/demo/entrar): aviso fijo, bienvenida la
 * primera vez, una guía de cosas para probar y, mientras se recorre, una
 * barrita abajo con el paso actual y "Siguiente". El progreso vive en
 * localStorage de cada visitante: todos comparten la misma cuenta demo,
 * así que no puede guardarse en la base.
 */

type Task = { key: string; href: string; outside: boolean }

const STORAGE = 'nxtup_demo_guia'
const CURRENT = 'nxtup_demo_paso'
const CHANGED = 'nxtup-demo-guia'

function subscribe(cb: () => void) {
  window.addEventListener('storage', cb)
  window.addEventListener(CHANGED, cb)
  return () => {
    window.removeEventListener('storage', cb)
    window.removeEventListener(CHANGED, cb)
  }
}

function readKey(key: string, fallback: string): string {
  try {
    return localStorage.getItem(key) ?? fallback
  } catch {
    return fallback
  }
}

function stripParam(name: string) {
  const url = new URL(window.location.href)
  url.searchParams.delete(name)
  window.history.replaceState(null, '', url.pathname + url.search)
}

export default function DemoBar({
  shopId,
  carlosId,
}: {
  shopId: string
  carlosId: string | null
}) {
  const { t } = useLocale()
  const router = useRouter()
  const params = useSearchParams()
  const raw = useSyncExternalStore(subscribe, () => readKey(STORAGE, '[]'), () => '[]')
  const current = useSyncExternalStore(subscribe, () => readKey(CURRENT, ''), () => '')
  const done = useMemo<string[]>(() => {
    try {
      return JSON.parse(raw) as string[]
    } catch {
      return []
    }
  }, [raw])
  const [guideOpen, setGuideOpen] = useState(() => params.get('guia') === '1')
  const [welcome, setWelcome] = useState(() => params.get('bienvenida') === '1')

  function closeWelcome() {
    setWelcome(false)
    stripParam('bienvenida')
  }

  function closeGuide() {
    setGuideOpen(false)
    stripParam('guia')
  }

  // TV, kiosco y barbero se abren en la misma pestaña (en el celular una
  // pestaña nueva saca al visitante de la demo); allá DemoBackPill trae
  // de vuelta.
  const tasks: Task[] = [
    { key: 'live', href: '/dashboard', outside: false },
    { key: 'tv', href: `/display/${shopId}`, outside: true },
    { key: 'kiosk', href: `/kiosk/${shopId}`, outside: true },
    ...(carlosId
      ? [{ key: 'barber', href: `/barber/${shopId}/${carlosId}`, outside: true }]
      : []),
    { key: 'cuentas', href: '/dashboard/cuentas', outside: false },
    { key: 'stats', href: '/dashboard/stats?range=30d', outside: false },
    { key: 'clients', href: '/dashboard/history', outside: false },
    { key: 'settings', href: '/dashboard/settings', outside: false },
  ]
  const count = tasks.filter(x => done.includes(x.key)).length
  const currentIdx = tasks.findIndex(x => x.key === current)

  function save(nextDone: string[], nextCurrent: string) {
    try {
      localStorage.setItem(STORAGE, JSON.stringify(nextDone))
      if (nextCurrent) localStorage.setItem(CURRENT, nextCurrent)
      else localStorage.removeItem(CURRENT)
      window.dispatchEvent(new Event(CHANGED))
    } catch {
      // modo privado: la guía sigue funcionando, solo no recuerda
    }
  }

  function go(task: Task) {
    save(done.includes(task.key) ? done : [...done, task.key], task.key)
    closeGuide()
    if (task.outside) {
      try {
        sessionStorage.setItem(DEMO_RETURN_FLAG, '1')
      } catch {
        // sin sessionStorage no hay botón de volver; el navegador sí
      }
      window.location.assign(task.href)
    } else {
      router.push(task.href)
    }
  }

  function finish() {
    save(done, '')
    setGuideOpen(true)
  }

  const step = currentIdx >= 0 ? tasks[currentIdx] : null
  const nextTask = currentIdx >= 0 ? tasks[currentIdx + 1] ?? null : null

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

      {step && !guideOpen && !welcome && (
        <div className="print:hidden fixed z-40 left-3 right-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:left-auto md:right-6 md:bottom-6 md:w-96 rounded-2xl border border-nxtup-active/40 bg-nxtup-bg/95 backdrop-blur-md shadow-2xl p-3">
          <div className="flex items-start justify-between gap-2 mb-2.5 px-1">
            <p className="min-w-0 text-sm">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-nxtup-active">
                {t('demo.step.label', { n: currentIdx + 1, total: tasks.length })}
              </span>
              <span className="block font-bold truncate">{t(`demo.task.${step.key}.title`)}</span>
            </p>
            <button
              type="button"
              onClick={() => save(done, '')}
              aria-label={t('demo.step.hide')}
              className="p-1 text-nxtup-muted hover:text-white"
            >
              <X size={16} aria-hidden />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-nxtup-line px-3 py-3 text-sm font-bold hover:border-white transition-colors"
            >
              <List size={16} aria-hidden />
              {t('demo.step.guide')}
            </button>
            {nextTask ? (
              <button
                type="button"
                onClick={() => go(nextTask)}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-nxtup-active text-black px-3 py-3 text-sm font-bold hover:brightness-110 transition"
              >
                {t('demo.step.next')}
                <ArrowRight size={16} aria-hidden />
              </button>
            ) : (
              <button
                type="button"
                onClick={finish}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-nxtup-active text-black px-3 py-3 text-sm font-bold hover:brightness-110 transition"
              >
                <Check size={16} aria-hidden />
                {t('demo.step.finish')}
              </button>
            )}
          </div>
        </div>
      )}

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
          onClick={closeGuide}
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
                onClick={closeGuide}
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
                      onClick={e => {
                        e.preventDefault()
                        go(task)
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
