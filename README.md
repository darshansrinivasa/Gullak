# Gullak

Gullak ("piggy bank") is a private personal finance tracker that runs in the browser: accounts, transactions, investments, budgets, goals, obligations, and reports. You enter your own numbers. Nothing connects to your bank.

It is the web-only version of the Personal Finance Tracker desktop app by Darshan Srinivasa. The site is a React app. Sign-in and data live in your own [Supabase](https://supabase.com) project.

## Setup

You need free accounts on Supabase, Google Cloud, and Vercel. Menu names on those sites change now and then, so look for the closest match.

### 1. Create the database

1. In Supabase, create a **new project**. Save the database password somewhere safe.
2. Open **SQL Editor**, start a new query, and paste in all of [`supabase/setup.sql`](supabase/setup.sql).
3. Click **Run**. If Supabase warns about the query, that is expected for a first setup. It should finish with no errors. Run it only once.
4. In the project's API settings, copy the **Project URL** and the **publishable** (or **anon public**) key.

Never use the **secret** or **service_role** key in this app. It bypasses all protection.

### 2. Turn on Google sign-in

1. In Supabase, open **Authentication > Sign In / Providers > Google**. Copy the **Callback URL** shown there.
2. In [Google Cloud Console](https://console.cloud.google.com), create a project and fill in the **OAuth consent screen**. Choose **External**, and add your own Gmail address as a test user.
3. Create a credential: **OAuth client ID**, type **Web application**. Under **Authorized redirect URIs**, paste the callback URL from step 1.
4. Copy the **Client ID** and **Client secret** into the Google provider page in Supabase, enable it, and save.
5. In Supabase, open **Authentication > URL Configuration**. Set **Site URL** to `http://localhost:5173`, and add `http://localhost:5173/**` under **Redirect URLs**.

### 3. Run it on your computer

Needs [Node.js](https://nodejs.org) 22.12 or newer.

```bash
npm install
cp .env.example .env.local   # then put your URL and key in .env.local
npm run dev
```

Open http://localhost:5173, sign in with Google, and create your profile.

### 4. Lock it to yourself

Once your own sign-in works, open the sign-in settings under **Authentication** in Supabase and turn off **Allow new users to sign up**. You can still sign in. Nobody else can create an account.

### 5. Put it online

1. Put this folder in a **private** GitHub repository, then import it in Vercel. Vercel detects the Vite settings.
2. Before deploying, add two environment variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
3. Deploy, and copy the site address, for example `https://my-gullak.vercel.app`.
4. In Supabase, under **Authentication > URL Configuration**, set **Site URL** to that address and add `https://my-gullak.vercel.app/**` to **Redirect URLs**.

If you use a custom domain for Supabase itself, add it to `connect-src` in [`vercel.json`](vercel.json).

## Backups

**Settings > Download my data** saves everything in one JSON file. The app cannot import that file back yet, so treat it as a safety copy. The file is not encrypted. Check whether your Supabase plan includes automatic backups, and whether it pauses projects that are not used.

## If something goes wrong

| You see | Likely cause |
|---|---|
| "Almost there" page | The two `VITE_SUPABASE_*` settings are missing. Restart `npm run dev`, or redeploy, after adding them. |
| Google says `redirect_uri_mismatch` | The callback URL in Google Cloud does not exactly match the one in Supabase. |
| Sign-in returns to the wrong address | The site address is missing from **Redirect URLs** in Supabase. |
| "Profile lookup failed" | `supabase/setup.sql` was not run, or did not finish. |

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Run locally |
| `npm run build` | Production build in `dist/` |
| `npm test` | Database tests on an in-memory Postgres. Needs no Supabase project. |
| `npm run lint` | Code checks |
| `npm run build:sql` | Rebuild `supabase/setup.sql` after changing a migration |

File attachments from the desktop app are not included.

## How to Use the Application

The sidebar provides access to all main areas:

| Screen | Purpose |
|--------|---------|
| **Dashboard** | Net worth, month summary, recent transactions, goals widget, obligations, maturing investments |
| **Accounts** | Bank, cash, wallet, and credit card accounts |
| **Transactions** | Income, expense, and money movement ledger |
| **Obligations** | Recurring and one-off payment commitments |
| **Investments** | Holdings grouped by type (stocks, FD, RD, mutual funds, gold, other) |
| **Budgets** | Monthly spending limits and usage |
| **Goals** | Savings targets and progress |
| **Reports** | Analytics and trends for a selected period |
| **Settings** | Name, default account, warnings, categories, data download, delete profile |


## Main Workflows

### Accounts

**Accounts** covers operational money — not investment holdings (those live under **Investments**).

1. Click **Add Account** on the Accounts page.
2. Choose a type: savings, salary, cash, wallet, UPI, other, or credit card.
3. Set name, provider (bank/platform), current balance, and whether to **include in net worth**.

**Reconcile balance** when your recorded balance differs from your bank statement: enter the actual balance and a reason. The app updates the account and keeps an audit record.

To correct a **starting balance**, open the account's details. No transaction is created.

Credit card accounts represent liabilities; balances follow the same rules as other operational accounts.

### Transactions

Record all money movement on the **Transactions** page.

| Type | Use for |
|------|---------|
| **Income** | Salary, interest, refunds — credits an account |
| **Expense** | Day-to-day spending — debits an account, requires expense category |
| **Transfer** | Move money between two accounts |
| **Withdrawal** | Cash out from a bank account to a cash/wallet account |
| **Deposit** | Cash in from cash/wallet to a bank account |
| **Investment** | Fund a new or existing investment from a bank account |

Income and expense transactions require a category. Internal movements (transfer, withdrawal, deposit) use fixed labels.

**Investment transactions** create or fund a holding atomically: the source bank account is debited, the investment account is credited, and a linked ledger entry is recorded.

The default date, default account and low balance warning can be changed in **Settings**.

### Budgets

1. Open **Budgets** and select the month.
2. Set a **monthly limit** for each expense category you want to track.
3. Optionally adjust the **warning threshold** (default 80%) or disable threshold monitoring per category.

Actual spend includes **expense** and **investment** transactions tagged with that category. Status indicators show when you are approaching or exceeding a limit.

Budgets are per calendar month — set limits separately for each month.

### Goals

1. Open **Goals** and click **Add Goal**.
2. Enter name, target amount, and optional target date.
3. Track progress in two ways:
   - **Link investment accounts** — assign a goal when creating or editing an investment holding.
   - **Allocate liquid funds** — reserve part of a bank or cash account balance toward a goal (informational only; no money moves).

Progress is calculated from linked investment values plus allocated amounts. Deleting a goal unlinks investments and removes allocations without changing account balances.

Suggested goal names (Emergency Fund, Vacation, etc.) are available when creating a goal.

### Investments

Investment holdings are managed on the **Investments** page, grouped by type:

- **Stocks** — quantity, average buy price, market value, gain/loss
- **Fixed Deposits (FD)** — principal, dates, maturity amount, linked bank account
- **Recurring Deposits (RD)** — monthly contribution, schedule, computed progress
- **Mutual Funds** — balance and optional units
- **Gold** — balance and optional quantity
- **Other** — crypto, retirement, and miscellaneous holdings

You can link a goal and assign an expense category (for budget tracking).

**Add an investment manually** from the Investments page or via an **investment transaction** on the Transactions page.

**Portfolio sync (Zerodha stocks):** On the Investments page, use the portfolio sync panel to upload a Zerodha holdings CSV. Existing positions are updated; new symbols are created; positions missing from the CSV are marked as no longer held.

A **maturities** card lists the FDs and RDs that finish next.

### Reports

Open **Reports** to analyze a selected date range:

- Income vs expense summary and savings rate
- Category and group breakdowns
- Account and investment analytics
- RD progress, budget usage, goal progress
- Net worth trend and growth
- Reconciliation summary

Filter by date range, account, and transaction type. Net worth history charts on the Dashboard cover the last 6 or 12 months.

Reports, transactions, investments, and obligations can be exported as CSV. PDF export is not available.

---

## License

Private / personal project.
