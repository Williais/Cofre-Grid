# CofreGrid

Aplicativo mobile de gestão financeira compartilhada desenvolvido em **React Native (Expo)**, **TypeScript** e **Supabase**. Combina desafios gamificados de depósitos em grade com controle de contas/dívidas (fixas, variáveis, parceladas e avulsas), registro de receitas, balanço mensal/trimestral e notificações locais inteligentes.

![Expo](https://img.shields.io/badge/Expo-000020?style=for-the-badge&logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-181818?style=for-the-badge&logo=supabase&logoColor=3ECF8E)

---

## Funcionalidades

### 1. Desafios de Depósito (Cofres)
* **Múltiplas metas personalizáveis:** Criação de desafios com nome, ícone, cor de destaque e modelos rápidos (`Desafio 10K`, `Reserva 3K`, `Fixo 5K`).
* **Dois modos de geração:** **Grade Diversificada** (valores variados dentro de uma faixa definida que fecham exatamente o valor da meta) ou **Valor Fixo**.
* **Aporte Rápido (`Tenho R$ X`):** Algoritmo de combinação que seleciona automaticamente o menor conjunto de bolinhas pendentes para fechar o valor disponível no dia.
* **Sorteio do Dia:** Modal animado que sorteia uma bolinha pendente aleatória para manter a constância.
* **Análise de depósitos:** Progresso global em gráfico Donut, barras empilhadas dos últimos 7 dias por pessoa e placar de contribuições individuais.

### 2. Contas e Dívidas
* **Quatro tipos de lançamento:**
  * **Fixa:** Recorrente mensal com valor padrão.
  * **Variável:** Recorrente sem valor prévio (ex.: água e energia), onde o valor real é informado no momento do pagamento.
  * **Parcelada:** Gera automaticamente todas as parcelas futuras (`1/N` até `N/N`) nos meses correspondentes.
  * **Avulsa:** Lançamento único no mês selecionado.
* **Gestão compartilhada e individual:** Atribuição por responsável (`Casa` ou perfis individuais), 8 categorias coloridas e filtros combinados por mês, responsável e categoria.
* **Encerramento seguro:** Opção de encerrar contas recorrentes a partir do mês atual preservando o histórico já pago.

### 3. Balanço Financeiro
* **Visão Mensal e Trimestral:** Navegação por período com cálculo de **Saldo do Período**, **Livre após contas e cofre** e **Patrimônio Acumulado no Cofre**.
* **Entradas/Receitas:** Cadastro e listagem de receitas vinculadas ao período e origem.
* **Gráficos em SVG nativo:** Fluxo de caixa (Entradas × Cofre × Contas), Donut de gastos por categoria e resumo de despesas por responsável.

### 4. Sincronização, Experiência e Notificações
* **Tempo real entre aparelhos:** Persistência no PostgreSQL via Supabase com sincronização instantânea (`Supabase Realtime`) e autenticação persistente.
* **Motor unificado de notificações locais:** Agenda simultaneamente um lote de 14 dias de lembretes diários com frases variadas e alertas automáticos **5 dias antes do vencimento** de cada conta pendente marcada para notificação.
* **Interface Dark Mode & Feedback Tátil:** Paleta de alto contraste, mascote reativo em SVG, animação de abertura e retorno háptico ao registrar depósitos e pagamentos.

---

## Decisões de Arquitetura

* **Separação entre molde e ocorrência (`bills` vs. `bill_entries`):** Contas recorrentes mantêm um molde na tabela `bills` e geram lançamentos mensais sob demanda com restrição `UNIQUE(bill_id, month_key)`. Isso impede duplicações entre dispositivos e evita que alterações futuras sobrescrevam valores pagos em meses anteriores.
* **Normalização das bolinhas (`goals` + `deposit_cells`):** Cada bolinha é uma linha própria no banco, evitando conflitos de escrita quando dois usuários marcam depósitos simultaneamente.
* **Combinação ótima no Aporte Rápido (`src/utils/matcher.ts`):** Utiliza programação dinâmica para encontrar a soma exata (ou mais próxima sem ultrapassar o orçamento) com a menor quantidade de bolinhas, com fallback guloso para orçamentos altos.
* **Gráficos leves sem dependências pesadas:** Todos os gráficos (`DonutChart`, `WeeklyActivityChart`, `CashFlowChart`, `CategoryDonutChart`) são construídos diretamente sobre `react-native-svg`, garantindo compatibilidade estável com Expo e builds leves.
* **Atualizações OTA (`EAS Update`):** Alterações de interface, lógica e consultas ao banco são distribuídas diretamente aos dispositivos instalados sem necessidade de gerar um novo APK.

---

## Stack Tecnológica

| Camada | Tecnologia |
| :--- | :--- |
| Framework Mobile | React Native + Expo (Expo Router) |
| Linguagem | TypeScript |
| Backend & Banco | Supabase (PostgreSQL, Auth, Realtime, RLS) |
| Gráficos & Ícones | `react-native-svg`, `lucide-react-native` |
| Recursos Nativos | `expo-notifications`, `expo-haptics`, `expo-splash-screen`, `expo-updates` |
| Armazenamento Local | `@react-native-async-storage/async-storage` |
| Build & Distribuição | EAS Build (Android APK) + EAS Update |

---

## Estrutura de Pastas

```text
cofre-grid/
├── app/
│   ├── _layout.tsx
│   ├── login.tsx
│   ├── create.tsx
│   ├── goal/
│   │   └── [id].tsx
│   └── (tabs)/
│       ├── _layout.tsx
│       ├── index.tsx
│       ├── bills.tsx
│       └── balance.tsx
├── assets/
│   └── images/
│       ├── icon.png
│       ├── splash-icon.png
│       └── favicon.png
├── src/
│   ├── components/
│   │   ├── AnimatedSplash.tsx
│   │   ├── BillCard.tsx
│   │   ├── CashFlowChart.tsx
│   │   ├── CategoryDonutChart.tsx
│   │   ├── ConfirmDeleteModal.tsx
│   │   ├── ContributorChart.tsx
│   │   ├── CreateBillModal.tsx
│   │   ├── CreateIncomeModal.tsx
│   │   ├── DepositBubble.tsx
│   │   ├── DonutChart.tsx
│   │   ├── DrawModal.tsx
│   │   ├── GoalCard.tsx
│   │   ├── GoalIcon.tsx
│   │   ├── MascotBadge.tsx
│   │   ├── NotificationModal.tsx
│   │   ├── PayBillModal.tsx
│   │   ├── SmartDepositModal.tsx
│   │   └── WeeklyActivityChart.tsx
│   ├── lib/
│   │   └── supabase.ts
│   ├── storage/
│   │   ├── billsStorage.ts
│   │   ├── goalsStorage.ts
│   │   ├── incomesStorage.ts
│   │   └── profileStorage.ts
│   ├── theme/
│   │   └── tokens.ts
│   ├── types/
│   │   ├── bill.ts
│   │   ├── goal.ts
│   │   ├── income.ts
│   │   └── profile.ts
│   └── utils/
│       ├── date.ts
│       ├── format.ts
│       ├── generator.ts
│       ├── matcher.ts
│       └── notifications.ts
├── app.json
└── eas.json
```

---

## Como Rodar Localmente

### Pré-requisitos
* Node.js 18+
* Conta gratuita no [Supabase](https://supabase.com)
* Expo Go no celular ou emulador Android

### 1. Clone e instale as dependências

```bash
git clone [https://github.com/SEU_USUARIO/cofre-grid.git](https://github.com/SEU_USUARIO/cofre-grid.git)
cd cofre-grid
npm install
```

### 2. Configure as variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto:

```env
EXPO_PUBLIC_SUPABASE_URL=[https://seu-projeto.supabase.co](https://seu-projeto.supabase.co)
EXPO_PUBLIC_SUPABASE_ANON_KEY=sua_chave_anon_publica
```

### 3. Configure o banco no Supabase

No **SQL Editor** do seu projeto Supabase, execute o schema completo:

```sql
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  color text not null default '#A3E635',
  created_at timestamptz default now()
);

create table goals (
  id text primary key,
  title text not null,
  target_amount numeric not null,
  mode text not null,
  icon text default 'piggy',
  color text default '#A3E635',
  created_at timestamptz default now()
);

create table deposit_cells (
  id text primary key,
  goal_id text not null references goals(id) on delete cascade,
  value numeric not null,
  completed boolean default false,
  completed_at timestamptz,
  completed_by text,
  position integer not null
);

create table bills (
  id text primary key,
  title text not null,
  kind text not null check (kind in ('fixed', 'variable', 'installment', 'one_time')),
  category text not null,
  owner_label text not null default 'Casa',
  default_amount numeric,
  due_day integer not null check (due_day between 1 and 31),
  total_installments integer,
  start_month text not null,
  notify_before_due boolean not null default true,
  active boolean not null default true,
  created_by text,
  created_at timestamptz default now()
);

create table bill_entries (
  id text primary key,
  bill_id text not null references bills(id) on delete cascade,
  month_key text not null,
  due_date date not null,
  installment_number integer,
  amount numeric,
  status text not null default 'pending' check (status in ('pending', 'paid')),
  paid_at timestamptz,
  paid_by text,
  unique(bill_id, month_key)
);

create table incomes (
  id text primary key,
  title text not null,
  amount numeric not null,
  month_key text not null,
  received_date date not null,
  owner_label text not null default 'Casa',
  created_by text,
  created_at timestamptz default now()
);

create index idx_deposit_cells_goal_id on deposit_cells(goal_id);
create index idx_bill_entries_month on bill_entries(month_key);
create index idx_incomes_month on incomes(month_key);

alter table profiles enable row level security;
alter table goals enable row level security;
alter table deposit_cells enable row level security;
alter table bills enable row level security;
alter table bill_entries enable row level security;
alter table incomes enable row level security;

create policy "Authenticated full access profiles" on profiles for all to authenticated using (true) with check (true);
create policy "Authenticated full access goals" on goals for all to authenticated using (true) with check (true);
create policy "Authenticated full access deposit_cells" on deposit_cells for all to authenticated using (true) with check (true);
create policy "Authenticated full access bills" on bills for all to authenticated using (true) with check (true);
create policy "Authenticated full access bill_entries" on bill_entries for all to authenticated using (true) with check (true);
create policy "Authenticated full access incomes" on incomes for all to authenticated using (true) with check (true);

alter publication supabase_realtime add table profiles, goals, deposit_cells, bills, bill_entries, incomes;
```

Cadastre os usuários em **Authentication → Users** (com **Auto Confirm User** marcado) e associe seus perfis na tabela `profiles`:

```sql
insert into profiles (id, display_name, color) values
  ('UUID_USUARIO_1', 'Nome 1', '#A3E635'),
  ('UUID_USUARIO_2', 'Nome 2', '#A855F7');
```

### 4. Execute o projeto

```bash
npx expo start -c
```

---

## Build Android (APK) e Updates OTA

### Gerar APK instalável (EAS Build)

Cadastre as variáveis de ambiente no EAS (`preview`) e dispare o build:

```bash
eas env:create --name EXPO_PUBLIC_SUPABASE_URL --value "[https://seu-projeto.supabase.co](https://seu-projeto.supabase.co)" --environment preview --visibility plaintext
eas env:create --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value "sua_chave_anon_publica" --environment preview --visibility plaintext
eas build -p android --profile preview
```

### Enviar atualizações sem reinstalar o APK (EAS Update)

```bash
npx tsc --noEmit
eas update --branch preview --environment preview --message "descricao da atualizacao"
```

---

## Licença

Projeto de uso pessoal e estudo sob licença MIT.
