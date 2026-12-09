# Лимиты OpenCode Go

**Языки:** русский · [English](#english)

Бандл DSH, который показывает, сколько из лимитов подписки OpenCode Go израсходовано.

## Установка

Репозиторий — это бандл DSH: `package.json` объявляет патч бандла, Host-часть (`index.js`) отдаёт данные об использовании, а браузерная часть (`client.js`) рисует плашку.

1. Клонируйте репозиторий в любое место на диске.
2. Установите каталог в профиль DSH: **Настройки → Плагины → Добавить плагин** и выберите склонированный каталог, либо из CLI: `dsh plugin --profile <профиль> add <путь>`.
3. Убедитесь, что настроен маршрут модели `opencode-go` (плагин резолвит тот же ключ, что и его параметр `apiKeyEnv` — `OPENCODE_GO_API_KEY`), и перезагрузите Web GUI.

Проверено на DeepSeek Harness `0.2.2-rc.5`.

## Что делает

- **Плашка в композере.** Компактная плашка `Go` в строке показателей композера — это строка сразу под полем ввода, рядом со статистикой сессии и индикатором контекста — показывает три лимита Go: пятичасовой (`5 ч`), недельный (`нед.`) и месячный (`мес.`) в процентах. Цвет процента зависит от состояния: зелёный ниже 75 %, янтарный с 75 %, красный с 90 % или сразу, как только эндпоинт сообщает `rate-limited`.
- **Панель подробностей.** По клику над плашкой открывается привязанная к ней панель с точными процентами по каждому лимиту, отметкой о достижении лимита и временем сброса в местном часовом поясе браузера. Кнопка обновления перечитывает эндпоинт сразу; иначе плашка обновляется раз в минуту, пока страница видима. Панель закрывается по Escape или клику вне её, а кнопка закрытия возвращает фокус на плашку.
- **Инструмент для агента.** `opencode_go_limits` отдаёт модели те же метры, так что вопрос «какие у меня лимиты OpenCode Go?» в чате работает и без панели.

Плашка рендерится вместе с композером сессии. На пустом стартовом экране новой сессии хост не рендерит эту строку показателей, поэтому плашка появляется, когда у сессии есть строка композера.

Если обновление не удалось, последние удачные показания остаются на экране, а панель помечает их как `не обновлено` вместо того, чтобы заменять ошибкой.

## Демонстрация

![Плашка Go в строке показателей под полем ввода](assets/demo.gif)

Реальный кадр интерфейса: плашка `Go` с тремя лимитами в строке показателей под полем ввода (5 ч — 5 %, нед. — 5 %, мес. — 4 % на момент снимка). Анимация приближает плашку и подсвечивает её; по клику на плашку открывается панель с точными процентами и временем сброса.

## Откуда данные

Host-часть вызывает `https://opencode.ai/inference/go/v1/usage` со ссылкой на credential `OPENCODE_GO_API_KEY` — той же, что использует маршрут модели `opencode-go` в этом профиле (`apiKeyEnv` в конфигурации провайдера моделей). Ключ резолвится на каждый запрос через хранилище credential-ов DSH (с откатом на переменные окружения процесса) и никогда не попадает на страницу: браузер читает один same-origin JSON-ресурс `GET /opencode-go-limits/usage`, который отдаёт этот плагин.

Эндпоинт возвращает по одному метру на каждый лимит:

```json
{
  "usage": {
    "rolling": { "status": "ok", "percent": 30, "resetsAt": "2026-11-21T15:00:00.000Z" },
    "weekly": { "status": "rate-limited", "percent": 100, "resetsAt": "2026-11-23T00:00:00.000Z" },
    "monthly": { "status": "ok", "percent": 50, "resetsAt": "2026-12-01T00:00:00.000Z" }
  }
}
```

## Настройка

Не требуется. Бандл использует фиксированные ссылку на credential и эндпоинт, указанные выше; менять ссылку в `index.js` нужно только если маршрут модели переименован.

## Требования и ограничения

- Нужна активная подписка Go, Go Plus или Go Teams. Без неё эндпоинт отвечает HTTP 403 `EntitlementError`, и панель показывает «Лимиты недоступны» с сообщением от сервиса.
- Если `OPENCODE_GO_API_KEY` не резолвится, панель сообщает, что ключ не найден, и называет ссылку. Маршрут модели сообщает то же состояние как `MISSING_CREDENTIAL`.
- Каждый запрос уходит с этой машины на `opencode.ai`; больше ничего не отправляется. Ответы кэшируются на 20 секунд, чтобы обновление или вторая вкладка не удваивали трафик.
- Плашка опрашивает эндпоинт, только пока страница открыта и плагин включён. Если выключить плагин, исчезнут плашка, маршрут и инструмент.
- У HTTP-ресурса нет собственной аутентификации: он доступен всему, что может достучаться до веб-листенера DSH. Он отдаёт три процента и время сброса, но никогда — ключ. Держите листенер на loopback, как в штатных профилях.

---

## English

### OpenCode Go limits

A DSH bundle that shows how much of one OpenCode Go subscription allowance is used.

#### Install

This repository is a DSH bundle: `package.json` declares the bundle patch, the Host half (`index.js`) serves the usage data, and the browser half (`client.js`) renders the chip.

1. Clone the repository anywhere on disk.
2. Install the directory into a DSH profile: **Settings → Plugins → Add plugin**, pick the cloned directory, or from the CLI `dsh plugin --profile <profile> add <path>`.
3. Make sure the `opencode-go` model route is configured (its `apiKeyEnv` reference, `OPENCODE_GO_API_KEY`, is what the plugin resolves), then reload the Web GUI.

Tested with DeepSeek Harness `0.2.2-rc.5`.

#### What it does

- **Composer chip.** A compact `Go` chip in the composer readings row — the line directly below the message input, beside the session statistics and context meter — lists the three Go meters: 5-hour (`5 ч`), weekly (`нед.`) and monthly (`мес.`) used percentages. Percent colour follows the meter state: green below 75%, amber from 75%, red from 90% or as soon as the endpoint reports `rate-limited`.
- **Details panel.** Clicking the chip opens an anchored panel above it with the exact percentage of each meter, whether a limit is reached, and each reset time formatted in the browser's local time. A refresh button re-reads the endpoint immediately; the chip otherwise refreshes once a minute while the page is visible. Escape or a click outside closes the panel, and the close button returns focus to the chip.
- **Agent tool.** `opencode_go_limits` returns the same meters to the model, so asking "what are my OpenCode Go limits?" in chat works without the panel.

The chip renders with the session composer. On the blank new-session home, this readings row is not rendered by the host, so the chip appears once a session has a composer row.

When a refresh fails, the last good readings stay visible and the panel marks them `not refreshed` / `не обновлено` instead of replacing them with an error.

#### Demo

![The Go chip in the readings row below the message input](assets/demo.gif)

Real interface frame: the `Go` chip with the three meters in the readings row under the message input (5 h — 5%, week — 5%, month — 4% at capture time). The animation zooms in and highlights the chip; clicking the chip opens the panel with exact percentages and reset times.

#### Where the data comes from

The Host half calls `https://opencode.ai/inference/go/v1/usage` with the credential reference `OPENCODE_GO_API_KEY` — the same reference the `opencode-go` model route in this profile uses (`apiKeyEnv` in the model-provider configuration). The key is resolved per request through the DSH credential seam (falling back to the process environment), and it never enters the page: the browser reads one same-origin JSON resource, `GET /opencode-go-limits/usage`, served by this plugin.

The endpoint returns one meter per limit:

```json
{
  "usage": {
    "rolling": { "status": "ok", "percent": 30, "resetsAt": "2026-11-21T15:00:00.000Z" },
    "weekly": { "status": "rate-limited", "percent": 100, "resetsAt": "2026-11-23T00:00:00.000Z" },
    "monthly": { "status": "ok", "percent": 50, "resetsAt": "2026-12-01T00:00:00.000Z" }
  }
}
```

#### Configuration

None. The bundle uses the fixed credential reference and endpoint above; change the reference in `index.js` only if the model route is renamed.

#### Requirements and limitations

- The plugin needs an active Go, Go Plus or Go Teams subscription. Without one the endpoint answers HTTP 403 `EntitlementError`, and the panel shows `Limits unavailable` with the upstream message.
- Without a resolvable `OPENCODE_GO_API_KEY` the panel says no key was found and names the reference. The model route reports the same condition as `MISSING_CREDENTIAL`.
- Each request leaves this machine to `opencode.ai`; nothing else is sent. Responses are cached for 20 seconds so a refresh or a second tab does not double the traffic.
- The chip polls only while a page is open and the plugin is enabled. Turning the plugin off removes the chip, the route and the tool.
- The HTTP resource has no authentication of its own; it is reachable by anything that can reach the DSH web listener. It exposes the three percentages and reset times, never the key. Keep the listener on loopback, as the shipped profiles do.
