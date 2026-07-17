import React, { useEffect, useState } from 'react';
import { getStudentHomeFaviconUrl, resolveStudentHomeSiteIcon } from '../../data/student-home-config.js';

export function StudentHomeSiteIcon({ icon = 'auto', url = '', className = '' }) {
  const [failed, setFailed] = useState(false);
  const resolved = resolveStudentHomeSiteIcon(icon);
  const faviconUrl = resolved.id === 'auto' ? getStudentHomeFaviconUrl(url) : '';

  useEffect(() => setFailed(false), [faviconUrl]);

  return (
    <span className={className} aria-hidden="true">
      {faviconUrl && !failed ? (
        <img src={faviconUrl} alt="" onError={() => setFailed(true)} />
      ) : (
        <i className={resolved.id === 'auto' ? 'bx bx-globe-alt' : resolved.className} />
      )}
    </span>
  );
}
