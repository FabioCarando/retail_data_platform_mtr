import { getOrders } from "@/lib/orders";
import History from "./History";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const data = await getOrders(undefined, true).catch(() => null);
  if (!data) {
    return <main className="p-8 text-center" role="alert">
      Impossibile caricare lo storico. <form action="/orders"><button className="underline">Riprova</button></form>
    </main>;
  }
  return <>
    {data.incomplete && <p role="alert" className="bg-[#FCFAF5] p-4 text-center text-[#6F2636]">
      Dettagli prodotti non disponibili. I calcoli IVA potrebbero essere incompleti. Ricarica la pagina.
    </p>}
    <History allOrders={data.orders.reverse()} />
  </>;
}
