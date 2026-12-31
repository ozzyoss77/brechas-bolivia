import { beforeAll, expect, test } from 'bun:test'
import type { Window } from 'happy-dom'
import { $, abrir, delServidor } from './navegador'

beforeAll(() => abrir('/criterios/'))

test('el pie enlaza a Brechas España con su bandera entre los registros de otros países', () => {
  const lista = $('footer ul[aria-labelledby="hermanos"]')
  const enlace = $('a[href="https://brechas.es/"]', lista)
  expect(enlace.textContent).toContain('Brechas España')
  expect(enlace.closest('li')?.querySelector('svg.bandera path')).toBeTruthy()
})

test('el pie acredita el original y explica el uso de cookies en la edición boliviana', () => {
  const pie = $('footer .credito')
  expect($('a[href="https://github.com/midudev/brechas.es"]', pie).textContent).toBe('midudev')
  expect(pie.textContent).toContain('sin patrocinadores ni cookies de seguimiento')
  expect($('a[href="/criterios/#cookies"]', pie).textContent).toBe('cookies de seguridad')
  expect($('#cookies').textContent).toBe('Cookies')
})

test('el menú se cierra al girar una tableta y al salir de la página', () => {
  const { happyDOM } = window as unknown as Window
  const { innerWidth, innerHeight } = window
  let cerrado = 0
  // happy-dom no tiene popover
  $('#menu').hidePopover = () => void cerrado++
  try {
    happyDOM.setViewport({ width: 820, height: 1180 })
    expect(cerrado).toBe(0)
    happyDOM.setViewport({ width: 1180, height: 820 })
    expect(cerrado).toBe(1)
    window.dispatchEvent(new Event('pagehide'))
    expect(cerrado).toBe(2)
  } finally {
    happyDOM.setViewport({ width: innerWidth, height: innerHeight })
  }
})

test('la ficha de una institución marca Instituciones en el menú', async () => {
  const marcada = async (id: string) =>
    $('#menu a[aria-current]', await delServidor(`/empresa/${id}/`)).getAttribute('href')
  expect(await marcada('agetic')).toBe('/instituciones/')
  expect(await marcada('viva')).toBe('/empresas/')
})
