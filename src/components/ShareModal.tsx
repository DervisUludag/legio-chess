import { useEffect, useState } from "react";
import { cardBlob } from "../lib/shareCard";
import { Icon, IconBtn } from "./Icon";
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
  const canShareLink = typeof navigator.share === "function";
  const copy = () => navigator.clipboard?.writeText(link).then(() => setCopied(true)).catch(() => undefined);
  // One main action: the image and the playable link together; the link alone where files can't be shared.
  const share = () => {
    const data: ShareData = canShareFile && file ? { files: [file], title: battle.title, text: battle.title, url: link } : { title: battle.title, url: link };
    navigator.share(data).catch(() => undefined);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="share-title">
      <div className="modal__body">
        <div className="modal__head">
          <h2 id="share-title">Share this battle</h2>
          <IconBtn icon="close" onClick={onClose} className="ibtn--plain" />
        </div>
        {url ? <img className="card-preview" src={url} alt={`Share card: ${battle.title}`} /> : <p className="status">Drawing the card…</p>}
        {canShareLink ? (
          <button type="button" className="btn btn--primary" onClick={share} disabled={!blob && canShareFile}>
            <span>Share</span> <span aria-hidden="true">→</span>
          </button>
        ) : null}
        <IconBtn icon={copied ? "done" : "copy-link"} onClick={copy} className={canShareLink ? "" : "ibtn--main"}>
          {copied ? "Link copied" : "Copy link"}
        </IconBtn>
        {url ? (
          <details className="sheet">
            <summary>More ▾</summary>
            <a className="btn ibtn ibtn--text" href={url} download="legio-chess.png">
              <Icon id="save-image" />
              <span className="ibtn__text">Save the image</span>
            </a>
          </details>
        ) : null}
      </div>
    </div>
  );
}
