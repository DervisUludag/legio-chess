import { useEffect, useRef, useState } from "react";
import { AdSlot } from "./components/AdSlot";
import { Drawer } from "./components/Drawer";
import { PlayCard } from "./components/PlayCard";
import { UpdateToast } from "./components/UpdateToast";
import { TopBar } from "./components/TopBar";
import { useDesktop } from "./lib/desktop";
import { LegionCard } from "./components/LegionCard";
import { Friends } from "./components/Friends";
import { Icon } from "./components/Icon";
import type { IconId } from "./lib/icons";
import { InviteModal } from "./components/InviteModal";
import { GoogleSwitch } from "./components/GoogleButton";
import { IconGuide } from "./components/IconGuide";
import { Builder } from "./components/Builder";
import { Home } from "./components/Home";
import { Learn } from "./components/Learn";
import { LEARN_SECS, savedSec, type LearnSec } from "./lib/learnSec";
import { Online } from "./components/Online";
import { RankUp } from "./components/Rank";
import { Play } from "./components/Play";
import { Settings } from "./components/Settings";
import { ShareModal } from "./components/ShareModal";
import { Simulate, type SpeedId } from "./components/Simulate";
import { saveLevel } from "./components/Ui";
import { PRESETS } from "./lib/battles";
import { useCloud } from "./lib/cloud";
import { presence } from "./lib/social";
import type { GameRecord } from "./lib/sim";
import { battleFromPreset, readUrl, writeUrl, type Battle, type View } from "./state";
import { clearGame, gameInProgress, loadGame } from "./lib/playGame";
import { XpGuide } from "./components/XpGuide";
import { DailyGameView, DailyIncoming, OfflineStrip, PushSheet, SocialToast } from "./components/Daily";
import { clearDaily, refreshDaily, useDaily, yourMoveText } from "./lib/daily";
import { XpToast } from "./components/XpToast";
import { NAV_EVENT } from "./lib/nav";

type Tab = View | "learn";
// count/speed set: a quick start (a short's link, Home's Today's battle: 2 fast games); unset: the saved fight settings
// battle: the armies of this run (fixed when it starts, so editing the armies meanwhile never changes a running fight)
type SimRun = { key: number; autostart: boolean; count?: number; speed?: SpeedId; guess: "A" | "B" | null; battle: Battle };

export default function App() {
  const [initial] = useState(readUrl);
  const [battle, setBattle] = useState<Battle>(initial.battle ?? battleFromPreset(PRESETS[0]));
  // ?view=puzzles (old links) opens Learn › Puzzles; ?view=learn&sec=march|puzzles|lessons opens that section
  const [tab, setTab] = useState<Tab>((initial.view as string) === "puzzles" ? "learn" : initial.view);
  const [learnSec, setLearnSec] = useState<LearnSec>(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("view") === "puzzles") return "puzzles";
    const s = q.get("sec") as LearnSec | null;
    return s && LEARN_SECS.includes(s) ? s : savedSec();
  });
  const [prevTab, setPrevTab] = useState<Tab>("home");
  const [share, setShare] = useState<GameRecord[] | null | undefined>(undefined);
  // the armies the share card shows: the fight's own (from its result) or the editor's
  const [shareBattle, setShareBattle] = useState<Battle | null>(null);
  // A short's link (?battle=<slug>&watch=1) starts 2 fast games at once, with no pick and no setup.
  const [sim, setSim] = useState<SimRun>(() =>
    initial.watch
      ? { key: 1, autostart: true, count: 2, speed: "fast", guess: null, battle }
      : { key: 0, autostart: false, guess: null, battle },
  );
  // The fight screen stays mounted (hidden) once opened, so a running fight goes on and its result is still
  // there after visiting another tab; the Battle tab returns to whichever of the editor / fight was shown last.
  const [simMounted, setSimMounted] = useState(initial.view === "sim" || Boolean(initial.watch));
  const [battleView, setBattleView] = useState<"build" | "sim">(initial.view === "sim" ? "sim" : "build");
  // Play resumes the saved game unless a new one was asked for (and confirmed when a game was going on)
  const [playResume, setPlayResume] = useState(true);
  const [askNew, setAskNew] = useState<{ from: "standard" | "battle"; mode?: "online" | "engine" | "friend" } | null>(null);
  /** Home's Play now: the new game starts at once with the current settings. */
  const [playAuto, setPlayAuto] = useState(false);
  const [notice, setNotice] = useState(initial.notice ?? (initial.notFound ? "That battle link is not known. Here is today's battle." : ""));
  const [drawer, setDrawer] = useState(false);
  const [settingsAt, setSettingsAt] = useState<string | null>(initial.signin ? "account" : null);
  // Play starts from the standard position unless the player asked for an army in Play ("Play this army", or a
  // ?fen=…&view=play link). The army in the editor (also in the address bar while editing) is the Battle's own:
  // it used to leak into Play vs the computer (and kept the ladder still), Derviş 28 Dec 2026.
  const [playFrom, setPlayFrom] = useState<"standard" | "battle">(initial.battle && initial.view === "play" && initial.army ? "battle" : "standard");
  const [playKey, setPlayKey] = useState(0);
  // A fresh key on every open, so Learn starts on the map and Puzzles on today's puzzle.
  const [viewKey, setViewKey] = useState(0);
  const [room, setRoom] = useState<string | null>(initial.room ?? null);
  const [dailyId, setDailyId] = useState<string | null>(initial.game ?? null);
  const cloud = useCloud();
  const desktop = useDesktop();
  // the Daily "your move" count: the badge on the Menu tab and on the Friends tile
  const yourMove = useDaily().data?.yourMove ?? 0;
  // Phones: the Menu sheet is one history entry, so Back closes it and stays on the screen (design pack 1).
  // skipPop: our own history.back() when the sheet closes by ✕, the scrim, Escape or the Menu tab.
  const drawerRef = useRef(false);
  const tabRef = useRef<Tab>(tab);
  useEffect(() => {
    drawerRef.current = drawer;
    tabRef.current = tab;
  }, [drawer, tab]);
  const skipPop = useRef(false);
  const openMenu = () => {
    if (!desktop && !(history.state as { legioMenu?: number } | null)?.legioMenu) history.pushState({ legioMenu: 1 }, "", location.href);
    setDrawer(true);
  };
  const closeMenu = () => {
    setDrawer(false);
    if ((history.state as { legioMenu?: number } | null)?.legioMenu) {
      skipPop.current = true;
      history.back();
    }
  };
  // presence (the green dot) and invites: signed in, terms ticked, a username chosen
  const social = cloud.status === "signed-in" && Boolean(cloud.profile?.username) && !cloud.profile?.needsTerms;
  useEffect(() => presence(social), [social]);
  // Daily games: the list once signed in (Home's badge), cleared on sign-out
  useEffect(() => {
    if (social) void refreshDaily();
    else clearDaily();
  }, [social]);
  const openDaily = (id: string) => {
    setDailyId(id);
    setDrawer(false);
    go("daily");
  };
  const openDailyList = () => {
    sessionStorage.setItem("legio.friendsAt", "daily");
    go("friends");
  };
  const openRoom = (code: string) => {
    setRoom(code);
    go("online");
  };
  /** Learn, fresh (its map, today's puzzle, the lesson list): in a given section, or the last one used. */
  const openLearn = (sec: LearnSec = savedSec()) => {
    setLearnSec(sec);
    setViewKey((k) => k + 1);
    setDrawer(false);
    go("learn");
  };

  // the address bar follows the screen and the armies (every edit in the editor); only a new screen starts at the
  // top. (Scrolling to the top on every army change made each edit in the editor jump the page: Derviş, iPhone.)
  const lastTab = useRef(tab);
  const fromPop = useRef(false);
  useEffect(() => {
    const push = lastTab.current !== tab && !fromPop.current;
    lastTab.current = tab;
    fromPop.current = false;
    writeUrl(tab === "sim" ? sim.battle : battle, tab as View, room ?? undefined, dailyId ?? undefined, learnSec, push, playFrom === "battle");
  }, [battle, sim.battle, tab, room, dailyId, learnSec, playFrom]);
  // Back / Forward: show the screen the address now names
  useEffect(() => {
    const on = () => {
      // our own step back over the Menu sheet's entry, or Back while the sheet is open: close it, stay here
      if (skipPop.current || drawerRef.current) {
        skipPop.current = false;
        setDrawer(false);
        return;
      }
      const u = readUrl();
      if (u.battle) setBattle(u.battle);
      if (u.room) setRoom(u.room);
      if (u.game) setDailyId(u.game);
      const q = new URLSearchParams(location.search);
      const sec = q.get("sec") as LearnSec | null;
      if (sec && LEARN_SECS.includes(sec)) setLearnSec(sec);
      setDrawer(false);
      const next = (u.view as string) === "puzzles" ? "learn" : (u.view as Tab);
      // only a new screen goes through the address effect (a same-screen step would leave fromPop set)
      if (next !== tabRef.current) fromPop.current = true;
      setTab(next);
    };
    window.addEventListener("popstate", on);
    return () => window.removeEventListener("popstate", on);
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab, room, dailyId]);

  const go = (t: Tab) => {
    setPrevTab(tab);
    setTab(t);
    if (t === "build" || t === "sim") setBattleView(t);
  };
  const runSim = (b: Battle, autostart: boolean, guess: "A" | "B" | null = null, quick = false) => {
    setSim((s) => ({ key: s.key + 1, autostart, guess, battle: b, ...(quick ? { count: 2, speed: "fast" as const } : {}) }));
    setSimMounted(true);
    go("sim");
  };
  /** The Play tab: back to the game in progress (an open online room first), else Play's setup. */
  const resumePlay = () => {
    if (room) return go("online");
    // no game to come back to: a fresh Play is normal chess (an army is only played when asked for)
    if (!loadGame() && playFrom === "battle") {
      setPlayFrom("standard");
      setPlayKey((k) => k + 1);
    }
    setPlayAuto(false);
    setPlayResume(true);
    go("play");
  };
  /** A new game on purpose ("Play it yourself", a friend's link game, New game after an online game). */
  const newPlay = (from: "standard" | "battle", mode?: "online" | "engine" | "friend") => {
    if (gameInProgress()) return setAskNew({ from, mode });
    startNewPlay(from, mode);
  };
  const startNewPlay = (from: "standard" | "battle", mode?: "online" | "engine" | "friend", auto = false) => {
    setAskNew(null);
    setPlayAuto(auto);
    clearGame();
    if (mode) localStorage.setItem("legio.playMode", mode);
    setPlayFrom(from);
    setPlayResume(false);
    setPlayKey((k) => k + 1);
    go("play");
  };
  // a new game is started once: when Play opens again (back from Settings, the drawer, another tab), it resumes the
  // saved game instead of starting over (Codex QA L01: Menu › Settings › Done lost the game)
  useEffect(() => {
    if (tab !== "play") return;
    const t = setTimeout(() => {
      setPlayResume(true);
      setPlayAuto(false);
    }, 0);
    return () => clearTimeout(t);
  }, [tab, playKey]);
  const openPlay = (from: "standard" | "battle", level?: number) => {
    if (level) saveLevel(level);
    newPlay(from);
  };

  const nav: { id: "home" | "build" | "play" | "learn"; label: string; icon: IconId }[] = [
    { id: "home", label: "Home", icon: "tab-home" },
    { id: "build", label: "Battle", icon: "tab-battle" },
    { id: "play", label: "Play", icon: "tab-play" },
    { id: "learn", label: "Learn", icon: "tab-learn" },
  ];
  const tabOn = (id: (typeof nav)[number]["id"]) => tab === id || (id === "build" && tab === "sim") || (id === "play" && tab === "online");
  const openTab = (id: (typeof nav)[number]["id"]) => {
    setDrawer(false);
    if (id === "play") resumePlay();
    else if (id === "learn") openLearn();
    else if (id === "build") go(battleView);
    else go(id);
  };
  const openSettings = (section: string | null = null) => {
    setSettingsAt(section);
    setDrawer(false);
    go("about");
  };

  // the rank sheet and Settings open the XP guide through lib/nav.ts
  useEffect(() => {
    const on = (e: Event) => {
      setDrawer(false);
      const v = (e as CustomEvent<string>).detail;
      if (v === "friends") {
        setRoom(null);
        go("friends");
      } else if (v === "lesson-enpassant") {
        sessionStorage.setItem("legio.lessonNote", "enpassant");
        openLearn("lessons");
      } else go("xp");
    };
    window.addEventListener(NAV_EVENT, on);
    return () => window.removeEventListener(NAV_EVENT, on);
  });
  const openIcons = () => {
    setDrawer(false);
    go("icons");
  };

  return (
    <div className={`app${desktop ? " app--desk" : ""}`}>
      <OfflineStrip />
      {desktop ? (
        <TopBar nav={nav} isOn={tabOn} onTab={openTab} drawerOpen={drawer} onMenu={() => setDrawer(true)} onAccount={() => openSettings("account")} />
      ) : null}
      {notice ? (
        <p className="notice" role="status">
          {notice}{" "}
          <button type="button" className="link link--inline" onClick={() => setNotice("")}>
            OK
          </button>
        </p>
      ) : null}
      <main>
        {tab === "home" && (
          <Home
            onWatch={(p, guess) => {
              const b = battleFromPreset(p);
              setBattle(b);
              runSim(b, true, guess, true);
            }}
            onEdit={(p) => {
              setBattle(battleFromPreset(p));
              go("build");
            }}
            onLearn={(sec) => openLearn(sec)}
            social={
              <LegionCard
                onFriends={(board) => {
                  if (board) sessionStorage.setItem("legio.boardScope", board);
                  go("friends");
                }}
                onAccount={() => openSettings("account")}
                onRoom={openRoom}
                onDaily={openDaily}
                onDailyList={openDailyList}
                onLinkGame={() => newPlay("standard", "online")}
              />
            }
            play={<PlayCard room={room} onContinue={resumePlay} onPlayNow={() => startNewPlay("standard", "engine", true)} onSettings={() => newPlay("standard", "engine")} onFriend={() => newPlay("standard", "friend")} />}
          />
        )}
        {tab === "build" && (
          <Builder
            battle={battle}
            setBattle={setBattle}
            onPlay={() => openPlay("battle")}
            onRun={() => runSim(battle, true)}
            onWatch={(p) => {
              const b = battleFromPreset(p);
              setBattle(b);
              runSim(b, true, null, true);
            }}
            onShare={() => {
              setShareBattle(battle);
              setShare(null);
            }}
            onIcons={openIcons}
          />
        )}
        {tab === "play" && (
          <Play
            key={`${playFrom}-${playKey}`}
            battle={battle}
            startFrom={playFrom}
            resume={playResume}
            autostart={playAuto}
            onFriends={() => go("friends")}
            onCustom={() => go("build")}
            onBack={() => go("build")}
            onOnline={(code) => {
              setRoom(code);
              go("online");
            }}
            onIcons={openIcons}
          />
        )}
        {tab === "sim" || simMounted ? (
          <div hidden={tab !== "sim"}>
          <Simulate
            key={sim.key}
            battle={sim.battle}
            visible={tab === "sim"}
            guess={sim.guess}
            autostart={sim.autostart}
            initialCount={sim.count}
            initialSpeed={sim.speed}
            onEdit={() => go("build")}
            onShare={(g) => {
              setShareBattle(sim.battle);
              setShare(g);
            }}
          />
          </div>
        ) : null}
        {tab === "friends" && (
          <Friends
            initialCode={initial.friend}
            onAccount={() => openSettings("account")}
            onRoom={openRoom}
            onLinkGame={() => {
              // an offline friend: the existing share-link flow (Play › A friend online)
              newPlay("standard", "online");
            }}
            onDaily={openDaily}
            onBot={() => startNewPlay("standard", "engine")}
            onPuzzles={() => openLearn("puzzles")}
          />
        )}
        {tab === "daily" && dailyId ? <DailyGameView key={dailyId} id={dailyId} onBack={openDailyList} /> : null}
        {tab === "learn" && <Learn key={viewKey} section={learnSec} onSection={setLearnSec} />}
        {tab === "online" && room ? (
          <Online
            key={room}
            code={room}
            onRoom={(c) => setRoom(c)}
            onNewGame={() => {
              setRoom(null);
              openPlay("standard");
            }}
          />
        ) : null}
        {tab === "about" && (
          <Settings key={settingsAt ?? "top"} section={settingsAt} onBack={() => setTab(prevTab === "about" || prevTab === "icons" ? "home" : prevTab)} onIcons={openIcons} />
        )}
        {tab === "icons" && <IconGuide onBack={() => setTab(prevTab === "icons" ? "about" : prevTab)} />}
        {tab === "xp" && <XpGuide onBack={() => setTab(prevTab === "xp" ? "home" : prevTab)} />}
      </main>

      <AdSlot />
      {desktop ? null : (
      <nav className="tabbar" aria-label="Main">
        {nav.map((n) => {
          // the sheet open: Menu is the lit tab (the page under it keeps aria-current)
          const on = tabOn(n.id) && !drawer;
          return (
            <button
              key={n.id}
              type="button"
              className={`tabbar__item${on ? " tabbar__item--on" : ""}`}
              aria-current={tabOn(n.id) ? "page" : undefined}
              onClick={() => openTab(n.id)}
            >
              {/* the label names the button; the icon is decoration (gold on the active enamel plate when metal is on) */}
              <Icon id={n.icon} gold={on} className="tabbar__ico" />
              <b>{n.label}</b>
            </button>
          );
        })}
        <button
          type="button"
          className={`tabbar__item menu-btn${drawer ? " tabbar__item--on" : ""}`}
          onClick={() => (drawer ? closeMenu() : openMenu())}
          aria-label={yourMove ? `Menu, ${yourMoveText(yourMove)}` : "Menu"}
          aria-expanded={drawer}
          aria-controls="drawer"
        >
          <Icon id="menu" gold={drawer} className="tabbar__ico" />
          <b>Menu</b>
          {yourMove ? (
            <span className="tab-badge" aria-hidden="true">
              {yourMove > 9 ? "9+" : yourMove}
            </span>
          ) : null}
        </button>
      </nav>
      )}

      <Drawer
        open={drawer}
        current={tab === "sim" ? "build" : tab === "online" ? "play" : tab}
        learnSec={learnSec}
        sheet={!desktop}
        yourMove={yourMove}
        onClose={closeMenu}
        onNav={(t) => {
          setDrawer(false);
          if (t === "play") resumePlay();
          else if (t === "build") go(battleView);
          else if (t === "learn") openLearn();
          else if (t === "march") openLearn("march");
          else if (t === "puzzles") openLearn("puzzles");
          else go(t);
        }}
        onSettings={openSettings}
      />
      <RankUp />
      <XpToast />
      <DailyIncoming onOpen={openDaily} />
      {tab === "friends" ? null : <SocialToast />}
      <PushSheet />
      <InviteModal onRoom={openRoom} />
      <GoogleSwitch />
      <UpdateToast />
      {share !== undefined ? <ShareModal battle={shareBattle ?? battle} games={share} onClose={() => setShare(undefined)} /> : null}
      {askNew ? (
        <div className="modal modal--sheet">
          <div className="modal__body" role="alertdialog" aria-modal="true" aria-labelledby="newgame-title" aria-describedby="newgame-desc">
            <h2 id="newgame-title">Start a new game?</h2>
            <p id="newgame-desc" className="dim">
              A game is in progress in Play. A new game ends it{askNew.from === "battle" ? " and starts from this battle" : ""}.
            </p>
            <div className="actions">
              <button type="button" className="btn btn--primary" onClick={() => startNewPlay(askNew.from, askNew.mode)}>
                <span>Start a new game</span>
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setAskNew(null);
                  resumePlay();
                }}
              >
                Keep my game
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
