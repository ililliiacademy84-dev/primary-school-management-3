import { createFileRoute } from '@tanstack/react-router';
import { ProfileView, profileQuery } from '../../../components/portal/ProfileView';
import { AccountCard } from '../../../components/portal/AccountCard';

export const Route = createFileRoute('/_app/portal/')({
  head: () => ({ meta: [{ title: 'My Profile | Student Portal' }] }),
  loader: ({ context }) => context.queryClient.query(profileQuery()),
  component: () => <div className="space-y-4"><ProfileView /><div className="mx-auto max-w-6xl"><AccountCard /></div></div>,
});
