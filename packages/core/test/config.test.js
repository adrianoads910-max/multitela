import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { detectProject, buildConfig, validateConfig, loadConfig, CONFIG_FILE } from "../src/index.js";

function withProject(files, fn) {
  const dir = mkdtempSync(join(tmpdir(), "multitela-test-"));
  try {
    for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), JSON.stringify(content));
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("detecta um app Expo com scheme e pacote Android", () => {
  withProject(
    {
      "package.json": { name: "meu-app", dependencies: { expo: "~57.0.0", "expo-router": "~57.0.0" } },
      "app.json": { expo: { scheme: "meuapp", android: { package: "com.exemplo.meuapp" } } },
    },
    (dir) => {
      const d = detectProject(dir);
      assert.equal(d.expo, true);
      assert.equal(d.expoRouter, true);
      assert.equal(d.scheme, "meuapp");
      assert.equal(d.androidPackage, "com.exemplo.meuapp");
      const config = buildConfig(d, { webUrl: "http://localhost:3004" });
      assert.deepEqual(config.android, { package: "com.exemplo.meuapp", scheme: "meuapp", navigate: "expo-agent-cli" });
      assert.deepEqual(validateConfig(config), []);
    },
  );
});

test("projeto só web não ganha bloco android", () => {
  withProject({ "package.json": { name: "site", dependencies: { next: "15.0.0" } } }, (dir) => {
    const config = buildConfig(detectProject(dir));
    assert.equal(config.android, undefined);
    assert.deepEqual(validateConfig(config), []);
  });
});

test("aponta os campos inválidos", () => {
  const problems = validateConfig({ web: { url: "localhost" }, engine: "vm", metro: 0, android: { package: "app", navigate: "deep-link" } });
  assert.equal(problems.length, 5);
});

test("loadConfig avisa quando falta o arquivo", () => {
  withProject({}, (dir) => {
    const { config, problems } = loadConfig(dir);
    assert.equal(config, null);
    assert.match(problems[0], new RegExp(CONFIG_FILE));
  });
});
