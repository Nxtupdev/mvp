'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { motion, type MotionValue } from 'framer-motion'

// ============================================================
// Pantallas montadas dentro de las fotos.
//
// Las fotos traen la TV, la tablet o el celular en negro mate. Aquí se
// calcula la perspectiva exacta (homografía de 4 esquinas → matrix3d) y
// se pone encima la captura real de NXTUP. Las coordenadas de cada
// pantalla están en píxeles de la foto ORIGINAL; la capa se escala igual
// que la foto con object-cover, así que calzan a cualquier tamaño.
// ============================================================

export type Pt = [number, number]
/** Esquinas en orden: arriba-izq, arriba-der, abajo-der, abajo-izq. */
export type Quad = [Pt, Pt, Pt, Pt]

function solve(A: number[][], b: number[]): number[] {
  const n = b.length
  const M = A.map((row, i) => [...row, b[i]])
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    ;[M[c], M[p]] = [M[p], M[c]]
    for (let r = 0; r < n; r++) {
      if (r === c) continue
      const f = M[r][c] / M[c][c]
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]
    }
  }
  return M.map((row, i) => row[n] / row[i])
}

export function quadToMatrix3d(w: number, h: number, q: Quad): string {
  const src: Pt[] = [[0, 0], [w, 0], [w, h], [0, h]]
  const A: number[][] = []
  const b: number[] = []
  src.forEach(([x, y], i) => {
    const [u, v] = q[i]
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y])
    b.push(u)
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y])
    b.push(v)
  })
  const [a, bb, c, d, e, f, g, hh] = solve(A, b)
  return `matrix3d(${[a, d, 0, g, bb, e, 0, hh, 0, 0, 1, 0, c, f, 0, 1].join(',')})`
}

export function useBox<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [box, setBox] = useState<{ w: number; h: number } | null>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, box] as const
}

/** Escala y desplazamiento de una foto W×H puesta con object-cover en una caja. */
export function coverFit(box: { w: number; h: number }, W: number, H: number) {
  const s = Math.max(box.w / W, box.h / H)
  return { s, ox: (box.w - W * s) / 2, oy: (box.h - H * s) / 2 }
}

const subscribeMq = (q: string) => (cb: () => void) => {
  const m = window.matchMedia(q)
  m.addEventListener('change', cb)
  return () => m.removeEventListener('change', cb)
}

export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    subscribeMq(query),
    () => window.matchMedia(query).matches,
    () => false,
  )
}

export type Frame = { src: string; opacity?: MotionValue<number> }

export type ScreenSpec = {
  quad: Quad
  /** Tamaño en px de la captura que va dentro. */
  w: number
  h: number
  radius?: number
  frames: Frame[]
  /** Dibujos extra dentro de la pantalla (toque, resaltado), en px de la captura. */
  extra?: React.ReactNode
}

/**
 * Capa con las pantallas de una foto W×H. Va dentro de la misma caja
 * que la foto (inset-0) y antes de cualquier recorte que tape la
 * pantalla (la mano en la tablet).
 */
export function Screens({ W, H, screens }: { W: number; H: number; screens: ScreenSpec[] }) {
  const [ref, box] = useBox<HTMLDivElement>()
  const fit = box ? coverFit(box, W, H) : null
  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0">
      {fit && (
        <div
          className="absolute left-0 top-0"
          style={{ width: W, height: H, transformOrigin: '0 0', transform: `translate(${fit.ox}px, ${fit.oy}px) scale(${fit.s})` }}
        >
          {screens.map((sc, n) => (
            <div
              key={n}
              className="absolute left-0 top-0 overflow-hidden"
              style={{
                width: sc.w,
                height: sc.h,
                borderRadius: sc.radius ?? 0,
                transformOrigin: '0 0',
                transform: quadToMatrix3d(sc.w, sc.h, sc.quad),
              }}
            >
              {sc.frames.map((f, i) => (
                <motion.img
                  key={f.src}
                  src={f.src}
                  alt=""
                  width={sc.w}
                  height={sc.h}
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover"
                  style={i === 0 && !f.opacity ? undefined : { opacity: f.opacity }}
                />
              ))}
              {sc.extra}
              {/* Vidrio: un reflejo tenue para que la pantalla no se vea pegada */}
              <div className="absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0.10)_0%,rgba(255,255,255,0.02)_38%,transparent_60%)]" />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
