'use client';

import { AuditLog } from '@/types/audit';

interface Props {
  log: AuditLog | null;
  onClose: () => void;
}

export default function AuditDetailsModal({
  log,
  onClose,
}: Props) {
  if (!log) return null;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center">

      <div className="bg-white rounded-xl p-6 w-[700px]">

        <h2 className="text-xl font-semibold mb-4">
          Audit Details
        </h2>

        <pre className="overflow-auto text-sm bg-gray-100 p-4 rounded">
          {JSON.stringify(
            log,
            null,
            2,
          )}
        </pre>

        <button
          className="mt-4 px-4 py-2 bg-red-500 text-white rounded"
          onClick={onClose}
        >
          Close
        </button>

      </div>

    </div>
  );
}