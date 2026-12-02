// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readWorkbook } from "./workbook";

const headers = [
  "Matrícula",
  "Nome",
  "Localização",
  "Data da Batida",
  "Data e Hora da Batida 1",
  "Data e Hora da Batida 2",
  "Data e Hora da Batida 3",
  "Data e Hora da Batida 4",
  "Escala/Jornala",
];

const row = [
  "001",
  '"João, de Souza; ""Júnior"""',
  "São Paulo",
  "03/08/2026",
  "03/08/2026 08:00",
  "",
  "",
  "",
  "Comercial",
];

describe("importação de CSV", () => {
  it.each([",", ";"])("lê CSV UTF-8 com separador %s", async (separator) => {
    const csv = "\uFEFF" + [headers, row].map((line) => line.join(separator)).join("\r\n");
    const [record] = await readWorkbook(new File([csv], "base.CSV"));
    expect(record).toMatchObject({
      employeeId: "001",
      name: 'João, de Souza; "Júnior"',
      contract: "São Paulo",
      date: "2026-08-03",
      sourceSchedule: "Comercial",
      punches: [{ at: "2026-08-03T08:00", marked: false }, null, null, null],
    });
  });

  it("preserva acentos de CSV exportado em Windows-1252", async () => {
    const csv = [headers, row].map((line) => line.join(";")).join("\n");
    const bytes = Uint8Array.from(csv, (character) => character.charCodeAt(0));
    const [record] = await readWorkbook(new File([bytes], "base.csv"));
    expect(record.contract).toBe("São Paulo");
  });

  it("exige as mesmas colunas da importação de Excel", async () => {
    const invalidHeaders = headers.map((header) =>
      header === "Data da Batida" ? "Data" : header,
    );
    const csv = [invalidHeaders, row].map((line) => line.join(";")).join("\n");
    await expect(readWorkbook(new File([csv], "base.csv"))).rejects.toThrow(
      "Coluna ausente ou duplicada: data da batida",
    );
  });
});
