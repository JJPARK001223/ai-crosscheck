## slide 3
- OLD:  압력용기 노즐과 같은 구조적인 불연속부위는 두께방향으로 응력분포가 비선형 거동을 보임 
  NEW:  노즐-배관 연결부처럼 형상이 급변하는 구간에서는 벽 두께를 따라 응력이 선형적으로 분포하지 않음 
- OLD: 탄성해석 결과만으로 구조건전성 평가가 어려움 
  NEW: 탄성해석의 국부 최대응력을 허용응력과 직접 비교하는 것만으로는 판정 근거가 부족함 
- OLD: 노즐 형상 (TP-316/SA-508) 에 대한 축대칭 탄성 유한요소 해석 수행 
  NEW: 이종재 노즐 (TP-316/SA-508) 을 축대칭 2차원 탄성 모델로 해석 
- OLD: 노즐 불연속부 (SCL) 두께방향의 응력 선형화를 통해 Membrane , Bending, Peak 응력 성분 산출 
  NEW: 응력 분류선 (SCL) 을 따라 응력을 선형화하여 Membrane, Bending, Peak 성분으로 분리 
- OLD: 1차 응력 한계 기준 및 실린더 형상계수를 적용한 노즐의 강도설계 평가 
  NEW: 1차 응력 허용 기준에 원통 단면 형상계수를 반영하여 노즐 강도 적합성 판정 
## slide 7
- OLD: 노즐 하단 전체에 축방향 변위 구속 (U2=0)
  NEW: 노즐 하단 끝면: 축방향 변위 고정 (U2=0)
- OLD: Axial coupling : 파이프 상단 끝면 절점이 축방향 (U2) 으로 동일변위 거동 하도록 Kinematic Coupling 구속 
  NEW: Axial coupling : 배관 상단 단면을 기준점(RP)에 결합하여 단면이 평면을 유지하며 축방향 (U2) 으로 함께 이동하도록 Kinematic Coupling 적용 
- OLD: Pressure : 노즐 및 파이프 내벽 전체에 일정한 내압 P=11.032MPa 
  NEW: Pressure : 내압을 받는 내면 전체에 균일 압력 P=11.032MPa 
- OLD: 노즐 및 파이프 내벽 전체에 
  NEW: 내면 전체에 균일 압력 
- OLD: 일정한 내압 인가
  NEW: P = 11.032 MPa
- OLD: 노즐 하단 전체에 축방향 
  NEW: 노즐 하단 끝면 축방향 
- OLD: 변위 구속 적용 (U2=0)
  NEW: 변위 고정 (U2=0)
- OLD: 파이프 상단 끝면 절점들이 
  NEW: 배관 상단 단면을 RP에 결합 
- OLD: 축방향으로 동일변위 구동 하도록
  NEW: 단면이 평면을 유지하며 축방향 이동
- OLD: Kinematic Coupling 구속  
  NEW: Kinematic Coupling (U2) 
## slide 9
- OLD: 구성 : Quad (사각) 요소 기반 격자 사용 
  NEW: 형상 : Quad (사각) 요소만으로 이루어진 구조격자 
- OLD: 국부부 분할 : 응력 집중이 발생하는 필렛 및 응력 선형화 평가 경로 (SCL) 두께 방향을 분할하여 해석에 정확도를 더함 
  NEW: 국부 조밀화 : 응력 구배가 큰 필렛 주변과 평가 경로 (SCL) 두께 방향에 요소를 촘촘히 배치 
- OLD: 노드 갯수 : 15,833
  NEW: 노드 수 : 15,833
- OLD: Quad 요소 기반 정렬 
  NEW: Quad 구조격자 
## slide 10
- OLD: Patch & Stress linearization 기능 (응력 선형화)
  NEW: Path & Stress linearization 절차 (응력 선형화)
- OLD: Path 기능으로 SCL 생성 
  NEW: Path : 내벽 노드와 외벽 노드를 이어 SCL 정의 
- OLD: Stress linearization 기능으로 Path(SCL) 선택 후 데이터 추출  
  NEW: Stress linearization : Path(SCL) 를 40구간으로 나누어 막·굽힘·피크 성분 산출 
- OLD: SCL 데이터 추출 부분 
  NEW: SCL (내벽 → 외벽) 
- OLD: Stress linearization Path 선택 후 데이터 추출
  NEW: Stress linearization 설정 (SCL 경로, 40구간)
## slide 11
- OLD: 보수적인 구조 건전성 평가를 위해 전단응력 기반의 Tresca 응력을 평가 지표로 채택함
  NEW: ASME Sec. III의 응력강도(최대 전단응력의 2배) 정의에 따라 Tresca 응력으로 평가함
- OLD: 막응력 (Pm, PL ) 보수적 평가 기준 적용함
  NEW: 막응력 (Pm, PL ) 분류와 허용치 선정
- OLD: Stress linearization 은 경로 평균값인 총 막응력 () 단일값으로 출력됨 
  NEW: SCL은 필렛 시작부(구조 불연속부)에 위치하므로 선형화한 막응력 () 은 국부 막응력 성격을 가짐 
- OLD: 일반 막응력과 국부 막응력을 수학적으로 분리가 불가함 
  NEW: 국부 막응력 허용치(1.5배)보다 엄격한 일반 막응력 허용치를 보수적으로 적용 
- OLD: 두개의 기준 중 더 보수적 허용치인 을 적용하며 으로 통합하여 평가함 
  NEW: 허용치로 을 사용하여 을 만족하는지 확인함 
- OLD: Primary Membrain
  NEW: Primary Membrane
