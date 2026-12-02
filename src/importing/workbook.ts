import * as XLSX from "xlsx";
import { parseRows } from "./parse";

function readCsv(bytes: ArrayBuffer) {
  let csv: string;
  try {
    csv = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    csv = new TextDecoder("windows-1252").decode(bytes);
  }

  // Detect the separator from the headings so values cannot skew the choice.
  const header = csv.split(/\r\n|\n|\r/, 1)[0].replace(/"(?:""|[^"])*"/g, "");
  const separator =
    header.split(";").length > header.split(",").length ? ";" : ",";
  return XLSX.read(csv, { type: "string", raw: true, FS: separator });
}

export async function readWorkbook(file: File) {
  const name = file.name.toLowerCase();
  const isCsv = name.endsWith(".csv");
  if (!isCsv && !name.endsWith(".xlsx"))
    throw new Error("Selecione um arquivo .xlsx ou .csv.");
  if (file.size > 20 * 1024 * 1024)
    throw new Error("O arquivo deve ter até 20 MB.");
  const bytes = await file.arrayBuffer();
  const workbook = isCsv
    ? readCsv(bytes)
    : XLSX.read(bytes, { type: "array", cellDates: false });
  if (workbook.SheetNames.length !== 1)
    throw new Error("Use um arquivo com uma única aba de registros.");
  const rows = XLSX.utils.sheet_to_json<unknown[]>(
    workbook.Sheets[workbook.SheetNames[0]],
    { header: 1, raw: isCsv, dateNF: "dd/mm/yyyy", defval: null },
  );
  return parseRows(rows);
}
