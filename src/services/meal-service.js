export const NEIS_BASE_URL = 'https://open.neis.go.kr/hub';

export function formatMealDate(date) {
  return `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
}

export function normalizeSchoolInfoResponse(data) {
  if (data?.RESULT?.CODE === 'INFO-200') return [];
  return data?.schoolInfo?.[1]?.row || [];
}

export function normalizeMealRows(data, mealCode) {
  if (data?.RESULT?.CODE === 'INFO-200') return [];
  const rows = data?.mealServiceDietInfo?.[1]?.row || [];
  const mealTypeMap = {
    '1': { type: 'breakfast', typeName: '조식', icon: '🌅' },
    '2': { type: 'lunch', typeName: '중식', icon: '🍚' },
    '3': { type: 'dinner', typeName: '석식', icon: '🌙' },
  };
  const meta = mealTypeMap[String(mealCode)] || mealTypeMap['2'];
  return rows.map((row) => ({
    ...meta,
    menu: (row.DDISH_NM || '').replace(/<br\/?>/gi, '\n').split('\n').map((item) => item.trim()).filter(Boolean),
    calorie: row.CAL_INFO || '',
    nutrition: row.NTR_INFO || '',
  }));
}

export async function findMealSchoolInfo({ apiKey, schoolName, fetchImpl = fetch }) {
  const url = `${NEIS_BASE_URL}/schoolInfo?KEY=${apiKey}&Type=json&pIndex=1&pSize=20&SCHUL_NM=${encodeURIComponent(schoolName)}`;
  const response = await fetchImpl(url);
  return normalizeSchoolInfoResponse(await response.json());
}

export async function getMealDataByDate({ apiKey, schoolInfo, date, fetchImpl = fetch }) {
  const dateStr = formatMealDate(date);
  const mealCodes = [2, 1, 3];
  const allMeals = [];

  for (const mealCode of mealCodes) {
    try {
      const url = `${NEIS_BASE_URL}/mealServiceDietInfo?KEY=${apiKey}&Type=json&pIndex=1&pSize=10&ATPT_OFCDC_SC_CODE=${schoolInfo.ATPT_OFCDC_SC_CODE}&SD_SCHUL_CODE=${schoolInfo.SD_SCHUL_CODE}&MLSV_YMD=${dateStr}&MMEAL_SC_CODE=${mealCode}`;
      const response = await fetchImpl(url);
      allMeals.push(...normalizeMealRows(await response.json(), mealCode));
    } catch {
      // Keep the legacy behavior: ignore per-meal-code failures and continue.
    }
  }

  return {
    schoolName: schoolInfo.SCHUL_NM,
    meals: allMeals,
    noData: allMeals.length === 0,
    message: '오늘은 급식이 제공되지 않습니다.',
    selectedDate: date,
  };
}
