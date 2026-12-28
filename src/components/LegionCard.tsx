// Home's "Legion" card (Derviş, 27 Dec 2026), where All battles used to be: friends with presence and this week's
// friends board (top 3 + your line), or the first-friend step with your code, or a sign-in prompt. Fetched after
// Home has painted (a skeleton meanwhile), quietly hidden on an error. Usernames only; the only friend code shown
// is your own.
import { useEffect, useState, type ReactNode } from "react";
import { IconBtn } from "./Icon";
import { useCloud } from "../lib/cloud";
import { remember } from "../lib/online";
import { friendLink, getBoard, getFriends, invite, useSocial, type BoardRow, type FriendsData } from "../lib/social";

type Props = {
  onFriends: (board?: "global") => void;
  onAccount: () => void;
  onRoom: (code: string) => void;
};

export function LegionCard({ onFriends, onAccount, onRoom }: Props) {
  const cloud = useCloud();
  const social = useSocial();
  const named = cloud.status === "signed-in" && Boolean(cloud.profile?.username) && !cloud.profile?.needsTerms;
  const [data, setData] = useState<{ friends: FriendsData; rows: BoardRow[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const [msg, setMsg] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!named) return;
    let live = true;
    // after the first paint: Home's own content never waits for the social calls
    const t = setTimeout(() => {
      Promise.all([getFriends(), getBoard()])
        .then(([f, b]) => {
          if (!live) return;
          if (f.ok && b.ok) setData({ friends: f.data, rows: b.data.rows });
          else setFailed(true);
        })
        .catch(() => live && setFailed(true));
    }, 0);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [named, social.version]);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(""), 4000);
    return () => clearTimeout(t);
  }, [msg]);

  if (cloud.status === "off" || failed) return null;
  const shell = (body: ReactNode, go: ReactNode, busy = false) => (
    <section className={`legion-card${busy ? " legion-card--busy" : ""}`} aria-labelledby="legion-title" aria-busy={busy || undefined}>
      {body}
      {go}
      <p className="legion-card__msg" role="status" aria-live="polite">
        {msg}
      </p>
    </section>
  );

  const skeleton = () =>
    shell(
      <>
        <span className="orn-lab" id="legion-title">
          Friends
        </span>
        <div className="legion-skel" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <span className="sr-only">Loading your friends</span>
      </>,
      null,
      true,
    );
  // still finding out who is signed in: no flash of Sign in for a signed-in player
  if (!data && (cloud.status === "loading" || cloud.status === "signing-in" || (cloud.status === "signed-in" && !cloud.profile))) return skeleton();
  // signed out: one line and Sign in
  if (cloud.status !== "signed-in")
    return shell(
      <div className="legion-card__head">
        <span className="orn-lab" id="legion-title">
          Friends &amp; board
        </span>
        <span className="play-card__line">Play your friends and climb the weekly board.</span>
      </div>,
      <div className="featured__go">
        <button type="button" className="btn btn--primary" onClick={onAccount}>
          <span>Sign in</span> <span aria-hidden="true">→</span>
        </button>
        <IconBtn icon="drawer-friends" label="Friends" tip="Friends" onClick={() => onFriends()} />
      </div>,
    );
  // signed in without a username yet
  if (!named)
    return shell(
      <div className="legion-card__head">
        <span className="orn-lab" id="legion-title">
          Friends
        </span>
        <span className="play-card__line">Choose a username to add friends and join the weekly board.</span>
      </div>,
      <div className="featured__go featured__go--one">
        <button type="button" className="btn btn--primary" onClick={() => onFriends()}>
          <span>Choose a username</span> <span aria-hidden="true">→</span>
        </button>
      </div>,
    );
  // loading: a skeleton of the friends row and the board
  if (!data) return skeleton();

  const online = new Set(social.online);
  const me = data.friends.me;
  const friends = [...data.friends.friends].sort((a, b) => Number(online.has(b.code)) - Number(online.has(a.code)) || a.username.localeCompare(b.username));

  // no friends yet: your code, Copy my link, Share
  if (!friends.length) {
    const link = friendLink(me.code);
    return shell(
      <div className="legion-card__head">
        <span className="orn-lab" id="legion-title">
          Add your first friend
        </span>
        <span className="play-card__line">
          <span className="play-card__key">Your code</span> <b>{me.code}</b>
        </span>
        <span className="legion-card__pitch">Friends share a weekly board: XP, puzzles and online wins.</span>
      </div>,
      <div className="featured__go">
        <button
          type="button"
          className="btn btn--primary"
          onClick={async () => {
            await navigator.clipboard?.writeText(link).catch(() => undefined);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
        >
          <span>{copied ? "Link copied" : "Copy my link"}</span> <span aria-hidden="true">→</span>
        </button>
        {"share" in navigator ? (
          <IconBtn icon="share" label="Share my friend link" tip="Share" onClick={() => void navigator.share({ title: "Legio Chess", text: `Add me on Legio Chess: ${me.code}`, url: link }).catch(() => undefined)} />
        ) : (
          <IconBtn icon="drawer-friends" label="Friends" tip="Friends" onClick={() => onFriends()} />
        )}
      </div>,
    );
  }

  const top = data.rows.slice(0, 3);
  const myRank = data.rows.findIndex((r) => r.me);
  const myRow = myRank >= 0 ? data.rows[myRank] : null;
  return shell(
    <>
      <span className="orn-lab" id="legion-title">
        Friends
      </span>
      <ul className="legion-friends" aria-label="Friends, online first">
        {friends.slice(0, 4).map((f) => {
          const on = online.has(f.code);
          return (
            <li key={f.code}>
              <button
                type="button"
                className="legion-friend"
                aria-label={`${f.username}, ${on ? "online. Invite to a game" : "offline"}`}
                onClick={async () => {
                  if (!on) return setMsg(`${f.username} is offline. Send a game link from Play instead.`);
                  const r = await invite(f.code);
                  if (r.ok) {
                    remember(r.data.room, r.data.secret, r.data.seat);
                    onRoom(r.data.room);
                  } else setMsg(r.data.offline ? `${f.username} is offline.` : ((r.data as { error?: string }).error ?? "Couldn't send the invite."));
                }}
              >
                <span className={`dot${on ? " dot--on" : ""}`} aria-hidden="true" />
                <span className="legion-friend__name">{f.username}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <span className="orn-lab">This week</span>
      <ol className="legion-board" aria-label="This week among friends">
        {top.map((r, i) => (
          <li key={r.code} className={r.me ? "legion-board__me" : undefined}>
            <span className="legion-board__rank">#{i + 1}</span>
            <span className="legion-board__name">{r.me ? "You" : r.username}</span>
            <span className="legion-board__xp">{r.xp.toLocaleString("en-US")} XP</span>
          </li>
        ))}
      </ol>
      {myRow && myRank >= 3 ? (
        <p className="legion-board__you">
          <span className="play-card__key">You</span> #{myRank + 1} · {myRow.xp.toLocaleString("en-US")} XP
        </p>
      ) : null}
    </>,
    <div className="featured__go">
      <button type="button" className="btn btn--primary" onClick={() => onFriends()}>
        <span>Friends</span> <span aria-hidden="true">→</span>
      </button>
      <IconBtn icon="review-graph" label="Global board" tip="Global board" onClick={() => onFriends("global")} />
    </div>,
  );
}
