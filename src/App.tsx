import { useEffect, useState } from "react";
import { About } from "./components/About";
import { AdSlot } from "./components/AdSlot";
import { Builder } from "./components/Builder";
import { Home } from "./components/Home";
import { Learn } from "./components/Learn";
import { Play } from "./components/Play";
import { ShareModal } from "./components/ShareModal";
import { Simulate } from "./components/Simulate";
import { PRESETS, type Preset } from "./lib/battles";
import type { GameRecord } from "./lib/sim";
import { battleFromPreset, readUrl, writeUrl, type Battle, type View } from "./state";

type Tab = View | "learn";

export default function App() {
  const [initial] = useState(readUrl);
  const [battle, setBattle] = useState<Battle>(initial.battle ?? battleFromPreset(PRESETS[0]));
  const [tab, setTab] = useState<Tab>(initial.view);
  const [share, setShare] = useState<GameRecord[] | null | undefined>(undefined);
  const [daily, setDaily] = useState<"A" | "B" | null>(null);
  const [playFrom, setPlayFrom] = useState<"standard" | "battle">(initial.battle ? "battle" : "standard");
  const [simKey, setSimKey] = useState(0);

  useEffect(() => {
    writeUrl(battle, tab === "learn" ? "home" : tab);
    window.scrollTo(0, 0);
  }, [battle, tab]);

  const open = (p: Preset) => {
    setBattle(battleFromPreset(p));
    setDaily(null);
    setTab("build");
  };

  const nav: { id: Tab; label: string; icon: string }[] = [
    { id: "home", label: "Home", icon: "♔" },
    { id: "build", label: "Battle", icon: "♜" },
    { id: "play", label: "Play", icon: "♞" },
    { id: "learn", label: "Learn", icon: "♝" },
    { id: "about", label: "Info", icon: "ⓘ" },
  ];

  return (
    <div className="app">
      <header className="topbar">
        <button type="button" className="brand" onClick={() => setTab("home")}>
          <span className="brand__mark">3</span>
          <span>
            Decide in 3 <em>Who Wins?</em>
          </span>
        </button>
      </header>

      <main>
        {tab === "home" && (
          <Home
            onOpen={open}
            onDaily={(p, g) => {
              setBattle(battleFromPreset(p));
              setDaily(g);
              setSimKey((k) => k + 1);
              setTab("sim");
            }}
            onBuild={() => setTab("build")}
            onPlay={() => {
              setPlayFrom("standard");
              setTab("play");
            }}
            onLearn={() => setTab("learn")}
          />
        )}
        {tab === "build" && (
          <Builder
            battle={battle}
            setBattle={setBattle}
            onPlay={() => {
              setPlayFrom("battle");
              setTab("play");
            }}
            onSimulate={() => {
              setDaily(null);
              setSimKey((k) => k + 1);
              setTab("sim");
            }}
            onShare={() => setShare(null)}
          />
        )}
        {tab === "play" && <Play key={playFrom} battle={battle} startFrom={playFrom} onBack={playFrom === "battle" ? () => setTab("build") : undefined} />}
        {tab === "sim" && <Simulate key={simKey} battle={battle} guess={daily} autostart={daily !== null} onBack={() => setTab("build")} onShare={(g) => setShare(g)} />}
        {tab === "learn" && <Learn />}
        {tab === "about" && <About />}
      </main>

      <AdSlot />
      <nav className="tabbar" aria-label="Main">
        {nav.map((n) => (
          <button
            key={n.id}
            type="button"
            className={`tabbar__item${tab === n.id || (n.id === "build" && tab === "sim") ? " tabbar__item--on" : ""}`}
            onClick={() => {
              if (n.id === "play") setPlayFrom("standard");
              setTab(n.id);
            }}
          >
            <span className="tabbar__icon" aria-hidden="true">
              {n.icon}
            </span>
            {n.label}
          </button>
        ))}
      </nav>

      {share !== undefined ? <ShareModal battle={battle} games={share} onClose={() => setShare(undefined)} /> : null}
    </div>
  );
}
