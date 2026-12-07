// Pantallas reales que van DENTRO de las fotos de la landing 2.5D, con la
// proporción exacta de cada pantalla de las fotos. Entra por el botón público
// "Probar la demo" (sin contraseña), oculta la barra de la demo y captura:
//   H1-en-vivo.png     panel En vivo del dueño (celular, 1080x1920)
//   H2-tv.png          pantalla de la TV (1920x1080)
//   H3-kiosko.png      kiosco de la entrada (tablet vertical, 1640x2360)
//   H3b-kiosko-numero.png  el kiosco pidiendo el número (sin anotar a nadie)
//   H4-estadisticas.png números del mes (celular, 1080x1920)
// Solo lee: no cambia nada del demo. Uso: node capture_historia.mjs [H1 H2 ...]
import puppeteer from 'puppeteer-core'
import { mkdirSync } from 'node:fs'
import { spawn } from 'node:child_process'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const BASE = 'https://www.getnxtup.com'
const SHOP = '8581694a-71db-4185-a2ca-d662877d507a'
const OUT = 'Images/landing'
const sleep = ms => new Promise(r => setTimeout(r, ms))
mkdirSync(OUT, { recursive: true })

const PORT = 19227
const edgeProc = spawn(
  EDGE,
  [
    '--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${process.env.TEMP}\\nxtup-landing-${Date.now()}`,
    '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', 'about:blank',
  ],
  { stdio: 'ignore' },
)
let browser = null
for (let i = 0; i < 30; i++) {
  await sleep(500)
  try {
    const v = await fetch(`http://127.0.0.1:${PORT}/json/version`)
    browser = await puppeteer.connect({ browserWSEndpoint: (await v.json()).webSocketDebuggerUrl })
    break
  } catch { /* esperando */ }
}
if (!browser) { edgeProc.kill(); throw new Error('Edge no abrió el puerto') }

const page = await browser.newPage()
await page.setCookie({ name: 'nxtup_locale', value: 'es', domain: 'www.getnxtup.com', path: '/' })

// Quita lo que solo existe en la demo (barra verde, resetear, aviso de
// horario, banner de instalar) y todo lo fijo (barra de pestañas, barrita
// de pasos), que en una captura de página completa queda flotando.
async function limpiar() {
  await page.evaluate(() => {
    document.querySelectorAll('div[class*="bg-nxtup-active/15"]').forEach(e => e.remove())
    for (const b of document.querySelectorAll('button')) {
      if (/resetear demo|instalar app/i.test(b.textContent)) {
        let n = b
        while (n.parentElement && n.parentElement.parentElement !== document.body && n.parentElement.children.length <= 2) n = n.parentElement
        n.remove()
      }
    }
    for (const a of document.querySelectorAll('a')) {
      if (/horario de apertura/i.test(a.textContent)) a.remove()
    }
    for (const el of document.querySelectorAll('body *')) {
      if (getComputedStyle(el).position === 'fixed') el.remove()
    }
    document.querySelectorAll('nextjs-portal').forEach(e => e.remove())
    // Nombre del cliente de la demo cambiado para el video (pedido de Francisco)
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    while (w.nextNode()) {
      if (w.currentNode.nodeValue.includes('Jesús')) w.currentNode.nodeValue = w.currentNode.nodeValue.replaceAll('Jesús', 'Luis')
    }
  })
  await sleep(400)
}

// y (px CSS) del elemento más interno cuyo texto empieza con `txt`
async function yDe(txt) {
  return page.evaluate(txt => {
    const norm = s => (s || '').replace(/\s+/g, ' ').trim().toLowerCase()
    let best = null
    for (const el of document.querySelectorAll('body *')) {
      if (norm(el.textContent).startsWith(txt.toLowerCase())) best = el
    }
    return best ? best.getBoundingClientRect().top + window.scrollY : 0
  }, txt)
}


async function shot(url, file, viewport, desde) {
  await page.setViewport(viewport)
  await page.goto(BASE + url, { waitUntil: 'networkidle2' })
  await sleep(2500)
  await limpiar()
  const y = desde ? Math.max(0, (await yDe(desde)) - 16) : 0
  await page.screenshot({
    path: `${OUT}/${file}`,
    clip: { x: 0, y, width: viewport.width, height: viewport.height },
    captureBeyondViewport: true,
  })
  console.log('·', file)
}

try {
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 })
  await page.goto(BASE + '/demo', { waitUntil: 'networkidle2' })
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle2' }),
    page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find(x => /probar la demo/i.test(x.textContent))
      b.click()
    }),
  ])
  if (!page.url().includes('/dashboard')) throw new Error('No entró a la demo: ' + page.url())

  // Celular alto (19.5:9) como los de las fotos p4 y p5
  const cel = { width: 390, height: 844, deviceScaleFactor: 2 }
  await shot('/dashboard', 'L-dueno.png', cel)
  await shot('/dashboard/cuentas', 'L-cuentas.png', cel)

  // El panel del barbero se abre desde la guía de la demo (botón, no enlace)
  await page.goto(BASE + '/dashboard?guia=1', { waitUntil: 'networkidle2' })
  await sleep(1500)
  await page.evaluate(() => [...document.querySelectorAll('button')].find(x => /^guía/i.test(x.textContent.trim()))?.click())
  await sleep(1000)
  const panel = await page.evaluate(() => {
    const a = [...document.querySelectorAll('a')].find(x => x.getAttribute('href')?.startsWith('/barber/'))
    return a ? a.getAttribute('href') : null
  })
  console.log('panel barbero:', panel)
  if (panel) await shot(panel, 'L-barbero.png', cel)

  // Tablet de la puerta (p2): proporción 0.72
  await shot(`/kiosk/${SHOP}`, 'L-kiosko.png', { width: 820, height: 1140, deviceScaleFactor: 2 })

  await page.evaluate(() => fetch('/auth/signout', { method: 'POST' }))
} finally {
  await browser.close().catch(() => {})
  edgeProc.kill()
}
