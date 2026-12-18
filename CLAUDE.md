# 작업 규칙
- 사용자와의 모든 대화, 설명, 요약, 커밋 메시지는 **항상 한국어(한글)** 로 작성한다.

# 프로젝트 메모
- 암호화된 PWA. 원본은 `src/app.html` (git 제외), 공개 파일은 `index.html` (암호문).
- 수정 순서: `node tools/decrypt.mjs` → `src/app.html` 수정 → `node tools/build.mjs` → 커밋·푸시.
- 암호는 저장소에 절대 기록하지 않는다.
