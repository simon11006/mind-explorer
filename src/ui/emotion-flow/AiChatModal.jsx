import React from 'react';

export function AiChatModal() {
  return (
    <div id="ai-chat-modal" className="module-content hidden">
      <div className="chat-header">
        <div className="chat-counselor-info">
          <div className="counselor-avatar">🤖</div>
          <div className="counselor-details">
            <h3 data-i18n="aiChat.counselorName">AI 마음동송이</h3>
            <p data-i18n="aiChat.counselorDesc">언제든지 당신의 이야기를 들어드려요</p>
          </div>
        </div>
        <button id="close-ai-chat" className="btn-close" data-i18n-title="aiChat.close" title="대화 종료" type="button">
          <i className="bx bx-x" />
        </button>
      </div>

      <div className="chat-container">
        <div id="chat-messages" className="chat-messages" />
        <div className="chat-input-container">
          <div className="chat-input-wrapper">
            <textarea
              id="chat-input"
              placeholder="마음동송이에게 하고 싶은 말을 자유롭게 적어보세요..."
              data-i18n-placeholder="aiChat.inputPlaceholder"
              rows="2"
            />
            <button id="send-message" className="btn-send" data-i18n-title="aiChat.send" title="전송" type="button">
              <i className="bx bx-send" />
            </button>
          </div>
        </div>
      </div>

      <div className="chat-notice">
        <p data-i18n="aiChat.notice">AI 마음동송이는 상담의 일부를 도울 수 있으며 마음 이야기에 집중합니다.</p>
      </div>
    </div>
  );
}
