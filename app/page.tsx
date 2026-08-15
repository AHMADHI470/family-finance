"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase";

type Category =
  | "cake"
  | "delivery"
  | "cakeSupplies"
  | "car"
  | "personal";

type Transaction = {
  id: number;
  category: Category;
  amount: number;
  description: string | null;
  transaction_date: string;
  user_id: string | null;
  created_at: string;
};

type Tab =
  | "home"
  | "cake"
  | "delivery"
  | "cakeSupplies"
  | "car"
  | "personal"
  | "report";

const categoryNames: Record<Category, string> = {
  cake: "دخل الكيك",
  delivery: "دخل التوصيل",
  cakeSupplies: "بضاعة الكيك",
  car: "مصاريف السيارة",
  personal: "المشتريات الخاصة",
};

const categoryIcons: Record<Category, string> = {
  cake: "🧁",
  delivery: "🚗",
  cakeSupplies: "📦",
  car: "🔧",
  personal: "🛒",
};

const tabs: {
  id: Tab;
  title: string;
  icon: string;
}[] = [
  { id: "home", title: "الرئيسية", icon: "🏠" },
  { id: "cake", title: "دخل الكيك", icon: "🧁" },
  { id: "delivery", title: "دخل التوصيل", icon: "🚗" },
  { id: "cakeSupplies", title: "بضاعة الكيك", icon: "📦" },
  { id: "car", title: "السيارة", icon: "🔧" },
  { id: "personal", title: "مشتريات خاصة", icon: "🛒" },
  { id: "report", title: "الجرد", icon: "📊" },
];

const incomeCategories: Category[] = ["cake", "delivery"];

const expenseCategories: Category[] = [
  "cakeSupplies",
  "car",
  "personal",
];

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>("home");

  const [transactions, setTransactions] = useState<Transaction[]>(
    []
  );

  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [category, setCategory] = useState<Category>("cake");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(
    new Date().toISOString().split("T")[0]
  );

  useEffect(() => {
    loadTransactions();
  }, []);

  async function loadTransactions() {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("transactions")
      .select("*")
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
      setError(error.message);
      setLoading(false);
      return;
    }

    setTransactions((data || []) as Transaction[]);
    setLoading(false);
  }

  const totals = useMemo(() => {
    const total = (cat: Category) =>
      transactions
        .filter((t) => t.category === cat)
        .reduce((sum, t) => sum + Number(t.amount), 0);

    const cake = total("cake");
    const delivery = total("delivery");
    const cakeSupplies = total("cakeSupplies");
    const car = total("car");
    const personal = total("personal");

    const income = cake + delivery;
    const workExpenses = cakeSupplies + car;
    const expenses = workExpenses + personal;
    const balance = income - expenses;
    const workProfit = income - workExpenses;

    return {
      cake,
      delivery,
      cakeSupplies,
      car,
      personal,
      income,
      workExpenses,
      expenses,
      balance,
      workProfit,
    };
  }, [transactions]);

  function money(value: number) {
    return new Intl.NumberFormat("en-SY").format(value);
  }

  function openAdd(cat: Category) {
    setCategory(cat);
    setAmount("");
    setDescription("");
    setDate(new Date().toISOString().split("T")[0]);
    setError("");
    setShowAdd(true);
  }

  async function addTransaction() {
    if (!amount || Number(amount) <= 0) {
      setError("أدخل السعر أولًا");
      return;
    }

    setSaving(true);
    setError("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError("انتهت جلسة الدخول. سجل الدخول مرة أخرى.");
      setSaving(false);
      return;
    }

    const { error } = await supabase
      .from("transactions")
      .insert({
        category,
        amount: Number(amount),
        description: description.trim() || null,
        transaction_date: date,
        user_id: user.id,
      });

    if (error) {
      console.error(error);
      setError(error.message);
      setSaving(false);
      return;
    }

    setAmount("");
    setDescription("");
    setShowAdd(false);
    setSaving(false);

    await loadTransactions();
  }

  async function deleteTransaction(id: number) {
    if (!confirm("هل تريد حذف هذه العملية؟")) {
      return;
    }

    const { error } = await supabase
      .from("transactions")
      .delete()
      .eq("id", id);

    if (error) {
      alert(error.message);
      return;
    }

    setTransactions((old) =>
      old.filter((transaction) => transaction.id !== id)
    );
  }

  async function logout() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  const filteredTransactions =
    activeTab === "home" || activeTab === "report"
      ? transactions
      : transactions.filter(
          (transaction) => transaction.category === activeTab
        );

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-slate-100 text-slate-900"
    >
      {/* Header */}
      <header className="sticky top-0 z-30 border-b bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4">
          <div>
            <h1 className="text-2xl font-black">حساباتنا</h1>
            <p className="mt-1 text-sm text-slate-500">
              حسابات العمل والمصاريف
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => openAdd(
                activeTab === "cake" ||
                activeTab === "delivery" ||
                activeTab === "cakeSupplies" ||
                activeTab === "car" ||
                activeTab === "personal"
                  ? activeTab
                  : "cake"
              )}
              className="rounded-2xl bg-slate-900 px-4 py-3 font-bold text-white shadow-lg hover:bg-slate-700"
            >
              + إضافة
            </button>

            <button
              onClick={logout}
              className="hidden rounded-2xl bg-slate-100 px-4 py-3 text-sm font-bold hover:bg-slate-200 sm:block"
            >
              خروج
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="mx-auto max-w-7xl overflow-x-auto px-3 pb-3">
          <div className="flex min-w-max gap-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-2xl px-4 py-2.5 text-sm font-bold transition ${
                  activeTab === tab.id
                    ? "bg-slate-900 text-white shadow"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                <span className="ml-1">{tab.icon}</span>
                {tab.title}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6">
        {error && (
          <div className="mb-5 rounded-2xl bg-red-50 p-4 text-center font-bold text-red-600">
            {error}
          </div>
        )}

        {activeTab === "home" && (
          <HomeDashboard
            totals={totals}
            money={money}
            openAdd={openAdd}
            transactions={transactions}
            deleteTransaction={deleteTransaction}
            loading={loading}
          />
        )}

        {activeTab !== "home" && activeTab !== "report" && (
          <CategoryPage
            category={activeTab}
            transactions={filteredTransactions}
            money={money}
            loading={loading}
            onAdd={() => openAdd(activeTab)}
            onDelete={deleteTransaction}
          />
        )}

        {activeTab === "report" && (
          <ReportPage
            transactions={transactions}
            totals={totals}
            money={money}
          />
        )}
      </div>

      {/* Add Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4">
          <div className="w-full max-w-lg rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-black">
                  {categoryNames[category]}
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  إضافة عملية جديدة
                </p>
              </div>

              <button
                onClick={() => setShowAdd(false)}
                className="rounded-full bg-slate-100 px-3 py-2"
              >
                ✕
              </button>
            </div>

            {/* Description only for expenses */}
            {category === "cakeSupplies" && (
              <>
                <label className="mb-2 block text-sm font-bold">
                  اسم البضاعة
                </label>

                <input
                  value={description}
                  onChange={(e) =>
                    setDescription(e.target.value)
                  }
                  placeholder="مثال: شوكولا"
                  className="mb-5 w-full rounded-2xl border px-4 py-3 text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900"
                />
              </>
            )}

            {category === "car" && (
              <>
                <label className="mb-2 block text-sm font-bold">
                  نوع المصروف
                </label>

                <input
                  value={description}
                  onChange={(e) =>
                    setDescription(e.target.value)
                  }
                  placeholder="مثال: بنزين"
                  className="mb-5 w-full rounded-2xl border px-4 py-3 text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900"
                />
              </>
            )}

            {category === "personal" && (
              <>
                <label className="mb-2 block text-sm font-bold">
                  اسم المشتريات
                </label>

                <input
                  value={description}
                  onChange={(e) =>
                    setDescription(e.target.value)
                  }
                  placeholder="مثال: أغراض منزلية"
                  className="mb-5 w-full rounded-2xl border px-4 py-3 text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900"
                />
              </>
            )}

            <label className="mb-2 block text-sm font-bold">
              السعر
            </label>

            <input
              type="number"
              inputMode="numeric"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="مثال: 250000"
              className="mb-5 w-full rounded-2xl border px-4 py-3 text-lg font-bold text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900"
            />

            <label className="mb-2 block text-sm font-bold">
              التاريخ
            </label>

            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mb-6 w-full rounded-2xl border px-4 py-3 text-slate-900 outline-none focus:border-slate-900"
            />

            <button
              onClick={addTransaction}
              disabled={saving}
              className="w-full rounded-2xl bg-slate-900 py-4 text-lg font-black text-white shadow-lg hover:bg-slate-700 disabled:opacity-50"
            >
              {saving ? "جاري الحفظ..." : "حفظ العملية"}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

/* =========================
   HOME DASHBOARD
========================= */

function HomeDashboard({
  totals,
  money,
  openAdd,
  transactions,
  deleteTransaction,
  loading,
}: {
  totals: {
    cake: number;
    delivery: number;
    cakeSupplies: number;
    car: number;
    personal: number;
    income: number;
    workExpenses: number;
    expenses: number;
    balance: number;
    workProfit: number;
  };
  money: (value: number) => string;
  openAdd: (category: Category) => void;
  transactions: Transaction[];
  deleteTransaction: (id: number) => void;
  loading: boolean;
}) {
  return (
    <>
      <section className="mb-6 rounded-3xl bg-slate-900 p-6 text-white shadow-xl">
        <p className="text-sm text-slate-300">
          المبلغ الموجود معنا
        </p>

        <div className="mt-2 text-4xl font-black">
          {money(totals.balance)}
        </div>

        <p className="mt-2 text-sm text-slate-300">
          ليرة سورية
        </p>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <SummaryCard
          icon="🧁"
          title="دخل الكيك"
          value={totals.cake}
          type="income"
          onClick={() => openAdd("cake")}
        />

        <SummaryCard
          icon="🚗"
          title="دخل التوصيل"
          value={totals.delivery}
          type="income"
          onClick={() => openAdd("delivery")}
        />

        <SummaryCard
          icon="💰"
          title="إجمالي الدخل"
          value={totals.income}
          type="income"
        />

        <SummaryCard
          icon="📦"
          title="بضاعة الكيك"
          value={totals.cakeSupplies}
          type="expense"
          onClick={() => openAdd("cakeSupplies")}
        />

        <SummaryCard
          icon="🔧"
          title="مصاريف السيارة"
          value={totals.car}
          type="expense"
          onClick={() => openAdd("car")}
        />

        <SummaryCard
          icon="🛒"
          title="المشتريات الخاصة"
          value={totals.personal}
          type="expense"
          onClick={() => openAdd("personal")}
        />
      </section>

      <section className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <InfoCard
          title="مصاريف العمل"
          value={totals.workExpenses}
          subtitle="بضاعة الكيك + السيارة"
          color="red"
          money={money}
        />

        <InfoCard
          title="المشتريات الخاصة"
          value={totals.personal}
          subtitle="مصروف شخصي"
          color="orange"
          money={money}
        />

        <InfoCard
          title="صافي ربح العمل"
          value={totals.workProfit}
          subtitle="الدخل - مصاريف العمل"
          color="green"
          money={money}
        />
      </section>

      <section className="mt-6 rounded-3xl border bg-white shadow-sm">
        <div className="border-b p-5">
          <h2 className="text-xl font-black">
            آخر العمليات
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            جميع العمليات المسجلة
          </p>
        </div>

        {loading ? (
          <div className="p-10 text-center text-slate-400">
            جاري التحميل...
          </div>
        ) : transactions.length === 0 ? (
          <div className="p-10 text-center text-slate-400">
            لا توجد عمليات حتى الآن
          </div>
        ) : (
          <TransactionList
            transactions={transactions.slice(0, 10)}
            money={money}
            onDelete={deleteTransaction}
          />
        )}
      </section>
    </>
  );
}

/* =========================
   CATEGORY PAGE
========================= */

function CategoryPage({
  category,
  transactions,
  money,
  loading,
  onAdd,
  onDelete,
}: {
  category: Category;
  transactions: Transaction[];
  money: (value: number) => string;
  loading: boolean;
  onAdd: () => void;
  onDelete: (id: number) => void;
}) {
  const total = transactions.reduce(
    (sum, t) => sum + Number(t.amount),
    0
  );

  return (
    <>
      <section className="mb-6 rounded-3xl bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-4xl">
              {categoryIcons[category]}
            </div>

            <h2 className="mt-3 text-3xl font-black">
              {categoryNames[category]}
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              جميع العمليات الخاصة بهذا البند
            </p>
          </div>

          <div className="text-left">
            <p className="text-sm text-slate-400">
              المجموع
            </p>

            <p className="mt-1 text-3xl font-black">
              {money(total)}
            </p>

            <p className="text-sm text-slate-400">
              ليرة سورية
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border bg-white shadow-sm">
        <div className="flex items-center justify-between border-b p-5">
          <h3 className="text-xl font-black">
            العمليات
          </h3>

          <button
            onClick={onAdd}
            className="rounded-2xl bg-slate-900 px-4 py-3 font-bold text-white"
          >
            + إضافة
          </button>
        </div>

        {loading ? (
          <div className="p-10 text-center text-slate-400">
            جاري التحميل...
          </div>
        ) : transactions.length === 0 ? (
          <div className="p-10 text-center">
            <div className="text-5xl">
              {categoryIcons[category]}
            </div>

            <p className="mt-4 font-bold">
              لا توجد عمليات في هذا البند
            </p>

            <button
              onClick={onAdd}
              className="mt-4 rounded-2xl bg-slate-900 px-5 py-3 font-bold text-white"
            >
              إضافة أول عملية
            </button>
          </div>
        ) : (
          <TransactionList
            transactions={transactions}
            money={money}
            onDelete={onDelete}
          />
        )}
      </section>
    </>
  );
}

/* =========================
   REPORT
========================= */

function ReportPage({
  transactions,
  totals,
  money,
}: {
  transactions: Transaction[];
  totals: {
    income: number;
    expenses: number;
    balance: number;
    cake: number;
    delivery: number;
    cakeSupplies: number;
    car: number;
    personal: number;
  };
  money: (value: number) => string;
}) {
  const [reportTab, setReportTab] = useState<
    "general" | "cake" | "car" | "personal"
  >("general");
  
  const [dailyDate, setDailyDate] = useState(
  new Date().toISOString().split("T")[0]
);

const [weeklyDate, setWeeklyDate] = useState(
  new Date().toISOString().split("T")[0]
);

const [monthlyDate, setMonthlyDate] = useState(() => {
  const now = new Date();
  return `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, "0")}`;
});

const selectedDailyDate = new Date(
  `${dailyDate}T12:00:00`
);

const selectedWeeklyDate = new Date(
  `${weeklyDate}T12:00:00`
);

const [selectedYear, selectedMonth] =
  monthlyDate.split("-").map(Number);

const selectedMonthlyDate = new Date(
  selectedYear,
  selectedMonth - 1,
  1
);

const todayTransactions = transactions.filter(
  (t) => t.transaction_date === dailyDate
);

const weekStart = new Date(selectedWeeklyDate);

weekStart.setDate(
  selectedWeeklyDate.getDate() -
    selectedWeeklyDate.getDay()
);

weekStart.setHours(0, 0, 0, 0);

const weekEnd = new Date(weekStart);

weekEnd.setDate(
  weekStart.getDate() + 6
);

weekEnd.setHours(23, 59, 59, 999);

const weekTransactions = transactions.filter(
  (t) => {
    const d = new Date(
      `${t.transaction_date}T12:00:00`
    );

    return d >= weekStart && d <= weekEnd;
  }
);

const monthStart = new Date(
  selectedYear,
  selectedMonth - 1,
  1
);

const monthEnd = new Date(
  selectedYear,
  selectedMonth,
  0,
  23,
  59,
  59,
  999
);

const monthTransactions = transactions.filter(
  (t) => {
    const d = new Date(
      `${t.transaction_date}T12:00:00`
    );

    return d >= monthStart && d <= monthEnd;
  }
);


  const total = (
    items: Transaction[],
    cat: Category
  ) =>
    items
      .filter((t) => t.category === cat)
      .reduce(
        (sum, t) => sum + Number(t.amount),
        0
      );

  const generalTable = (
    title: string,
    items: Transaction[]
  ) => {
    const cake = total(items, "cake");
    const delivery = total(items, "delivery");
    const cakeSupplies = total(
      items,
      "cakeSupplies"
    );
    const car = total(items, "car");
    const personal = total(items, "personal");

    const income = cake + delivery;

    const expenses =
      cakeSupplies + car + personal;

    return (
      <div className="rounded-3xl border bg-white shadow-sm">
        <div className="border-b p-5">
          <h3 className="text-xl font-black">
            {title}
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-right">
            <thead className="bg-slate-50">
              <tr>
                <th className="p-4">
                  البند
                </th>

                <th className="p-4">
                  الدخل
                </th>

                <th className="p-4">
                  الصرف
                </th>

                <th className="p-4">
                  الصافي
                </th>
              </tr>
            </thead>

            <tbody>
              <ReportRow
                title="دخل الكيك"
                income={cake}
                expense={0}
                money={money}
              />

              <ReportRow
                title="دخل التوصيل"
                income={delivery}
                expense={0}
                money={money}
              />

              <ReportRow
                title="بضاعة الكيك"
                income={0}
                expense={cakeSupplies}
                money={money}
              />

              <ReportRow
                title="مصاريف السيارة"
                income={0}
                expense={car}
                money={money}
              />

              <ReportRow
                title="المشتريات الخاصة"
                income={0}
                expense={personal}
                money={money}
              />

              <tr className="border-t bg-slate-50 font-black">
                <td className="p-4">
                  الإجمالي
                </td>

                <td className="p-4 text-emerald-600">
                  {money(income)}
                </td>

                <td className="p-4 text-red-600">
                  {money(expenses)}
                </td>

                <td className="p-4">
                  {money(income - expenses)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const detailedReport = (
    title: string,
    category: Category,
    weekly: Transaction[],
    monthly: Transaction[]
  ) => {
const getItems = (
  items: Transaction[]
) => {
  const groups: Record<string, number> = {};
  const counts: Record<string, number> = {};

  items
    .filter((t) => t.category === category)
    .forEach((t) => {
      const name =
        t.description?.trim() ||
        "بدون اسم";

      groups[name] =
        (groups[name] || 0) +
        Number(t.amount);

      counts[name] =
        (counts[name] || 0) + 1;
    });

  return Object.entries(groups)
    .map(([name, value]) => [
      `${name} — ${counts[name]} عمليات`,
      value,
    ] as [string, number])
    .sort(
      (a, b) => b[1] - a[1]
    );
};

    const weeklyItems = getItems(weekly);
    const monthlyItems = getItems(monthly);

    const weeklyTotal = weeklyItems.reduce(
      (sum, [, value]) => sum + value,
      0
    );

    const monthlyTotal = monthlyItems.reduce(
      (sum, [, value]) => sum + value,
      0
    );

    return (
      <div className="space-y-6">
        <div className="rounded-3xl border bg-white shadow-sm">
          <div className="border-b p-5">
            <h3 className="text-xl font-black">
              {title} — الجرد الأسبوعي
            </h3>

            <p className="mt-1 text-sm text-slate-400">
              تفصيل المصاريف بندًا بندًا
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[500px] text-right">
              <thead className="bg-slate-50">
                <tr>
                  <th className="p-4">
                    البند
                  </th>

                  <th className="p-4">
                    المبلغ
                  </th>
                </tr>
              </thead>

              <tbody>
                {weeklyItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan={2}
                      className="p-8 text-center text-slate-400"
                    >
                      لا توجد مصاريف هذا الأسبوع
                    </td>
                  </tr>
                ) : (
                  weeklyItems.map(
                    ([name, value]) => (
                      <tr
                        key={name}
                        className="border-t"
                      >
                        <td className="p-4 font-bold">
                          {name}
                        </td>

                        <td className="p-4 font-black text-red-600">
                          {money(value)} ل.س
                        </td>
                      </tr>
                    )
                  )
                )}

                <tr className="border-t bg-slate-50 font-black">
                  <td className="p-4">
                    المجموع
                  </td>

                  <td className="p-4 text-red-600">
                    {money(weeklyTotal)} ل.س
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-3xl border bg-white shadow-sm">
          <div className="border-b p-5">
            <h3 className="text-xl font-black">
              {title} — الجرد الشهري
            </h3>

            <p className="mt-1 text-sm text-slate-400">
              تفصيل المصاريف بندًا بندًا
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[500px] text-right">
              <thead className="bg-slate-50">
                <tr>
                  <th className="p-4">
                    البند
                  </th>

                  <th className="p-4">
                    المبلغ
                  </th>
                </tr>
              </thead>

              <tbody>
                {monthlyItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan={2}
                      className="p-8 text-center text-slate-400"
                    >
                      لا توجد مصاريف هذا الشهر
                    </td>
                  </tr>
                ) : (
                  monthlyItems.map(
                    ([name, value]) => (
                      <tr
                        key={name}
                        className="border-t"
                      >
                        <td className="p-4 font-bold">
                          {name}
                        </td>

                        <td className="p-4 font-black text-red-600">
                          {money(value)} ل.س
                        </td>
                      </tr>
                    )
                  )
                )}

                <tr className="border-t bg-slate-50 font-black">
                  <td className="p-4">
                    المجموع
                  </td>

                  <td className="p-4 text-red-600">
                    {money(monthlyTotal)} ل.س
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black">
            📊 الجرد
          </h2>

          <div className="print-only">
  <div className="print-only">
  <h1 className="text-2xl font-black">
    المحاسبة العائلية
  </h1>

  <p className="mt-2 text-lg font-bold">
    تقرير الجرد
  </p>

  <p className="mt-2">
    الجرد اليومي: {dailyDate}
  </p>

  <p className="mt-1">
    الجرد الأسبوعي: {weeklyDate}
  </p>

  <p className="mt-1">
    الجرد الشهري: {monthlyDate}
  </p>
</div>
</div>

          <p className="mt-1 text-sm text-slate-400">
            جرد يومي وأسبوعي وشهري
          </p>
        </div>

        <button
          onClick={() => window.print()}
          className="rounded-2xl bg-slate-900 px-5 py-3 font-bold text-white"
        >
          🖨️ طباعة الجرد
        </button>
      </div>

      {/* التبويبات */}
      <div className="mb-6 overflow-x-auto">
        <div className="flex min-w-max gap-2">
          <button
            onClick={() =>
              setReportTab("general")
            }
            className={`rounded-2xl px-5 py-3 font-bold ${
              reportTab === "general"
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-600"
            }`}
          >
            📊 الجرد العام
          </button>

          <button
            onClick={() =>
              setReportTab("cake")
            }
            className={`rounded-2xl px-5 py-3 font-bold ${
              reportTab === "cake"
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-600"
            }`}
          >
            🧁 مصاريف الكيك
          </button>

          <button
            onClick={() =>
              setReportTab("car")
            }
            className={`rounded-2xl px-5 py-3 font-bold ${
              reportTab === "car"
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-600"
            }`}
          >
            🔧 السيارة
          </button>

          <button
            onClick={() =>
              setReportTab("personal")
            }
            className={`rounded-2xl px-5 py-3 font-bold ${
              reportTab === "personal"
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-600"
            }`}
          >
            🛒 المشتريات الخاصة
          </button>
        </div>
      </div>

<div className="mb-6 rounded-3xl border bg-white p-5 shadow-sm">
  <h3 className="mb-4 text-lg font-black">
    🗓️ تحديد فترة الجرد
  </h3>

  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
    <div>
      <label className="mb-2 block text-sm font-bold">
        الجرد اليومي
      </label>

      <input
        type="date"
        value={dailyDate}
        onChange={(e) =>
          setDailyDate(e.target.value)
        }
        className="w-full rounded-2xl border px-4 py-3 text-slate-900 outline-none focus:border-slate-900"
      />
    </div>

    <div>
      <label className="mb-2 block text-sm font-bold">
        الجرد الأسبوعي
      </label>

      <input
        type="date"
        value={weeklyDate}
        onChange={(e) =>
          setWeeklyDate(e.target.value)
        }
        className="w-full rounded-2xl border px-4 py-3 text-slate-900 outline-none focus:border-slate-900"
      />
    </div>

    <div>
      <label className="mb-2 block text-sm font-bold">
        الجرد الشهري
      </label>

      <input
        type="month"
        value={monthlyDate}
        onChange={(e) =>
          setMonthlyDate(e.target.value)
        }
        className="w-full rounded-2xl border px-4 py-3 text-slate-900 outline-none focus:border-slate-900"
      />
    </div>
  </div>
</div>

      {/* الجرد العام */}
      {reportTab === "general" && (
        <>
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <InfoCard
              title="إجمالي الدخل"
              value={totals.income}
              subtitle="منذ بداية الحساب"
              color="green"
              money={money}
            />

            <InfoCard
              title="إجمالي الصرف"
              value={totals.expenses}
              subtitle="كل المصاريف"
              color="red"
              money={money}
            />

            <InfoCard
              title="المبلغ الموجود"
              value={totals.balance}
              subtitle="الدخل - الصرف"
              color="blue"
              money={money}
            />
          </div>

          {/* اليوم */}
          {generalTable(
            "📅 الجرد اليومي",
            todayTransactions
          )}

          <div className="mt-6">
            {generalTable(
              "📆 الجرد الأسبوعي",
              weekTransactions
            )}
          </div>

          <div className="mt-6">
            {generalTable(
              "🗓️ الجرد الشهري",
              monthTransactions
            )}
          </div>
        </>
      )}

      {/* مصاريف الكيك */}
      {reportTab === "cake" &&
        detailedReport(
          "🧁 مصاريف الكيك",
          "cakeSupplies",
          weekTransactions,
          monthTransactions
        )}

      {/* السيارة */}
      {reportTab === "car" &&
        detailedReport(
          "🔧 مصاريف السيارة",
          "car",
          weekTransactions,
          monthTransactions
        )}

      {/* المشتريات الخاصة */}
      {reportTab === "personal" &&
        detailedReport(
          "🛒 المشتريات الخاصة",
          "personal",
          weekTransactions,
          monthTransactions
        )}
    </div>
  );
}

/* =========================
   TRANSACTION LIST
========================= */

function TransactionList({
  transactions,
  money,
  onDelete,
}: {
  transactions: Transaction[];
  money: (value: number) => string;
  onDelete: (id: number) => void;
}) {
  return (
    <div className="divide-y">
      {transactions.map((transaction) => {
        const isIncome = incomeCategories.includes(
          transaction.category
        );

        return (
          <div
            key={transaction.id}
            className="flex items-center justify-between gap-3 p-4"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-xl">
                {categoryIcons[transaction.category]}
              </div>

              <div className="min-w-0">
                <p className="font-bold">
                  {categoryNames[transaction.category]}
                </p>

                {transaction.description && (
                  <p className="truncate text-sm text-slate-400">
                    {transaction.description}
                  </p>
                )}

                <p className="text-xs text-slate-400">
                  {transaction.transaction_date}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <span
                className={`font-black ${
                  isIncome
                    ? "text-emerald-600"
                    : "text-red-600"
                }`}
              >
                {isIncome ? "+" : "-"}
                {money(Number(transaction.amount))}
              </span>

              <button
                onClick={() => onDelete(transaction.id)}
                className="rounded-lg px-2 py-1 text-xs text-red-500 hover:bg-red-50"
              >
                حذف
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* =========================
   COMPONENTS
========================= */

function SummaryCard({
  icon,
  title,
  value,
  type,
  onClick,
}: {
  icon: string;
  title: string;
  value: number;
  type: "income" | "expense";
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={`rounded-3xl border bg-white p-5 shadow-sm ${
        onClick
          ? "cursor-pointer transition hover:-translate-y-1 hover:shadow-lg"
          : ""
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-2xl">
          {icon}
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${
            type === "income"
              ? "bg-emerald-50 text-emerald-600"
              : "bg-red-50 text-red-600"
          }`}
        >
          {type === "income" ? "دخل" : "صرف"}
        </span>
      </div>

      <p className="mt-4 text-sm text-slate-500">
        {title}
      </p>

      <p className="mt-1 text-2xl font-black">
        {new Intl.NumberFormat("en-SY").format(value)}
      </p>

      <p className="mt-1 text-xs text-slate-400">
        ليرة سورية
      </p>
    </div>
  );
}

function InfoCard({
  title,
  value,
  subtitle,
  color,
  money,
}: {
  title: string;
  value: number;
  subtitle: string;
  color: "red" | "green" | "orange" | "blue";
  money: (value: number) => string;
}) {
  const colors = {
    red: "text-red-600",
    green: "text-emerald-600",
    orange: "text-orange-600",
    blue: "text-blue-600",
  };

  return (
    <div className="rounded-3xl border bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{title}</p>

      <p
        className={`mt-2 text-2xl font-black ${colors[color]}`}
      >
        {money(value)} ل.س
      </p>

      <p className="mt-2 text-xs text-slate-400">
        {subtitle}
      </p>
    </div>
  );
}

function ReportRow({
  title,
  income,
  expense,
  money,
}: {
  title: string;
  income: number;
  expense: number;
  money: (value: number) => string;
}) {
  return (
    <tr className="border-t">
      <td className="p-4 font-bold">{title}</td>

      <td className="p-4 text-emerald-600">
        {income ? money(income) : "-"}
      </td>

      <td className="p-4 text-red-600">
        {expense ? money(expense) : "-"}
      </td>

      <td className="p-4 font-bold">
        {money(income - expense)}
      </td>
    </tr>
  );
}