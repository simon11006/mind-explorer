/*
 * 체험 모드용 메모리 Firestore.
 *
 * 앱이 쓰는 modular SDK 함수(collection/doc/query/where/orderBy/limit/getDocs/getDoc/
 * addDoc/setDoc/updateDoc/deleteDoc/writeBatch/increment/arrayUnion)와 같은 모양의 함수를
 * 제공한다. 체험 모드에서는 src/app/firebase.js가 실제 SDK 대신 이것을 내보내므로,
 * 모든 화면이 코드 수정 없이 가짜 데이터로 동작하고 운영 DB에는 연결조차 하지 않는다.
 *
 * 실제 Firestore와 결과가 달라지면 화면이 체험에서만 깨지므로, 앱이 기대는 동작은
 * 그대로 흉내 낸다:
 *  - where/orderBy에 쓴 필드가 없는 문서는 결과에서 빠진다.
 *  - 비교는 같은 타입끼리만 한다('4'와 4는 같지 않다).
 *  - 저장한 Date는 읽을 때 Timestamp(toDate() 가능)로 돌아온다.
 *  - 없는 문서를 updateDoc하면 not-found 에러.
 *  - orderBy가 없으면 문서 ID 순서.
 *  - 읽은 데이터는 복사본이라, 받은 객체를 고쳐도 저장본은 그대로다.
 */

// ── Timestamp ──────────────────────────────────────────────────────────────
export class FakeTimestamp {
  constructor(ms) {
    this._ms = ms;
    this.seconds = Math.floor(ms / 1000);
    this.nanoseconds = (ms - this.seconds * 1000) * 1e6;
  }
  static fromDate(date) { return new FakeTimestamp(date.getTime()); }
  static fromMillis(ms) { return new FakeTimestamp(ms); }
  static now() { return new FakeTimestamp(Date.now()); }
  toDate() { return new Date(this._ms); }
  toMillis() { return this._ms; }
  isEqual(other) { return other instanceof FakeTimestamp && other._ms === this._ms; }
  toJSON() { return { seconds: this.seconds, nanoseconds: this.nanoseconds }; }
  toString() { return `Timestamp(seconds=${this.seconds}, nanoseconds=${this.nanoseconds})`; }
}

// ── 쓰기 센티널 ───────────────────────────────────────────────────────────
const SENTINEL = Symbol('fake-firestore-sentinel');
export function increment(n) { return { [SENTINEL]: 'increment', n }; }
export function arrayUnion(...items) { return { [SENTINEL]: 'arrayUnion', items }; }
export function arrayRemove(...items) { return { [SENTINEL]: 'arrayRemove', items }; }
export function deleteField() { return { [SENTINEL]: 'delete' }; }
export function serverTimestamp() { return { [SENTINEL]: 'serverTimestamp' }; }

// ── 값 다루기 ─────────────────────────────────────────────────────────────
function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
    && !(v instanceof FakeTimestamp) && !(v instanceof Date) && !v[SENTINEL];
}

// 저장 형태로 바꾼다: Date → Timestamp, undefined 필드는 버린다.
function toStored(value) {
  if (value instanceof Date) return FakeTimestamp.fromDate(value);
  if (value instanceof FakeTimestamp) return value;
  if (Array.isArray(value)) return value.filter((v) => v !== undefined).map(toStored);
  if (isPlainObject(value)) {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (v === undefined) continue;
      out[k] = toStored(v);
    }
    return out;
  }
  return value;
}

// 읽을 때 넘겨줄 복사본(Timestamp는 불변이라 그대로 공유).
function clone(value) {
  if (value instanceof FakeTimestamp) return value;
  if (Array.isArray(value)) return value.map(clone);
  if (value !== null && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = clone(v);
    return out;
  }
  return value;
}

function getPath(obj, path) {
  let cur = obj;
  for (const key of String(path).split('.')) {
    if (cur === null || typeof cur !== 'object' || !(key in cur)) return undefined;
    cur = cur[key];
  }
  return cur;
}

function setPath(obj, path, value) {
  const keys = String(path).split('.');
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    if (!isPlainObject(cur[keys[i]])) cur[keys[i]] = {};
    cur = cur[keys[i]];
  }
  cur[keys[keys.length - 1]] = value;
}

function deletePath(obj, path) {
  const keys = String(path).split('.');
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    if (!isPlainObject(cur[keys[i]])) return;
    cur = cur[keys[i]];
  }
  delete cur[keys[keys.length - 1]];
}

// 센티널을 현재 값에 적용한 결과.
function resolveSentinel(sentinel, current) {
  switch (sentinel[SENTINEL]) {
    case 'increment': return (typeof current === 'number' ? current : 0) + sentinel.n;
    case 'arrayUnion': {
      const base = Array.isArray(current) ? [...current] : [];
      for (const item of sentinel.items.map(toStored)) {
        if (!base.some((b) => valuesEqual(b, item))) base.push(item);
      }
      return base;
    }
    case 'arrayRemove': {
      const base = Array.isArray(current) ? current : [];
      const removal = sentinel.items.map(toStored);
      return base.filter((b) => !removal.some((r) => valuesEqual(b, r)));
    }
    case 'serverTimestamp': return FakeTimestamp.now();
    default: return undefined;
  }
}

function isSentinel(v) { return v !== null && typeof v === 'object' && !!v[SENTINEL]; }

// 타입 순서(Firestore 규칙): null < bool < number < timestamp < string < array < map
function typeRank(v) {
  if (v === null) return 0;
  if (typeof v === 'boolean') return 1;
  if (typeof v === 'number') return 2;
  if (v instanceof FakeTimestamp || v instanceof Date) return 3;
  if (typeof v === 'string') return 4;
  if (Array.isArray(v)) return 5;
  return 6;
}

function timeValue(v) { return v instanceof FakeTimestamp ? v.toMillis() : v.getTime(); }

function compareValues(a, b) {
  const ra = typeRank(a);
  const rb = typeRank(b);
  if (ra !== rb) return ra - rb;
  if (ra === 3) return timeValue(a) - timeValue(b);
  if (ra === 2 || ra === 1) return a === b ? 0 : (a < b ? -1 : 1);
  if (ra === 4) return a === b ? 0 : (a < b ? -1 : 1);
  if (ra === 5) {
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
      const c = compareValues(a[i], b[i]);
      if (c) return c;
    }
    return a.length - b.length;
  }
  if (ra === 6) return JSON.stringify(a) < JSON.stringify(b) ? -1 : (JSON.stringify(a) === JSON.stringify(b) ? 0 : 1);
  return 0;
}

function valuesEqual(a, b) {
  if (typeRank(a) !== typeRank(b)) return false;
  return compareValues(a, b) === 0;
}

function matchesFilter(data, { field, op, value }) {
  const actual = getPath(data, field);
  const expected = value instanceof Date ? FakeTimestamp.fromDate(value) : value;
  switch (op) {
    case '==': return actual !== undefined && valuesEqual(actual, expected);
    case '!=': return actual !== undefined && actual !== null && !valuesEqual(actual, expected);
    case '<': return actual !== undefined && typeRank(actual) === typeRank(expected) && compareValues(actual, expected) < 0;
    case '<=': return actual !== undefined && typeRank(actual) === typeRank(expected) && compareValues(actual, expected) <= 0;
    case '>': return actual !== undefined && typeRank(actual) === typeRank(expected) && compareValues(actual, expected) > 0;
    case '>=': return actual !== undefined && typeRank(actual) === typeRank(expected) && compareValues(actual, expected) >= 0;
    case 'in': return actual !== undefined && Array.isArray(expected) && expected.some((e) => valuesEqual(actual, e));
    case 'not-in': return actual !== undefined && actual !== null && Array.isArray(expected) && !expected.some((e) => valuesEqual(actual, e));
    case 'array-contains': return Array.isArray(actual) && actual.some((a) => valuesEqual(a, expected));
    case 'array-contains-any': return Array.isArray(actual) && Array.isArray(expected) && actual.some((a) => expected.some((e) => valuesEqual(a, e)));
    default: throw new Error(`fake-firestore: 지원하지 않는 연산자 ${op}`);
  }
}

// ── 스냅샷 ────────────────────────────────────────────────────────────────
class FakeDocumentSnapshot {
  constructor(ref, stored) {
    this.id = ref.id;
    this.ref = ref;
    this._stored = stored;
    this.metadata = { hasPendingWrites: false, fromCache: false };
  }
  exists() { return this._stored !== undefined; }
  data() { return this._stored === undefined ? undefined : clone(this._stored); }
  get(field) { return this._stored === undefined ? undefined : clone(getPath(this._stored, field)); }
}

class FakeQuerySnapshot {
  constructor(query, docs) {
    this.query = query;
    this.docs = docs;
    this.size = docs.length;
    this.empty = docs.length === 0;
    this.metadata = { hasPendingWrites: false, fromCache: false };
  }
  forEach(cb, thisArg) { this.docs.forEach(cb, thisArg); }
  docChanges() { return []; }
}

// ── 엔진 ─────────────────────────────────────────────────────────────────
const AUTO_ID_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

export function createFakeFirestore({ onChange } = {}) {
  const store = new Map(); // collectionPath -> Map(docId -> data)
  const db = { type: 'firestore', __fake: true, app: { name: '[demo]', options: {} } };
  let idCounter = 0;

  function autoId() {
    idCounter += 1;
    let id = '';
    let n = Date.now() * 1000 + idCounter;
    for (let i = 0; i < 20; i++) {
      id += AUTO_ID_CHARS[(n + i * 7919 + Math.floor(Math.random() * 62)) % 62];
      n = Math.floor(n / 3) + 17;
    }
    return id;
  }

  function coll(path) {
    if (!store.has(path)) store.set(path, new Map());
    return store.get(path);
  }

  const listeners = new Set(); // 문서 하나를 실시간으로 보는 화면들(onSnapshot)

  function changed() {
    if (onChange) onChange();
    [...listeners].forEach((notify) => notify());
  }

  function makeCollectionRef(path) {
    const segments = path.split('/');
    return { type: 'collection', path, id: segments[segments.length - 1], firestore: db };
  }

  function makeDocRef(collectionPath, id) {
    return {
      type: 'document',
      id,
      path: `${collectionPath}/${id}`,
      parent: makeCollectionRef(collectionPath),
      firestore: db,
    };
  }

  function joinSegments(segments) {
    return segments.flatMap((s) => String(s).split('/')).filter(Boolean);
  }

  function collection(parent, ...segments) {
    const base = parent && parent.type === 'document' ? [parent.path] : [];
    const parts = joinSegments([...base, ...segments]);
    if (parts.length % 2 === 0) throw new Error(`fake-firestore: 컬렉션 경로가 아님: ${parts.join('/')}`);
    return makeCollectionRef(parts.join('/'));
  }

  function doc(parent, ...segments) {
    if (parent && parent.type === 'collection') {
      const id = segments.length ? String(segments[0]) : autoId();
      return makeDocRef(parent.path, id);
    }
    const base = parent && parent.type === 'document' ? [parent.path] : [];
    const parts = joinSegments([...base, ...segments]);
    if (parts.length % 2 !== 0) throw new Error(`fake-firestore: 문서 경로가 아님: ${parts.join('/')}`);
    return makeDocRef(parts.slice(0, -1).join('/'), parts[parts.length - 1]);
  }

  function where(field, op, value) { return { kind: 'where', field, op, value }; }
  function orderBy(field, direction = 'asc') { return { kind: 'orderBy', field, direction }; }
  function limit(n) { return { kind: 'limit', n }; }
  function limitToLast(n) { return { kind: 'limitToLast', n }; }
  function startAfter(...values) { return { kind: 'startAfter', values }; }
  function endBefore(...values) { return { kind: 'endBefore', values }; }

  function query(base, ...constraints) {
    const path = base.type === 'query' ? base.path : base.path;
    const prev = base.type === 'query' ? base.constraints : [];
    return { type: 'query', path, constraints: [...prev, ...constraints.filter(Boolean)], firestore: db };
  }

  function runQuery(q) {
    const constraints = q.type === 'query' ? q.constraints : [];
    const filters = constraints.filter((c) => c.kind === 'where');
    const orders = constraints.filter((c) => c.kind === 'orderBy');
    const limitC = constraints.filter((c) => c.kind === 'limit').pop();
    const limitLastC = constraints.filter((c) => c.kind === 'limitToLast').pop();

    let rows = [...coll(q.path).entries()]
      .filter(([, data]) => filters.every((f) => matchesFilter(data, f)))
      .filter(([, data]) => orders.every((o) => getPath(data, o.field) !== undefined));

    rows.sort(([idA, a], [idB, b]) => {
      for (const o of orders) {
        const c = compareValues(getPath(a, o.field), getPath(b, o.field));
        if (c) return o.direction === 'desc' ? -c : c;
      }
      return idA < idB ? -1 : (idA > idB ? 1 : 0);
    });

    if (limitC) rows = rows.slice(0, limitC.n);
    if (limitLastC) rows = rows.slice(-limitLastC.n);

    return new FakeQuerySnapshot(q, rows.map(([id, data]) => new FakeDocumentSnapshot(makeDocRef(q.path, id), data)));
  }

  async function getDocs(ref) {
    if (!ref || (ref.type !== 'collection' && ref.type !== 'query')) {
      throw new Error('fake-firestore: getDocs에는 컬렉션이나 쿼리를 넘겨야 합니다');
    }
    return runQuery(ref);
  }

  async function getDoc(ref) {
    const parentPath = ref.parent.path;
    return new FakeDocumentSnapshot(ref, coll(parentPath).get(ref.id));
  }

  // 앱은 문서 하나만 실시간으로 본다. 실제 SDK처럼 처음 한 번과 내용이 바뀔 때만 알린다.
  function onSnapshot(ref, next) {
    if (!ref || ref.type !== 'document') throw new Error('fake-firestore: onSnapshot에는 문서를 넘겨야 합니다');
    const read = () => coll(ref.parent.path).get(ref.id);
    let last = read();
    const notify = () => {
      const current = read();
      if (JSON.stringify(current) === JSON.stringify(last)) return;
      last = current;
      next(new FakeDocumentSnapshot(ref, current));
    };
    listeners.add(notify);
    queueMicrotask(() => { if (listeners.has(notify)) next(new FakeDocumentSnapshot(ref, read())); });
    return () => listeners.delete(notify);
  }

  // setDoc: merge면 중첩 맵끼리 합치고(배열은 통째로 교체), 아니면 문서를 새로 쓴다.
  // 중첩 맵 안의 increment 같은 센티널도 해석해야 하므로 맵은 항상 한 단계씩 내려간다.
  function applyWrite(current, data, { merge }) {
    // setDoc의 키는 경로가 아니라 필드 이름 그대로다('a.b'는 a 아래 b가 아니다).
    const result = merge && current ? clone(current) : {};
    const walk = (target, source) => {
      for (const [k, v] of Object.entries(source)) {
        if (v === undefined) continue;
        if (isSentinel(v)) {
          if (v[SENTINEL] === 'delete') delete target[k];
          else target[k] = resolveSentinel(v, target[k]);
        } else if (isPlainObject(v)) {
          if (!(merge && isPlainObject(target[k]))) target[k] = {};
          walk(target[k], v);
        } else {
          target[k] = toStored(v);
        }
      }
    };
    walk(result, data);
    return result;
  }

  function writeSet(ref, data, options = {}) {
    const docs = coll(ref.parent.path);
    docs.set(ref.id, applyWrite(docs.get(ref.id), data, { merge: !!(options.merge || options.mergeFields) }));
  }

  function writeUpdate(ref, fieldOrData, ...rest) {
    const docs = coll(ref.parent.path);
    const current = docs.get(ref.id);
    if (current === undefined) {
      const err = new Error(`No document to update: ${ref.path}`);
      err.code = 'not-found';
      throw err;
    }
    let data = fieldOrData;
    if (typeof fieldOrData === 'string') {
      data = {};
      const pairs = [fieldOrData, ...rest];
      for (let i = 0; i < pairs.length; i += 2) data[pairs[i]] = pairs[i + 1];
    }
    const next = clone(current);
    for (const [key, v] of Object.entries(data)) {
      if (v === undefined) continue;
      if (isSentinel(v)) {
        if (v[SENTINEL] === 'delete') deletePath(next, key);
        else setPath(next, key, resolveSentinel(v, getPath(next, key)));
      } else {
        setPath(next, key, toStored(v));
      }
    }
    docs.set(ref.id, next);
  }

  function writeDelete(ref) { coll(ref.parent.path).delete(ref.id); }

  async function addDoc(collectionRef, data) {
    const ref = makeDocRef(collectionRef.path, autoId());
    writeSet(ref, data);
    changed();
    return ref;
  }
  async function setDoc(ref, data, options) { writeSet(ref, data, options); changed(); }
  async function updateDoc(ref, fieldOrData, ...rest) { writeUpdate(ref, fieldOrData, ...rest); changed(); }
  async function deleteDoc(ref) { writeDelete(ref); changed(); }

  function writeBatch() {
    const ops = [];
    const batch = {
      set(ref, data, options) { ops.push(() => writeSet(ref, data, options)); return batch; },
      update(ref, fieldOrData, ...rest) { ops.push(() => writeUpdate(ref, fieldOrData, ...rest)); return batch; },
      delete(ref) { ops.push(() => writeDelete(ref)); return batch; },
      async commit() { ops.forEach((op) => op()); changed(); },
    };
    return batch;
  }

  // ── 시드/저장 ──
  function seed(collections) {
    for (const [path, docs] of Object.entries(collections)) {
      const target = coll(path);
      for (const [id, data] of Object.entries(docs)) target.set(id, toStored(data));
    }
  }

  function serialize() {
    const out = {};
    for (const [path, docs] of store) {
      out[path] = {};
      for (const [id, data] of docs) out[path][id] = data;
    }
    // JSON.stringify는 replacer보다 toJSON()을 먼저 부르므로, 원본은 this[key]에서 본다.
    return JSON.stringify(out, function replacer(key, value) {
      const raw = this[key];
      if (raw instanceof FakeTimestamp) return { __ts: raw.toMillis() };
      return value;
    });
  }

  function hydrate(json) {
    const parsed = JSON.parse(json, (key, value) => {
      if (value && typeof value === 'object' && typeof value.__ts === 'number' && Object.keys(value).length === 1) {
        return FakeTimestamp.fromMillis(value.__ts);
      }
      return value;
    });
    store.clear();
    for (const [path, docs] of Object.entries(parsed)) {
      const target = coll(path);
      for (const [id, data] of Object.entries(docs)) target.set(id, data);
    }
  }

  function count(path) { return coll(path).size; }

  return {
    db,
    collection, doc, query, where, orderBy, limit, limitToLast, startAfter, endBefore,
    getDocs, getDoc, onSnapshot, addDoc, setDoc, updateDoc, deleteDoc, writeBatch,
    increment, arrayUnion, arrayRemove, deleteField, serverTimestamp,
    Timestamp: FakeTimestamp,
    seed, serialize, hydrate, count,
  };
}
