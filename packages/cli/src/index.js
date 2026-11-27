import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
// Import relativo de propósito: ao rodar com `npx github:...`, o npm não liga os workspaces do pacote.
import { CONFIG_FILE, buildConfig, detectProject, loadConfig } from "../../core/src/index.js";

const VERSION = JSON.parse(readFileSync(new URL("../../../package.json", import.meta.url), "utf8")).version;

const HELP = `multitela ${VERSION}

Uso: multitela <comando> [opções]

Comandos:
  init       Cria o ${CONFIG_FILE} detectando o projeto (Expo, scheme, pacote Android)
  check      Valida o ${CONFIG_FILE} desta pasta
  start      Liga o agente e abre o painel                     (em construção)
  install    Liga o início automático do agente no login       (em construção)

Opções do init:
  --web-url <url>   Endereço do site em desenvolvimento (padrão: http://localhost:3000)
  --print           Mostra a configuração sem gravar o arquivo
  --force           Sobrescreve um ${CONFIG_FILE} existente

  -v, --version     Mostra a versão
  -h, --help        Mostra esta ajuda`;

function option(args, name) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}

function init(args, { cwd, out, err }) {
  const webUrl = option(args, "--web-url");
  const detected = detectProject(cwd);
  const config = buildConfig(detected, { webUrl });
  const json = JSON.stringify(config, null, 2) + "\n";

  if (args.includes("--print")) {
    out(json.trimEnd());
    return 0;
  }
  const path = join(cwd, CONFIG_FILE);
  if (existsSync(path) && !args.includes("--force")) {
    err(`${CONFIG_FILE} já existe. Use --force para sobrescrever ou --print para só ver o resultado.`);
    return 1;
  }
  writeFileSync(path, json);
  out(`✓ ${CONFIG_FILE} criado`);
  out(detected.expo ? `  App Expo detectado${detected.androidPackage ? ` (${detected.androidPackage})` : ""}` : "  Nenhum app Expo detectado: só as telas web");
  if (detected.hasDynamicConfig) out("  Aviso: há app.config.js/ts; confira android.package e android.scheme à mão.");
  if (!webUrl) out("  Confira web.url: usei http://localhost:3000.");
  return 0;
}

function check({ cwd, out, err }) {
  const { path, problems } = loadConfig(cwd);
  if (problems.length) {
    err(`✗ ${path}`);
    for (const p of problems) err(`  - ${p}`);
    return 1;
  }
  out(`✓ ${path} está válido`);
  return 0;
}

export async function run(args, io) {
  const [command, ...rest] = args;
  switch (command) {
    case undefined:
    case "-h":
    case "--help":
    case "help":
      io.out(HELP);
      return 0;
    case "-v":
    case "--version":
      io.out(VERSION);
      return 0;
    case "init":
      return init(rest, io);
    case "check":
      return check(io);
    case "start":
    case "install":
      io.err(`"multitela ${command}" ainda está em construção. Acompanhe em https://github.com/adrianoads910-max/multitela`);
      return 1;
    default:
      io.err(`Comando desconhecido: ${command}\n`);
      io.out(HELP);
      return 1;
  }
}
