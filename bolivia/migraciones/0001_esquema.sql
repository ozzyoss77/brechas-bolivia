-- Esquema de Brechas. Sin fichas de la muestra española.
CREATE TABLE empresas (
  id TEXT PRIMARY KEY CHECK (id <> '' AND id NOT GLOB '*[^a-z0-9]*'),
  nombre TEXT NOT NULL UNIQUE,
  sector TEXT NOT NULL
, ibex35 TEXT CHECK (ibex35 <> ''), gran_empresa INTEGER NOT NULL DEFAULT 0 CHECK (gran_empresa IN (0, 1)), publica TEXT CHECK (publica IN ('empresa', 'organismo')), participacion_publica TEXT CHECK (participacion_publica <> ''), privacidad TEXT) STRICT;

CREATE TABLE brechas (
  empresa TEXT NOT NULL REFERENCES empresas (id),
  fecha TEXT NOT NULL CHECK (fecha IS date(fecha)),
  riesgo TEXT NOT NULL CHECK (riesgo IN ('Muy alto', 'Alto', 'Medio', 'Bajo', 'Sin determinar')),
  resumen TEXT NOT NULL,
  titulo TEXT NOT NULL,
  hechos TEXT NOT NULL,
  datos TEXT NOT NULL,
  respuesta TEXT NOT NULL,
  consejo TEXT NOT NULL,
  -- Día de la última revisión editorial de la ficha.
  revision TEXT NOT NULL CHECK (revision IS date(revision) AND revision >= fecha), revisar TEXT CHECK (revisar IS NULL OR (revisar IS date(revisar) AND revisar > revision)), expuestos TEXT NOT NULL DEFAULT '', incidente TEXT, deteccion TEXT, aviso TEXT, origen TEXT REFERENCES origenes(id), proveedor_anonimo INTEGER NOT NULL DEFAULT 0, anadida TEXT CHECK (anadida GLOB '????-??-??T??:??:??Z'), destacados TEXT CHECK (destacados <> ''),
  PRIMARY KEY (empresa, fecha)
) STRICT;

CREATE INDEX brechas_por_fecha ON brechas (fecha DESC, empresa);

CREATE TABLE origenes (
  id TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  descripcion TEXT NOT NULL
) STRICT;

CREATE TABLE sanciones (
  empresa TEXT NOT NULL,
  fecha TEXT NOT NULL,
  autoridad TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('multa', 'infraccion', 'apercibimiento', 'resolucion')),
  importe INTEGER,
  pagado INTEGER,
  nota TEXT,
  expediente TEXT,
  url TEXT,
  PRIMARY KEY (empresa, fecha),
  FOREIGN KEY (empresa, fecha) REFERENCES brechas(empresa, fecha) ON UPDATE CASCADE ON DELETE CASCADE
) STRICT;

CREATE TABLE "fuentes" (
  empresa TEXT NOT NULL,
  fecha TEXT NOT NULL,
  orden INTEGER NOT NULL,
  titulo TEXT NOT NULL,
  url TEXT NOT NULL CHECK (url = '' OR url GLOB 'https://?*'),
  PRIMARY KEY (empresa, fecha, orden),
  FOREIGN KEY (empresa, fecha) REFERENCES brechas (empresa, fecha) ON UPDATE CASCADE ON DELETE CASCADE
) STRICT;

CREATE TABLE "certificaciones" (
  empresa TEXT NOT NULL,
  fecha TEXT NOT NULL,
  norma TEXT NOT NULL CHECK (norma IN ('ENS', 'ISO 27001')),
  categoria TEXT CHECK (categoria IN ('BÁSICA', 'MEDIA', 'ALTA')),
  titular TEXT CHECK (titular <> ''),
  desde TEXT NOT NULL CHECK (desde IS date(desde)),
  hasta TEXT CHECK (hasta IS NULL OR (hasta IS date(hasta) AND hasta > desde)),
  momento TEXT NOT NULL CHECK (momento IS date(momento) OR momento || '-01' IS date(momento || '-01')),
  hito TEXT NOT NULL CHECK (hito IN ('Ataque', 'Incidente', 'Se detectó', 'Se conoció')),
  cubre TEXT NOT NULL CHECK (cubre <> ''),
  incluia TEXT NOT NULL CHECK (incluia IN ('Sí', 'No consta', 'No lo menciona')),
  nota TEXT NOT NULL CHECK (nota <> ''),
  url TEXT NOT NULL CHECK (url GLOB 'https://?*'),
  PRIMARY KEY (empresa, fecha, norma),
  FOREIGN KEY (empresa, fecha) REFERENCES brechas (empresa, fecha) ON UPDATE CASCADE ON DELETE CASCADE,
  CHECK ((norma = 'ENS') = (categoria IS NOT NULL))
) STRICT;

CREATE TABLE traducciones (original TEXT PRIMARY KEY NOT NULL, ca TEXT NOT NULL CHECK(length(ca) > 0));

CREATE TRIGGER brechas_anadida AFTER INSERT ON brechas WHEN NEW.anadida IS NULL
BEGIN
  UPDATE brechas SET anadida = strftime('%Y-%m-%dT%H:%M:%SZ', 'now') WHERE rowid = NEW.rowid;
END;

CREATE TABLE cronologia (
  empresa TEXT NOT NULL,
  fecha TEXT NOT NULL,
  dia TEXT NOT NULL CHECK (dia IS date(dia)),
  texto TEXT NOT NULL CHECK (texto <> ''),
  url TEXT NOT NULL CHECK (url GLOB 'https://?*'),
  UNIQUE (empresa, fecha, dia, texto),
  FOREIGN KEY (empresa, fecha) REFERENCES brechas (empresa, fecha) ON UPDATE CASCADE ON DELETE CASCADE
) STRICT;
