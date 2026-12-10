"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Business = { businessId: string; business: string; cashIn: number; cashOut: number };
type Report = { from: string; asOf: string; business: Business[] };
type ViewState =
  | { kind: "loading" | "login" | "forbidden" | "unavailable" }
  | { kind: "no_snapshot" }
  | { kind: "ready"; report: Report };
const currency = new Intl.NumberFormat("id-ID", {
  style: "currency", currency: "IDR", maximumFractionDigits: 0,
});
const day = (value: string) => value.split("-").reverse().join("/");
const box = "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6";
const action = "inline-flex min-h-11 items-center rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-50";
const isDay = (value: unknown) => typeof value === "string" && /^20\d{2}-\d{2}-\d{2}$/.test(value);
function readReport(value: unknown): Report | null {
  if (typeof value !== "object" || value === null) return null;
  const r = value as Partial<Report>;
  if (!isDay(r.from) || !isDay(r.asOf) || !Array.isArray(r.business) || r.business.length === 0) return null;
  if (!r.business.every((b) => b && typeof b.businessId === "string" &&
    typeof b.business === "string" && Number.isFinite(b.cashIn) && Number.isFinite(b.cashOut))) return null;
  return r as Report;
}

export default function OwnerHomePage() {
  const [state, setState] = useState<ViewState>({ kind: "loading" });
  useEffect(() => {
    const abort = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/finance/catatin?days=7", {
          cache: "no-store", credentials: "same-origin", signal: abort.signal,
        });
        if (abort.signal.aborted) return;
        if (response.status === 401) return setState({ kind: "login" });
        if (response.status === 403) return setState({ kind: "forbidden" });
        const payload = await response.json();
        if (abort.signal.aborted) return;
        if (response.status === 503 && ["SNAPSHOT_NOT_CONFIGURED", "INVALID_SNAPSHOT"].includes(payload?.code)) {
          return setState({ kind: "no_snapshot" });
        }
        const report = response.ok ? readReport(payload) : null;
        if (response.ok && !report) return setState({ kind: "no_snapshot" });
        setState(report ? { kind: "ready", report } : { kind: "unavailable" });
      } catch {
        if (!abort.signal.aborted) setState({ kind: "unavailable" });
      }
    }
    void load();
    return () => abort.abort();
  }, []);
  const canShow = state.kind === "ready" || state.kind === "no_snapshot";
  const fnb = state.kind === "ready" ? state.report.business.filter((row) => ["nusa food", "f&b", "nusa food (f&b)"].includes(row.business.trim().toLowerCase())) : [];
  const todayWib = (d = new Date()) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 pb-12 pt-8 sm:px-8 sm:pt-12">
      <header className="mb-6 rounded-3xl bg-slate-950 px-5 py-8 text-white sm:p-10">
        <p className="text-xs font-bold uppercase tracking-widest text-teal-300">Rumah NF3 · Khusus owner</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">Apa yang perlu dilihat hari ini?</h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300">Lihat pengeluaran F&B, omzet Nusa Fishing, dan pekerjaan yang perlu ditindaklanjuti. Keputusan tetap dilakukan di aplikasi asal.</p>
      </header>
      {!canShow && <section className={box} aria-live="polite">
        {state.kind === "loading" && <p>Memeriksa akses owner…</p>}
        {state.kind === "login" && <><p>Masuk dengan akun owner untuk melihat ringkasan.</p><Link className={action + " mt-3"} href="/login">Masuk ke NF3</Link></>}
        {state.kind === "forbidden" && <p>Halaman ini hanya untuk owner.</p>}
        {state.kind === "unavailable" && <p>Akses owner belum bisa diverifikasi. Tidak ada angka yang ditampilkan.</p>}
      </section>}
      {canShow && <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <section className={box} aria-labelledby="kas">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">01 · Catatin</p>
          <h2 id="kas" className="mt-2 text-xl font-semibold">Pengeluaran F&B</h2>
          {state.kind === "ready" ? <>
            <p className="mt-2 text-sm text-slate-600">Snapshot {day(state.report.from)} sampai {day(state.report.asOf)} · Bukan data langsung{state.report.asOf !== todayWib() ? " · Bukan angka hari ini" : ""}.</p>
            <ul className="mt-3 divide-y divide-slate-200">
              {fnb.map((b) => <li className="py-3" key={b.businessId}>
                <p className="font-semibold">{b.business}</p>
                <p className="mt-1 text-sm">Kas keluar tercatat: {currency.format(b.cashOut)}</p>
              </li>)}
            </ul>
            {fnb.length === 0 && <p className="mt-3 text-sm text-slate-600">Data F&B belum teridentifikasi di snapshot. Angkanya tidak ditampilkan.</p>}
            <p className="mt-2 text-xs text-slate-600">Bukan omzet atau laba. Transfer internal dan koreksi saldo tidak dihitung.</p>
          </> : <p className="mt-2 text-sm text-slate-600">Snapshot Catatin belum tersedia atau belum bisa dibaca. Angkanya tidak ditampilkan.</p>}
          <Link className={action + " mt-4"} href="/finance/catatin">Buka rincian Catatin</Link>
        </section>
        <section className={box} aria-labelledby="moka">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">02 · Moka</p>
          <h2 id="moka" className="mt-2 text-xl font-semibold">Omzet Nusa Fishing</h2>
          <p className="mt-2 text-sm text-slate-600">Ringkasan omzet dari Moka belum terverifikasi. Tidak memakai angka iklan atau pengeluaran Catatin sebagai pengganti.</p>
        </section>
        <section className={box} aria-labelledby="task">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">03 · Task NF3</p>
          <h2 id="task" className="mt-2 text-xl font-semibold">Tugas dan keputusan</h2>
          <p className="mt-2 text-sm text-slate-600">Jumlah tugas lewat tenggat dan pengajuan menunggu ACC belum tersambung. Lihat status resmi di Task; halaman ini tidak menyetujui pengajuan.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a className={action} href="https://tugas.nf3.company/dashboard/manager-worklog">Buka Kontrol Gigin</a>
            <a className={action} href="https://tugas.nf3.company/">Buka Task NF3</a>
          </div>
        </section>
      </div>}
    </main>
  );
}
