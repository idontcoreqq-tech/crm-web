# Офис-CRM

Внутренний сайт веб-студии: сотрудники, рабочие места, вход по логину и паролю. Интерфейс на русском и узбекском.
Подробности: [PRD.md](PRD.md), [SPEC.md](SPEC.md), правила разработки — [CLAUDE.md](CLAUDE.md).

## Запуск

```powershell
pnpm install
copy .env.example .env.local   # заполните секрет и пароли
pnpm db:seed                    # база + вымышленные данные
pnpm dev                        # http://localhost:3000
```

Docker и отдельный PostgreSQL не нужны: локально работает встроенный PostgreSQL (PGlite) в папке `.data/`.

## Тестовые пользователи (вымышленные)

| Логин | Роль | Пароль |
|---|---|---|
| `admin` | админ | `SEED_ADMIN_PASSWORD` из `.env.local` |
| `kamila`, `timur`, `sardor`, `dilshod`, `anna` | сотрудник | `SEED_EMPLOYEE_PASSWORD` из `.env.local` |
