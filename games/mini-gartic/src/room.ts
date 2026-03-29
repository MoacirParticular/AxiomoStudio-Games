// ─── Mini Gartic — Gerenciamento de Salas (Firestore) ────────────────────────
declare const firebase: any;

export interface Player {
  id: string;
  name: string;
  score: number;
  connected: boolean;
  joinedAt: number;
}

export interface GameRoom {
  code: string;
  hostId: string;
  status: 'waiting' | 'playing' | 'roundEnd' | 'gameOver';
  players: Record<string, Player>;
  playerOrder: string[];
  drawerIndex: number;
  currentWord: string;
  roundEndTime: number;
  roundDuration: number;
  correctGuessers: string[];
  round: number;
  totalRounds: number;
  drawVersion: number;
  createdAt: number;
  lastActivity: number;
}

export interface Stroke {
  pts: Array<[number, number]>;
  c: string;
  s: number;
  e?: boolean;
}

export interface CanvasData {
  strokes: Stroke[];
  version: number;
  ts: number;
}

function db(): any {
  return (window as any).firebase.firestore();
}

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

export async function createRoom(playerId: string, playerName: string): Promise<string> {
  const now = Date.now();
  const player: Player = { id: playerId, name: playerName, score: 0, connected: true, joinedAt: now };

  // Tenta até 5x para garantir código único
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateCode();
    const ref = db().collection('gameRooms').doc(code);
    const snap = await ref.get();
    if (snap.exists) continue;

    const room: GameRoom = {
      code,
      hostId: playerId,
      status: 'waiting',
      players: { [playerId]: player },
      playerOrder: [playerId],
      drawerIndex: 0,
      currentWord: '',
      roundEndTime: 0,
      roundDuration: 60,
      correctGuessers: [],
      round: 0,
      totalRounds: 1,
      drawVersion: 0,
      createdAt: now,
      lastActivity: now,
    };
    await ref.set(room);
    return code;
  }
  throw new Error('Não foi possível gerar código de sala único');
}

export async function joinRoom(
  code: string,
  playerId: string,
  playerName: string
): Promise<{ room: GameRoom; error?: string }> {
  const ref = db().collection('gameRooms').doc(code.toUpperCase().trim());
  const snap = await ref.get();

  if (!snap.exists) return { room: null as any, error: 'Sala não encontrada' };

  const room = snap.data() as GameRoom;

  if (room.status !== 'waiting') {
    // Permite reconexão de jogador que já estava na sala
    if (!room.players[playerId]) {
      return { room: null as any, error: 'Partida já em andamento' };
    }
    // Reconecta
    await ref.update({
      [`players.${playerId}.connected`]: true,
      lastActivity: Date.now(),
    });
    return { room };
  }

  const playerCount = Object.keys(room.players).length;
  if (playerCount >= 8 && !room.players[playerId]) {
    return { room: null as any, error: 'Sala cheia (máximo 8 jogadores)' };
  }

  if (room.players[playerId]) {
    // Reconexão na fase de espera
    await ref.update({
      [`players.${playerId}.connected`]: true,
      lastActivity: Date.now(),
    });
    return { room };
  }

  const player: Player = {
    id: playerId,
    name: playerName,
    score: 0,
    connected: true,
    joinedAt: Date.now(),
  };

  await ref.update({
    [`players.${playerId}`]: player,
    playerOrder: firebase.firestore.FieldValue.arrayUnion(playerId),
    lastActivity: Date.now(),
  });

  return {
    room: {
      ...room,
      players: { ...room.players, [playerId]: player },
      playerOrder: [...room.playerOrder, playerId],
    },
  };
}

export async function markDisconnected(code: string, playerId: string): Promise<void> {
  try {
    await db()
      .collection('gameRooms')
      .doc(code)
      .update({ [`players.${playerId}.connected`]: false, lastActivity: Date.now() });
  } catch (_) {
    // Sala pode ter sido deletada — ignora
  }
}

export function subscribeRoom(code: string, cb: (room: GameRoom | null) => void): () => void {
  return db()
    .collection('gameRooms')
    .doc(code)
    .onSnapshot((snap: any) => {
      if (!snap.exists) { cb(null); return; }
      cb(snap.data() as GameRoom);
    }, (err: any) => {
      console.error('[Room] Firestore error:', err);
    });
}

export function subscribeCanvas(code: string, cb: (data: CanvasData | null) => void): () => void {
  return db()
    .collection('gameRooms')
    .doc(code)
    .collection('canvas')
    .doc('current')
    .onSnapshot((snap: any) => {
      if (!snap.exists) { cb(null); return; }
      cb(snap.data() as CanvasData);
    }, (err: any) => {
      console.error('[Canvas] Firestore error:', err);
    });
}

export async function pushCanvasStrokes(code: string, strokes: Stroke[], version: number): Promise<void> {
  try {
    await db()
      .collection('gameRooms')
      .doc(code)
      .collection('canvas')
      .doc('current')
      .set({ strokes, version, ts: Date.now() });
  } catch (_) { /* ignore */ }
}

export async function clearCanvas(code: string, version: number): Promise<void> {
  await db()
    .collection('gameRooms')
    .doc(code)
    .collection('canvas')
    .doc('current')
    .set({ strokes: [], version, ts: Date.now() });
}

// ─── Transições de jogo ───────────────────────────────────────────────────────

export async function startGame(code: string, hostId: string, firstWord: string): Promise<boolean> {
  const ref = db().collection('gameRooms').doc(code);
  try {
    let ok = false;
    await db().runTransaction(async (tx: any) => {
      const snap = await tx.get(ref);
      if (!snap.exists) return;
      const room = snap.data() as GameRoom;
      if (room.hostId !== hostId) return;
      if (room.status !== 'waiting') return;
      if (room.playerOrder.length < 2) return;

      const now = Date.now();
      tx.update(ref, {
        status: 'playing',
        totalRounds: room.playerOrder.length,
        round: 1,
        drawerIndex: 0,
        currentWord: firstWord,
        roundEndTime: now + room.roundDuration * 1000,
        correctGuessers: [],
        drawVersion: 1,
        lastActivity: now,
      });
      ok = true;
    });

    if (ok) {
      await clearCanvas(code, 1);
    }
    return ok;
  } catch (e) {
    console.error('[startGame] error:', e);
    return false;
  }
}

export async function endRound(code: string): Promise<void> {
  try {
    await db().runTransaction(async (tx: any) => {
      const ref = db().collection('gameRooms').doc(code);
      const snap = await tx.get(ref);
      if (!snap.exists) return;
      const room = snap.data() as GameRoom;
      if (room.status !== 'playing') return;
      tx.update(ref, { status: 'roundEnd', lastActivity: Date.now() });
    });
  } catch (_) { /* ignore */ }
}

export async function nextRound(code: string, word: string): Promise<void> {
  const ref = db().collection('gameRooms').doc(code);
  const snap = await ref.get();
  const room = snap.data() as GameRoom;
  const nextIndex = room.drawerIndex + 1;
  const now = Date.now();

  if (nextIndex >= room.totalRounds) {
    await ref.update({ status: 'gameOver', lastActivity: now });
    return;
  }

  const newVersion = room.drawVersion + 1;
  await ref.update({
    status: 'playing',
    round: room.round + 1,
    drawerIndex: nextIndex,
    currentWord: word,
    roundEndTime: now + room.roundDuration * 1000,
    correctGuessers: [],
    drawVersion: newVersion,
    lastActivity: now,
  });
  await clearCanvas(code, newVersion);
}

export async function addCorrectGuesser(
  code: string,
  playerId: string,
  guesserPoints: number,
  drawerPoints: number
): Promise<void> {
  const ref = db().collection('gameRooms').doc(code);
  await db().runTransaction(async (tx: any) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return;
    const room = snap.data() as GameRoom;
    if (room.correctGuessers.includes(playerId)) return;
    if (room.status !== 'playing') return;

    const drawerPlayerId = room.playerOrder[room.drawerIndex];
    const updates: Record<string, any> = {
      correctGuessers: firebase.firestore.FieldValue.arrayUnion(playerId),
      [`players.${playerId}.score`]: firebase.firestore.FieldValue.increment(guesserPoints),
    };
    if (drawerPlayerId !== playerId) {
      updates[`players.${drawerPlayerId}.score`] = firebase.firestore.FieldValue.increment(drawerPoints);
    }
    tx.update(ref, updates);
  });
}
