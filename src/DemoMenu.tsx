import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FlaskConical, RotateCcw } from "lucide-react";
import type { DemoControls } from "./services";
import { Button, Dialog } from "./ui";
export function DemoMenu({ demo }: { demo: DemoControls }) {
  const [recipient, setRecipient] = useState("");
  const nav = useNavigate(),
    location = useLocation();
  const [open, toggle] = useState(false),
    [confirm, ask] = useState(false);
  function close() {
    toggle(false);
    ask(false);
  }
  return (
    <>
      <button
        className="demoButton"
        aria-label="Demo data"
        onClick={() => {
          setRecipient(demo.current());
          toggle(true);
        }}
      >
        <FlaskConical size={16} />
        <span>Demo data</span>
      </button>
      {open && (
        <Dialog title="Demo data" close={close}>
          <p>
            All records are fictional. Actions are simulated in this tab. Use
            fictional inputs only.
          </p>
          {confirm ? (
            <p>Discard your edits and restore the original sample records?</p>
          ) : (
            <>
              <label className="field">
                Sample recipient
                <select
                  aria-label="Sample recipient"
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                >
                  {demo.recipients.map((p) => (
                    <option key={p.rpn} value={p.rpn}>
                      {p.name} · {p.rpn}
                    </option>
                  ))}
                </select>
              </label>
              {recipient !== demo.current() && (
                <small>
                  Switching reloads the current screen and discards unsaved
                  fields.
                </small>
              )}
              <h2>Recent actions</h2>
              {demo.history().length ? (
                <ol className="eventList">
                  {demo.history().map((entry, i) => (
                    <li key={i}>{entry}</li>
                  ))}
                </ol>
              ) : (
                <small>No actions recorded yet.</small>
              )}
            </>
          )}
          <div className="actions">
            <Button onClick={close}>Cancel</Button>
            {!confirm && recipient !== demo.current() && (
              <Button
                variant="primary"
                onClick={() => {
                  demo.choose(recipient);
                  close();
                  nav(location.pathname + location.search, {
                    replace: true,
                    state: { record: recipient },
                  });
                }}
              >
                Switch recipient
              </Button>
            )}
            <Button
              icon={RotateCcw}
              variant={confirm ? "danger" : ""}
              onClick={() => {
                if (!confirm) {
                  ask(true);
                  return;
                }
                demo.reset();
                window.location.replace("/");
              }}
            >
              {confirm ? "Restore records" : "Reset demo"}
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
