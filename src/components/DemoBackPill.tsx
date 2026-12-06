'use client'

import { useSyncExternalStore } from 'react'
import { ArrowLeft } from 'lucide-react'
import { useLocale } from '@/lib/i18n'
import { DEMO_SHOP_ID } from '@/lib/demo'

/**
 * "Volver a la demo" en la TV, el kiosco y el panel del barbero cuando se
 * llegó desde la guía de la demo (DemoBar marca la pestaña en
 * sessionStorage). Nunca sale en una barbería real ni para quien abre la
 * TV de la demo directo.
 */

export const DEMO_RETURN_FLAG = 'nxtup_demo_volver'

function readFlag(): boolean {
  try {
    return sessionStorage.getItem(DEMO_RETURN_FLAG) === '1'
  } catch {
    return false
  }
}

export default function DemoBackPill({ shopId }: { shopId: string }) {
  const { t } = useLocale()
  const fromGuide = useSyncExternalStore(
    () => () => {},
    readFlag,
    () => false,
  )
  if (shopId !== DEMO_SHOP_ID || !fromGuide) return null

  return (
    <a
      href="/dashboard"
      className="fixed left-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-[60] flex items-center gap-1.5 rounded-full bg-nxtup-active text-black px-4 py-2.5 text-sm font-bold shadow-lg hover:brightness-110 transition"
    >
      <ArrowLeft size={16} aria-hidden />
      {t('demo.back')}
    </a>
  )
}
