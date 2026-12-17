import { useState, useEffect, useRef, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, useLocation, useNavigate } from "react-router-dom";
import { routes as screens } from "./routes";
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

const icons: Record<Section, ReactNode> = {
  Overview: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  Search: (
    <>
      <circle cx="10.5" cy="10.5" r="7.5" />
      <path d="m16 16 5 5" />
    </>
  ),
  Manage: (
    <>
      <path d="M4 6h8m4 0h4M4 18h8m4 0h4M4 12h2m4 0h10" />
      <circle cx="14" cy="6" r="2" />
      <circle cx="8" cy="12" r="2" />
      <circle cx="14" cy="18" r="2" />
    </>
  ),
  Reports: (
    <>
      <path d="M5 3h10l4 4v14H5zM14 3v5h5M9 16v-3m3 3v-6m3 6v-2" />
    </>
  ),
};
function Sidebar({ open }: { open: (section: Section) => void }) {
  return (
    <aside>
      <div className="brand">
        <b>MMP</b>
        <span>Pension</span>
      </div>
      <div className="links">
        {sections.map((s) => (
          <button
            key={s}
            aria-label={s === "Search" ? "Search screens" : s}
            onClick={() => open(s)}
            aria-haspopup="dialog"
          >
            <svg
              aria-hidden="true"
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {icons[s]}
            </svg>
            {s}
          </button>
        ))}
      </div>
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
      <Sidebar open={open} />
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
