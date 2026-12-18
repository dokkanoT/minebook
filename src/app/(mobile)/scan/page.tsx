import { Suspense } from 'react';
import { ScanSkeleton } from '../_components/scan/ScanSkeleton';
import { ScanWorkspace } from '../_components/scan/ScanWorkspace';

export default function MobileScanPage() {
  return (
    <Suspense fallback={<ScanSkeleton />}>
      <ScanWorkspace />
    </Suspense>
  );
}
