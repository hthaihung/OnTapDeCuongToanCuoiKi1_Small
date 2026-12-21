import React from 'react';
import { ProvenanceLabel } from '../types';

export const ProvenanceBadge: React.FC<{ label: ProvenanceLabel }> = ({ label }) => {
  const cls =
    label === 'Giáo viên xác nhận'
      ? 'badge-confirmed'
      : label === 'Theo ma trận'
      ? 'badge-matrix'
      : label === 'Bài tự biên soạn'
      ? 'badge-authored'
      : 'badge-suggested';
  return <span className={`badge ${cls}`}>{label}</span>;
};
