import React, { useEffect, useState } from 'react';
import { getStudentHomeFaviconCandidates, resolveStudentHomeSiteIcon } from '../../data/student-home-config.js';

export function StudentHomeSiteIcon({ icon = 'auto', url = '', className = '' }) {
  const [candidateIndex, setCandidateIndex] = useState(0);
  const resolved = resolveStudentHomeSiteIcon(icon);
  const faviconCandidates = resolved.id === 'auto' ? getStudentHomeFaviconCandidates(url) : [];
  const faviconUrl = faviconCandidates[candidateIndex] || '';

  useEffect(() => setCandidateIndex(0), [icon, url]);

  return (
    <span className={className} aria-hidden="true">
      {faviconUrl ? (
        <img src={faviconUrl} alt="" onError={() => setCandidateIndex((index) => index + 1)} />
      ) : (
        <i className={resolved.id === 'auto' ? 'bx bx-globe-alt' : resolved.className} />
      )}
    </span>
  );
}
