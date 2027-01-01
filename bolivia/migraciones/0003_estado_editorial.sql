-- La investigación de la redacción es independiente del riesgo y del alcance.
ALTER TABLE brechas ADD COLUMN investigacion INTEGER NOT NULL DEFAULT 0
  CHECK (investigacion IN (0, 1) AND (investigacion = 0 OR revisar IS NOT NULL));
