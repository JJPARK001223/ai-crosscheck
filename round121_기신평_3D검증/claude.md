# round121 — Claude 독립 점검 (Codex 결과 보기 전)

## 요약
- 사용자 화면(검정 + 빨간 줄)은 색 파싱 결함으로 재현됨: 수정 전 외부배포용.html + localStorage 색표 abq + 다크 모드 → 같은 화면(captures/before_abq_verify.png). 기본 색표에서는 정상이라 처음 재현에서 놓침.
- 수정 2건 후 두 모델·두 파일에서 3D 정상, test_eng ALL PASS, before↔after index.html 차이는 해당 줄뿐(index_diff.txt).

## 1. 색 (수정 1)
- `cmap()` 반환: 기본 순차 = `mixc()` → 'rgb(r,g,b)' 정수, 발산형도 `mixc()`, Abaqus = ABQ 배열 '#rrggbb'. 수정 전 `rgb()`는 `/\d+/g`로 숫자만 뽑아 hex에서 NaN/엉뚱한 값 → 검정.
- 3D는 `fieldVals('SI')`(Tresca ≥ 0)만 써서 발산형 경로는 3D에서 쓰이지 않음(추론: SI ≥ 0이므로 lo ≥ 0).
- 2D 캔버스 fillStyle은 두 형식 모두 허용하므로 2D는 원래 정상.

## 2. 끝 단면 (수정 2) — node로 eng.js 직접 검사
| 모델 | nₜ | NI × NJ | 끝단·내외면 무효 절점 | 끝단 0 (r, z) | 끝단 NI−1 (r, z) |
|---|---|---|---|---|---|
| mine | 2/4/8/16 | 63×5 … 343×33 | 0 | r 600→640, z −870 | r 0→0, z 300→340 (축 위, 면적 0) |
| verify | 2/4/8/16 | 5×5 … 33×33 | 0 | r 100→150, z 0 | r 100→150, z 50 |
- eng.js L95: id = −1은 i, j 모두 홀수일 때만. 경선 양 끝 i = 0, NI−1(NI = 2·ne+1 → 짝수 인덱스)은 항상 유효.
- 헤드 정점 끝단면은 퇴화(면적 0) → 그려지지 않을 뿐 오류 없음(추론: three.js computeVertexNormals는 0 벡터를 0으로 둠).

## 3. 형상
- 그리는 좌표 = M.R + sf·u, M.Z + sf·u (ui.html PR/PZ). sf = 0이면 절점 좌표 그대로. 범위 mine r 0~640, z −870~340, verify r 100~150, z 0~50 (CDP로 res.M 직접 읽음).
- 정면 캡처 높이/폭 0.985 vs 계산 0.945: 원근 카메라(fov 35°, 거리 4·span) 영향으로 판단(추론).
- 기본 변형 배율 autoSF(mine ×50, verify ×200)로 열림 → 설명문 "올리면 확대, 0 = 실제 형상"과 처음 상태가 어긋남. 첫 화면을 실제 형상으로 오해할 소지(사용자 결정 필요).

## 4. 남은 것
- index.html의 3D는 CDN(three.js) 필요 → 오프라인이면 실패 메시지(정상 동작). 외부배포용은 내장.
- WebGL 불가 환경은 "Error creating WebGL context" 메시지(대체 표시 없음).
