import { useState } from 'react';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { PageHeader } from '../../components/kit';
import { StudentForm, emptyStudent } from '../../components/StudentForm';
import { InquiriesTab } from '../../components/admissions/InquiriesTab';
import { BulkImport } from '../../components/admissions/BulkImport';
import { admitStudent, type StudentInput } from '../../lib/students.functions';
import { structureQuery } from '../../lib/queries';

export const Route = createFileRoute('/_app/admissions')({
  validateSearch: z.object({ tab: z.enum(['admit', 'inquiries', 'bulk']).optional() }),
  head: () => ({ meta: [{ title: 'Admissions | The Educators' }] }),
  loader: ({ context }) => context.queryClient.query(structureQuery),
  component: Admissions,
});

function Admissions() {
  const { tab = 'admit' } = Route.useSearch();
  const nav = useNavigate({ from: Route.fullPath });
  const [prefill, setPrefill] = useState<{ data: StudentInput; inquiryId?: string; key: number }>({ data: emptyStudent, key: 0 });
  const qc = useQueryClient();
  const admit = useMutation({
    mutationFn: (v: StudentInput) => admitStudent({ data: { ...v, inquiryId: prefill.inquiryId } }),
    onSuccess: async r => {
      toast.success(`Admitted — admission no. ${r.admissionNumber}`);
      await qc.invalidateQueries({ queryKey: ['students'] });
      qc.invalidateQueries({ queryKey: ['structure'] });
      qc.invalidateQueries({ queryKey: ['inquiries'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      nav({ to: '/print/admission/$id', params: { id: r.id } });
    },
    onError: e => toast.error(e.message),
  });
  return (
    <div>
      <PageHeader title="Admission Management" icon={UserPlus} />
      <Tabs value={tab} onValueChange={t => nav({ search: { tab: t as 'admit' } })}>
        <TabsList className="mb-4">
          <TabsTrigger value="admit">Admit student</TabsTrigger>
          <TabsTrigger value="inquiries">Admission inquiries</TabsTrigger>
          <TabsTrigger value="bulk">Bulk import</TabsTrigger>
        </TabsList>
        <TabsContent value="admit">
          <div className="rounded-lg border bg-card p-5 shadow-sm">
            <StudentForm key={prefill.key} initial={prefill.data} submitLabel="Save & print form" pending={admit.isPending} onSubmit={v => admit.mutate(v)} />
          </div>
        </TabsContent>
        <TabsContent value="inquiries">
          <InquiriesTab onConvert={(data, inquiryId) => { setPrefill({ data, inquiryId, key: Date.now() }); nav({ search: { tab: 'admit' } }); }} />
        </TabsContent>
        <TabsContent value="bulk"><BulkImport /></TabsContent>
      </Tabs>
    </div>
  );
}
