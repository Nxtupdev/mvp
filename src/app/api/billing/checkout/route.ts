import type Stripe from 'stripe'
import { createClient } from '@/lib/supabase/server'
import { demoBlockedResponse, isDemoOwner } from '@/lib/demo'
import { createAdminClient } from '@/lib/supabase/admin'
import { getStripe } from '@/lib/stripe'
import { isPlanKey, priceIdForPlan, type PlanKey } from '@/lib/billing'

/**
 * POST /api/billing/checkout
 *
 * Crea una sesión de Stripe Checkout (modo suscripción) para el shop del
 * dueño logueado. Body opcional: { plan?: 'pro' }. Devuelve { url } para
 * redirigir. El estado real de la suscripción lo escribe el webhook, no
 * esta ruta.
 */
export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: 'No autenticado' }, { status: 401 })
  if (isDemoOwner(user.email)) return demoBlockedResponse()

  const { data: shop } = await supabase
    .from('shops')
    .select('id, name')
    .eq('owner_id', user.id)
    .maybeSingle()
  if (!shop) return Response.json({ error: 'No tienes una barbería' }, { status: 404 })

  let planRaw = 'pro'
  try {
    const body = await request.json()
    if (body?.plan) planRaw = String(body.plan)
  } catch {
    // sin body → usa el default
  }
  if (!isPlanKey(planRaw)) {
    return Response.json({ error: 'Plan inválido' }, { status: 400 })
  }
  const plan: PlanKey = planRaw
  const priceId = priceIdForPlan(plan)
  if (!priceId) {
    return Response.json(
      { error: 'Plan no configurado — falta el price id de Stripe en la env.' },
      { status: 400 },
    )
  }

  const stripe = getStripe()
  const admin = createAdminClient()

  // get-or-create del Customer (guardado en subscriptions).
  const { data: subRow } = await admin
    .from('subscriptions')
    .select('stripe_customer_id, status, billing_mode')
    .eq('shop_id', shop.id)
    .maybeSingle()

  // Guard anti doble-pago (20-oct): la UI ya esconde el botón con acceso
  // activo, pero el server es la verdad — un checkout con suscripción
  // viva crearía una SEGUNDA suscripción completa y cobraría de nuevo.
  const currentStatus = (subRow as { status?: string } | null)?.status ?? 'none'
  const currentMode = (subRow as { billing_mode?: string } | null)?.billing_mode ?? 'stripe'
  if (
    currentMode !== 'stripe' ||
    ['trialing', 'active', 'past_due'].includes(currentStatus)
  ) {
    return Response.json(
      { error: 'Esta barbería ya tiene su suscripción activa — no hay nada que pagar.' },
      { status: 409 },
    )
  }

  let customerId = subRow?.stripe_customer_id as string | null | undefined
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email ?? undefined,
      name: shop.name,
      metadata: { shop_id: shop.id, owner_id: user.id },
    })
    customerId = customer.id
    await admin.from('subscriptions').upsert({
      shop_id: shop.id,
      stripe_customer_id: customerId,
      updated_at: new Date().toISOString(),
    })
  }

  const origin = request.headers.get('origin') ?? new URL(request.url).origin
  const sessionParams: Stripe.Checkout.SessionCreateParams = {
    mode: 'subscription',
    // ACH primero (port del dealer): 0.8% con tope de $5 por cobro vs
    // 2.9%+30¢ de tarjeta — en $50/mes es la diferencia entre ~$0.40
    // y ~$1.75 de comisión. La tarjeta queda como segunda opción.
    payment_method_types: ['us_bank_account', 'card'],
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    allow_promotion_codes: true,
    success_url: `${origin}/dashboard/billing?success=1`,
    cancel_url: `${origin}/dashboard/billing?canceled=1`,
    metadata: { shop_id: shop.id, plan },
    subscription_data: { metadata: { shop_id: shop.id, plan } },
  }

  let session
  try {
    session = await stripe.checkout.sessions.create(sessionParams)
  } catch (err) {
    // Customer guardado de OTRO modo de Stripe (test vs live) — pasa en
    // shops que probaron el ciclo en test antes del switch (caso Prueba
    // Barber, 18-oct): el id viejo no existe en live y el checkout
    // moría. Auto-reparo: customer fresco, upsert y un reintento.
    const e = err as { code?: string; param?: string }
    if (e?.code !== 'resource_missing' || e?.param !== 'customer') throw err

    const customer = await stripe.customers.create({
      email: user.email ?? undefined,
      name: shop.name,
      metadata: { shop_id: shop.id, owner_id: user.id },
    })
    customerId = customer.id
    await admin.from('subscriptions').upsert({
      shop_id: shop.id,
      stripe_customer_id: customerId,
      updated_at: new Date().toISOString(),
    })
    session = await stripe.checkout.sessions.create({
      ...sessionParams,
      customer: customerId,
    })
  }

  return Response.json({ url: session.url })
}
