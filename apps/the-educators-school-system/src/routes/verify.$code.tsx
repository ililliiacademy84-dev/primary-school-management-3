import { createFileRoute } from '@tanstack/react-router';
import { BadgeCheck, ShieldX } from 'lucide-react';
import { verifyCertificate } from '../lib/documents.functions';

export const Route = createFileRoute('/verify/$code')({
  head: () => ({ meta: [{ title: 'Certificate verification' }] }),
  loader: ({ params }) => verifyCertificate({ data: { code: params.code } }),
  component: Verify,
});

function Verify() {
  const c = Route.useLoaderData();
  const ok = c && c.status === 'Valid';
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted p-6">
      <div className="w-full max-w-md rounded-2xl bg-card p-8 text-center shadow-xl">
        {ok ? <BadgeCheck className="mx-auto h-14 w-14 text-emerald-600" /> : <ShieldX className="mx-auto h-14 w-14 text-destructive" />}
        <h1 className="mt-4 text-xl font-semibold">{!c ? 'Certificate not found' : ok ? 'Genuine certificate' : 'Certificate revoked'}</h1>
        {c ? (
          <dl className="mt-5 space-y-2 text-left text-sm">
            {[['School', c.school], ['Certificate', c.title], ['Awarded to', c.name], ['Number', c.number], ['Issued on', c.issuedOn], ['Status', c.status]].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b pb-2"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>
            ))}
          </dl>
        ) : <p className="mt-2 text-sm text-muted-foreground">This code doesn't match any certificate issued by the school.</p>}
      </div>
    </div>
  );
}
