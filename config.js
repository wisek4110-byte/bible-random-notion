/* 오늘의 말씀 위젯 설정
 *
 * 이 저장소는 공개라서, 여기에 적은 값은 누구나 볼 수 있어요.
 * Apps Script 주소와 접근 키는 여기에 넣지 않고, 노션에 붙이는 주소에만 넣어요.
 *   https://wisek4110-byte.github.io/bible-random-notion/?s=배포ID&k=SHELF_KEY값
 *
 * 주소에 s=, k= 가 없으면 스프레드시트 말씀만 돌아가며 보여 주고,
 * 하트·필사·꾸미기는 그 기기(브라우저)에만 저장해요. */
window.VERSE_CONFIG = {
  // 구글 시트 '랜덤위젯용 말씀' → 파일 → 공유 → 웹에 게시 → CSV 주소 (text, ref 칸을 읽어요)
  sheetCsv: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQWcjiSLo2bgJaxdG_HThaONrmJJ2TFPq8ucwvAWtwRi-7no7hVk5FNqeg7fqkaU82Uoi7t7XzOXW6q/pub?gid=0&single=true&output=csv',
  api: ''
};
