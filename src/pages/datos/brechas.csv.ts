import { brechas } from 'virtual:registro-estatico'

export const prerender = true
const campo = (valor: string) => '"' + valor.replace(/^(?=[=+@\-\t\r])/, "'").replaceAll('"', '""') + '"'
export const GET = () => {
  const filas = [
    ['Entidad', 'Sector', 'Fecha', 'Título', 'Riesgo', 'Alcance pendiente', 'Revisión', 'Fuentes'],
    ...brechas.map((b) => [
      b.nombre,
      b.sector,
      b.fecha,
      b.titulo,
      b.riesgo,
      b.revisar ? 'Sí' : 'No',
      b.revision,
      b.fuentes.map(([, url]) => url).join(' '),
    ]),
  ]
  return new Response(filas.map((fila) => fila.map(campo).join(',')).join('\r\n') + '\r\n', {
    headers: { 'Content-Type': 'text/csv; charset=utf-8' },
  })
}
