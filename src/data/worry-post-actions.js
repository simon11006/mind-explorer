// Firestore action functions for the worry board (고민 망원경). These wrap
// the existing worry-posts-repository.js + test-results-repository.js calls
// so React components can call a single async function per user action
// instead of touching Firestore refs directly.
import { createWorryPost, updateWorryPost, deleteWorryPost } from './worry-posts-repository.js';
import { fetchTestResult } from './test-results-repository.js';
import { studentActivityActorId } from './student-daily-activity-repository.js';

function fsDeps() {
  return {
    db: window.db,
    collection: window.collection,
    addDoc: window.addDoc,
    doc: window.doc,
    updateDoc: window.updateDoc,
    deleteDoc: window.deleteDoc,
    getDoc: window.getDoc,
  };
}

function getCurrentDate() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getCurrentDateTime() {
  return new Date().toISOString();
}

export async function fetchWorryPost(postId) {
  return fetchTestResult('worry', postId, fsDeps());
}

export async function submitWorryPost({ title, content, emotionTagId, customEmotion, activeUser }) {
  const postData = {
    title,
    content,
    emotionTagId,
    customEmotion: customEmotion || '',
    authorName: activeUser.name || '익명',
    studentName: activeUser.name || '익명',
    authorId: studentActivityActorId(activeUser),
    date: getCurrentDate(),
    dateTime: getCurrentDateTime(),
    likes: 0,
    reactions: {},
    comments: [],
    school: activeUser.school || '',
    grade: activeUser.grade || '',
    class: activeUser.class || '',
    studentNumber: activeUser.number ?? activeUser.studentNumber ?? '',
    studentId: studentActivityActorId(activeUser),
    isTeacherPost: activeUser.isTeacher || false,
    solved: false,
  };
  return createWorryPost(postData, fsDeps());
}

export async function saveWorryPostEdit(postId, { title, content, emotionTagId, customEmotion }) {
  return updateWorryPost(postId, {
    title,
    content,
    emotionTagId,
    customEmotion: customEmotion || '',
    editedDate: getCurrentDateTime(),
  }, fsDeps());
}

export async function removeWorryPost(postId) {
  return deleteWorryPost(postId, fsDeps());
}

export async function markWorryPostSolved(postId) {
  return updateWorryPost(postId, { solved: true, solvedDate: getCurrentDate() }, fsDeps());
}

export async function toggleWorryReaction(postId, reactionId, activeUser) {
  const post = await fetchWorryPost(postId);
  if (!post) throw new Error('게시글을 찾을 수 없습니다.');

  const userReactions = post.userReactions || {};
  const userId = activeUser.id;
  const currentUserReactions = userReactions[userId] || [];
  const alreadySelected = currentUserReactions.includes(reactionId);

  const updatedUserReactions = { ...userReactions };
  const updatedReactions = { ...(post.reactions || {}) };

  if (alreadySelected) {
    updatedUserReactions[userId] = [];
    updatedReactions[reactionId] = (updatedReactions[reactionId] || 1) - 1;
    if (updatedReactions[reactionId] <= 0) delete updatedReactions[reactionId];
  } else {
    currentUserReactions.forEach((oldId) => {
      updatedReactions[oldId] = (updatedReactions[oldId] || 1) - 1;
      if (updatedReactions[oldId] <= 0) delete updatedReactions[oldId];
    });
    updatedUserReactions[userId] = [reactionId];
    updatedReactions[reactionId] = (updatedReactions[reactionId] || 0) + 1;
  }

  return updateWorryPost(postId, { reactions: updatedReactions, userReactions: updatedUserReactions }, fsDeps());
}

export async function addWorryComment(postId, content, activeUser) {
  const post = await fetchWorryPost(postId);
  if (!post) throw new Error('게시글을 찾을 수 없습니다.');
  const isRealTeacher = !!(activeUser && activeUser.isTeacher);
  const newComment = {
    content,
    authorName: isRealTeacher ? '담임선생님' : (activeUser.name || '익명'),
    authorId: studentActivityActorId(activeUser),
    isTeacher: !!isRealTeacher,
    date: getCurrentDate(),
    liked: false,
    commentId: Date.now().toString(),
  };
  const updatedComments = [...(post.comments || []), newComment];
  await updateWorryPost(postId, { comments: updatedComments }, fsDeps());
  return updatedComments;
}

export async function editWorryComment(postId, commentId, newContent) {
  const post = await fetchWorryPost(postId);
  const updatedComments = (post.comments || []).map((c) => (
    c.commentId === commentId ? { ...c, content: newContent } : c
  ));
  await updateWorryPost(postId, { comments: updatedComments }, fsDeps());
  return updatedComments;
}

export async function deleteWorryComment(postId, commentId) {
  const post = await fetchWorryPost(postId);
  const updatedComments = (post.comments || []).filter((c) => c.commentId !== commentId);
  if (updatedComments.length === (post.comments || []).length) {
    throw new Error('댓글을 찾을 수 없습니다.');
  }
  await updateWorryPost(postId, { comments: updatedComments }, fsDeps());
  return updatedComments;
}

export async function toggleWorryCommentLike(postId, commentId, activeUser) {
  const post = await fetchWorryPost(postId);
  if (!post || !activeUser || !post.authorId ||
      (String(activeUser.id) !== String(post.authorId) && activeUser.id != post.authorId)) {
    throw new Error('게시글 작성자만 도움됨 표시를 할 수 있습니다.');
  }
  const updatedComments = (post.comments || []).map((c) => (
    c.commentId === commentId ? { ...c, liked: !c.liked } : c
  ));
  await updateWorryPost(postId, { comments: updatedComments }, fsDeps());
  return updatedComments;
}
