import { useMemo, useState, type ReactNode } from 'react';
import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { ExternalLink, MoreVertical, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@project/components/ui/button';
import { Skeleton } from '@project/components/ui/skeleton';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@project/components/ui/dropdown-menu';
import { DataTable } from './DataTable';
import { ConfirmDelete } from './ConfirmDelete';
import { StatusBadge } from './kit';
import { RecordDialog } from './RecordDialog';
import { deleteModule, getLookups, listModule } from '../lib/records.functions';
import { MODULES, type FieldDef, type ModuleKey, type Row } from '../lib/modules';
import { dateLabel, num } from '../lib/util';

export const moduleQuery = (module: ModuleKey) => queryOptions({ queryKey: ['module', module], queryFn: () => listModule({ data: { module } }) });
export const lookupsQuery = queryOptions({ queryKey: ['lookups'], queryFn: () => getLookups(), staleTime: 60_000 });
export type Lookups = Awaited<ReturnType<typeof getLookups>>;

export function cellText(f: FieldDef, v: Row[string], lk?: Lookups): ReactNode {
  if (v === null || v === '') return '—';
  if (f.type === 'bool') return v ? 'Yes' : 'No';
  if (f.type === 'datetime') return new Date(String(v)).toLocaleString('en-GB', { timeZone: 'Africa/Nairobi', dateStyle: 'medium', timeStyle: 'short' });
  if (f.type === 'date') return dateLabel(String(v));
  if (f.type === 'money' || f.type === 'number') return num(Number(v));
  if (f.type === 'link') return lk?.[f.to!].find(o => o.id === v)?.label ?? '—';
  if (f.type === 'url' || f.type === 'file') return <a href={String(v)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">Open <ExternalLink className="h-3 w-3" /></a>;
  if (f.type === 'select' && f.key === 'status') return <StatusBadge status={String(v)} />;
  if (f.type === 'long') return <span className="block max-w-xs truncate">{String(v)}</span>;
  return String(v);
}

export function ModuleManager({ module, filter, defaults, canEdit, rowActions, toolbar }: {
  module: ModuleKey; filter?: (r: Row) => boolean; defaults?: Record<string, string | number | boolean>; canEdit: boolean;
  rowActions?: (r: Row) => ReactNode; toolbar?: ReactNode;
}) {
  const m = MODULES[module];
  const fields = m.fields as FieldDef[];
  const qc = useQueryClient();
  const { data, isLoading } = useQuery(moduleQuery(module));
  const { data: lk } = useQuery(lookupsQuery);
  const [edit, setEdit] = useState<Partial<Row> | null>(null);
  const [del, setDel] = useState<Row | null>(null);
  const remove = useMutation({
    mutationFn: (id: string) => deleteModule({ data: { module, id } }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['module', module] }); setDel(null); toast.success('Deleted'); },
    onError: e => toast.error(e.message),
  });
  const rows = useMemo(() => (filter ? (data ?? []).filter(filter) : data ?? []), [data, filter]);
  const columns = useMemo<ColumnDef<Row>[]>(() => [
    ...fields.filter(f => f.list).map(f => ({
      id: f.key, header: f.label.split(' — ')[0].split(' (')[0],
      accessorFn: (r: Row) => (f.type === 'link' ? lk?.[f.to!].find(o => o.id === r[f.key])?.label ?? '' : r[f.key] ?? ''),
      cell: ({ row }: { row: { original: Row } }) => cellText(f, row.original[f.key], lk),
    })),
    { id: 'actions', header: '', cell: ({ row: { original: r } }) => (
      <div className="flex justify-end gap-1">
        {rowActions?.(r)}
        {canEdit && (
          <DropdownMenu><DropdownMenuTrigger asChild><Button size="icon" variant="ghost" className="h-7 w-7" aria-label="Actions"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end"><DropdownMenuItem onClick={() => setEdit(r)}>Edit</DropdownMenuItem><DropdownMenuItem className="text-destructive" onClick={() => setDel(r)}>Delete</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
        )}
      </div>
    ) },
  ], [fields, lk, canEdit, rowActions]);
  if (isLoading) return <Skeleton className="h-72 w-full" />;
  return (
    <>
      <DataTable data={rows} columns={columns} searchPlaceholder={`Search ${m.title.toLowerCase()}…`} emptyText={`No ${m.singular} records yet.`}
        toolbar={<div className="ms-auto flex gap-2">{toolbar}{canEdit && <Button onClick={() => setEdit({ ...defaults })}><Plus className="mr-1.5 h-4 w-4" />Add {m.singular}</Button>}</div>} />
      {edit && <RecordDialog module={module} initial={edit} onClose={() => setEdit(null)} />}
      <ConfirmDelete open={!!del} title={`Delete this ${m.singular}?`} description="This can't be undone." pending={remove.isPending} onCancel={() => setDel(null)} onConfirm={() => del && remove.mutate(del.id)} />
    </>
  );
}
