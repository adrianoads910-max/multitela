<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/multitela-horizontal-escuro.svg">
    <img alt="Multitela" src="assets/brand/multitela-horizontal-claro.svg" height="64">
  </picture>
</p>

# Multitela

Veja o seu site em vários tamanhos **e o app nativo de verdade** lado a lado, com as rotas sincronizadas.

Ferramentas como o Responsively mostram o site em vários tamanhos, mas a "versão celular" é só o site encolhido. Se o projeto também tem um app React Native ou Expo, o que você quer ver no celular é **o app**. A Multitela coloca as telas web e o Android rodando o app no mesmo painel. Quando você navega no site, o app abre a tela equivalente.

> **Estado:** em construção. Hoje funcionam `multitela init` e `multitela check`. O painel e o agente vêm a seguir (veja o [roteiro](#roteiro)).

## Como funciona

```
 Navegador ou app instalado (PWA): http://localhost:4300
 ┌────────────────────────────────────────────────────────┐
 │  [site 1440px]   [site 820px]     [vídeo do Android]   │
 └────────┬───────────────┬──────────────────┬────────────┘
          │ site via proxy                   │ toques, rotas, tema, capturas
 ┌────────┴───────────────┴──────────────────┴────────────┐
 │  Agente local (npx multitela)                          │
 │  serve o painel · proxy do site · mapa de rotas        │
 │  transmite a tela (scrcpy) · controla o Android (adb)  │
 └──────────┬───────────────────────────────┬─────────────┘
            ▼                               ▼
   Seu site em desenvolvimento      Android: emulador, Redroid ou celular
                                    rodando o app ligado ao Metro
```

- **Telas web:** o site em vários tamanhos, que você muda arrastando a borda, como no Responsively. O agente serve o site pelo mesmo endereço do painel (proxy), para o painel saber em que rota cada tela está e para o login funcionar.
- **App nativo:** o Android de verdade, transmitido ao vivo. Um clique no painel vira um toque no aparelho.
- **Rotas sincronizadas:** a troca de rota no site abre a tela equivalente no app, pelo `@expo/agent-cli navigate` em projetos Expo ou por deep link (`adb shell am start -d`) nos demais.
- **Onde o Android roda:** celular por USB (mais leve), Redroid em Docker (Linux) ou emulador sem janela (Mac, Linux e Windows). A opção `auto` usa o primeiro que encontrar.
- **iPhone:** pelo Simulador do Xcode, só no macOS.

## Uso

Requisitos: Node 20 ou mais novo. Para o app nativo: `adb`, [scrcpy](https://github.com/Genymobile/scrcpy) e um aparelho Android (celular, emulador ou Redroid).

```bash
# na pasta do seu projeto
npx github:adrianoads910-max/multitela init --web-url http://localhost:3000
npx github:adrianoads910-max/multitela check
```

O `init` detecta se o projeto é Expo e lê o `scheme` e o pacote Android do `app.json`. Use `--print` para ver o resultado sem gravar o arquivo.

## Configuração

`multitela.config.json`, na raiz do projeto:

```json
{
  "web": { "url": "http://localhost:3000" },
  "engine": "auto",
  "metro": 8081,
  "android": {
    "package": "com.exemplo.meuapp",
    "scheme": "meuapp",
    "navigate": "expo-agent-cli"
  },
  "routes": "./multitela.routes.json"
}
```

| Campo | O que é |
|---|---|
| `web.url` | Endereço do site em desenvolvimento |
| `engine` | Onde o Android roda: `auto`, `redroid`, `emulator` ou `usb` |
| `metro` | Porta do Metro |
| `android.package` | Pacote do app (`applicationId`) |
| `android.scheme` | Scheme de deep link, obrigatório com `navigate: "deep-link"` |
| `android.navigate` | `expo-agent-cli` (projetos Expo) ou `deep-link` |
| `routes` | Opcional. Arquivo com o mapa de rotas web ↔ app. Sem ele, a Multitela tenta a mesma rota nos dois |

Mapa de rotas ([exemplo](examples/multitela.routes.json)); `native: null` marca uma página que não existe no app:

```json
[
  { "web": "/clientes", "native": "/mais/clientes" },
  { "web": "/relatorios", "native": null }
]
```

## Estrutura

| Pacote | Papel |
|---|---|
| [`packages/core`](packages/core) | Agente: configuração, mapa de rotas, `adb`, scrcpy e proxy |
| [`packages/ui`](packages/ui) | Painel: telas web, app nativo, atividade e configurações. Instalável como PWA |
| [`packages/cli`](packages/cli) | Comando `multitela` |
| [`assets/brand`](assets/brand) | Logo, ícones do PWA e a animação de carregamento (`multitela-loading.html`) |

Os pacotes importam uns aos outros por caminho relativo, porque o `npx github:...` não liga os workspaces.

## Desenvolvimento

```bash
git clone git@github.com:adrianoads910-max/multitela.git
cd multitela
npm test                                  # testes (node --test)
node packages/cli/bin/multitela.js --help
```

## Roteiro

1. **Agente e painel:** `multitela start` serve o painel em `localhost:4300`, faz o proxy do site e mostra as telas web redimensionáveis.
2. **Android:** liga o motor escolhido, transmite a tela com o scrcpy, repassa os toques e sincroniza as rotas.
3. **PWA e início automático:** `multitela install` registra o agente no login (systemd, launchd ou Agendador de Tarefas) e o painel pode ser instalado como app.
4. **iPhone no macOS:** o Simulador do Xcode no mesmo painel.

## Licença

[MIT](LICENSE)
