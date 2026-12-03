import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Camera, Loader2, UserCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useUpload } from 'zitejs/upload';
import { updateProfile } from 'zitejs/auth';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { PageHeader } from '../../components/kit';
import { getMyProfile, updateMyProfile } from '../../lib/emis.functions';
import { LANGUAGES, setLanguage } from '../../i18n';

const profileQuery = queryOptions({ queryKey: ['staff', 'profile'], queryFn: () => getMyProfile() });

export const Route = createFileRoute('/_app/profile')({
  head: () => ({ meta: [{ title: 'My Profile | The Educators' }] }),
  loader: ({ context }) => context.queryClient.query(profileQuery),
  component: ProfilePage,
});

function ProfilePage() {
  const { t, i18n } = useTranslation();
  const { data } = useSuspenseQuery(profileQuery);
  const [v, setV] = useState({ phone: data.phone, qualification: data.qualification, specialization: data.specialization, photoUrl: data.photo });
  const [first, ...rest] = data.name.split(' ');
  const [name, setName] = useState({ firstName: first ?? '', lastName: rest.join(' ') });
  const { upload, isUploading } = useUpload();
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: async () => {
      const { error } = await updateProfile(name);
      if (error) throw new Error(String(error.message ?? error));
      await updateMyProfile({ data: v });
    },
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['staff'] }); toast.success(t('msg.saved')); },
    onError: e => toast.error(e.message),
  });
  const onPhoto = async (f?: File) => {
    if (!f) return;
    if (!f.type.startsWith('image/')) return toast.error('Choose an image file');
    try { setV({ ...v, photoUrl: (await upload(f)).url }); } catch { toast.error('Photo upload failed'); }
  };
  return (
    <div className="max-w-3xl">
      <PageHeader title={t('nav.profile')} icon={UserCircle} />
      <div className="grid gap-6 rounded-lg border bg-card p-5 shadow-sm md:grid-cols-[160px_1fr]">
        <label className="relative flex aspect-square cursor-pointer flex-col items-center justify-center overflow-hidden rounded-full border-2 border-dashed bg-muted text-muted-foreground">
          {v.photoUrl ? <img src={v.photoUrl} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <Camera className="h-8 w-8" />}
          {isUploading && <Loader2 className="absolute h-6 w-6 animate-spin" />}
          <input type="file" accept="image/*" className="hidden" onChange={e => onPhoto(e.target.files?.[0])} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5"><Label>First name</Label><Input value={name.firstName} onChange={e => setName({ ...name, firstName: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>Last name</Label><Input value={name.lastName} onChange={e => setName({ ...name, lastName: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>Email (sign-in)</Label><Input value={data.email} disabled /></div>
          <div className="space-y-1.5"><Label>Role</Label><Input value={data.role} disabled /></div>
          <div className="space-y-1.5"><Label>Staff ID</Label><Input value={data.staffId || '—'} disabled /></div>
          <div className="space-y-1.5"><Label>Phone</Label><Input value={v.phone} onChange={e => setV({ ...v, phone: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>Qualification</Label><Input value={v.qualification} onChange={e => setV({ ...v, qualification: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>Specialization</Label><Input value={v.specialization} onChange={e => setV({ ...v, specialization: e.target.value })} /></div>
          <div className="space-y-1.5 sm:col-span-2"><Label>{t('common.language')}</Label>
            <div className="flex flex-wrap gap-2">{LANGUAGES.map(l => <Button key={l.code} size="sm" variant={i18n.language === l.code ? 'default' : 'outline'} onClick={() => setLanguage(l.code)}>{l.label}</Button>)}</div></div>
          <p className="text-xs text-muted-foreground sm:col-span-2">Sign-in uses a one-time code sent to your email, so there is no password to reset. Sessions end when you log out.</p>
          <div className="sm:col-span-2"><Button disabled={save.isPending || isUploading || !name.firstName.trim()} onClick={() => save.mutate()}>{save.isPending && <Loader2 className="me-2 h-4 w-4 animate-spin" />}{t('common.save')}</Button></div>
        </div>
      </div>
    </div>
  );
}
