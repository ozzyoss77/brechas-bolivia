interface Medio {
  /** Nombre del logo en public/medios/<id>.svg. */
  id: string
  nombre: string
  titular: string
  titularCa?: string
  url: string
  /** Tamaño del logo en píxeles. El alto se ajusta a ojo para que todos pesen lo mismo. */
  ancho: number
  alto: number
}

/** Menciones de la edición boliviana. La sección se muestra al añadir la primera. */
export const medios: Medio[] = []
