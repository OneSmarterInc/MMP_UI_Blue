import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FileText, Search } from "lucide-react";
import { Panel, Field, useWork } from "./forms";
import { Table, Button, Dialog } from "./ui";
import { service, type Row, type Result, type Preview } from "./services";
import { Export, ReportTable } from "./Preview";
import { route, type Id } from "./routes";
export function Related({ ids }: { ids: Id[] }) {
  const { record } = useWork();
  return (
    <div className="related">
      {ids.map((id) => (
        <Link key={id} to={route(id).path} state={{ record }}>
          {route(id).title} →
        </Link>
      ))}
    </div>
  );
}
export function Records({
  title,
  context,
  target,
  search = false,
  recall = false,
  beneficiaries = false,
  exportable = false,
  onSelect,
  verb = "Select",
  refresh = false,
  ages = false,
}: {
  title: string;
  context?: string;
  target?: Id;
  search?: boolean;
  recall?: boolean;
  beneficiaries?: boolean;
  exportable?: boolean;
  onSelect?: (r: Row) => void;
  verb?: string;
  refresh?: boolean;
  ages?: boolean;
}) {
  const { id, values, set, record, run } = useWork(),
    nav = useNavigate();
  const [history, remember] = useState<string[]>([]),
    [cursor, move] = useState(-1);
  const [hidden, hide] = useState(false),
    [query, send] = useState<typeof values | null>(
      service.demo
        ? search || ages
          ? values
          : {}
        : search || ages
          ? null
          : {},
    ),
    [data, show] = useState<Result | "busy" | "error">("busy");
  const [message, notify] = useState("");
  const label = "Search";
  function load(extra = {}) {
    show("busy");
    send({ ...values, ...extra });
  }
  useEffect(() => {
    if (!query) return;
    let active = true;
    service.query(id, title, query, context ?? record).then(
      (d) => {
        if (active) {
          show(d);
          notify(d.message || "");
        }
      },
      () => {
        if (active) show("error");
      },
    );
    return () => {
      active = false;
    };
  }, [query, id, title, record, context]);
  function choose(r: Row) {
    if (onSelect) onSelect(r);
    else if (target) nav(route(target).path, { state: { record: r.key } });
    else run(verb, r.key);
  }
  function recallAt(i: number) {
    move(i);
    set(label, history[i] || "");
    load({ Search: history[i] || "", hideBeneficiaries: String(hidden) });
  }
  const listActions = (refresh || exportable) && (
    <>
      {refresh && <Button onClick={() => load()}>Refresh</Button>}
      {exportable &&
        (service.demo && query && typeof data !== "string" ? (
          <Export title={title} data={data} />
        ) : (
          <Button
            disabled={!query || typeof data === "string" || !data.rows.length}
            onClick={() => run("Export")}
          >
            Export
          </Button>
        ))}
    </>
  );
  return (
    <Panel title={title} actions={!search && !ages && listActions}>
      {message && (
        <Dialog title={title} close={() => notify("")}>
          <p>{message}</p>
          <Button onClick={() => notify("")}>OK</Button>
        </Dialog>
      )}
      {search && (
        <form
          className="filters"
          onSubmit={(e) => {
            e.preventDefault();
            const v = values[label]?.trim();
            if (v) {
              remember([v, ...history.filter((x) => x !== v)].slice(0, 15));
              move(0);
            }
            load(beneficiaries ? { hideBeneficiaries: String(hidden) } : {});
          }}
        >
          <Field name={label} label="Search" />
          <Button type="submit" variant="primary">
            Search
          </Button>
          {recall && (
            <div className="filterGroup">
              <Button
                disabled={cursor + 1 >= history.length}
                onClick={() => recallAt(cursor + 1)}
              >
                Recall Previous
              </Button>
              <Button
                disabled={cursor <= 0}
                onClick={() => recallAt(cursor - 1)}
              >
                Recall Next
              </Button>
            </div>
          )}
          {beneficiaries && (
            <Button
              onClick={() => {
                hide(!hidden);
                if (query) load({ hideBeneficiaries: String(!hidden) });
              }}
            >
              {hidden ? "Show Beneficiaries" : "Hide Beneficiaries"}
            </Button>
          )}
          {listActions}
        </form>
      )}
      {ages && (
        <div className="filters">
          <Field label="Eligibility year" name="Value" kind="year" />
          <div className="filterGroup">
            {["60", "62", "65"].map((age) => (
              <Button
                key={age}
                variant={query?.age === age ? "primary" : ""}
                onClick={() => {
                  if (!/^(19|20)\d{2}$/.test(values.Value || "2026")) {
                    notify("Enter a four-digit eligibility year.");
                    return;
                  }
                  load({ age });
                }}
              >
                AGE {age}
              </Button>
            ))}
          </div>
          <div className="filterGroup">
            <Button
              onClick={() => {
                send(null);
                set("Value", "2026");
              }}
            >
              Clear List
            </Button>
            {listActions}
          </div>
        </div>
      )}
      {!query ? (
        <p className="empty">
          <Search />
          {ages
            ? "Choose an age group."
            : "Enter search criteria to find records."}
        </p>
      ) : data === "busy" ? (
        <p role="status">Loading records…</p>
      ) : data === "error" ? (
        <p className="empty" role="status">
          Records could not be loaded. Service unavailable.
        </p>
      ) : (
        <>
          {(search || ages || id === "Select") && data.rows.length > 0 && (
            <p role="status">
              {data.rows.length} {data.rows.length === 1 ? "record" : "records"}
            </p>
          )}
          <Table
            key={JSON.stringify(query)}
            result={data}
            choose={verb ? choose : undefined}
            verb={verb}
          />
        </>
      )}
    </Panel>
  );
}
export function Report() {
  const { id, record } = useWork();
  const [url, display] = useState("");
  const [preview, show] = useState<Preview>();
  useEffect(() => {
    let active = true,
      src = "";
    service.report(id, record).then(
      (blob) => {
        if (active) {
          if (!(blob instanceof Blob)) {
            show(blob);
            return;
          }
          src = URL.createObjectURL(blob);
          display(src);
        }
      },
      () => {
        if (active) display("error");
      },
    );
    return () => {
      active = false;
      if (src) URL.revokeObjectURL(src);
    };
  }, [id, record]);
  if (preview)
    return (
      <section className="panel">
        <ReportTable data={preview} standalone />
      </section>
    );
  return (
    <Panel title="Report">
      <div className="empty">
        {url && url !== "error" ? (
          <iframe sandbox="" title={route(id).title} src={url} />
        ) : (
          <>
            <FileText />
            {url
              ? "The report could not be loaded. Service unavailable."
              : "Loading report…"}
          </>
        )}
      </div>
    </Panel>
  );
}
