import React, { useEffect, useState } from 'react';
import { aiClassKey, compareAiClasses } from '../../data/shared-ai-key-repository.js';
import { AiConsentPanel } from '../ai-consent/AiConsentFields.jsx';
import { AiKeySettings } from './AiKeySettings.jsx';

function describeClass({ grade, class: cls, teachers, studentCount }) {
  const name = `${grade}학년 ${cls}반`;
  if (teachers.length === 0 && studentCount === 0) return `${name} · 등록된 교사와 학생이 없음`;
  const teacher = teachers.length > 0 ? `${teachers.join(', ')} 선생님` : '교사 없음';
  return `${name} · ${teacher} · 학생 ${studentCount}명`;
}

function groupBySchool(classes) {
  const schools = new Map();
  classes.forEach((item) => schools.set(item.school, [...(schools.get(item.school) || []), item]));
  return [...schools.entries()];
}

function SchoolClasses({ school, classes, selected, disabled, onToggle }) {
  const keys = classes.map(aiClassKey);
  const count = keys.filter((key) => selected.has(key)).length;
  const all = count === keys.length;

  return (
    <fieldset className="stx-ai-school">
      <legend>
        <label className="stx-ai-check">
          <input
            type="checkbox"
            aria-label={`${school} 전체`}
            checked={all}
            disabled={disabled}
            ref={(element) => { if (element) element.indeterminate = count > 0 && !all; }}
            onChange={() => onToggle(keys, !all)}
          />
          <strong>{school}</strong>
          <span>{count}/{keys.length}개 학급</span>
        </label>
      </legend>
      {classes.map((item, index) => (
        <label key={keys[index]} className="stx-ai-check stx-ai-class">
          <input
            type="checkbox"
            checked={selected.has(keys[index])}
            disabled={disabled}
            onChange={(event) => onToggle([keys[index]], event.target.checked)}
          />
          <span>{describeClass(item)}</span>
        </label>
      ))}
    </fieldset>
  );
}

/*
 * 관리자가 API 키 하나를 저장하고, 그 키를 자동으로 쓸 학급을 고른다.
 * 교사가 저장한 키가 있으면 그 키를 먼저 쓰고, 없는 학급만 관리자 키를 쓴다.
 */
export function AiSharedKeySettings({
  loadSettings, loadClasses, onAgree, onWithdraw, onSaveKey, onSaveClasses, testConnection,
}) {
  const [data, setData] = useState(null); // { apiKey, consented, classes }
  const [selected, setSelected] = useState(new Set());
  const [search, setSearch] = useState('');
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([loadSettings(), loadClasses()]).then(([settings, classes]) => {
      if (!active) return;
      // 지금은 교사도 학생도 없는 학급이라도, 연결되어 있으면 보여 주어 해제할 수 있게 한다.
      const known = new Set(classes.map(aiClassKey));
      const missing = settings.classes.filter((item) => !known.has(aiClassKey(item)))
        .map((item) => ({ ...item, teachers: [], studentCount: 0 }));
      setData({
        apiKey: settings.apiKey,
        consented: settings.consented,
        classes: [...classes, ...missing].sort(compareAiClasses),
      });
      setSelected(new Set(settings.classes.map(aiClassKey)));
    }).catch((error) => {
      console.warn('관리자 API 설정 조회 실패:', error);
      if (active) setFailed(true);
    });
    return () => { active = false; };
    // 설정 화면을 열 때 한 번만 불러온다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (failed) {
    // 불러오지 못한 채 저장하면 기존 설정을 덮어쓰므로 저장할 수 없게 한다.
    return (
      <div className="stx-ai-result is-error" role="alert">
        관리자 API 설정을 불러오지 못했습니다. 새로고침한 뒤 다시 시도해주세요.
      </div>
    );
  }
  if (!data) return <p className="stx-field-hint">학급 목록을 불러오는 중...</p>;

  const toggle = (keys, checked) => {
    setSelected((previous) => {
      const next = new Set(previous);
      keys.forEach((key) => (checked ? next.add(key) : next.delete(key)));
      return next;
    });
    setResult(null);
  };

  const agree = async () => {
    await onAgree();
    setData((previous) => ({ ...previous, consented: true }));
  };
  const withdraw = async () => {
    await onWithdraw();
    setData((previous) => ({ ...previous, consented: false }));
  };

  const saveKey = async (apiKey) => {
    try {
      await onSaveKey(apiKey);
      setData((previous) => ({ ...previous, apiKey }));
      setResult({
        ok: true,
        message: apiKey
          ? '관리자 API 키를 저장했습니다. 연결할 학급을 선택한 뒤 ‘학급 연결 저장’을 눌러주세요.'
          : '관리자 API 키를 지웠습니다. 연결했던 학급도 교사의 키가 있어야 AI를 사용할 수 있습니다.',
      });
      return true;
    } catch (error) {
      console.warn('관리자 API 키 저장 실패:', error);
      setResult({ ok: false, message: '관리자 API 키를 저장하지 못했습니다. 다시 시도해주세요.' });
      return false;
    }
  };

  const saveClasses = async () => {
    setSaving(true);
    setResult(null);
    try {
      const chosen = data.classes.filter((item) => selected.has(aiClassKey(item)))
        .map(({ school, grade, class: cls }) => ({ school, grade, class: cls }));
      const saved = await onSaveClasses(chosen);
      setResult({
        ok: true,
        message: saved.length > 0
          ? `${saved.length}개 학급을 연결했습니다. 열려 있는 화면에는 약 5분 안에 적용됩니다.`
          : '모든 학급의 연결을 해제했습니다. 열려 있는 화면에는 약 5분 안에 적용됩니다.',
      });
    } catch (error) {
      console.warn('학급 연결 저장 실패:', error);
      setResult({ ok: false, message: '학급 연결을 저장하지 못했습니다. 다시 시도해주세요.' });
    } finally {
      setSaving(false);
    }
  };

  const keyword = search.trim();
  const schools = groupBySchool(data.classes).filter(([school]) => school.includes(keyword));
  const needsKey = (!data.apiKey || !data.consented) && selected.size > 0;

  return (
    <>
      <div className="stx-sub">
        <p className="stx-sub-title">1. AI 사용 동의</p>
        <p className="stx-field-hint">
          관리자 API로 학생 정보를 처리하는 것에 동의합니다. 학급마다 담임교사도 따로 동의해야 AI를 사용할 수 있습니다.
        </p>
        <AiConsentPanel
          consented={data.consented}
          onAgree={agree}
          onWithdraw={withdraw}
          withdrawWarning="관리자와, 관리자 API를 사용하는 모든 학급이 AI를 사용할 수 없게 됩니다. 직접 입력한 키를 쓰는 학급에는 영향이 없습니다. 열려 있는 화면에는 최대 5분 뒤 적용됩니다."
        />
      </div>

      <div className="stx-sub">
        <p className="stx-sub-title">2. 관리자 API 키</p>
        <AiKeySettings
          id="admin-ai-key"
          apiKey={data.apiKey}
          onSave={saveKey}
          testConnection={testConnection}
          hint="아래에서 선택한 학급 중 교사 키가 없는 학급이 이 키를 사용합니다."
          saveBlockedReason={data.consented ? '' : '먼저 위의 AI 사용 동의를 완료해주세요.'}
        />
      </div>

      <div className="stx-sub">
        <p className="stx-sub-title">3. 관리자 API를 사용할 학급</p>
        <p className="stx-field-hint">
          학교를 선택하면 그 학교의 모든 학급이 선택됩니다. 연결한 학급은 키를 입력하지 않아도 되며,
          교사가 자기 키를 입력하면 그 키를 먼저 사용합니다. 선택하지 않은 학급은 교사가 키를 입력해야 합니다. 나중에 새로 생긴 학급은 이 화면에서 추가로 선택해주세요.
        </p>
        <div className="stx-note stx-note-warn">
          관리자 API로 사용한 요금은 모두 관리자 계정으로 청구됩니다. 학생의 브라우저에서도 이 키를 사용하므로
          키가 노출될 수 있습니다. Google이나 OpenAI에서 <strong>사용 한도를 꼭 정해주세요.</strong>
        </div>

        <div className="stx-field">
          <label htmlFor="ai-school-search">학교 찾기</label>
          <div className="stx-field-control">
            <input
              type="text"
              id="ai-school-search"
              value={search}
              placeholder="학교 이름"
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        <div className="stx-ai-schools">
          {schools.map(([school, classes]) => (
            <SchoolClasses
              key={school}
              school={school}
              classes={classes}
              selected={selected}
              disabled={saving}
              onToggle={toggle}
            />
          ))}
          {schools.length === 0 ? <p className="stx-field-hint">표시할 학급이 없습니다.</p> : null}
        </div>

        {needsKey ? (
          <div className="stx-ai-result is-error">
            학급을 연결하려면 먼저 AI 사용에 동의하고 관리자 API 키를 저장해주세요. 그전에는 선택한 학급도 교사의 키가 있어야 합니다.
          </div>
        ) : null}
        {result ? (
          <div className={`stx-ai-result ${result.ok ? 'is-ok' : 'is-error'}`} role="status">{result.message}</div>
        ) : null}

        <div className="stx-actions">
          <span className="stx-ai-count">{selected.size}개 학급 선택</span>
          <button className="btn btn-primary" type="button" onClick={saveClasses} disabled={saving || needsKey}>
            <i className="bx bx-link" /> {saving ? '저장하는 중...' : '학급 연결 저장'}
          </button>
        </div>
      </div>
    </>
  );
}
