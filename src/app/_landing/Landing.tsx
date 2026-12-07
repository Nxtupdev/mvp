'use client'

import { useRef } from 'react'
import Link from 'next/link'
import {
  easeInOut,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionStyle,
  type MotionValue,
} from 'framer-motion'
import Logo from '@/components/Logo'
import { InstallButton } from '@/components/InstallButton'
import { useLocale } from '@/lib/i18n'
import { LANDING_COPY, type LandingCopy } from './copy'
import { Screens, coverFit, useBox, useMedia, type Quad, type ScreenSpec } from './stage'

// ============================================================
// NXTUP · landing pública: "Un sábado en tu barbería".
//
// Recorrido por scroll en fotos 2.5D (capas con parallax). Las pantallas
// de las fotos llevan capturas reales de NXTUP: el primer cuadro viene
// horneado en la foto (se ve antes de que cargue el JavaScript) y encima se
// montan con perspectiva los cambios (ver stage.tsx). Fotos en
// /public/landing/s, originales en Imagenes/web; capturas con
// videos-tutoriales/capture_landing.mjs y horneado con landing_bake.py.
// ============================================================

const S = '/landing/s'
const MOBILE = '(max-width: 767px)'
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'

// Esquinas de cada pantalla, en píxeles de la foto original.
const TV_H: Quad = [[910, 87], [1382, 88], [1382, 330], [910, 336]]
const TV_V: Quad = [[232, 108], [1062, 109], [1054, 551], [235, 557]]
const TV_P4: Quad = [[230, -32], [1059, -32], [1051, 424], [233, 433]]
const PHONE_P4: Quad = [[472, 854], [656, 854], [667, 1285], [463, 1289]]
const PHONE_P5: Quad = [[751, 889], [1022, 888], [1026, 1448], [754, 1448]]
const TV = { w: 1920, h: 1080 }
// Columna EN COLA dentro de la captura de la TV (fracciones de ancho y alto).
const QUEUE_COL = { u0: 0.66, u1: 0.98, v0: 0.11, v1: 0.47 }

/** Las 4 esquinas de una parte de la pantalla, interpolando dentro del cuadrilátero. */
function subQuad(q: Quad, r: { u0: number; u1: number; v0: number; v1: number }): Quad {
  const at = (u: number, v: number): [number, number] => [
    (1 - u) * (1 - v) * q[0][0] + u * (1 - v) * q[1][0] + u * v * q[2][0] + (1 - u) * v * q[3][0],
    (1 - u) * (1 - v) * q[0][1] + u * (1 - v) * q[1][1] + u * v * q[2][1] + (1 - u) * v * q[3][1],
  ]
  return [at(r.u0, r.v0), at(r.u1, r.v0), at(r.u1, r.v1), at(r.u0, r.v1)]
}
const PHONE = { w: 520, h: 1125, radius: 44 }

function useCopy(): LandingCopy {
  const { locale } = useLocale()
  return LANDING_COPY[locale === 'en' ? 'en' : 'es']
}

/** Progreso 0→1 mientras una sección alta tiene su escena pegada arriba. */
function usePinned() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  // Pasarlo por una función apaga la aceleración nativa (ViewTimeline) de
  // framer-motion 12, que en estas secciones altas con sticky calcula mal.
  const p = useTransform(scrollYProgress, v => v)
  return [ref, p] as const
}

function useFadeIn(p: MotionValue<number>, from: number, to: number) {
  return useTransform(p, [from, to], [0, 1])
}

export default function Landing() {
  return (
    <div className="min-h-screen bg-[#0b0b0a] text-[#f3efe6] overflow-x-clip">
      <NavBar />
      <main>
        <Hero />
        <Door />
        <Wall />
        <Chair />
        <Outside />
        <Manifesto />
        <Points />
        <Final />
      </main>
      <Footer />
    </div>
  )
}

// ── Nav ───────────────────────────────────────────────────────────

function LocaleToggle() {
  const { locale, setLocale, t } = useLocale()
  return (
    <button
      type="button"
      onClick={() => setLocale(locale === 'es' ? 'en' : 'es')}
      aria-label={t('locale.switch.aria')}
      className="px-2 py-2 text-[11px] font-bold uppercase tracking-[0.25em] text-white/70 transition-colors hover:text-white"
    >
      {t('locale.switch')}
    </button>
  )
}

function NavBar() {
  const c = useCopy()
  return (
    <header className="fixed inset-x-0 top-0 z-50 bg-gradient-to-b from-black/70 to-transparent">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-10">
        <Link href="/" aria-label="NXTUP">
          <Logo className="h-5 w-auto" tone="dark" />
        </Link>
        <div className="flex items-center gap-2 sm:gap-5">
          <LocaleToggle />
          <Link href="/login" className="hidden text-sm text-white/75 transition-colors hover:text-white sm:inline">
            {c.nav.login}
          </Link>
          <DemoButton className="rounded-full bg-[#f3efe6] px-4 py-2 text-sm font-bold text-black transition-colors hover:bg-white">
            {c.nav.demo}
          </DemoButton>
        </div>
      </nav>
    </header>
  )
}

// ── Piezas comunes ────────────────────────────────────────────────

/** Entra directo al panel de la demo. Es POST, como el botón de /demo, para
 *  que ni el prefetch ni un rastreador abran sesiones (ver demo/entrar). */
function DemoButton({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <form action="/demo/entrar" method="post" className="contents">
      <button type="submit" className={`cursor-pointer ${className}`}>
        {children}
      </button>
    </form>
  )
}

function Ctas({ demo, signup }: { demo: string; signup: string }) {
  return (
    <div className="flex gap-2.5 sm:gap-3">
      <DemoButton className="inline-flex items-center justify-center whitespace-nowrap rounded-full bg-[#f3efe6] px-5 py-3.5 text-[14px] font-bold text-black sm:px-7 sm:py-4 sm:text-[15px] transition-colors hover:bg-white">
        {demo}
      </DemoButton>
      <Link
        href="/signup"
        className="inline-flex items-center justify-center whitespace-nowrap rounded-full border border-white/35 px-5 py-3.5 text-[14px] font-bold text-white sm:px-7 sm:py-4 sm:text-[15px] transition-colors hover:border-white hover:bg-white/5"
      >
        {signup}
      </Link>
    </div>
  )
}

function Stamp({ time }: { time: string }) {
  return <p className="text-sm font-bold tabular-nums text-white">{time}</p>
}

/** Capa recortada de la foto de la pared: solo en escritorio (la foto vertical del celular ya la trae). */
function Layer({ name, style }: { name: string; style?: MotionStyle }) {
  return (
    <motion.picture className="pointer-events-none absolute inset-0" style={style}>
      <source media={MOBILE} srcSet={BLANK} />
      {/* eslint-disable-next-line @next/next/no-img-element -- capa fija con transparencia y srcset propio */}
      <img
        src={`${S}/${name}-2304.webp`}
        srcSet={`${S}/${name}-1280.webp 1280w, ${S}/${name}-2304.webp 2304w`}
        sizes="100vw"
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
      />
    </motion.picture>
  )
}

function WallPhoto({ lazy }: { lazy?: boolean }) {
  return (
    <picture>
      <source media={MOBILE} srcSet={`${S}/p3-v-720.webp 720w, ${S}/p3-v-1080.webp 1080w`} sizes="100vw" />
      <img
        src={`${S}/p3-fondo-2304.webp`}
        srcSet={`${S}/p3-fondo-1280.webp 1280w, ${S}/p3-fondo-2304.webp 2304w`}
        sizes="100vw"
        alt=""
        loading={lazy ? 'lazy' : 'eager'}
        fetchPriority={lazy ? 'auto' : 'high'}
        className="absolute inset-0 h-full w-full object-cover"
      />
    </picture>
  )
}

// ── 1. Inicio: la barbería ────────────────────────────────────

function Hero() {
  const c = useCopy()
  const reduce = useReducedMotion()
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const p = useTransform(scrollYProgress, v => v)
  const k = reduce ? 0 : 1
  const yBack = useTransform(p, [0, 1], ['0%', `${12 * k}%`])
  const yMid = useTransform(p, [0, 1], ['0%', `${20 * k}%`])
  const yFront = useTransform(p, [0, 1], ['0%', `${40 * k}%`])
  const fade = useTransform(p, [0, 0.55], [1, 0])

  return (
    <section ref={ref} className="relative h-[100svh] min-h-[640px] overflow-hidden bg-black">
      <motion.div className="absolute inset-0" style={{ y: yBack }}>
        <WallPhoto />
      </motion.div>
      <Layer name="p3-medio" style={{ y: yMid }} />

      <Layer name="p3-frente" style={{ y: yFront }} />

      {/* Para que el texto se lea sobre la foto */}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_35%,rgba(0,0,0,0.85)_88%)] md:bg-[linear-gradient(90deg,transparent_45%,rgba(0,0,0,0.8)_74%),linear-gradient(180deg,transparent_55%,rgba(0,0,0,0.6))]" />

      <motion.div
        style={{ opacity: fade }}
        className="absolute inset-x-5 bottom-8 sm:inset-x-10 md:inset-x-auto md:bottom-[11%] md:right-[6%] md:w-[min(40rem,44vw)]"
      >
        <div className="animate-[lp-up_0.9s_cubic-bezier(0.22,1,0.36,1)_both] motion-reduce:animate-none">
          <Stamp time={c.hero.stamp} />
          <h1
            className="mt-5 font-display leading-[0.9] tracking-[-0.01em] text-white"
            style={{ fontSize: 'clamp(3rem, 6.6vw, 6.2rem)' }}
          >
            {c.hero.title1}
            <br />
            <span className="italic">{c.hero.title2}</span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-white/75 md:text-lg">{c.hero.sub}</p>
          <div className="mt-8">
            <Ctas demo={c.hero.ctaDemo} signup={c.hero.ctaSignup} />
          </div>
        </div>
      </motion.div>

      <div className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 md:flex" aria-hidden>
        <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/50">{c.hero.scroll}</span>
        <span className="h-10 w-px overflow-hidden bg-white/15">
          <span className="block h-1/2 w-px bg-white animate-[lp-drop_1.6s_ease-in-out_infinite] motion-reduce:animate-none" />
        </span>
      </div>
    </section>
  )
}

// ── Paradas con foto vertical (puerta, silla, afuera) ────────────

function StopScene({
  id,
  sectionRef,
  p,
  copy,
  photo,
  side,
  screens,
  extra,
  zoom,
}: {
  id: string
  sectionRef: React.RefObject<HTMLElement | null>
  p: MotionValue<number>
  copy: { stamp: string; title: string; body: string }
  photo: string
  side: 'left' | 'right'
  screens: ScreenSpec[]
  extra?: React.ReactNode
  /** Reemplaza el leve alejamiento de la foto por un movimiento de cámara propio. */
  zoom?: MotionStyle
}) {
  const reduce = useReducedMotion()
  const scale = useTransform(p, [0, 0.7], [reduce ? 1 : 1.14, 1])
  // Carga diferida por parada, pero con una pantalla y media de adelanto:
  // la foto ya está lista cuando la parada entra (el lazy nativo de iOS
  // espera demasiado y deja ver el fondo negro).
  const near = useInView(sectionRef, { once: true, margin: '150% 0px 150% 0px' })
  const textY = useTransform(p, [0, 1], [reduce ? 0 : 40, reduce ? 0 : -40])
  return (
    <section id={id} ref={sectionRef} className="relative h-[240vh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div className="relative mx-auto h-full max-w-7xl md:grid md:grid-cols-2 md:items-center md:gap-16 md:px-10">
          <div className={`absolute inset-0 md:relative md:inset-auto md:flex md:justify-center ${side === 'right' ? 'md:order-2' : ''}`}>
            <div className="relative h-full w-full overflow-hidden md:aspect-[1296/2304] md:h-[84vh] md:w-auto md:rounded-[28px] md:shadow-[0_50px_120px_-30px_rgba(0,0,0,0.9)]">
              <motion.div className="absolute inset-0" style={zoom ?? { scale }}>
                {near && (
                  // eslint-disable-next-line @next/next/no-img-element -- foto fija con srcset propio
                  <img
                    src={`${S}/${photo}-1080.webp`}
                    srcSet={`${S}/${photo}-720.webp 720w, ${S}/${photo}-1080.webp 1080w`}
                    sizes="(max-width: 767px) 100vw, 48vh"
                    alt=""
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                )}
                {near && screens.length > 0 && <Screens W={1296} H={2304} screens={screens} />}
              </motion.div>
            </div>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-3/5 bg-[linear-gradient(180deg,transparent,rgba(0,0,0,0.9)_70%)] md:hidden" />
          <motion.div style={{ y: textY }} className="absolute inset-x-5 bottom-10 sm:inset-x-10 md:relative md:inset-auto">
            <Stamp time={copy.stamp} />
            <h2 className="mt-5 font-display leading-[0.98] text-white" style={{ fontSize: 'clamp(2.3rem, 4.6vw, 4.4rem)' }}>
              {copy.title}
            </h2>
            <p className="mt-5 max-w-md text-base leading-relaxed text-white/70 md:text-[17px]">{copy.body}</p>
            {extra}
          </motion.div>
        </div>
      </div>
    </section>
  )
}

// ── 2. La puerta ──────────────────────────────────────────────────

function Door() {
  const c = useCopy()
  const [ref, p] = usePinned()
  const ticket = useFadeIn(p, 0.4, 0.55)
  const ticketY = useTransform(ticket, [0, 1], [16, 0])
  return (
    <StopScene
      id="puerta"
      sectionRef={ref}
      p={p}
      copy={c.puerta}
      photo="p2"
      side="left"
      screens={[]}
      extra={
        <motion.div
          style={{ opacity: ticket, y: ticketY }}
          className="mt-7 inline-flex items-center gap-6 rounded-2xl border border-white/10 bg-[#101311]/95 px-5 py-4"
        >
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-nxtup-active">{c.puerta.ticketLabel}</p>
            <p className="mt-1 text-lg font-bold text-white">{c.puerta.ticketName}</p>
            <p className="text-xs text-white/55">{c.puerta.ticketMeta}</p>
          </div>
          <span className="font-display text-6xl leading-none text-white">3</span>
        </motion.div>
      }
    />
  )
}

// ── 3. La pared: la cámara entra a la TV ─────────────────────────

function Wall() {
  const c = useCopy()
  const mobile = useMedia(MOBILE)
  const reduce = useReducedMotion()
  const [ref, p] = usePinned()
  const [boxRef, box] = useBox<HTMLDivElement>()
  const z = useTransform(p, [0.12, 0.8], [0, reduce ? 0 : 1], { ease: easeInOut })
  const daniel = useFadeIn(p, 0.42, 0.5)
  const text = useTransform(p, [0, 0.3, 0.4], [1, 1, 0])
  const caption = useFadeIn(p, 0.86, 0.92)
  const midFade = useTransform(p, [0.3, 0.6], [1, 0])
  const frontFade = useTransform(p, [0.15, 0.4], [1, 0])

  const W = mobile ? 1296 : 2304
  const H = mobile ? 2304 : 1296
  const quad = mobile ? TV_V : TV_H
  // En el celular la TV entera no se lee: la cámara va a la columna EN COLA.
  const focus = mobile ? subQuad(quad, QUEUE_COL) : quad
  // Centro y tamaño de la zona enfocada en pantalla, para llevar la cámara hasta ella.
  let vars: Record<string, number> = { '--k': 1, '--tx': 0, '--ty': 0 }
  let origin = '50% 50%'
  // Dónde queda la zona enfocada al terminar el zoom, para poner la etiqueta debajo.
  let screen: { left: number; top: number; width: number; height: number } | null = null
  if (box) {
    const { s, ox, oy } = coverFit(box, W, H)
    const xs = focus.map(q => q[0])
    const ys = focus.map(q => q[1])
    const cx = ox + s * ((Math.min(...xs) + Math.max(...xs)) / 2)
    const cy = oy + s * ((Math.min(...ys) + Math.max(...ys)) / 2)
    const tw = s * (Math.max(...xs) - Math.min(...xs))
    const th = s * (Math.max(...ys) - Math.min(...ys))
    // Un poco menos que llenar la pantalla: la TV queda enmarcada en la pared.
    const k = Math.max(1, (mobile ? 0.92 : 0.86) * Math.min(box.w / tw, box.h / th))
    // Centrar la TV sin que la foto deje ver un borde negro: el
    // desplazamiento se limita a lo que la foto ampliada todavía cubre.
    const fit = (center: number, lo: number, hi: number, c: number, size: number) => {
      const min = size - hi - (k - 1) * (hi - c)
      const max = -lo + (k - 1) * (c - lo)
      return Math.min(max, Math.max(min, center - c))
    }
    const tx = fit(box.w / 2, ox, ox + s * W, cx, box.w)
    const ty = fit(box.h / 2, oy, oy + s * H, cy, box.h)
    vars = { '--k': k, '--tx': tx, '--ty': ty }
    origin = `${cx}px ${cy}px`
    screen = {
      left: cx + k * (ox + s * Math.min(...xs) - cx) + tx,
      top: cy + k * (oy + s * Math.min(...ys) - cy) + ty,
      width: k * tw,
      height: k * th,
    }
  }
  // depth > 1: las capas de adelante crecen más rápido que la pared (parallax).
  const zoom = (depth: number) =>
    ({
      ...vars,
      '--z': z,
      transformOrigin: origin,
      transform: `translate(calc(var(--tx) * var(--z) * 1px), calc(var(--ty) * var(--z) * 1px)) scale(calc(1 + (var(--k) - 1) * var(--z) * ${depth}))`,
    }) as MotionStyle

  return (
    <section id="pared" ref={ref} className="relative h-[320vh] bg-black">
      <div ref={boxRef} className="sticky top-0 h-[100svh] overflow-hidden">
        <motion.div className="absolute inset-0" style={zoom(1)}>
          <WallPhoto lazy />
          <Screens
            W={W}
            H={H}
            screens={[{ quad, ...TV, frames: [{ src: `${S}/tv-1.webp` }, { src: `${S}/tv-2.webp`, opacity: daniel }] }]}
          />
        </motion.div>
        <motion.div className="absolute inset-0" style={{ ...zoom(1.15), opacity: midFade }}>
          <Layer name="p3-medio" />
        </motion.div>
        <motion.div className="absolute inset-0" style={{ ...zoom(1.4), opacity: frontFade }}>
          <Layer name="p3-frente" />
        </motion.div>

        <motion.div
          style={{ opacity: text }}
          className="absolute inset-0 bg-[linear-gradient(180deg,transparent_40%,rgba(0,0,0,0.85))] md:bg-[linear-gradient(90deg,rgba(0,0,0,0.7),transparent_55%)]"
        />

        <motion.div
          style={{ opacity: text }}
          className="absolute inset-x-5 bottom-10 sm:inset-x-10 md:bottom-[9%] md:left-[6%] md:right-auto md:w-[min(36rem,44vw)]"
        >
          <Stamp time={c.pared.stamp} />
          <h2 className="mt-5 font-display leading-[0.98] text-white" style={{ fontSize: 'clamp(2.3rem, 4.6vw, 4.4rem)' }}>
            {c.pared.title}
          </h2>
          <p className="mt-5 max-w-md text-base leading-relaxed text-white/75 md:text-[17px]">{c.pared.body}</p>
        </motion.div>

        <motion.p
          style={{
            opacity: caption,
            ...(screen && box && screen.top + screen.height + 72 < box.h ? { top: screen.top + screen.height + 20, bottom: 'auto' } : {}),
          }}
          className="absolute bottom-10 left-1/2 flex -translate-x-1/2 items-center gap-2.5 whitespace-nowrap rounded-full bg-[#f3efe6] px-5 py-3 text-sm font-bold text-black shadow-2xl"
        >
          <span className="h-2 w-2 rounded-full bg-nxtup-active" />
          {c.pared.caption}
        </motion.p>
      </div>
    </section>
  )
}

// ── 4. La silla ───────────────────────────────────────────────────

function Chair() {
  const c = useCopy()
  const reduce = useReducedMotion()
  const [ref, p] = usePinned()
  // La cámara se acerca al teléfono, Carlos toca Disponible, se aleja y la TV llama.
  const scale = useTransform(p, [0, 0.12, 0.28, 0.5, 0.62], reduce ? [1, 1, 1, 1, 1] : [1.14, 1, 2.4, 2.4, 1], {
    ease: easeInOut,
  })
  const ring = useTransform(p, [0.32, 0.44], [0.3, 1.8])
  const ringOpacity = useTransform(p, [0.32, 0.36, 0.44], [0, 0.9, 0])
  const lit = useFadeIn(p, 0.4, 0.46)
  const called = useFadeIn(p, 0.64, 0.7)
  return (
    <StopScene
      id="silla"
      sectionRef={ref}
      p={p}
      copy={c.silla}
      photo="p4"
      side="right"
      // Origen elegido para que el teléfono (≈43%, 46% de la foto) quede al centro y arriba del texto.
      zoom={{ scale, transformOrigin: '38% 51%' }}
      screens={[
        { quad: TV_P4, ...TV, frames: [{ src: `${S}/tv-2.webp` }, { src: `${S}/tv-3.webp`, opacity: called }] },
        {
          quad: PHONE_P4,
          ...PHONE,
          frames: [{ src: `${S}/barbero.webp` }],
          extra: (
            <>
              {/* El toque en AVAILABLE: posición del botón en la captura del panel */}
              <motion.span
                className="absolute left-[5%] top-[37.5%] h-[9%] w-[29%] rounded-[22px] border-[3px] border-nxtup-active bg-nxtup-active/30"
                style={{ opacity: lit }}
              />
              <motion.span
                className="absolute left-[19.5%] top-[42%] -ml-[65px] -mt-[65px] h-[130px] w-[130px] rounded-full border-[5px] border-white"
                style={{ scale: ring, opacity: ringOpacity }}
              />
            </>
          ),
        },
      ]}
    />
  )
}

// ── 5. Afuera ─────────────────────────────────────────────────────

function Outside() {
  const c = useCopy()
  const [ref, p] = usePinned()
  const cuentas = useFadeIn(p, 0.45, 0.52)
  return (
    <StopScene
      id="afuera"
      sectionRef={ref}
      p={p}
      copy={c.afuera}
      photo="p5"
      side="left"
      screens={[{ quad: PHONE_P5, ...PHONE, frames: [{ src: `${S}/dueno.webp` }, { src: `${S}/cuentas.webp`, opacity: cuentas }] }]}
    />
  )
}

// ── Manifiesto y los 4 puntos ─────────────────────────────────────

function Manifesto() {
  const c = useCopy()
  return (
    <section className="border-t border-white/10">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-28 sm:px-10 sm:py-40 md:grid-cols-12">
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-white/45 md:col-span-3">{c.manifesto.label}</p>
        <div className="md:col-span-9">
          <p className="font-display italic leading-[1.02] text-white" style={{ fontSize: 'clamp(2.2rem, 5vw, 4.6rem)' }}>
            {c.manifesto.quote}
          </p>
          <div className="mt-12 grid max-w-3xl gap-6 text-lg leading-relaxed text-white/60">
            <p>{c.manifesto.body1}</p>
            <p>
              <span className="text-white">{c.manifesto.body2}</span> {c.manifesto.body3}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

function Points() {
  const c = useCopy()
  return (
    <section className="border-t border-white/10">
      <div className="mx-auto max-w-7xl px-5 py-24 sm:px-10 sm:py-32">
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-white/45">{c.points.label}</p>
        <ol className="mt-14 grid gap-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
          {c.points.items.map((it, i) => (
            <li key={it.title} className="border-t border-white/15 pt-6">
              <span className="font-display text-5xl leading-none text-white/25">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="mt-6 text-xl font-bold text-white">{it.title}</h3>
              <p className="mt-3 leading-relaxed text-white/60">{it.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

// ── 6. Te toca ────────────────────────────────────────────────────

function Final() {
  const c = useCopy()
  return (
    <section id="final" className="relative h-[100svh] min-h-[700px] overflow-hidden bg-black">
      {/* eslint-disable-next-line @next/next/no-img-element -- fondo fijo desenfocado */}
      <img src={`${S}/p3-blur.webp`} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-60" />
      <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_70%_45%,transparent,rgba(0,0,0,0.75))]" />
      {/* eslint-disable-next-line @next/next/no-img-element -- recorte fijo con transparencia */}
      <img
        src={`${S}/julie-final-1400.webp`}
        srcSet={`${S}/julie-final-900.webp 478w, ${S}/julie-final-1400.webp 744w`}
        sizes="(max-width: 767px) 30vh, 46vh"
        alt="Julie"
        loading="lazy"
        className="absolute bottom-0 left-[-8%] h-[42svh] w-auto [filter:brightness(0.88)_contrast(1.05)_sepia(0.14)_drop-shadow(0_30px_40px_rgba(0,0,0,0.6))] md:left-[4%] md:h-[88vh]"
      />
      <div className="relative mx-auto flex h-full max-w-7xl items-start px-5 pt-28 sm:px-10 md:items-center md:justify-end md:pt-0">
        <div className="md:w-[min(38rem,48vw)]">
          <Stamp time={c.final.stamp} />
          <p className="mt-5 font-display leading-[0.85] text-white" style={{ fontSize: 'clamp(4rem, 10vw, 9rem)' }}>
            {c.final.kicker}.
          </p>
          <h2 className="mt-4 text-2xl font-bold text-white md:text-3xl">{c.final.title}</h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-white/70 md:text-lg">{c.final.sub}</p>
          <div className="mt-8">
            <Ctas demo={c.final.ctaDemo} signup={c.final.ctaSignup} />
          </div>
          <InstallButton variant="prominent" className="mt-4" />
        </div>
      </div>
    </section>
  )
}

function Footer() {
  const c = useCopy()
  return (
    <footer className="border-t border-white/10">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-5 py-10 sm:flex-row sm:items-center sm:px-10">
        <div className="flex items-center gap-4">
          <Logo className="h-5 w-auto" tone="dark" />
          <span className="text-xs text-white/45">© {new Date().getFullYear()} NXTUP</span>
        </div>
        <div className="flex flex-wrap items-center gap-6 text-[13px] text-white/55">
          <Link href="/login" className="transition-colors hover:text-white">{c.footer.login}</Link>
          <Link href="/signup" className="transition-colors hover:text-white">{c.footer.signup}</Link>
          <Link href="/test-console" className="transition-colors hover:text-white">{c.footer.console}</Link>
          <Link href="/terms" className="transition-colors hover:text-white">{c.footer.terms}</Link>
          <Link href="/privacy" className="transition-colors hover:text-white">{c.footer.privacy}</Link>
        </div>
      </div>
    </footer>
  )
}
