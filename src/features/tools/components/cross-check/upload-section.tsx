'use client';

import type { CrossCheckSourceFile } from '../../types/contacts-cross-check';
import { FileDropzone } from './file-dropzone';

interface UploadSectionProps {
  sourceA: CrossCheckSourceFile | null;
  sourceB: CrossCheckSourceFile | null;
  onFile: (file: File, target: 'A' | 'B') => void;
  onClear: (target: 'A' | 'B') => void;
}

export function UploadSection({ sourceA, sourceB, onFile, onClear }: UploadSectionProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="space-y-2">
        <p className="text-sm font-medium">شخص A</p>
        <FileDropzone
          label="فایل vCard شخص اول را بارگذاری کنید"
          fileName={sourceA?.fileName}
          count={sourceA?.contacts.length}
          onFile={(f) => onFile(f, 'A')}
          onClear={() => onClear('A')}
          badge="A"
          badgeColor="bg-purple-100 text-purple-800"
        />
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">شخص B</p>
        <FileDropzone
          label="فایل vCard شخص دوم را بارگذاری کنید"
          fileName={sourceB?.fileName}
          count={sourceB?.contacts.length}
          onFile={(f) => onFile(f, 'B')}
          onClear={() => onClear('B')}
          badge="B"
          badgeColor="bg-orange-100 text-orange-800"
        />
      </div>
    </div>
  );
}
