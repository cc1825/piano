# 피아노 첫걸음 · Day 1~14

완전 초보 아이를 위한 첫 피아노 학습 웹 앱. 소리를 듣고, 건반을 찾고, 오선에 음표를 그려 마지막 날에는 나만의 악보를 만들어 저장합니다.

- 라이브: https://cc1825.github.io/piano/
- 외부 라이브러리·음원 없이 Web Audio API로 피아노 소리를 합성합니다.
- 앱은 마이크나 MIDI로 실제 피아노 연주를 인식하지 않습니다. 진짜 피아노에서 해 본 뒤 아이가 "해봤어요"를 누르는 방식입니다.

## 화면

| 탭 | 내용 |
| --- | --- |
| 홈 | 1주차·2주차 전환, 전체/주차별 진행률, 오늘의 수업, 그 주의 7일 여정, 모은 배지 |
| 오늘의 수업 | Day 1~14 × 7단계 (소개 → 듣기/관찰 → 개념 → 실제 피아노 → 이해 확인 → 응용/창작 → 정리) |
| 건반 탐색 | 음 이름(도레미/영문/숨김), 검은 건반 2·3개 그룹 강조, 옥타브 이동, 음 높이 시각화, 건반 찾기 놀이 |
| 학습 기록 | 완료한 수업, 배운 개념, 직접 해 본 활동, 저장한 곡·리듬·오선 악보 다시 듣기, 마무리 소감, 주차별 진행 |

## 주차

- **1주차 (Day 1~7)** 피아노와 인사하기 — 높낮이, 검은 건반 그룹, 음이름, 박자, 손모양, 멜로디, 첫 작곡.
- **2주차 (Day 8~14)** 도와 오선의 비밀 — 도 찾기, 음의 계단, 같음/다름, 음의 간격, 오선과 음표, 악보↔건반 연결, 첫 오선 악보.

2주차는 `allowSkip`이라 이해 확인을 틀리거나 건너뛰어도 다음 단계·수업으로 갈 수 있습니다(버튼이 "건너뛰고 다음"으로 바뀝니다).

## 구조

```
index.html
css/style.css
js/
  app.js            앱 셸·탭 이동·주차 상태·오디오 잠금 해제
  audio.js          Web Audio 피아노 합성(배음·ADSR·해머 노이즈·리버브)
  keyboard.js       반응형 피아노 건반 컴포넌트(흰 건반 36~42px)
  staff.js          오선(5선)·높은음자리표·음표 SVG 컴포넌트 + 기록용 미리보기
  store.js          localStorage 진행 기록(주차 추가에 안전한 id 기반)
  activities.js     7단계 활동 렌더러 (건반·오선·작곡 계열 포함)
  curriculum/
    week1.js        Day 1~7 커리큘럼 데이터
    week2.js        Day 8~14 커리큘럼 데이터
    index.js        코스 조립(주차 넘김 이동 포함)
  screens/          home · lesson · explore · record
```

### 오선 컴포넌트 (`js/staff.js`)

- 5선, 높은음자리표, 가운데 도(C4) 덧줄부터 위 칸까지 음악 이론에 맞는 위치(`midiToStep`/`stepToMidi`).
- 줄·칸을 터치하면 그 자리의 음표가 생기고 Web Audio로 즉시 소리가 나며 연결된 건반이 함께 빛납니다.
- `createStaff({ notes, lo, hi, interactive, labels, maxNotes, onNote, onChange })` / `staffPreview(midis)`.

### 콘텐츠 확장

`week2.js`의 `week2.days`와 같은 모양으로 주차를 만들어 `js/curriculum/index.js`의
`COURSE.weeks`에 추가하면 됩니다. 진행 기록은 `w2-d8` 같은 주차·일 id로 저장되므로
기존 기록과 저장곡은 그대로 유지됩니다.

## 건반 크기

화면 폭에 따라 1~3옥타브를 보여 주고, 흰 건반 폭은 36~42px로 제한합니다
(아이 손이 실제 피아노보다 넓은 건반을 치지 않도록). 건반 높이는 터치하기 편하게
모바일 212px, 태블릿 가로 200px입니다.

## 검증

`test/w2-full.py` (Playwright) — 원시 `<svg>` 텍스트 0건, 홈 '만 8세' 문구 0건,
1주차 기록 주입 후 보존, Day 8~14 전 단계 순회, Day 12·13·14 오선 배치·재생·저장,
1024×768 / 1280×800 / 390×844 레이아웃·건반 폭·콘솔 오류를 확인합니다.

```
LD_LIBRARY_PATH=/workspace/.local/chromelibs/usr/lib/x86_64-linux-gnu:/workspace/.local/chromelibs/lib/x86_64-linux-gnu \
python3 test/w2-full.py
```
