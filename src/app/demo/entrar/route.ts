import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { DEMO_OWNER_EMAIL, DEMO_SHOP_ID } from '@/lib/demo'

/**
 * POST /demo/entrar — entra al panel de la demo sin contraseña.
 *
 * El servidor genera un enlace mágico de la cuenta demo y lo canjea aquí
 * mismo, así el visitante queda con la sesión del dueño demo sin ver ni
 * escribir credenciales. Es POST (un formulario) para que ni el prefetch
 * de Next ni un rastreador abran sesiones con un simple GET.
 *
 * Lo que un visitante NO puede hacer como dueño demo lo frenan el trigger
 * demo_guard (088) en la base y los cortes isDemoOwner de las rutas que
 * gastan dinero (Julie, Stripe). La demo se resiembra cada 30 minutos.
 */
export async function POST(request: NextRequest) {
  const origin = new URL(request.url).origin
  const fail = () => NextResponse.redirect(new URL('/demo?error=entrar', origin), 303)

  // Solo desde nuestro propio formulario: otro sitio no puede sacar a un
  // dueño de su sesión metiéndolo a la demo.
  const from = request.headers.get('origin')
  if (from && from !== origin) return fail()

  const admin = createAdminClient()

  // Si alguien le cambió el correo a la cuenta demo desde adentro, se lo
  // devolvemos antes de generar el enlace (que se busca por correo).
  const { data: shop } = await admin
    .from('shops')
    .select('owner_id')
    .eq('id', DEMO_SHOP_ID)
    .maybeSingle()
  if (!shop?.owner_id) return fail()
  const { data: owner } = await admin.auth.admin.getUserById(shop.owner_id)
  if (owner?.user && owner.user.email?.toLowerCase() !== DEMO_OWNER_EMAIL) {
    await admin.auth.admin.updateUserById(shop.owner_id, {
      email: DEMO_OWNER_EMAIL,
      email_confirm: true,
    })
  }

  const { data: link, error: linkErr } = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email: DEMO_OWNER_EMAIL,
  })
  const tokenHash = link?.properties?.hashed_token
  if (linkErr || !tokenHash) {
    console.error('[demo/entrar] generateLink falló:', linkErr?.message)
    return fail()
  }

  const supabase = await createClient()
  // Un dueño real que toque el botón sale de SU sesión en este navegador
  // (solo aquí: scope local) y entra como demo.
  await supabase.auth.signOut({ scope: 'local' })
  const { error: otpErr } = await supabase.auth.verifyOtp({
    type: 'magiclink',
    token_hash: tokenHash,
  })
  if (otpErr) {
    console.error('[demo/entrar] verifyOtp falló:', otpErr.message)
    return fail()
  }

  return NextResponse.redirect(new URL('/dashboard?bienvenida=1', origin), 303)
}
