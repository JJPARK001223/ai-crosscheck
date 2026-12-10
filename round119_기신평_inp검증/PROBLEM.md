# round119 — 기신평 기말 사전과제 HTML: Abaqus inp 2개 + 12-08 이후 변경 코드 검증

## 배경
- 과제: 축대칭 압력용기 FEA(CAX8 대응) → SCL 선형화(ASME VIII-2 Annex 5-A flat-plate) → NB-3221/3222 판정 HTML 프로그램.
- 본인 문제(끝자리 4): 원통 + 2:1 반타원 헤드, Ri 600 mm, t 40 mm, P 7 MPa, Sm 161 MPa, E 200 GPa, ν 0.3.
- 공통 검증 모델: 직선 원통 Ri 100, t 50, 길이 50, 양 끝 uz = 0(plane strain), P 10 MPa, SCL (100,25)→(150,25).
- 과제 요건(문제 5): 같은 형상·경계조건·SCL 끝점으로 Abaqus CAX8 해석 후 Viewer stress linearization 값과 비교.
  공통 모델은 1 % 이내, 본인 문제는 SCL 4개에서 막·막+굽힘 SI 3 %, peak 10 %.
- round111·112에서 Codex가 프로그램을 검증했음. 그 뒤 12-08에 다음을 추가함:
  재료 드롭다운(`MATS`, `matSm`, `tm1E`, `matNote`, FIELDS `mat`·`Tdes`, `mergeInp`의 mat/Tdes 처리, validate 경고),
  본인 문제 SCL A2(s = −490), C2(s = 77.9546), 보고서 탭 학번·성명 칸 동기화(`r_sid`/`r_sname` ↔ `i_sid`/`i_sname`),
  보고서 문장 끝맺음 변경(~함/~했음).

## 입력 (inputs/)
- `eng.js`(엔진, `abaqusInp` L374~), `ui.html`(화면), `test_eng.js`(Node 회귀 시험)
- `verify_CAX8.inp`, `mine_CAX8.inp`(프로그램이 내보낸 Abaqus 입력, 끝 `** SCL-k` 주석 = SCL 끝점)
- `input_verify.json`, `input_mine.json`(제출용 입력 저장 파일)
- `verify_CAX8_U.csv`, `mine_CAX8_U.csv`: Abaqus 2020으로 두 inp를 그대로 풀어 뽑은 절점 변위(label, U1, U2)

## 요구
1. inp가 프로그램 모델과 같은지: 절점·요소 수, CAX8 절점 순서(Abaqus 규약: 모서리 4개 반시계 → 중간절점 1-2, 2-3, 3-4, 4-1), `S_INNER`의 면 번호 S4가 실제 내면인지, 압력 부호(양수 = 면을 미는 방향), 경계조건 집합(N_START uz=0, 헤드 N_END ur=0 / 원통 N_END uz=0), 재료값.
2. SCL 주석 끝점이 프로그램 SCL 정의(JSON + eng.js의 SCL 계산)와 같고 메쉬 절점과 일치하는지. A2·B·C2·D·검증 SCL이 절점 선 위인지.
3. Abaqus 절점 변위 csv와 프로그램(`node`로 eng.js 실행) 변위의 최대 차이.
4. 12-08 변경 코드의 결함: 재료 Sm 표·온도 보간/선택 로직, 손입력 시 mat 해제, JSON 불러오기(mergeInp) 일관성, A2/C2 정의, 학번·성명 동기화, 보고서 문장. ASME II-D 표 값 자체는 원문이 없으면 "확인불가"로 표시.
5. `node test_eng.js` 결과.
6. 과제 문제 5 수행 시 사용자가 Abaqus/CAE에서 주의할 점(곡률 보정, 시작/끝점 순서, peak 정의 차이 등) 중 프로그램·inp 쪽에서 미리 고쳐야 할 것이 있는지.

각 항목은 계산 사실 / 추론 / 확인불가를 구분하고 근거(파일·줄·수치)를 단다.
