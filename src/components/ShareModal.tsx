import { useEffect, useState } from "react";
import { cardBlob } from "../lib/shareCard";
import { Icon, IconBtn } from "./Icon";
import type { GameRecord } from "../lib/sim";
import { score } from "../lib/sim";
import { battleLink, type Battle } from "../state";
import { useOnline } from "../lib/net";

type Props = { battle: Battle; games: GameRecord[] | null; onClose: () => void };

export function ShareModal({ battle, games, onClose }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [copied, setCopied] = useState(false);
  // the card needs the network (fonts, the art): offline, or when it takes too long, say so instead of waiting
  // forever (Codex QA L11)
  const online = useOnline();
  const [failed, setFailed] = useState(false);
  const link = battleLink(battle);

  useEffect(() => {
    if (!online) return;
    let objectUrl: string | null = null;
    let done = false;
    const slow = setTimeout(() => !done && setFailed(true), 8000);
    cardBlob({
      title: battle.title,
      board: battle.board,
      nameA: battle.nameA,
      nameB: battle.nameB,
      score: games?.length ? score(games) : undefined,
      games: games?.length,
      link: link.replace(/^https?:\/\//, ""),
    })
      .then((b) => {
        done = true;
        objectUrl = URL.createObjectURL(b);
        setBlob(b);
        setUrl(objectUrl);
        setFailed(false);
      })
      .catch(() => setFailed(true));
    return () => {
      clearTimeout(slow);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [battle, games, link, online]);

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
        {url ? (
          <img className="card-preview" src={url} alt={`Share card: ${battle.title}`} />
        ) : !online ? (
          <p className="note-line" role="status">The share card needs an internet connection. You're offline: try again when you're back online.</p>
        ) : failed ? (
          <p className="note-line" role="status">The card couldn't be drawn just now (a slow connection?). The link below still works.</p>
        ) : (
          <p className="status">Drawing the card…</p>
        )}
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
