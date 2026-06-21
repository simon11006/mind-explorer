import { createRoot } from 'react-dom/client';

/*
 * 여러 교사 탭(today/tests/students/counseling/resource-share)이 전부 같은
 * #tab-content DOM 노드에 React를 마운트한다. 각 탭의 mount.js가 자기 모듈
 * 스코프의 WeakMap을 따로 두면, 다른 탭으로 전환할 때마다 createRoot()를
 * "같은 노드에 이미 createRoot가 호출된 컨테이너"에 또 호출하게 되어
 * 콘솔 경고("You are calling ReactDOMClient.createRoot() ...")가 뜨고,
 * 이전 root 객체가 고아 상태가 된다(나중에 그 root로 render()를 다시 호출하면
 * 실제 DOM과 React의 기억이 어긋나 깨질 수 있음). 이 레지스트리를 모든 #tab-content
 * 마운트가 공유해서 createRoot가 노드당 한 번만 호출되게 한다.
 */
const sharedRoots = new WeakMap();

export function getOrCreateSharedRoot(el) {
  let root = sharedRoots.get(el);
  if (!root) {
    root = createRoot(el);
    sharedRoots.set(el, root);
  }
  return root;
}

export function deleteSharedRoot(el) {
  sharedRoots.delete(el);
}
