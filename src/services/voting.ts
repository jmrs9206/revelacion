// src/services/voting.ts
import { supabase } from "../lib/supabase";

const VOTE_KEY = "baby_reveal_vote_v1";

export interface VoteCounts {
  boy: number;
  girl: number;
}

/**
 * VotingService — 100% Supabase real-time, zero mocks.
 *
 * Supabase schema required:
 *
 *   -- Table: votes_summary (singleton row, id = 1)
 *   CREATE TABLE votes_summary (
 *     id         INTEGER PRIMARY KEY DEFAULT 1,
 *     boy_count  INTEGER NOT NULL DEFAULT 0,
 *     girl_count INTEGER NOT NULL DEFAULT 0,
 *     CHECK (id = 1)
 *   );
 *   INSERT INTO votes_summary (id, boy_count, girl_count) VALUES (1, 0, 0);
 *
 *   -- Table: votes (individual votes)
 *   CREATE TABLE votes (
 *     id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
 *     type       TEXT NOT NULL CHECK (type IN ('boy', 'girl')),
 *     created_at TIMESTAMPTZ DEFAULT now()
 *   );
 *
 *   -- Trigger: auto-update votes_summary on each insert
 *   CREATE OR REPLACE FUNCTION update_votes_summary()
 *   RETURNS TRIGGER AS $$
 *   BEGIN
 *     IF NEW.type = 'boy' THEN
 *       UPDATE votes_summary SET boy_count = boy_count + 1 WHERE id = 1;
 *     ELSIF NEW.type = 'girl' THEN
 *       UPDATE votes_summary SET girl_count = girl_count + 1 WHERE id = 1;
 *     END IF;
 *     RETURN NEW;
 *   END;
 *   $$ LANGUAGE plpgsql;
 *
 *   CREATE TRIGGER trg_update_summary
 *   AFTER INSERT ON votes
 *   FOR EACH ROW EXECUTE FUNCTION update_votes_summary();
 *
 *   -- RLS: Enable & allow anon read on votes_summary, anon insert on votes
 *   ALTER TABLE votes_summary ENABLE ROW LEVEL SECURITY;
 *   ALTER TABLE votes         ENABLE ROW LEVEL SECURITY;
 *
 *   CREATE POLICY "public read summary"
 *     ON votes_summary FOR SELECT TO anon USING (true);
 *
 *   CREATE POLICY "public insert vote"
 *     ON votes FOR INSERT TO anon WITH CHECK (true);
 *
 *   -- Realtime: enable for votes_summary
 *   ALTER PUBLICATION supabase_realtime ADD TABLE votes_summary;
 */
export const VotingService = {

  /** Obtiene los conteos reales desde Supabase */
  async getCounts(): Promise<VoteCounts> {
    if (!supabase) throw new Error("Supabase no configurado.");

    const { data, error } = await supabase
      .from("votes_summary")
      .select("boy_count, girl_count")
      .eq("id", 1)
      .single();

    if (error || !data) {
      console.error("[VotingService] getCounts error:", error?.message);
      throw new Error("No se pudo obtener los resultados de votación.");
    }

    return { boy: data.boy_count, girl: data.girl_count };
  },

  /** Inserta un voto real en la tabla `votes` */
  async submitVote(type: "boy" | "girl"): Promise<void> {
    if (!supabase) throw new Error("Supabase no configurado.");

    const { error } = await supabase
      .from("votes")
      .insert([{ type }]);

    if (error) {
      console.error("[VotingService] submitVote error:", error.message);
      throw new Error("No se pudo registrar el voto.");
    }

    // Persistir localmente para evitar votos dobles en la misma sesión
    localStorage.setItem(VOTE_KEY, type);
  },

  /** Suscripción en tiempo real al resumen de votos */
  subscribeToChanges(callback: (counts: VoteCounts) => void) {
    if (!supabase) return { unsubscribe: () => {} };

    const channel = supabase
      .channel("votes-summary-rt")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "votes_summary",
          filter: "id=eq.1",
        },
        (payload: any) => {
          callback({
            boy: payload.new.boy_count,
            girl: payload.new.girl_count,
          });
        }
      )
      .subscribe();

    return channel;
  },

  /** Verifica si el usuario ya votó en esta sesión/dispositivo */
  getUserVote(): "boy" | "girl" | null {
    return localStorage.getItem(VOTE_KEY) as "boy" | "girl" | null;
  },
};
