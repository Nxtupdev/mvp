import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isDemoOwner } from '@/lib/demo'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  // La demo la comparten todos los visitantes con la misma cuenta: un
  // cierre global les tumbaría la sesión a todos. Solo este navegador.
  await supabase.auth.signOut(isDemoOwner(user?.email) ? { scope: 'local' } : undefined)

  // "Crear mi cuenta" desde la barra de la demo sale directo al registro.
  const form = await request.formData().catch(() => null)
  const dest = form?.get('next') === '/signup' ? '/signup' : '/login'
  return NextResponse.redirect(new URL(dest, request.url), { status: 303 })
}
