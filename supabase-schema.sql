-- ══════════════════════════════════════════════════════════════════
-- Baby Reveal — Schema Supabase
-- Ejecutar en: Supabase Dashboard → SQL Editor → New Query
-- ══════════════════════════════════════════════════════════════════

-- 1. Tabla individual de votos
CREATE TABLE IF NOT EXISTS votes (
  id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  type       TEXT NOT NULL CHECK (type IN ('boy', 'girl')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Tabla singleton de resumen (siempre tendrá solo la fila id=1)
CREATE TABLE IF NOT EXISTS votes_summary (
  id         INTEGER PRIMARY KEY DEFAULT 1,
  boy_count  INTEGER NOT NULL DEFAULT 0,
  girl_count INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT singleton CHECK (id = 1)
);

-- Insertar la fila inicial si no existe
INSERT INTO votes_summary (id, boy_count, girl_count)
VALUES (1, 0, 0)
ON CONFLICT (id) DO NOTHING;

-- 3. Función que actualiza el resumen al insertar un voto
CREATE OR REPLACE FUNCTION update_votes_summary()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.type = 'boy' THEN
    UPDATE votes_summary SET boy_count = boy_count + 1 WHERE id = 1;
  ELSIF NEW.type = 'girl' THEN
    UPDATE votes_summary SET girl_count = girl_count + 1 WHERE id = 1;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Trigger: dispara la función tras cada INSERT en votes
DROP TRIGGER IF EXISTS trg_update_summary ON votes;
CREATE TRIGGER trg_update_summary
  AFTER INSERT ON votes
  FOR EACH ROW
  EXECUTE FUNCTION update_votes_summary();

-- ──────────────────────────────────────────────────────────────────
-- 5. Row Level Security (RLS)
-- ──────────────────────────────────────────────────────────────────

ALTER TABLE votes         ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes_summary ENABLE ROW LEVEL SECURITY;

-- Anon puede leer el resumen
DROP POLICY IF EXISTS "anon read summary" ON votes_summary;
CREATE POLICY "anon read summary"
  ON votes_summary FOR SELECT TO anon USING (true);

-- Anon puede insertar votos (sin leer los de otros)
DROP POLICY IF EXISTS "anon insert vote" ON votes;
CREATE POLICY "anon insert vote"
  ON votes FOR INSERT TO anon WITH CHECK (true);

-- ──────────────────────────────────────────────────────────────────
-- 6. Realtime — habilitar para votes_summary (actualizaciones en vivo)
-- ──────────────────────────────────────────────────────────────────
-- En el Dashboard ve a: Database → Replication → supabase_realtime
-- y activa la tabla votes_summary.
-- O ejecuta:
ALTER PUBLICATION supabase_realtime ADD TABLE votes_summary;
