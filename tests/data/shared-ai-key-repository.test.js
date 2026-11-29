import { describe, it, expect, vi } from 'vitest';
import { createFakeFirestore } from '../../src/app/demo/fake-firestore.js';
import {
  fetchSharedAiSettings, findSharedAiKey, loadAiClasses, saveSharedAiClasses, saveSharedAiConsent, saveSharedAiKey,
} from '../../src/data/shared-ai-key-repository.js';
import { deleteSchoolRecords, renameSchoolRecords } from '../../src/data/school-records.js';

const place = (school, grade, cls) => ({ school, grade, class: cls });
const KEY = 'sk-admin';

async function setup(classes = [place('한국초', '4', '1')], apiKey = KEY) {
  const fs = createFakeFirestore();
  await saveSharedAiConsent(fs);
  if (apiKey) await saveSharedAiKey(apiKey, fs);
  await saveSharedAiClasses(classes, fs);
  const read = (name) => JSON.parse(fs.serialize())[name] || {};
  return { fs, read };
}

describe('관리자 API 키와 연결할 학급 저장', () => {
  it('키와 학급을 따로 저장하고 다시 불러온다', async () => {
    const { fs, read } = await setup([place('한국초', 4, 1), place('새봄초', '5', '2')]);
    expect(await fetchSharedAiSettings(fs)).toEqual({
      apiKey: KEY, consented: true, classes: [place('한국초', '4', '1'), place('새봄초', '5', '2')],
    });
    expect(JSON.stringify(read('system').aiSharedClasses)).not.toContain(KEY);
  });

  it('저장한 적이 없으면 비어 있다', async () => {
    expect(await fetchSharedAiSettings(createFakeFirestore())).toEqual({ apiKey: '', consented: false, classes: [] });
  });

  it('중복되거나 학교·학년·반이 빠진 학급은 저장하지 않는다', async () => {
    const { fs } = await setup([
      place('한국초', '4', '1'), place('한국초', 4, 1), place('한국초', '', '1'), place('', '4', '1'), place('한국초', '4', null),
    ]);
    expect((await fetchSharedAiSettings(fs)).classes).toEqual([place('한국초', '4', '1')]);
  });

  it('잘못된 키는 저장하지 않고, 빈 값을 저장하면 키만 지운다', async () => {
    const { fs } = await setup();
    await expect(saveSharedAiKey('sk-a sk-b', fs)).rejects.toThrow('한 개');
    expect((await fetchSharedAiSettings(fs)).apiKey).toBe(KEY);
    await saveSharedAiKey('', fs);
    expect(await fetchSharedAiSettings(fs)).toMatchObject({ apiKey: '', classes: [place('한국초', '4', '1')] });
  });
});

describe('선택한 학급에서 관리자 키 찾기', () => {
  it('학년·반의 자료형이 달라도 선택한 학급이면 관리자 키를 찾는다', async () => {
    const { fs } = await setup();
    expect(await findSharedAiKey(place(' 한국초 ', 4, 1), fs)).toBe(KEY);
  });

  it('선택하지 않은 학급은 관리자 키를 읽지도 않는다', async () => {
    const { fs } = await setup();
    const getDoc = vi.fn(fs.getDoc);
    for (const info of [
      place('다른초', '4', '1'), place('한국초', '5', '1'), place('한국초', '4', '2'), place('한국초', '4', ''), {}, null,
    ]) {
      expect(await findSharedAiKey(info, { ...fs, getDoc })).toBe('');
    }
    expect(getDoc.mock.calls.every(([ref]) => !ref.path.includes('aiSharedKey'))).toBe(true);
  });

  it('관리자 키가 없거나 관리자가 동의하지 않았으면 빈 글자다', async () => {
    const { fs } = await setup(undefined, '');
    expect(await findSharedAiKey(place('한국초', '4', '1'), fs)).toBe('');
    fs.seed({ system: { aiSharedKey: { apiKey: KEY } } });
    expect(await findSharedAiKey(place('한국초', '4', '1'), fs)).toBe('');
  });
});

describe('앱을 사용하는 학급 목록', () => {
  it('교사와 학생이 있는 학급을 합쳐 학교·학년·반 순서로 보여 준다', async () => {
    const fs = createFakeFirestore();
    fs.seed({
      teachers: {
        admin: { id: 'admin', ...place('관리초', '1', '1') },
        t1: { id: 't1', name: '김교사', password: 'x', apiKey: 'secret', ...place('한국초', '4', '10') },
        t2: { id: 't2', name: '이교사', ...place('한국초', 4, 2) },
        t3: { id: 't3', name: '학급없음', ...place('한국초', '', '') },
      },
      students: {
        s1: { name: '학생', password: 'x', ...place('한국초', '4', '2') },
        s2: { name: '학생', ...place('한국초', 4, 2) },
        s3: { name: '학생', ...place('가람초', '6', '1') },
      },
    });
    expect(await loadAiClasses(fs)).toEqual([
      { ...place('가람초', '6', '1'), teachers: [], studentCount: 1 },
      { ...place('한국초', '4', '2'), teachers: ['이교사'], studentCount: 2 },
      { ...place('한국초', '4', '10'), teachers: ['김교사'], studentCount: 0 },
    ]);
  });
});

describe('학교 이름 변경과 삭제', () => {
  const teacher = (school) => ({ teachers: { t: { id: 't', ...place(school, '4', '1') } } });
  const classes = [place('한국초', '4', '1'), place('다른초', '4', '1')];

  it('학교 이름을 바꿔도 연결이 유지된다', async () => {
    const { fs } = await setup(classes);
    fs.seed(teacher('한국초'));
    await renameSchoolRecords('한국초', '새봄초', fs);
    expect(await fetchSharedAiSettings(fs)).toMatchObject({ apiKey: KEY, classes: [place('새봄초', '4', '1'), classes[1]] });
  });

  it('학교를 삭제하면 연결도 지워, 나중에 같은 이름의 학교가 자동으로 연결되지 않는다', async () => {
    const { fs } = await setup(classes);
    fs.seed(teacher('한국초'));
    await deleteSchoolRecords('한국초', fs);
    expect((await fetchSharedAiSettings(fs)).classes).toEqual([classes[1]]);
  });

  it('학교 이름 변경이나 삭제가 실패하면 연결 설정도 그대로다', async () => {
    const { fs } = await setup(classes);
    fs.seed(teacher('한국초'));
    const writeBatch = () => ({ ...fs.writeBatch(), commit: async () => { throw new Error('network'); } });
    await expect(renameSchoolRecords('한국초', '새봄초', { ...fs, writeBatch })).rejects.toThrow('network');
    await expect(deleteSchoolRecords('한국초', { ...fs, writeBatch })).rejects.toThrow('network');
    expect((await fetchSharedAiSettings(fs)).classes).toEqual(classes);
  });
});
