// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import React from 'react';
import { render, cleanup, fireEvent, screen, act } from '@testing-library/react';
import { GroupFormationControls } from '../../src/ui/teacher-relationships/GroupFormationControls.jsx';

// 8명 — 기본 모둠 인원(4명)일 때 2모둠이 자연스럽게 존재해야, 수동 배치 테스트가
// 모둠 번호 select를 인위적으로 넓히지 않고도 "2모둠"을 실제로 고를 수 있다.
const ROSTER = [
  { id: 1, name: '권율', gender: '여' },
  { id: 2, name: '지우', gender: '남' },
  { id: 3, name: '민지', gender: '여' },
  { id: 4, name: '서준', gender: '남' },
  { id: 5, name: '하은', gender: '여' },
  { id: 6, name: '도윤', gender: '남' },
  { id: 7, name: '수아', gender: '여' },
  { id: 8, name: '시우', gender: '남' },
];

beforeEach(() => {
  window.TeacherRelationship = { sociogramData: { nodes: ROSTER, links: [] } };
});

afterEach(() => {
  cleanup();
  delete window.TeacherRelationship;
});

describe('GroupFormationControls', () => {
  it('기본 상태에서는 모둠 인원 select가 보이고 커스텀 인원 입력은 없다', () => {
    render(<GroupFormationControls onGenerate={vi.fn()} />);
    expect(document.getElementById('group-size')).toBeTruthy();
    expect(screen.queryByLabelText('모둠 수:')).toBeNull();
  });

  it('"모둠별 인원 직접 지정"을 켜면 select가 사라지고 모둠 수/인원 입력이 나타난다', () => {
    render(<GroupFormationControls onGenerate={vi.fn()} />);
    fireEvent.click(screen.getByLabelText('모둠별 인원 직접 지정'));
    expect(document.getElementById('group-size')).toBeNull();
    expect(screen.getByLabelText('모둠 수:')).toBeTruthy();
  });

  it('배정 합계가 전체 학생 수와 다르면 생성이 막히고 에러가 보인다', () => {
    const onGenerate = vi.fn();
    render(<GroupFormationControls onGenerate={onGenerate} />);
    fireEvent.click(screen.getByLabelText('모둠별 인원 직접 지정'));
    fireEvent.change(screen.getByLabelText('모둠 수:'), { target: { value: '2' } });
    // 기본값(모둠당 균등 배분)이 아니라 일부러 어긋나게 만든다.
    const sizeInputs = screen.getAllByLabelText(/\d모둠:/);
    fireEvent.change(sizeInputs[0], { target: { value: '1' } });
    fireEvent.change(sizeInputs[1], { target: { value: '1' } }); // 합계 2 ≠ 전체 8명

    fireEvent.click(screen.getByRole('button', { name: /생성/ }));

    expect(onGenerate).not.toHaveBeenCalled();
    expect(screen.getByText(/배정 합계.*8명/)).toBeTruthy();
  });

  it('배정 합계가 맞으면 groupSizes와 함께 onGenerate가 호출된다', () => {
    const onGenerate = vi.fn();
    render(<GroupFormationControls onGenerate={onGenerate} />);
    fireEvent.click(screen.getByLabelText('모둠별 인원 직접 지정'));
    fireEvent.change(screen.getByLabelText('모둠 수:'), { target: { value: '2' } });
    const sizeInputs = screen.getAllByLabelText(/\d모둠:/);
    fireEvent.change(sizeInputs[0], { target: { value: '3' } });
    fireEvent.change(sizeInputs[1], { target: { value: '5' } });

    fireEvent.click(screen.getByRole('button', { name: /생성/ }));

    expect(onGenerate).toHaveBeenCalledWith(expect.objectContaining({ groupSizes: [3, 5], pins: [] }));
  });

  it('학생을 모둠에 지정하면 목록에 나타나고, 생성 시 pins로 전달된다', () => {
    const onGenerate = vi.fn();
    render(<GroupFormationControls onGenerate={onGenerate} />);

    fireEvent.change(screen.getByLabelText('학생 수동 배치:'), { target: { value: '3' } }); // 3번 민지
    fireEvent.change(screen.getByLabelText('배치할 모둠 번호'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: '추가' }));

    expect(screen.getByText(/3번 민지.*2모둠/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /생성/ }));
    expect(onGenerate).toHaveBeenCalledWith(expect.objectContaining({
      pins: [{ studentId: 3, groupNumber: 2 }],
    }));
  });

  it('학생 수동 배치 선택 목록은 출석번호 오름차순으로 정렬한다', () => {
    window.TeacherRelationship.sociogramData.nodes = [ROSTER[4], ROSTER[0], ROSTER[7], ROSTER[2]];
    render(<GroupFormationControls onGenerate={vi.fn()} />);

    const options = Array.from(screen.getByLabelText('학생 수동 배치:').options).map((option) => option.textContent);
    expect(options).toEqual(['학생 선택', '1번 권율', '3번 민지', '5번 하은', '8번 시우']);
  });

  it('같은 학생을 다시 지정하면 이전 핀을 대체한다(중복 없음)', () => {
    render(<GroupFormationControls onGenerate={vi.fn()} />);

    fireEvent.change(screen.getByLabelText('학생 수동 배치:'), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText('배치할 모둠 번호'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: '추가' }));

    fireEvent.change(screen.getByLabelText('학생 수동 배치:'), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText('배치할 모둠 번호'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: '추가' }));

    expect(document.querySelectorAll('.group-pin-chip')).toHaveLength(1);
    expect(screen.getByText(/3번 민지.*2모둠/)).toBeTruthy();
  });

  it('핀 삭제 버튼을 누르면 목록에서 사라진다', () => {
    render(<GroupFormationControls onGenerate={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('학생 수동 배치:'), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText('배치할 모둠 번호'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: '추가' }));
    expect(document.querySelector('.group-pin-chip')?.textContent).toMatch(/3번 민지/);

    fireEvent.click(screen.getByRole('button', { name: '삭제' }));
    expect(document.querySelector('.group-pin-chip')).toBeNull();
  });

  // 2026-09-07 코드 리뷰에서 발견: 균등 모드(모둠별 인원 직접 지정을 안 켠 상태)에서
  // 인원이 딱 안 나눠떨어지면 마지막 모둠은 groupSize보다 작다(createOptimalGroups가 실제
  // 그렇게 계산함). 예전엔 정원 검사가 모든 모둠을 똑같이 groupSize로 취급해서, 이 더 작은
  // 마지막 모둠에도 정원 초과 핀을 받아줬다 — 생성 시점에 초과분이 조용히 버려졌다.
  it('균등 모드에서 마지막(더 작은) 모둠은 실제 정원만큼만 핀을 받는다', () => {
    window.TeacherRelationship.sociogramData.nodes = Array.from({ length: 9 }, (_, i) => (
      { id: i + 1, name: `학생${i + 1}`, gender: i % 2 === 0 ? '여' : '남' }
    )); // 9명 ÷ 기본 4명씩 = 3모둠(4,4,1) — 3모둠 정원은 1명뿐.
    render(<GroupFormationControls onGenerate={vi.fn()} />);

    fireEvent.change(screen.getByLabelText('학생 수동 배치:'), { target: { value: '8' } });
    fireEvent.change(screen.getByLabelText('배치할 모둠 번호'), { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: '추가' }));
    expect(screen.getByText(/8번.*3모둠/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('학생 수동 배치:'), { target: { value: '9' } });
    fireEvent.change(screen.getByLabelText('배치할 모둠 번호'), { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: '추가' }));

    expect(screen.getByText(/3모둠 정원\(1명\)/)).toBeTruthy();
    expect(screen.queryByText(/9번.*3모둠/)).toBeNull();
  });

  // 2026-09-07 실제 교사 계정 라이브 검증에서 발견: 소시오그램 데이터는 classic 코드가
  // Firestore 조회를 마친 뒤에야 window.TeacherRelationship에 채워지는데, 이 컴포넌트는
  // 그 변화를 구독할 방법이 없어서 마운트 시점에 데이터가 아직 없으면 다른 조작(체크박스
  // 클릭 등)을 먼저 하기 전까지 "학생 수동 배치" 목록이 영영 빈 채로 남아 있었다.
  it('마운트 시 학생 데이터가 비어 있어도, 나중에 채워지면 다른 조작 없이 학생 목록이 저절로 갱신된다', () => {
    vi.useFakeTimers();
    window.TeacherRelationship.sociogramData.nodes = []; // 아직 로딩 전을 흉내냄
    render(<GroupFormationControls onGenerate={vi.fn()} />);
    expect(screen.getByLabelText('학생 수동 배치:').children).toHaveLength(1); // "학생 선택"뿐

    // classic 코드가 Firestore 조회를 마치고 뒤늦게 채워 넣는 상황을 흉내낸다 — 이 컴포넌트
    // 쪽에서는 아무 조작도 하지 않는다.
    window.TeacherRelationship.sociogramData.nodes = ROSTER;
    act(() => { vi.advanceTimersByTime(500); });

    expect(screen.getByLabelText('학생 수동 배치:').children.length).toBeGreaterThan(1);
    vi.useRealTimers();
  });

  it('남녀 비율 고려/학습 수준 고려 체크박스는 여전히 기존 id로 렌더된다(classic이 DOM으로 읽음)', () => {
    render(<GroupFormationControls onGenerate={vi.fn()} />);
    expect(document.getElementById('consider-gender')).toBeTruthy();
    expect(document.getElementById('consider-group-learning-level')).toBeTruthy();
  });
});
