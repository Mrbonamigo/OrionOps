# OrionOps - Estrutura do Projeto

## 📁 Árvore de Diretórios

```
OrionOps/
├── .env
├── .env.example
├── .gitignore
├── .npmrc
├── .vscode/
├── docker-compose.yml
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── README.md
├── turbo.json
│
├── apps/
│   ├── api/                 # Backend NestJS
│   │   ├── src/
│   │   │   ├── app.controller.ts
│   │   │   ├── app.module.ts
│   │   │   ├── app.service.ts
│   │   │   ├── main.ts
│   │   │   ├── env.ts
│   │   │   ├── audit/
│   │   │   ├── auth/
│   │   │   ├── common/
│   │   │   ├── db/
│   │   │   ├── members/
│   │   │   ├── projects/
│   │   │   ├── realtime/
│   │   │   ├── types/
│   │   │   └── workspaces/
│   │   ├── test/
│   │   ├── dist/            # Compilado
│   │   ├── nest-cli.json
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── web/                 # Frontend Next.js
│   │   ├── app._old/
│   │   ├── public/
│   │   ├── src/
│   │   │   ├── app/
│   │   │   ├── auth/
│   │   │   ├── components/
│   │   │   └── lib/
│   │   ├── components.json
│   │   ├── next.config.js
│   │   ├── package.json
│   │   ├── tailwind.config.mjs
│   │   └── tsconfig.json
│   │
│   ├── docs/                # Documentação
│   │   ├── app/
│   │   ├── public/
│   │   ├── next.config.js
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── worker/              # Worker/Jobs
│       ├── src/
│       ├── package.json
│       └── tsconfig.json
│
├── packages/                # Pacotes compartilhados
│   ├── db/                  # Prisma & Database
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   └── migrations/
│   │   ├── src/
│   │   │   ├── client.ts
│   │   │   ├── index.ts
│   │   │   └── generated/
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── eslint-config/       # Config ESLint
│   │   ├── base.js
│   │   ├── next.js
│   │   ├── react-internal.js
│   │   └── package.json
│   │
│   ├── typescript-config/   # Config TypeScript
│   │   ├── base.json
│   │   ├── nextjs.json
│   │   ├── react-library.json
│   │   └── package.json
│   │
│   └── ui/                  # Componentes UI
│       ├── src/
│       │   ├── button.tsx
│       │   ├── card.tsx
│       │   └── code.tsx
│       ├── package.json
│       └── tsconfig.json
│
├── docs/                    # Documentação do Projeto
│   ├── ARCHITECTURE.md
│   ├── DECISIONS.md
│   ├── STATE.md
│   ├── VISION.md
│   └── HANDOFFS/
│       └── 2026-02-17-foundation.md
│
└── tmp/                     # Arquivos temporários
    └── betterauth.prisma
```

## 🏗️ Arquitetura

### Aplicações

#### API (Backend)
- **Framework**: NestJS
- **Banco de Dados**: Prisma
- **Módulos Principais**:
  - Auth (Autenticação com BetterAuth)
  - Workspaces (Gerenciamento de espaços de trabalho)
  - Members (Gerenciamento de membros)
  - Projects (Gerenciamento de projetos)
  - Realtime (Comunicação em tempo real)
  - Audit (Log de auditoria)

#### Web (Frontend)
- **Framework**: Next.js
- **Styling**: Tailwind CSS
- **Componentes**: Reutilizados do pacote @repo/ui

#### Docs
- **Framework**: Next.js
- **Propósito**: Documentação do projeto

#### Worker
- **Propósito**: Processamento de jobs e tarefas assíncronas

### Pacotes Compartilhados

- **@repo/db**: Cliente Prisma e configurações de banco de dados
- **@repo/eslint-config**: Configurações ESLint reutilizáveis
- **@repo/typescript-config**: Configurações TypeScript reutilizáveis
- **@repo/ui**: Componentes UI reutilizáveis

## 📦 Dependências Principais

- **NestJS**: Framework backend
- **Next.js**: Framework frontend
- **Prisma**: ORM e banco de dados
- **BetterAuth**: Autenticação
- **Tailwind CSS**: Estilização
- **pnpm**: Package manager
- **Turbo**: Monorepo build system

## 🔧 Scripts Úteis

```bash
# Instalar dependências
pnpm install

# Build all apps
pnpm build

# Develop
pnpm dev

# Lint
pnpm lint

# Executar testes
pnpm test
```

---

**Última atualização**: 25/02/2026

