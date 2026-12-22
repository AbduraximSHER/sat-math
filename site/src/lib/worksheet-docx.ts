import { mathParts } from "@/lib/math-text";
import type { WorksheetSection } from "@/lib/worksheet";
import { zip } from "@/lib/zip";

export type Answers = Record<string, Record<string, string>>;

export type WorksheetDoc = {
  title: string;
  subtitle: string;
  sections: WorksheetSection[];
  lang: "both" | "en" | "uz";
  compact: boolean;
  /** Lesson code → question id → answer. Null leaves the answer page out. */
  answers: Answers | null;
};

const MAIN = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PACKAGE = "http://schemas.openxmlformats.org/package/2006";
const TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml";
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const PAGE = '<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1020" w:right="1020" w:bottom="1020" w:left="1020" w:header="500" w:footer="500" w:gutter="0"/>';
const TEXT_WIDTH = 11906 - 2 * 1020;

const esc = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

type Style = { bold?: boolean; italic?: boolean; color?: string };

function run(text: string, style: Style = {}, sup = false): string {
  const props =
    (style.bold ? "<w:b/>" : "") +
    (style.italic ? "<w:i/>" : "") +
    (style.color ? `<w:color w:val="${style.color}"/>` : "") +
    (sup ? '<w:vertAlign w:val="superscript"/>' : "");
  const body = text
    .split("\n")
    .map((line) => `<w:t xml:space="preserve">${esc(line)}</w:t>`)
    .join("<w:br/>");
  return `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ""}${body}</w:r>`;
}

/** Text with ^ exponents as Word superscripts. */
function math(text: string, style: Style = {}): string {
  return mathParts(text)
    .map((part) => (typeof part === "string" ? run(part, style) : run(part.sup, style, true)))
    .join("");
}

const para = (content: string, props = "") => `<w:p>${props ? `<w:pPr>${props}</w:pPr>` : ""}${content}</w:p>`;

const columns = (count: number) => `<w:cols w:num="${count}" w:space="560"/>`;
const sectionBreak = (count: number) =>
  para("", `<w:spacing w:after="0" w:line="20" w:lineRule="exact"/><w:sectPr><w:footerReference w:type="default" r:id="rId2"/><w:type w:val="continuous"/>${PAGE}${columns(count)}</w:sectPr>`);

const INDENT = '<w:tabs><w:tab w:val="left" w:pos="480"/></w:tabs>';
const HANGING = '<w:ind w:left="480" w:hanging="480"/>';
const FLUSH = '<w:ind w:left="480"/>';

function question(number: number, item: WorksheetSection["items"][number], doc: WorksheetDoc): string {
  const first = doc.lang === "uz" ? item.promptUz : item.promptEn;
  const lines = [
    para(
      `${run(`${number}.`, { bold: true })}<w:r><w:tab/></w:r>${math(first)}`,
      `<w:keepNext/><w:keepLines/>${INDENT}<w:spacing w:before="120" w:after="40"/>${HANGING}`,
    ),
  ];
  if (doc.lang === "both") {
    lines.push(
      para(math(item.promptUz, { color: "1F5F56" }), `<w:keepNext/><w:keepLines/><w:spacing w:after="40"/>${FLUSH}`),
    );
  }
  const gap = doc.compact ? 60 : 1100;
  lines.push(
    para(
      run(`Javob: ${"_".repeat(doc.compact ? 14 : 24)}`, { color: "6B7280" }),
      `<w:keepLines/><w:spacing w:before="${gap}" w:after="100"/>${FLUSH}`,
    ),
  );
  return lines.join("");
}

function answerTable(cells: string[]): string {
  const longest = Math.max(...cells.map((cell) => cell.length));
  const across = longest > 34 ? 2 : longest > 20 ? 3 : 4;
  const rows = Math.ceil(cells.length / across);
  const width = Math.floor(TEXT_WIDTH / across);
  const border = (side: string) => `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="C9CED6"/>`;
  const borders = ["top", "left", "bottom", "right", "insideH", "insideV"].map(border).join("");
  const body = Array.from({ length: rows }, (_, row) => {
    // Read down each column, like the questions.
    const tds = Array.from({ length: across }, (_, col) => {
      const index = col * rows + row;
      const cell = cells[index];
      const [number, ...rest] = cell ? cell.split("\t") : [];
      const content = cell ? `${run(`${number}. `, { bold: true })}${math(rest.join(" "))}` : "";
      return `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/></w:tcPr>${para(content, '<w:spacing w:before="30" w:after="30"/>')}</w:tc>`;
    }).join("");
    return `<w:tr><w:trPr><w:cantSplit/></w:trPr>${tds}</w:tr>`;
  }).join("");
  const grid = `<w:gridCol w:w="${width}"/>`.repeat(across);
  return `<w:tbl><w:tblPr><w:tblW w:w="${width * across}" w:type="dxa"/><w:tblBorders>${borders}</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${grid}</w:tblGrid>${body}</w:tbl>`;
}

const localAnswer = (answer: string, lang: WorksheetDoc["lang"]) =>
  lang === "en" ? answer : answer.replace(/ or /g, " yoki ");

const heading = (section: WorksheetSection, lang: WorksheetDoc["lang"]) =>
  `${section.code}. ${lang === "en" ? section.titleEn : section.titleUz}`;

function documentXml(doc: WorksheetDoc): string {
  const several = doc.sections.length > 1;
  const cols = doc.compact ? 2 : 1;
  const half = Math.floor(TEXT_WIDTH / 2);
  const out = [
    para(run(doc.title), '<w:pStyle w:val="Title"/>'),
    para(run(doc.subtitle, { color: "6B7280" }), '<w:spacing w:after="160"/>'),
    para(
      `${run(`Ism: ${"_".repeat(32)}`)}<w:r><w:tab/></w:r>${run(`Sana: ${"_".repeat(18)}`)}`,
      `<w:tabs><w:tab w:val="left" w:pos="${half + 600}"/></w:tabs><w:spacing w:after="120"/>`,
    ),
    sectionBreak(1),
  ];
  let number = 0;
  const keyed: { section: WorksheetSection; cells: string[] }[] = [];
  for (const section of doc.sections) {
    if (several) out.push(para(run(heading(section, doc.lang)), '<w:pStyle w:val="Heading1"/>'));
    const cells: string[] = [];
    for (const item of section.items) {
      number += 1;
      out.push(question(number, item, doc));
      cells.push(`${number}\t${localAnswer(doc.answers?.[section.code]?.[item.id] ?? "—", doc.lang)}`);
    }
    keyed.push({ section, cells });
  }
  out.push(sectionBreak(cols));
  if (doc.answers) {
    out.push(para(run("Javoblar · O'qituvchi uchun"), '<w:pStyle w:val="Title"/><w:pageBreakBefore/>'));
    for (const { section, cells } of keyed) {
      if (several) out.push(para(run(heading(section, doc.lang)), '<w:pStyle w:val="Heading1"/>'));
      out.push(answerTable(cells));
    }
    out.push(para("", '<w:spacing w:after="0"/>'));
  }
  return `${HEAD}<w:document xmlns:w="${MAIN}" xmlns:r="${REL}"><w:body>${out.join("")}<w:sectPr><w:footerReference w:type="default" r:id="rId2"/><w:type w:val="continuous"/>${PAGE}${columns(1)}</w:sectPr></w:body></w:document>`;
}

const STYLES = `${HEAD}<w:styles xmlns:w="${MAIN}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri" w:eastAsia="Calibri"/><w:sz w:val="23"/><w:szCs w:val="23"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:after="60"/></w:pPr><w:rPr><w:b/><w:color w:val="1D3A4C"/><w:sz w:val="34"/><w:szCs w:val="34"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="80"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:color w:val="1F6F64"/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr></w:style></w:styles>`;

const FOOTER = `${HEAD}<w:ftr xmlns:w="${MAIN}"><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>`;

/** The worksheet as a .docx file: plain Word paragraphs, so a teacher can edit every question. */
export function worksheetDocx(doc: WorksheetDoc): Uint8Array<ArrayBuffer> {
  return zip([
    {
      name: "[Content_Types].xml",
      text: `${HEAD}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${TYPE}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${TYPE}.styles+xml"/><Override PartName="/word/footer1.xml" ContentType="${TYPE}.footer+xml"/></Types>`,
    },
    {
      name: "_rels/.rels",
      text: `${HEAD}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="word/document.xml"/></Relationships>`,
    },
    {
      name: "word/_rels/document.xml.rels",
      text: `${HEAD}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${REL}/styles" Target="styles.xml"/><Relationship Id="rId2" Type="${REL}/footer" Target="footer1.xml"/></Relationships>`,
    },
    { name: "word/document.xml", text: documentXml(doc) },
    { name: "word/styles.xml", text: STYLES },
    { name: "word/footer1.xml", text: FOOTER },
  ]);
}
