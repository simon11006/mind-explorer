import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { AiConsentPrompt } from './AiConsentPrompt.jsx';
import { AiSignupSettings } from './AiSignupSettings.jsx';

export { readSignupAi } from './AiSignupSettings.jsx';

// 가입 창은 열 때마다 새로 만들어지므로, 이전 창을 정리하고 새 칸에 그린다.
let signupRoot = null;

export function mountAiSignupSettings(el) {
  signupRoot?.unmount();
  signupRoot = null;
  if (!el) return;
  signupRoot = createRoot(el);
  flushSync(() => signupRoot.render(React.createElement(AiSignupSettings)));
}

let closePrompt = null;

// 동의 안내 창을 띄우고, 닫는 함수를 돌려준다.
export function showAiConsentPrompt({ onAgree }) {
  closePrompt?.();
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  const close = () => {
    if (closePrompt !== close) return;
    closePrompt = null;
    root.unmount();
    host.remove();
  };
  closePrompt = close;
  root.render(React.createElement(AiConsentPrompt, { onAgree, onClose: close }));
  return close;
}
