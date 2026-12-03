import { useMemo, useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Minus, Package, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { PageHeader, Panel, SimpleRows, StatTile } from '../../components/kit';
import { ModuleManager, moduleQuery } from '../../components/ModuleManager';
import { recordSale } from '../../lib/ops.functions';
import { money, num, todayIso } from '../../lib/util';

export const Route = createFileRoute('/_app/shop')({
  head: () => ({ meta: [{ title: 'Stock & Point of Sale | The Educators' }] }),
  component: Shop,
});

function Pos() {
  const qc = useQueryClient();
  const { data: products = [] } = useQuery(moduleQuery('products'));
  const [q, setQ] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [customer, setCustomer] = useState('');
  const [method, setMethod] = useState<'Cash' | 'Mobile Money' | 'Bank'>('Cash');
  const lines = Object.entries(cart).map(([id, qty]) => ({ p: products.find(p => p.id === id)!, qty })).filter(l => l.p);
  const total = lines.reduce((a, l) => a + Number(l.p.price ?? 0) * l.qty, 0);
  const add = (id: string, d: number) => setCart(c => {
    const stock = Number(products.find(p => p.id === id)?.stock ?? 0);
    const n = Math.min(Math.max((c[id] ?? 0) + d, 0), stock);
    const { [id]: _, ...rest } = c; return n ? { ...rest, [id]: n } : rest;
  });
  const sell = useMutation({
    mutationFn: () => recordSale({ data: { items: lines.map(l => ({ productId: l.p.id, qty: l.qty })), customer, method } }),
    onSuccess: r => { qc.invalidateQueries({ queryKey: ['module'] }); setCart({}); setCustomer(''); toast.success(`Sale ${r.receipt} — ${money(r.total)}`); },
    onError: e => toast.error(e.message),
  });
  const shown = products.filter(p => String(p.productName ?? '').toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-3 lg:col-span-2">
        <Input placeholder="Search products…" value={q} onChange={e => setQ(e.target.value)} className="sm:w-72" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map(p => (
            <button key={p.id} disabled={Number(p.stock ?? 0) <= (cart[p.id] ?? 0)} onClick={() => add(p.id, 1)}
              className="rounded-lg border bg-card p-3 text-left shadow-sm transition hover:border-primary disabled:opacity-50">
              <div className="font-medium">{String(p.productName)}</div>
              <div className="text-xs text-muted-foreground">{String(p.category ?? '')} · {num(Number(p.stock ?? 0))} in stock</div>
              <div className="mt-1 font-semibold text-primary">{money(Number(p.price ?? 0))}</div>
            </button>
          ))}
          {!shown.length && <p className="text-sm text-muted-foreground">Add products in the Products tab first.</p>}
        </div>
      </div>
      <Panel title="Cart">
        <div className="space-y-2">
          {lines.map(l => (
            <div key={l.p.id} className="flex items-center gap-2 text-sm">
              <span className="flex-1 truncate">{String(l.p.productName)}</span>
              <Button size="icon" variant="outline" className="h-6 w-6" onClick={() => add(l.p.id, -1)}><Minus className="h-3 w-3" /></Button>
              <span className="w-6 text-center">{l.qty}</span>
              <Button size="icon" variant="outline" className="h-6 w-6" onClick={() => add(l.p.id, 1)}><Plus className="h-3 w-3" /></Button>
              <span className="w-20 text-right">{money(Number(l.p.price ?? 0) * l.qty)}</span>
              <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => add(l.p.id, -l.qty)}><Trash2 className="h-3 w-3" /></Button>
            </div>
          ))}
          {!lines.length && <p className="py-6 text-center text-sm text-muted-foreground">Tap a product to add it.</p>}
          <div className="flex justify-between border-t pt-2 font-semibold"><span>Total</span><span>{money(total)}</span></div>
          <Input placeholder="Customer (optional)" value={customer} onChange={e => setCustomer(e.target.value)} />
          <Select value={method} onValueChange={v => setMethod(v as typeof method)}><SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{['Cash', 'Mobile Money', 'Bank'].map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent></Select>
          <Button className="w-full" disabled={!lines.length || sell.isPending} onClick={() => sell.mutate()}><ShoppingCart className="mr-1.5 h-4 w-4" />Complete sale</Button>
        </div>
      </Panel>
    </div>
  );
}

function StockReport() {
  const { data: products = [] } = useQuery(moduleQuery('products'));
  const { data: sales = [] } = useQuery(moduleQuery('sales'));
  const month = todayIso().slice(0, 7);
  const value = useMemo(() => products.reduce((a, p) => a + Number(p.price ?? 0) * Number(p.stock ?? 0), 0), [products]);
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile value={money(value)} label="Stock value" color="blue" icon={Package} />
        <StatTile value={money(sales.filter(s => String(s.saleDate ?? '').startsWith(month)).reduce((a, s) => a + Number(s.total ?? 0), 0))} label="Sales this month" color="green" icon={ShoppingCart} />
        <StatTile value={products.filter(p => Number(p.stock ?? 0) <= 5).length} label="Low stock (≤5)" color="red" icon={Package} />
      </div>
      <SimpleRows head={['Product', 'Category', 'Price', 'In stock', 'Value']} empty="No products yet."
        rows={products.map(p => [String(p.productName), String(p.category ?? ''), money(Number(p.price ?? 0)), <span key="s" className={Number(p.stock ?? 0) <= 5 ? 'font-semibold text-destructive' : ''}>{num(Number(p.stock ?? 0))}</span>, money(Number(p.price ?? 0) * Number(p.stock ?? 0))])} />
    </div>
  );
}

function Shop() {
  return (
    <div className="space-y-4">
      <PageHeader title="Stock & Inventory" icon={Package} />
      <Tabs defaultValue="pos">
        <TabsList className="mb-4 flex-wrap"><TabsTrigger value="pos">Point of sale</TabsTrigger><TabsTrigger value="products">Products & stock</TabsTrigger><TabsTrigger value="sales">Sales</TabsTrigger><TabsTrigger value="report">Stock & sales report</TabsTrigger></TabsList>
        <TabsContent value="pos"><Pos /></TabsContent>
        <TabsContent value="products"><ModuleManager module="products" canEdit defaults={{ category: 'Stationery', stock: 0 }} /></TabsContent>
        <TabsContent value="sales"><ModuleManager module="sales" canEdit={false} /></TabsContent>
        <TabsContent value="report"><StockReport /></TabsContent>
      </Tabs>
    </div>
  );
}
