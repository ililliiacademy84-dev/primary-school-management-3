import { Suspense } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { Skeleton } from '@project/components/ui/skeleton';
import { useChild } from '../../../components/ParentShell';
import { GradesView } from '../../../components/portal/GradesView';

export const Route = createFileRoute('/_app/parent/grades')({
  head: () => ({ meta: [{ title: 'Grades | Parent Portal' }] }),
  component: () => {
    const { childId, child } = useChild();
    return <Suspense fallback={<Skeleton className="h-96" />}><GradesView childId={childId!} title={`${child?.name ?? 'Child'} — Grades`} /></Suspense>;
  },
});
