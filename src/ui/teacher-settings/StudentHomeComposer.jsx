import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  STUDENT_HOME_MODULES,
  STUDENT_HOME_SITE_ICONS,
  materializeStudentHomeItems,
} from '../../data/student-home-config.js';
import { StudentHomeSiteIcon } from '../student-home/StudentHomeSiteIcon.jsx';
import { useStudentHomeComposer } from './useStudentHomeComposer.js';

const DRAG_TYPE = 'application/x-student-home-item';

function normalizeUrl(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const parsed = new URL(candidate);
    return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : '';
  } catch (_) {
    return '';
  }
}

function itemKey(item) {
  return item.type === 'link' ? `link:${item.linkId}` : `module:${item.moduleId}`;
}

function LibraryCard({ icon, title, description, item, selected, onAdd }) {
  const isLink = item.type === 'link';
  return (
    <div
      className={`shc-library-card${selected ? ' is-selected' : ''}`}
      draggable={!selected}
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'copy';
        event.dataTransfer.setData(DRAG_TYPE, JSON.stringify({ source: 'library', item }));
      }}
    >
      {isLink ? (
        <StudentHomeSiteIcon icon={icon} customIcon={item.customIcon} url={item.url} className="shc-library-icon shc-site-icon" />
      ) : (
        <span className="shc-library-icon" aria-hidden="true">{icon}</span>
      )}
      <span className="shc-library-copy">
        <strong>{title}</strong>
        {description ? <small>{description}</small> : null}
      </span>
      <button type="button" className="shc-icon-button" onClick={() => onAdd(item)} disabled={selected} title={selected ? '학생 화면에 추가됨' : '학생 화면에 추가'}>
        <i className={`bx ${selected ? 'bx-check' : 'bx-plus'}`} />
      </button>
    </div>
  );
}

function PreviewRow({ item, index, total, onMove, onRemove, onDropAt }) {
  return (
    <li
      className="shc-preview-row"
      draggable
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData(DRAG_TYPE, JSON.stringify({ source: 'preview', index, item }));
      }}
      onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; }}
      onDrop={(event) => { event.preventDefault(); event.stopPropagation(); onDropAt(event, index); }}
    >
      <span className="shc-drag-handle" title="끌어서 순서 변경"><i className="bx bx-grid-vertical" /></span>
      {item.type === 'link' ? (
        <StudentHomeSiteIcon icon={item.icon} customIcon={item.customIcon} url={item.url} className="shc-preview-icon shc-site-icon" />
      ) : (
        <span className="shc-preview-icon" aria-hidden="true">{item.icon}</span>
      )}
      <span className="shc-preview-copy">
        <strong>{item.title}</strong>
        <small>{item.type === 'link' ? '참고 사이트' : '웹앱 활동'}</small>
      </span>
      <span className="shc-preview-actions">
        <button type="button" onClick={() => onMove(index, -1)} disabled={index === 0} title="위로"><i className="bx bx-up-arrow-alt" /></button>
        <button type="button" onClick={() => onMove(index, 1)} disabled={index === total - 1} title="아래로"><i className="bx bx-down-arrow-alt" /></button>
        <button type="button" onClick={() => onRemove(index)} title="학생 화면에서 제거"><i className="bx bx-x" /></button>
      </span>
    </li>
  );
}

export function StudentHomeComposer({ classInfo }) {
  const { enabled, loading, saving, error, config, save } = useStudentHomeComposer(classInfo);
  const [links, setLinks] = useState([]);
  const [items, setItems] = useState([]);
  const [siteTitle, setSiteTitle] = useState('');
  const [siteUrl, setSiteUrl] = useState('');
  const [siteIcon, setSiteIcon] = useState('auto');
  const [siteCustomIcon, setSiteCustomIcon] = useState('');
  const [formError, setFormError] = useState('');
  const [saved, setSaved] = useState(false);
  const customIconInputRef = useRef(null);

  useEffect(() => {
    setLinks(config.links || []);
    setItems(config.items || []);
  }, [config]);

  const selectedKeys = useMemo(() => new Set(items.map(itemKey)), [items]);
  const previewItems = useMemo(() => materializeStudentHomeItems({ items, links }), [items, links]);

  function addItem(item) {
    if (selectedKeys.has(itemKey(item))) return;
    setItems((current) => [...current, item]);
    setSaved(false);
  }

  function moveItem(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    setItems((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setSaved(false);
  }

  function dropAt(event, targetIndex = items.length) {
    let payload;
    try { payload = JSON.parse(event.dataTransfer.getData(DRAG_TYPE)); } catch (_) { return; }
    if (!payload?.item) return;
    if (payload.source === 'library') {
      if (selectedKeys.has(itemKey(payload.item))) return;
      setItems((current) => {
        const next = [...current];
        next.splice(targetIndex, 0, payload.item);
        return next;
      });
    } else if (payload.source === 'preview') {
      setItems((current) => {
        const next = [...current];
        const [moved] = next.splice(payload.index, 1);
        const adjustedTarget = payload.index < targetIndex ? targetIndex - 1 : targetIndex;
        next.splice(adjustedTarget, 0, moved);
        return next;
      });
    }
    setSaved(false);
  }

  function registerSite(event) {
    event.preventDefault();
    const title = siteTitle.trim();
    const url = normalizeUrl(siteUrl);
    if (!title || !url) {
      setFormError('사이트 이름과 올바른 웹 주소를 입력해 주세요.');
      return;
    }
    const id = `site-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    setLinks((current) => [...current, {
      id,
      title,
      url,
      ...(siteIcon === 'auto' ? {} : { icon: siteIcon }),
      ...(siteIcon === 'custom' ? { customIcon: siteCustomIcon } : {}),
    }]);
    setSiteTitle('');
    setSiteUrl('');
    setSiteIcon('auto');
    setSiteCustomIcon('');
    setFormError('');
    setSaved(false);
  }

  function uploadCustomIcon(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setFormError('아이콘은 PNG, JPG, WebP 파일만 사용할 수 있습니다.');
      return;
    }
    if (file.size > 100_000) {
      setFormError('아이콘 파일은 100KB 이하로 선택해 주세요.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setSiteCustomIcon(String(reader.result || ''));
      setSiteIcon('custom');
      setFormError('');
    };
    reader.onerror = () => setFormError('아이콘 파일을 읽지 못했습니다.');
    reader.readAsDataURL(file);
  }

  function removeLink(linkId) {
    setLinks((current) => current.filter((link) => link.id !== linkId));
    setItems((current) => current.filter((item) => !(item.type === 'link' && item.linkId === linkId)));
    setSaved(false);
  }

  async function applyLayout() {
    await save({ links, items });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  }

  if (!enabled) return <div className="student-home-composer"><div className="shc-empty">학교·학년·반 정보가 있는 교사 계정에서 학생 화면을 구성할 수 있습니다.</div></div>;
  if (loading) return <div className="student-home-composer"><div className="shc-empty">학생 화면 구성을 불러오는 중...</div></div>;

  return (
    <div className="student-home-composer">
      <div className="shc-toolbar">
        <div>
          <h4>학생 첫 화면 구성</h4>
          <p>왼쪽 카드를 오른쪽 화면에 끌어 놓고 표시 순서를 정하세요.</p>
        </div>
        <button type="button" className="btn btn-primary shc-save" onClick={applyLayout} disabled={saving}>
          <i className={`bx ${saved ? 'bx-check' : 'bx-save'}`} /> {saving ? '반영 중...' : saved ? '반영 완료' : '학생 화면에 반영'}
        </button>
      </div>
      {error ? <p className="shc-error">{error}</p> : null}

      <div className="shc-workspace">
        <aside className="shc-library">
          <section>
            <div className="shc-library-heading">
              <div><span>활동 보관함</span><small>{STUDENT_HOME_MODULES.length}개</small></div>
              <p>끌거나 + 버튼으로 추가</p>
            </div>
            <div className="shc-library-grid">
              {STUDENT_HOME_MODULES.map((module) => {
                const item = { type: 'module', moduleId: module.id };
                return <LibraryCard key={module.id} {...module} item={item} selected={selectedKeys.has(itemKey(item))} onAdd={addItem} />;
              })}
            </div>
          </section>

          <section className="shc-sites">
            <div className="shc-library-heading">
              <div><span>참고 사이트 보관함</span><small>{links.length}개</small></div>
              <p>자주 쓰는 수업 사이트를 등록</p>
            </div>
            <form className="shc-site-form" onSubmit={registerSite}>
              <div className="shc-site-inputs">
                <input aria-label="사이트 이름" value={siteTitle} maxLength={40} placeholder="사이트 이름" onChange={(event) => setSiteTitle(event.target.value)} />
                <input aria-label="웹 주소" value={siteUrl} placeholder="https://..." onChange={(event) => setSiteUrl(event.target.value)} />
                <button type="submit" title="사이트 등록"><i className="bx bx-plus" /></button>
              </div>
              <fieldset className="shc-site-icon-picker">
                <legend>학생 화면 아이콘</legend>
                <div className="shc-site-icon-options">
                  {STUDENT_HOME_SITE_ICONS.map((option) => {
                    const isCustom = option.id === 'custom';
                    const classNames = [
                      siteIcon === option.id ? 'is-selected' : '',
                      isCustom && !siteCustomIcon ? 'is-custom-add' : '',
                    ].filter(Boolean).join(' ');
                    return (
                      <button
                        key={option.id}
                        type="button"
                        className={classNames}
                        aria-label={option.label}
                        aria-pressed={siteIcon === option.id}
                        onClick={() => {
                          if (isCustom && !siteCustomIcon) customIconInputRef.current?.click();
                          else setSiteIcon(option.id);
                        }}
                      >
                        {option.id === 'auto' ? (
                          <span className="shc-auto-icon-label">자동</span>
                        ) : isCustom && siteCustomIcon ? (
                          <img src={siteCustomIcon} alt="" />
                        ) : isCustom ? (
                          <span className="shc-custom-add-label"><i className={option.className} />추가</span>
                        ) : (
                          <i className={option.className} />
                        )}
                      </button>
                    );
                  })}
                </div>
                <input
                  ref={customIconInputRef}
                  className="shc-custom-icon-input"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  aria-label="사이트 아이콘 이미지 추가"
                  onChange={uploadCustomIcon}
                />
                <small><strong>자동</strong> 선택 시 검색 서비스에 등록된 해당 사이트의 아이콘을 불러옵니다.</small>
              </fieldset>
            </form>
            {formError ? <p className="shc-form-error">{formError}</p> : null}
            <div className="shc-library-grid">
              {links.map((link) => {
                const item = { type: 'link', linkId: link.id };
                return (
                  <div className="shc-site-card" key={link.id}>
                    <LibraryCard icon={link.icon || 'auto'} title={link.title} description={link.url} item={{ ...item, url: link.url, customIcon: link.customIcon }} selected={selectedKeys.has(itemKey(item))} onAdd={addItem} />
                    <button type="button" className="shc-delete-site" onClick={() => removeLink(link.id)} title="등록 사이트 삭제"><i className="bx bx-trash" /></button>
                  </div>
                );
              })}
              {!links.length ? <p className="shc-library-empty">등록된 참고 사이트가 없습니다.</p> : null}
            </div>
          </section>
        </aside>

        <section
          className={`shc-preview${previewItems.length ? '' : ' is-empty'}`}
          onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; }}
          onDrop={(event) => { event.preventDefault(); dropAt(event); }}
        >
          <div className="shc-preview-head">
            <div>
              <span>학생 화면</span>
              <strong>선생님이 준비했어요</strong>
            </div>
            <small>{previewItems.length}개 노출</small>
          </div>
          {previewItems.length ? (
            <ol className="shc-preview-list">
              {previewItems.map((item, index) => (
                <PreviewRow
                  key={item.key}
                  item={item}
                  index={index}
                  total={previewItems.length}
                  onMove={moveItem}
                  onRemove={(removeIndex) => { setItems((current) => current.filter((_, itemIndex) => itemIndex !== removeIndex)); setSaved(false); }}
                  onDropAt={dropAt}
                />
              ))}
            </ol>
          ) : (
            <div className="shc-drop-empty">
              <i className="bx bx-move" />
              <strong>활동이나 사이트를 이곳에 놓으세요</strong>
              <span>추가한 순서대로 학생 첫 화면에 표시됩니다.</span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
