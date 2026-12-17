"use client";

import { useRef, useState } from "react";
import type { Order } from "@/lib/orders";
import { italianDate } from "@/lib/saleDate";

const labels = ["Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno",
  "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"];
const months = labels.map((_, i) => String(i + 1).padStart(2, "0"));
const primary = "rounded-2xl bg-[#6F2636] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50";

export default function ExportDialog({ orders }: { orders: Order[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const current = italianDate().slice(0, 4);
  const years = [...new Set([current, ...orders.map(o => italianDate(o.order_date).slice(0, 4))])];
  const [year, setYear] = useState(current);
  const [selected, setSelected] = useState(months);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function download() {
    setBusy(true);
    setError("");
    try {
      const params = new URLSearchParams({ year });
      selected.forEach(month => params.append("month", month));
      const response = await fetch("/api/orders/export?" + params);
      if (response.status === 404) {
        setError("Nessuna vendita nei mesi selezionati.");
        return;
      }
      if (!response.ok) throw new Error();
      const link = document.createElement("a");
      link.download = response.headers.get("Content-Disposition")?.split('"')[1] || "Vendite.xlsx";
      link.href = URL.createObjectURL(await response.blob());
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      dialog.current?.close();
    } catch {
      setError("Download non riuscito. Riprova.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <button className={primary} onClick={() => dialog.current?.showModal()}>Esporta Excel</button>
    <dialog ref={dialog} aria-labelledby="export-title" onCancel={e => { if (busy) e.preventDefault(); }}
      onClose={() => setError("")}
      className="m-auto max-h-[90dvh] w-[92%] max-w-md rounded-[28px] bg-[#FCFAF5] p-5 text-[#6F2636] backdrop:bg-black/40">
      <h2 id="export-title" className="monteromola-serif text-3xl">Esporta Excel</h2>
      <p className="my-3 text-sm text-neutral-600">Include tutti i clienti dei mesi selezionati.</p>
      <fieldset disabled={busy} onChange={() => setError("")}>
        <label className="flex items-center justify-between">Anno
          <select className="rounded-xl bg-white p-3" value={year} onChange={e => setYear(e.target.value)}>
            {years.map(value => <option key={value}>{value}</option>)}
          </select>
        </label>
        <div className="my-2 flex justify-between text-sm font-semibold">
          <button className="py-3" onClick={() => { setSelected(months); setError(""); }}>Seleziona tutti</button>
          <button className="py-3" onClick={() => { setSelected([]); setError(""); }}>Deseleziona tutti</button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {months.map((month, i) => <label key={month} className="flex items-center gap-2 rounded-xl bg-white p-3 text-sm">
            <input type="checkbox" className="size-5 accent-[#6F2636]" checked={selected.includes(month)}
              onChange={e => setSelected(e.target.checked ? [...selected, month] : selected.filter(m => m !== month))} />
            {labels[i]}
          </label>)}
        </div>
      </fieldset>
      {error && <p role="alert" className="mt-3">{error}</p>}
      <div className="mt-5 flex justify-between">
        <button disabled={busy} onClick={() => dialog.current?.close()}>Chiudi</button>
        <button className={primary} disabled={busy || !selected.length} onClick={download}>
          {busy ? "Preparazione…" : "Scarica Excel"}
        </button>
      </div>
    </dialog>
  </>;
}
