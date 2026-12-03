import { createFileRoute } from '@tanstack/react-router';
import { GradesView, gradesQuery } from '../../../components/portal/GradesView';

export const Route = createFileRoute('/_app/portal/grades')({
  head: () => ({ meta: [{ title: 'My Grade | Student Portal' }] }),
  loader: ({ context }) => context.queryClient.query(gradesQuery()),
  component: () => <GradesView />,
});
