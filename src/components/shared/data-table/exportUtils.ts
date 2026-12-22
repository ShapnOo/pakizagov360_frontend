export function exportRowsToCsv<T>(
  filename: string,
  headers: string[],
  rows: T[],
  mapRow: (row: T) => (string | number | undefined | null)[],
) {
  const escapeCell = (val: string | number | undefined | null) => {
    const str = String(val ?? "");
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.map(escapeCell).join(","),
    ...rows.map((row) => mapRow(row).map(escapeCell).join(",")),
  ];

  // UTF-8 BOM ensures Bangla text opens properly in Microsoft Excel
  const blob = new Blob([`\uFEFF${lines.join("\n")}`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
