// Textos de la landing pública, español e inglés. Viven aquí y no en
// i18n-messages porque son copy de marketing que solo usa esta página;
// el tipo obliga a que los dos idiomas tengan las mismas claves.

type Stop = { stamp: string; label: string; title: string; body: string }

export type LandingCopy = {
  nav: { login: string; demo: string }
  hero: {
    stamp: string
    title1: string
    title2: string
    sub: string
    ctaDemo: string
    ctaSignup: string
    scroll: string
  }
  puerta: Stop & { ticketLabel: string; ticketName: string; ticketMeta: string }
  pared: Stop & { caption: string }
  silla: Stop
  afuera: Stop
  manifesto: { label: string; quote: string; body1: string; body2: string; body3: string }
  points: { label: string; items: { title: string; body: string }[] }
  final: { stamp: string; ticket: string; kicker: string; title: string; sub: string; ctaDemo: string; ctaSignup: string }
  footer: { login: string; signup: string; console: string; terms: string; privacy: string }
}

const es: LandingCopy = {
  nav: { login: 'Entrar', demo: 'Probar la demo' },
  hero: {
    stamp: 'Sábado, 10:00 am',
    title1: 'Quién sigue,',
    title2: 'ya no se discute.',
    sub: 'NXTUP reemplaza la pizarra de la barbería. El cliente se anota al llegar, la TV muestra el orden y cada barbero toca un botón cuando termina. Nadie se salta a nadie.',
    ctaDemo: 'Probar la demo',
    ctaSignup: 'Crear mi barbería',
    scroll: 'Baja',
  },
  puerta: {
    stamp: '10:02 am',
    label: 'La puerta',
    title: 'Daniel llega y se anota solo.',
    body: 'Usa la tablet de la entrada: pone su teléfono, elige el servicio y ya está en la fila. Si vino antes, NXTUP lo reconoce.',
    ticketLabel: 'Tu turno',
    ticketName: 'Daniel',
    ticketMeta: '2 antes que tú · unos 25 min',
  },
  pared: {
    stamp: '10:03 am',
    label: 'La pared',
    title: 'Daniel aparece en la TV, al final de la fila.',
    body: 'Todos ven lo mismo: quién está libre, quién está cortando y quién sigue. Cuando la pantalla lo dice, no hay nada que discutir.',
    caption: 'Daniel, tercero en la fila',
  },
  silla: {
    stamp: '10:24 am',
    label: 'La silla',
    title: 'Carlos termina y toca Disponible.',
    body: 'Desde su celular o desde el NXT TAP de su estación. La TV llama al siguiente en orden de llegada y le da dos minutos para sentarse.',
  },
  afuera: {
    stamp: '6:40 pm',
    label: 'Afuera',
    title: 'Tú, como dueño, lo ves todo desde donde estés.',
    body: 'La fila en vivo, los cortes de cada barbero y lo que le toca a cada uno por porcentaje. La semana se cierra con un botón.',
  },
  manifesto: {
    label: 'Manifiesto',
    quote: 'La pizarra es un problema disfrazado de tradición.',
    body1: 'Borrones, "yo llegué primero", el barbero que mueve nombres cuando nadie ve, el cliente que se cansa de esperar y se va.',
    body2: 'Tu sistema actual no falla porque la gente sea mala. Falla porque depende de la memoria y la buena fe.',
    body3: 'NXTUP no reemplaza tu barbería. Arregla lo único que tu barbería no puede arreglar sola: el orden.',
  },
  points: {
    label: 'Lo que no se negocia',
    items: [
      { title: 'FIFO real', body: 'Manda el orden de llegada. Sin atajos ni favoritos.' },
      { title: 'Anti-trampa', body: 'Disponible solo se marca desde el WiFi de la barbería.' },
      { title: 'NXT TAP', body: 'Un botón físico en cada estación, para el que no quiere sacar el celular.' },
      { title: 'Bitácora', body: 'Cada movimiento queda registrado, con hora y nombre.' },
    ],
  },
  final: {
    stamp: '7:58 pm',
    ticket: 'Turno 1',
    kicker: 'Te toca',
    title: 'Tu barbería es la siguiente.',
    sub: 'Entra a la demo con una barbería funcionando, o crea la tuya en dos minutos. 14 días gratis, sin tarjeta.',
    ctaDemo: 'Probar la demo',
    ctaSignup: 'Crear mi barbería',
  },
  footer: { login: 'Entrar', signup: 'Crear cuenta', console: 'Consola', terms: 'Términos', privacy: 'Privacidad' },
}

const en: LandingCopy = {
  nav: { login: 'Log in', demo: 'Try the demo' },
  hero: {
    stamp: 'Saturday, 10:00 am',
    title1: "Who's next",
    title2: 'is no longer up for debate.',
    sub: 'NXTUP replaces the barbershop whiteboard. Clients check in at the door, the TV shows the order and each barber taps a button when done. Nobody cuts the line.',
    ctaDemo: 'Try the demo',
    ctaSignup: 'Create my shop',
    scroll: 'Scroll',
  },
  puerta: {
    stamp: '10:02 am',
    label: 'The door',
    title: 'Daniel walks in and checks himself in.',
    body: 'He uses the tablet at the door: types his phone, picks a service and he is in line. If he came before, NXTUP knows him.',
    ticketLabel: 'Your turn',
    ticketName: 'Daniel',
    ticketMeta: '2 ahead of you · about 25 min',
  },
  pared: {
    stamp: '10:03 am',
    label: 'The wall',
    title: 'Daniel shows up on the TV, at the end of the line.',
    body: "Everyone sees the same thing: who's free, who's cutting and who's next. When the screen says it, there's nothing to argue about.",
    caption: 'Daniel, third in line',
  },
  silla: {
    stamp: '10:24 am',
    label: 'The chair',
    title: 'Carlos finishes and taps Available.',
    body: 'From his phone or from the NXT TAP at his station. The TV calls the next client in arrival order and gives him two minutes to sit down.',
  },
  afuera: {
    stamp: '6:40 pm',
    label: 'Outside',
    title: 'You, the owner, see all of it from anywhere.',
    body: "The live line, every barber's cuts and each one's commission split. The week closes with one button.",
  },
  manifesto: {
    label: 'Manifesto',
    quote: 'The whiteboard is a problem dressed up as tradition.',
    body1: 'Smudged names, "I was here first," the barber who rearranges the board when nobody\'s looking, the client who gives up and walks out.',
    body2: "Your current system doesn't fail because people are bad. It fails because it relies on memory and goodwill.",
    body3: "NXTUP doesn't replace your shop. It fixes the one thing your shop can't fix on its own: the order.",
  },
  points: {
    label: 'Non-negotiables',
    items: [
      { title: 'Real FIFO', body: 'Arrival order rules. No shortcuts, no favorites.' },
      { title: 'Anti-cheat', body: 'Available can only be set from the shop WiFi.' },
      { title: 'NXT TAP', body: "A physical button at every station, for barbers who don't want to pull out their phone." },
      { title: 'Audit log', body: 'Every move is recorded, with time and name.' },
    ],
  },
  final: {
    stamp: '7:58 pm',
    ticket: 'Turn 1',
    kicker: "You're up",
    title: 'Your shop is next.',
    sub: 'Open the demo with a working shop, or create yours in two minutes. 14 days free, no card.',
    ctaDemo: 'Try the demo',
    ctaSignup: 'Create my shop',
  },
  footer: { login: 'Log in', signup: 'Sign up', console: 'Console', terms: 'Terms', privacy: 'Privacy' },
}

export const LANDING_COPY = { es, en }
