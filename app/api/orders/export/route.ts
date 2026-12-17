import * as XLSX from "xlsx";
import { getOrders } from "@/lib/orders";
import { italianDate } from "@/lib/saleDate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const euro = '#,##0.00 "€"';
type Row = (number | string | null)[];

function sheet(rows: Row[], widths: number[], formats: Record<number, string>) {
  const result = XLSX.utils.aoa_to_sheet(rows);
  result["!cols"] = widths.map(wch => ({ wch }));
  result["!autofilter"] = { ref: result["!ref"]! };
  for (let r = 1; r < rows.length; r++) {
    for (const [column, format] of Object.entries(formats)) {
      const cell = result[XLSX.utils.encode_cell({ r, c: Number(column) })];
      if (cell) cell.z = format;
    }
  }
  return result;
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const year = params.get("year") ?? "";
  const months = [...new Set(params.getAll("month"))].sort();
  const filtered = params.has("year") || months.length > 0;
  if (filtered && (!/^[12]\d{3}$/.test(year) || !months.length ||
      months.some(month => !/^(0[1-9]|1[0-2])$/.test(month)))) {
    return Response.json({ error: "Periodo non valido." }, { status: 400 });
  }

  try {
    const { orders } = await getOrders(filtered ? { year, months } : undefined);
    if (!orders.length) {
      return new Response("Nessuna vendita nel periodo selezionato.", { status: 404 });
    }

    const common = ["ID vendita", "Data vendita", "Cliente"];
    const sales: Row[] = [[...common, "Subtotale", "Sconto percentuale", "Omaggio",
      "Quantità confezioni", "Costo confezioni", "Totale vendita", "Metodo di pagamento",
      "Stato pagamento", "Stato scontrino", "Note"]];
    const details: Row[] = [[...common, "Categoria prodotto", "Nome prodotto", "Variante",
      "Quantità", "Prezzo unitario", "Totale riga prima degli sconti"]];

    for (const order of orders) {
      // Excel counts days from 1899-12-30. Use the calendar date in Rome.
      const date = Date.parse(italianDate(order.order_date)) / 86400000 + 25569;
      const base = [order.id, date, order.customer || "Vendita diretta"];
      sales.push([...base, order.subtotal, (order.discount_percent ?? 0) / 100,
        order.is_gift ? "Sì" : "No", order.box_quantity ?? 0, order.box_cost ?? 0,
        order.total, order.payment_method, order.payment_status,
        order.receipt_issued ? "Emesso" : "Da emettere", order.notes]);
      for (const item of order.order_items) {
        details.push([...base, item.category, item.product_name, item.variant,
          item.quantity, item.unit_price, Number((item.quantity * item.unit_price).toFixed(2))]);
      }
    }

    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet(sales,
      [16, 18, 30, 17, 24, 14, 24, 23, 21, 26, 30, 22, 48],
      { 1: "dd/mm/yyyy", 3: euro, 4: "0.00%", 7: euro, 8: euro }), "Vendite");
    XLSX.utils.book_append_sheet(book, sheet(details,
      [16, 18, 30, 25, 32, 24, 14, 21, 34],
      { 1: "dd/mm/yyyy", 7: euro, 8: euro }), "Dettaglio prodotti");

    const period = filtered ? year + "_mesi_" + months.join("-") : "completo";
    return new Response(XLSX.write(book, { type: "buffer", bookType: "xlsx" }), {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="Vendite_Monteromola_' + period + '.xlsx"',
      },
    });
  } catch {
    return Response.json({ error: "Esportazione non riuscita." }, { status: 500 });
  }
}
