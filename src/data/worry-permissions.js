// Pure permission-derivation helpers for the worry board (고민 망원경).
// Extracted from worry-module.js's repeated inline permission checks so the
// same rules are computed in exactly one place.

export function deriveUserRole(userData) {
  const isRealAdmin = !!(userData && (userData.role === 'admin' || userData.isAdmin === true));
  const isRealTeacher = !!(
    userData &&
    userData.isTeacher === true &&
    !userData.isAdmin &&
    userData.school &&
    userData.grade &&
    userData.class
  );
  const isStudent = !!(
    userData &&
    !userData.isAdmin &&
    !userData.isTeacher &&
    userData.school &&
    userData.grade &&
    userData.class
  );
  return { isRealAdmin, isRealTeacher, isStudent };
}

// authorDisplay for a post row in the list.
export function deriveListAuthorDisplay(post, userData, role) {
  const { isRealAdmin, isRealTeacher, isStudent } = role;
  const isMyPost = !!(
    userData && userData.id && post.authorId &&
    (userData.id.toString() === post.authorId.toString() || userData.id == post.authorId)
  );
  if (post.isTeacherPost) return { text: '담임선생님', isMyPost };
  if (isRealAdmin || isRealTeacher) return { text: post.authorName || '익명', isMyPost };
  if (isStudent) return { text: isMyPost ? '내 글' : '익명', isMyPost };
  return { text: '익명', isMyPost };
}

// Permissions for viewing/editing a single post's detail. `canView` gates access to
// posts fetched directly by id (bypassing the class-scoped list query) — a student or
// teacher must belong to the post's own class; only admins can view across classes.
export function derivePostDetailPermissions(post, activeUser) {
  const isAuthor = !!(
    activeUser && activeUser.id && post.authorId &&
    (activeUser.id.toString() === post.authorId.toString() || activeUser.id == post.authorId)
  );
  const isRealAdmin = !!(activeUser && activeUser.isAdmin === true && activeUser.id === 'admin');
  const isRealTeacher = !!(activeUser && activeUser.isTeacher === true && !activeUser.isAdmin);
  const isStudent = !!(activeUser && !activeUser.isAdmin && !activeUser.isTeacher);
  const isSameClass = !!(
    activeUser &&
    String(activeUser.school) === String(post.school) &&
    String(activeUser.grade) === String(post.grade) &&
    String(activeUser.class) === String(post.class)
  );
  const isTeacherOfClass = isRealTeacher && isSameClass;
  const canView = isRealAdmin || isTeacherOfClass || (isStudent && isSameClass);
  const canEditDelete = isAuthor || isTeacherOfClass || isRealAdmin;

  let authorDisplay;
  if (post.isTeacherPost) authorDisplay = '담임선생님';
  else if (isRealTeacher || isRealAdmin) authorDisplay = post.authorName;
  else if (isStudent) authorDisplay = isAuthor ? '내 글' : '익명';
  else authorDisplay = '익명';

  return { isAuthor, isRealAdmin, isRealTeacher, isStudent, isTeacherOfClass, canView, canEditDelete, authorDisplay };
}

// Comment author display + edit/delete rights, mirrors the detail-view rules.
export function deriveCommentPermissions(comment, activeUser, post) {
  const isCommentAuthor = !!(
    activeUser && comment.authorId &&
    (String(activeUser.id) === String(comment.authorId) || activeUser.id == comment.authorId)
  );
  const isRealAdmin = !!(activeUser && activeUser.isAdmin === true && activeUser.id === 'admin');
  const isRealTeacher = !!(activeUser && activeUser.isTeacher === true && !activeUser.isAdmin);
  const isStudent = !!(activeUser && !activeUser.isAdmin && !activeUser.isTeacher);
  const isRealTeacherOrAdmin = !!(
    (isRealTeacher || isRealAdmin) &&
    activeUser.school === post.school &&
    activeUser.grade === post.grade &&
    activeUser.class === post.class
  );

  let displayName;
  if (isRealTeacherOrAdmin) displayName = comment.authorName;
  else if (isStudent) {
    if (isCommentAuthor) displayName = '나';
    else if (comment.isTeacher) displayName = '담임선생님';
    else displayName = '친구';
  } else displayName = comment.authorName;

  return {
    isCommentAuthor,
    isRealTeacherOrAdmin,
    canEditDelete: isCommentAuthor || isRealTeacherOrAdmin,
    displayName,
  };
}
