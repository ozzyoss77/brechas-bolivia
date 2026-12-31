import { beforeAll, expect, spyOn, test } from 'bun:test'
import type { Window } from 'happy-dom'
import { $, abrir, delServidor, escribir, hasta } from './navegador'

const fichas = (raiz: ParentNode = document) =>
  [...raiz.querySelectorAll('#resultados a.row')].map((a) => a.getAttribute('href'))

// El listado se filtra en el navegador y ha de dar lo mismo que la página del Worker.
async function comoElServidor() {
  const servidor = await delServidor(location.pathname + location.search)
  expect($('#titulo').textContent).toBe($('#titulo', servidor).textContent)
  expect($('#resumen-lista').textContent).toBe($('#resumen-lista', servidor).textContent)
  expect(document.title).toBe(servidor.title)
  expect($('#facetas').innerHTML).toBe($('#facetas', servidor).innerHTML)
  expect(fichas()).toEqual(fichas(servidor))
}

beforeAll(() => abrir('/brechas/'))

// Va la primera porque necesita que el motor no se haya cargado
test('al volver atrás tras recargar pide la lista de esa URL', async () => {
  const abrirla = spyOn(location, 'replace').mockImplementation(() => {})
  history.replaceState(null, '', '/brechas/2025/')
  history.pushState(null, '', '/brechas/')
  history.back()
  await hasta(() => abrirla.mock.calls.length)
  expect(location.pathname).toBe('/brechas/2025/')
  history.forward()
  await hasta(() => location.pathname === '/brechas/')
  expect(abrirla.mock.calls).toEqual([['/brechas/2025/']])
  abrirla.mockRestore()
})

test('la búsqueda filtra sin recargar y deja la URL', async () => {
  const todas = fichas().length
  escribir($<HTMLInputElement>('#buscar'), 'senarecom')
  await hasta(() => location.search === '?q=senarecom')
  expect(fichas().length).toBeGreaterThan(0)
  expect(fichas().length).toBeLessThan(todas)
  await comoElServidor()
})

test('la búsqueda encuentra las palabras en cualquier orden', async () => {
  escribir($<HTMLInputElement>('#buscar'), 'senarecom plataforma')
  await hasta(() => location.search === '?q=senarecom+plataforma')
  const enOrden = fichas()
  expect(enOrden.length).toBeGreaterThan(0)
  escribir($<HTMLInputElement>('#buscar'), 'plataforma  senarecom')
  await hasta(() => location.search === '?q=plataforma++senarecom')
  expect(fichas()).toEqual(enOrden)
  await comoElServidor()
})

test('la búsqueda reconoce las tildes del registro', async () => {
  escribir($<HTMLInputElement>('#buscar'), 'cancillería')
  await hasta(() => location.search === '?q=canciller%C3%ADa')
  const conTilde = fichas()
  expect(conTilde.length).toBeGreaterThan(0)
  escribir($<HTMLInputElement>('#buscar'), 'cancilleria')
  await hasta(() => location.search === '?q=cancilleria')
  expect(fichas()).toEqual(conTilde)
  await comoElServidor()
})

test('los filtros llevan a su URL canónica', async () => {
  $('#borrar').click()
  await hasta(() => !location.search)
  // Los de la primera ficha, para que haya resultados.
  const anio = $('#resultados a.row time').getAttribute('datetime')!.slice(0, 4)
  const nivel = Number($('#resultados a.row .risk').className.match(/level(\d)/)![1])
  const riesgo = $<HTMLSelectElement>('#risk').options[nivel + 1].value
  $<HTMLSelectElement>('#year').value = anio
  $<HTMLSelectElement>('#risk').value = riesgo
  $('#filtros').dispatchEvent(new Event('change', { bubbles: true }))
  await hasta(() => location.pathname === `/brechas/${anio}/riesgo-${riesgo}/`)
  expect(fichas().length).toBeGreaterThan(0)
  await comoElServidor()
})

test('el filtro por tipo de dato coincide con el servidor', async () => {
  $('#limpiar').click()
  await hasta(() => location.pathname + location.search === '/brechas/')
  $<HTMLSelectElement>('#dato').value = 'cedula-o-pasaporte'
  $('#filtros').dispatchEvent(new Event('change', { bubbles: true }))
  await hasta(() => location.pathname === '/brechas/dato-cedula-o-pasaporte/')
  await comoElServidor()

  $<HTMLSelectElement>('#dato').value = 'salud'
  $('#filtros').dispatchEvent(new Event('change', { bubbles: true }))
  await hasta(() => location.pathname === '/brechas/dato-salud/')
  await comoElServidor()
})

test('al cambiar de pestaña, «Explora el registro» enlaza a las listas de esa vista', async () => {
  $('#limpiar').click()
  await hasta(() => location.pathname === '/brechas/')
  for (const vista of ['instituciones', 'empresas', 'brechas']) {
    $(`#vistas a[href="/${vista}/"]`).click()
    await hasta(() => location.pathname === `/${vista}/`)
    expect($('#facetas a').getAttribute('href')).toStartWith(`/${vista}/`)
    await comoElServidor()
  }
})

test('cada orden de las tres listas da lo mismo que el servidor', async () => {
  const columnas = () => [...document.querySelectorAll<HTMLAnchorElement>('#resultados .orden')]
  for (const vista of ['brechas', 'empresas', 'instituciones']) {
    if (vista !== 'brechas') {
      $(`#vistas a[href^="/${vista}/"]`).click()
      await hasta(() => location.pathname === `/${vista}/`)
    }
    const porDefecto = fichas()
    const vistos = new Set<string>()
    expect(columnas()).toHaveLength(3)
    // La segunda pulsación invierte el sentido. La última columna deja un orden válido en la siguiente lista.
    for (const i of [0, 0, 1, 1, 2, 2]) {
      const destino = new URL(columnas()[i].href)
      columnas()[i].click()
      await hasta(() => location.search === destino.search)
      expect(columnas()[i].matches('.activo')).toBe(true)
      expect(fichas().toSorted()).toEqual(porDefecto.toSorted())
      vistos.add(location.search)
      await comoElServidor()
      const servidor = await delServidor(location.pathname + location.search)
      expect($('#resultados .head').innerHTML).toBe($('#resultados .head', servidor).innerHTML)
    }
    expect(vistos.size).toBe(6)
  }
  $('#vistas a[href^="/brechas/"]').click()
  await hasta(() => location.pathname === '/brechas/')
})

test('al ordenar o cambiar de pestaña con el teclado, el foco sigue en el mismo enlace', async () => {
  for (const [grupo, i] of [
    ['#resultados .orden', 1],
    ['#vistas a', 1],
    ['#resultados .orden', 1],
  ] as const) {
    const enlace = () => document.querySelectorAll<HTMLAnchorElement>(grupo)[i]
    const pulsado = enlace()
    pulsado.focus()
    pulsado.click()
    await hasta(() => !pulsado.isConnected && document.activeElement === enlace())
  }
  expect(document.activeElement!.getAttribute('aria-label')).toBe(
    'Brechas, de más a menos. Cambiar orden',
  )
  $('#vistas a[href^="/brechas/"]').click()
  await hasta(() => location.pathname === '/brechas/')
})

test('sin resultados propone la empresa parecida', async () => {
  $('#limpiar').click()
  await hasta(() => location.pathname + location.search === '/brechas/')
  escribir($<HTMLInputElement>('#buscar'), 'senarecoom')
  const sugerencia = await hasta(() => document.querySelector('#empty .sugerencia a'))
  expect(sugerencia.getAttribute('href')).toBe('/empresa/senarecom/')
  expect(location.pathname + location.search).toBe('/brechas/?q=senarecoom')
})

test('en el móvil, al volver atrás con el cajón abierto las fichas marcan el filtro de la URL', async () => {
  const { happyDOM } = window as unknown as Window
  const { innerWidth, innerHeight } = window
  happyDOM.setViewport({ width: 390, height: 844 })
  try {
    $('#limpiar').click()
    $('#borrar').click()
    await hasta(() => location.pathname + location.search === '/brechas/')
    $('#filtrar').click()
    expect($('#filtros').classList.contains('abierto')).toBe(true)
    const fila = $('.chips[data-campo="year"]')
    const todos = $<HTMLButtonElement>('.chip[data-valor=""]', fila)
    const anio = $<HTMLButtonElement>('.chip:not([data-valor=""])', fila)
    anio.click()
    await hasta(() => location.pathname === `/brechas/${anio.dataset.valor}/`)
    expect(anio.getAttribute('aria-pressed')).toBe('true')

    history.back()
    await hasta(() => location.pathname === '/brechas/' && !$<HTMLSelectElement>('#year').value)
    expect(todos.getAttribute('aria-pressed')).toBe('true')
    expect(anio.getAttribute('aria-pressed')).toBe('false')
    await comoElServidor()

    // Y la ficha del año vuelve a filtrar.
    anio.click()
    await hasta(() => location.pathname === `/brechas/${anio.dataset.valor}/`)
  } finally {
    $('#cerrar-filtros').click()
    happyDOM.setViewport({ width: innerWidth, height: innerHeight })
  }
})
