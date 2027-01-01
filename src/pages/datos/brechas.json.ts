import { estadoInvestigacion } from '../../data/registro'
import { brechas } from 'virtual:registro-estatico'

export const prerender = true
export const GET = () =>
  Response.json(
    brechas.map((b) => ({
      empresa: b.empresa,
      nombre: b.nombre,
      sector: b.sector,
      fecha: b.fecha,
      titulo: b.titulo,
      riesgo: b.riesgo,
      ...(b.investigacion ? { estadoEditorial: estadoInvestigacion, revisar: b.revisar } : {}),
      alcancePendiente: !!b.revisar,
      hechos: b.hechos,
      datos: b.datos,
      respuesta: b.respuesta,
      consejo: b.consejo,
      revision: b.revision,
      fuentes: b.fuentes,
    })),
  )
