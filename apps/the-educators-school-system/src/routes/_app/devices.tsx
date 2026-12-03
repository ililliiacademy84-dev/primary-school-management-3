import { createFileRoute } from '@tanstack/react-router';
import { Fingerprint } from 'lucide-react';
import { PageHeader } from '../../components/kit';
import { ModuleManager } from '../../components/ModuleManager';

export const Route = createFileRoute('/_app/devices')({
  head: () => ({ meta: [{ title: 'Attendance Devices | The Educators' }] }),
  component: () => (
    <div className="space-y-4">
      <PageHeader title="Biometric & Barcode Devices" icon={Fingerprint} />
      <p className="text-sm text-muted-foreground">Register the biometric, barcode, RFID and face-recognition devices used for attendance.</p>
      <ModuleManager module="devices" canEdit defaults={{ status: 'Online', deviceType: 'Biometric' }} />
    </div>
  ),
});
