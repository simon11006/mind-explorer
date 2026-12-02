import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { createAiConsentWatch } from '../../src/ui/ai-consent/consent-watch.js';

const teacher = (id = 'kim') => ({ id, isTeacher: true, isAdmin: false });

function setup(state, user = teacher()) {
  const ctx = { user, close: vi.fn() };
  ctx.showPrompt = vi.fn(() => ctx.close);
  ctx.loadState = vi.fn(async () => ({ hasOwnKey: false, connected: false, consented: false, ...state }));
  ctx.check = createAiConsentWatch({ getUser: () => ctx.user, loadState: ctx.loadState, showPrompt: ctx.showPrompt });
  return ctx;
}

describe('기존 교사에게 동의 안내', () => {
  it.each([[{ hasOwnKey: true }], [{ connected: true }]])('쓸 수 있는 API가 있지만 동의하지 않은 교사에게 한 번만 띄운다: %o', async (state) => {
    const { check, showPrompt } = setup(state);
    await check();
    await check();
    expect(showPrompt).toHaveBeenCalledTimes(1);
  });

  it.each([[{}], [{ hasOwnKey: true, consented: true }]])('API가 없거나 이미 동의했으면 띄우지 않는다: %o', async (state) => {
    const { check, showPrompt } = setup(state);
    await check();
    expect(showPrompt).not.toHaveBeenCalled();
  });

  it.each([
    ['학생', { id: 's1' }], ['관리자', { id: 'admin', isTeacher: true, isAdmin: true }], ['로그아웃 상태', null],
  ])('%s에게는 확인하지도 띄우지도 않는다', async (_label, user) => {
    const { check, loadState } = setup({ hasOwnKey: true }, user);
    await check();
    expect(loadState).not.toHaveBeenCalled();
  });

  it('로그아웃하면 창을 닫고, 다시 로그인하면 다시 확인한다', async () => {
    const ctx = setup({ connected: true });
    await ctx.check();
    ctx.user = null;
    await ctx.check();
    expect(ctx.close).toHaveBeenCalledTimes(1);
    ctx.user = teacher();
    await ctx.check();
    expect(ctx.showPrompt).toHaveBeenCalledTimes(2);
  });

  it('확인하는 동안 다른 교사로 바뀌면 앞 교사의 결과로 띄우지 않는다', async () => {
    const ctx = setup({ connected: true });
    let finish;
    ctx.loadState.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }))
      .mockResolvedValueOnce({ hasOwnKey: false, connected: false, consented: false });
    const first = ctx.check();
    ctx.user = teacher('lee');
    await ctx.check();
    finish({ connected: true, consented: false });
    await first;
    expect(ctx.showPrompt).not.toHaveBeenCalled();
  });

  it('확인하지 못하면 다음에 다시 확인한다', async () => {
    const ctx = setup({ connected: true });
    ctx.loadState.mockRejectedValueOnce(new Error('network'));
    await ctx.check();
    await ctx.check();
    expect(ctx.showPrompt).toHaveBeenCalledTimes(1);
  });
});

describe('앱 연결', () => {
  const read = (path) => readFileSync(path, 'utf8');

  it('실제 앱의 모든 AI 요청은 동의와 키를 확인한다', () => {
    const setupCode = read('src/app/ai-gateway-setup.js');
    expect(setupCode).toContain('getAccess: accessResolver.resolve');
    expect(setupCode).toContain('isDemoFirestore ? createDemoAiFetch');
  });

  it('가입할 때 키와 동의 기록을 함께 저장하고 예전 키 입력 칸은 쓰지 않는다', () => {
    const app = read('src/app/app-classic.js');
    expect(app).toContain('mountAiSignupSettings(');
    expect(app).toContain('readSignupAi({ school, grade, class: className })');
    expect(app).toContain('teacherData.aiConsent = aiConsent');
    expect(app).not.toContain('id="modal-reg-teacher-api-key"');
  });
});
