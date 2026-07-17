import React, { useEffect, useState } from 'react';
import { getStudentHomeFaviconCandidates, resolveStudentHomeSiteIcon } from '../../data/student-home-config.js';

export function StudentHomeSiteIcon({ icon = 'auto', customIcon = '', url = '', className = '' }) {
  const [candidateIndex, setCandidateIndex] = useState(0);
  const resolved = resolveStudentHomeSiteIcon(icon);
  const faviconCandidates = resolved.id === 'auto' ? getStudentHomeFaviconCandidates(url) : [];
  const faviconUrl = faviconCandidates[candidateIndex] || '';

  useEffect(() => setCandidateIndex(0), [icon, url]);

  function useNextCandidate() {
    setCandidateIndex((index) => index + 1);
  }

  function handleFaviconLoad(event) {
    const { naturalWidth, naturalHeight } = event.currentTarget;
    if (Math.max(naturalWidth, naturalHeight) < 32) useNextCandidate();
  }

  return (
    <span className={className} aria-hidden="true">
      {resolved.id === 'custom' && customIcon ? (
        <img src={customIcon} alt="" />
      ) : faviconUrl ? (
        <img src={faviconUrl} alt="" onLoad={handleFaviconLoad} onError={useNextCandidate} />
      ) : (
        <i className={resolved.id === 'auto' ? 'bx bx-world' : resolved.className} />
      )}
    </span>
  );
}
