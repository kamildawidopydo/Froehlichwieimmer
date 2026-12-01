import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Download } from 'lucide-react';
import { getApiBase } from '@/lib/apiBase';

const fmtSize = (b) => `${(b / 1024 / 1024).toFixed(1)} MB`;

export const FullBackupCard = () => {
  const [info, setInfo] = useState(null);
  useEffect(() => {
    axios.get(`${getApiBase()}/api/admin/system/full-backup`, { withCredentials: true })
      .then((r) => setInfo(r.data)).catch(() => setInfo({ available: false }));
  }, []);
  if (!info) return null;
  return (
    <div className="rounded-sm border border-bank-border bg-white p-4" data-testid="full-backup-card">
      <p className="text-[13px] font-semibold text-bank-text">Vollständiges Migrations-Backup</p>
      {info.available ? (
        <>
          <p className="mt-1 text-[12px] text-bank-text-muted" data-testid="full-backup-meta">
            {info.name} · {fmtSize(info.size_bytes)} · erstellt {new Date(info.created_at).toLocaleString('de-DE')}
          </p>
          <p className="mt-1 break-all font-mono text-[10.5px] text-bank-text-muted" data-testid="full-backup-sha">SHA-256: {info.sha256}</p>
          <a
            href={`${getApiBase()}/api/admin/system/full-backup/download`}
            className="mt-3 inline-flex items-center gap-2 rounded-full bg-bank-text px-4 py-2 text-[12.5px] font-semibold text-white transition-opacity hover:opacity-90"
            data-testid="full-backup-download-btn"
          >
            <Download className="h-4 w-4" /> ZIP herunterladen
          </a>
        </>
      ) : (
        <p className="mt-1 text-[12px] text-bank-text-muted" data-testid="full-backup-none">Noch kein Backup erstellt.</p>
      )}
    </div>
  );
};
