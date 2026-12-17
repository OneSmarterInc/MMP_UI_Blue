import type { Preview, Result } from "./services";
import { Button, Table } from "./ui";

export function Export({ data, title }: { data: Result; title: string }) {
  function download() {
    const csvField = (value: string) => {
      const clean = String(value ?? "");
      const safe = /^[\s]*[=+@-]/.test(clean) ? "'" + clean : clean;
      return '"' + safe.replaceAll('"', '""') + '"';
    };
    const lines = [
      data.columns,
      ...data.rows.map((row) => data.columns.map((name) => row.cells[name])),
    ];
    const blob = new Blob(
      [
        "\uFEFF" +
          lines.map((line) => line.map(csvField).join(",")).join("\r\n"),
      ],
      { type: "text/csv;charset=utf-8" },
    );
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "MMP-demo-" + title.replace(/[^a-z0-9]+/gi, "-") + ".csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <Button onClick={download} disabled={!data.rows.length}>
      Export
    </Button>
  );
}
export function ReportTable({
  data,
  standalone = false,
}: {
  data: Preview;
  standalone?: boolean;
}) {
  return (
    <div className="reportTable">
      <div className="line">
        <div>
          {!standalone && <h2>{data.title}</h2>}
          <small>{data.subtitle} · Sample report</small>
        </div>
        <Export title={data.title} data={data} />
      </div>
      <Table result={data} />
    </div>
  );
}
