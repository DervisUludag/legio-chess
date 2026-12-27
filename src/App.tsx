import { useEffect, useState } from "react";
import { AdSlot } from "./components/AdSlot";
import { Drawer } from "./components/Drawer";
import { Friends } from "./components/Friends";
import { Icon } from "./components/Icon";
import type { IconId } from "./lib/icons";
import { InviteModal } from "./components/InviteModal";
import { IconGuide } from "./components/IconGuide";
import { Builder } from "./components/Builder";
import { Home } from "./components/Home";
import { Learn } from "./components/Learn";
import { Puzzles } from "./components/Lamps";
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

type Tab = View | "learn" | "puzzles";
// count/speed set: a quick start (a short's link, Home's Today's battle: 2 fast games); unset: the saved fight settings
type SimRun = { key: number; autostart: boolean; count?: number; speed?: SpeedId; guess: "A" | "B" | null };

export default function App() {
  const [initial] = useState(readUrl);
  const [battle, setBattle] = useState<Battle>(initial.battle ?? battleFromPreset(PRESETS[0]));
  const [tab, setTab] = useState<Tab>(initial.view);
  const [prevTab, setPrevTab] = useState<Tab>("home");
  const [share, setShare] = useState<GameRecord[] | null | undefined>(undefined);
  // A short's link (?battle=<slug>&watch=1) starts 2 fast games at once, with no pick and no setup.
  const [sim, setSim] = useState<SimRun>(
    initial.watch ? { key: 1, autostart: true, count: 2, speed: "fast", guess: null } : { key: 0, autostart: false, guess: null },
  );
  const [notice, setNotice] = useState(initial.notFound ? "That battle link is not known. Here is today's battle." : "");
  const [drawer, setDrawer] = useState(false);
  const [settingsAt, setSettingsAt] = useState<string | null>(initial.signin ? "account" : null);
  const [playFrom, setPlayFrom] = useState<"standard" | "battle">(initial.battle ? "battle" : "standard");
  const [playKey, setPlayKey] = useState(0);
  // A fresh key on every open, so Learn starts on the map and Puzzles on today's puzzle.
  const [viewKey, setViewKey] = useState(0);
  const [room, setRoom] = useState<string | null>(initial.room ?? null);
  const cloud = useCloud();
  // presence (the green dot) and invites: signed in, terms ticked, a username chosen
  const social = cloud.status === "signed-in" && Boolean(cloud.profile?.username) && !cloud.profile?.needsTerms;
  useEffect(() => presence(social), [social]);
  const openRoom = (code: string) => {
    setRoom(code);
    go("online");
  };
  const openFresh = (t: "learn" | "puzzles") => {
    setViewKey((k) => k + 1);
    setDrawer(false);
    go(t);
  };

  useEffect(() => {
    writeUrl(battle, tab === "learn" || tab === "puzzles" ? "home" : tab, room ?? undefined);
    window.scrollTo(0, 0);
  }, [battle, tab, room]);

  const go = (t: Tab) => {
    setPrevTab(tab);
    setTab(t);
  };
  const runSim = (autostart: boolean, guess: "A" | "B" | null = null, quick = false) => {
    setSim((s) => ({ key: s.key + 1, autostart, guess, ...(quick ? { count: 2, speed: "fast" as const } : {}) }));
    go("sim");
  };
  const openPlay = (from: "standard" | "battle", level?: number) => {
    if (level) saveLevel(level);
    setPlayFrom(from);
    setPlayKey((k) => k + 1);
    go("play");
  };

  const nav: { id: Tab; label: string; icon: IconId }[] = [
    { id: "home", label: "Home", icon: "tab-home" },
    { id: "build", label: "Battle", icon: "tab-battle" },
    { id: "play", label: "Play", icon: "tab-play" },
    { id: "learn", label: "Learn", icon: "tab-learn" },
  ];
  const openSettings = (section: string | null = null) => {
    setSettingsAt(section);
    setDrawer(false);
    go("about");
  };

  const openIcons = () => {
    setDrawer(false);
    go("icons");
  };

  return (
    <div className="app">
      <button type="button" className="menu-btn" onClick={() => setDrawer(true)} aria-label="Menu" aria-expanded={drawer} aria-controls="drawer">
        <span aria-hidden="true" />
      </button>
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
              setBattle(battleFromPreset(p));
              runSim(true, guess, true);
            }}
            onEdit={(p) => {
              setBattle(battleFromPreset(p));
              go("build");
            }}
            onPuzzle={() => openFresh("puzzles")}
          />
        )}
        {tab === "build" && (
          <Builder
            battle={battle}
            setBattle={setBattle}
            onPlay={() => openPlay("battle")}
            onRun={() => runSim(true)}
            onShare={() => setShare(null)}
            onIcons={openIcons}
          />
        )}
        {tab === "play" && (
          <Play
            key={`${playFrom}-${playKey}`}
            battle={battle}
            startFrom={playFrom}
            onBack={playFrom === "battle" ? () => go("build") : undefined}
            onOnline={(code) => {
              setRoom(code);
              go("online");
            }}
            onIcons={openIcons}
          />
        )}
        {tab === "sim" && (
          <Simulate
            key={sim.key}
            battle={battle}
            guess={sim.guess}
            autostart={sim.autostart}
            initialCount={sim.count}
            initialSpeed={sim.speed}
            onEdit={() => go("build")}
            onShare={(g) => setShare(g)}
          />
        )}
        {tab === "friends" && (
          <Friends
            initialCode={initial.friend}
            onAccount={() => openSettings("account")}
            onRoom={openRoom}
            onLinkGame={() => {
              // an offline friend: the existing share-link flow (Play › A friend online)
              localStorage.setItem("legio.playMode", "online");
              openPlay("standard");
            }}
          />
        )}
        {tab === "learn" && <Learn key={viewKey} />}
        {tab === "puzzles" && <Puzzles key={viewKey} />}
        {tab === "online" && room ? (
          <Online
            key={room}
            code={room}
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
      </main>

      <AdSlot />
      <nav className="tabbar" aria-label="Main">
        {nav.map((n) => {
          const on = tab === n.id || (n.id === "build" && tab === "sim") || (n.id === "play" && tab === "online");
          return (
            <button
              key={n.id}
              type="button"
              className={`tabbar__item${on ? " tabbar__item--on" : ""}`}
              aria-current={on ? "page" : undefined}
              onClick={() => {
                if (n.id === "play") openPlay("standard");
                else if (n.id === "learn") openFresh("learn");
                else go(n.id);
              }}
            >
              {/* the label names the button; the icon is decoration (gold on the active enamel plate when metal is on) */}
              <Icon id={n.icon} gold={on} className="tabbar__ico" />
              <b>{n.label}</b>
            </button>
          );
        })}
      </nav>

      <Drawer
        open={drawer}
        current={tab === "sim" ? "build" : tab === "online" ? "play" : tab}
        onClose={() => setDrawer(false)}
        onIcons={openIcons}
        onNav={(t) => {
          setDrawer(false);
          if (t === "play") openPlay("standard");
          else if (t === "learn" || t === "puzzles") openFresh(t);
          else go(t);
        }}
        onSettings={openSettings}
      />
      <RankUp />
      <InviteModal onRoom={openRoom} />
      {share !== undefined ? <ShareModal battle={battle} games={share} onClose={() => setShare(undefined)} /> : null}
    </div>
  );
}
