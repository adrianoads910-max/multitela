import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const CONFIG_FILE = "multitela.config.json";

const ENGINES = ["auto", "redroid", "emulator", "usb"];

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return null;
  }
}

/**
 * Olha a pasta do projeto e descobre o que der sem executar nada:
 * se é Expo, o scheme de deep link e o pacote Android.
 * `app.config.js` / `app.config.ts` não são lidos (exigiriam executar código).
 */
export function detectProject(dir) {
  const pkg = readJson(join(dir, "package.json")) ?? {};
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const appJson = readJson(join(dir, "app.json"));
  const expoConfig = appJson?.expo ?? appJson ?? null;
  const hasDynamicConfig = ["app.config.js", "app.config.ts"].some((f) => existsSync(join(dir, f)));

  return {
    name: pkg.name ?? null,
    expo: Boolean(deps.expo),
    expoRouter: Boolean(deps["expo-router"]),
    scheme: typeof expoConfig?.scheme === "string" ? expoConfig.scheme : null,
    androidPackage: expoConfig?.android?.package ?? null,
    hasDynamicConfig,
  };
}

/** Monta a configuração inicial a partir do que foi detectado. */
export function buildConfig(detected, options = {}) {
  const config = {
    web: { url: options.webUrl ?? "http://localhost:3000" },
    engine: "auto",
    metro: 8081,
  };
  if (detected.androidPackage || detected.expo) {
    config.android = {
      package: detected.androidPackage ?? "com.exemplo.app",
      scheme: detected.scheme ?? null,
      navigate: detected.expo ? "expo-agent-cli" : "deep-link",
    };
  }
  config.routes = null;
  return config;
}

/** Devolve a lista de problemas encontrados (vazia quando está tudo certo). */
export function validateConfig(config) {
  const problems = [];
  if (!config || typeof config !== "object") return ["O arquivo não contém um objeto JSON."];
  try {
    const url = new URL(config.web?.url);
    if (!/^https?:$/.test(url.protocol)) problems.push("web.url precisa começar com http:// ou https://.");
  } catch {
    problems.push("web.url está faltando ou não é um endereço válido (ex.: http://localhost:3000).");
  }
  if (config.engine !== undefined && !ENGINES.includes(config.engine)) {
    problems.push(`engine precisa ser um destes: ${ENGINES.join(", ")}.`);
  }
  if (config.metro !== undefined && !(Number.isInteger(config.metro) && config.metro > 0 && config.metro < 65536)) {
    problems.push("metro precisa ser o número da porta do Metro (ex.: 8081).");
  }
  if (config.android) {
    if (!/^[a-zA-Z][\w]*(\.[a-zA-Z][\w]*)+$/.test(config.android.package ?? "")) {
      problems.push("android.package precisa ser o pacote do app (ex.: com.exemplo.app).");
    }
    if (config.android.navigate === "deep-link" && !config.android.scheme) {
      problems.push("android.scheme é obrigatório quando a navegação é por deep link.");
    }
  }
  return problems;
}

/** Lê e valida o multitela.config.json da pasta. */
export function loadConfig(dir) {
  const path = join(dir, CONFIG_FILE);
  if (!existsSync(path)) return { path, config: null, problems: [`Não encontrei ${CONFIG_FILE} nesta pasta. Rode "multitela init".`] };
  const config = readJson(path);
  if (config === null) return { path, config: null, problems: [`${CONFIG_FILE} não é um JSON válido.`] };
  return { path, config, problems: validateConfig(config) };
}
