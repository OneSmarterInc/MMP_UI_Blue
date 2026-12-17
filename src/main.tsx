import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { route, routes as screens } from "./routes";
import { pensionOptions } from "./pensionOptions";
import { DemoMenu } from "./DemoMenu";
import { initialize, service } from "./services";
import { Work } from "./Work";
import "./screen.css";

type Screen = (typeof screens)[number];

const initial = screens.find((s) => s.file === "CheckExtraction")!;
function slug(s: Screen) {
  if (s.file === "CheckExtraction") return "extraction";
  if (s.file === "CheckRegisters") return "registers";
  return s.file;
}
function readScreen() {
  const value = (new URLSearchParams(location.search).get("screen") || "")
    .replace(/\.aspx$/i, "")
    .toLowerCase();
  return (
    screens.find(
      (s) =>
        slug(s).toLowerCase() === value ||
        s.file.toLowerCase() === value ||
        s.number === Number(value),
    ) ?? initial
  );
}

function Sidebar({ current }: { current: Screen }) {
  const activeGroup = pensionOptions.find((group) =>
    group.options.some(([, id]) => id === current.id),
  )?.title;
  const [group, selectGroup] = useState<string | undefined>(activeGroup);
  const [expanded, showMenu] = useState(false);
  useEffect(() => {
    selectGroup(activeGroup);
    showMenu(false);
  }, [current, activeGroup]);
  useEffect(() => {
    if (!expanded) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") showMenu(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [expanded]);

  return (
    <aside className="pension-sidebar">
      <div className="brand">
        <b>MMP</b>
        <span>Pension</span>
        <button
          className="pension-menu-toggle"
          aria-controls="pension-screens"
          aria-expanded={expanded}
          onClick={() => showMenu(!expanded)}
        >
          {expanded ? "Close screens" : "Open screens"}
        </button>
      </div>
      <nav
        id="pension-screens"
        aria-label="Pension screens"
        className={"pension-menu" + (expanded ? " is-open" : "")}
      >
        {pensionOptions.map(({ title, options }) => (
          <div key={title}>
            <button
              className="pension-group"
              aria-expanded={group === title}
              onClick={() => selectGroup(group === title ? undefined : title)}
            >
              {title}
            </button>
            {group === title && (
              <ul>
                {options.map(([, id]) => {
                  const screen = route(id);
                  return (
                    <li key={id}>
                      <Link
                        to={screen.path}
                        aria-current={id === current.id ? "page" : undefined}
                        onClick={() => showMenu(false)}
                      >
                        {screen.title}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ))}
      </nav>
    </aside>
  );
}

function App() {
  const location = useLocation(),
    nav = useNavigate();
  const screen = readScreen();
  const index = screens.indexOf(screen);
  function navigate(s: Screen) {
    if (s !== screen) nav(s.path);
  }
  useEffect(() => {
    document.title = screen.heading + " • MMP";
    window.scrollTo(0, 0);
  }, [location.key, screen]);
  return (
    <>
      <Sidebar current={screen} />
      <div className="workspace">
        <nav aria-label="Pension screen navigation">
          {service.demo && <DemoMenu demo={service.demo} />}
          <button
            disabled={index === 0}
            onClick={() => navigate(screens[index - 1])}
          >
            ‹ Previous
          </button>
          <button
            disabled={index === screens.length - 1}
            onClick={() => navigate(screens[index + 1])}
          >
            Next ›
          </button>
        </nav>
        <main>
          <Work key={location.key} id={screen.id} />
        </main>
      </div>
    </>
  );
}
initialize().then(() =>
  createRoot(document.getElementById("root")!).render(
    <BrowserRouter>
      <App />
    </BrowserRouter>,
  ),
);
