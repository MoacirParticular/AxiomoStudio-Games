// ─── Mini Gartic — Chat e Palpites ───────────────────────────────────────────
declare const firebase: any;

export interface ChatMessage {
  id?: string;
  playerId: string;
  playerName: string;
  text: string;
  isCorrect: boolean;
  isSystem: boolean;
  ts: number;
}

function db(): any {
  return (window as any).firebase.firestore();
}

export async function sendMessage(
  code: string,
  msg: Omit<ChatMessage, 'id'>
): Promise<void> {
  try {
    await db()
      .collection('gameRooms')
      .doc(code)
      .collection('messages')
      .add(msg);
  } catch (e) {
    console.error('[Chat] sendMessage error:', e);
  }
}

export async function sendSystemMessage(code: string, text: string): Promise<void> {
  return sendMessage(code, {
    playerId: 'system',
    playerName: 'Sistema',
    text,
    isCorrect: false,
    isSystem: true,
    ts: Date.now(),
  });
}

export function subscribeMessages(
  code: string,
  cb: (msgs: ChatMessage[]) => void
): () => void {
  return db()
    .collection('gameRooms')
    .doc(code)
    .collection('messages')
    .orderBy('ts', 'asc')
    .limitToLast(100)
    .onSnapshot((snap: any) => {
      const msgs: ChatMessage[] = snap.docs.map((d: any) => ({ id: d.id, ...d.data() }));
      cb(msgs);
    }, (err: any) => {
      console.error('[Chat] Firestore error:', err);
    });
}

/** Limpa mensagens ao iniciar novo round */
export async function clearMessages(code: string): Promise<void> {
  try {
    const snap = await db()
      .collection('gameRooms')
      .doc(code)
      .collection('messages')
      .get();
    const batch = db().batch();
    snap.docs.forEach((d: any) => batch.delete(d.ref));
    await batch.commit();
  } catch (_) { /* ignora */ }
}
