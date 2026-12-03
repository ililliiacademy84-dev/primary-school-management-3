import { createFileRoute } from '@tanstack/react-router';
import { PortalTitle } from '../../../components/StudentShell';
import { AccountCard } from '../../../components/portal/AccountCard';

export const Route = createFileRoute('/_app/parent/account')({
  head: () => ({ meta: [{ title: 'My Account | Parent Portal' }] }),
  component: () => <div className="mx-auto max-w-4xl"><PortalTitle title="My Account" /><AccountCard /></div>,
});
