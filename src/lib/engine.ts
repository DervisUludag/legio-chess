// Stockfish 19 (lite NNUE, single-threaded WASM) in a Web Worker, spoken to over UCI.
// The engine is a separate program from the app: the UI only sends and receives UCI text.

const ENGINE_URL = "/engine/stockfish-19-lite-single.js";

export type SearchLimit = { nodes?: number; movetime?: number; depth?: number; skill?: number };

export class Engine {
  private worker: Worker;
  private listeners = new Set<(line: string) => void>();
  private queue: Promise<unknown> = Promise.resolve();
  private ready: Promise<void>;
  private skill: number | undefined;
  dead = false;

  constructor() {
    this.worker = new Worker(ENGINE_URL);
    this.worker.onmessage = (e: MessageEvent) => {
      const text = String(e.data);
      for (const line of text.split("\n")) for (const l of this.listeners) l(line);
    };
    this.worker.onerror = () => {
      this.dead = true;
    };
    this.ready = this.init();
  }

  private send(cmd: string) {
    this.worker.postMessage(cmd);
  }

  private waitFor(match: (line: string) => boolean, timeoutMs = 60000): Promise<string> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.listeners.delete(on);
        reject(new Error("engine timeout"));
      }, timeoutMs);
      const on = (line: string) => {
        if (!match(line)) return;
        clearTimeout(timer);
        this.listeners.delete(on);
        resolve(line);
      };
      this.listeners.add(on);
    });
  }

  private async init() {
    this.send("uci");
    await this.waitFor((l) => l.startsWith("uciok"));
    this.send("setoption name Hash value 16");
    this.send("isready");
    await this.waitFor((l) => l.startsWith("readyok"));
  }

  /** Runs calls one after another, never interleaved. */
  private serial<T>(job: () => Promise<T>): Promise<T> {
    const next = this.queue.then(job, job);
    this.queue = next.catch(() => undefined);
    return next;
  }

  newGame(): Promise<void> {
    return this.serial(async () => {
      await this.ready;
      this.send("ucinewgame");
      this.send("isready");
      await this.waitFor((l) => l.startsWith("readyok"));
    });
  }

  /** Best move in UCI notation (e.g. "e2e4", "e7e8q"), or null when there is none. */
  async bestMove(startFen: string, moves: string[], limit: SearchLimit): Promise<string | null> {
    return (await this.search(startFen, moves, limit)).move;
  }

  /**
   * Best move plus the engine's last score for the side to move
   * (centipawns; a mate is ±100000). Used for the "who was ahead" graph.
   */
  search(startFen: string, moves: string[], limit: SearchLimit): Promise<{ move: string | null; cp: number }> {
    return this.serial(async () => {
      await this.ready;
      const skill = limit.skill ?? 20;
      if (skill !== this.skill) {
        this.send(`setoption name Skill Level value ${skill}`);
        this.skill = skill;
      }
      let cp = 0;
      const onInfo = (l: string) => {
        // below Skill Level 20 Stockfish searches several lines (multipv); the score is the best line's
        if (/ multipv (?!1 )\d+/.test(l)) return;
        const m = l.match(/score (cp|mate) (-?\d+)/);
        if (m) cp = m[1] === "mate" ? Math.sign(Number(m[2]) || -1) * 100000 : Number(m[2]);
      };
      this.listeners.add(onInfo);
      this.send(`position fen ${startFen}${moves.length ? ` moves ${moves.join(" ")}` : ""}`);
      this.send(limit.depth ? `go depth ${limit.depth}` : limit.nodes ? `go nodes ${limit.nodes}` : `go movetime ${limit.movetime ?? 300}`);
      try {
        const line = await this.waitFor((l) => l.startsWith("bestmove"));
        const move = line.split(" ")[1];
        return { move: !move || move === "(none)" ? null : move, cp };
      } finally {
        this.listeners.delete(onInfo);
      }
    });
  }

  /** Full-strength search: best move plus score for the side to move (centipawns; mate as ±100000). */
  analyse(startFen: string, moves: string[], movetime = 600): Promise<{ best: string | null; cp: number }> {
    return this.serial(async () => {
      await this.ready;
      if (this.skill !== 20) {
        this.send("setoption name Skill Level value 20");
        this.skill = 20;
      }
      let cp = 0;
      const onInfo = (l: string) => {
        const m = l.match(/score (cp|mate) (-?\d+)/);
        if (m) cp = m[1] === "mate" ? Math.sign(Number(m[2])) * 100000 : Number(m[2]);
      };
      this.listeners.add(onInfo);
      this.send(`position fen ${startFen}${moves.length ? ` moves ${moves.join(" ")}` : ""}`);
      this.send(`go movetime ${movetime}`);
      const line = await this.waitFor((l) => l.startsWith("bestmove"));
      this.listeners.delete(onInfo);
      const move = line.split(" ")[1];
      return { best: !move || move === "(none)" ? null : move, cp };
    });
  }

  stop() {
    this.send("stop");
  }

  terminate() {
    this.dead = true;
    this.worker.terminate();
  }
}

/**
 * Strength levels 1-10 for "play vs engine", mapped to Stockfish's Skill Level (0-20) and time per move.
 * The labels are a rough guide, not measured ratings.
 */
export const LEVELS = [
  { level: 1, label: "Beginner", skill: 0, movetime: 50 },
  { level: 2, label: "Novice", skill: 2, movetime: 80 },
  { level: 3, label: "Casual", skill: 4, movetime: 100 },
  { level: 4, label: "Improving", skill: 6, movetime: 150 },
  { level: 5, label: "Club", skill: 8, movetime: 200 },
  { level: 6, label: "Strong club", skill: 10, movetime: 300 },
  { level: 7, label: "Expert", skill: 12, movetime: 400 },
  { level: 8, label: "Very strong", skill: 15, movetime: 600 },
  { level: 9, label: "Near max", skill: 18, movetime: 900 },
  { level: 10, label: "Full strength", skill: 20, movetime: 1500 },
] as const;

/** Search budget per move for simulations (both sides at full strength). */
export const DEPTHS = [8, 12, 16, 20, 22] as const;

/** Delay between shown moves when watching a battle (ms). Independent of the engine's thinking. */
export const WATCH_SPEEDS = [250, 500, 1000, 2000] as const;

export const SIM_SPEEDS = [
  { id: "fast", label: "Fast", nodes: 8000 },
  { id: "normal", label: "Normal", nodes: 30000 },
  { id: "deep", label: "Deep", nodes: 120000 },
] as const;
