import { useState, useEffect, useRef, type ReactNode } from "react";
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

const sections = ["Overview", "Search", "Manage", "Reports"] as const;
type Section = (typeof sections)[number];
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

function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.querySelector("input")?.focus();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="modalTitle"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="modalContent">
        <div className="modalTop">
          <h2 id="modalTitle">{title}</h2>
          <button onClick={close} className="secondary">
            Close
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
function Picker({
  section,
  current,
  navigate,
  close,
}: {
  section: Section;
  current: Screen;
  navigate: (s: Screen) => void;
  close: () => void;
}) {
  const [query, filter] = useState("");
  const list = screens.filter((s) => {
    const report =
      s.file.endsWith("SUB") ||
      s.file.includes("Report") ||
      s.file === "CheckRegisters";
    if (section === "Reports" && !report) return false;
    if (section === "Manage" && (report || !s.fields.length)) return false;
    const text = [
      s.title,
      s.heading,
      s.file.replace(/([a-z])([A-Z])/g, "$1 $2"),
      s.file,
      s.number,
    ]
      .join(" ")
      .toLowerCase();
    return query
      .toLowerCase()
      .trim()
      .split(/\s+/)
      .every((term) => text.includes(term));
  });
  // Give matches in the screen title priority over incidental filename matches.
  if (query.trim()) {
    const term = query.trim().toLowerCase();
    function matchesTitle(s: Screen) {
      const title = s.heading.toLowerCase();
      if (title === term) return 3;
      if (title.split(/\s+/).includes(term)) return 2;
      return Number(title.includes(term));
    }
    list.sort((a, b) => matchesTitle(b) - matchesTitle(a));
  }
  return (
    <Modal
      title={
        section === "Reports"
          ? "Reports"
          : section === "Manage"
            ? "Manage pension records"
            : "Pension screens"
      }
      close={close}
    >
      <input
        type="search"
        placeholder="Find by name or file"
        aria-label="Find a screen"
        value={query}
        onChange={(e) => filter(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && list.length) navigate(list[0]);
        }}
      />
      <div className="results">
        {list.map((s) => (
          <a
            key={s.file}
            href={"?screen=" + slug(s)}
            aria-current={s === current ? "page" : undefined}
            onClick={(e) => {
              if (!e.ctrlKey && !e.metaKey && !e.shiftKey) {
                e.preventDefault();
                navigate(s);
              }
            }}
          >
            <strong>{s.heading}</strong>
            <small>{s.file}.aspx</small>
          </a>
        ))}
        {!list.length && <p>No matching screens.</p>}
      </div>
    </Modal>
  );
}

function Sidebar({ current, open }: { current: Screen; open: () => void }) {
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
        <button className="pension-group" onClick={open}>
          Find a screen
        </button>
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
  const [picker, open] = useState<Section | null>(null);
  const index = screens.indexOf(screen);
  function close() {
    open(null);
  }
  function navigate(s: Screen) {
    close();
    if (s !== screen) nav(s.path);
  }
  useEffect(() => {
    document.title = screen.heading + " • MMP";
    open(null);
    window.scrollTo(0, 0);
  }, [location.key, screen]);
  return (
    <>
      <Sidebar current={screen} open={() => open("Search")} />
      <div className="workspace">
        <nav aria-label="Pension screen navigation">
          <button
            className="picker"
            onClick={() => open("Overview")}
            aria-haspopup="dialog"
          >
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
            >
              <rect x="1" y="1" width="5" height="5" rx="1" />
              <rect x="10" y="1" width="5" height="5" rx="1" />
              <rect x="1" y="10" width="5" height="5" rx="1" />
              <rect x="10" y="10" width="5" height="5" rx="1" />
            </svg>{" "}
            All screens
          </button>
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
      {picker && (
        <Picker section={picker} current={screen} {...{ navigate, close }} />
      )}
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
