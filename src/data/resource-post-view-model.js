// teacher/t-resource-share.js(수업 아이디어 공유터 탭)의 순수 헬퍼 + React용 뷰모델 빌더.
// 그대로 옮긴 것이다. 전역 `formatDate`(shared/legacy-utils.js) 호출은 매개변수로 주입받는다.

export function gradeTagInfo(grade) {
  if (!grade || grade === '-') return null;
  const gradeNum = grade.replace('학년', '');
  return { label: grade, className: `grade-tag grade-${gradeNum}` };
}

const SUBJECT_CLASS_MAP = {
  국어: 'subject-korean', 수학: 'subject-math', 사회: 'subject-social',
  과학: 'subject-science', 도덕: 'subject-moral', 체육: 'subject-pe',
  음악: 'subject-music', 미술: 'subject-art', 실과: 'subject-practical',
  영어: 'subject-english', 창체: 'subject-creative',
};

export function subjectTagInfo(subject) {
  if (!subject || subject === '-') return null;
  return { label: subject, className: `subject-tag ${SUBJECT_CLASS_MAP[subject] || 'subject-creative'}` };
}

const MODULE_CLASS_MAP = {
  감정나침반: 'module-emotion', 마음그림여행: 'module-drawing', 생각탐험수첩: 'module-thinking',
  고민망원경: 'module-worry', 종합활용: 'module-comprehensive',
};

export function moduleTagInfo(module) {
  if (!module || module === '-') return null;
  const cleanModule = module.replace('HTP ', '').replace('SCT ', '');
  return { label: cleanModule, className: `module-tag ${MODULE_CLASS_MAP[cleanModule] || 'module-comprehensive'}` };
}

// renderResourcePostList(문자열 렌더)와 동일한 계산을 React용 평범한 객체로.
export function buildResourcePostRowViewModel(post, postNumber, formatDate) {
  let grades = [];
  if (post.grades && Array.isArray(post.grades) && post.grades.length > 0) {
    grades = post.grades.map(gradeTagInfo).filter(Boolean);
  } else if (post.grade) {
    const formattedGrade = post.grade.includes('학년') || post.grade === '공통' ? post.grade : post.grade + '학년';
    grades = [gradeTagInfo(formattedGrade)].filter(Boolean);
  }

  let subjects = [];
  if (post.subjects && Array.isArray(post.subjects) && post.subjects.length > 0) {
    subjects = post.subjects.map(subjectTagInfo).filter(Boolean);
  } else if (post.subject) {
    subjects = [subjectTagInfo(post.subject)].filter(Boolean);
  }

  return {
    id: post.id,
    postNumber,
    hasFiles: !!(post.files && post.files.length > 0),
    likeCount: post.likes ? post.likes.length : 0,
    commentCount: (post.comments && Array.isArray(post.comments)) ? post.comments.length : 0,
    grades,
    subjects,
    moduleTag: moduleTagInfo(post.module),
    title: post.title,
    authorName: post.authorName,
    authorSchool: post.authorSchool,
    dateLabel: formatDate(post.createdAt),
    views: post.views || 0,
  };
}

// sortResourcePosts의 정렬 규칙(최신/인기/조회순)만 분리한 순수 함수. 원본 배열은 변경하지 않음.
export function sortPostsByType(posts, sortType) {
  const sortedPosts = [...posts];

  switch (sortType) {
    case 'latest':
      sortedPosts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      break;
    case 'popular':
      sortedPosts.sort((a, b) => (b.likes?.length || 0) - (a.likes?.length || 0));
      break;
    case 'views':
      sortedPosts.sort((a, b) => (b.views || 0) - (a.views || 0));
      break;
  }

  return sortedPosts;
}
