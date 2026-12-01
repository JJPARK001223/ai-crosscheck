# round106 — 한계하중(Limit Load) 예습 자료 검증

2026-12-01. 사용자 요청: `J:\Desktop\abaquse`와 `J:\Desktop\REMSYS\REMSYS_받은파일\파괴역학`에서 한계하중 자료만 선별하고 식 유도, Abaqus 조건·절차, 검증을 담은 예습 HTML과 md 5개를 만든다(최우선 자료: 권재희 한계하중 세미나 PDF).

산출물(Claude 작성, 읽기 전용 검토 대상): `J:\Desktop\abaquse\Limit_Load_Study\`
- 01_Source_Inventory.md, 02_Equation_Derivation.md, 03_Abaqus_Conditions.md, 04_Validation_Report.md, 05_Seminar_Outline.md
- Limit_Load_PreStudy.html (빌드: scripts/build_html.py, 본문 scripts/body.html)
- scripts/verify_limit_load.py → results.json (자체 assertion 통과)

검토 요청: 식 유도의 수학·역학적 정확성, 원문(권재희 PDF·Chap4 등)과의 대조, 원문 오류로 지적한 E1–E7의 타당성, Abaqus 조건 표기(확인/추정/일반 구분)의 사실성, 영상(20211124_배관 한계하중 모델링.mp4) 판독값.

최종 채택은 사용자가 결정한다. 저장소는 PUBLIC이므로 원문을 길게 복사하지 않는다.
