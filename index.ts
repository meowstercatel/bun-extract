import { mkdirSync } from "fs";
if (process.argv.length < 3) {
  console.error(
    "Usage: bun run index.ts path/to/binary.exe path/to/output/directory",
  );
  process.exit(1);
}
const INPUT_FILE = process.argv[2];
const OUTPUT_DIR = process.argv[3] || "./output";

const file = Bun.file(INPUT_FILE!);
const buffer = Buffer.from(await file.arrayBuffer());

const searchString = "B:/~BUN/root";
const searchBuffer = Buffer.from(searchString, "utf-8");

interface ExtractedFile {
  path: string;
  fileName: string;
  dataStart: number;
}

let files: ExtractedFile[] = [];

let index = 0;
while ((index = buffer.indexOf(searchBuffer, index)) !== -1) {
  if (index > 0 && buffer[index - 1] !== 0) {
    index += 1;
    continue;
  }

  const nullByteIndex = buffer.indexOf(0, index);
  if (nullByteIndex === -1) break;

  const fullPath = buffer.toString("utf-8", index, nullByteIndex);
  const fileName = fullPath.split("/").pop() || "unknown";

  const dataStart = nullByteIndex + 1;

  if (fullPath !== "B:/~BUN/root/" && fileName !== "") {
    files.push({
      path: fullPath,
      fileName,
      dataStart,
    });
  }

  index = dataStart;
}

mkdirSync(OUTPUT_DIR, { recursive: true });
for (const currentFile of files) {
  let dataEnd = buffer.indexOf(0, currentFile.dataStart);

  if (dataEnd === -1) {
    dataEnd = buffer.length;
  }
  const fileData = buffer.subarray(currentFile.dataStart, dataEnd);

  await Bun.write(`${OUTPUT_DIR}/${currentFile.fileName}`, fileData);
  console.log(
    `Extracted: ${OUTPUT_DIR}${currentFile.fileName} (${fileData.length} bytes)`,
  );
}
