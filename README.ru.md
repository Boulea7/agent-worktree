# agent-worktree

[简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [English](README.md) · [日本語](README.ja.md) · [Русский](README.ru.md)

Для каждого варианта исправления `agent-worktree` создаёт отдельную ветку и рабочее дерево Git. Вариант регистрируется как **попытка** (attempt). Так можно начать с одного коммита и сравнить несколько решений на одних и тех же тестах.

## Сборка и проверка окружения

Понадобятся Git, Node.js 20 или новее и npm. Соберите пакет локально в корне репозитория. Команда `doctor` покажет, какие инструменты удалось обнаружить.

```sh
npm ci
npm run build
node dist/cli/index.js doctor --json
```

## Как попробовать несколько решений

Убедитесь, что `HEAD` указывает на существующий коммит. На его основе будут созданы ветка и рабочее дерево. Незакоммиченные изменения останутся в исходном каталоге. Агент при этом не запускается.

```sh
node dist/cli/index.js attempt create --task-id fix-parser --json
node dist/cli/index.js attempt list --json
git worktree list
```

Найдите в ответе `data.attempt.attemptId` и `worktreePath`. Сверьте путь со списком Git и убедитесь, что `status` равен `created`. Запустите агента и тесты в новом рабочем дереве. Для второго варианта повторите команду создания с тем же идентификатором задачи.

По умолчанию в `~/.local/share/agent-worktree` каталог `attempts/` содержит манифесты, а `worktrees/` — рабочие деревья. Для отдельного хранилища задайте в `AGENT_WORKTREE_STATE_ROOT` путь за пределами репозитория и сохраните настройку для следующих команд.

Вернитесь в исходный каталог и замените `ATTEMPT_ID` полученным идентификатором попытки. Перед удалением рабочего дерева сохраните нужные изменения.

```sh
node dist/cli/index.js attempt cleanup --attempt-id ATTEMPT_ID --json
node dist/cli/index.js attempt list --json
```

Проверьте `data.cleanup.outcome`. Ветка и манифест сохранятся, а попытка останется в списке со статусом `cleaned`. Запись о сеансе может помешать очистке. Если при выводе списка возникнет `VALIDATION_ERROR`, проверьте наличие и формат манифестов.

## Команды и совместимость

На четвёртом этапе доступны диагностика совместимости и три команды управления попытками, показанные выше. Tier 1 обозначает приоритетные инструменты.

| Команда | Как читать результат |
| --- | --- |
| `compat list`, `compat show codex-cli` | В каталоге используется поле `tier`, в диагностике и записях попыток — `supportTier`. |
| `compat probe codex-cli` | Проверка исполняемого файла реализована только для Codex CLI. Для Claude Code, Gemini CLI и OpenCode доступны только описания адаптеров. |
| `compat smoke codex-cli` | Для реального вызова Codex требуется `RUN_CODEX_SMOKE=1`. Иначе `smokeStatus` будет равен `skipped`, даже если `ok` равен `true`. |

Поддержка OpenClaw и универсальных адаптеров находится на экспериментальной стадии. Следующие команды пока возвращают `NOT_IMPLEMENTED`.

`init` · `attempt attach` · `attempt stop` · `attempt checkpoint` · `attempt merge`

## Замысел и ограничения

Разработка начинается со спецификаций. Для простой задачи достаточно одной попытки. Для сложной цель проекта — сравнить независимые решения с помощью воспроизводимых проверок. Хостинг, собственный агент и универсальная платформа оркестрации в планы не входят.

Проверка, отбор и передача результатов на пятом этапе доступны только внутри проекта. На шестом этапе идёт подготовка к управлению числом параллельных запусков. Публичный интерфейс пока не поддерживает выполнение задач, транспорт MCP, создание, ожидание, закрытие и возобновление сеансов. Манифест может появиться ещё до запуска. Поля `sourceKind` и необязательное `parentAttemptId` указывают происхождение попытки.

## Start Here

Начните со спецификации, английского README и указателя документации. В AGENTS.md приведены дополнительные правила работы с репозиторием.

- [SPEC.md](SPEC.md)
- [README.md](README.md)
- [docs/index.md](docs/index.md)
- [AGENTS.md](AGENTS.md)
- [ROADMAP.md](ROADMAP.md)

## Key References

- [docs/compat/overview.md](docs/compat/overview.md)
- [ROADMAP.md](ROADMAP.md)
- [docs/maintainers/development-phases.md](docs/maintainers/development-phases.md)
- [docs/compat/tooling-matrix.md](docs/compat/tooling-matrix.md)
- [docs/research/vision-synthesis.md](docs/research/vision-synthesis.md)

[Спецификация CLI](docs/specs/cli.md) · [Манифест](docs/specs/runtime-manifest.md) · [Участие в разработке](CONTRIBUTING.md)

Не добавляйте в Git записи диалогов, локальные настройки и файлы передачи контекста (`*.local.md`). Лицензия пока не выбрана.
