import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type ButtonHTMLAttributes,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Pencil,
  Plus,
  Printer,
  Save,
  Search,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";
import type { Result, Row } from "./services";
const icons: Record<string, LucideIcon> = {
  Search,
  Export: Download,
  Edit: Pencil,
  Delete: Trash2,
  Print: Printer,
  Add: Plus,
  Save,
  Review: FileText,
  Submit: Check,
  "New Bank": Plus,
};
export function Button({
  children,
  icon,
  variant = "",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: LucideIcon;
  variant?: string;
}) {
  const Icon = icon ?? icons[String(children)];
  return (
    <button type="button" className={"btn " + variant} {...rest}>
      {Icon && <Icon size={16} />}
      {children}
    </button>
  );
}
export function IconButton({
  label,
  icon: Icon,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  icon: LucideIcon;
}) {
  return (
    <button
      type="button"
      {...props}
      className={"icon " + (props.className || "")}
      aria-label={label}
    >
      <Icon size={19} />
      <span role="tooltip">{label}</span>
    </button>
  );
}
export function Dialog({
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
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="line">
        <h2>{title}</h2>
        <IconButton label="Close" icon={X} onClick={close} />
      </div>
      {children}
    </dialog>
  );
}
export function Table({
  result,
  choose,
  verb = "Select",
}: {
  result: Result;
  choose?: (r: Row) => void;
  verb?: string;
}) {
  const [sort, setSort] = useState(""),
    [desc, reverse] = useState(false),
    [page, go] = useState(0);
  const rows = [...result.rows];
  const amounts = new Set(
    result.columns.filter(
      (c) =>
        rows.length &&
        rows.every((row) => /^-?\$?[\d,]+\.\d+$/.test(row.cells[c] ?? "")),
    ),
  );
  function compare(a: string, b: string) {
    const amount = /^-?\$?[\d,]+(?:\.\d+)?$/;
    if (amount.test(a) && amount.test(b))
      return Number(a.replace(/[$,]/g, "")) - Number(b.replace(/[$,]/g, ""));
    return a.localeCompare(b, undefined, { numeric: true });
  }
  if (sort)
    rows.sort(
      (a, b) =>
        (desc ? -1 : 1) * compare(a.cells[sort] ?? "", b.cells[sort] ?? ""),
    );
  if (!rows.length) return <p className="empty">No matching records found.</p>;
  return (
    <>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {result.columns.map((c) => (
                <th
                  key={c}
                  className={amounts.has(c) ? "amount" : undefined}
                  aria-sort={
                    sort !== c ? "none" : desc ? "descending" : "ascending"
                  }
                >
                  <button
                    onClick={() => {
                      setSort(c);
                      reverse(sort === c && !desc);
                      go(0);
                    }}
                  >
                    {c}
                    {sort === c && desc ? <ChevronDown /> : <ChevronUp />}
                  </button>
                </th>
              ))}
              {choose && <th className="rowAction">Action</th>}
            </tr>
          </thead>
          <tbody>
            {rows.slice(page * 10, page * 10 + 10).map((r) => (
              <tr key={r.key}>
                {result.columns.map((c) => (
                  <td key={c} className={amounts.has(c) ? "amount" : undefined}>
                    {r.cells[c]}
                  </td>
                ))}
                {choose && (
                  <td className="rowAction">
                    <Button onClick={() => choose(r)}>{verb}</Button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > 10 && (
        <div className="actions pager">
          <IconButton
            icon={ArrowLeft}
            label="Previous page"
            disabled={!page}
            onClick={() => go(page - 1)}
          />
          {page + 1} / {Math.ceil(rows.length / 10)}
          <IconButton
            label="Next page"
            icon={ArrowRight}
            disabled={(page + 1) * 10 >= rows.length}
            onClick={() => go(page + 1)}
          />
        </div>
      )}
    </>
  );
}
