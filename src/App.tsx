import { useEffect, useState } from "react";
import { AdSlot } from "./components/AdSlot";
import { Builder } from "./components/Builder";
import { Home } from "./components/Home";
import { Learn } from "./components/Learn";
import { Play } from "./components/Play";
import { Settings } from "./components/Settings";
import { ShareModal } from "./components/ShareModal";
import { Simulate, type SpeedId } from "./components/Simulate";
import { saveLevel } from "./components/Ui";
import { PRESETS, type Preset } from "./lib/battles";
import type { GameRecord } from "./lib/sim";
import { battleFromPreset, readUrl, writeUrl, type Battle, type View } from "./state";

type Tab = View | "learn";
type SimRun = { key: number; autostart: boolean; count: number; speed: SpeedId; guess: "A" | "B" | null };

export default function App() {
  const [initial] = useState(readUrl);
  const [battle, setBattle] = useState<Battle>(initial.battle ?? battleFromPreset(PRESETS[0]));
  const [tab, setTab] = useState<Tab>(initial.view);
  const [prevTab, setPrevTab] = useState<Tab>("home");
  const [share, setShare] = useState<GameRecord[] | null | undefined>(undefined);
  const [sim, setSim] = useState<SimRun>({ key: 0, autostart: false, count: 6, speed: "normal", guess: null });
  const [playFrom, setPlayFrom] = useState<"standard" | "battle">(initial.battle ? "battle" : "standard");
  const [playKey, setPlayKey] = useState(0);
  const [learnAt, setLearnAt] = useState<{ key: number; lesson: "values" | null }>({ key: 0, lesson: null });
  const learnValues = () => {
    setLearnAt((l) => ({ key: l.key + 1, lesson: "values" }));
    go("learn");
  };

  useEffect(() => {
    writeUrl(battle, tab === "learn" ? "home" : tab);
    window.scrollTo(0, 0);
  }, [battle, tab]);

  const go = (t: Tab) => {
    setPrevTab(tab);
    setTab(t);
  };
  const runSim = (autostart: boolean, guess: "A" | "B" | null = null) => {
    setSim((s) => ({ key: s.key + 1, autostart, count: autostart ? 2 : 6, speed: autostart ? "fast" : "normal", guess }));
    go("sim");
  };
  const openPlay = (from: "standard" | "battle", level?: number) => {
    if (level) saveLevel(level);
    setPlayFrom(from);
    setPlayKey((k) => k + 1);
    go("play");
  };

  const nav: { id: Tab; label: string; sub: string }[] = [
    { id: "home", label: "Home", sub: "Start" },
    { id: "build", label: "Battle", sub: "Watch" },
    { id: "play", label: "Play", sub: "Challenge" },
    { id: "learn", label: "Learn", sub: "Lessons" },
  ];

  return (
    <div className="app">
      <main>
        {tab === "home" && (
          <Home
            onOpen={(p: Preset) => {
              setBattle(battleFromPreset(p));
              go("build");
            }}
            onWatch={(p, guess) => {
              setBattle(battleFromPreset(p));
              runSim(true, guess);
            }}
            onEdit={(p) => {
              setBattle(battleFromPreset(p));
              go("build");
            }}
            onPlay={(level) => openPlay("standard", level)}
            onLearn={() => {
              setLearnAt((l) => ({ key: l.key + 1, lesson: null }));
              go("learn");
            }}
            onSettings={() => go("about")}
          />
        )}
        {tab === "build" && (
          <Builder battle={battle} setBattle={setBattle} onPlay={() => openPlay("battle")} onRun={() => runSim(true)} onSimulate={() => runSim(false)} onShare={() => setShare(null)} onLearnValues={learnValues} />
        )}
        {tab === "play" && <Play key={`${playFrom}-${playKey}`} battle={battle} startFrom={playFrom} onBack={playFrom === "battle" ? () => go("build") : undefined} />}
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
            onLearnValues={learnValues}
          />
        )}
        {tab === "learn" && <Learn key={learnAt.key} initial={learnAt.lesson} onSettings={() => go("about")} />}
        {tab === "about" && <Settings onBack={() => setTab(prevTab === "about" ? "home" : prevTab)} />}
      </main>

      <AdSlot />
      <nav className="tabbar" aria-label="Main">
        {nav.map((n) => {
          const on = tab === n.id || (n.id === "build" && tab === "sim");
          return (
            <button
              key={n.id}
              type="button"
              className={`tabbar__item${on ? " tabbar__item--on" : ""}`}
              aria-current={on ? "page" : undefined}
              onClick={() => {
                if (n.id === "play") openPlay("standard");
                else go(n.id);
              }}
            >
              <b>{n.label}</b>
              {n.sub}
            </button>
          );
        })}
      </nav>

      {share !== undefined ? <ShareModal battle={battle} games={share} onClose={() => setShare(undefined)} /> : null}
    </div>
  );
}
