import { useEffect, useState } from "react";
import { cardBlob } from "../lib/shareCard";
import type { GameRecord } from "../lib/sim";
import { score } from "../lib/sim";
import { battleLink, type Battle } from "../state";

type Props = { battle: Battle; games: GameRecord[] | null; onClose: () => void };

export function ShareModal({ battle, games, onClose }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [copied, setCopied] = useState(false);
  const link = battleLink(battle);

  useEffect(() => {
    let objectUrl: string | null = null;
    cardBlob({
      title: battle.title,
      board: battle.board,
      nameA: battle.nameA,
      nameB: battle.nameB,
      score: games?.length ? score(games) : undefined,
      games: games?.length,
      link: link.replace(/^https?:\/\//, ""),
    }).then((b) => {
      objectUrl = URL.createObjectURL(b);
      setBlob(b);
      setUrl(objectUrl);
    });
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [battle, games, link]);

  const file = blob ? new File([blob], "legio-chess.png", { type: "image/png" }) : null;
  const canShareFile = Boolean(file && navigator.canShare?.({ files: [file] }));

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Share card">
      <div className="modal__body">
        <h2>Share this battle</h2>
        {url ? <img className="card-preview" src={url} alt="Share card" /> : <p className="status">Drawing the card…</p>}
        <div className="actions">
          {canShareFile && file ? (
            <button type="button" className="btn btn--gold" onClick={() => navigator.share({ files: [file], title: battle.title, url: link }).catch(() => undefined)}>
              Share
            </button>
          ) : null}
          {url ? (
            <a className="btn" href={url} download="legio-chess.png">
              Download PNG
            </a>
          ) : null}
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => navigator.clipboard?.writeText(link).then(() => setCopied(true)).catch(() => undefined)}
          >
            {copied ? "Link copied" : "Copy link"}
          </button>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
