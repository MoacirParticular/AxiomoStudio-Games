// ─── Cliente IA — Desenhe Isso ───────────────────────────────────────────────
// Envia imagem base64 para o endpoint /games/recognize da axiomstudio-ia API.
// Throttle: no máximo 1 chamada a cada 10s para controlar custo.
// ─────────────────────────────────────────────────────────────────────────────

const IA_API_BASE = 'https://southamerica-east1-axiomstudio-ia.cloudfunctions.net/api';
const RECOGNIZE_URL = `${IA_API_BASE}/games/recognize`;

const MIN_INTERVAL_MS = 10_000; // mínimo 10s entre chamadas

export interface RecognitionResult {
  guess: string;
  matches: boolean;
  confidence: number;  // 0–100
  feedback: string;    // mensagem encorajadora em PT
}

let lastCallTime = 0;
let inFlight = false;

/**
 * Envia o desenho para a IA reconhecer.
 * Retorna null se o throttle ainda não liberou ou se já há chamada em andamento.
 *
 * @param imageBase64 - Base64 puro (sem o prefixo data:image/png;base64,)
 * @param targetWord  - Palavra-alvo em PT-BR (chave canônica)
 */
export async function recognizeDrawing(
  imageBase64: string,
  targetWord: string,
): Promise<RecognitionResult | null> {
  const now = Date.now();
  if (inFlight) return null;
  if (now - lastCallTime < MIN_INTERVAL_MS) return null;

  inFlight = true;
  lastCallTime = now;

  try {
    const res = await fetch(RECOGNIZE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64, targetWord }),
    });

    if (!res.ok) {
      console.warn('[AI] Erro na resposta:', res.status);
      return null;
    }

    const data = await res.json() as RecognitionResult;
    return data;
  } catch (err) {
    console.warn('[AI] Falha na chamada:', err);
    return null;
  } finally {
    inFlight = false;
  }
}

/** Reseta o throttle (ex: nova rodada). */
export function resetThrottle(): void {
  lastCallTime = 0;
  inFlight = false;
}

/** Retorna quantos ms faltam para a próxima chamada ser liberada. */
export function getThrottleMsRemaining(): number {
  const elapsed = Date.now() - lastCallTime;
  return Math.max(0, MIN_INTERVAL_MS - elapsed);
}
