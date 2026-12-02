// COE224: Assembly Language Studio - "Open in Playground" Button

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { PersistenceManager } from '../../store/persistence';
import { useI18n } from '../../i18n';

interface OpenInPlaygroundProps {
  code: string;
  label?: string;
}

export const OpenInPlayground: React.FC<OpenInPlaygroundProps> = ({
  code,
  label,
}) => {
  const { t } = useI18n();
  const navigate = useNavigate();

  const handleOpen = () => {
    PersistenceManager.saveCode(code);
    navigate('/playground');
  };

  return (
    <button
      onClick={handleOpen}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold shadow transition shrink-0"
    >
      <ExternalLink size={14} />
      <span>{label ?? t('openInPlayground')}</span>
    </button>
  );
};
