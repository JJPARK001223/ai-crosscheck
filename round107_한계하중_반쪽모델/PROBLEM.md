# round107 — 한계하중 반쪽 단면(XSYMM) 모델 검증

## 질문
무균열 직관(외반경 100, 내반경 90 mm, EPP σy = 200 MPa) 순수굽힘 한계모멘트를 단면 반쪽(XSYMM) 모델로 계산할 때,
1. 반력모멘트 RM1 × 2가 전체 단면 결과(권재희 FE 72,281 N·m, 본 저장소 밖 1단계 S1 결과 7.228114e7 N·mm)와 같은가?
2. 연구실 영상(2021-11-24 「배관 한계하중 모델링」)의 방식(XSYMM + 끝면 ZSYMM, 길이 2000, UR1 = −0.15 rad, Step 100/0.01/1E-05/1)을 재현하면 영상의 RM1 = −3.60105E+07에 가까운가? 영상의 "×2 = 72,021 N·m" 해석은 타당한가?
3. 영상에서 미판독인 항목(BC-3 구속 자유도, MPC 종류, 요소 종류, 메시 분할)을 원본 영상 프레임에서 확인할 수 있는가?

## 자료 (읽기 전용)
- 권재희 PDF: J:\Desktop\abaquse\TalkFile_260828_권재희_한계하중.pdf (p.5–8)
- 영상: J:\Desktop\abaquse\아바쿠스 리밋로드 관련 교육자료\20211124_배관 한계하중 모델링.mp4
- 기존 판독 기록: J:\Desktop\abaquse\Limit_Load_Study\01_Source_Inventory.md (S6), 03_Abaqus_Conditions.md (M2)
- 모델: J:\Desktop\abaquse\Limit_Load_Study\stage1b_half_run\ (build_half.py, H1.inp, H2.inp, H1.odb, H2.odb)
  - H1: 권재희 조건 + XSYMM 반쪽 단면 (고정단 ENCASTRE, L 1000, UR1 +0.5)
  - H2: 영상 방식 재현 (z=0 ZSYMM, L 2000, UR1 −0.15, Plastic 2행). BC-3 대신 꼭짓점 하나 U2 = 0 (추정)
- 1단계 전체 모델: J:\Desktop\abaquse\Limit_Load_Study\stage1_run\ (S1.inp, 07_Stage1_Result.md)

## 결정
최종 채택은 사용자가 한다. DECISION.md는 사용자 결정 후 기록.
