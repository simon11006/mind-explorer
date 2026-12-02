import React, { useEffect, useRef } from 'react';

/*
 * 체험을 시작하면 한 번 보여주는 안내. 무엇을 눌러 보면 이 앱의 쓰임새가 잘 보이는지
 * 짧게 짚어 준다. 하단 표시줄의 '안내'로 다시 열 수 있다.
 */
const GUIDES = {
  teacher: {
    title: '처인초등학교 4학년 2반 담임이 되어 보세요',
    lead: '학생 20명의 가상 기록과 실제 AI로 분석한 보고서가 준비되어 있어요. 학년 초(3월) 기록과도 비교해 보세요.',
    items: [
      ['🌤️', '오늘 마음 날씨', '오늘 반 친구들이 남긴 감정과 긴급 알림에 뜬 은우의 이야기를 확인하고, 날짜를 넘겨 지난 기록도 살펴보세요.'],
      ['🤝', '교우관계', '관계망에서 친구 선택을 한 번도 받지 못한 학생, 서로 같이 놀고 싶지 않다고 한 친구를 찾아보세요.'],
      ['📋', '검사 결과 · 학생별 보고서', '검사 결과에서 학생을 선택해 답변·점수·그림과 완성된 분석 보고서를 살펴보세요. 상담 신청과 고민 글도 준비되어 있어요.'],
      ['🔁', '학생 화면으로 바꾸기', '아래의 "학생 화면으로"를 누르면 이서연 학생이 돼요. 학생으로 감정을 기록한 뒤 다시 선생님으로 오면 방금 기록이 보여요.'],
    ],
  },
  student: {
    title: '처인초등학교 4학년 2반 이서연이 되어 보세요',
    lead: '가상으로 입력한 감정과 실제 AI가 분석한 검사 결과가 들어 있어요. 직접 입력하고 AI와 대화해 볼 수도 있어요.',
    items: [
      ['🧭', '감정 나침반', '오늘 기분을 골라 기록해 보세요. 기록이 쌓일수록 레벨과 배지가 자라요.'],
      ['🔍', '마음 검사', '성격돋보기, 생각 탐험수첩, 마음 그림여행 같은 검사를 직접 해 볼 수 있어요.'],
      ['📚', '내 기록', '감정 달력과 지난 검사 결과를 다시 볼 수 있어요.'],
      ['🔁', '선생님 화면으로 바꾸기', '기록한 뒤 아래의 "선생님 화면으로"를 누르면 선생님에게 어떻게 보이는지 확인할 수 있어요.'],
    ],
  },
};

export function DemoGuide({ role, onClose }) {
  const guide = GUIDES[role] || GUIDES.teacher;
  const closeRef = useRef(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="mte-demo-guide" role="dialog" aria-modal="true" aria-labelledby="mte-demo-guide-title" onClick={onClose}>
      <div className="mte-demo-guide__panel" onClick={(e) => e.stopPropagation()}>
        <p className="mte-demo-guide__eyebrow">마음탐험대 체험하기</p>
        <h2 id="mte-demo-guide-title" className="mte-demo-guide__title">{guide.title}</h2>
        <p className="mte-demo-guide__lead">{guide.lead}</p>
        <ol className="mte-demo-guide__list">
          {guide.items.map(([icon, head, body]) => (
            <li key={head}>
              <span className="mte-demo-guide__icon" aria-hidden="true">{icon}</span>
              <span>
                <strong>{head}</strong>
                <span>{body}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="mte-demo-guide__note">
          학교명만 처인초등학교를 사용하며 선생님·학생 이름, 답변과 기록은 모두 새로 만든 가상 자료예요.
          학생은 실제와 같은 순서로 입력·검사·저장하며, 입력한 내용과 그림은 관리자에 연결된 실제 AI가 분석해요.
          기록은 이 탭을 닫거나 '체험 끝내기'를 누르면 사라져요.
        </p>
        <button ref={closeRef} type="button" className="mte-demo-guide__start" onClick={onClose}>둘러보기 시작</button>
      </div>
    </div>
  );
}
