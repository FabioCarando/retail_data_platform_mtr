<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Tenuta Monteromola

Gestionale mobile per vendite di vino e miele. Next.js App Router, React, TypeScript, Tailwind CSS, Lucide, Supabase PostgreSQL, SheetJS xlsx. Repository GitHub e distribuzione Vercel. Preservare la PWA per iPhone.

## Architettura

- app/page.tsx mostra il mese corrente, il confronto col precedente, le giacenze e gli scontrini in sospeso.
- app/sales/new registra vendite. app/orders carica sul server lo storico dinamico. History filtra in memoria anche i riepiloghi e le vendite in attesa. ExportDialog seleziona anno e mesi indipendentemente dal cliente.
- app/api/orders/export espone GET in runtime Node. Senza parametri esporta tutto per app/reports. Con year e month ripetuto a due cifre genera Vendite e Dettaglio prodotti in ordine cronologico. Risponde 400 per periodi errati e 404 per periodi vuoti.
- lib/orders.ts pagina entrambe le tabelle con ordinamento stabile e gruppi di ID. Evitare esportazioni parziali in caso di errore. lib/saleDate.ts centralizza il calendario italiano.
- app/performance mostra sei mesi. app/inventory e app/prices gestiscono quantità e prezzi. components contiene navigazione, pagamenti, scontrini ed eliminazione. lib/supabase.ts configura il client condiviso.
- app/layout.tsx, app/globals.css, app/app/manifest.ts e public contengono struttura, stili, manifest, icone e immagini.

## Database e regole

Campi verificati nelle query e nelle scritture del repository. Mancano DDL e migrazioni locali per confermare tipi SQL, vincoli e policy effettivi.

- orders contiene id, order_date, customer, subtotal, discount_percent, is_gift, receipt_issued, total, payment_method, payment_status, box_quantity, box_cost, notes.
- order_items contiene id, order_id collegato a orders.id, product_id, product_name, variant, category, quantity, unit_price.
- inventory contiene id, product_id, product_name, variant, category, quantity, price, updated_at.
- Usare order_date e il giorno Europe/Rome per storico, statistiche ed Excel. Nuove vendite a mezzogiorno italiano con offset stagionale. Data obbligatoria fino a oggi. Non usare created_at come data vendita.
- Conservare i prezzi originali sulle righe e calcolare gli importi riga prima degli sconti. Sconto e omaggio sono sull'ordine. Omaggio con incasso zero e scarico regolare. Le confezioni partecipano allo scarico tramite RPC decrement_inventory. Mantenere invariati aggiornamenti e ripristini del magazzino.
- Incassi dello storico per Pagato esclusi omaggi. Separare In attesa di pagamento. IVA vino 22%, miele 10%. receipt_issued falso o nullo significa da emettere. ReceiptStatusButton aggiorna lo stato indipendentemente dal pagamento.

## Sviluppo e sicurezza

Controllare git status e preservare le modifiche locali. Usare componenti esistenti, interfaccia italiana mobile-first, bordeaux #6F2636 su crema #FCFAF5, tipografia elegante e controlli touch. Gestire caricamento, assenza dati ed errori.

Usare npm run dev e controllare con npx tsc --noEmit, npm run lint e npm run build. Usare dati sintetici per i test. Non includere segreti, file di ambiente o informazioni dei clienti in codice, log e documentazione. Rispettare RLS, evitare chiavi privilegiate, modifiche superflue allo schema e cancellazioni. Richiedere autorizzazione esplicita per commit, push e deployment.
