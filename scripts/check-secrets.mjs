// Stops keys and guest lists from being committed.
// Reads the files Git tracks or would add, so run it inside the repository.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { basename } from "node:path";

const files = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"])
  .toString()
  .split("\0")
  .filter((f) => f && existsSync(f) && statSync(f).isFile() && f !== "package-lock.json");

const FORBIDDEN_FILES = [
  [/^\.env(?!\.example$)/, "environment file"],
  [/\.(csv|xlsx?|sqlite|db|dump|backup)$/i, "data file that may hold guest details"],
  [/\.(pem|key|p12)$/i, "private key file"],
];
const FORBIDDEN_TEXT = [
  [/\bsb_secret_[A-Za-z0-9_-]{10,}/, "Supabase secret key"],
  [/\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/, "signed token or legacy Supabase key"],
  [/-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/, "private key"],
  [/\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})/, "GitHub token"],
  [/postgres(?:ql)?:\/\/[^\s:@/]+:[^\s@/]+@(?!localhost|127\.0\.0\.1)/, "database address with a password"],
];

const problems = [];
for (const file of files) {
  for (const [pattern, what] of FORBIDDEN_FILES) {
    if (pattern.test(basename(file))) problems.push(`${file}: ${what}`);
  }
  if (statSync(file).size > 2_000_000) {
    problems.push(`${file}: larger than 2 MB, upload photos to Supabase instead`);
    continue;
  }
  const text = readFileSync(file, "utf8");
  for (const [pattern, what] of FORBIDDEN_TEXT) {
    // The value itself is never printed.
    if (pattern.test(text)) problems.push(`${file}: ${what}`);
  }
}

if (problems.length > 0) {
  console.error(`Do not commit these:\n- ${problems.join("\n- ")}`);
  process.exit(1);
}
console.log(`No secrets found in ${files.length} files.`);
