import { useState, useEffect } from "react";

const CATEGORIES = {
  income: ["Salário", "Freelance", "Investimentos", "Outros"],
  expense: ["Alimentação", "Transporte", "Moradia", "Saúde", "Lazer", "Educação", "Outros"],
};

const formatCurrency = (v) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0);

const formatDate = (d) =>
  new Date(d).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });

const initialState = {
  transactions: [],
  goals: [],
  debts: [],
  budget: {},
};

export default function App() {
  const [tab, setTab] = useState("dashboard");
  const [data, setData] = useState(initialState);
  const [modal, setModal] = useState(null);

  const totalIncome = data.transactions.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const totalExpense = data.transactions.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const balance = totalIncome - totalExpense;

  const tabs = [
    { id: "dashboard", icon: "⬡", label: "Início" },
    { id: "transactions", icon: "↕", label: "Lançamentos" },
    { id: "goals", icon: "◎", label: "Metas" },
    { id: "debts", icon: "⊘", label: "Dívidas" },
    { id: "budget", icon: "▦", label: "Orçamento" },
  ];

  return (
    <div style={styles.root}>
      <style>{css}</style>
      <header style={styles.header}>
        <div style={styles.headerLeft}>
          <div style={styles.logo}>₿</div>
          <div>
            <div style={styles.appName}>FinControl</div>
            <div style={styles.appSub}>Gestão Financeira</div>
          </div>
        </div>
        <div style={styles.balancePill}>
          <span style={styles.balanceLabel}>Saldo</span>
          <span style={{ ...styles.balanceVal, color: balance >= 0 ? "#4ade80" : "#f87171" }}>
            {formatCurrency(balance)}
          </span>
        </div>
      </header>
      <main style={styles.main}>
        {tab === "dashboard" && <Dashboard data={data} totalIncome={totalIncome} totalExpense={totalExpense} balance={balance} setTab={setTab} setModal={setModal} />}
        {tab === "transactions" && <Transactions data={data} setData={setData} setModal={setModal} />}
        {tab === "goals" && <Goals data={data} setData={setData} setModal={setModal} />}
        {tab === "debts" && <Debts data={data} setData={setData} setModal={setModal} />}
        {tab === "budget" && <Budget data={data} setData={setData} totalExpense={totalExpense} />}
      </main>
      <nav style={styles.nav}>
        {tabs.map((t) => (
          <button key={t.id} style={{ ...styles.navBtn, ...(tab === t.id ? styles.navBtnActive : {}) }} onClick={() => setTab(t.id)}>
            <span style={styles.navIcon}>{t.icon}</span>
            <span style={styles.navLabel}>{t.label}</span>
          </button>
        ))}
      </nav>
      {modal && <Modal modal={modal} setModal={setModal} data={data} setData={setData} />}
    </div>
  );
}

function Dashboard({ data, totalIncome, totalExpense, balance, setTab, setModal }) {
  const recentTx = [...data.transactions].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 4);
  const spendByCategory = {};
  data.transactions.filter((t) => t.type === "expense").forEach((t) => {
    spendByCategory[t.category] = (spendByCategory[t.category] || 0) + t.amount;
  });
  const topCategory = Object.entries(spendByCategory).sort((a, b) => b[1] - a[1])[0];

  return (
    <div style={styles.page}>
      <div style={styles.grid3}>
        <SummaryCard label="Receitas" value={totalIncome} color="#4ade80" icon="↑" />
        <SummaryCard label="Despesas" value={totalExpense} color="#f87171" icon="↓" />
        <SummaryCard label="Saldo" value={balance} color={balance >= 0 ? "#60a5fa" : "#fb923c"} icon="=" />
      </div>
      <div style={styles.section}>
        <div style={styles.sectionTitle}>Ação Rápida</div>
        <div style={styles.quickActions}>
          <button className="qa-btn income" onClick={() => setModal({ type: "addTransaction", subtype: "income" })}>
            <span>+</span> Receita
          </button>
          <button className="qa-btn expense" onClick={() => setModal({ type: "addTransaction", subtype: "expense" })}>
            <span>−</span> Despesa
          </button>
          <button className="qa-btn goal" onClick={() => setTab("goals")}>
            <span>◎</span> Meta
          </button>
          <button className="qa-btn debt" onClick={() => setTab("debts")}>
            <span>⊘</span> Dívida
          </button>
        </div>
      </div>
      {topCategory && (
        <div style={styles.section}>
          <div style={styles.sectionTitle}>Maior Gasto</div>
          <div style={styles.card}>
            <div style={styles.rowBetween}>
              <span style={{ color: "#94a3b8", fontSize: 14 }}>{topCategory[0]}</span>
              <span style={{ color: "#f87171", fontWeight: 700 }}>{formatCurrency(topCategory[1])}</span>
            </div>
            <div style={styles.progressBar}>
              <div style={{ ...styles.progressFill, width: `${Math.min((topCategory[1] / totalExpense) * 100, 100)}%`, background: "#f87171" }} />
            </div>
          </div>
        </div>
      )}
      <div style={styles.section}>
        <div style={styles.rowBetween}>
          <div style={styles.sectionTitle}>Últimos Lançamentos</div>
          <button style={styles.linkBtn} onClick={() => setTab("transactions")}>Ver todos →</button>
        </div>
        {recentTx.length === 0 ? <Empty text="Nenhum lançamento ainda" /> : recentTx.map((t) => <TxRow key={t.id} t={t} />)}
      </div>
      {data.goals.length > 0 && (
        <div style={styles.section}>
          <div style={styles.rowBetween}>
            <div style={styles.sectionTitle}>Metas</div>
            <button style={styles.linkBtn} onClick={() => setTab("goals")}>Ver todas →</button>
          </div>
          {data.goals.slice(0, 2).map((g) => {
            const pct = Math.min((g.saved / g.target) * 100, 100);
            return (
              <div key={g.id} style={{ ...styles.card, marginBottom: 8 }}>
                <div style={styles.rowBetween}>
                  <span style={{ color: "#e2e8f0", fontSize: 14 }}>{g.name}</span>
                  <span style={{ color: "#60a5fa", fontSize: 13 }}>{pct.toFixed(0)}%</span>
                </div>
                <div style={styles.progressBar}>
                  <div style={{ ...styles.progressFill, width: `${pct}%`, background: "#60a5fa" }} />
                </div>
                <div style={{ ...styles.rowBetween, marginTop: 4 }}>
                  <span style={{ color: "#64748b", fontSize: 12 }}>{formatCurrency(g.saved)}</span>
                  <span style={{ color: "#64748b", fontSize: 12 }}>{formatCurrency(g.target)}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SummaryCard({ label, value, color, icon }) {
  return (
    <div style={{ ...styles.summaryCard, borderColor: color + "33" }}>
      <div style={{ ...styles.summaryIcon, color }}>{icon}</div>
      <div style={{ color: "#94a3b8", fontSize: 11, marginBottom: 2 }}>{label}</div>
      <div style={{ color, fontWeight: 700, fontSize: 15 }}>{formatCurrency(value)}</div>
    </div>
  );
}

function Transactions({ data, setData, setModal }) {
  const [filter, setFilter] = useState("all");
  const sorted = [...data.transactions].sort((a, b) => new Date(b.date) - new Date(a.date));
  const filtered = filter === "all" ? sorted : sorted.filter((t) => t.type === filter);
  const del = (id) => setData((d) => ({ ...d, transactions: d.transactions.filter((t) => t.id !== id) }));

  return (
    <div style={styles.page}>
      <div style={styles.rowBetween}>
        <div style={styles.pageTitle}>Lançamentos</div>
        <button style={styles.addBtn} onClick={() => setModal({ type: "addTransaction" })}>+ Novo</button>
      </div>
      <div style={styles.filterRow}>
        {["all", "income", "expense"].map((f) => (
          <button key={f} style={{ ...styles.filterBtn, ...(filter === f ? styles.filterBtnActive : {}) }} onClick={() => setFilter(f)}>
            {f === "all" ? "Todos" : f === "income" ? "Receitas" : "Despesas"}
          </button>
        ))}
      </div>
      {filtered.length === 0 ? <Empty text="Nenhum lançamento" /> :
        filtered.map((t) => (
          <div key={t.id} style={{ position: "relative" }}