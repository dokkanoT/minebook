import { Suspense } from 'react';
import { ScanWorkspace } from '../_components/scan/ScanWorkspace';

export default function MobileScanPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center text-xs text-gray-400">
          読み込み中...
        </div>
      }
    >
      <ScanWorkspace />
    </Suspense>
  );
}
