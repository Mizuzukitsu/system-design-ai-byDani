import { readFile, writeFile, mkdir, cp, readdir } from "node:fs/promises";

// Generate one runtime catalogue from the authored curriculum, never a second hand-maintained tree.
const curriculum = await readFile("CURRICULUM.md", "utf8");
const sections = [];
for (const block of curriculum.split(/^### /m).slice(1)) {
  const heading = block.split("\n")[0];
  const [, id, title] = heading.match(/^(\d+)\. (.+)$/);
  const records = [];
  for (const match of block.matchAll(
    /\| \[([LCAREP]\d{2}) · (.*?)\]\((.*?)\) \| (.*?) \| (.*?) \|/g,
  )) {
    const [, unit, name, source, prereqs, outcome] = match;
    const text = await readFile(source, "utf8");
    const sourceIds =
      text
        .match(/\*\*Technical references\*\*[^\n]*/)?.[0]
        .match(/\[([A-Z0-9]+)\]/g)
        ?.map((s) => s.slice(1, -1)) ?? [];
    records.push({
      id: unit,
      title: name,
      section: id,
      order: records.length + 1,
      outcome,
      prerequisites: prereqs.match(/[LCARE]\d{2}/g) ?? [],
      sources: sourceIds,
      source,
      route: `#/learn/${unit}/${unit === "C04" ? "ask" : unit === "L01" ? "predict" : "brief"}`,
      assessment: unit.startsWith("P") ? "case" : "check",
    });
  }
  sections.push({ id, title, records });
}
const all = sections.flatMap((s) => s.records);
if (
  sections.length !== 6 ||
  all.length !== 48 ||
  new Set(all.map((r) => r.id)).size !== 48
)
  throw Error("Invalid curriculum catalogue");
const seen = new Set();
for (const record of all) {
  for (const prerequisite of record.prerequisites)
    if (!seen.has(prerequisite))
      throw Error(
        `Missing or forward prerequisite: ${record.id}/${prerequisite}`,
      );
  seen.add(record.id);
}
await mkdir("src", { recursive: true });
await writeFile("src/catalogue.json", JSON.stringify(sections, null, 2) + "\n");
await mkdir("public/fonts", { recursive: true });
const study = await readFile("AI-Systems-Lesson-Study.html", "utf8");
const font = study.match(/data:font\/woff2;base64,([A-Za-z0-9+/=]+)/)?.[1];
const license = study.match(/\/\*(Copyright[\s\S]*?)\*\//)?.[1];
if (!font || !license) throw Error("Missing local licensed font");
await writeFile(
  "public/fonts/jetbrains-mono.woff2",
  Buffer.from(font, "base64"),
);
await writeFile("public/fonts/OFL.txt", license);
for (const dir of ["lessons", "practice", "skills", "fixtures"])
  await cp(dir, `public/${dir}`, { recursive: true });
for (const file of await readdir(".")) {
  if (file.endsWith(".md") || file === "AI-Systems-Lesson-Study.html")
    await cp(file, `public/${file}`);
}
console.log(
  `Generated ${all.length} catalogue records, checked prerequisites, copied local font and source briefs.`,
);
