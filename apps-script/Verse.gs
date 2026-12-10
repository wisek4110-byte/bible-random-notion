/**
 * 오늘의 말씀 위젯 — 기존 '성경읽기 진행표' Apps Script 프로젝트에 더하는 파일
 *
 * 화면은 GitHub Pages(https://wisek4110-byte.github.io/bible-random-notion/)에 있어요.
 * 성경 책장 위젯의 Bookshelf.gs가 먼저 있어야 해요. 그 파일의 doPost가 아래 VERSE_API 함수도 받아 줘요.
 * (기존 Code.gs와 Bookshelf.gs의 기록 방식은 그대로예요.)
 *
 * 하는 일
 *  - 기억에 남는 구절: Bookshelf.gs의 shelfVerses()로 노션 '읽기 기록'에서 읽어 와요. 노션·시트에는 쓰지 않아요.
 *  - 하트 누른 말씀, 필사 기록, 배경색·사진: 스크립트 속성에 보관해서 컴퓨터와 휴대폰에서 똑같이 보여요.
 *    시트나 노션에 새 칸·새 페이지를 만들지 않아요.
 *
 * 스크립트 속성 (저절로 생겨요. 한 칸에 9KB까지라 여러 칸으로 나눠 담아요)
 *   VERSE_LIKES#…   하트 누른 말씀 (최대 300개)
 *   VERSE_COPIES#…  필사 기록 (최근 500번)
 *   VERSE_LOOK#…    배경색, 사진 대표색, 글씨 굵기
 *   VERSE_PHOTO#…   배경 사진 한 장 (화면에서 230KB 안쪽으로 줄여서 보내요)
 */

var VERSE = {
  PAGE: 'https://wisek4110-byte.github.io/bible-random-notion/',
  LIKES: 'VERSE_LIKES', COPIES: 'VERSE_COPIES', LOOK: 'VERSE_LOOK', PHOTO: 'VERSE_PHOTO',
  LIKES_MAX: 300, COPIES_MAX: 500, PHOTO_MAX: 240000,
  CHUNK: 8000,      // 한 칸에 넣는 바이트 수 (한 칸 한도 9KB)
  BUDGET: 460000    // 스크립트 속성 전체 500KB 중 이만큼까지만 써요
};

/** Bookshelf.gs의 doPost가 이 표를 보고 함수를 불러요. */
var VERSE_API = {
  verseLoad: verseLoad, verseLike: verseLike, verseCopy: verseCopy,
  verseLook: verseLook, versePhotoSave: versePhotoSave, versePhoto: versePhoto
};

/* ------------------------------------------------------------ 위젯이 부르는 함수 */

/** 위젯을 열 때 한 번: 기억에 남는 구절 + 담은 말씀 + 필사 기록 + 꾸미기 */
function verseLoad(from) {
  var out = {
    likes: vGet_(VERSE.LIKES) || [],
    copies: vGet_(VERSE.COPIES) || [],
    look: vGet_(VERSE.LOOK),
    verses: null
  };
  if (typeof shelfVerses === 'function') {
    try { out.verses = shelfVerses(/^\d{4}-\d{2}-\d{2}$/.test(String(from || '')) ? String(from) : '2000-01-01'); }
    catch (e) { out.versesError = vErr_(e); }
  }
  return out;
}

/** 하트: item = { id, t, r }, on = true(담기) / false(빼기) */
function verseLike(item, on, day) {
  var it = vItem_(item), d = vDay_(day);
  return vEdit_(VERSE.LIKES, function (list) {
    list = (list || []).filter(function (x) { return x && x.id !== it.id; });
    if (on) list.unshift({ id: it.id, t: it.t, r: it.r, at: d });
    return list.slice(0, VERSE.LIKES_MAX);
  }).length;
}

/** 필사를 마쳤을 때: rec = { id, r, d, acc } */
function verseCopy(rec) {
  rec = rec || {};
  var r = { id: vId_(rec.id), r: String(rec.r || '').trim().slice(0, 60), d: vDay_(rec.d),
    acc: Math.max(0, Math.min(100, Math.round(Number(rec.acc) || 0))) };
  return vEdit_(VERSE.COPIES, function (list) {
    list = list || [];
    list.push(r);
    return list.slice(-VERSE.COPIES_MAX);
  }).length;
}

/** 꾸미기: { mode: 'color'|'photo', color, photoColor, photoColors, photoVer, weight } */
function verseLook(look) {
  var l = vLook_(look);
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try { vSet_(VERSE.LOOK, JSON.stringify(l)); } finally { lock.releaseLock(); }
  return l;
}

/** 배경 사진 한 장 저장 (빈 글이면 지워요). 돌려주는 값: { ver } */
function versePhotoSave(data) {
  data = String(data || '');
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    if (!data) { vDel_(VERSE.PHOTO); return { ver: 0 }; }
    if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(data)) throw new Error('사진 형식이 맞지 않아요.');
    if (data.length > VERSE.PHOTO_MAX) throw new Error('사진이 너무 커요.');
    var ver = new Date().getTime();
    vSet_(VERSE.PHOTO, ver + '|' + data);
    return { ver: ver };
  } finally {
    lock.releaseLock();
  }
}

/** 저장해 둔 배경 사진: { ver, data } */
function versePhoto() {
  var s = vGetRaw_(VERSE.PHOTO);
  var i = s.indexOf('|');
  if (i < 0) return { ver: 0, data: '' };
  return { ver: Number(s.slice(0, i)) || 0, data: s.slice(i + 1) };
}

/* ------------------------------------------------------------ 처음 한 번: 점검 + 위젯 주소 */

/** 편집기에서 verseSetup 을 골라 ▶ 실행하세요. 실행 로그에 노션에 붙일 주소가 나와요. */
function verseSetup() {
  var props = PropertiesService.getScriptProperties();
  var key = props.getProperty('SHELF_KEY');
  var linked = typeof doPost === 'function' && String(doPost).indexOf('VERSE_API') >= 0;
  Logger.log('Bookshelf.gs: ' + (typeof shelfVerses === 'function' ? '있음' : '없음 ← 성경 책장 위젯의 Bookshelf.gs를 먼저 넣어 주세요'));
  Logger.log('doPost 연결: ' + (linked ? '됨' : '안 됨 ← Bookshelf.gs를 새 내용으로 바꿔 주세요 (VERSE_API를 받는 줄이 있어야 해요)'));
  Logger.log('접근 키(SHELF_KEY): ' + (key ? '있음' : '없음 ← 먼저 shelfSetup 을 실행해 주세요'));
  if (typeof shelfVerses === 'function') {
    try {
      var v = shelfVerses('2000-01-01');
      Logger.log('기억에 남는 구절이 적힌 기록: ' + (v.list || []).length + '개' + (v.notion ? '' : ' (노션 토큰이 없어요)') +
        ((v.queued || []).length ? ', 노션에 아직 못 넣은 구절 ' + v.queued.length + '개' : ''));
    } catch (e) { Logger.log('기억에 남는 구절: ' + vErr_(e)); }
  }
  Logger.log('담은 말씀 ' + (vGet_(VERSE.LIKES) || []).length + '개, 필사 ' + (vGet_(VERSE.COPIES) || []).length + '번, 배경 사진 ' + (versePhoto().ver ? '있음' : '없음'));
  if (!key) return;
  var url = '';
  try { url = ScriptApp.getService().getUrl() || ''; } catch (e) {}
  var m = url.match(/\/macros\/s\/([^/]+)\/exec/);
  if (m) {
    Logger.log('노션에 /embed 로 붙일 주소:\n' + VERSE.PAGE + '?s=' + m[1] + '&k=' + key);
  } else {
    Logger.log('웹 앱 주소를 찾지 못했어요. 배포 → 배포 관리에서 웹 앱 주소(…/macros/s/배포ID/exec)의 배포ID를 확인해,\n' +
      VERSE.PAGE + '?s=배포ID&k=' + key + '\n형태로 붙여 주세요. (성경 책장 위젯과 같은 배포ID, 같은 키예요)');
  }
}

/* ------------------------------------------------------------ 내부: 여러 칸에 나눠 담기 */

function vGetRaw_(name) {
  var all = PropertiesService.getScriptProperties().getProperties();
  var n = Number(all[name + '#n'] || 0), s = '';
  for (var i = 0; i < n; i++) s += all[name + '#' + i] || '';
  return s;
}

function vGet_(name) {
  var s = vGetRaw_(name);
  if (!s) return null;
  try { return JSON.parse(s); } catch (e) { return null; }
}

/** 글을 8000바이트씩 잘라 여러 칸에 담아요 (한글은 한 글자 3바이트) */
function vSet_(name, s) {
  var props = PropertiesService.getScriptProperties();
  var all = props.getProperties();
  var old = Number(all[name + '#n'] || 0), used = 0;
  for (var k in all) {
    if (!Object.prototype.hasOwnProperty.call(all, k) || k.indexOf(name + '#') === 0) continue;
    used += vBytes_(k) + vBytes_(all[k]);
  }
  if (used + vBytes_(s) > VERSE.BUDGET) throw new Error('저장 공간이 부족해요. 배경 사진을 빼거나 더 작은 사진을 써 주세요.');
  var parts = vChunks_(s), put = {}, n = parts.length;
  for (var i = 0; i < n; i++) put[name + '#' + i] = parts[i];
  put[name + '#n'] = String(n);
  props.setProperties(put, false);
  for (var j = n; j < old; j++) props.deleteProperty(name + '#' + j);
}

function vDel_(name) {
  var props = PropertiesService.getScriptProperties();
  var n = Number(props.getProperty(name + '#n') || 0);
  for (var i = 0; i < n; i++) props.deleteProperty(name + '#' + i);
  props.deleteProperty(name + '#n');
}

function vEdit_(name, fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var next = fn(vGet_(name));
    vSet_(name, JSON.stringify(next));
    return next;
  } finally {
    lock.releaseLock();
  }
}

/** 바이트 수로 자르기 (이모지처럼 두 칸짜리 글자는 가르지 않아요) */
function vChunks_(s) {
  var out = [], cur = '', b = 0;
  for (var i = 0; i < s.length; i++) {
    var c = s.charCodeAt(i), ch = s.charAt(i), w = c < 0x80 ? 1 : c < 0x800 ? 2 : 3;
    if (c >= 0xD800 && c <= 0xDBFF && i + 1 < s.length) { ch = s.substr(i, 2); w = 4; i++; }
    if (b + w > VERSE.CHUNK) { out.push(cur); cur = ''; b = 0; }
    cur += ch; b += w;
  }
  if (cur) out.push(cur);
  return out;
}

function vBytes_(s) {
  s = String(s);
  var n = 0;
  for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); n += c < 0x80 ? 1 : c < 0x800 ? 2 : 3; }
  return n;
}

/* ------------------------------------------------------------ 내부: 값 다듬기 */

function vLook_(l) {
  l = l || {};
  function hex(x, d) { x = String(x || ''); return /^#[0-9a-fA-F]{6}$/.test(x) ? x.toUpperCase() : d; }
  return {
    mode: l.mode === 'photo' ? 'photo' : 'color',
    color: hex(l.color, '#818C68'),
    photoColor: hex(l.photoColor, ''),
    photoColors: (Array.isArray(l.photoColors) ? l.photoColors : []).map(function (c) { return hex(c, ''); })
      .filter(function (c) { return c; }).slice(0, 4),
    photoVer: Number(l.photoVer) || 0,
    weight: ['thin', 'normal', 'bold'].indexOf(l.weight) >= 0 ? l.weight : 'normal'
  };
}

function vItem_(x) {
  x = x || {};
  return { id: vId_(x.id), t: String(x.t || '').replace(/\s+/g, ' ').trim().slice(0, 700), r: String(x.r || '').trim().slice(0, 60) };
}

function vId_(id) {
  id = String(id || '');
  if (!/^[a-z0-9]{2,16}$/.test(id)) throw new Error('말씀 번호가 맞지 않아요.');
  return id;
}

function vDay_(d) {
  d = String(d || '');
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
}

function vErr_(e) { return String((e && e.message) || e); }
