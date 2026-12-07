# -*- coding: utf-8 -*-
"""Final wording (Claude proposal + Codex review merged). Replace <a:t> run texts of matched paragraphs only;
OMML and formatting untouched. Usage: python final_apply.py src.pptx dst.pptx"""
import zipfile, re, sys, os
sys.stdout.reconfigure(encoding='utf-8')
E = {
 3: [
  ([' 압력용기 노즐과 같은 구조적인 불연속부위는 두께방향으로 응력분포가 비선형 거동을 보임 '],
   [' 노즐 형상 변화부에서는 두께 방향 응력 분포가 직선이 아닌 곡선 형태로 나타남 ']),
  (['탄성해석 결과만으로 구조건전성 평가가 어려움 '],
   ['탄성해석의 국부 최대응력을 허용응력과 직접 비교하는 것만으로는 판정 근거가 부족함 ']),
  (['노즐 형상 ', '(TP-316/SA-508) ', '에 대한 ', '축대칭', ' 탄성 유한요소 해석 수행 '],
   ['이종재 노즐', '(TP-316/SA-508)', '을 ', '축대칭', ' 2차원 탄성 모델로 해석 ']),
  (['노즐 불연속부 ', '(SCL) ', '두께방향의 응력 선형화를 통해 ', 'Membrane , Bending, Peak ', '응력 성분 산출 '],
   ['평가 경로', '(SCL)', '에서 계산한 응력을 ', 'Membrane, Bending, Peak ', '성분으로 정리 ']),
  (['1', '차 응력 한계 기준 및 실린더 형상계수를 적용한 노즐의 강도설계 평가 '],
   ['1', '차 응력 허용 기준으로 노즐 강도를 판정하고, 막+굽힘 허용치에는 원통 단면 형상계수 반영 ']),
 ],
 7: [
  (['노즐 하단 전체에 ', '축방향', ' 변위 구속 ', '(U2=0)'],
   ['노즐 하단 끝면: ', '축방향', ' 변위 고정 ', '(U2=0)']),
  (['Axial coupling : ', '파이프 상단 끝면 절점이 ', '축방향', ' ', '(U2) ', '으로 동일변위 거동 하도록 ', 'Kinematic Coupling ', '구속 '],
   ['Axial coupling : ', '상단 끝면 절점의 ', '축방향', ' 변위', '(U2)', '를 기준점(RP)의 U2와 같게 묶는 ', 'Kinematic Coupling ', '적용 ']),
  (['Pressure', ' ', ':', ' 노즐 및 파이프 내벽 전체에 일정한 내압 ', 'P=11.032MPa '],
   ['Pressure', ' ', ':', ' 내압을 받는 내면 전체에 균일 압력 ', 'P = 11.032 MPa ']),
  (['노즐 및 파이프 내벽 전체에 '], ['내면 전체에 균일 압력 ']),
  (['일정한 내압 인가'], ['P = 11.032 MPa']),
  (['노즐 하단 전체에 ', '축방향', ' '], ['노즐 하단 끝면 ', '축방향', ' ']),
  (['변위 구속 적용 ', '(U2=0)'], ['변위 고정 ', '(U2=0)']),
  (['파이프 상단 끝면 절점들이 '], ['상단 끝면과 RP의 U2를 결합 ']),
  (['축방향으로 동일변위 구동 하도록'], ['반경방향 변위는 구속하지 않음']),
  (['Kinematic Coupling ', '구속  '], ['Kinematic Coupling ', '(U2) ']),
 ],
 9: [
  (['구성 ', ': Quad (', '사각', ') ', '요소 기반 격자 사용 '],
   ['격자 ', ': Quad (', '사각', ') ', '요소로 구성 ']),
  (['국부부', ' 분할 ', ': ', '응력 집중이 발생하는 ', '필렛', ' 및 응력 선형화 평가 경로 ', '(SCL) ', '두께 방향을 분할하여 해석에 정확도를 더함 '],
   ['요소', ' 배치 ', ': ', '응력 구배가 큰 ', '필렛', ' 주변과 평가 경로', '(SCL)', ' 두께 방향은 요소를 더 잘게 나눔 ']),
  (['노드 ', '갯수', ' ', ': 15,833'], ['노드 ', '수', ' ', ': 15,833']),
  (['Quad ', '요소 기반 정렬 '], ['Quad ', '요소로 구성 ']),
 ],
 10: [
  (['Patch & Stress linearization ', '기능 ', '(', '응력 선형화', ')'],
   ['Path & Stress linearization ', '절차 ', '(', '응력 선형화', ')']),
  (['Path ', '기능으로 ', 'SCL ', '생성 '],
   ['Path ', ': 내벽 노드와 외벽 노드를 이어 ', 'SCL ', '정의 ']),
  (['Stress linearization ', '기능으로 ', 'Path(SCL)', ' 선택 후 데이터 추출  '],
   ['Stress linearization ', ': ', 'Path(SCL)', '을 40구간으로 나누어 막·굽힘·피크 성분 산출 ']),
  (['SCL ', '데이터 추출 부분 '], ['SCL ', '(내벽 → 외벽) ']),
  (['Stress linearization ', 'Path ', '선택 후 데이터 추출'], ['Stress linearization ', '설정 ', '(SCL 경로, 40구간)']),
 ],
 11: [
  (['보수적인 구조 건전성 평가를 위해 전단응력 기반의 ', 'Tresca ', '응력을 평가 지표로 채택함'],
   ['ASME Sec. III Div.1 NB의 응력강도 정의에 따라 ', 'Tresca ', '응력(최대−최소 주응력)으로 평가함']),
  (['막응력', ' ', '(', 'P', 'm', ',', ' ', 'P', 'L', ' ', ') ', '보수적 평가 기준 적용함'],
   ['막응력', ' ', '(', 'P', 'm', ',', ' ', 'P', 'L', ' ', ') ', '분류와 허용치']),
  # OMML (P_m,total) between '(' and ') ' is kept
  (['Stress linearization ', '은 경로 평균값인 총 ', '막응력', ' ', '(', ') ', '단일값으로', ' 출력됨 '],
   ['SCL은 형상 불연속부에 있어 ', '선형화한 ', '막응력', ' ', '(', ') ', '은', ' 일반 또는 국부 막응력으로 분류될 수 있음 ']),
  (['일반 막응력과 국부 막응력을 수학적으로 분리가 불가함 '],
   ['국부 한계는 일반 한계의 1.5배 → 엄격한 일반 한계로 비교하면 분류와 무관 ']),
  # OMML S_m after run 1, (P_m,total <= S_m) after run 2 are kept
  (['두개의 기준 중 더 보수적 허용치인 ', '을 적용하며 ', '으로 통합하여 평가함 '],
   ['비교 기준으로 ', '을 적용, ', ' 이면 두 분류 모두 만족 ']),
  (['Primary', ' ', 'Membrain'], ['Primary', ' ', 'Membrane']),
 ],
}

def esc(t): return t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]
    assert os.path.exists(src)
    z = zipfile.ZipFile(src); out = {}
    for n, edits in E.items():
        name = f'ppt/slides/slide{n}.xml'; x = z.read(name).decode('utf-8')
        for old, new in edits:
            assert len(old) == len(new), (n, old)
            hits = [m for m in re.finditer(r'<a:p>.*?</a:p>', x, re.S)
                    if re.findall(r'<a:t>([^<]*)</a:t>', m.group(0)) == [esc(o) for o in old]]
            assert 1 <= len(hits) <= 2, (n, old[0], len(hits))   # 2 = mc:Choice + mc:Fallback copy
            for m in reversed(hits):
                it = iter(new)
                p = re.sub(r'<a:t>[^<]*</a:t>', lambda _: f'<a:t>{esc(next(it))}</a:t>', m.group(0))
                x = x[:m.start()] + p + x[m.end():]
            print(n, len(hits), ''.join(new)[:40])
        import xml.dom.minidom; xml.dom.minidom.parseString(x.encode('utf-8'))
        out[name] = x.encode('utf-8')
    with zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED) as w:
        for i in z.infolist(): w.writestr(i, out.get(i.filename) or z.read(i.filename))
    print('written', dst)
