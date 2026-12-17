import { supabase } from "@/lib/supabase";
import { italianDate } from "./saleDate";

type OrderItem = {
  id: number;
  product_id: string | null;
  product_name: string;
  variant: string | null;
  category: string | null;
  quantity: number;
  unit_price: number;
};

export type Order = {
  id: number;
  order_date: string;

  customer: string | null;

  subtotal: number | null;
  discount_percent: number | null;
  is_gift: boolean | null;
  receipt_issued: boolean | null;

  total: number;

  payment_method: string | null;
  payment_status: string | null;

  box_quantity: number | null;
  box_cost: number | null;

  notes: string | null;

  order_items: OrderItem[];
};


async function pages<T>(fetchPage: (start: number, end: number) => PromiseLike<{
  data: T[] | null;
  error: unknown;
  count: number | null;
}>) {
  const rows: T[] = [];
  while (true) {
    const { data, error, count } = await fetchPage(rows.length, rows.length + 499);
    if (error) throw error;
    if (!data?.length) return rows;
    rows.push(...data);
    if (count !== null && rows.length >= count) return rows;
  }
}

export async function getOrders(period?: { year: string; months: string[] }, allowPartial = false) {
  const orders = await pages((start, end) => {
    const query = supabase.from("orders").select(
      "id,order_date,customer,subtotal,discount_percent,is_gift,receipt_issued,total,payment_method,payment_status,box_quantity,box_cost,notes", { count: "exact" }
    );
    if (period) {
      // Include a margin for UTC timestamps around New Year.
      query.gte("order_date", (Number(period.year) - 1) + "-12-31")
        .lt("order_date", (Number(period.year) + 1) + "-01-02");
    }
    return query.order("order_date").order("id").range(start, end);
  });
  const selected = orders.filter(order => {
    if (!period) return true;
    const day = italianDate(order.order_date);
    return day.slice(0, 4) === period.year && period.months.includes(day.slice(5, 7));
  });

  let incomplete = false;
  const grouped = new Map<string, OrderItem[]>();
  try {
    for (let i = 0; i < selected.length; i += 80) {
      const ids = selected.slice(i, i + 80).map(order => order.id);
      const items = await pages((start, end) => supabase.from("order_items")
        .select("id,order_id,product_id,product_name,variant,category,quantity,unit_price", { count: "exact" })
        .in("order_id", ids).order("id").range(start, end));
      for (const item of items) {
        const key = String(item.order_id);
        const group = grouped.get(key) ?? [];
        group.push({ ...item, quantity: Number(item.quantity), unit_price: Number(item.unit_price) });
        grouped.set(key, group);
      }
    }
  } catch (error) {
    if (!allowPartial) throw error;
    grouped.clear();
    incomplete = true;
  }

  const result = selected.map((order): Order => ({
    ...order,
    subtotal: order.subtotal == null ? null : Number(order.subtotal),
    discount_percent: order.discount_percent == null ? null : Number(order.discount_percent),
    box_quantity: order.box_quantity == null ? null : Number(order.box_quantity),
    box_cost: order.box_cost == null ? null : Number(order.box_cost),
    total: Number(order.total),
    order_items: grouped.get(String(order.id)) ?? [],
  }));
  return { orders: result, incomplete };
}
