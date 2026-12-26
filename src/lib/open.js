import { spawn } from "node:child_process";
import { resolve } from "node:path";

export function openCommand(filePath, os = process.platform) {
  if (typeof filePath !== "string" || filePath.length === 0 || filePath.includes("\0")) {
    throw new Error("openCommand requires a non-empty file path without null bytes");
  }
  const absolutePath = resolve(filePath);
  if (os === "darwin") return { command: "open", args: [absolutePath] };
  if (os === "win32") return { command: "explorer.exe", args: [absolutePath] };
  return { command: "xdg-open", args: [absolutePath] };
}

export function openLocalFile(filePath) {
  const { command, args } = openCommand(filePath);
  const child = spawn(command, args, { detached: true, stdio: "ignore" });
  child.on("error", () => {});
  child.unref();
}
