import { Suspense } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { Skeleton } from '@project/components/ui/skeleton';
import { useChild } from '../../../components/ParentShell';
import { ProfileView } from '../../../components/portal/ProfileView';

export const Route = createFileRoute('/_app/parent/child')({
  head: () => ({ meta: [{ title: 'Child Profile | Parent Portal' }] }),
  component: () => {
    const { childId, child } = useChild();
    return <Suspense fallback={<Skeleton className="h-96" />}><ProfileView childId={childId!} title={child?.name ?? 'Child profile'} /></Suspense>;
  },
});
