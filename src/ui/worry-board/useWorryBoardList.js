import { useState, useCallback, useEffect, useRef } from 'react';
import { queryTestResults } from '../../data/test-results-repository.js';
import { deriveUserRole } from '../../data/worry-permissions.js';

const POSTS_PER_PAGE = 10;

function fsDeps() {
  return {
    db: window.db,
    collection: window.collection,
    query: window.query,
    where: window.where,
    getDocs: window.getDocs,
  };
}

function sortPosts(posts) {
  return [...posts].sort((a, b) => {
    if (a.solved !== b.solved) return a.solved ? 1 : -1;
    const dateA = new Date(a.dateTime || a.date);
    const dateB = new Date(b.dateTime || b.date);
    return dateB - dateA;
  });
}

function filterPosts(posts, { searchParams, emotionTagId, unsolvedOnly, role }) {
  let result = posts;
  if (searchParams && searchParams.searchText) {
    const text = searchParams.searchText.toLowerCase();
    result = result.filter((post) => {
      switch (searchParams.searchType) {
        case 'title': return post.title && post.title.toLowerCase().includes(text);
        case 'content': return post.content && post.content.toLowerCase().includes(text);
        case 'author': return (role.isRealTeacher || role.isRealAdmin) && post.authorName && post.authorName.toLowerCase().includes(text);
        default: return false;
      }
    });
  }
  if (emotionTagId && emotionTagId !== 'all') {
    result = result.filter((post) => post.emotionTagId === emotionTagId);
  }
  if (unsolvedOnly && (role.isRealTeacher || role.isRealAdmin)) {
    result = result.filter((post) => !post.solved);
  }
  return result;
}

/**
 * Manages the worry board list: fetch + client-side search/emotion filter +
 * pagination. `adminFilters` (school/grade/class) is only used when
 * `role.isRealAdmin` is true.
 */
export function useWorryBoardList({ userData }) {
  const [page, setPage] = useState(1);
  const [searchParams, setSearchParams] = useState(null);
  const [emotionTagId, setEmotionTagId] = useState(null);
  const [unsolvedOnly, setUnsolvedOnly] = useState(false);
  const [allPosts, setAllPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const reqId = useRef(0);

  const role = deriveUserRole(userData);

  const reload = useCallback(async () => {
    const myReqId = ++reqId.current;
    setLoading(true);
    setError(null);
    try {
      // NOTE: for admin mode, `userData.school/grade/class` already holds the
      // resolved dashboard filter values (see TeacherWorryBoardView's
      // `worryTeacherInfo` construction) — no separate admin-filter prop needed.
      let conditions = [];
      if (role.isRealAdmin || role.isRealTeacher || role.isStudent) {
        if (userData?.school) conditions.push(['school', '==', userData.school]);
        if (userData?.grade) conditions.push(['grade', '==', String(userData.grade)]);
        if (userData?.class) conditions.push(['class', '==', String(userData.class)]);
        if ((role.isRealTeacher || role.isStudent) && conditions.length < 3) {
          if (myReqId === reqId.current) {
            setError('반 정보가 불완전하여 게시글을 불러올 수 없습니다.');
            setAllPosts([]);
            setLoading(false);
          }
          return;
        }
      } else {
        conditions = [['school', '==', 'INVALID_ACCESS_BLOCKED']];
      }

      const posts = await queryTestResults('worry', conditions, fsDeps());
      if (myReqId !== reqId.current) return; // a newer reload superseded this one
      setAllPosts(sortPosts(posts));
      setLoading(false);
    } catch (err) {
      if (myReqId !== reqId.current) return;
      setError(err.message || '게시글을 불러오는 중 오류가 발생했습니다.');
      setLoading(false);
    }
  }, [userData, role.isRealAdmin, role.isRealTeacher, role.isStudent]);

  useEffect(() => { reload(); }, [reload]);

  const filtered = filterPosts(allPosts, { searchParams, emotionTagId, unsolvedOnly, role });
  const totalPosts = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalPosts / POSTS_PER_PAGE));
  const clampedPage = Math.min(page, totalPages);
  const start = (clampedPage - 1) * POSTS_PER_PAGE;
  const pagePosts = filtered.slice(start, start + POSTS_PER_PAGE);

  const search = useCallback((params) => {
    setSearchParams(params);
    setPage(1);
  }, []);

  const resetSearch = useCallback(() => {
    setSearchParams(null);
    setEmotionTagId(null);
    setUnsolvedOnly(false);
    setPage(1);
  }, []);

  const filterByEmotionTag = useCallback((tagId) => {
    setEmotionTagId(tagId === 'all' ? null : tagId);
    setPage(1);
  }, []);

  const toggleUnsolvedOnly = useCallback(() => {
    setUnsolvedOnly((prev) => !prev);
    setPage(1);
  }, []);

  return {
    role,
    loading,
    error,
    posts: pagePosts,
    totalPosts,
    start,
    page: clampedPage,
    totalPages,
    setPage,
    search,
    resetSearch,
    filterByEmotionTag,
    activeEmotionTag: emotionTagId || 'all',
    unsolvedOnly,
    toggleUnsolvedOnly,
    reload,
  };
}
