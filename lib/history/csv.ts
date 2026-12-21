// RFC 4180 reader: quoted fields keep commas, doubled quotes and line breaks.
// Written here rather than added as a dependency; the importer needs nothing else.

export interface CsvRecord {
  fields: string[];
  /** 1-based physical line the record starts on, so an error can name it. */
  line: number;
}

export class CsvParseError extends Error {
  readonly line: number;

  constructor(message: string, line: number) {
    super(message);
    this.name = "CsvParseError";
    this.line = line;
  }
}

export function parseCsv(input: string): CsvRecord[] {
  const text = input.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  const records: CsvRecord[] = [];
  let fields: string[] = [];
  let field = "";
  let inQuotes = false;
  let line = 1;
  let recordLine = 1;
  let index = 0;

  const endField = () => {
    fields.push(field);
    field = "";
  };
  const endRecord = () => {
    endField();
    records.push({ fields, line: recordLine });
    fields = [];
  };

  while (index < text.length) {
    const char = text[index]!;

    if (inQuotes) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 2;
          continue;
        }
        inQuotes = false;
        index += 1;
        continue;
      }
      if (char === "\n") line += 1;
      field += char;
      index += 1;
      continue;
    }

    if (char === '"') {
      inQuotes = true;
      index += 1;
      continue;
    }
    if (char === ",") {
      endField();
      index += 1;
      continue;
    }
    if (char === "\n") {
      endRecord();
      index += 1;
      line += 1;
      recordLine = line;
      continue;
    }
    field += char;
    index += 1;
  }

  if (inQuotes) throw new CsvParseError("a quoted field is never closed", recordLine);
  if (field !== "" || fields.length > 0) endRecord();

  return records;
}
