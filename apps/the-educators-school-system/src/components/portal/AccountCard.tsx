import { useState } from 'react';
import { useRouteContext } from '@tanstack/react-router';
import { KeyRound, LogOut, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { logout, updateProfile } from 'zitejs/auth';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Card } from '../StudentShell';

/** Sign-in account details: edit your name, see how sign-in works, sign out. */
export function AccountCard() {
  const { user } = useRouteContext({ from: '__root__' });
  const [first, setFirst] = useState(user?.firstName ?? '');
  const [last, setLast] = useState(user?.lastName ?? '');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    const { error } = await updateProfile({ firstName: first.trim(), lastName: last.trim() });
    setBusy(false);
    if (error) toast.error('Could not save your name'); else toast.success('Profile updated');
  };
  return (
    <Card className="space-y-4 p-5">
      <h2 className="text-sm font-semibold uppercase tracking-wider">My account</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1"><Label>First name</Label><Input value={first} onChange={e => setFirst(e.target.value)} /></div>
        <div className="space-y-1"><Label>Last name</Label><Input value={last} onChange={e => setLast(e.target.value)} /></div>
        <div className="space-y-1"><Label>Sign-in email</Label><Input value={user?.email ?? ''} disabled /></div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy || !first.trim()} onClick={save}>Save profile</Button>
        <Button variant="outline" onClick={() => logout()}><LogOut className="mr-1.5 h-4 w-4" />Sign out</Button>
      </div>
      <div className="flex gap-2 rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">
        <KeyRound className="h-4 w-4 shrink-0" />
        <p><b>No password to forget.</b> You sign in with a one-time code emailed to you each time, so there is nothing to reset — if you can read your email you can always get back in. <ShieldCheck className="inline h-3 w-3" /> Sessions are secured by the school's platform and end when you sign out.</p>
      </div>
    </Card>
  );
}
