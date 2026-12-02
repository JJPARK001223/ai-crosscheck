# round108 — Stage 2 C3(외부 일정깊이 표면균열, 반쪽모델) 해석 결과 검증

## 대상 (읽기 전용)
폴더: `J:\Desktop\abaquse\Limit_Load_Study\stage2_surface_crack_v5_half\`
- `build_c5.py` (모델 생성), `C3.inp`, `C3.odb`, `C3.sta`, `C3.log`
- `C3_결과.xlsx` (Claude가 만든 2시트 엑셀: C3_이력, 이론비교. 이론값은 셀 수식)
- 이론식 근거: `J:\Desktop\abaquse\Limit_Load_Study\02_Equation_Derivation.md` D2, D3

## 조건
r_o 100, r_i 90, t 10, L 500(길이 절반), E 200 GPa, ν 0.3, σy 200 MPa 완전소성. C3: a/t 0.75, θ/π 0.2(반각 36°), 외부 균열, 깊이 일정.
z=0 끝면: 리가먼트에만 ZSYMM(BC `symm`), 균열면(`crack face`)은 자유. z=500: BEAM MPC → RP, UR1=0.25, U1=U2=UR2=UR3=0. C3D20R.

## 질문
1. C3 해석이 정상 완료됐고 모델 조건(균열면 BC 제외, 하중, 요소)이 위와 맞는가?
2. RP의 RM1–UR1 이력과 최대 RM1(한계모멘트) 값은? 반쪽모델 RM1을 그대로 단면 굽힘모멘트로 보는 것이 맞는가?
3. D2(5.429e7), D3 외부(5.383e7), 무균열 M_p(7.2267e7)와의 비율은? FE가 이론보다 ~11% 큰 것을 어떻게 해석할 수 있는가(근거 있는 범위만)?
4. `C3_결과.xlsx`의 데이터·수식이 ODB 값과 문헌식과 일치하는가?
