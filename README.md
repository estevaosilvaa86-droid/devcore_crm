# DevCore CRM

CRM para clínicas de fisioterapia: pacientes, agenda, prontuários, pacotes de sessões, exercícios, consentimentos da LGPD, financeiro, relatórios e metas, tudo em um só painel.

![Visão geral](docs/crm-dashboard.png)

| Agenda | No celular |
|---|---|
| ![Agenda](docs/crm-agenda.png) | <img src="docs/crm-celular.png" width="260" alt="Visão geral no celular"> |

> Os nomes e valores das imagens são fictícios, gerados pelos dados de demonstração.

## O que o sistema faz
- **Visão geral:** pacientes ativos, receita do mês, saldo, valores a receber, gráfico financeiro e próximos atendimentos.
- **Pacientes e prontuários:** cadastro, histórico clínico e evolução de cada paciente.
- **Agenda:** atendimentos por dia, com lembrete pronto para enviar pelo WhatsApp.
- **Pacotes e exercícios:** pacotes de sessões e biblioteca de exercícios para prescrever.
- **LGPD:** registro dos consentimentos de cada paciente.
- **Financeiro, relatórios e metas:** entradas e despesas, indicadores e acompanhamento das metas do mês.
- **Perfil e segurança:** login com sessão, troca de senha e senha guardada com hash (scrypt com salt).
- **Responsivo:** funciona no computador e no celular.

## Tecnologias
- **Front-end:** React 18, Vite 6 e ícones lucide-react.
- **Back-end:** Node.js com Express 5 e API REST.
- **Banco:** SQLite com better-sqlite3.
- **Hospedagem:** Render (configuração em [render.yaml](render.yaml), com disco persistente para o banco).

## Como rodar
Requisitos: Node.js 20 ou mais recente.

```bash
npm install
```

O servidor não tem senha padrão: defina `ADMIN_PASSWORD` antes de iniciar.

```bash
# Linux / macOS / Git Bash
ADMIN_PASSWORD="uma-senha-forte" npm run dev
```

```powershell
# Windows (PowerShell)
$env:ADMIN_PASSWORD = "uma-senha-forte"; npm run dev
```

Abra http://localhost:5173 (Vite); a API sobe na porta 3001. Na primeira execução o banco é criado com dados de demonstração. Entre com `helena@devcore.com` e a senha que você definiu.

Para produção, rode `npm run build` e depois `npm start`: o Express serve a API e o front-end já compilado.

## Variáveis de ambiente
| Variável | Para quê |
|---|---|
| `ADMIN_PASSWORD` | Senha inicial da conta (obrigatória) |
| `TURSO_DATABASE_URL` | Endereço do banco no Turso (`libsql://...`); obrigatório no Render, para os dados não sumirem a cada deploy |
| `TURSO_AUTH_TOKEN` | Token de acesso do banco no Turso |
| `DB_PATH` | Arquivo SQLite local, usado quando não há Turso (padrão: `server/crm.db`) |
| `PORT` | Porta da API (padrão: 3001) |
| `NODE_ENV=production` | Modo de produção |

## Estrutura
| Pasta | Conteúdo |
|---|---|
| `src/` | Telas em React |
| `server/` | API Express e banco SQLite |
| `public/` | Logo e arquivos estáticos |
| `docs/` | Imagens deste README |

---
Projeto de estudo de [Estevão Silva](https://github.com/estevaosilvaa86-droid), estudante de Análise e Desenvolvimento de Sistemas.
