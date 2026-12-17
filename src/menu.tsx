import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Dialog } from "./ui";
import { Panel, useWork } from "./forms";
import type { Id } from "./routes";
import { route } from "./routes";
export type Entry = [string, Id?, string?];
export function MenuPanel({
  title,
  entries,
  half = true,
}: {
  title: string;
  entries: Entry[];
  half?: boolean;
}) {
  const [pending, ask] = useState<Entry>(),
    { run } = useWork(),
    nav = useNavigate();
  function activate([name, id]: Entry) {
    ask(undefined);
    if (id) nav(route(id).path);
    else run(name);
  }
  return (
    <Panel title={title} half={half}>
      {entries.map((entry) => (
        <div key={entry[0]} className="menuRow">
          <span>{entry[0]}</span>
          <Button
            aria-description={entry[0]}
            onClick={() => (entry[2] ? ask(entry) : activate(entry))}
          >
            Select
          </Button>
        </div>
      ))}
      {pending && (
        <Dialog title={pending[0]} close={() => ask(undefined)}>
          <p>{pending[2]}</p>
          <div className="actions">
            <Button onClick={() => ask(undefined)}>No</Button>
            <Button variant="primary" onClick={() => activate(pending)}>
              Yes
            </Button>
          </div>
        </Dialog>
      )}
    </Panel>
  );
}
