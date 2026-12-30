import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";

const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "college-lms-node-lab-"));
const filePath = path.join(temporaryDirectory, "student-buffer.txt");
const payload = Buffer.from(JSON.stringify({
  studentName: "Node Lab Student",
  department: "Computer Science",
  marks: 82
}));
fs.writeFileSync(filePath, payload);

const text = fs.readFileSync(filePath, "utf8");
const streamed = Readable.from([text]).pipe(process.stdout);
streamed.on("end", () => {
  fs.rmSync(temporaryDirectory, { recursive: true, force: true });
});
