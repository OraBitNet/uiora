import {
  defaultAggregate,
  format,
  parseIsoDay,
  type DataGridAggregate,
  type DataGridCellValue,
  type DataGridColumn,
  type DataGridExportNode,
} from "./data-grid-model";

interface ZipEntry {
  name: string;
  data: Uint8Array;
}

interface SheetRow {
  cells: Array<{
    value: DataGridCellValue;
    column?: DataGridColumn;
    style: number;
    formula?: string;
  }>;
  outline?: number;
  height?: number;
  hidden?: boolean;
}

const encoder = new TextEncoder();

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function columnName(index: number): string {
  let value = index + 1;
  let result = "";
  while (value > 0) {
    const digit = (value - 1) % 26;
    result = String.fromCharCode(65 + digit) + result;
    value = Math.floor((value - 1) / 26);
  }
  return result;
}

function sheetName(value: string, used: Set<string>): string {
  const base =
    value
      .replace(/[\\/?*[\]:]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 31) || "Sheet";
  let name = base;
  let suffix = 2;
  while (used.has(name.toLowerCase())) {
    const tail = ` ${suffix}`;
    name = `${base.slice(0, 31 - tail.length)}${tail}`;
    suffix += 1;
  }
  used.add(name.toLowerCase());
  return name;
}

function excelDay(value: DataGridCellValue): number | null {
  if (typeof value !== "string") return null;
  const date = parseIsoDay(value);
  if (!date) return null;
  return (date.getTime() - Date.UTC(1899, 11, 30)) / 86400000;
}

function cellStyle(column: DataGridColumn | undefined, header = false) {
  if (header) return 1;
  if (!column) return 2;
  if (column.type === "currency") return 4;
  if (column.type === "percent") return 5;
  if (column.type === "date") return 6;
  if (column.type === "number") return 3;
  return 2;
}

function cellXml(
  reference: string,
  value: DataGridCellValue,
  column: DataGridColumn | undefined,
  style: number,
  formula?: string,
): string {
  if (formula) {
    return `<c r="${reference}" s="${style}"><f>${escapeXml(formula)}</f></c>`;
  }
  if (value === null || value === undefined || value === "") {
    return `<c r="${reference}" s="${style}"/>`;
  }
  if (typeof value === "boolean") {
    return `<c r="${reference}" s="${style}" t="b"><v>${value ? 1 : 0}</v></c>`;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return `<c r="${reference}" s="${style}"><v>${value}</v></c>`;
  }
  if (column?.type === "date") {
    const serial = excelDay(value);
    if (serial !== null) {
      return `<c r="${reference}" s="${style}"><v>${serial}</v></c>`;
    }
  }
  const text = column ? format(value, column, { id: "", [column.key]: value }) : String(value);
  return `<c r="${reference}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(
    text,
  )}</t></is></c>`;
}

function formulaFunction(method: DataGridAggregate): number {
  if (method === "avg") return 1;
  if (method === "count") return 3;
  if (method === "min") return 5;
  if (method === "max") return 4;
  return 9;
}

function makeSheet(
  node: DataGridExportNode,
  columns: readonly DataGridColumn[],
): { xml: string; name: string } {
  const rows: SheetRow[] = [];
  const header: SheetRow = {
    cells: columns.map((column) => ({
      value: column.header,
      style: 1,
    })),
    height: 24,
  };
  rows.push(header);

  const writeRows = (current: DataGridExportNode, outline: number) => {
    for (const row of current.rows) {
      rows.push({
        cells: columns.map((column) => ({
          value: row[column.key],
          column,
          style: cellStyle(column),
        })),
        outline,
      });
    }
  };

  const writeGroup = (current: DataGridExportNode, outline: number) => {
    rows.push({
      cells: [
        { value: current.name, style: 7 },
        ...columns.slice(1).map(() => ({
          value: null as DataGridCellValue,
          style: 7,
        })),
      ],
      outline,
      height: 22,
    });
    const firstDataRow = rows.length;
    writeRows(current, outline);
    for (const child of current.children ?? []) {
      writeGroup(child, outline + 1);
    }
    const lastDataRow = rows.length - 1;
    if (lastDataRow < firstDataRow) return;
    rows.push({
      cells: columns.map((column, index) => {
        if (index === 0) {
          return { value: `${current.name} subtotal`, style: 8 };
        }
        const method = column.aggregate ?? defaultAggregate(column.type);
        return {
          value: undefined,
          column,
          style: 8,
          formula: method
            ? xlsxFormulas(method, index, firstDataRow, lastDataRow)
            : undefined,
        };
      }),
      outline,
      height: 22,
    });
  };

  writeRows(node, 0);
  for (const child of node.children ?? []) {
    writeGroup(child, 1);
  }

  const lastRow = Math.max(1, rows.length);
  const lastColumn = columnName(Math.max(0, columns.length - 1));
  const sheetData = rows
    .map((row, rowIndex) => {
      const number = rowIndex + 1;
      const cells = row.cells
        .map((cell, columnIndex) => {
          const reference = `${columnName(columnIndex)}${number}`;
          return cellXml(
            reference,
            cell.value,
            cell.column,
            cell.style,
            cell.formula,
          );
        })
        .join("");
      const attributes = [
        `r="${number}"`,
        row.outline ? `outlineLevel="${Math.min(7, row.outline)}"` : "",
        row.height ? `ht="${row.height}" customHeight="1"` : "",
        row.hidden ? 'hidden="1"' : "",
      ]
        .filter(Boolean)
        .join(" ");
      return `<row ${attributes}>${cells}</row>`;
    })
    .join("");
  const widths = columns
    .map((column, index) => {
      const width = Math.max(9, Math.min(48, (column.width ?? 160) / 8));
      const number = index + 1;
      return `<col min="${number}" max="${number}" width="${width.toFixed(
        2,
      )}" customWidth="1"/>`;
    })
    .join("");
  const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetPr><outlinePr summaryBelow="1"/></sheetPr>
  <dimension ref="A1:${lastColumn}${lastRow}"/>
  <sheetViews><sheetView tabSelected="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
  <sheetFormatPr defaultRowHeight="18"/>
  <cols>${widths}</cols>
  <sheetData>${sheetData}</sheetData>
  <autoFilter ref="A1:${lastColumn}1"/>
  <pageMargins left="0.5" right="0.5" top="0.75" bottom="0.75" header="0.3" footer="0.3"/>
</worksheet>`;
  return { xml, name: node.name };
}

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function write16(view: DataView, offset: number, value: number) {
  view.setUint16(offset, value & 0xffff, true);
}

function write32(view: DataView, offset: number, value: number) {
  view.setUint32(offset, value >>> 0, true);
}

function zip(entries: readonly ZipEntry[]): Uint8Array {
  const local: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  const now = new Date();
  const dosTime =
    (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2);
  const dosDate =
    ((now.getFullYear() - 1980) << 9) |
    ((now.getMonth() + 1) << 5) |
    now.getDate();

  for (const entry of entries) {
    const name = encoder.encode(entry.name);
    const checksum = crc32(entry.data);
    const localHeader = new Uint8Array(30 + name.length);
    const localView = new DataView(localHeader.buffer);
    write32(localView, 0, 0x04034b50);
    write16(localView, 4, 20);
    write16(localView, 6, 0x0800);
    write16(localView, 8, 0);
    write16(localView, 10, dosTime);
    write16(localView, 12, dosDate);
    write32(localView, 14, checksum);
    write32(localView, 18, entry.data.byteLength);
    write32(localView, 22, entry.data.byteLength);
    write16(localView, 26, name.length);
    localHeader.set(name, 30);
    local.push(localHeader, entry.data);

    const centralHeader = new Uint8Array(46 + name.length);
    const centralView = new DataView(centralHeader.buffer);
    write32(centralView, 0, 0x02014b50);
    write16(centralView, 4, 20);
    write16(centralView, 6, 20);
    write16(centralView, 8, 0x0800);
    write16(centralView, 10, 0);
    write16(centralView, 12, dosTime);
    write16(centralView, 14, dosDate);
    write32(centralView, 16, checksum);
    write32(centralView, 20, entry.data.byteLength);
    write32(centralView, 24, entry.data.byteLength);
    write16(centralView, 28, name.length);
    write16(centralView, 30, 0);
    write16(centralView, 32, 0);
    write16(centralView, 34, 0);
    write16(centralView, 36, 0);
    write32(centralView, 38, 0);
    write32(centralView, 42, offset);
    centralHeader.set(name, 46);
    central.push(centralHeader);
    offset += localHeader.byteLength + entry.data.byteLength;
  }

  const centralSize = central.reduce((sum, part) => sum + part.byteLength, 0);
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  write32(endView, 0, 0x06054b50);
  write16(endView, 4, 0);
  write16(endView, 6, 0);
  write16(endView, 8, entries.length);
  write16(endView, 10, entries.length);
  write32(endView, 12, centralSize);
  write32(endView, 16, offset);
  write16(endView, 20, 0);

  const parts = [...local, ...central, end];
  const size = parts.reduce((sum, part) => sum + part.byteLength, 0);
  const output = new Uint8Array(size);
  let cursor = 0;
  for (const part of parts) {
    output.set(part, cursor);
    cursor += part.byteLength;
  }
  return output;
}

function contentType(sheetCount: number): string {
  const sheets = Array.from(
    { length: sheetCount },
    (_, index) =>
      `<Override PartName="/xl/worksheets/sheet${
        index + 1
      }.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
  ).join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
  <Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
  ${sheets}
</Types>`;
}

function stylesXml(): string {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="4">
    <numFmt numFmtId="164" formatCode="#,##0.00"/>
    <numFmt numFmtId="165" formatCode="$#,##0.00"/>
    <numFmt numFmtId="166" formatCode="0.0%"/>
    <numFmt numFmtId="167" formatCode="yyyy-mm-dd"/>
  </numFmts>
  <fonts count="4">
    <font><sz val="11"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="11"/><color rgb="FF1F2937"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="11"/><color rgb="FF111827"/><name val="Calibri"/><family val="2"/></font>
  </fonts>
  <fills count="4">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF3F4F6"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE9EBEF"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="3">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border><left/><right/><top/><bottom style="thin"><color rgb="FFD1D5DB"/></bottom><diagonal/></border>
    <border><left/><right/><top style="thin"><color rgb="FF9CA3AF"/></top><bottom/><diagonal/></border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="9">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="166" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="167" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>
    <xf numFmtId="0" fontId="3" fillId="0" borderId="2" xfId="0" applyFont="1" applyBorder="1"/>
  </cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
}

/** Build one worksheet per top-level export node, using grouped subtotal rows. */
export function buildDataGridXlsx(
  nodes: readonly DataGridExportNode[],
  columns: readonly DataGridColumn[],
  title = "Data export",
): Uint8Array {
  const used = new Set<string>();
  const sheets =
    nodes.length > 0
      ? nodes.map((node) => ({
          ...makeSheet(node, columns),
          name: sheetName(node.name, used),
        }))
      : [makeSheet({ name: "Data", rows: [] }, columns)].map((sheet) => ({
          ...sheet,
          name: sheetName(sheet.name, used),
        }));
  const entries: ZipEntry[] = [
    {
      name: "[Content_Types].xml",
      data: encoder.encode(contentType(sheets.length)),
    },
    {
      name: "_rels/.rels",
      data: encoder.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>`),
    },
    {
      name: "docProps/core.xml",
      data: encoder.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dc:title>${escapeXml(title)}</dc:title>
  <dc:creator>ui</dc:creator>
  <dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString()}</dcterms:created>
</cp:coreProperties>`),
    },
    {
      name: "docProps/app.xml",
      data: encoder.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">
  <Application>UI</Application>
</Properties>`),
    },
    {
      name: "xl/workbook.xml",
      data: encoder.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>${sheets
    .map(
      (sheet, index) =>
        `<sheet name="${escapeXml(sheet.name)}" sheetId="${
          index + 1
        }" r:id="rId${index + 1}"/>`,
    )
    .join("")}</sheets>
  <calcPr fullCalcOnLoad="1"/>
</workbook>`),
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      data: encoder.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${sheets
    .map(
      (_, index) =>
        `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${
          index + 1
        }.xml"/>`,
    )
    .join("")}
  <Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`),
    },
    { name: "xl/styles.xml", data: encoder.encode(stylesXml()) },
    ...sheets.map((sheet, index) => ({
      name: `xl/worksheets/sheet${index + 1}.xml`,
      data: encoder.encode(sheet.xml),
    })),
  ];
  return zip(entries);
}

export function xlsxFormulas(
  method: DataGridAggregate,
  columnIndex: number,
  startRow: number,
  endRow: number,
): string {
  const reference = `${columnName(columnIndex)}${startRow + 1}:${columnName(
    columnIndex,
  )}${endRow + 1}`;
  return `SUBTOTAL(${formulaFunction(method)},${reference})`;
}

