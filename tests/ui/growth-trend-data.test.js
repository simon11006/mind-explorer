import { describe, expect, it } from 'vitest';
import { resolveInitialSelectedSchool } from '../../src/ui/growth-trend/useGrowthTrendData.js';

describe('resolveInitialSelectedSchool', () => {
  it('uses the school confirmed in the admin header filter', () => {
    expect(resolveInitialSelectedSchool({
      isAdminMode: true,
      adminFilters: { school: '선택초' },
      teacherInfo: { school: '관리자 기본 학교' },
      schools: ['다른초'],
    })).toBe('선택초');
  });

  it('keeps the teacher school outside administrator mode', () => {
    expect(resolveInitialSelectedSchool({
      isAdminMode: false,
      adminFilters: { school: '선택초' },
      teacherInfo: { school: '담당초' },
    })).toBe('담당초');
  });
});
