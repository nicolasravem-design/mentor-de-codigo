"use strict";
/**
 * Lanza un VS Code aislado con la extensión cargada y ejecuta test/vscode/suite.js dentro.
 *   npm run test:vscode                         (descarga VS Code si hace falta)
 *   VSCODE_EXE="C:/ruta/Code.exe" npm run test:vscode   (usa un VS Code ya instalado)
 */
const os = require("os");
const fs = require("fs");
const path = require("path");
const { runTests } = require("@vscode/test-electron");

async function main() {
  const extensionDevelopmentPath = path.resolve(__dirname, "..", "..");
  const temporal = fs.mkdtempSync(path.join(os.tmpdir(), "mentor-vscode-"));
  try {
    await runTests({
      extensionDevelopmentPath,
      extensionTestsPath: path.resolve(__dirname, "suite.js"),
      vscodeExecutablePath: process.env.VSCODE_EXE || undefined,
      launchArgs: [
        path.resolve(extensionDevelopmentPath, "..", "ejemplos"),
        "--disable-extensions",
        `--user-data-dir=${path.join(temporal, "datos")}`,
        `--extensions-dir=${path.join(temporal, "extensiones")}`,
      ],
    });
  } catch (e) {
    console.error("Los tests de integración han fallado:", e);
    process.exitCode = 1;
  } finally {
    try {
      fs.rmSync(temporal, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
    } catch {
      // En Windows, VS Code puede tardar en liberar los archivos; la carpeta temporal se limpiará sola.
    }
  }
}

main();
