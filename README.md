# Brechas Bolivia 🇧🇴

Brechas Bolivia es un **fork independiente de [midudev/brechas.es](https://github.com/midudev/brechas.es)**, el registro ciudadano creado por [Miguel Ángel Durán (midudev)](https://github.com/midudev). Su objetivo es documentar incidentes de seguridad y posibles exposiciones de datos personales en Bolivia para que las personas afectadas puedan consultar las fuentes y saber cómo actuar.

El diseño, la huella y la arquitectura con Astro y Cloudflare Workers proceden de [brechas.es](https://brechas.es/). Las decisiones editoriales, los datos y los canales de contacto de la edición boliviana son responsabilidad de este fork.

## Estado del proyecto

La adaptación está en revisión local antes de su publicación. Por ahora, esta rama contiene el código de referencia de la edición española. El dominio previsto es `brechasbo.com`. Los datos de ejemplo y las instrucciones técnicas heredadas corresponden a España.

## Alcance de la adaptación

- Las fichas citan fuentes públicas y distinguen los hechos confirmados de las investigaciones en curso. Si falta evidencia para evaluar el riesgo, la ficha indica «Sin determinar».
- Las guías usan términos locales, como cédula de identidad y cuenta bancaria, y remiten a recursos de Bolivia.
- Las estadísticas y las descargas CSV y JSON describen las fichas del registro. Su cobertura es parcial y no permite estimar el total nacional de incidentes.
- La huella conserva el dibujo original con los colores de la bandera boliviana. La interfaz y el canal RSS están en castellano.

## Cómo colaborar

Para corregir una ficha o proponer un caso ya público, incluye la fuente, la fecha y el dato que permite verificar. Para cambios de código, explica cómo probarlos. Dirige las propuestas sobre Bolivia a [este fork](https://github.com/ozzyoss77/brechas-bolivia).

Todo lo que publiques en GitHub será visible. Evita compartir datos personales, archivos filtrados o mensajes confidenciales. Consulta la [política de seguridad](.github/SECURITY.md).

## Créditos y licencia

Gracias a midudev y a quienes contribuyen a [brechas.es](https://github.com/midudev/brechas.es). Esta adaptación parte de la [revisión `979c7c6`](https://github.com/midudev/brechas.es/tree/979c7c6914567f70b3fbb3fd6d0194fa8453d5f3) y conserva la [licencia MIT y el aviso de autoría originales](LICENSE).

Inter y Source Serif 4 se distribuyen bajo la [licencia OFL](src/fonts/OFL.txt). Los nombres y logotipos corresponden a sus titulares. Consulta las [atribuciones de los iconos](public/logos/LICENSE.md).
