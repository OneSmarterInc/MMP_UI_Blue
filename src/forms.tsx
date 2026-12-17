import { createContext, useContext, type ReactNode } from "react";
import { service, type Values } from "./services";
import { Button } from "./ui";
import type { Id } from "./routes";
export interface Workspace {
  id: Id;
  values: Values;
  set: (key: string, value: string) => void;
  reset: () => void;
  run: (action: string, selected?: string) => void;
  back: () => void;
  record?: string;
}
export const Context = createContext<Workspace>(null!);
export const useWork = () => useContext(Context);
export function Panel({
  title,
  children,
  actions,
  half = false,
}: {
  title: string;
  children: ReactNode;
  actions?: ReactNode;
  half?: boolean;
}) {
  return (
    <section className={"panel " + (half ? "half" : "")}>
      {actions ? (
        <div className="panelHeading">
          <h2>{title}</h2>
          <div className="actions">{actions}</div>
        </div>
      ) : (
        <h2>{title}</h2>
      )}
      {children}
    </section>
  );
}
type Kind =
  | "text"
  | "date"
  | "number"
  | "period"
  | "year"
  | "read"
  | "check"
  | "password"
  | "select";
export function Field({
  label,
  name = label,
  kind = "text",
  hint,
}: {
  label: string;
  name?: string;
  kind?: Kind;
  hint?: string;
}) {
  const { values, set } = useWork();
  const v = values[name] ?? "";
  if (kind === "check")
    return (
      <label className="choice">
        <input
          type="checkbox"
          checked={v === "yes"}
          onChange={(e) => set(name, e.target.checked ? "yes" : "")}
        />
        {label}
      </label>
    );
  return (
    <label className="field" data-kind={kind}>
      {label}
      {kind === "select" ? (
        <select
          aria-label={label}
          name={name}
          value={v}
          disabled={!service.options?.[name]}
          onChange={(e) => set(name, e.target.value)}
        >
          <option value="">
            {service.options?.[name] ? "Select…" : "Unavailable"}
          </option>
          {service.options?.[name]?.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      ) : (
        <input
          name={name}
          type={kind === "date" || kind === "password" ? kind : "text"}
          readOnly={kind === "read"}
          value={v}
          autoComplete="off"
          inputMode={
            kind === "number"
              ? "decimal"
              : kind === "year" || kind === "period"
                ? "numeric"
                : undefined
          }
          maxLength={kind === "period" ? 6 : kind === "year" ? 4 : undefined}
          placeholder={
            kind === "period"
              ? "MMYYYY"
              : kind === "year"
                ? "YYYY"
                : kind === "read"
                  ? "—"
                  : (hint ?? "")
          }
          onChange={(e) => set(name, e.target.value)}
        />
      )}
    </label>
  );
}
export function Fields({
  items,
  read = false,
  layout,
}: {
  items: string;
  read?: boolean;
  layout?: "six" | "recipient" | "contact" | "file" | "taxFlags";
}) {
  return (
    <div className="fields" data-grid={layout}>
      {items.split("|").map((item) => {
        const [label, kind, name] = item.split(":");
        return (
          <Field
            key={item}
            label={label}
            name={name}
            kind={read ? "read" : (kind as Kind)}
          />
        );
      })}
    </div>
  );
}
export function Choices({
  title,
  options,
}: {
  title: string;
  options: string[];
}) {
  const { values, set } = useWork();
  return (
    <fieldset>
      <legend>{title}</legend>
      {options.map((x) => (
        <label key={x} className="choice">
          <input
            type="radio"
            name={title}
            value={x}
            checked={values[title] === x}
            onChange={() => set(title, x)}
          />
          {x}
        </label>
      ))}
    </fieldset>
  );
}
export function Actions({
  labels,
  children,
}: {
  labels: string;
  children?: ReactNode;
}) {
  const { run, back } = useWork();
  return (
    <div className="actions">
      {children}
      {labels
        .split("|")
        .filter(Boolean)
        .map((label, i, a) => (
          <Button
            key={label}
            variant={
              label === "Delete"
                ? "danger"
                : i === a.length - 1 && !["Cancel", "Close"].includes(label)
                  ? "primary"
                  : ""
            }
            onClick={() =>
              ["Cancel", "Close"].includes(label) ? back() : run(label)
            }
          >
            {label}
          </Button>
        ))}
    </div>
  );
}
