/**
 * 마음탐험대 다국어 번역 데이터
 * CORS 문제 해결을 위해 JavaScript 객체로 구성
 */

window.TranslationData = {
  ko: {
    "common": {
      "confirm": "확인",
      "cancel": "취소",
      "pageMessage": "이 페이지에는",
      "pleaseWait": "잠시만 기다려주세요",
      "countUnit": "개",
      "items": "항목"
    },
    "app": {
      "title": "마음탐험대",
      "subtitle": "AI 디지털 마음성장지도"
    },
    "login": {
      "student": "학생",
      "teacher": "선생님",
      "studentLogin": "학생 로그인",
      "school": "학교",
      "schoolPlaceholder": "학교 이름을 써주세요 (예: 탐험초)",
      "grade": "학년",
      "class": "반",
      "classPlaceholder": "반을 입력하세요 (예: 1)",
      "number": "번호",
      "password": "비밀번호",
      "login": "로그인",
      "selectGrade": "선택",
      "selectNumber": "선택",
      "grade3": "3학년",
      "grade4": "4학년", 
      "grade5": "5학년",
      "grade6": "6학년",
      "numberSuffix": "번",
      "downloadManual": "학생용 설명서"
    },
    "dashboard": {
      "greeting": "안녕하세요, {name}님!",
      "studentInfo": "{grade}학년 {class}반 {number}번",
      "currentDate": "{year}년 {month}월 {day}일 {dayOfWeek}요일",
      "myRecords": "내 기록 보기",
      "logout": "로그아웃",
      "logoutConfirm": "정말 로그아웃하시겠습니까?",
      "logoutSuccess": "로그아웃되었습니다.",
      "logoutError": "로그아웃 중 오류가 발생했습니다."
    },
    "profile": {
      "title": "나의 마음탐험 기록",
      "backButton": "돌아가기",
      "tabs": {
        "emotionHistory": "감정 기록",
        "testHistory": "검사 기록",
        "badges": "나의 배지",
        "settings": "설정"
      },
      "emotionHistory": {
        "title": "감정 기록",
        "chartTitle": "나의 감정변화",
        "flowChart": {
          "title": "내 감정의 흐름",
          "positiveEmotions": {
            "grade34": "긍정적 감정 (행복해, 편안해, 기대돼)",
            "grade56": "긍정적 감정 (행복해, 편안해, 기대돼, 뿌듯해)"
          },
          "negativeEmotions": {
            "grade34": "부정적 감정 (슬퍼, 화가 나, 걱정돼)",
            "grade56": "부정적 감정 (슬퍼, 화가 나, 걱정돼, 외로워)"
          },
          "neutralEmotions": {
            "grade34": "중립적 감정 (지루해, 궁금해, 피곤해)",
            "grade56": "중립적 감정 (지루해, 궁금해, 피곤해, 고민돼)"
          }
        },
        "calendar": {
          "title": "나의 감정 캘린더",
          "recordStats": "평일 기준 {totalDays}일 중 {recordedDays}일 기록 완료! ({percentage}%)",
          "streakMessage": "{days}일 연속 기록 중!",
          "streakGoal": "{currentStreak}일부터 더 기록하면 {targetStreak}일 연속 기록 배지를 받을 수 있어요!",
          "streakBadge": "평일 기준 {days}일 연속 기록 중!",
          "streakGoalMessage": "{daysToGo}일만 더 기록하면 5일 연속 기록 배지를 받을 수 있어요!",
          "monthGoalMessage": "{daysToGo}일만 더 기록하면 한 달 완성 배지를 받을 수 있어요!",
          "streakBadgeGoal": "{daysLeft}일만 더 기록하면 5일 연속 기록 배지를 받을 수 있어요!",
          "legend": {
            "recorded": "감정 기록 있음",
            "today": "오늘",
            "weekend": "주말"
          },
          "weekdays": ["일", "월", "화", "수", "목", "금", "토"],
          "congratsMessage": "멋져요! 5일 이상 연속으로 감정을 기록했어요!",
          "emptyMessage": {
            "title": "아직 기록된 감정이 없어요!",
            "subtitle": "감정을 기록하면 달력에 예쁜 스티커가 붙여져요!",
            "button": "감정 기록하러 가기"
          },
          "emptyStickers": {
            "description": "아직 감정 기록이 없어요! 주말을 제외하고 매일 감정을 기록하면 스티커와 뱃지를 모을 수 있어요.",
            "button": "오늘의 감정 기록하기"
          },
          "badges": {
            "tenDays": "10일 기록 달성!",
            "twentyDays": "20일 기록 달성!"
          },
          "monthComplete": "축하해요! 한 달 동안 평일 기준 모든 날에 감정을 기록했어요!"
        },
        "summary": {
                          "title": "나의 감정 모아보기 (최근 1개월)",
          "topEmotion": "내가 가장 많이 느낀 감정은",
          "emotionTypes": "내 감정의 종류",
          "positiveEmotions": "기분 좋은 감정",
          "negativeEmotions": "기분 안 좋은 감정", 
          "neutralEmotions": "중간 감정",
          "emotionBreakdown": "어떤 감정을 얼마나 느꼈나요?",
          "dayCount": "{count}일",
          "percentage": "{percentage}%",
          "totalDays": "총 {total}일 중 {count}일"
        },
        "diary": {
                          "title": "나의 감정 일기장 (최근 1개월)",
          "timeLabels": {
            "today": "오늘",
            "yesterday": "어젯",
            "daysBefore": "{days}일 전",
            "weeksBefore": "{weeks}주 전",
            "monthsBefore": "{months}개월 전"
          },
          "intensityLabels": {
            "veryWeak": "매우 약함",
            "weak": "약함",
            "normal": "보통", 
            "strong": "강함",
            "veryStrong": "매우 강함"
          }
        },
        "emotions": {
          "행복해": "행복해",
          "편안해": "편안해",
          "기대돼": "기대돼",
          "뿌듯해": "뿌듯해",
          "지루해": "지루해",
          "궁금해": "궁금해",
          "피곤해": "피곤해", 
          "고민돼": "고민돼",
          "슬퍼": "슬퍼",
          "화가 나": "화가 나",
          "걱정돼": "걱정돼",
          "외로워": "외로워"
        },
        "statsTitle": "감정 통계",
                        "aiAnalysisTitle": "AI 감정 분석 (최근 1개월)",
        "aiAnalysisLoading": "AI가 감정을 분석하고 있어요...",
        "noRecords": {
          "title": "감정 기록이 비어있어요",
          "subtitle": "아직 기록된 감정이 없어요!",
          "todayQuestion": "오늘의 기분은 어떤가요?",
          "recordAdvice": "첫 번째 감정을 기록해보세요!",
          "button": "첫 감정 기록하기"
        },
        "features": {
          "stats": "감정 통계",
          "calendar": "감정 달력",
          "aiAnalysis": "AI 분석"
        },
        "intensity": "강도",
        "monthlyNoRecords": {
                          "title": "최근 1개월간 감정 기록이 없어요!",
          "subtitle": "오늘의 감정을 기록해보세요.",
          "button": "감정 기록하기"
        },
        "loadingError": "감정 기록을 불러오는 중 오류가 발생했습니다.",
        "loadingText": "감정 기록을 불러오는 중...",
        "statsMessage": "오늘의 감정을 기록하면 여기에 멋진 통계가 나타날 거예요!"
      },
      "testHistory": {
        "title": "검사 기록",
        "sct": {
          "title": "SCT 검사 기록",
          "subtitle": "생각 탐험수첩",
          "loading": "생각 탐험수첩 검사 기록을 불러오는 중...",
          "noRecords": "아직 완료한 생각 탐험수첩 검사가 없어요",
          "testTitle": "생각 탐험수첩 검사",
          "loadingError": "생각 탐험수첩 검사 기록을 불러오는 중 오류가 발생했습니다.",
          "description": "문장을 완성하며 내 생각을 표현하는 검사예요!",
          "resultDescription": "문장을 완성하며 내 생각을 표현한 기록이에요.",
          "summaryTitle": "생각 탐험수첩"
        },
        "myTestRecords": "나의 검사 기록",
        "testCompleted": "검사 완료!",
        "viewResults": "결과 보기",
        "count": "총 {count}개",
        "htp": {
          "title": "HTP 검사 기록",
          "subtitle": "마음 그림여행",
          "loading": "마음 그림여행 검사 기록을 불러오는 중...",
          "noRecords": "아직 완료한 마음 그림여행 검사가 없어요",
          "testTitle": "마음 그림여행 검사",
          "loadingError": "마음 그림여행 검사 기록을 불러오는 중 오류가 발생했습니다.",
          "description": "집, 나무, 사람을 그려서 내 마음을 표현해요!",
          "resultDescription": "집, 나무, 사람 그림을 통해 내 마음을 표현한 기록이에요.",
          "summaryTitle": "마음 그림여행"
        },
        "pitr": {
          "title": "비 내리는 날 내 마음 탐험 기록",
          "subtitle": "비 내리는 날 내 마음 탐험",
          "loading": "비 내리는 날 내 마음 탐험 기록을 불러오는 중...",
          "noRecords": "아직 완료한 비 내리는 날 내 마음 탐험 검사가 없어요",
          "testTitle": "비 내리는 날 내 마음 탐험 검사",
          "loadingError": "비 내리는 날 내 마음 탐험 기록을 불러오는 중 오류가 발생했습니다.",
          "description": "비 오는 장면 속 사람을 그리며 내 마음의 힘을 살펴봐요.",
          "resultDescription": "비 오는 장면 속 사람 그림과 이야기로 마음의 날씨를 살펴본 기록이에요.",
          "summaryTitle": "비 내리는 날 내 마음 탐험"
        },
        "personality": {
          "title": "성격돋보기 검사 기록",
          "subtitle": "성격돋보기",
          "loading": "성격돋보기 검사 기록을 불러오는 중...",
          "noResults": "아직 성격돋보기 검사를 완료하지 않았어요.",
          "noRecords": "아직 완료한 성격돋보기 검사가 없어요",
          "encourage": "대시보드에서 성격돋보기를 시작해보세요!",
          "testTitle": "성격돋보기 검사",
          "loadingError": "성격돋보기 검사 기록을 불러오는 중 오류가 발생했습니다.",
          "description": "나만의 독특한 성격과 특성을 재미있게 탐험해요!",
          "resultDescription": "60개 문항으로 나의 성격 특성을 탐험한 기록이에요.",
          "summaryTitle": "성격돋보기"
        },
        "relationship": {
          "title": "교우관계지도 검사",
          "subtitle": "교우관계지도",
          "loading": "교우관계지도 검사 기록을 불러오는 중...",
          "noRecords": "아직 완료한 교우관계지도 검사가 없어요",
          "testTitle": "교우관계지도 검사",
          "loadingError": "교우관계지도 검사 기록을 불러오는 중 오류가 발생했습니다.",
          "description": "친구들과의 관계를 알아보는 검사예요!",
          "resultDescription": "친구들과의 관계를 알아본 기록이에요.",
          "summaryTitle": "교우관계지도",
          "testName": "교우관계지도 검사",
          "sectionDescription": "친구들과의 관계를 알아보는 특별한 시간이에요.",
          "reanalysis": {
            "confirmMessage": "🔄 결과를 다시 분석하시겠습니까?\n\n새로운 분석 결과로 업데이트됩니다.",
            "analyzing": "교우관계지도 재분석 중...",
            "success": "✅ 재분석이 완료되었습니다!\n새로운 결과를 확인해보세요.",
            "error": "❌ 재분석 중 오류가 발생했습니다.\n잠시 후 다시 시도해주세요."
          }
        },
        "common": {
          "myTestRecords": "나의 검사 기록",
          "testCompleted": "검사 완료!",
          "completed": "완료",
          "peopleUnit": "명",
          "viewResults": "결과 보기",
          "itemsCount": "개",
          "classParticipation": "우리 반 참여 현황",
          "allCompleted": "우리 반 모든 친구들이 완료했어요!",
          "participationRate": "우리 반 {completed}명/{total}명 ({percent}%) 완료",
          "waitingForFriends": "친구들이 참여할 때까지 기다려주세요",
          "dateFormat": {
            "year": "년",
            "month": "월",
            "day": "일"
          }
        }
      },
      "badges": {
        "title": "🏅 나의 배지 컬렉션",
        "loading": "배지 정보를 불러오는 중...",
        "earned": "획득한 배지",
        "notEarned": "다음 목표",
        "progressText": "{earnedCount}개 획득 / {totalCount}개 전체",
        "noBadges": {
          "title": "아직 획득한 배지가 없어요!",
          "subtitle": "감정을 기록하면 첫 번째 배지를 받을 수 있어요.",
          "button": "감정 기록하기"
        },
        "earnedDate": "획득: {date}",
        "today": "오늘",
        "newBadge": "NEW!",
        "retryButton": "다시 시도",
        "badgeList": {
          "first-step": { "name": "첫 걸음 배지", "description": "첫 감정 기록 완료!", "hint": "감정을 한 번 기록하면 획득!" },
          "consecutive-3-days": { "name": "3일 연속 배지", "description": "평일 3일 연속 기록!", "hint": "평일 기준 3일 연속 기록하면 획득!" },
          "consecutive-5-days": { "name": "5일 연속 배지", "description": "평일 5일 연속 기록!", "hint": "평일 기준 5일 연속 기록하면 획득!" },
          "consecutive-10-days": { "name": "10일 연속 배지", "description": "평일 10일 연속 기록!", "hint": "평일 기준 10일 연속 기록하면 획득!" },
          "total-10-days": { "name": "10일 달성 배지", "description": "총 10일 기록 완료!", "hint": "총 10일 기록하면 획득!" },
          "total-20-days": { "name": "20일 달성 배지", "description": "총 20일 기록 완료!", "hint": "총 20일 기록하면 획득!" },
          "total-40-days": { "name": "40일 달성 배지", "description": "총 40일 기록 완료!", "hint": "총 40일 기록하면 획득!" },
          "total-60-days": { "name": "60일 달성 배지", "description": "총 60일 기록 완료!", "hint": "총 60일 기록하면 획득!" },
          "total-80-days": { "name": "80일 달성 배지", "description": "총 80일 기록 완료!", "hint": "총 80일 기록하면 획득!" },
          "total-100-days": { "name": "100일 달성 배지", "description": "총 100일 기록 완료!", "hint": "총 100일 기록하면 획득!" },
          "total-150-days": { "name": "150일 달성 배지", "description": "총 150일 기록 완료!", "hint": "총 150일 기록하면 획득!" },
          "emotion-diversity": { "name": "감정 다양성 배지", "description": "9가지 감정 모두 기록!", "hint": "9가지 감정을 모두 기록하면 획득!" },
          "emotion-explorer": { "name": "감정 탐험가 배지", "description": "6가지 이상 감정 기록!", "hint": "6가지 이상 감정을 기록하면 획득!" },
          "happy-master": { "name": "행복 마스터 배지", "description": "행복해를 15번 기록!", "hint": "행복해 감정을 15번 기록하면 획득!" },
          "calm-master": { "name": "평온함의 달인 배지", "description": "편안해를 10번 기록!", "hint": "편안해 감정을 10번 기록하면 획득!" },
          "excited-expert": { "name": "기대감 전문가 배지", "description": "기대돼를 10번 기록!", "hint": "기대돼 감정을 10번 기록하면 획득!" },
          "boredom-overcome": { "name": "지루함 극복 배지", "description": "지루해를 5번 기록!", "hint": "지루해 감정을 5번 기록하면 획득!" },
          "curiosity-finder": { "name": "호기심 발견 배지", "description": "궁금해를 8번 기록!", "hint": "궁금해 감정을 8번 기록하면 획득!" },
          "rest-needed": { "name": "휴식 필요 배지", "description": "피곤해를 5번 기록!", "hint": "피곤해 감정을 5번 기록하면 획득!" },
          "sadness-understanding": { "name": "슬픔 이해하기 배지", "description": "슬퍼를 5번 기록!", "hint": "슬퍼 감정을 5번 기록하면 획득!" },
          "anger-control": { "name": "화 다스리기 배지", "description": "화가 나를 5번 기록!", "hint": "화가 나 감정을 5번 기록하면 획득!" },
          "worry-release": { "name": "걱정 털어내기 배지", "description": "걱정돼를 5번 기록!", "hint": "걱정돼 감정을 5번 기록하면 획득!" },
          "emotion-controller": { "name": "감정 조절사 배지", "description": "부정→긍정 감정 변화!", "hint": "부정적 감정 후 긍정적 감정을 기록하면 획득!" },
          "mood-changer": { "name": "기분 전환 배지", "description": "같은 날 감정 변화!", "hint": "같은 날 감정을 긍정적으로 바꿔 기록하면 획득!" },
          "monthly-completion": { "name": "한 달 완성 배지", "description": "한 달 모든 평일 기록!", "hint": "한 달 동안 모든 평일에 기록하면 획득!" }
        }
      },
      "settings": {
        "title": "설정",
        "theme": {
          "title": "내 화면 꾸미기",
          "colorLabel": "색상 테마 선택",
          "avatarLabel": "내 캐릭터 선택",
          "saveButton": "내 테마 저장하기",
          "colors": {
            "mint": "민트색",
            "blue": "파란색",
            "purple": "보라색",
            "orange": "주황색",
            "pink": "핑크색",
            "green": "초록색",
            "red": "빨간색"
          }
        },
        "password": {
          "title": "비밀번호 변경",
          "currentPassword": "현재 비밀번호",
          "currentPasswordPlaceholder": "현재 사용 중인 비밀번호",
          "newPassword": "새 비밀번호",
          "newPasswordPlaceholder": "새로운 비밀번호",
          "confirmPassword": "새 비밀번호 확인",
          "confirmPasswordPlaceholder": "새 비밀번호 한번 더 입력",
          "changeButton": "비밀번호 변경하기"
        },
        "userInfo": {
          "title": "내 정보 보기",
          "school": "학교",
          "gradeClass": "학년/반",
          "name": "이름",
          "editButton": "수정",
          "saveButton": "저장",
          "cancelButton": "취소",
          "activityTitle": "내 마음탐험 현황",
          "emotionCount": "감정 기록",
          "testCount": "검사 완료",
          "postCount": "고민 나누기",
          "htpTitle": "마음 그림여행",
          "sctTitle": "생각 탐험수첩",
          "personalityTitle": "성격돋보기",
          "friendshipTitle": "교우관계지도",
          "gradeText": "학년",
          "classText": "반"
        },
        "appInfo": {
          "title": "앱 정보",
          "appName": "앱 이름",
          "version": "버전",
          "developer": "개발",
          "appNameValue": "마음탐험대",
          "versionValue": "1.0.0",
          "developerValue": "마음탐험대 개발팀"
        }
      }
    },
    "modules": {
      "emotion": {
        "title": "감정 나침반",
        "description": "오늘의 기분을 기록해봐요"
      },
      "emotionLearning": {
        "title": "감정 학습하기",
        "description": "감정 단어를 배워봐요"
      },
      "sct": {
        "title": "생각 탐험수첩",
        "description": "문장완성검사로 내 마음 탐험하기"
      },
      "htp": {
        "title": "마음 그림여행",
        "description": "그림으로 내 마음 표현하기",
        "intro": {
          "title": "🎨 마음 그림여행 탐험에 오신 것을 환영합니다!",
          "description1": "이 탐험은 집, 나무, 사람 그림을 그리면서 너의 마음을 발견하는 특별한 여행이에요!",
          "description2": "그림 실력은 전혀 중요하지 않아! 마음으로 그리면 돼!",
          "stepHouse": "집 탐험",
          "stepTree": "나무 탐험", 
          "stepPerson": "사람 탐험",
          "explorerMessage": "탐험가가 되어 세 가지 특별한 그림을 완성하고, 각각에 대한 질문에 답해보자!",
          "startButton": "탐험 시작하기"
        },
        "drawing": {
          "titles": {
            "house": "🏠 첫 번째 탐험: 집 그리기",
            "tree": "🌳 두 번째 탐험: 나무 그리기",
            "person": "👤 세 번째 탐험: 사람 그리기"
          },
          "instructions": {
            "house": "{studentName} 마음탐험대원! 집을 그려보자!",
            "tree": "이번엔 나무를 그려보자!",
            "person": "마지막으로 사람을 그려보자!"
          },
          "subtexts": {
            "house": "어떤 집이든 상관없어! 자유롭게 그려봐!",
            "tree": "어떤 나무든 좋아! 자유롭게 그려봐!",
            "person": "어떤 사람이든 좋으니까 정성껏 그려봐!"
          },
          "guides": {
            "house": "🎨 그림 실력은 중요하지 않아! 마음으로 그리면 돼!",
            "tree": "🌿 네 마음에 떠오르는 나무를 그려보는 거야!",
            "person": "✨ 실제 사람처럼 자세히 그려보는 거야!"
          },
          "options": {
            "drawDirectly": "🎨 직접 그리기",
            "uploadDrawing": "📤 그림 업로드"
          },
          "tools": {
            "pen": "펜",
            "eraser": "지우개",
            "clear": "전체 지우기",
            "thickness": "굵기"
          },
                  "upload": {
          "dragText": "🖼️ 그림 파일을 여기에 드래그하거나",
          "selectFile": "📁 파일 선택",
          "success": "🎨 이미지가 성공적으로 업로드되었어요!",
          "errorInvalidFile": "🖼️ 이미지 파일만 업로드할 수 있어요! (jpg, png, gif 등)",
          "errorFileSize": "🖼️ 파일 크기가 너무 커요! 10MB 이하의 이미지를 선택해주세요.",
          "errorSelectFile": "🖼️ 파일을 선택해주세요!",
          "errorLoadImage": "이미지를 불러올 수 없습니다. 다른 이미지를 시도해주세요.",
          "errorReadFile": "파일을 읽을 수 없습니다. 다시 시도해주세요."
        },
          "navigation": {
            "previous": "⬅️ 이전으로",
            "complete": "✅ 탐험 완료! 다음 단계로",
            "backToDashboard": "대시보드로 돌아가기"
          },
          "timeEstimate": "⏱️ 예상 소요시간: 5-10분",
          "progress": {
            "label": "탐험 진행률: ",
            "preparing": "준비중",
            "stages": {
              "1": "집 그리기",
              "2": "집 질문답변", 
              "3": "나무 그리기",
              "4": "나무 질문답변",
              "5": "사람 그리기", 
              "6": "사람 질문답변"
            },
            "stageText": "단계"
          }
        },
        "instructions": {
          "house": {
            "title": "🏠 첫 번째 탐험: 집 그리기",
            "instruction": "{studentName} 마음탐험대원! 집을 그려보자!",
            "subtext": "어떤 집이든 상관없어! 자유롭게 그려봐!",
            "guide": "🎨 그림 실력은 중요하지 않아! 마음으로 그리면 돼!"
          },
          "tree": {
            "title": "🌳 두 번째 탐험: 나무 그리기",
            "instruction": "이번엔 나무를 그려보자!",
            "subtext": "어떤 나무든 좋아! 자유롭게 그려봐!",
            "guide": "🌿 네 마음에 떠오르는 나무를 그려보는 거야!"
          },
          "person": {
            "title": "👤 세 번째 탐험: 사람 그리기",
            "instruction": "마지막으로 사람을 그려보자!",
            "subtext": "어떤 사람이든 좋으니까 정성껏 그려봐!",
            "guide": "✨ 실제 사람처럼 자세히 그려보는 거야!"
          }
        },
        "questions": {
          "titles": {
            "house": "🏠 집 탐험 질문지",
            "tree": "🌳 나무 탐험 질문지", 
            "person": "👤 사람 탐험 질문지"
          }
        }
      },
      "pitr": {
        "title": "비 내리는 날 내 마음 탐험",
        "description": "비 오는 장면 속 사람을 그리며 내 마음의 힘을 살펴봐요"
      },
      "worry": {
        "title": "고민 망원경",
        "description": "고민을 나누고 해결해요"
      },
      "personality": {
        "title": "성격돋보기",
        "description": "나의 성격을 탐험해봐요"
      },
      "friendship": {
        "title": "교우관계지도",
        "description": "친구들과의 관계를 알아봐요",
        "reanalysis": {
          "confirmMessage": "🔄 결과를 다시 분석하시겠습니까?\n\n새로운 분석 결과로 업데이트됩니다.",
          "analyzing": "교우관계지도 재분석 중...",
          "success": "✅ 재분석이 완료되었습니다!\n새로운 결과를 확인해보세요.",
          "error": "❌ 재분석 중 오류가 발생했습니다.\n잠시 후 다시 시도해주세요."
        },
        "intro": {
          "title": "교우관계지도를 탐험해보세요!",
          "description1": "이 검사는 우리 반 친구들과의 관계를 알아보는 특별한 시간이에요.",
          "startButton": "검사 시작하기",
          "description2": "6가지 상황에서 함께하고 싶은 친구들을 선택하고, 나만의 관계 스타일을 발견해보세요!",
          "methodTitle": "검사 방법",
          "methodDescription1": "각 상황에 해당하는 친구들을 선택해주세요.",
          "methodDescription2": "해당하는 친구가 없다면 \"없음\"을 선택할 수 있습니다.",
          "methodDescription3": "정답은 없어요! 솔직한 마음으로 선택하면 돼요.",
          "startButton": "검사 시작하기"
        },
        "questions": {
          "study": {
            "title": "공부할 때 도움이 되는 친구",
            "description": "숙제나 공부를 할 때 도움을 주거나 설명을 잘 해주는 친구를 선택해주세요. (최대 2명)",
            "instruction": "공부할 때 도움이 되고 함께 하면 좋을 친구들을 골라보세요!"
          },
          "play": {
            "title": "재미있게 놀 수 있는 친구",
            "description": "쉬는 시간이나 방과 후에 재미있는 놀이나 게임을 함께 할 수 있는 친구를 선택해주세요. (최대 3명)",
            "instruction": "놀 때 재미있고 즐거운 시간을 보낼 수 있는 친구들을 골라보세요!"
          },
          "support": {
            "title": "믿을 수 있고 도움을 주는 친구",
            "description": "어려운 일이 있을 때 나를 도와주거나 위로해주는 친구를 선택해주세요. (최대 2명)",
            "instruction": "믿을 만하고 언제든 도움을 받을 수 있는 친구들을 골라보세요!"
          },
          "leader": {
            "title": "리더십이 있는 친구",
            "description": "리더십이 있고 우리 반을 잘 이끌어갈 수 있는 친구를 선택해주세요. (최대 2명)",
            "instruction": "리더십이 있고 반을 잘 이끌어갈 수 있는 친구를 골라보세요!"
          },
          "creative": {
            "title": "창의적이고 아이디어가 좋은 친구",
            "description": "새로운 아이디어를 잘 내고 창의적인 생각을 하는 친구를 선택해주세요. (최대 2명)",
            "instruction": "창의적이고 새로운 아이디어를 잘 내는 친구들을 골라보세요!"
          },
          "trust": {
            "title": "가장 신뢰하는 친구",
            "description": "가장 믿을 수 있고 비밀을 털어놓을 수 있는 친구를 선택해주세요. (최대 2명)",
            "instruction": "가장 믿을 수 있고 진심으로 이야기할 수 있는 친구를 골라보세요!"
          },
          "avoid": {
            "title": "같이 놀고 싶지 않은 친구",
            "description": "쉬는 시간이나 모둠 활동에서 같이 지내고 싶지 않은 친구가 있다면 골라주세요 (고르지 않아도 괜찮아요)",
            "instruction": "솔직하게 답해주세요. 이 정보는 선생님이 더 좋은 학급 환경을 만드는 데 도움이 됩니다."
          }
        },
        "ui": {
          "noneOption": "❌ 해당하는 친구가 없어요",
          "noneSelected": "해당하는 친구가 없다고 선택했습니다.",
          "selectedCount": "명 선택됨",
          "nextButton": "다음",
          "previousButton": "이전",
          "completeButton": "완료",
          "analyzing": "분석 중...",
          "backToDashboard": "🏠 첫 화면으로"
        },
        "progress": {
          "label": "진행률:",
          "stepFormat": "{current}단계/{total}단계",
          "percentFormat": "{percent}% ({stepText})"
        },
        "categories": {
          "study": "함께 공부하는 친구",
          "play": "함께 놀이하는 친구",
          "support": "도움을 주는 친구",
          "leader": "리더십 있는 친구",
          "trust": "신뢰할 수 있는 친구",
          "avoid": "같이 놀고 싶지 않은 친구"
        },
        "alreadyCompleted": {
          "title": "이번 달 검사를 이미 완료했어요!",
          "description1": "교우관계지도 검사는 한 달에 한 번만 할 수 있어요.",
          "description2": "다음 달에 다시 검사해보세요!",
          "confirmButton": "확인"
        }
      },
      "relationship": {
        "complete": {
              "title": "검사 완료!",
          "description1": "정말 잘했어요! 솔직하게 답해줘서 고마워요.",
          "description2": "이제 여러분의 관계 스타일과 친구 추천을 확인해보세요!",
          "analyzeButton": "🔍 결과 분석 보기",
          "allCompleted": "우리 반 모든 친구들이 참여했어요!",
              "participationStatus": "현재 {total}명 중 {completed}명이 참여했습니다",
              "completionRate": "{percent}% 완료",
              "waitingMessage": "모든 친구들이 참여할 때까지 조금만 기다려주세요!",
              "encourageMessage": "친구들에게도 참여하도록 알려주면 더 좋은 결과를 얻을 수 있어요.",
              "backToDashboard": "🏠 첫 화면으로"
            },
        "alreadyCompleted": {
          "title": "이번 달 검사를 이미 완료했어요!",
          "description1": "교우관계지도 검사는 한 달에 한 번 하는 것을 추천해요.",
          "description2": "다음 달까지 기다리거나 다시 실시할 수 있어요.",
          "nextMonthButton": "다음 달에 참여하기",
          "retakeButton": "다시 실시하기",
          "confirmButton": "확인"
        },
            "result": {
              "title": "{name}님의 교우관계지도 검사 결과",
              "testDate": "검사일: {date}",
              "myRelationshipStyle": "나의 교우 관계 스타일 발견",
              "specialAbilities": "나의 특별한 능력:",
              "recommendedActions": "이런 활동을 잘할 수 있어요:",
              "friendshipTipsTitle": "이달의 관계 성장 스토리",
              "myStyleLabel": "나의 스타일",
              "practiceMethodsTitle": "이번 달 실천 방법:",
              "growthSuggestionsTitle": "더 성장하려면:",
              "relationshipGoalTitle": "나만의 교우관계 목표 추천",
              "relationshipGoals": {
                "bridge_builder": "이번 달에는 서로 다른 친구들을 더 자연스럽게 연결해주기",
                "reliable_supporter": "이번 달에는 친구들이 힘들 때 더 든든한 버팀목이 되어주기",
                "creative_leader": "이번 달에는 친구들과 함께 새롭고 창의적인 활동 하나 성공시키기",
                "warm_friend": "이번 달에는 친구들과 더 깊고 진실한 마음으로 소통하기",
                "growing_sprout": "이번 달에는 새로운 친구 관계를 하나씩 차근차근 만들어가기",
                "cheerful_companion": "이번 달에는 친구들과 더 많은 즐거운 추억 만들어가기",
                "quiet_sage": "이번 달에는 친구들에게 더 따뜻하고 지혜로운 조언해주기",
                "active_explorer": "이번 달에는 친구들과 함께 새로운 도전과 모험 경험하기",
                "caring_angel": "이번 달에는 친구들을 더 세심하고 따뜻하게 돌봐주기",
                "balanced_harmonizer": "이번 달에는 모든 친구들과 균형 있고 조화로운 관계 만들어가기"
              },
              "growthStoryTitle": "너를 위한 응원 메시지",
              "encouragementTitle": "너를 위한 응원 메시지",
              "encouragementMessage": "친구 관계에서 가장 중요한 것은 진심이야! 너는 이미 친구들에게 소중한 존재이고, 너만의 특별한 방식으로 친구들과 연결되어 있어. 때로는 어려울 수도 있지만, 그런 순간들도 모두 너를 더 성장하게 해주는 소중한 경험이야. 자신감을 가지고 친구들과 함께 행복한 추억을 많이 만들어가길 바라! 너는 정말 멋진 친구야! 💖",
              "newFriendRecommendations": "새로운 친구 추천",
              "recommendationIntro": "교우관계지도와 성격돋보기 결과를 종합하여 새로운 친구들을 추천해드려요!",
              "recommendationSubtitle": "새로운 인연을 만들어보세요!",
              "recommendedFriends": "추천 친구들",
              "recommendedFriendsDesc": "새롭게 발견할 수 있는 나와 잘 맞는 친구들이에요!",
              "compatibilityScore": "어울림 {score}%",
              "approachTips": "친해지는 방법",
              "personalityPromptTitle": "성격돋보기 검사를 완료해보세요!",
              "personalityPromptDesc": "교우관계지도와 성격돋보기를 함께 완료하면 더 정확한 친구 추천을 받을 수 있어요!",
              "personalityPromptButton": "성격돋보기 하러 가기",
              "backToDashboard": "🏠 학생 대시보드로 돌아가기",
              "comprehensiveRecommendationGenerating": "종합 친구 추천 생성 중...",
              "comprehensiveRecommendationReady": "종합 친구 추천 준비 완료!",
              "participationStatus": "우리 반 {completed}명/{total}명 ({percent}%)이 성격돋보기를 완료했어요!",
              "generatingRecommendations": "교우관계지도와 성격돋보기 결과를 종합하여 친구 추천을 생성해드릴게요!",
              "pleaseWait": "잠시만 기다려주세요...",
              "recommendationCriteria": "추천 기준: 교우관계 패턴(30%) + 성격 궁합도(50%) + 관계 발전 가능성(20%) = 종합 분석",
              "insufficientData": "충분한 친구들이 참여했지만, 현재 추천 가능한 친구 데이터가 부족해요.",
              "tryAgainLater": "조금 더 기다린 후 다시 확인해보세요!",
              "reanalyzeButton": "재분석",
              "compatibilityLevels": {
                "perfect": "완벽한 어울림",
                "veryGood": "매우 잘 어울림",
                "good": "잘 어울림",
                "decent": "괜찮은 어울림"
              },
              "approachTips": "친해지는 방법",
              "titleSuffix": "님의 교우관계지도 검사 결과",
              "testDateLabel": "검사일"
        }
      },
      "kfd": {
        "title": "우리 가족 그림탐험",
        "description": "가족 그림으로 마음 나누기"
      }
    },
    "emotion": {
      "selectMood": "오늘의 대표적인 기분을 선택해주세요",
      "selectIntensity": "선택한 감정의 강도를 선택하세요",
      "weak": "약함",
      "normal": "보통",
      "strong": "강함",
      "reason": "이유를 적어주세요",
      "save": "저장하기",
      "dashboard": {
        "notRecorded": "오늘 기록한 감정이 없어요",
        "clickToRecord": "감정나침반에서 오늘의 기분을 기록해보세요"
      },
      "notification": {
        "recorded": "감정 기록 완료!"
      },
      "counseling": {
        "requestInProgress": "상담 요청 중...",
        "requestSuccess": "담임선생님께 상담 요청이 전달되었습니다. 선생님께서 연락주실 때까지 기다려주세요.",
        "requestError": "상담 요청 중 오류가 발생했습니다.",
        "pleaseWait": "잠시만 기다려주세요.",
        "confirm": "확인"
      }
    },
    "common": {
      "save": "저장",
      "cancel": "취소",
      "confirm": "확인",
      "delete": "삭제",
      "close": "닫기",
      "retry": "다시 시도하기",
      "retryMessage": "다시 시도해주세요.",
      "loading": "로딩 중...",
      "error": "오류",
      "success": "성공",
      "next": "다음",
      "today": "오늘",
      "yesterday": "어제",
      "week": "주",
      "month": "월",
      "year": "년"
    },
    "dayOfWeek": {
      "일": "일",
      "월": "월", 
      "화": "화",
      "수": "수",
      "목": "목",
      "금": "금",
      "토": "토"
    },
    "monthNames": [
      "1월", "2월", "3월", "4월", "5월", "6월",
      "7월", "8월", "9월", "10월", "11월", "12월"
    ],
    "htp": {
      "title": "마음그림여행",
      "description": "집-나무-사람 그림을 그려서 마음을 탐험해봐요",
      "intro": {
        "title": "🎨 마음 그림여행 탐험에 오신 것을 환영합니다!",
        "description1": "이 탐험은 집, 나무, 사람 그림을 그리면서 너의 마음을 발견하는 특별한 여행이에요!",
        "description2": "그림 실력은 전혀 중요하지 않아! 마음으로 그리면 돼!",
        "stepHouse": "집 탐험",
        "stepTree": "나무 탐험", 
        "stepPerson": "사람 탐험",
        "explorerMessage": "탐험가가 되어 세 가지 특별한 그림을 완성하고, 각각에 대한 질문에 답해보자!",
        "startButton": "탐험 시작하기"
      },
      "drawing": {
        "ready": "준비중",
        "drawOption": "🎨 직접 그리기",
        "uploadOption": "📤 그림 업로드",
        "penTool": "펜",
        "eraserTool": "지우개",
        "clearCanvas": "지우기",
        "nextStep": "다음 단계로",
        "backToDashboard": "돌아가기",
        "fileUpload": "그림 파일 선택",
        "dragDrop": "여기에 그림을 드래그하거나 클릭해서 업로드하세요",
        "supportedFormats": "지원 형식: JPG, PNG (최대 5MB)",
        "timeEstimate": "⏱️ 예상 소요시간: 5-10분",
        "titles": {
          "house": "🏠 첫 번째 탐험: 집 그리기",
          "tree": "🌳 두 번째 탐험: 나무 그리기",
          "person": "👤 세 번째 탐험: 사람 그리기"
        },
        "progress": {
          "label": "탐험 진행률: ",
          "stages": {
            "1": "집 그리기",
            "2": "집 질문답변", 
            "3": "나무 그리기",
            "4": "나무 질문답변",
            "5": "사람 그리기", 
            "6": "사람 질문답변"
          },
          "stageText": "단계"
        },
        "tools": {
          "thickness": "굵기:"
        },
        "navigation": {
          "complete": "✅ 탐험 완료! 다음 단계로",
          "previous": "⬅️ 이전으로",
          "backToDashboard": "대시보드로 돌아가기"
        }
      },
      "instructions": {
        "house": {
          "title": "🏠 첫 번째 탐험: 집 그리기",
          "instruction": "{studentName} 마음탐험대원! 집을 그려보자!",
          "subtext": "어떤 집이든 상관없어! 자유롭게 그려봐!",
          "guide": "🎨 그림 실력은 중요하지 않아! 마음으로 그리면 돼!"
        },
        "tree": {
          "title": "🌳 두 번째 탐험: 나무 그리기",
          "instruction": "이번엔 나무를 그려보자!",
          "subtext": "어떤 나무든 좋아! 자유롭게 그려봐!",
          "guide": "🌿 네 마음에 떠오르는 나무를 그려보는 거야!"
        },
        "person": {
          "title": "👤 세 번째 탐험: 사람 그리기",
          "instruction": "마지막으로 사람을 그려보자!",
          "subtext": "어떤 사람이든 좋으니까 정성껏 그려봐!",
          "guide": "✨ 실제 사람처럼 자세히 그려보는 거야!"
        }
      },
      "questions": {
        "titles": {
          "house": "🏠 집 탐험 질문지",
          "tree": "🌳 나무 탐험 질문지", 
          "person": "👤 사람 탐험 질문지"
        },
        "title": "질문에 답해주세요",
        "description": "그림에 대한 몇 가지 질문에 답해주세요",
        "submit": "🚀 답변 완료! 다음 탐험으로",
        "analyzing": "그림을 분석하고 있어요...",
        "instructions": {
          "house": "멋진 그림이 완성되었네요! 이제 그림에 대한 특별한 질문들에 답해보세요. 정답은 없으니 자유롭게 생각해서 답해주세요!",
          "tree": "멋진 그림이 완성되었네요! 이제 그림에 대한 특별한 질문들에 답해보세요. 정답은 없으니 자유롭게 생각해서 답해주세요!",
          "person": "멋진 그림이 완성되었네요! 이제 그림에 대한 특별한 질문들에 답해보세요. 정답은 없으니 자유롭게 생각해서 답해주세요!"
        },
        "myDrawing": {
          "house": "🏠 내가 그린 집",
          "tree": "🌳 내가 그린 나무", 
          "person": "👤 내가 그린 사람"
        },
        "detailedInstruction": "💡 더 정확한 마음 분석을 위해 이유나 느낌을 자세히 써주세요!",
        "questionCount": "개 질문",
        "questionsTitle": "🎯 탐험 질문들",
        "placeholder": "마음속 생각과 그렇게 느끼는 이유를 함께 써주세요! 💭",
        "characterCount": "자",
        "completionGuide": "💡 모든 질문에 답변하면 다음 탐험지로 이동할 수 있어요!",
        "allCompleted": "✅ 모든 질문에 답변 완료! 다음 단계로 진행할 수 있어요!",
        "progressStatus": "개 답변 완료",
        "remaining": "개 남음"
      },
      "validation": {
        "title": "그림에 대해 더 자세히 알려주세요!",
        "mainMessage1": "🤔 현재 작성된 답변으로는 정확한 분석이 어려워요.",
        "mainMessage2": "더 정확한 마음 분석을 위해 답변을 보충해서 작성해줄수 있을까요?",
        "suggestionsTitle": "✨ 각 질문을 이렇게 다시 생각해보세요!",
        "retryButton": "🔄 답변 보충하기",
        "continueButton": "➡️ 이대로 계속하기"
      },
      "completion": {
        "title": "🏆 탐험 대성공!",
        "mainMessage": "모든 그림 탐험을 완료했어요!",
        "subMessage": "집, 나무, 사람 그림과 질문 답변이 모두 저장되었어요.",
        "houseComplete": "집 탐험 완료",
        "treeComplete": "나무 탐험 완료",
        "personComplete": "사람 탐험 완료",
        "finalMessage": "이제 결과 보기를 눌러서 탐험 결과를 확인해보세요!",
        "showResultButton": "🔍 탐험 결과 확인하기"
      },
      "analysisError": {
        "aiTitle": "마음그림여행을 더 깊이 있게 해봐요",
        "ruleTitle": "마음그림여행 분석이 어려워요",
        "scoreLabel": "참여도 점수:",
        "needMoreDetail": "더 깊이 있는 마음 분석을 위해 조금 더 자세한 답변이 필요해요.",
        "notEnoughData": "검사 결과를 분석하기에는 제출해주신 그림과 답변이 충분하지 않아요.",
        "needSincereAnswer": "정확한 마음 분석을 위해서는 더 성의있는 그림과 답변이 필요해요.",
        "goodPartsTitle": "👏 잘한 부분들:",
        "issuesTitle": "📝 개선이 필요한 부분들:",
        "suggestionsTitle": "💡 다음에는 이렇게 해보세요:",
        "defaultSuggestion1": "🎨 각 그림을 더 자세하고 정성스럽게 그려주세요",
        "defaultSuggestion2": "💭 질문에 대해 진솔하고 구체적인 답변을 해주세요",
        "defaultSuggestion3": "🌟 여러분의 마음을 표현하는 것이니 천천히 생각해서 답해주세요",
        "defaultSuggestion4": "❤️ 정답이 없으니 자유롭게 표현해도 괜찮아요",
        "retryMessage": "다시 차근차근 마음그림여행을 떠나보실래요?",
        "retryButton": "🔄 다시 검사하기",
        "exitButton": "🚪 종료하기"
      },
      "navigation": {
        "house": "집",
        "tree": "나무",
        "person": "사람",
        "toDrawing": "그리기로",
        "toQuestions": "질문으로",
        "back": "이전으로"
      },
      "analysis": {
        "loading": {
          "title": "AI가 그림을 자세히 분석하고 있어요...",
          "subtitle": "잠시만 기다려주세요",
          "comprehensive": "AI가 그림과 답변을 종합분석하고 있어요... (30-60초 소요)",
          "mindAnalysis": "AI가 마음의 특성을 분석하고 있어요... 조금 더 기다려주세요!",
          "saving": "분석 결과를 저장하고 있어요...",
          "steps": {
            "collecting": "그림 데이터 수집",
            "formal": "형식적 분석 진행", 
            "content": "내용적 분석 진행",
            "interpretation": "종합 해석 생성",
            "saving": "분석 결과 저장"
          },
          "waitingTime": "더 정확한 분석을 위해 약 30-60초가 소요됩니다."
        }
      },
      "confirmExit": "🚪 마음그림여행을 종료하고 대시보드로 돌아가시겠어요?\n\n현재까지의 검사 기록은 저장되지 않습니다.",
      "confirmExitDuringTest": "마음 그림여행을 중단하고 대시보드로 돌아가시겠어요?\n\n⚠️ 주의: 지금까지 진행한 검사 기록이 모두 삭제됩니다.\n\n계속 진행하시겠어요?",
      "loading": {
        "preparingQuestions": "🔍 그림을 분석하고 특별한 질문을 준비하고 있어요...",
        "checkingDrawing": "🤖 AI가 그림을 확인하고 있어요...",
        "checkingAnswers": "🤖 AI가 답변을 확인하고 있어요...",
        "validatingAll": "🤖 전체 답변을 종합적으로 검증하고 있어요...",
        "organizingResults": "📝 AI 분석 결과를 정리하고 있어요...",
        "reanalyzing": "🎨 AI가 그림을 다시 분석하고 있어요...",
        "savingReflection": "성찰일기를 저장하는 중..."
      },
      "alerts": {
        "analysisError": "분석 중 문제가 발생했어요. 다시 시도해주세요.",
        "reanalysisComplete": "✨ 재분석이 완료되었습니다!",
        "reanalysisError": "❌ 재분석 중 오류가 발생했습니다. 다시 시도해주세요."
      },
      "confirmReanalysis": "🔄 결과를 다시 분석하시겠습니까?\n\n새로운 분석 결과로 업데이트됩니다.",
      "confirmRedraw": "🎨 그림을 다시 그리시겠어요? (현재 그림이 지워집니다)",
      "confirmExitInProgress": "🎨 탐험 중인 내용이 있습니다. 정말 나가시겠습니까?",
      "reflection": {
        "saveFailure": "성찰일기 저장에 실패했습니다.\n\n그래도 대시보드로 돌아가시겠어요?\n\n✅ 확인: 대시보드로 이동\n❌ 취소: 성찰일기 계속 확인",
        "saveException": "성찰일기 저장 중 예외가 발생했어요.\n\n그래도 대시보드로 돌아가시겠어요?",
        "saveError": "성찰일기 저장 중 오류가 발생했어요.\n그래도 대시보드로 돌아가시겠어요?",
        "modified": "📝 성찰일기를 수정하셨네요!\n\n수정 내용을 저장하고 대시보드로 돌아가시겠어요?\n\n✅ 확인: 저장 후 대시보드로 이동\n❌ 취소: 계속 수정하기",
        "fieldNames": {
          "surprised": "그림 분석 결과 중 가장 놀라웠던 부분",
          "discovery": "새롭게 알게 된 나의 모습",
          "strengths": "앞으로 더 키우고 싶은 나의 모습"
        }
      },
      "result": {
        "title": "분석 결과",
        "analyzing": "그림을 분석하고 있어요...",
        "complete": "분석이 완료되었어요!",
        "header": {
          "title": "마음그림여행 결과",
          "testDate": "여행일: {date}",
          "studentName": "{name}님의 마음그림여행 결과",
          "reanalyzeButton": "🔄 재분석하기"
        },
        "sections": {
          "gallery": {
            "title": "나의 그림 갤러리"
          },
          "mindFindings": {
            "title": "그림에서 발견한 내 마음"
          },
          "positiveFindings": {
            "title": "긍정적인 마음특성",
            "icon": "💎"
          },
          "challengingFindings": {
            "title": "성장할 수 있는 부분",
            "icon": "🌱"
          },
          "recommendations": {
            "title": "마음성장 실천하기",
            "icon": "🎯"
          },
          "comprehensiveAnalysis": {
            "title": "종합 분석",
            "icon": "📋"
          },
          "captainMessage": {
            "title": "마음탐험대 대장의 메시지",
            "icon": "💌",
            "to": "{name}님에게",
            "from": "응원의 마음을 담아",
            "signature": "언제나 {name}님을 응원합니다 🌈"
          },
          "reflection": {
            "title": "마음그림여행 소감 일기",
            "icon": "📝",
            "subtitle": "그림을 그리고 분석 결과를 보며 느낀 점이나 새롭게 알게 된 점을 자유롭게 적어주세요",
            "questions": {
              "surprised": {
                "label": "💭 그림 분석 결과 중 가장 놀라웠던 부분은?",
                "placeholder": "예: 내가 그린 집에서 따뜻한 마음이 보인다는 게 신기했어요"
              },
              "discovery": {
                "label": "🎨 마음그림여행을 통해서 새롭게 알게 된 나의 모습은 어떤 모습인가요?",
                "placeholder": "예: 평소에 몰랐는데 나는 꼼꼼하고 섬세한 사람이라는 걸 알았어요"
              },
              "strengths": {
                "label": "🌟 앞으로 더 키우고 싶은 나의 모습은?",
                "placeholder": "예: 창의적으로 생각하는 능력을 더 키우고 싶어요"
              }
            },
            "saveButton": "💾 성찰일기 저장하기",
            "fieldNames": {
              "surprised": "그림 분석 결과 중 가장 놀라웠던 부분",
              "discovery": "새롭게 알게 된 나의 모습",
              "strengths": "앞으로 더 키우고 싶은 나의 모습"
            },
            "incompleteAlert": "📝 성찰일기를 모두 작성해야 검사가 완료됩니다!",
            "requiredItems": "작성이 필요한 항목:",
            "minCharacters": "각 항목마다 최소 5자 이상 작성해주세요.",
            "incompleteSaveAlert": "📝 성찰일기를 모두 작성해야 저장됩니다!",
            "incompleteReturnAlert": "📝 성찰일기를 모두 작성해야 돌아갈 수 있습니다!",
            "notWrittenYet": "아직 성찰일기가 작성되지 않았습니다.",
            "studentNotWritten": "학생이 아직 성찰일기를 작성하지 않았습니다.",
            "guidanceMessage": "학생에게 성찰일기 작성을 안내해 주세요.",
            "completeInstruction": "성찰일기를 작성하고 검사를 완료해주세요."
          },
          "disclaimer": {
            "header": "💡 이 결과는 AI가 도와준 참고자료예요!",
            "content": [
              "이 검사 결과는 여러분을 더 잘 이해하기 위한 참고자료입니다",
              "정확한 상담이 필요하다면 선생님이나 전문 상담선생님과 이야기해보세요",
              "궁금한 점이 있으면 언제든 담임선생님께 물어보세요"
            ]
          }
        },
        "defaultAnalysis": {
          "overallMindState": "전반적으로 안정된 정서적 발달을 보이며, 집중력과 신중함이 두드러지는 특성을 나타냅니다. 개인적 성향이 강하면서도 타인에 대한 배려심을 가지고 있어 균형잡힌 성격 발달을 보여줍니다. 완벽주의적 성향이 있어 스트레스 관리가 필요한 상황이 관찰됩니다.",
          "positiveFindings": [
            "차분하고 신중하게 생각한 후 행동하는 능력이 뛰어나요",
            "한 번 시작한 일은 끝까지 해내려는 끈기와 집중력이 있어요",
            "다른 사람의 감정을 세심하게 관찰하고 배려할 줄 알아요",
            "혼자만의 시간을 소중히 여기고 깊이 있는 관계를 선호해요"
          ],
          "challengingFindings": [
            "처음 만나는 사람들과 대화하는 것을 조금 어려워해요",
            "실수하는 것을 너무 걱정해서 새로운 도전을 망설일 때가 있어요",
            "자신의 의견을 표현하는 것을 조금 어려워해요",
            "완벽하게 하려는 마음이 강해서 때로는 스트레스를 받아요"
          ],
          "recommendations": [
            "매일 가족에게 오늘 느낀 감정을 한 가지씩 말해보세요",
            "일주일에 한 번은 새로운 취미활동이나 놀이를 시도해보세요",
            "친구에게 먼저 말을 걸어보는 연습을 해보세요"
          ],
          "encouragementLetter": "안녕하세요! 오늘 마음그림여행을 통해 여러분의 특별한 마음을 발견할 수 있었어요. 차분하고 신중한 모습, 그리고 다른 사람을 배려하는 따뜻한 마음이 정말 인상적이었답니다. 앞으로도 자신만의 특별한 장점들을 소중히 여기면서, 조금씩 새로운 것에 도전해보는 용기도 키워나가길 바라요!"
        },
        "messages": {
          "analysisProgress": [
            "🔍 집 그림을 분석하고 있어요...",
            "🌳 나무 그림을 분석하고 있어요...",
            "👤 사람 그림을 분석하고 있어요...",
            "📝 질문 답변을 분석하고 있어요...",
            "🧠 종합적인 마음 특성을 파악하고 있어요..."
          ],
          "finalSteps": [
            "📄 결과지를 준비하고 있어요... 곧 완료됩니다!"
          ]
        }
      }
    },
    "personality": {
      "intro": {
        "title": "성격돋보기에 오신 것을 환영합니다!",
        "description1": "이 검사는 당신의 성격 특성을 알아보는 특별한 시간이에요.",
        "description2": "60개의 문항에 솔직하게 답해주세요. 정답은 없어요!",
        "exampleTitle": "검사 방법",
        "example1": "각 문항을 읽고 자신과 얼마나 비슷한지 선택해주세요.",
        "example2": "✅ 매우 그렇다 ~ ❌ 전혀 그렇지 않다",
        "startButton": "검사 시작하기"
      },
      "question": {
        "progressLabel": "진행률: ",
        "previous": "이전",
        "next": "다음",
        "complete": "완료",
        "backToDashboard": "대시보드로 돌아가기",
        "pleaseSelectAnswer": "답변을 선택해주세요."
      },
      "complete": {
        "title": "성격돋보기 검사를 완료했어요!",
        "description1": "정말 잘했어요! 솔직하게 답해줘서 고마워요.",
        "description2": "결과를 확인하려면 결과 분석 버튼을 눌러주세요!",
        "analyzeButton": "결과 분석"
      },
      "ui": {
        "backToDashboard": "돌아가기"
      },
      "result": {
        "summaryTitle": "성격돋보기 결과 요약",
        "overallScore": "종합 점수",
        "areStrengths": "강점",
        "writeReflectionAlert": "📝 성찰일기를 모두 작성해야 대시보드로 돌아갈 수 있어요!",
        "incompleteFields": "작성이 필요한 항목:",
        "minCharacters": "각 항목마다 최소 5자 이상 작성해주세요.",
        "saved": "성찰일기가 저장되었습니다.",
        "saveError": "성찰일기 저장 중 오류가 발생했습니다."
      },
      "dimensions": {
        "extraversion": "외향성",
        "conscientiousness": "성실성",
        "agreeableness": "호감성",
        "neuroticism": "정서성",
        "openness": "개방성"
      },
      "insight": {
        "facetTitle": "성격을 더 자세히 들여다보면",
        "strengthsTitle": "가장 두드러진 모습",
        "level": { "high": "높음", "mid": "보통", "low": "낮음" },
        "reliabilityTitle": "이 결과, 얼마나 믿을 수 있을까요?",
        "reliabilityHigh": "믿을 수 있는 결과예요",
        "reliabilityHighDesc": "문항마다 내용을 잘 읽고 일관되게 답했어요. 결과를 믿고 활용해도 좋아요.",
        "reliabilityMedium": "참고해서 보면 좋아요",
        "reliabilityMediumDesc": "응답 습관 때문에 결과가 실제 모습과 조금 다를 수 있어요. 아래 이유를 확인해 보세요.",
        "reliabilityLow": "다시 검사해 보는 게 좋아요",
        "reliabilityLowDesc": "응답 패턴을 보면 이번 결과는 실제 성격과 다를 수 있어요. 마음이 편할 때 천천히 다시 해보세요.",
        "reasons": {
          "straightline": "같은 답을 연속으로 아주 많이 골랐어요",
          "midrate": "'보통이다'를 매우 많이 골랐어요",
          "extreme": "양 끝의 답만 주로 골랐어요",
          "acquiescence": "문항 내용과 상관없이 한쪽으로 치우친 답이 많아요",
          "inconsistent": "서로 반대되는 문항에 비슷한 답을 했어요",
          "missing": "답하지 않은 문항이 있어요"
        },
        "facets": {
          "sociability": { "name": "사교성", "high": "친구들과 어울리며 힘을 얻는 모습이 커요" },
          "assertiveness": { "name": "자기주장", "high": "자기 생각을 또렷하게 말할 줄 알아요" },
          "energy": { "name": "활력", "high": "에너지가 넘치고 활동을 즐겨요" },
          "compassion": { "name": "연민(공감)", "high": "친구의 마음을 잘 알아차리고 도와줘요" },
          "respectfulness": { "name": "공손·화합", "high": "예의 바르고 다툼을 잘 풀어가요" },
          "trust": { "name": "신뢰", "high": "사람을 믿는 따뜻한 마음이 있어요" },
          "organization": { "name": "정리정돈", "high": "물건과 할 일을 잘 정리해요" },
          "productiveness": { "name": "과제수행", "high": "할 일을 미루지 않고 끝까지 해내요" },
          "responsibility": { "name": "책임감", "high": "맡은 일과 약속을 잘 지켜요" },
          "anxiety": { "name": "불안", "high": "걱정을 자주 느끼는 편이에요" },
          "depression": { "name": "침울", "high": "마음이 가라앉는 날이 있는 편이에요" },
          "volatility": { "name": "감정기복", "high": "기분 변화를 크게 느끼는 편이에요" },
          "curiosity": { "name": "지적 호기심", "high": "궁금한 것을 스스로 파고들어요" },
          "aesthetics": { "name": "심미성", "high": "아름다운 것에 마음이 움직여요" },
          "imagination": { "name": "창의적 상상", "high": "새로운 것을 상상하고 만들어내요" }
        }
      },
      "questions": [
        "나는 새로운 친구를 쉽게 사귄다",
        "힘들어하는 친구를 보면 도와주고 싶다",
        "내 책상과 물건을 깔끔하게 정리한다",
        "걱정되는 일이 자주 있다",
        "새로운 것을 배우는 일이 재미있다",
        "친구들과 함께 있으면 기운이 난다",
        "슬퍼하는 친구가 있으면 다가가서 위로해 준다",
        "학교 갈 준비물을 미리 챙겨 둔다",
        "시험이나 발표를 앞두면 몹시 긴장된다",
        "궁금한 것이 생기면 스스로 찾아본다",
        "처음 만난 친구에게도 먼저 말을 건다",
        "아픈 친구나 동물을 보면 마음이 쓰인다",
        "일을 시작하기 전에 어떤 순서로 할지 생각한다",
        "나쁜 일이 생길까 봐 불안할 때가 많다",
        "'왜 그럴까?' 하고 이것저것 궁금해한다",
        "여럿이 노는 것보다 혼자 조용히 지내는 게 더 좋다",
        "다른 친구의 일에는 별로 관심이 가지 않는다",
        "물건을 어디에 두었는지 잊어버려서 자주 찾아다닌다",
        "걱정거리가 생겨도 금방 마음이 편안해진다",
        "잘 모르는 것이 나와도 별로 궁금하지 않다",
        "모둠 활동에서 내 생각을 먼저 말한다",
        "내 생각과 달라도 친구의 말을 끝까지 듣는다",
        "해야 할 일을 미루지 않고 바로 시작한다",
        "이유 없이 우울하거나 슬퍼질 때가 있다",
        "아름다운 그림이나 음악을 보고 들으면 마음이 움직인다",
        "여러 사람 앞에서 발표할 때도 자신 있게 말한다",
        "친구와 다투면 먼저 화해하려고 한다",
        "한번 시작한 일은 끝까지 마친다",
        "일이 잘 안 풀리면 내가 못나서 그런 것 같다",
        "자연의 멋진 모습을 한참 바라볼 때가 있다",
        "친구들과 놀 때 놀이를 이끄는 편이다",
        "어른이나 친구에게 예의 바르게 말하려고 한다",
        "숙제나 할 일을 정해진 시간 안에 끝낸다",
        "기운이 없고 아무것도 하기 싫은 날이 있다",
        "노래, 그림, 춤 같은 예술 활동을 좋아한다",
        "하고 싶은 말이 있어도 나서지 않고 조용히 있는 편이다",
        "친구들과 말다툼을 자주 한다",
        "하기 싫은 일은 대충 하고 넘어갈 때가 많다",
        "나는 거의 언제나 마음이 편안하다",
        "그림이나 음악에는 별로 관심이 없다",
        "몸을 움직이며 노는 활동을 하면 신이 난다",
        "친구들이 나와 한 약속을 지킬 거라고 믿는다",
        "학교에서 맡은 역할을 잊지 않고 해낸다",
        "기분이 갑자기 확 바뀔 때가 많다",
        "새로운 이야기나 그림을 스스로 만들어 내는 것을 좋아한다",
        "하루 종일 지치지 않고 신나게 활동할 수 있다",
        "사람들은 대부분 착한 마음을 가지고 있다고 생각한다",
        "친구와 한 약속을 잘 지킨다",
        "화가 나면 스스로 진정하기 어렵다",
        "머릿속으로 새로운 것을 상상하는 일을 즐긴다",
        "신나는 일이 있으면 기분을 큰 소리로 표현한다",
        "친구에게 내 물건을 빌려줄 수 있다",
        "내가 한 일에 실수가 있으면 스스로 바로잡는다",
        "작은 일에도 짜증이 날 때가 많다",
        "남들과 다른 새로운 방법을 생각해 내곤 한다",
        "활발한 놀이보다 조용한 활동이 더 좋다",
        "다른 사람이 나를 속일지도 모른다고 자주 의심한다",
        "맡은 일을 깜빡 잊어버릴 때가 많다",
        "속상한 일이 있어도 금방 괜찮아진다",
        "새로운 방법을 시도하기보다 늘 하던 방법이 편하다"
      ],
      "confirmExit": "성격돋보기 검사를 중단하고 대시보드로 돌아가시겠어요?\n\n⚠️ 주의: 지금까지 진행한 검사 기록이 모두 삭제됩니다.\n\n계속 진행하시겠어요?",
      "responseOptions": {
        "1": "전혀 그렇지 않다",
        "2": "그렇지 않다", 
        "3": "보통이다",
        "4": "그렇다",
        "5": "매우 그렇다"
      },
      "progress": {
        "label": "진행률: ",
        "questionUnit": "문항",
        "of": "/"
      },
      "analysis": {
        "preparing": "성격 분석 결과를 준비하고 있어요",
        "aiGenerating": "AI가 개인 맞춤 분석을 생성하고 있습니다...",
        "completionMessage": "모든 분석이 완료되면 완성된 결과를 보여드릴게요!",
        "steps": {
          "basicAnalysis": "기본 성격 특성을 분석하고 있어요...",
          "comprehensiveAnalysis": "종합 성격 분석을 생성하고 있어요...",
          "recommendations": "맞춤 추천 활동을 분석하고 있어요...",
          "friendAdvice": "또래 관계 조언을 생성하고 있어요...",
          "traitDescriptions": "성격 특성 상세 설명을 완성하고 있어요...",
          "complete": "분석 완료! 결과를 준비하고 있어요..."
        }
      },
      "results": {
        "comprehensiveAnalysis": "종합 성격 분석",
        "big5Analysis": "성격 5요인 분석",
        "traitDetails": "성격 특성 상세 분석",
        "recommendations": "성격기반 맞춤 추천 활동",
        "friendAdvice": "또래 관계 개선 조언",
        "reflection": "나의 성격 성찰일기"
      },
      "traits": {
        "extraversion": "활발한 성격",
        "agreeableness": "다정한 성격",
        "conscientiousness": "계획적인 성격",
        "neuroticism": "감정이 풍부한 성격",
        "openness": "새로운 것을 좋아하는 성격",
        "emotionalStability": "차분한 성격",
        "labels": {
          "introversion": "조용한 성격",
          "extraversion": "활발한 성격",
          "uncooperative": "독립적인 성격",
          "cooperative": "다정한 성격", 
          "unplanned": "자유로운 성격",
          "planned": "계획적인 성격",
          "unstable": "감정이 풍부한 성격",
          "stable": "차분한 성격",
          "conservative": "익숙한 것을 좋아하는 성격",
          "open": "새로운 것을 좋아하는 성격"
        }
      },
        "traitExplanations": {
          "extraversion": "🎉 친구들과 함께 놀 때 더 신나고 에너지가 넘치는 정도예요!",
          "agreeableness": "🤝 친구들을 도와주고 함께 어울리는 걸 좋아하는 정도예요!",
          "conscientiousness": "📚 계획을 세우고 약속을 잘 지키는 정도예요!",
          "neuroticism": "😌 마음이 차분하고 걱정을 덜 하는 정도예요!",
          "openness": "🚀 새로운 것을 배우고 상상하는 걸 좋아하는 정도예요!"
        },
        "traitDescriptions": {
          "extraversion": "친구들과 함께 있을 때와 혼자 있을 때 중 어느 쪽을 더 좋아하는지 보여줘요",
          "agreeableness": "친구들과 어떻게 지내고 얼마나 도움을 주는지 보여줘요",
          "conscientiousness": "숙제나 약속을 얼마나 잘 지키고 정리정돈을 하는지 보여줘요",
          "neuroticism": "걱정이나 스트레스를 받을 때 얼마나 잘 이겨내는지 보여줘요",
          "openness": "새로운 것을 배우거나 상상하는 걸 얼마나 좋아하는지 보여줘요"
        },
        "reflection": {
          "title": "성격돋보기 소감 일기",
          "subtitle": "검사 결과를 보고 어떤 생각이 드나요? 자신의 성격에 대해 새롭게 알게 된 점이나 느낀 점을 자유롭게 적어보세요",
          "question1": "성격 분석 결과 중 가장 놀라웠던 부분은?",
          "question2": "앞으로 더 키우고 싶은 나의 모습은?",
          "placeholder1": "예) 정말 내 성격을 잘 드러낸다고 생각했어요...",
          "placeholder2": "예) 완벽하려는 스트레스를 줄이고 더 자유롭게 생각하고 싶어요...",
          "saveSuccess": "성찰일기가 저장되었습니다!",
          "saveButton": "← 저장하고 학생 대시보드로 돌아가기"
        },
        "disclaimer": {
          "title": "이 결과는 AI가 도와준 참고자료예요!",
          "items": [
            "이 검사 결과는 여러분을 더 잘 <span style=\"color: #007bff; font-weight: 500;\">이해하기</span> 위한 참고자료입니다",
            "정확한 상담이 필요하다면 선생님이나 <span style=\"color: #007bff; font-weight: 500;\">전문상담사</span>와 이야기해보세요",
            "궁금한 점이 있으면 언제든 담임 선생님께 <span style=\"color: #007bff; font-weight: 500;\">물어보세요</span>"
          ]
        },
        "reanalysis": {
          "confirmMessage": "🔄 결과를 다시 분석하시겠습니까?\n\n새로운 분석 결과로 업데이트됩니다.",
          "loadingMessage": "결과를 재분석하고 있어요...",
          "successMessage": "📊 재분석이 완료되었습니다!\n\n새로운 분석 결과로 업데이트되었어요.",
          "errorMessage": "재분석 중 오류가 발생했습니다: {error}\n\n검사를 다시 받아보시기 바랍니다."
        },
      "fallbacks": {
        "comprehensiveAnalysis": "개인 맞춤 성격 분석을 통해 자신의 특성을 이해하고 성장하는 것이 중요하다.",
        "recommendations": "성격에 맞는 다양한 활동을 통해 자신의 잠재력을 발휘하는 것이 효과적이다.",
        "friendAdvice": "또래와의 원만한 관계 형성을 위해 상호 이해와 협력이 중요하다.",
        "traitTip": "자신의 특성을 이해하고 다른 사람과 조화롭게 어울리는 방법을 찾아보세요."
      },
      "levels": {
        "very_high": "매우 높음",
        "high": "높음", 
        "somewhat_high": "다소 높음",
        "average": "보통",
        "somewhat_low": "다소 낮음",
        "low": "낮음",
        "very_low": "매우 낮음"
      },
      "header": {
        "title": "의 성격돋보기 결과",
        "testDate": "검사일:",
        "retakeButton": "🔄 재분석"
      },
      "recommendations": {
        "categories": {
          "creative": "예술\n활동",
          "physical": "신체\n활동", 
          "learning": "재미있는\n공부법"
        },
        "defaultTitles": {
          "creative": "나만의 창의 만들기",
          "physical": "재미있는 몸놀이",
          "learning": "맞춤형 학습법"
        },
        "defaultDescriptions": {
          "creative": "색칠하기, 만들기, 그리기 등 창의적인 활동을 통해 상상력을 키워보세요.",
          "physical": "춤추기, 게임하기, 운동하기 등 몸을 움직이는 재미있는 놀이를 해보세요.",
          "learning": "퀴즈, 독서, 실험 등 재미있는 방법으로 새로운 것을 배워보세요."
        }
      }
    },
    "sct": {
      "title": "생각 탐험수첩",
      "description": "문장완성검사로 내 마음 탐험하기",
      "intro": {
        "title": "생각 탐험수첩에 오신 것을 환영합니다!",
        "description1": "이 활동은 문장을 완성하면서 나의 생각을 자유롭게 표현하는 것이에요.",
        "description2": "정답은 없어요. 그냥 떠오르는 대로 솔직하게 적어주세요!",
        "exampleTitle": "예시",
        "example1": "\"우리 엄마는...\" → \"우리 엄마는 요리를 정말 잘하세요.\"",
        "example2": "\"학교에서 가장 좋은 시간은...\" → \"학교에서 가장 좋은 시간은 친구들과 노는 쉬는 시간이에요.\"",
        "startButton": "시작하기"
      },
      "question": {
        "progressLabel": "진행률: ",
        "placeholder": "생각과 느낌, 이유 등을 구체적으로 설명하며 문장을 완성해 보세요. 한 문장이 아니어도 괜찮아요.",
        "previous": "이전",
        "next": "다음",
        "complete": "완료",
        "backToDashboard": "대시보드로 돌아가기",
        "starting": "시작하는 중...",
        "questionsOf": "문항/총",
        "questionsTotal": "문항)"
      },
      "complete": {
        "title": "모든 문항을 완료했어요!",
        "description1": "정말 잘했어요! 솔직하게 답해줘서 고마워요.",
        "description2": "결과를 확인하려면 결과 분석 버튼을 눌러주세요!",
        "analyzeButton": "결과 분석"
      },
      "validation": {
        "title": "생각 탐험수첩을 더 자세히 작성해주세요!",
        "mainMessage1": "🤔 현재 작성된 답변으로는 정확한 분석이 어려워요.",
        "mainMessage2": "더 정확한 마음 분석을 위해 답변을 보충해서 작성해줄 수 있을까요?",
        "suggestionTitle": "✨ 각 문장을 이렇게 다시 생각해보세요!",
        "suggestion1": "한 단어보다는 짧은 문장으로 완성해보세요",
        "suggestion2": "솔직한 생각과 느낌을 표현해보세요",
        "suggestion3": "\"좋다\", \"싫다\" 보다는 \"왜 그런지\" 이유도 함께 적어보세요",
        "suggestion4": "구체적인 상황이나 경험을 떠올려보세요",
        "retryButton": "🔄 답변 보충하기"
      },
      "reflection": {
        "incompleteAlert": "📝 성찰일기를 모두 작성해야 검사가 완료됩니다!",
        "requiredItems": "작성이 필요한 항목:",
        "minCharacters": "각 항목마다 최소 5자 이상 작성해주세요.",
        "incompleteSaveAlert": "📝 성찰일기를 모두 작성해야 저장됩니다!",
        "incompleteReturnAlert": "📝 성찰일기를 모두 작성해야 돌아갈 수 있습니다!",
        "notWrittenYet": "아직 성찰일기가 작성되지 않았습니다.",
        "studentNotWritten": "학생이 아직 성찰일기를 작성하지 않았습니다.",
        "guidanceMessage": "학생에게 성찰일기 작성을 안내해 주세요.",
        "completeInstruction": "성찰일기를 작성하고 검사를 완료해주세요.",
        "saveFailure": "성찰일기 저장에 실패했습니다.\n\n그래도 대시보드로 돌아가시겠어요?\n\n✅ 확인: 대시보드로 이동\n❌ 취소: 성찰일기 계속 확인",
        "saveException": "성찰일기 저장 중 예외가 발생했어요.\n\n그래도 대시보드로 돌아가시겠어요?",
        "saveError": "성찰일기 저장 중 오류가 발생했습니다.\n그래도 돌아가시겠어요?",
        "modified": "📝 성찰일기를 수정하셨네요!\n\n수정 내용을 저장하고 대시보드로 돌아가시겠어요?\n\n✅ 확인: 저장 후 대시보드로 이동\n❌ 취소: 계속 수정하기"
      },
      "confirmExit": "생각 탐험수첩 기록을 중단하고 대시보드로 돌아가시겠어요?\n\n⚠️ 주의: 지금까지 진행한 검사 기록이 모두 삭제됩니다.\n\n계속 진행하시겠어요?",
      "loading": {
        "analyzing": "SCT 결과 분석 중...",
        "reanalyzing": "🧠 AI가 다시 분석하고 있어요...",
        "savingReflection": "성찰일기를 저장하는 중..."
      },
      "alerts": {
        "reanalysisComplete": "✨ 재분석이 완료되었습니다!",
        "reanalysisError": "❌ 재분석 중 오류가 발생했습니다. 다시 시도해주세요.",
        "analysisError": "결과 분석 중 오류가 발생했습니다.",
        "enterAnswer": "답변을 입력해주세요."
      },
      "confirmReanalysis": "🔄 결과를 다시 분석하시겠습니까?\n\n새로운 분석 결과로 업데이트됩니다.",
      "reflection": {
        "saveFailure": "성찰일기 저장에 실패했습니다.\n\n그래도 대시보드로 돌아가시겠어요?\n\n✅ 확인: 대시보드로 이동\n❌ 취소: 성찰일기 계속 확인",
        "saveException": "성찰일기 저장 중 예외가 발생했어요.\n\n그래도 대시보드로 돌아가시겠어요?",
        "saveError": "성찰일기 저장 중 오류가 발생했어요.\n그래도 대시보드로 돌아가시겠어요?",
        "modified": "📝 성찰일기를 수정하셨네요!\n\n수정 내용을 저장하고 대시보드로 돌아가시겠어요?\n\n✅ 확인: 저장 후 대시보드로 이동\n❌ 취소: 계속 수정하기",
        "fieldNames": {
          "surprised": "탐험 결과 중 가장 놀라웠던 부분",
          "discovery": "새롭게 알게 된 나의 모습",
          "strengths": "앞으로 더 키우고 싶은 나의 모습"
        }
      },
      "result": {
        "title": "분석 결과",
        "analyzing": "답변을 분석하고 있어요...",
        "complete": "분석이 완료되었어요!",
        "studentName": "{name}님의 생각 탐험수첩",
        "explorationDate": "탐험일: {date}",
        "mapGuideTitle": "생각 지도 사용 방법",
        "mapGuideText": "이 지도는 여러분의 마음과 생활을 4개 영역으로 나누어 보여줍니다. 중앙의 나침반 주위에 있는 각 영역을 클릭해보세요!",
        "legend": {
          "treasure": "잘하고 있어요!",
          "explore": "괜찮아요",
          "adventure": "조금 더 노력해요",
          "unknown": "도움이 필요해요"
        },
        "statusMessages": {
          "treasure": "잘하고 있어요!",
          "explore": "괜찮아요",
          "adventure": "조금 더 노력해요",
          "unknown": "도움이 필요해요"
        },
        "explorationSummary": "탐험을 통해 당신의 생각과 마음 속 여러 지역을 발견했어요!",
        "thoughtMapTitle": "{name}의 생각 지도",
        "regions": {
          "family": "우리 가족",
          "social": "친구들",
          "school": "학교생활",
          "self": "내 마음"
        },
        "descriptions": {
          "family": "가족과의 관계와 집에서의 생활을 나타내는 곳입니다.",
          "social": "친구들과의 관계와 사회생활을 나타내는 곳입니다.",
          "school": "학교에서의 생활과 학습을 나타내는 곳입니다.",
          "self": "나 자신에 대한 생각과 느낌이 모여있는 곳입니다."
        },
        "journalTitle": "탐험 일지",
        "strengthsTitle": "탐험가의 능력",
        "questsTitle": "다음 탐험 미션",
        "reflectionTitle": "생각 탐험 소감 일기",
        "reflectionSubtitle": "탐험을 마치고 느낀 점이나 새롭게 알게 된 점을 자유롭게 적어주세요",
        "reflectionQuestions": {
          "surprised": "탐험 결과 중 가장 놀라웠던 부분은?",
          "discovery": "새롭게 알게 된 나의 모습이 있나요?",
          "strengths": "앞으로 더 키우고 싶은 나의 모습은?"
        },
        "reflectionPlaceholders": {
          "surprised": "예: 내가 친구들과 놀 때 리더 역할을 한다는 게 신기했어요",
          "discovery": "예: 나는 혼자 있는 시간도 좋아한다는 걸 알았어요",
          "strengths": "예: 친구들을 도와주는 마음을 더 키우고 싶어요"
        },
        "saveReflection": "성찰일기 저장하기",
        "explorerFooter": "탐험 결과는 자동으로 탐험대장(선생님)에게 전달됩니다!",
        "notExploredYet": "아직 탐험하지 않은 지역입니다.",
        "disclaimer": {
          "header": "💡 이 결과는 AI가 도와준 참고자료예요!",
          "content": [
            "이 검사 결과는 여러분을 더 잘 이해하기 위한 참고자료입니다",
            "정확한 상담이 필요하다면 선생님이나 전문 상담선생님과 이야기해보세요",
            "궁금한 점이 있으면 언제든 담임 선생님께 물어보세요"
          ]
        }
      }
    },
    "buttons": {
      "saveAndBackToDashboard": "저장하고 학생 대시보드로 돌아가기"
    },
    "emotion": {
      "title": "감정 나침반",
      "description": "오늘의 기분을 기록해봐요",
      "todayFeeling": "오늘의 기분",
      "selectEmotion": "오늘 기분을 선택해주세요",
      "intensity": "강도",
      "intensityLabels": {
        "weak": "약함",
        "strong": "강함"
      },
      "reason": "왜 그런 기분이 드는지 적어보세요",
      "reasonInstruction": "다음 중에서 선택하거나 직접 자세히 적어보세요",
      "reasonPlaceholder": "여기에 감정과 관련된 일들을 자세히 적어주세요. 마음의 짐을 덜어내듯이 편하게 써보세요.",
      "save": "기록하기",
      "recordSuccess": "감정이 성공적으로 기록되었습니다!",
      "confirmed": "확인했어요",
      "needHelp": "다른 도움이 필요해요",
      "counseling": {
        "title": "어떤 도움이 필요하신가요?",
        "teacher": "담임선생님과 상담",
        "aiCounselor": "AI 마음돌봄이와 대화하기",
        "selectTopic": "상담 주제를 선택해주세요",
        "submit": "상담 신청하기",
        "topics": {
          "감정문제": "감정 문제",
          "친구관계": "친구 관계",
          "학업어려움": "학업 어려움",
          "가족문제": "가족 문제",
          "진로상담": "진로 상담",
          "기타": "기타"
        },
        "worryBoard": "고민 망원경에 글쓰기",
        "notification": {
          "scheduled": "상담 일정이 잡혔어요!",
          "noScheduled": "예정된 상담이 없어요",
          "withTeacher": "선생님과 상담",
          "counselingRoom": "상담실"
        },
        "details": {
          "title": "상담 세부사항"
        }
      },
      "aiChat": {
        "counselorName": "AI 마음돌봄이",
        "counselorDesc": "언제든지 당신의 이야기를 들어드려요",
        "inputPlaceholder": "마음돌봄이에게 하고 싶은 말을 자유롭게 적어보세요...",
        "send": "전송",
        "close": "대화 종료",
        "notice": "💡 AI 마음돌봄이는 상담사 역할을 하며, 학습이나 다른 주제보다는 마음의 이야기에 집중합니다.",
        "welcome": {
          "default": "안녕 {name}! 오늘 어떤 하루였어?",
          "withEmotion": "안녕 {name}! \"{emotion}\" 감정을 기록했구나.",
          "withReason": "어떤 일이 있었는지 더 얘기해볼까?",
          "withoutReason": "무슨 일이 있었어?"
        },
        "errors": {
          "general": "죄송합니다. 일시적으로 응답을 생성할 수 없습니다. 잠시 후 다시 시도해주세요.",
          "apiLimit": "현재 많은 학생들이 이용하고 있어 잠시 대기가 필요합니다. 조금 후에 다시 시도해주세요.",
          "network": "인터넷 연결을 확인하고 다시 시도해주세요."
        },
        "teacherRequest": {
          "success": "담임선생님께 상담 요청이 전달되었습니다. 선생님께서 연락주실 때까지 기다려주세요."
        }
      },
      "notifications": {
        "emotionRecord": "감정기록 알림",
        "counseling": "상담 알림"
      },
      "recommendation": {
        "title": "오늘의 감정 메시지",
        "subtitle": "오늘 하루도 내 마음을 잘 살폈어! 내일 또 만나자!",
        "team": "마음탐험대 드림",
        "messages": {
          "morning": [
            "오늘 하루도 네 마음이 행복으로 가득 차길 바랄게!",
            "새로운 하루가 시작됐어! 오늘도 좋은 일만 가득하길!",
            "아침의 상쾌한 기분으로 하루를 시작해보자!",
            "오늘도 너의 마음이 평안하고 즐거웠으면 좋겠어!",
            "하루를 감정 기록으로 시작하는 모습이 대단해! 오늘도 행복하길!",
            "오늘 아침에도 감정 기록, 정말 잘했어! 즐거운 하루 되길 바랄게!",
            "아침에 시작하는 감정 기록, 정말 좋은 습관이야! 화이팅!",
            "하루의 시작을 감정 기록으로 시작하다니 멋진 선택이야! 좋은 하루 되길!",
            "오늘도 밝은 하루가 될 거야! 멋진 하루 보내!"
          ],
          "afternoon": [
            "오늘 남은 시간도 잘 보내길 바라! 화이팅!",
            "하루의 절반이 지났어! 남은 하루도 잘 보내자!",
            "오후에도 네 마음을 알아차리는 시간을 가져서 좋아!",
            "오늘 오후도 행복한 시간이 되길 바라!"
          ],
          "evening": [
            "오늘 하루도 수고했어! 내일은 더 좋은 일이 있을 거야!",
            "하루를 잘 마무리하고 있구나! 내일도 좋은 하루가 되길!",
            "오늘의 감정을 돌아보는 시간을 가졌네! 편안한 밤 되길 바래!",
            "오늘 하루도 네 마음을 잘 살폈어! 내일 또 만나자!"
          ]
        }
      },
      "dashboard": {
        "notRecorded": "오늘 기록한 감정이 없어요",
        "clickToRecord": "감정나침반에서 오늘의 기분을 기록해보세요"
      },
      "ui": {
        "loading": "감정 목록을 불러오는 중...",
        "error": "감정 버튼 생성 중 오류가 발생했습니다.",
        "backToDashboard": "돌아가기",
        "cancel": "취소"
      },
      "notification": {
        "recorded": "오늘의 감정을 기록했어요!",
        "details": "'{emotion}' 감정이 강도 {intensity}로 기록되었어요.",
        "noReason": "이유를 입력하지 않았어요"
      },
      "emotions": {
        "행복해": "기쁨",
        "신나": "신남",
        "뿌듯해": "뿌듯함",
        "사랑해": "사랑",
        "평범해": "평범함",
        "놀라": "놀람",
        "고민돼": "고민",
        "궁금해": "궁금함",
        "슬퍼": "슬픔",
        "화나": "화남",
        "무서워": "무서움",
        "짜증나": "짜증"
      },
      "emotionDescriptions": {
        "행복해": "기분이 좋고 즐거워요",
        "신나": "설레고 신나요",
        "뿌듯해": "마음이 차분하고 여유로워요",
        "사랑해": "재미있고 시간이 한 가요",
        "평범해": "알 수 없고 복잡해요",
        "놀라": "몰입했고 몇거움을 만들어요",
        "고민돼": "내가정하고 아쉬워해요",
        "궁금해": "알고 싶고 궁금해요",
        "슬퍼": "마음이 아프고 쓸쓸해요",
        "화나": "속이 부글부글 해요",
        "무서워": "무서워해요",
        "짜증나": "불안하고 마음이 조마조마해요"
      },
      "intensityLevels": {
        "1": "아주 약함",
        "2": "약함", 
        "3": "보통",
        "4": "강함",
        "5": "아주 강함"
      },
      "commonReasons": {
        "친구와 재미있게 놀아서": "친구와 재미있게 놀아서",
        "오늘 수업이 재밌을것 같아서": "오늘 수업이 재밌을것 같아서",
        "재미있는 활동을 했어": "재미있는 활동을 했어",
        "게임이나 활동을 해서": "게임이나 활동을 해서",
        "재미있을 것 같아서": "재미있을 것 같아서",
        "친구들과 웃으면서 지내서": "친구들과 웃으면서 지내서"
      }
    },
    "worry": {
      "title": "걱정 털어놓기",
      "description": "마음속 걱정을 털어놓아봐요",
      "todayWorry": "오늘의 걱정",
      "worryPlaceholder": "요즘 걱정되는 일이 있다면 자유롭게 적어주세요",
      "intensity": "걱정 정도",
      "solution": "해결방법",
      "solutionPlaceholder": "어떻게 하면 이 걱정이 줄어들까요?",
      "save": "저장하기",
      "aiAdvice": "AI 조언 받기"
    }
  },

  en: {
    "common": {
      "confirm": "OK",
      "cancel": "Cancel",
      "pageMessage": "This page says",
      "pleaseWait": "Please wait",
      "countUnit": " items",
      "items": "items"
    },
    "app": {
      "title": "Heart Explorers",
      "subtitle": "AI Digital Mind Growth Map"
    },
    "login": {
      "student": "Student",
      "teacher": "Teacher",
      "studentLogin": "Student Login",
      "school": "School",
      "schoolPlaceholder": "Enter your school name (e.g., Explorer Elementary)",
      "grade": "Grade",
      "class": "Class",
      "classPlaceholder": "Enter your class number (e.g., 1)",
      "number": "Number",
      "password": "Password",
      "login": "Login",
      "selectGrade": "Select",
      "selectNumber": "Select",
      "grade3": "Grade 3",
      "grade4": "Grade 4",
      "grade5": "Grade 5", 
      "grade6": "Grade 6",
      "numberSuffix": "",
      "downloadManual": "Student Manual"
    },
    "dashboard": {
      "greeting": "Hello, {name}!",
      "studentInfo": "Grade {grade}, Class {class}, Number {number}",
      "currentDate": "{dayOfWeek}, {month} {day}, {year}",
      "myRecords": "View My Records",
      "logout": "Logout",
      "logoutConfirm": "Are you sure you want to logout?",
      "logoutSuccess": "You have been logged out.",
      "logoutError": "An error occurred during logout."
    },
    "profile": {
      "title": "My Mind Exploration Records",
      "backButton": "Back",
      "tabs": {
        "emotionHistory": "Emotion Records",
        "testHistory": "Test Records",
        "badges": "My Badges",
        "settings": "Settings"
      },
      "emotionHistory": {
        "title": "Emotion Records",
        "chartTitle": "My Emotion Changes",
        "flowChart": {
          "title": "My Emotion Flow",
          "positiveEmotions": {
            "grade34": "Positive emotions (happy, comfortable, excited)",
            "grade56": "Positive emotions (happy, comfortable, excited, proud)"
          },
          "negativeEmotions": {
            "grade34": "Negative emotions (sad, angry, worried)",
            "grade56": "Negative emotions (sad, angry, worried, lonely)"
          },
          "neutralEmotions": {
            "grade34": "Neutral emotions (bored, curious, tired)",
            "grade56": "Neutral emotions (bored, curious, tired, conflicted)"
          }
        },
        "calendar": {
          "title": "My Emotion Calendar",
          "recordStats": "Recorded {recordedDays} out of {totalDays} weekdays! ({percentage}%)",
          "streakMessage": "{days} days in a row!",
          "streakGoal": "Record {currentStreak} more days to earn the {targetStreak}-day streak badge!",
          "streakBadge": "Recorded {days} weekdays in a row!",
          "streakGoalMessage": "Record {daysToGo} more days to earn the 5-day streak badge!",
          "monthGoalMessage": "Record {daysToGo} more days to earn the monthly completion badge!",
          "streakBadgeGoal": "Record {daysLeft} more days to earn the 5-day streak badge!",
          "legend": {
            "recorded": "Emotion recorded",
            "today": "Today",
            "weekend": "Weekend"
          },
          "weekdays": ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
          "congratsMessage": "Great! You've recorded emotions for 5+ consecutive days!",
          "emptyMessage": {
            "title": "No emotions recorded yet!",
            "subtitle": "Record emotions and beautiful stickers will appear on the calendar!",
            "button": "Go record emotions"
          },
          "emptyStickers": {
            "description": "No emotion records yet! Record emotions daily (excluding weekends) to collect stickers and badges.",
            "button": "Record today's emotion"
          },
          "badges": {
            "tenDays": "10 days recorded!",
            "twentyDays": "20 days recorded!"
          },
          "monthComplete": "Congratulations! You've recorded emotions on all weekdays this month!"
        },
        "summary": {
          "title": "My Emotion Summary (Past Month)",
          "topEmotion": "My most frequent emotion is",
          "emotionTypes": "My emotion types",
          "positiveEmotions": "Good feelings",
          "negativeEmotions": "Bad feelings",
          "neutralEmotions": "Neutral feelings",
          "emotionBreakdown": "How often did I feel each emotion?",
          "dayCount": "{count} days",
          "percentage": "{percentage}%",
          "totalDays": "{count} out of {total} days"
        },
        "diary": {
          "title": "My Emotion Diary (Past Month)",
          "timeLabels": {
            "today": "Today",
            "yesterday": "Yesterday",
            "daysBefore": "{days} days ago",
            "weeksBefore": "{weeks} weeks ago",
            "monthsBefore": "{months} months ago"
          },
          "intensityLabels": {
            "veryWeak": "Very Weak",
            "weak": "Weak",
            "normal": "Normal",
            "strong": "Strong",
            "veryStrong": "Very Strong"
          }
        },
        "emotions": {
          "편안해": "Comfortable",
          "피곤해": "Tired",
          "행복해": "Happy", 
          "슬픔": "Sadness",
          "공급해": "Surprised",
          "기대됨": "Excited",
          "기대돼": "Excited",
          "뿌듯해": "Proud",
          "지루해": "Bored",
          "궁금해": "Curious",
          "고민돼": "Worried",
          "슬퍼": "Sad",
          "화가 나": "Angry",
          "걱정돼": "Anxious",
          "외로워": "Lonely"
        },
        "statsTitle": "Emotion Statistics",
        "aiAnalysisTitle": "AI Emotion Analysis (Past Month)",
        "aiAnalysisLoading": "AI is analyzing emotions...",
        "noRecords": {
          "title": "No emotion records yet",
          "subtitle": "No emotions recorded yet!",
          "todayQuestion": "How are you feeling today?",
          "recordAdvice": "Record your first emotion!",
          "button": "Record First Emotion"
        },
        "features": {
          "stats": "Emotion Statistics",
          "calendar": "Emotion Calendar",
          "aiAnalysis": "AI Analysis"
        },
        "intensity": "Intensity",
        "monthlyNoRecords": {
          "title": "No emotion records in the past month!",
          "subtitle": "Record today's emotions.",
          "button": "Record Emotion"
        },
        "loadingError": "Error loading emotion records.",
        "loadingText": "Loading emotion records...",
        "statsMessage": "Beautiful statistics will appear here when you record today's emotions!"
      },
      "testHistory": {
        "title": "Test Records",
        "sct": {
          "title": "SCT Test Records",
          "subtitle": "Thought Explorer Notebook",
          "loading": "Loading Thought Explorer Notebook test records...",
          "noRecords": "No completed Thought Explorer Notebook tests yet",
          "testTitle": "Thought Explorer Notebook Test",
          "loadingError": "Error loading Thought Explorer Notebook test records.",
          "description": "A test where you express your thoughts by completing sentences!",
          "resultDescription": "Records of expressing thoughts by completing sentences.",
          "summaryTitle": "Thought Explorer Notebook"
        },
        "myTestRecords": "My Test Records",
        "testCompleted": "Test Completed!",
        "viewResults": "View Results",
        "count": "Total {count}",
        "htp": {
          "title": "HTP Test Records",
          "subtitle": "Mind Art Journey",
          "loading": "Loading Mind Art Journey test records...",
          "noRecords": "No completed Mind Art Journey tests yet",
          "testTitle": "Mind Art Journey Test",
          "loadingError": "Error loading Mind Art Journey test records.",
          "description": "Express your mind by drawing house, tree, and person!",
          "resultDescription": "Records of expressing your mind through house, tree, and person drawings.",
          "summaryTitle": "Mind Art Journey"
        },
        "personality": {
          "title": "Personality Explorer Test Records",
          "subtitle": "Personality Explorer",
          "loading": "Loading Personality Explorer test records...",
          "noResults": "No completed Personality Explorer tests yet.",
          "noRecords": "No completed Personality Explorer tests yet",
          "encourage": "Start the Personality Explorer test from the dashboard!",
          "testTitle": "Personality Explorer Test",
          "loadingError": "Error loading Personality Explorer test records.",
          "description": "Explore your personality traits through 60 questions!",
          "resultDescription": "Records of exploring your personality traits through 60 questions.",
          "summaryTitle": "Personality Explorer"
        },
        "relationship": {
          "title": "Friendship Map Test",
          "subtitle": "Friendship Map",
          "loading": "Loading Friendship Map test records...",
          "noRecords": "No completed Friendship Map tests yet",
          "testTitle": "Friendship Map Test",
          "loadingError": "Error loading Friendship Map test records.",
          "description": "A test to explore relationships with friends!",
          "resultDescription": "Records of exploring relationships with friends.",
          "summaryTitle": "Friendship Map",
          "testName": "Friendship Map Test",
          "sectionDescription": "A special time to explore relationships with friends."
        },
        "common": {
          "myTestRecords": "My Test Records",
          "testCompleted": "Test Completed!",
          "completed": "completed",
          "peopleUnit": " people",
          "viewResults": "View Results",
          "itemsCount": " items",
          "classParticipation": "Our Class Participation Status",
          "allCompleted": "All friends in our class have completed!",
          "participationRate": "{completed}/{total} students ({percent}%) in our class completed",
          "waitingForFriends": "Please wait for friends to participate",
          "dateFormat": {
            "year": "",
            "month": "",
            "day": ""
          }
        }
      },
      "badges": {
        "title": "🏅 My Badge Collection",
        "loading": "Loading badge information...",
        "earned": "Earned Badges",
        "notEarned": "Next Goals",
        "progressText": "{earnedCount} earned / {totalCount} total",
        "noBadges": {
          "title": "No badges earned yet!",
          "subtitle": "Record emotions to earn your first badge.",
          "button": "Record Emotions"
        },
        "earnedDate": "Earned: {date}",
        "today": "Today",
        "newBadge": "NEW!",
        "retryButton": "Try Again",
        "badgeList": {
          "first-step": { "name": "First Step Badge", "description": "First emotion recorded!", "hint": "Record an emotion once to earn!" },
          "consecutive-3-days": { "name": "3-Day Streak Badge", "description": "3 consecutive weekdays recorded!", "hint": "Record for 3 consecutive weekdays to earn!" },
          "consecutive-5-days": { "name": "5-Day Streak Badge", "description": "5 consecutive weekdays recorded!", "hint": "Record for 5 consecutive weekdays to earn!" },
          "consecutive-10-days": { "name": "10-Day Streak Badge", "description": "10 consecutive weekdays recorded!", "hint": "Record for 10 consecutive weekdays to earn!" },
          "total-10-days": { "name": "10-Day Achievement Badge", "description": "Total 10 days recorded!", "hint": "Record for a total of 10 days to earn!" },
          "total-20-days": { "name": "20-Day Achievement Badge", "description": "Total 20 days recorded!", "hint": "Record for a total of 20 days to earn!" },
          "total-40-days": { "name": "40-Day Achievement Badge", "description": "Total 40 days recorded!", "hint": "Record for a total of 40 days to earn!" },
          "total-60-days": { "name": "60-Day Achievement Badge", "description": "Total 60 days recorded!", "hint": "Record for a total of 60 days to earn!" },
          "total-80-days": { "name": "80-Day Achievement Badge", "description": "Total 80 days recorded!", "hint": "Record for a total of 80 days to earn!" },
          "total-100-days": { "name": "100-Day Achievement Badge", "description": "Total 100 days recorded!", "hint": "Record for a total of 100 days to earn!" },
          "total-150-days": { "name": "150-Day Achievement Badge", "description": "Total 150 days recorded!", "hint": "Record for a total of 150 days to earn!" },
          "emotion-diversity": { "name": "Emotion Diversity Badge", "description": "All 9 emotions recorded!", "hint": "Record all 9 emotions to earn!" },
          "emotion-explorer": { "name": "Emotion Explorer Badge", "description": "6+ emotions recorded!", "hint": "Record 6 or more emotions to earn!" },
          "happy-master": { "name": "Happy Master Badge", "description": "Happy recorded 15 times!", "hint": "Record happy emotion 15 times to earn!" },
          "calm-master": { "name": "Calm Master Badge", "description": "Comfortable recorded 10 times!", "hint": "Record comfortable emotion 10 times to earn!" },
          "excited-expert": { "name": "Excitement Expert Badge", "description": "Excited recorded 10 times!", "hint": "Record excited emotion 10 times to earn!" },
          "boredom-overcome": { "name": "Boredom Overcome Badge", "description": "Bored recorded 5 times!", "hint": "Record bored emotion 5 times to earn!" },
          "curiosity-finder": { "name": "Curiosity Finder Badge", "description": "Curious recorded 8 times!", "hint": "Record curious emotion 8 times to earn!" },
          "rest-needed": { "name": "Rest Needed Badge", "description": "Tired recorded 5 times!", "hint": "Record tired emotion 5 times to earn!" },
          "sadness-understanding": { "name": "Sadness Understanding Badge", "description": "Sad recorded 5 times!", "hint": "Record sad emotion 5 times to earn!" },
          "anger-control": { "name": "Anger Control Badge", "description": "Angry recorded 5 times!", "hint": "Record angry emotion 5 times to earn!" },
          "worry-release": { "name": "Worry Release Badge", "description": "Worried recorded 5 times!", "hint": "Record worried emotion 5 times to earn!" },
          "emotion-controller": { "name": "Emotion Controller Badge", "description": "Negative→Positive emotion change!", "hint": "Record positive emotion after negative to earn!" },
          "mood-changer": { "name": "Mood Changer Badge", "description": "Same day emotion change!", "hint": "Change emotion positively on same day to earn!" },
          "monthly-completion": { "name": "Monthly Completion Badge", "description": "All weekdays in a month!", "hint": "Record all weekdays in a month to earn!" }
        }
      },
      "settings": {
        "title": "Settings",
        "theme": {
          "title": "Customize My Screen",
          "colorLabel": "Select Color Theme",
          "avatarLabel": "Select My Character",
          "saveButton": "Save My Theme",
          "colors": {
            "mint": "Mint",
            "blue": "Blue",
            "purple": "Purple",
            "orange": "Orange",
            "pink": "Pink",
            "green": "Green",
            "red": "Red"
          }
        },
        "password": {
          "title": "Change Password",
          "currentPassword": "Current Password",
          "currentPasswordPlaceholder": "Current password",
          "newPassword": "New Password",
          "newPasswordPlaceholder": "New password",
          "confirmPassword": "Confirm New Password",
          "confirmPasswordPlaceholder": "Enter new password again",
          "changeButton": "Change Password"
        },
        "userInfo": {
          "title": "View My Information",
          "school": "School",
          "gradeClass": "Grade/Class",
          "name": "Name",
          "editButton": "Edit",
          "saveButton": "Save",
          "cancelButton": "Cancel",
          "activityTitle": "My Mind Exploration Status",
          "emotionCount": "Emotion Records",
          "testCount": "Tests Completed",
          "postCount": "Worry Sharing",
          "htpTitle": "Mind Art Journey",
          "sctTitle": "Thought Explorer Notebook",
          "personalityTitle": "Personality Explorer",
          "friendshipTitle": "Friendship Map",
          "gradeText": "Grade",
          "classText": "Class"
        },
        "appInfo": {
          "title": "App Information",
          "appName": "App Name",
          "version": "Version",
          "developer": "Developer",
          "appNameValue": "Mind Explorer Team",
          "versionValue": "1.0.0",
          "developerValue": "Mind Explorer Development Team"
        }
      }
    },
    "modules": {
      "emotion": {
        "title": "Emotion Compass",
        "description": "Record today's feelings"
      },
      "emotionLearning": {
        "title": "Learn Emotions",
        "description": "Learn words for feelings"
      },
      "sct": {
        "title": "Thought Explorer Notebook", 
        "description": "Explore your mind with sentence completion test"
      },
      "htp": {
        "title": "Mind Art Journey",
        "description": "Express your mind through drawing"
      },
      "worry": {
        "title": "Worry Telescope",
        "description": "Share and solve your worries"
      },
      "personality": {
        "title": "Personality Explorer",
        "description": "Explore your personality traits"
      },
      "friendship": {
        "title": "Friendship Map",
        "description": "Learn about your relationships with friends",
        "reanalysis": {
          "confirmMessage": "🔄 Would you like to re-analyze the results?\n\nThe results will be updated with new analysis.",
          "analyzing": "Re-analyzing Friendship Map...",
          "success": "✅ Re-analysis completed!\nPlease check the new results.",
          "error": "❌ An error occurred during re-analysis.\nPlease try again later."
        },
        "intro": {
          "title": "Let's explore the Friendship Map!",
          "description1": "This test is a special time to learn about relationships with your classmates.",
          "startButton": "Start Test",
          "description2": "Choose friends you'd like to be with in 6 different situations and discover your unique relationship style!",
          "methodTitle": "How to Take the Test",
          "methodDescription1": "Select friends for each situation.",
          "methodDescription2": "If no friends fit the situation, you can choose \"None\".",
          "methodDescription3": "There are no right or wrong answers! Just choose with your honest feelings.",
          "startButton": "Start Test"
        },
        "questions": {
          "study": {
            "title": "Friends who help with studying",
            "description": "Choose friends who help with homework or explain things well when studying. (Max 2)",
            "instruction": "Choose friends who are helpful and good to study with!"
          },
          "play": {
            "title": "Friends who are fun to play with",
            "description": "Choose friends you can have fun playing games or activities with during break time or after school. (Max 3)",
            "instruction": "Choose friends who are fun and enjoyable to spend time with!"
          },
          "support": {
            "title": "Trustworthy and helpful friends",
            "description": "Choose friends who help or comfort you when you have difficulties. (Max 2)",
            "instruction": "Choose reliable friends you can always count on for help!"
          },
          "leader": {
            "title": "Friends with leadership",
            "description": "Choose friends who have leadership skills and can lead the class well. (Max 2)",
            "instruction": "Choose friends with leadership who can guide the class well!"
          },
          "creative": {
            "title": "Creative friends with good ideas",
            "description": "Choose friends who come up with new ideas and think creatively. (Max 2)",
            "instruction": "Choose creative friends who come up with great new ideas!"
          },
          "trust": {
            "title": "Most trusted friend",
            "description": "Choose the friend you trust most and can share secrets with. (Max 2)",
            "instruction": "Choose the friend you trust most and can talk to sincerely!"
          },
          "avoid": {
            "title": "Friends you don't want to play with",
            "description": "If there are friends you'd rather not spend time with during break or group activities, please select them (optional)",
            "instruction": "Please answer honestly. This information helps teachers create a better classroom environment."
          }
        },
        "ui": {
          "noneOption": "❌ No friends fit this situation",
          "noneSelected": "You selected that no friends fit this situation.",
          "selectedCount": "selected",
          "nextButton": "Next",
          "previousButton": "Previous",
          "completeButton": "Complete",
          "analyzing": "Analyzing...",
          "backToDashboard": "🏠 Back to Home"
        },
        "progress": {
          "label": "Progress:",
          "stepFormat": "Step {current}/{total}",
          "percentFormat": "{percent}% ({stepText})"
        },
        "categories": {
          "study": "Study Together Friends",
          "play": "Play Together Friends",
          "support": "Helpful Friends",
          "leader": "Leadership Friends",
          "trust": "Trustworthy Friends",
          "avoid": "Friends you don't want to play with"
        },
        "alreadyCompleted": {
          "title": "You've already completed this month's test!",
          "description1": "The Friendship Map test can only be taken once per month.",
          "description2": "Please try again next month!",
          "confirmButton": "OK"
        }
      },
      "relationship": {
        "complete": {
          "title": "Test Complete!",
          "description1": "Great job! Thank you for answering honestly.",
          "description2": "Now check your relationship style and friend recommendations!",
          "analyzeButton": "🔍 View Analysis Results",
          "allCompleted": "All classmates have participated!",
          "participationStatus": "Currently {completed} out of {total} students have participated",
          "completionRate": "{percent}% Complete",
          "waitingMessage": "Please wait until all friends participate!",
          "encourageMessage": "Encourage your friends to participate for better results.",
          "backToDashboard": "🏠 Back to Home"
        },
        "alreadyCompleted": {
          "title": "You've already completed this month's test!",
          "description1": "We recommend taking the Friendship Map test once per month.",
          "description2": "You can wait until next month or retake it now.",
          "nextMonthButton": "Wait for Next Month",
          "retakeButton": "Retake Test",
          "confirmButton": "OK"
        },
        "result": {
          "title": "{name}'s Friendship Map Test Results",
          "testDate": "Test Date: {date}",
          "myRelationshipStyle": "My Friendship Relationship Style Discovery",
          "specialAbilities": "My Special Abilities:",
          "recommendedActions": "Activities I Can Do Well:",
          "friendshipTipsTitle": "This Month's Relationship Growth Story",
          "myStyleLabel": "My Style",
          "practiceMethodsTitle": "This Month's Practice Methods:",
          "growthSuggestionsTitle": "To Grow More:",
          "relationshipGoalTitle": "My Personal Friendship Goals",
          "relationshipGoals": {
            "bridge_builder": "This month, connect different friends more naturally",
            "reliable_supporter": "This month, become a stronger support for friends in difficult times",
            "creative_leader": "This month, successfully complete one new and creative activity with friends",
            "warm_friend": "This month, communicate with friends with deeper and more sincere hearts",
            "growing_sprout": "This month, gradually build new friendships one by one",
            "cheerful_companion": "This month, create more joyful memories with friends",
            "quiet_sage": "This month, give warmer and wiser advice to friends",
            "active_explorer": "This month, experience new challenges and adventures with friends",
            "caring_angel": "This month, care for friends more attentively and warmly",
            "balanced_harmonizer": "This month, build balanced and harmonious relationships with all friends"
          },
          "growthStoryTitle": "Encouragement Message for You",
          "encouragementTitle": "Encouragement Message for You",
          "encouragementMessage": "The most important thing in friendships is sincerity! You are already a precious person to your friends, and you are connected to them in your own special way. Sometimes it may be difficult, but those moments are all precious experiences that help you grow more. Have confidence and make many happy memories with your friends! You are a really wonderful friend! 💖",
          "newFriendRecommendations": "New Friend Recommendations",
          "recommendationIntro": "We recommend new friends by combining your Friendship Map and Personality Explorer results!",
          "recommendationSubtitle": "Make new connections!",
          "recommendedFriends": "Recommended Friends",
          "recommendedFriendsDesc": "These are friends who match well with you that you can newly discover!",
          "compatibilityScore": "Compatibility {score}%",
          "approachTips": "How to Become Friends",
          "personalityPromptTitle": "Complete the Personality Explorer Test!",
          "personalityPromptDesc": "You can get more accurate friend recommendations by completing both the Friendship Map and Personality Explorer!",
          "personalityPromptButton": "Go to Personality Explorer",
          "backToDashboard": "🏠 Back to Student Dashboard",
          "comprehensiveRecommendationGenerating": "Generating Comprehensive Friend Recommendations...",
          "comprehensiveRecommendationReady": "Comprehensive Friend Recommendations Ready!",
          "participationStatus": "{completed} out of {total} students ({percent}%) in our class have completed the Personality Explorer!",
          "generatingRecommendations": "We'll generate friend recommendations by combining Friendship Map and Personality Explorer results!",
          "pleaseWait": "Please wait a moment...",
          "recommendationCriteria": "Recommendation Criteria: Friendship Patterns (30%) + Personality Compatibility (50%) + Relationship Development Potential (20%) = Comprehensive Analysis",
          "insufficientData": "Enough friends have participated, but there's currently insufficient friend data for recommendations.",
          "tryAgainLater": "Please wait a bit more and check again!",
          "reanalyzeButton": "Reanalyze",
          "compatibilityLevels": {
            "perfect": "Perfect Match",
            "veryGood": "Very Good Match",
            "good": "Good Match",
            "decent": "Decent Match"
          },
          "approachTips": "How to Become Friends",
          "titleSuffix": "'s Friendship Map Test Results",
          "testDateLabel": "Test Date"
        }
      },
      "kfd": {
        "title": "Our Family Drawing Adventure",
        "description": "Share your heart through family drawings"
      }
    },
    "emotion": {
      "selectMood": "Please select today's main feeling",
      "selectIntensity": "Select the intensity of your chosen emotion",
      "weak": "Weak",
      "normal": "Normal", 
      "strong": "Strong",
      "reason": "Please write the reason",
      "save": "Save",
      "dashboard": {
        "notRecorded": "No emotion recorded today",
        "clickToRecord": "Record today's mood with Emotion Compass"
      },
      "notification": {
        "recorded": "Emotion recorded!"
      },
      "counseling": {
        "requestInProgress": "Counseling Request in Progress...",
        "requestSuccess": "Your counseling request has been sent to your homeroom teacher. Please wait for your teacher to contact you.",
        "requestError": "An error occurred while sending counseling request.",
        "pleaseWait": "Please wait.",
        "confirm": "OK"
      }
    },
    "common": {
      "save": "Save",
      "cancel": "Cancel",
      "confirm": "Confirm",
      "delete": "Delete",
      "close": "Close",
      "retry": "Try Again",
      "retryMessage": "Please try again.",
      "loading": "Loading...",
      "error": "Error",
      "success": "Success",
      "next": "Next",
      "today": "Today",
      "yesterday": "Yesterday",
      "week": "Week",
      "month": "Month",
      "year": "Year"
    },
    "dayOfWeek": {
      "일": "Sunday",
      "월": "Monday",
      "화": "Tuesday", 
      "수": "Wednesday",
      "목": "Thursday",
      "금": "Friday",
      "토": "Saturday"
    },
    "monthNames": [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ],
    "htp": {
      "title": "Mind Art Journey",
      "description": "Draw house-tree-person pictures to explore your mind",
      "intro": {
        "title": "🎨 Welcome to the Mind Art Journey Adventure!",
        "description1": "This adventure is a special journey to discover your mind by drawing house, tree, and person pictures!",
        "description2": "Drawing skills don't matter at all! Just draw with your heart!",
        "stepHouse": "House Adventure",
        "stepTree": "Tree Adventure", 
        "stepPerson": "Person Adventure",
        "startButton": "Start Adventure"
      },
      "drawing": {
        "ready": "Preparing",
        "drawOption": "🎨 Draw Directly",
        "uploadOption": "📤 Upload Drawing",
        "penTool": "Pen",
        "eraserTool": "Eraser",
        "clearCanvas": "Clear",
        "nextStep": "Next Step",
        "backToDashboard": "Back to Dashboard",
        "fileUpload": "Select Drawing File",
        "dragDrop": "Drag your drawing here or click to upload",
        "supportedFormats": "Supported formats: JPG, PNG (max 5MB)",
        "timeEstimate": "⏱️ Estimated Time: 5-10 minutes",
        "titles": {
          "house": "🏠 First Adventure: Draw a House",
          "tree": "🌳 Second Adventure: Draw a Tree",
          "person": "👤 Third Adventure: Draw a Person"
        },
        "progress": {
          "stages": {
            "1": "Draw House",
            "2": "House Questions", 
            "3": "Draw Tree",
            "4": "Tree Questions",
            "5": "Draw Person", 
            "6": "Person Questions"
          },
          "stageText": "stage"
        }
      },
      "instructions": {
        "house": {
          "title": "🏠 First Adventure: Draw a House",
          "instruction": "{studentName}, mind explorer! Let's draw a house!",
          "subtext": "Any kind of house is fine! Draw freely!",
          "guide": "🎨 Drawing skills don't matter! Just draw with your heart!"
        },
        "tree": {
          "title": "🌳 Second Adventure: Draw a Tree",
          "instruction": "Now let's draw a tree!",
          "subtext": "Any tree is good! Draw freely!",
          "guide": "🌿 Draw the tree that comes to your mind!"
        },
        "person": {
          "title": "👤 Third Adventure: Draw a Person",
          "instruction": "Finally, let's draw a person!",
          "subtext": "Any person is good, so draw carefully!",
          "guide": "✨ Try to draw like a real person!"
        }
      },
      "buttons": {
        "nextStep": "Next Step",
        "backToDashboard": "Back to Dashboard",
        "complete": "Complete",
        "submit": "Submit",
        "retry": "Draw Again",
        "clearCanvas": "Clear"
      },
      "questions": {
        "title": "Please answer the questions",
        "description": "Please answer a few questions about your drawing"
      },
      "result": {
        "title": "Analysis Result",
        "analyzing": "Analyzing your drawing...",
        "complete": "Analysis is complete!"
      }
    },
    "personality": {
      "intro": {
        "title": "Welcome to Personality Explorer!",
        "description1": "This test helps you discover your personality traits.",
        "description2": "Please answer 60 questions honestly. There are no right or wrong answers!",
        "exampleTitle": "How to Answer",
        "example1": "Read each question and choose how well it describes you.",
        "example2": "✅ Strongly Agree ~ ❌ Strongly Disagree",
        "startButton": "Start Test"
      },
      "question": {
        "progressLabel": "Progress: ",
        "previous": "Previous",
        "next": "Next",
        "complete": "Finish",
        "backToDashboard": "Back to Dashboard",
        "pleaseSelectAnswer": "Please select an answer."
      },
      "complete": {
        "title": "You have completed the Personality Explorer test!",
        "description1": "Great job! Thank you for answering honestly.",
        "description2": "Tap the analyze button to view your results!",
        "analyzeButton": "Analyze Results"
      },
      "ui": {
        "backToDashboard": "Back"
      },
      "result": {
        "summaryTitle": "Personality Summary",
        "overallScore": "Overall Score",
        "areStrengths": "strengths",
        "writeReflectionAlert": "📝 Please complete the reflection journal to return to the dashboard!",
        "incompleteFields": "Items to complete:",
        "minCharacters": "Please write at least 5 characters for each item.",
        "saved": "Reflection journal saved.",
        "saveError": "Error while saving reflection journal."
      },
      "dimensions": {
        "extraversion": "Extraversion",
        "conscientiousness": "Conscientiousness",
        "agreeableness": "Agreeableness",
        "neuroticism": "Emotional Stability",
        "openness": "Openness"
      },
      "insight": {
        "facetTitle": "A closer look at your personality",
        "strengthsTitle": "What stands out most",
        "level": { "high": "High", "mid": "Medium", "low": "Low" },
        "reliabilityTitle": "How much can we trust this result?",
        "reliabilityHigh": "You can trust this result",
        "reliabilityHighDesc": "You read each question carefully and answered consistently. Feel free to use this result.",
        "reliabilityMedium": "Use this result as a reference",
        "reliabilityMediumDesc": "Your answering habits may make the result a little different from your real self. Check the reasons below.",
        "reliabilityLow": "It would be good to retake the test",
        "reliabilityLowDesc": "Your answer pattern suggests this result may not match your real personality. Try again slowly when you feel relaxed.",
        "reasons": {
          "straightline": "You chose the same answer many times in a row",
          "midrate": "You chose 'Neutral' very often",
          "extreme": "You mostly chose only the two end answers",
          "acquiescence": "Many answers leaned to one side regardless of the question",
          "inconsistent": "You gave similar answers to opposite questions",
          "missing": "Some questions were left unanswered"
        },
        "facets": {
          "sociability": { "name": "Sociability", "high": "You gain energy from being with friends" },
          "assertiveness": { "name": "Assertiveness", "high": "You can express your ideas clearly" },
          "energy": { "name": "Energy", "high": "You are full of energy and enjoy being active" },
          "compassion": { "name": "Compassion", "high": "You notice friends' feelings and help them" },
          "respectfulness": { "name": "Respectfulness", "high": "You are polite and good at resolving conflicts" },
          "trust": { "name": "Trust", "high": "You have a warm heart that trusts people" },
          "organization": { "name": "Organization", "high": "You keep your things and tasks in order" },
          "productiveness": { "name": "Productiveness", "high": "You finish tasks without putting them off" },
          "responsibility": { "name": "Responsibility", "high": "You keep your duties and promises" },
          "anxiety": { "name": "Anxiety", "high": "You tend to worry often" },
          "depression": { "name": "Low mood", "high": "You have days when you feel down" },
          "volatility": { "name": "Emotional ups and downs", "high": "You feel big changes in your mood" },
          "curiosity": { "name": "Curiosity", "high": "You dig into things you wonder about" },
          "aesthetics": { "name": "Aesthetic sense", "high": "Beautiful things move your heart" },
          "imagination": { "name": "Creative imagination", "high": "You imagine and create new things" }
        }
      },
      "questions": [
        "I make new friends easily",
        "When a friend is having a hard time, I want to help them",
        "I keep my desk and belongings neat",
        "I often have things that worry me",
        "Learning new things is fun for me",
        "Being with my friends gives me energy",
        "If a friend is sad, I go over and comfort them",
        "I get my school things ready in advance",
        "I get very nervous before a test or a presentation",
        "When I'm curious about something, I look it up myself",
        "I talk first even to kids I have just met",
        "I feel concerned when I see a sick friend or animal",
        "Before starting a task, I think about what order to do it in",
        "I often feel anxious that something bad might happen",
        "I wonder \"why is that?\" about all kinds of things",
        "I'd rather spend time quietly by myself than play in a group",
        "I'm not very interested in what happens to other kids",
        "I often forget where I put things and have to look for them",
        "Even when something worries me, I soon feel at ease again",
        "When something I don't know comes up, I'm not very curious about it",
        "In group work, I share my ideas first",
        "I listen to a friend's opinion to the end even when I think differently",
        "I start my tasks right away without putting them off",
        "Sometimes I feel down or sad for no reason",
        "Beautiful pictures or music really move my heart",
        "I speak confidently even when presenting in front of many people",
        "After a fight with a friend, I try to make up first",
        "Once I start something, I finish it",
        "When things go wrong, I feel like it's because I'm no good",
        "I sometimes gaze at beautiful scenes in nature for a long time",
        "I often take the lead when playing with friends",
        "I try to speak politely to grown-ups and friends",
        "I finish my homework and tasks within the set time",
        "Some days I have no energy and don't feel like doing anything",
        "I like art activities such as singing, drawing, and dancing",
        "Even when I have something to say, I usually stay quiet instead of speaking up",
        "I often argue with my friends",
        "When I don't feel like doing something, I often just do it carelessly",
        "I feel calm and at ease almost all the time",
        "I'm not very interested in pictures or music",
        "Moving around and active games make me excited",
        "I believe my friends will keep their promises to me",
        "I remember and carry out my classroom duties",
        "My mood often changes all of a sudden",
        "I like making up my own stories or drawings",
        "I can stay active and lively all day without getting tired",
        "I think most people are good at heart",
        "I keep the promises I make to my friends",
        "When I get angry, it's hard for me to calm down myself",
        "I enjoy imagining new things in my head",
        "When something exciting happens, I show my feelings out loud",
        "I can lend my things to my friends",
        "If I find a mistake in my work, I fix it myself",
        "Little things often make me irritated",
        "I often come up with new ideas different from others",
        "I prefer quiet activities over lively ones",
        "I often suspect that others might trick me",
        "I often forget the jobs I am supposed to do",
        "Even when something upsets me, I feel okay again soon",
        "I'd rather stick to my usual way than try a new way"
      ],
      "confirmExit": "Do you want to stop the Personality Explorer test and return to the dashboard?\n\n⚠️ Warning: All your progress will be deleted.\n\nDo you want to continue?",
      "responseOptions": {
        "1": "Strongly Disagree",
        "2": "Disagree",
        "3": "Neutral", 
        "4": "Agree",
        "5": "Strongly Agree"
      },
      "progress": {
        "label": "Progress: ",
        "questionUnit": "question",
        "of": "/"
      },
      "analysis": {
        "preparing": "Preparing personality analysis results",
        "aiGenerating": "AI is generating personalized analysis...",
        "completionMessage": "We'll show you the complete results once all analysis is finished!",
        "steps": {
          "basicAnalysis": "Analyzing basic personality traits...",
          "comprehensiveAnalysis": "Generating comprehensive personality analysis...",
          "recommendations": "Analyzing personalized activity recommendations...",
          "friendAdvice": "Generating peer relationship advice...",
          "traitDescriptions": "Completing detailed personality trait descriptions...",
          "complete": "Analysis complete! Preparing results..."
        }
      },
      "results": {
        "comprehensiveAnalysis": "Comprehensive Personality Analysis",
        "big5Analysis": "Big 5 Personality Analysis",
        "traitDetails": "Detailed Personality Traits Analysis",
        "recommendations": "Personalized Activity Recommendations",
        "friendAdvice": "Peer Relationship Advice",
        "reflection": "My Personality Reflection Journal"
      },
      "traits": {
        "extraversion": "Outgoing Personality",
        "agreeableness": "Kind Personality",
        "conscientiousness": "Organized Personality",
        "neuroticism": "Emotionally Rich Personality",
        "openness": "Creative Personality",
        "emotionalStability": "Calm Personality",
        "labels": {
          "introversion": "Quiet Personality",
          "extraversion": "Outgoing Personality",
          "uncooperative": "Independent Personality",
          "cooperative": "Kind Personality", 
          "unplanned": "Flexible Personality",
          "planned": "Organized Personality",
          "unstable": "Emotionally Rich Personality",
          "stable": "Calm Personality",
          "conservative": "Traditional Personality",
          "open": "Creative Personality"
        }
      },
      "traitExplanations": {
        "extraversion": "🎉 How much you love playing with friends and being energetic!",
        "agreeableness": "🤝 How much you like helping friends and being together!",
        "conscientiousness": "📚 How well you make plans and keep promises!",
        "neuroticism": "😌 How calm you stay and how well you handle worries!",
        "openness": "🚀 How much you love learning new things and using imagination!"
      },
      "traitDescriptions": {
        "extraversion": "Shows whether you prefer being with friends or having quiet time alone",
        "agreeableness": "Shows how you get along with friends and how much you help them",
        "conscientiousness": "Shows how well you do homework, keep promises, and stay organized",
        "neuroticism": "Shows how well you handle worries and stress when things get tough",
        "openness": "Shows how much you enjoy learning new things and using your imagination"
      },
        "reflection": {
          "title": "Personality Explorer Reflection Journal",
          "subtitle": "What do you think after seeing the test results? Please freely write about what you newly learned or felt about your personality",
          "question1": "What was the most surprising part of your personality analysis results?",
          "question2": "What aspects of yourself would you like to develop more?",
          "placeholder1": "e.g.) I think it really revealed my personality well...",
          "placeholder2": "e.g.) I want to reduce the stress of trying to be perfect and think more freely...",
          "saveSuccess": "Reflection journal has been saved!",
          "saveButton": "← Save and Return to Student Dashboard"
        },
        "disclaimer": {
          "title": "This result is reference material helped by AI!",
          "items": [
            "This test result is reference material to help you <span style=\"color: #007bff; font-weight: 500;\">understand</span> yourself better",
            "If you need accurate counseling, please talk to your teacher or a <span style=\"color: #007bff; font-weight: 500;\">professional counselor</span>",
            "If you have any questions, please feel free to <span style=\"color: #007bff; font-weight: 500;\">ask</span> your homeroom teacher anytime"
          ]
        },
        "reanalysis": {
          "confirmMessage": "🔄 Do you want to reanalyze the results?\n\nThe results will be updated with new analysis.",
          "loadingMessage": "Reanalyzing results...",
          "successMessage": "📊 Reanalysis completed!\n\nUpdated with new analysis results.",
          "errorMessage": "An error occurred during reanalysis: {error}\n\nPlease try taking the test again."
        },
      "fallbacks": {
        "comprehensiveAnalysis": "It is important to understand your characteristics and grow through personalized personality analysis.",
        "recommendations": "It is effective to demonstrate your potential through various activities that match your personality.",
        "friendAdvice": "Mutual understanding and cooperation are important for forming harmonious relationships with peers.",
        "traitTip": "Find ways to understand your characteristics and get along harmoniously with others."
      },
      "levels": {
        "very_high": "Very High",
        "high": "High", 
        "somewhat_high": "Somewhat High",
        "average": "Average",
        "somewhat_low": "Somewhat Low",
        "low": "Low",
        "very_low": "Very Low"
      },
      "header": {
        "title": "'s Personality Explorer Results",
        "testDate": "Test Date:",
        "retakeButton": "🔄 Re-analyze"
      },
      "recommendations": {
        "categories": {
          "creative": "Arts\n& Crafts",
          "physical": "Physical\nActivities", 
          "learning": "Fun\nLearning"
        },
        "defaultTitles": {
          "creative": "My Creative Making",
          "physical": "Fun Body Play",
          "learning": "Personalized Learning"
        },
        "defaultDescriptions": {
          "creative": "Develop your imagination through creative activities like coloring, crafting, and drawing.",
          "physical": "Try fun physical activities like dancing, playing games, and exercising.",
          "learning": "Learn new things in fun ways through quizzes, reading, and experiments."
        }
      }
    },
    "sct": {
      "title": "Thought Explorer Notebook",
      "description": "Explore your mind with sentence completion test",
      "intro": {
        "title": "Welcome to Thought Explorer Notebook!",
        "description1": "This activity is about freely expressing your thoughts by completing sentences.",
        "description2": "There are no right answers. Just write down whatever comes to mind honestly!",
        "exampleTitle": "Examples",
        "example1": "\"My mom is...\" → \"My mom is really good at cooking.\"",
        "example2": "\"The best time at school is...\" → \"The best time at school is recess when I play with friends.\"",
        "startButton": "Start"
      },
      "question": {
        "progressLabel": "Progress: ",
        "placeholder": "Complete the sentence by describing your thoughts, feelings, and reasons in detail. It doesn't have to be just one sentence.",
        "previous": "Previous",
        "next": "Next",
        "complete": "Complete",
        "backToDashboard": "Back to Dashboard",
        "starting": "Starting...",
        "questionsOf": "questions/total",
        "questionsTotal": "questions)"
      },
      "complete": {
        "title": "You've completed all questions!",
        "description1": "Great job! Thank you for answering honestly.",
        "description2": "Click the analyze results button to check your results!",
        "analyzeButton": "Analyze Results"
      },
      "validation": {
        "title": "Please write more details in your Thought Explorer Notebook!",
        "mainMessage1": "🤔 It's difficult to provide accurate analysis with the current answers.",
        "mainMessage2": "Could you please add more details to your answers for a more accurate mind analysis?",
        "suggestionTitle": "✨ Try thinking about each sentence like this!",
        "suggestion1": "Complete with short sentences rather than just one word",
        "suggestion2": "Express your honest thoughts and feelings",
        "suggestion3": "Write reasons why you think that way, not just 'good' or 'bad'",
        "suggestion4": "Think of specific situations or experiences",
        "retryButton": "🔄 Add More Details"
      },
      "reflection": {
        "incompleteAlert": "📝 You must complete all reflection journal entries to finish the test!",
        "requiredItems": "Items that need to be completed:",
        "minCharacters": "Please write at least 5 characters for each item.",
        "incompleteSaveAlert": "📝 You must complete all reflection journal entries to save!",
        "incompleteReturnAlert": "📝 You must complete all reflection journal entries to return!",
        "notWrittenYet": "Reflection journal has not been written yet.",
        "studentNotWritten": "The student has not written the reflection journal yet.",
        "guidanceMessage": "Please guide the student to write their reflection journal.",
        "completeInstruction": "Please complete the reflection journal and finish the test.",
        "saveFailure": "Failed to save reflection journal.\n\nDo you still want to return to dashboard?\n\n✅ OK: Go to dashboard\n❌ Cancel: Continue with reflection journal",
        "saveException": "An exception occurred while saving reflection journal.\n\nDo you still want to return to dashboard?",
        "saveError": "An error occurred while saving reflection journal.\nDo you still want to go back?",
        "modified": "📝 You've modified your reflection journal!\n\nDo you want to save changes and return to dashboard?\n\n✅ OK: Save and go to dashboard\n❌ Cancel: Continue editing"
      },
            "confirmExit": "Do you want to stop the Thought Explorer Notebook and return to dashboard?\n\n⚠️ Warning: All test progress will be deleted.\n\nDo you want to continue?",
      "loading": {
        "analyzing": "Analyzing SCT results...",
        "reanalyzing": "🧠 AI is re-analyzing...",
        "savingReflection": "Saving reflection journal..."
      },
      "alerts": {
        "reanalysisComplete": "✨ Re-analysis completed!",
        "reanalysisError": "❌ Error occurred during re-analysis. Please try again.",
        "analysisError": "Error occurred during result analysis.",
        "enterAnswer": "Please enter your answer."
      },
      "confirmReanalysis": "🔄 Do you want to re-analyze the results?\n\nThe results will be updated with new analysis.",
      "reflection": {
        "saveFailure": "Failed to save reflection journal.\n\nDo you still want to return to dashboard?\n\n✅ OK: Go to dashboard\n❌ Cancel: Continue with reflection journal",
        "saveException": "An exception occurred while saving reflection journal.\n\nDo you still want to return to dashboard?",
        "saveError": "An error occurred while saving reflection journal.\nDo you still want to return to dashboard?",
        "modified": "📝 You've modified your reflection journal!\n\nDo you want to save the changes and return to dashboard?\n\n✅ OK: Save and go to dashboard\n❌ Cancel: Continue editing",
        "fieldNames": {
          "surprised": "Most surprising part of exploration results",
          "discovery": "New aspects I discovered about myself",
          "strengths": "Aspects I want to develop further"
        }
      },
      "result": {
         "title": "Analysis Results",
         "analyzing": "Analyzing your answers...",
         "complete": "Analysis complete!",
         "studentName": "{name}'s Thought Explorer Notebook",
         "explorationDate": "Exploration Date: {date}",
         "mapGuideTitle": "How to Use the Thought Map",
         "mapGuideText": "This map shows your mind and life divided into 4 areas. Click on each area around the central compass!",
         "legend": {
           "treasure": "You're doing great!",
           "explore": "You're doing okay",
           "adventure": "Try a little harder",
           "unknown": "You need help"
         },
         "statusMessages": {
           "treasure": "You're doing great!",
           "explore": "You're doing okay",
           "adventure": "Try a little harder",
           "unknown": "You need help"
         },
         "explorationSummary": "Through exploration, you've discovered various regions of your thoughts and mind!",
         "thoughtMapTitle": "{name}'s Thought Map",
         "regions": {
           "family": "My Family",
           "social": "Friends",
           "school": "School Life",
           "self": "My Heart"
         },
         "descriptions": {
           "family": "This represents relationships with family and life at home.",
           "social": "This represents relationships with friends and social life.",
           "school": "This represents school life and learning.",
           "self": "This is where thoughts and feelings about myself are gathered."
         },
         "journalTitle": "Exploration Journal",
         "strengthsTitle": "Explorer's Abilities",
         "questsTitle": "Next Exploration Missions",
         "reflectionTitle": "Thought Exploration Reflection Diary",
         "reflectionSubtitle": "Please freely write about what you felt or newly learned after finishing the exploration",
         "reflectionQuestions": {
           "surprised": "What was the most surprising part of the exploration results?",
           "discovery": "Did you discover any new aspects of yourself?",
           "strengths": "What aspects of yourself would you like to develop more?"
         },
         "reflectionPlaceholders": {
           "surprised": "Example: I was surprised to find out that I take a leader role when playing with friends",
           "discovery": "Example: I learned that I also like spending time alone",
           "strengths": "Example: I want to develop my heart to help friends more"
         },
         "saveReflection": "Save Reflection Diary",
         "explorerFooter": "Exploration results are automatically sent to the exploration captain (teacher)!",
         "notExploredYet": "This area has not been explored yet.",
         "disclaimer": {
           "header": "💡 This result is reference material helped by AI!",
           "content": [
             "This test result is reference material to help you understand yourself better",
             "If you need accurate counseling, please talk to your teacher or professional counselor",
             "If you have any questions, please feel free to ask your homeroom teacher anytime"
           ]
         }
       }
     },
     "buttons": {
       "saveAndBackToDashboard": "Save and Return to Student Dashboard"
     },
     "htp": {
      "title": "Mind Art Journey",
      "description": "Draw house-tree-person pictures to explore your mind",
      "intro": {
        "title": "🎨 Welcome to the Mind Art Journey Adventure!",
        "description1": "This adventure is a special journey to discover your mind by drawing house, tree, and person pictures!",
        "description2": "Drawing skills don't matter at all! Just draw with your heart!",
        "explorerMessage": "Become an explorer and complete three special drawings, then answer questions about each one!",
        "stepHouse": "House Adventure",
        "stepTree": "Tree Adventure", 
        "stepPerson": "Person Adventure",
        "startButton": "Start Adventure"
      },
      "drawing": {
        "ready": "Preparing",
        "drawOption": "🎨 Draw Directly",
        "uploadOption": "📤 Upload Drawing",
        "penTool": "Pen",
        "eraserTool": "Eraser",
        "clearCanvas": "Clear",
        "nextStep": "Next Step",
        "backToDashboard": "Back to Dashboard",
        "fileUpload": "Select Drawing File",
        "dragDrop": "Drag your drawing here or click to upload",
        "supportedFormats": "Supported formats: JPG, PNG (max 5MB)",
        "timeEstimate": "⏱️ Estimated Time: 5-10 minutes",
        "titles": {
          "house": "🏠 First Adventure: Draw a House",
          "tree": "🌳 Second Adventure: Draw a Tree",
          "person": "👤 Third Adventure: Draw a Person"
        },
        "progress": {
          "label": "Adventure Progress: ",
          "stages": {
            "1": "Draw House",
            "2": "House Questions",
            "3": "Draw Tree",
            "4": "Tree Questions",
            "5": "Draw Person",
            "6": "Person Questions"
          },
          "stageText": "Stage"
        },
        "tools": {
          "thickness": "Thickness:"
        },
        "upload": {
          "dragText": "🖼️ Drag your drawing file here or",
          "selectFile": "📁 Select File",
          "success": "🎨 Image uploaded successfully!",
          "errorInvalidFile": "🖼️ Only image files can be uploaded! (jpg, png, gif, etc.)",
          "errorFileSize": "🖼️ File size is too large! Please select an image under 10MB.",
          "errorSelectFile": "🖼️ Please select a file!",
          "errorLoadImage": "Cannot load image. Please try a different image.",
          "errorReadFile": "Cannot read file. Please try again."
        },
        "navigation": {
          "complete": "✅ Adventure Complete! Next Step",
          "previous": "⬅️ Previous",
          "backToDashboard": "Back to Dashboard"
        }
      },
      "instructions": {
        "house": {
          "title": "🏠 First Adventure: Draw a House",
          "instruction": "{studentName}, mind explorer! Let's draw a house!",
          "subtext": "Any kind of house is fine! Draw freely!",
          "guide": "🎨 Drawing skills don't matter! Just draw with your heart!"
        },
        "tree": {
          "title": "🌳 Second Adventure: Draw a Tree",
          "instruction": "Now let's draw a tree!",
          "subtext": "Any tree is good! Draw freely!",
          "guide": "🌿 Draw the tree that comes to your mind!"
        },
        "person": {
          "title": "👤 Third Adventure: Draw a Person",
          "instruction": "Finally, let's draw a person!",
          "subtext": "Any person is good, so draw carefully!",
          "guide": "✨ Try to draw like a real person!"
        }
      },
      "questions": {
        "titles": {
          "house": "🏠 House Adventure Questionnaire",
          "tree": "🌳 Tree Adventure Questionnaire", 
          "person": "👤 Person Adventure Questionnaire"
        },
        "title": "Please answer the questions",
        "description": "Please answer a few questions about your drawing",
        "submit": "🚀 Complete Answers! Next Adventure",
        "analyzing": "Analyzing your drawing...",
        "instructions": {
          "house": "Great drawing completed! Now please answer special questions about your drawing. There are no correct answers, so feel free to think and answer!",
          "tree": "Great drawing completed! Now please answer special questions about your drawing. There are no correct answers, so feel free to think and answer!",
          "person": "Great drawing completed! Now please answer special questions about your drawing. There are no correct answers, so feel free to think and answer!"
        },
        "myDrawing": {
          "house": "🏠 My House Drawing",
          "tree": "🌳 My Tree Drawing", 
          "person": "👤 My Person Drawing"
        },
        "detailedInstruction": "💡 Please write your thoughts and feelings in detail for more accurate mind analysis!",
        "questionCount": "Questions",
        "questionsTitle": "🎯 Adventure Questions",
        "placeholder": "Please write your thoughts and the reasons why you feel that way! 💭",
        "characterCount": " characters",
        "completionGuide": "💡 You can move to the next adventure when you answer all questions!",
        "allCompleted": "✅ All questions completed! You can proceed to the next step!",
        "progressStatus": " answers completed",
        "remaining": " remaining"
      },
      "validation": {
        "title": "Please tell us more about your drawing!",
        "mainMessage1": "🤔 The current answers are not sufficient for accurate analysis.",
        "mainMessage2": "Could you provide more detailed answers for better mind analysis?",
        "suggestionsTitle": "✨ Please think about each question this way!",
        "retryButton": "🔄 Add More Details",
        "continueButton": "➡️ Continue As Is"
      },
      "completion": {
        "title": "🏆 Adventure Complete!",
        "mainMessage": "You've completed all drawing adventures!",
        "subMessage": "All house, tree, and person drawings and question answers have been saved.",
        "houseComplete": "House Adventure Complete",
        "treeComplete": "Tree Adventure Complete", 
        "personComplete": "Person Adventure Complete",
        "finalMessage": "Now click to view results and check your adventure findings!",
        "showResultButton": "🔍 View Adventure Results"
      },
      "analysisError": {
        "aiTitle": "Let's make your Mind Art Journey deeper",
        "ruleTitle": "Mind Art Journey analysis is difficult",
        "scoreLabel": "Participation Score:",
        "needMoreDetail": "We need slightly more detailed answers for deeper mind analysis.",
        "notEnoughData": "The drawings and answers you submitted are not sufficient for analysis.",
        "needSincereAnswer": "More sincere drawings and answers are needed for accurate mind analysis.",
        "goodPartsTitle": "👏 Good parts:",
        "issuesTitle": "📝 Areas that need improvement:",
        "suggestionsTitle": "💡 Try this next time:",
        "defaultSuggestion1": "🎨 Please draw each picture more detailed and carefully",
        "defaultSuggestion2": "💭 Please give honest and specific answers to questions",
        "defaultSuggestion3": "🌟 Take your time to think and answer as it expresses your heart",
        "defaultSuggestion4": "❤️ There are no right answers, so feel free to express yourself",
        "retryMessage": "Would you like to take the Mind Art Journey again step by step?",
        "retryButton": "🔄 Take Test Again",
        "exitButton": "🚪 Exit"
      },
      "navigation": {
        "house": "House",
        "tree": "Tree",
        "person": "Person",
        "toDrawing": "Drawing",
        "toQuestions": "Questions",
        "back": "Back"
      },
      "analysis": {
        "loading": {
          "title": "AI is analyzing your drawing in detail...",
          "subtitle": "Please wait a moment",
          "comprehensive": "AI is comprehensively analyzing drawings and answers... (30-60 seconds required)",
          "mindAnalysis": "AI is analyzing your mind characteristics... Please wait a little longer!",
          "saving": "Saving analysis results...",
          "steps": {
            "collecting": "Collecting drawing data",
            "formal": "Conducting formal analysis", 
            "content": "Conducting content analysis",
            "interpretation": "Generating comprehensive interpretation",
            "saving": "Saving analysis results"
          },
          "waitingTime": "It takes about 30-60 seconds for more accurate analysis."
        }
      },
      "confirmExit": "🚪 Do you want to exit Mind Art Journey and return to dashboard?\n\nTest records up to now will not be saved.",
      "confirmExitDuringTest": "Do you want to stop Mind Art Journey and return to dashboard?\n\n⚠️ Warning: All test progress will be deleted.\n\nDo you want to continue?",
      "loading": {
        "preparingQuestions": "🔍 Analyzing drawing and preparing special questions...",
        "checkingDrawing": "🤖 AI is checking your drawing...",
        "checkingAnswers": "🤖 AI is checking your answers...",
        "validatingAll": "🤖 Comprehensively validating all answers...",
        "organizingResults": "📝 Organizing AI analysis results...",
        "reanalyzing": "🎨 AI is re-analyzing your drawing...",
        "savingReflection": "Saving reflection journal..."
      },
      "alerts": {
        "analysisError": "Problem occurred during analysis. Please try again.",
        "reanalysisComplete": "✨ Re-analysis completed!",
        "reanalysisError": "❌ Error occurred during re-analysis. Please try again."
      },
      "confirmReanalysis": "🔄 Do you want to re-analyze the results?\n\nThe results will be updated with new analysis.",
      "confirmRedraw": "🎨 Do you want to redraw? (Current drawing will be erased)",
      "confirmExitInProgress": "🎨 There is content in progress. Do you really want to exit?",
      "reflection": {
        "saveFailure": "Failed to save reflection journal.\n\nDo you still want to return to dashboard?\n\n✅ OK: Go to dashboard\n❌ Cancel: Continue with reflection journal",
        "saveException": "An exception occurred while saving reflection journal.\n\nDo you still want to return to dashboard?",
        "saveError": "An error occurred while saving reflection journal.\nDo you still want to return to dashboard?",
        "modified": "📝 You've modified your reflection journal!\n\nDo you want to save the changes and return to dashboard?\n\n✅ OK: Save and go to dashboard\n❌ Cancel: Continue editing",
        "fieldNames": {
          "surprised": "Most surprising part of drawing analysis results",
          "discovery": "New aspects I discovered about myself",
          "strengths": "Aspects I want to develop further"
        }
      },
      "result": {
        "title": "Analysis Result",
        "analyzing": "Analyzing your drawing...",
        "complete": "Analysis is complete!",
        "header": {
          "title": "Mind Art Journey Results",
          "testDate": "Test Date: {date}",
          "studentName": "{name}'s Mind Art Journey Results",
          "reanalyzeButton": "🔄 Re-analyze"
        },
        "sections": {
          "gallery": {
            "title": "My Drawing Gallery"
          },
          "mindFindings": {
            "title": "What I Found in My Drawings"
          },
          "positiveFindings": {
            "title": "Positive Mind Traits",
            "icon": "💎"
          },
          "challengingFindings": {
            "title": "Areas for Growth",
            "icon": "🌱"
          },
          "recommendations": {
            "title": "Mind Growth Practices",
            "icon": "🎯"
          },
          "comprehensiveAnalysis": {
            "title": "Comprehensive Analysis",
            "icon": "📋"
          },
          "captainMessage": {
            "title": "Message from Adventure Captain",
            "icon": "💌",
            "to": "To {name}",
            "from": "With encouragement",
            "signature": "Always cheering for {name} 🌈"
          },
          "reflection": {
            "title": "Mind Art Journey Reflection Journal",
            "icon": "📝",
            "subtitle": "Please freely write your thoughts and new discoveries from drawing and seeing the analysis results",
            "questions": {
              "surprised": {
                "label": "💭 What was the most surprising part of the drawing analysis results?",
                "placeholder": "Example: It was amazing to see the warm heart in the house I drew"
              },
              "discovery": {
                "label": "🎨 What new aspects of yourself did you discover through the Mind Art Journey?",
                "placeholder": "Example: I didn't know before, but I learned that I am a meticulous and detailed person"
              },
              "strengths": {
                "label": "🌟 What aspects of yourself would you like to develop further?",
                "placeholder": "Example: I want to develop my ability to think creatively"
              }
            },
            "saveButton": "💾 Save Reflection Journal",
            "incompleteAlert": "📝 You must complete all reflection journal entries to finish the test!",
            "requiredItems": "Items that need to be completed:",
            "minCharacters": "Please write at least 5 characters for each item.",
            "incompleteSaveAlert": "📝 You must complete all reflection journal entries to save!",
            "incompleteReturnAlert": "📝 You must complete all reflection journal entries to go back!",
            "notWrittenYet": "Reflection journal has not been written yet.",
            "studentNotWritten": "Student has not written the reflection journal yet.",
            "guidanceMessage": "Please guide the student to write the reflection journal.",
            "completeInstruction": "Please write the reflection journal and complete the test."
          },
          "disclaimer": {
            "header": "💡 These results are reference materials helped by AI!",
            "content": [
              "These test results are reference materials to better understand yourself",
              "If you need accurate counseling, please talk with your teacher or professional counselor",
              "If you have any questions, please ask your homeroom teacher anytime"
            ]
          }
        },
        "defaultAnalysis": {
          "overallMindState": "Overall shows stable emotional development with outstanding characteristics of concentration and thoughtfulness. Shows balanced personality development with strong individual tendencies while having consideration for others. Perfectionist tendencies are observed requiring stress management.",
          "positiveFindings": [
            "Excellent ability to think calmly and act thoughtfully",
            "Has persistence and concentration to complete what you start",
            "Knows how to carefully observe and care for others' emotions",
            "Values personal time and prefers deep relationships"
          ],
          "challengingFindings": [
            "Sometimes finds it a bit difficult to talk with new people",
            "Sometimes hesitates to try new challenges due to worry about mistakes",
            "Finds it somewhat difficult to express your opinions",
            "Sometimes feels stressed due to the strong desire to be perfect"
          ],
          "recommendations": [
            "Tell your family one emotion you felt today every day",
            "Try new hobbies or activities once a week",
            "Practice starting conversations with friends first"
          ],
          "encouragementLetter": "Hello! Through today's Mind Art Journey, we were able to discover your special heart. Your calm and thoughtful appearance, and your warm heart that cares for others were truly impressive. I hope you will continue to cherish your own special strengths while gradually building courage to try new things!"
        },
        "messages": {
          "analysisProgress": [
            "🔍 Analyzing house drawing...",
            "🌳 Analyzing tree drawing...",
            "👤 Analyzing person drawing...",
            "📝 Analyzing question answers...",
            "🧠 Understanding comprehensive mind characteristics..."
          ],
          "finalSteps": [
            "📄 Preparing result sheet... Almost complete!"
          ]
        }
      }
    },
    "emotion": {
      "title": "Emotion Compass",
      "description": "Record today's feelings",
      "todayFeeling": "Today's Feeling",
      "selectEmotion": "Please select how you feel today",
      "intensity": "Intensity",
      "intensityLabels": {
        "weak": "Weak",
        "strong": "Strong"
      },
      "reason": "Please write why you feel this way",
      "reasonInstruction": "Choose from the following or write in detail yourself",
      "reasonPlaceholder": "Please write about things related to your emotions in detail. Feel free to write as if you're letting go of emotional burdens.",
      "save": "Record",
      "recordSuccess": "Emotion has been successfully recorded!",
      "confirmed": "Got it",
      "needHelp": "I need other help",
      "counseling": {
        "title": "What kind of help do you need?",
        "teacher": "Counseling with homeroom teacher",
        "aiCounselor": "Chat with AI Mind Caregiver",
        "selectTopic": "Please select a counseling topic",
        "submit": "Apply for counseling",
        "topics": {
          "감정문제": "Emotional issues",
          "친구관계": "Friend relationships",
          "학업어려움": "Academic difficulties",
          "가족문제": "Family issues",
          "진로상담": "Career counseling",
          "기타": "Others"
        },
        "worryBoard": "Write on Worry Board",
        "notification": {
          "scheduled": "Counseling scheduled!",
          "noScheduled": "No scheduled counseling",
          "withTeacher": "counseling with teacher",
          "counselingRoom": "counseling room"
        },
        "details": {
          "title": "Counseling Details"
        }
      },
      "aiChat": {
        "counselorName": "AI Mind Caregiver",
        "counselorDesc": "I'm always here to listen to your story",
        "inputPlaceholder": "Feel free to share what you want to tell the Mind Caregiver...",
        "send": "Send",
        "close": "End conversation",
        "notice": "💡 AI Mind Caregiver acts as a counselor and focuses on emotional conversations rather than academic topics.",
        "welcome": {
          "default": "Hi {name}! How was your day today?",
          "withEmotion": "Hi {name}! I see you recorded feeling \"{emotion}\".",
          "withReason": "Would you like to tell me more about what happened?",
          "withoutReason": "What happened today?"
        },
        "errors": {
          "general": "Sorry, I can't respond right now. Please try again in a moment.",
          "apiLimit": "Many students are using this service right now. Please try again in a little while.",
          "network": "Please check your internet connection and try again."
        },
        "teacherRequest": {
          "success": "Your counseling request has been sent to your homeroom teacher. Please wait for your teacher to contact you."
        }
      },
      "notifications": {
        "emotionRecord": "Emotion Record Alert",
        "counseling": "Counseling Alert"
      },
      "recommendation": {
        "title": "Today's Emotion Message",
        "subtitle": "You did great observing your heart today! See you tomorrow!",
        "team": "From Mind Exploration Team",
        "messages": {
          "morning": [
            "I hope your heart is filled with happiness all day today!",
            "A new day has begun! I hope today is full of good things too!",
            "Let's start the day with a refreshing morning feeling!",
            "I hope your heart is peaceful and joyful today too!",
            "Amazing how you start your day with emotion recording! Have a happy day today!",
            "Emotion recording in the morning again, great job! Hope you have a joyful day!",
            "Starting emotion recording in the morning is such a good habit! Fighting!",
            "Starting your day with emotion recording is a wonderful choice! Have a great day!",
            "Today will be a bright day too! Have a wonderful day!"
          ],
          "afternoon": [
            "Hope you spend the rest of today well! Fighting!",
            "Half the day has passed! Let's spend the rest of the day well too!",
            "It's nice that you take time to notice your heart in the afternoon too!",
            "Hope this afternoon is also a happy time for you!"
          ],
          "evening": [
            "Great job today! Tomorrow will have even better things!",
            "You're finishing the day well! I hope tomorrow is a good day too!",
            "You took time to reflect on today's emotions! I hope you have a peaceful night!",
            "You did great observing your heart today! See you tomorrow!"
          ]
        }
      },
      "dashboard": {
        "notRecorded": "No emotion recorded today",
        "clickToRecord": "Record today's mood with Emotion Compass"
      },
      "ui": {
        "loading": "Loading emotion list...",
        "error": "An error occurred while creating emotion buttons.",
        "backToDashboard": "Back to Dashboard",
        "cancel": "Cancel"
      },
      "notification": {
        "recorded": "Today's emotion has been recorded!",
        "details": "'{emotion}' emotion recorded with intensity {intensity}.",
        "noReason": "No reason was provided"
      },
      "emotions": {
        "행복해": "Happy",
        "편안해": "Comfortable",
        "기대돼": "Excited",
        "뿌듯해": "Proud",
        "지루해": "Bored",
        "궁금해": "Curious",
        "피곤해": "Tired",
        "고민돼": "Worried",
        "슬퍼": "Sad",
        "화나": "Angry",
        "화가 나": "Angry",
        "걱정돼": "Worried",
        "무서워": "Scared",
        "짜증나": "Annoyed"
      },
      "emotionDescriptions": {
        "행복해": "Feeling good and joyful",
        "편안해": "Calm and relaxed",
        "기대돼": "Excited and thrilled",
        "뿌듯해": "Accomplished and satisfied",
        "지루해": "Bored and uninterested",
        "궁금해": "Curious and wondering",
        "피곤해": "Tired and exhausted",
        "고민돼": "Worried and troubled",
        "슬퍼": "Heart hurts and lonely",
        "화나": "Boiling inside",
        "화가 나": "Feeling angry and upset",
        "걱정돼": "Anxious and worried",
        "무서워": "Feeling scared",
        "짜증나": "Anxious and irritated"
      },
      "intensityLevels": {
        "1": "Very Weak",
        "2": "Weak", 
        "3": "Normal",
        "4": "Strong",
        "5": "Very Strong"
      },
      "commonReasons": {
        "친구와 재미있게 놀아서": "Because I had fun playing with friends",
        "시험을 잘 봐서": "Because I did well on a test",
        "칭찬을 받아서": "Because I received praise",
        "좋아하는 음식을 먹어서": "Because I ate my favorite food",
        "재미있는 활동을 해서": "Because I did fun activities",
        "숙제를 다 끝내서": "Because I finished all my homework",
        "좋은 꿈을 꿔서": "Because I had a good dream",
        "충분히 쉬어서": "Because I rested enough",
        "좋아하는 음악을 들어서": "Because I listened to my favorite music",
        "깔끔하게 정리했어서": "Because I organized things neatly",
        "특별한 행사가 있어서": "Because there's a special event",
        "체험학습이 있어서": "Because there's a field trip",
        "오늘 수업이 재밌을것 같아서": "Because today's class seems fun",
        "친구를 만날 약속이 있어서": "Because I have plans to meet friends",
        "선물을 받을 것 같아서": "Because I might receive a gift",
        "친구와 다퉜어서": "Because I fought with a friend",
        "실수를 해서": "Because I made a mistake",
        "무언가를 잃어버려서": "Because I lost something",
        "그리운 사람이 생각나서": "Because I thought of someone I miss",
        "안 좋은 소식을 들어서": "Because I heard bad news",
        "불공평한 일이 있어서": "Because something unfair happened",
        "약속을 어겨서": "Because someone broke a promise",
        "무시당해서": "Because I was ignored",
        "거짓말을 들어서": "Because I heard a lie",
        "내 물건을 망가뜨려서": "Because someone broke my things",
        "원하는 대로 되지 않아서": "Because things didn't go as I wanted",
        "방해받아서": "Because I was interrupted",
        "할 일이 너무 많아서": "Because I have too much to do",
        "피곤해서": "Because I'm tired",
        "계속 실패해서": "Because I keep failing",
        "하는 일이 재미없어서": "Because what I'm doing is boring",
        "같은 일을 반복해서": "Because I'm doing the same thing repeatedly",
        "기다리는 시간이 길어서": "Because the waiting time is long",
        "흥미가 없는 내용이어서": "Because the content is not interesting",
        "할 일이 없어서": "Because I have nothing to do",
        "새로운 것을 발견해서": "Because I discovered something new",
        "이해가 안 되는 일이 있어서": "Because there's something I don't understand",
        "궁금한 질문이 생겨서": "Because I have a curious question",
        "처음 보는 것을 봐서": "Because I saw something for the first time",
        "문제를 풀고 싶어서": "Because I want to solve a problem",
        "오래 활동해서": "Because I was active for a long time",
        "충분히 쉬지 못해서": "Because I couldn't rest enough",
        "잠을 적게 자서": "Because I didn't sleep much",
        "몸이 아파서": "Because my body hurts",
        "스트레스를 많이 받아서": "Because I'm under a lot of stress",
        "시험이 있어서": "Because I have an exam",
        "어려운 발표를 해야 해서": "Because I have to give a difficult presentation",
        "중요한 약속이 있어서": "Because I have an important appointment",
        "아픈 친구/가족이 있어서": "Because a friend/family member is sick",
        "일이 잘 안될까봐": "Because I'm worried things won't go well"
      }
    },
    "worry": {
      "title": "Share Your Worries",
      "description": "Share the worries in your heart",
      "todayWorry": "Today's Worry",
      "worryPlaceholder": "If you have any worries lately, please write freely",
      "intensity": "Worry Level",
      "solution": "Solution",
      "solutionPlaceholder": "How can we reduce this worry?",
      "save": "Save",
      "aiAdvice": "Get AI Advice"
    }
  },

  th: {
    "common": {
      "confirm": "ตกลง",
      "cancel": "ยกเลิก",
      "pageMessage": "หน้านี้บอกว่า",
      "pleaseWait": "กรุณารอสักครู่",
      "countUnit": " รายการ",
      "items": "รายการ"
    },
    "app": {
      "title": "นักสำรวจหัวใจ",
      "subtitle": "แผนที่เติบโตของจิตใจดิจิทัลด้วย AI"
    },
    "login": {
      "student": "นักเรียน",
      "teacher": "ครู",
      "studentLogin": "เข้าสู่ระบบนักเรียน",
      "school": "โรงเรียน",
      "schoolPlaceholder": "กรุณาป้อนชื่อโรงเรียน (เช่น โรงเรียนนักสำรวจ)",
      "grade": "ระดับชั้น",
      "class": "ห้อง",
      "classPlaceholder": "กรุณาป้อนหมายเลขห้อง (เช่น 1)",
      "number": "เลขที่",
      "password": "รหัสผ่าน",
      "login": "เข้าสู่ระบบ",
      "selectGrade": "เลือก",
      "selectNumber": "เลือก",
      "grade3": "ชั้น 3",
      "grade4": "ชั้น 4",
      "grade5": "ชั้น 5",
      "grade6": "ชั้น 6",
      "numberSuffix": "",
      "downloadManual": "คู่มือนักเรียน"
    },
    "dashboard": {
      "greeting": "สวัสดี {name}!",
      "studentInfo": "ชั้น {grade}/{class} เลขที่ {number}",
      "currentDate": "วัน{dayOfWeek} ที่ {day} {month} {year}",
      "myRecords": "ดูบันทึกของฉัน",
      "logout": "ออกจากระบบ",
      "logoutConfirm": "คุณแน่ใจหรือไม่ว่าต้องการออกจากระบบ?",
      "logoutSuccess": "ออกจากระบบเรียบร้อยแล้ว",
      "logoutError": "เกิดข้อผิดพลาดระหว่างการออกจากระบบ"
    },
    "profile": {
      "title": "บันทึกการสำรวจจิตใจของฉัน",
      "backButton": "กลับ",
      "tabs": {
        "emotionHistory": "บันทึกอารมณ์",
        "testHistory": "บันทึกการทดสอบ",
        "badges": "เหรียญรางวัลของฉัน",
        "settings": "การตั้งค่า"
      },
      "emotionHistory": {
        "title": "บันทึกอารมณ์",
        "chartTitle": "การเปลี่ยนแปลงอารมณ์ของฉัน",
        "flowChart": {
          "title": "กระแสอารมณ์ของฉัน",
          "positiveEmotions": {
            "grade34": "อารมณ์เชิงบวก (มีความสุข, สบายใจ, ตื่นเต้น)",
            "grade56": "อารมณ์เชิงบวก (มีความสุข, สบายใจ, ตื่นเต้น, ภูมิใจ)"
          },
          "negativeEmotions": {
            "grade34": "อารมณ์เชิงลบ (เศร้า, โกรธ, กังวล)",
            "grade56": "อารมณ์เชิงลบ (เศร้า, โกรธ, กังวล, เหงา)"
          },
          "neutralEmotions": {
            "grade34": "อารมณ์เป็นกลาง (เบื่อ, อยากรู้, เหนื่อย)",
            "grade56": "อารมณ์เป็นกลาง (เบื่อ, อยากรู้, เหนื่อย, ลังเล)"
          }
        },
        "calendar": {
          "title": "ปฏิทินอารมณ์ของฉัน",
          "recordStats": "บันทึกแล้ว {recordedDays} จาก {totalDays} วันทำการ! ({percentage}%)",
          "streakMessage": "บันทึกต่อเนื่อง {days} วัน!",
          "streakGoal": "บันทึกอีก {currentStreak} วันเพื่อรับเหรียญ {targetStreak} วันต่อเนื่อง!",
          "streakBadge": "บันทึกต่อเนื่อง {days} วันทำการ!",
          "streakGoalMessage": "บันทึกอีก {daysToGo} วันเพื่อรับเหรียญ 5 วันต่อเนื่อง!",
          "monthGoalMessage": "บันทึกอีก {daysToGo} วันเพื่อรับเหรียญครบเดือน!",
          "streakBadgeGoal": "บันทึกอีก {daysLeft} วันเพื่อรับเหรียญ 5 วันต่อเนื่อง!",
          "legend": {
            "recorded": "มีการบันทึกอารมณ์",
            "today": "วันนี้",
            "weekend": "วันหยุด"
          },
          "weekdays": ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"],
          "congratsMessage": "ยอดเยี่ยม! คุณได้บันทึกอารมณ์ต่อเนื่องเป็นเวลา 5 วันขึ้นไป!",
          "emptyMessage": {
            "title": "ยังไม่มีการบันทึกอารมณ์!",
            "subtitle": "บันทึกอารมณ์แล้วสติกเกอร์สวยๆ จะปรากฏในปฏิทิน!",
            "button": "ไปบันทึกอารมณ์กัน"
          },
          "emptyStickers": {
            "description": "ยังไม่มีการบันทึกอารมณ์! บันทึกอารมณ์ทุกวัน (ยกเว้นวันหยุดสุดสัปดาห์) เพื่อรวบรวมสติกเกอร์และเหรียญรางวัล",
            "button": "บันทึกอารมณ์วันนี้"
          },
          "badges": {
            "tenDays": "บันทึก 10 วันแล้ว!",
            "twentyDays": "บันทึก 20 วันแล้ว!"
          },
          "monthComplete": "ยินดีด้วย! คุณได้บันทึกอารมณ์ในทุกวันทำการของเดือนนี้!"
        },
        "summary": {
          "title": "สรุปอารมณ์ของฉัน (เดือนที่ผ่านมา)",
          "topEmotion": "อารมณ์ที่ฉันรู้สึกบ่อยที่สุดคือ",
          "emotionTypes": "ประเภทอารมณ์ของฉัน",
          "positiveEmotions": "ความรู้สึกดี",
          "negativeEmotions": "ความรู้สึกไม่ดี",
          "neutralEmotions": "ความรู้สึกเป็นกลาง",
          "emotionBreakdown": "ฉันรู้สึกอารมณ์แต่ละแบบบ่อยแค่ไหน?",
          "dayCount": "{count} วัน",
          "percentage": "{percentage}%",
          "totalDays": "{count} จาก {total} วัน"
        },
        "diary": {
          "title": "ไดอารี่อารมณ์ของฉัน (เดือนที่ผ่านมา)",
          "timeLabels": {
            "today": "วันนี้",
            "yesterday": "เมื่อวาน",
            "daysBefore": "{days} วันที่ผ่านมา",
            "weeksBefore": "{weeks} สัปดาห์ที่ผ่านมา",
            "monthsBefore": "{months} เดือนที่ผ่านมา"
          },
          "intensityLabels": {
            "veryWeak": "เบามาก",
            "weak": "เบา",
            "normal": "ปกติ",
            "strong": "แรง",
            "veryStrong": "แรงมาก"
          }
        },
        "emotions": {
          "편안해": "สบายใจ",
          "피곤해": "เหนื่อย",
          "행복해": "มีความสุข",
          "슬픔": "เศร้า",
          "공급해": "ประหลาดใจ",
          "기대됨": "ตื่นเต้น",
          "기대돼": "ตื่นเต้น",
          "뿌듯해": "ภูมิใจ",
          "지루해": "เบื่อ",
          "궁금해": "อยากรู้",
          "고민돼": "กังวล",
          "슬퍼": "เศร้าใจ",
          "화가 나": "โกรธ",
          "걱정돼": "วิตกกังวล",
          "외로워": "เหงา"
        },
        "statsTitle": "สถิติอารมณ์",
        "aiAnalysisTitle": "การวิเคราะห์อารมณ์ด้วย AI (เดือนที่ผ่านมา)",
        "aiAnalysisLoading": "AI กำลังวิเคราะห์อารมณ์...",
        "noRecords": {
          "title": "ยังไม่มีบันทึกอารมณ์",
          "subtitle": "ยังไม่มีอารมณ์ที่บันทึกไว้!",
          "todayQuestion": "วันนี้คุณรู้สึกอย่างไร?",
          "recordAdvice": "บันทึกอารมณ์แรกของคุณ!",
          "button": "บันทึกอารมณ์แรก"
        },
        "features": {
          "stats": "สถิติอารมณ์",
          "calendar": "ปฏิทินอารมณ์",
          "aiAnalysis": "การวิเคราะห์ AI"
        },
        "intensity": "ความเข้ม",
        "monthlyNoRecords": {
          "title": "ไม่มีบันทึกอารมณ์ในเดือนที่ผ่านมา!",
          "subtitle": "บันทึกอารมณ์วันนี้",
          "button": "บันทึกอารมณ์"
        },
        "loadingError": "เกิดข้อผิดพลาดในการโหลดบันทึกอารมณ์",
        "loadingText": "กำลังโหลดบันทึกอารมณ์...",
        "statsMessage": "สถิติสวยงามจะปรากฏที่นี่เมื่อคุณบันทึกอารมณ์วันนี้!"
      },
      "testHistory": {
        "title": "บันทึกการทดสอบ",
        "sct": {
          "title": "บันทึกการทดสอบ SCT",
          "subtitle": "สมุดสำรวจความคิด",
          "loading": "กำลังโหลดบันทึกการทดสอบสมุดสำรวจความคิด...",
          "noRecords": "ยังไม่มีการทดสอบสมุดสำรวจความคิดที่เสร็จสิ้น",
          "testTitle": "การทดสอบสมุดสำรวจความคิด",
          "loadingError": "เกิดข้อผิดพลาดในการโหลดบันทึกการทดสอบสมุดสำรวจความคิด",
          "description": "การทดสอบที่แสดงความคิดโดยการเติมประโยคให้สมบูรณ์!",
          "resultDescription": "บันทึกการแสดงความคิดโดยการเติมประโยคให้สมบูรณ์",
          "summaryTitle": "สมุดสำรวจความคิด"
        },
        "myTestRecords": "บันทึกการทดสอบของฉัน",
        "testCompleted": "การทดสอบเสร็จสิ้น!",
        "viewResults": "ดูผลลัพธ์",
        "count": "รวม {count} รายการ",
        "htp": {
          "title": "บันทึกการทดสอบ HTP",
          "subtitle": "การเดินทางศิลปะจิตใจ",
          "loading": "กำลังโหลดบันทึกการทดสอบการเดินทางศิลปะจิตใจ...",
          "noRecords": "ยังไม่มีการทดสอบการเดินทางศิลปะจิตใจที่เสร็จสิ้น",
          "testTitle": "การทดสอบการเดินทางศิลปะจิตใจ",
          "loadingError": "เกิดข้อผิดพลาดในการโหลดบันทึกการทดสอบการเดินทางศิลปะจิตใจ",
          "description": "แสดงจิตใจของคุณโดยการวาดบ้าน ต้นไม้ และคน!",
          "resultDescription": "บันทึกการแสดงจิตใจผ่านการวาดรูปบ้าน ต้นไม้ และคน",
          "summaryTitle": "การเดินทางศิลปะจิตใจ"
        },
        "personality": {
          "title": "บันทึกการทดสอบบุคลิกภาพ",
          "subtitle": "เครื่องมือสำรวจบุคลิกภาพ",
          "loading": "กำลังโหลดบันทึกการทดสอบบุคลิกภาพ...",
          "noResults": "ยังไม่มีการทดสอบบุคลิกภาพที่เสร็จสิ้น",
          "noRecords": "ยังไม่มีการทดสอบบุคลิกภาพที่เสร็จสิ้น",
          "encourage": "เริ่มการทดสอบบุคลิกภาพจากแดชบอร์ด!",
          "testTitle": "การทดสอบบุคลิกภาพ",
          "loadingError": "เกิดข้อผิดพลาดในการโหลดบันทึกการทดสอบบุคลิกภาพ",
          "description": "สำรวจลักษณะบุคลิกภาพของคุณผ่าน 60 คำถาม!",
          "resultDescription": "บันทึกการสำรวจลักษณะบุคลิกภาพผ่าน 60 คำถาม",
          "summaryTitle": "เครื่องมือสำรวจบุคลิกภาพ"
        },
        "relationship": {
          "title": "การทดสอบแผนที่มิตรภาพ",
          "subtitle": "แผนที่มิตรภาพ",
          "loading": "กำลังโหลดบันทึกการทดสอบแผนที่มิตรภาพ...",
          "noRecords": "ยังไม่มีการทดสอบแผนที่มิตรภาพที่เสร็จสิ้น",
          "testTitle": "การทดสอบแผนที่มิตรภาพ",
          "loadingError": "เกิดข้อผิดพลาดในการโหลดบันทึกการทดสอบแผนที่มิตรภาพ",
          "description": "การทดสอบเพื่อสำรวจความสัมพันธ์กับเพื่อน!",
          "resultDescription": "บันทึกการสำรวจความสัมพันธ์กับเพื่อน",
          "summaryTitle": "แผนที่มิตรภาพ",
          "testName": "การทดสอบแผนที่มิตรภาพ",
          "sectionDescription": "เวลาพิเศษในการสำรวจความสัมพันธ์กับเพื่อน"
        },
        "common": {
          "myTestRecords": "บันทึกการทดสอบของฉัน",
          "testCompleted": "ทดสอบเสร็จสิ้น!",
          "completed": "เสร็จสิ้น",
          "peopleUnit": " คน",
          "viewResults": "ดูผลลัพธ์",
          "itemsCount": " รายการ",
          "classParticipation": "สถานะการเข้าร่วมของห้องเรียน",
          "allCompleted": "เพื่อนทุกคนในห้องเรียนเสร็จสิ้นแล้ว!",
          "participationRate": "นักเรียน {completed}/{total} คน ({percent}%) ในห้องเรียนเสร็จสิ้นแล้ว",
          "waitingForFriends": "กรุณารอให้เพื่อนเข้าร่วม",
          "dateFormat": {
            "year": "",
            "month": "",
            "day": ""
          }
        }
      },
      "badges": {
        "title": "🏅 คอลเลกชันเหรียญรางวัลของฉัน",
        "loading": "กำลังโหลดข้อมูลเหรียญรางวัล...",
        "earned": "เหรียญรางวัลที่ได้รับ",
        "notEarned": "เป้าหมายถัดไป",
        "progressText": "ได้รับ {earnedCount} / ทั้งหมด {totalCount}",
        "noBadges": {
          "title": "ยังไม่ได้เหรียญรางวัล!",
          "subtitle": "บันทึกอารมณ์เพื่อรับเหรียญรางวัลแรก",
          "button": "บันทึกอารมณ์"
        },
        "earnedDate": "ได้รับ: {date}",
        "today": "วันนี้",
        "newBadge": "ใหม่!",
        "retryButton": "ลองใหม่",
        "badgeList": {
          "first-step": { "name": "เหรียญก้าวแรก", "description": "บันทึกอารมณ์ครั้งแรกเสร็จ!", "hint": "บันทึกอารมณ์หนึ่งครั้งเพื่อรับ!" },
          "consecutive-3-days": { "name": "เหรียญ 3 วันต่อเนื่อง", "description": "บันทึก 3 วันทำการต่อเนื่อง!", "hint": "บันทึก 3 วันทำการต่อเนื่องเพื่อรับ!" },
          "consecutive-5-days": { "name": "เหรียญ 5 วันต่อเนื่อง", "description": "บันทึก 5 วันทำการต่อเนื่อง!", "hint": "บันทึก 5 วันทำการต่อเนื่องเพื่อรับ!" },
          "consecutive-10-days": { "name": "เหรียญ 10 วันต่อเนื่อง", "description": "บันทึก 10 วันทำการต่อเนื่อง!", "hint": "บันทึก 10 วันทำการต่อเนื่องเพื่อรับ!" },
          "total-10-days": { "name": "เหรียญ 10 วันสำเร็จ", "description": "บันทึกรวม 10 วันเสร็จ!", "hint": "บันทึกรวม 10 วันเพื่อรับ!" },
          "total-20-days": { "name": "เหรียญ 20 วันสำเร็จ", "description": "บันทึกรวม 20 วันเสร็จ!", "hint": "บันทึกรวม 20 วันเพื่อรับ!" },
          "total-40-days": { "name": "เหรียญ 40 วันสำเร็จ", "description": "บันทึกรวม 40 วันเสร็จ!", "hint": "บันทึกรวม 40 วันเพื่อรับ!" },
          "total-60-days": { "name": "เหรียญ 60 วันสำเร็จ", "description": "บันทึกรวม 60 วันเสร็จ!", "hint": "บันทึกรวม 60 วันเพื่อรับ!" },
          "total-80-days": { "name": "เหรียญ 80 วันสำเร็จ", "description": "บันทึกรวม 80 วันเสร็จ!", "hint": "บันทึกรวม 80 วันเพื่อรับ!" },
          "total-100-days": { "name": "เหรียญ 100 วันสำเร็จ", "description": "บันทึกรวม 100 วันเสร็จ!", "hint": "บันทึกรวม 100 วันเพื่อรับ!" },
          "total-150-days": { "name": "เหรียญ 150 วันสำเร็จ", "description": "บันทึกรวม 150 วันเสร็จ!", "hint": "บันทึกรวม 150 วันเพื่อรับ!" },
          "emotion-diversity": { "name": "เหรียญความหลากหลายอารมณ์", "description": "บันทึกอารมณ์ทั้ง 9 แบบ!", "hint": "บันทึกอารมณ์ทั้ง 9 แบบเพื่อรับ!" },
          "emotion-explorer": { "name": "เหรียญนักสำรวจอารมณ์", "description": "บันทึกอารมณ์ 6+ แบบ!", "hint": "บันทึกอารมณ์ 6 แบบขึ้นไปเพื่อรับ!" },
          "happy-master": { "name": "เหรียญปรมาจารย์ความสุข", "description": "บันทึกมีความสุข 15 ครั้ง!", "hint": "บันทึกอารมณ์มีความสุข 15 ครั้งเพื่อรับ!" },
          "calm-master": { "name": "เหรียญนายความสงบ", "description": "บันทึกสบายใจ 10 ครั้ง!", "hint": "บันทึกอารมณ์สบายใจ 10 ครั้งเพื่อรับ!" },
          "excited-expert": { "name": "เหรียญผู้เชี่ยวชาญความตื่นเต้น", "description": "บันทึกตื่นเต้น 10 ครั้ง!", "hint": "บันทึกอารมณ์ตื่นเต้น 10 ครั้งเพื่อรับ!" },
          "boredom-overcome": { "name": "เหรียญเอาชนะความเบื่อ", "description": "บันทึกเบื่อ 5 ครั้ง!", "hint": "บันทึกอารมณ์เบื่อ 5 ครั้งเพื่อรับ!" },
          "curiosity-finder": { "name": "เหรียญค้นหาความอยากรู้", "description": "บันทึกอยากรู้ 8 ครั้ง!", "hint": "บันทึกอารมณ์อยากรู้ 8 ครั้งเพื่อรับ!" },
          "rest-needed": { "name": "เหรียญต้องการพักผ่อน", "description": "บันทึกเหนื่อย 5 ครั้ง!", "hint": "บันทึกอารมณ์เหนื่อย 5 ครั้งเพื่อรับ!" },
          "sadness-understanding": { "name": "เหรียญเข้าใจความเศร้า", "description": "บันทึกเศร้า 5 ครั้ง!", "hint": "บันทึกอารมณ์เศร้า 5 ครั้งเพื่อรับ!" },
          "anger-control": { "name": "เหรียญควบคุมความโกรธ", "description": "บันทึกโกรธ 5 ครั้ง!", "hint": "บันทึกอารมณ์โกรธ 5 ครั้งเพื่อรับ!" },
          "worry-release": { "name": "เหรียญปลดปล่อยความกังวล", "description": "บันทึกกังวล 5 ครั้ง!", "hint": "บันทึกอารมณ์กังวล 5 ครั้งเพื่อรับ!" },
          "emotion-controller": { "name": "เหรียญควบคุมอารมณ์", "description": "เปลี่ยนอารมณ์ลบ→บวก!", "hint": "บันทึกอารมณ์บวกหลังลบเพื่อรับ!" },
          "mood-changer": { "name": "เหรียญเปลี่ยนอารมณ์", "description": "เปลี่ยนอารมณ์ในวันเดียว!", "hint": "เปลี่ยนอารมณ์เป็นบวกในวันเดียวเพื่อรับ!" },
          "monthly-completion": { "name": "เหรียญครบเดือน", "description": "บันทึกทุกวันทำการในเดือน!", "hint": "บันทึกทุกวันทำการในเดือนเพื่อรับ!" }
        }
      },
      "settings": {
        "title": "การตั้งค่า",
        "theme": {
          "title": "ตกแต่งหน้าจอของฉัน",
          "colorLabel": "เลือกธีมสี",
          "avatarLabel": "เลือกตัวละครของฉัน",
          "saveButton": "บันทึกธีมของฉัน",
          "colors": {
            "mint": "สีมิ้นท์",
            "blue": "สีน้ำเงิน",
            "purple": "สีม่วง",
            "orange": "สีส้ม",
            "pink": "สีชมพู",
            "green": "สีเขียว",
            "red": "สีแดง"
          }
        },
        "password": {
          "title": "เปลี่ยนรหัสผ่าน",
          "currentPassword": "รหัสผ่านปัจจุบัน",
          "currentPasswordPlaceholder": "รหัสผ่านที่ใช้อยู่",
          "newPassword": "รหัสผ่านใหม่",
          "newPasswordPlaceholder": "รหัสผ่านใหม่",
          "confirmPassword": "ยืนยันรหัสผ่านใหม่",
          "confirmPasswordPlaceholder": "ใส่รหัสผ่านใหม่อีกครั้ง",
          "changeButton": "เปลี่ยนรหัสผ่าน"
        },
        "userInfo": {
          "title": "ดูข้อมูลของฉัน",
          "school": "โรงเรียน",
          "gradeClass": "ชั้น/ห้อง",
          "name": "ชื่อ",
          "editButton": "แก้ไข",
          "saveButton": "บันทึก",
          "cancelButton": "ยกเลิก",
          "activityTitle": "สถานะการสำรวจจิตใจของฉัน",
          "emotionCount": "บันทึกอารมณ์",
          "testCount": "การทดสอบที่เสร็จสิ้น",
          "postCount": "การแบ่งปันความกังวล",
          "htpTitle": "การเดินทางศิลปะจิตใจ",
          "sctTitle": "สมุดบันทึกนักสำรวจความคิด",
          "personalityTitle": "เครื่องมือสำรวจบุคลิกภาพ",
          "friendshipTitle": "แผนที่ความสัมพันธ์กับเพื่อน",
          "gradeText": "ชั้น",
          "classText": "ห้อง"
        },
        "appInfo": {
          "title": "ข้อมูลแอป",
          "appName": "ชื่อแอป",
          "version": "เวอร์ชัน",
          "developer": "ผู้พัฒนา",
          "appNameValue": "ทีมสำรวจจิตใจ",
          "versionValue": "1.0.0",
          "developerValue": "ทีมพัฒนาสำรวจจิตใจ"
        }
      }
    },
    "modules": {
      "emotion": {
        "title": "เข็มทิศอารมณ์",
        "description": "บันทึกความรู้สึกของวันนี้"
      },
      "emotionLearning": {
        "title": "เรียนรู้อารมณ์",
        "description": "เรียนรู้คำศัพท์อารมณ์"
      },
      "sct": {
        "title": "สมุดสำรวจความคิด",
        "description": "สำรวจจิตใจด้วยการทำแบบทดสอบเติมประโยค"
      },
      "htp": {
        "title": "การเดินทางศิลปะจิตใจ",
        "description": "แสดงออกจิตใจผ่านการวาดรูป"
      },
      "worry": {
        "title": "กล้องโทรทรรศน์ความกังวล",
        "description": "แบ่งปันและแก้ไขความกังวลของคุณ"
      },
      "personality": {
        "title": "เครื่องมือสำรวจบุคลิกภาพ",
        "description": "สำรวจลักษณะบุคลิกภาพของคุณ"
      },
      "friendship": {
        "title": "แผนที่ความสัมพันธ์กับเพื่อน",
        "description": "เรียนรู้ความสัมพันธ์กับเพื่อนของคุณ",
        "reanalysis": {
          "confirmMessage": "🔄 คุณต้องการวิเคราะห์ผลลัพธ์ใหม่หรือไม่?\n\nผลลัพธ์จะถูกอัปเดตด้วยการวิเคราะห์ใหม่",
          "analyzing": "กำลังวิเคราะห์แผนที่ความสัมพันธ์กับเพื่อนใหม่...",
          "success": "✅ การวิเคราะห์ใหม่เสร็จสิ้นแล้ว!\nกรุณาตรวจสอบผลลัพธ์ใหม่",
          "error": "❌ เกิดข้อผิดพลาดระหว่างการวิเคราะห์ใหม่\nกรุณาลองใหม่อีกครั้งในภายหลัง"
        },
        "intro": {
          "title": "มาสำรวจแผนที่ความสัมพันธ์กับเพื่อนกันเถอะ!",
          "description1": "การทดสอบนี้เป็นเวลาพิเศษในการเรียนรู้ความสัมพันธ์กับเพื่อนร่วมชั้น",
          "startButton": "เริ่มการทดสอบ",
          "description2": "เลือกเพื่อนที่อยากอยู่ด้วยใน 6 สถานการณ์ต่างๆ และค้นพบสไตล์ความสัมพันธ์ที่เป็นเอกลักษณ์ของคุณ!",
          "methodTitle": "วิธีทำแบบทดสอบ",
          "methodDescription1": "เลือกเพื่อนในแต่ละสถานการณ์",
          "methodDescription2": "หากไม่มีเพื่อนที่เหมาะกับสถานการณ์นั้น คุณสามารถเลือก \"ไม่มี\" ได้",
          "methodDescription3": "ไม่มีคำตอบที่ถูกหรือผิด! เพียงแค่เลือกด้วยความรู้สึกที่จริงใจ",
          "startButton": "เริ่มทำแบบทดสอบ"
        },
        "questions": {
          "study": {
            "title": "เพื่อนที่ช่วยในการเรียน",
            "description": "เลือกเพื่อนที่ช่วยทำการบ้านหรืออธิบายเรื่องต่างๆ ได้ดีเมื่อเรียน (สูงสุด 2 คน)",
            "instruction": "เลือกเพื่อนที่ช่วยเหลือและดีในการเรียนร่วมกัน!"
          },
          "play": {
            "title": "เพื่อนที่สนุกในการเล่น",
            "description": "เลือกเพื่อนที่สามารถเล่นเกมหรือกิจกรรมสนุกๆ ด้วยกันในช่วงพักหรือหลังเลิกเรียน (สูงสุด 3 คน)",
            "instruction": "เลือกเพื่อนที่สนุกและน่าอยู่ด้วย!"
          },
          "support": {
            "title": "เพื่อนที่เชื่อถือได้และช่วยเหลือ",
            "description": "เลือกเพื่อนที่ช่วยเหลือหรือปลอบใจคุณเมื่อมีปัญหา (สูงสุด 2 คน)",
            "instruction": "เลือกเพื่อนที่เชื่อถือได้และพึ่งพาได้เสมอ!"
          },
          "leader": {
            "title": "เพื่อนที่มีภาวะผู้นำ",
            "description": "เลือกเพื่อนที่มีทักษะความเป็นผู้นำและสามารถนำชั้นเรียนได้ดี (สูงสุด 2 คน)",
            "instruction": "เลือกเพื่อนที่มีภาวะผู้นำและสามารถนำทางชั้นเรียนได้ดี!"
          },
          "creative": {
            "title": "เพื่อนที่มีความคิดสร้างสรรค์",
            "description": "เลือกเพื่อนที่คิดไอเดียใหม่ๆ และมีความคิดสร้างสรรค์ (สูงสุด 2 คน)",
            "instruction": "เลือกเพื่อนที่มีความคิดสร้างสรรค์และคิดไอเดียใหม่ๆ ได้ดี!"
          },
          "trust": {
            "title": "เพื่อนที่ไว้ใจมากที่สุด",
            "description": "เลือกเพื่อนที่คุณไว้ใจมากที่สุดและสามารถเล่าความลับได้ (สูงสุด 2 คน)",
            "instruction": "เลือกเพื่อนที่คุณไว้ใจมากที่สุดและสามารถพูดคุยอย่างจริงใจได้!"
          },
          "avoid": {
            "title": "เพื่อนที่ไม่อยากเล่นด้วย",
            "description": "หากมีเพื่อนที่คุณไม่อยากอยู่ด้วยในช่วงพักหรือกิจกรรมกลุ่ม กรุณาเลือก (ไม่เลือกก็ได้)",
            "instruction": "กรุณาตอบอย่างซื่อสัตย์ ข้อมูลนี้จะช่วยให้ครูสร้างสภาพแวดล้อมในห้องเรียนที่ดีขึ้น"
          }
        },
        "ui": {
          "noneOption": "❌ ไม่มีเพื่อนที่เหมาะกับสถานการณ์นี้",
          "noneSelected": "คุณเลือกว่าไม่มีเพื่อนที่เหมาะกับสถานการณ์นี้",
          "selectedCount": "คนที่เลือก",
          "nextButton": "ถัดไป",
          "previousButton": "ก่อนหน้า",
          "completeButton": "เสร็จสิ้น",
          "analyzing": "กำลังวิเคราะห์...",
          "backToDashboard": "🏠 กลับหน้าหลัก"
        },
        "progress": {
          "label": "ความคืบหน้า:",
          "stepFormat": "ขั้นตอน {current}/{total}",
          "percentFormat": "{percent}% ({stepText})"
        },
        "categories": {
          "study": "เพื่อนที่เรียนด้วยกัน",
          "play": "เพื่อนที่เล่นด้วยกัน",
          "support": "เพื่อนที่ช่วยเหลือ",
          "leader": "เพื่อนที่มีความเป็นผู้นำ",
          "trust": "เพื่อนที่ไว้วางใจได้",
          "avoid": "เพื่อนที่ไม่อยากเล่นด้วย"
        },
        "alreadyCompleted": {
          "title": "คุณได้ทำแบบทดสอบประจำเดือนนี้แล้ว!",
          "description1": "แบบทดสอบแผนที่มิตรภาพสามารถทำได้เดือนละครั้งเท่านั้น",
          "description2": "กรุณาลองใหม่ในเดือนหน้า!",
          "confirmButton": "ตกลง"
        }
      },
      "relationship": {
        "complete": {
          "title": "การทดสอบเสร็จสิ้น!",
          "description1": "เก่งมาก! ขอบคุณที่ตอบอย่างจริงใจ",
          "description2": "ตอนนี้มาดูสไตล์ความสัมพันธ์และคำแนะนำเพื่อนกันเถอะ!",
          "analyzeButton": "🔍 ดูผลการวิเคราะห์",
          "allCompleted": "เพื่อนร่วมชั้นทุกคนเข้าร่วมแล้ว!",
          "participationStatus": "ปัจจุบันมีนักเรียน {completed} คนจาก {total} คนที่เข้าร่วม",
          "completionRate": "เสร็จสิ้น {percent}%",
          "waitingMessage": "กรุณารอจนกว่าเพื่อนทุกคนจะเข้าร่วม!",
          "encourageMessage": "ชวนเพื่อนๆ เข้าร่วมเพื่อผลลัพธ์ที่ดีขึ้น",
          "backToDashboard": "🏠 กลับหน้าหลัก"
        },
        "alreadyCompleted": {
          "title": "คุณได้ทำแบบทดสอบประจำเดือนนี้แล้ว!",
          "description1": "เราแนะนำให้ทำแบบทดสอบแผนที่มิตรภาพเดือนละครั้ง",
          "description2": "คุณสามารถรอจนถึงเดือนหน้าหรือทำใหม่ตอนนี้ได้",
          "nextMonthButton": "รอเดือนหน้า",
          "retakeButton": "ทำใหม่",
          "confirmButton": "ตกลง"
        },
        "result": {
          "title": "ผลการทดสอบแผนที่ความสัมพันธ์กับเพื่อนของ {name}",
          "testDate": "วันที่ทดสอบ: {date}",
          "myRelationshipStyle": "การค้นพบสไตล์ความสัมพันธ์กับเพื่อนของฉัน",
          "specialAbilities": "ความสามารถพิเศษของฉัน:",
          "recommendedActions": "กิจกรรมที่ฉันทำได้ดี:",
          "friendshipTipsTitle": "เรื่องราวการเติบโตของความสัมพันธ์ในเดือนนี้",
          "myStyleLabel": "สไตล์ของฉัน",
          "practiceMethodsTitle": "วิธีปฏิบัติเดือนนี้:",
          "growthSuggestionsTitle": "เพื่อเติบโตมากขึ้น:",
          "relationshipGoalTitle": "เป้าหมายความสัมพันธ์กับเพื่อนส่วนตัวของฉัน",
          "relationshipGoals": {
            "bridge_builder": "เดือนนี้ เชื่อมต่อเพื่อนที่แตกต่างกันให้เป็นธรรมชาติมากขึ้น",
            "reliable_supporter": "เดือนนี้ เป็นที่พึ่งที่แข็งแกร่งสำหรับเพื่อนในยามยาก",
            "creative_leader": "เดือนนี้ ทำกิจกรรมใหม่และสร้างสรรค์กับเพื่อนให้สำเร็จ",
            "warm_friend": "เดือนนี้ สื่อสารกับเพื่อนด้วยใจที่ลึกซึ้งและจริงใจมากขึ้น",
            "growing_sprout": "เดือนนี้ สร้างมิตรภาพใหม่ทีละขั้นตอนอย่างค่อยเป็นค่อยไป",
            "cheerful_companion": "เดือนนี้ สร้างความทรงจำที่สนุกสนานมากขึ้นกับเพื่อน",
            "quiet_sage": "เดือนนี้ ให้คำแนะนำที่อบอุ่นและชาญฉลาดแก่เพื่อน",
            "active_explorer": "เดือนนี้ ประสบการณ์ความท้าทายและการผจญภัยใหม่กับเพื่อน",
            "caring_angel": "เดือนนี้ ดูแลเพื่อนอย่างใส่ใจและอบอุ่นมากขึ้น",
            "balanced_harmonizer": "เดือนนี้ สร้างความสัมพันธ์ที่สมดุลและกลมกลืนกับเพื่อนทุกคน"
          },
          "growthStoryTitle": "ข้อความให้กำลังใจสำหรับคุณ",
          "encouragementTitle": "ข้อความให้กำลังใจสำหรับคุณ",
          "encouragementMessage": "สิ่งสำคัญที่สุดในมิตรภาพคือความจริงใจ! คุณเป็นคนที่มีค่าสำหรับเพื่อนๆ แล้ว และคุณเชื่อมต่อกับพวกเขาด้วยวิธีพิเศษของคุณเอง บางครั้งอาจจะยาก แต่ช่วงเวลาเหล่านั้นล้วนเป็นประสบการณ์อันมีค่าที่ช่วยให้คุณเติบโตมากขึ้น มีความมั่นใจและสร้างความทรงจำที่มีความสุขมากมายกับเพื่อนๆ! คุณเป็นเพื่อนที่ยอดเยี่ยมจริงๆ! 💖",
          "newFriendRecommendations": "คำแนะนำเพื่อนใหม่",
          "recommendationIntro": "เราแนะนำเพื่อนใหม่โดยรวมผลลัพธ์จากแผนที่ความสัมพันธ์กับเพื่อนและเครื่องมือสำรวจบุคลิกภาพ!",
          "recommendationSubtitle": "สร้างความสัมพันธ์ใหม่!",
          "recommendedFriends": "เพื่อนที่แนะนำ",
          "recommendedFriendsDesc": "เหล่านี้คือเพื่อนที่เข้ากันได้ดีกับคุณที่คุณสามารถค้นพบใหม่!",
          "compatibilityScore": "ความเข้ากัน {score}%",
          "approachTips": "วิธีเป็นเพื่อนกัน",
          "personalityPromptTitle": "ทำแบบทดสอบเครื่องมือสำรวจบุคลิกภาพให้เสร็จ!",
          "personalityPromptDesc": "คุณจะได้รับคำแนะนำเพื่อนที่แม่นยำมากขึ้นโดยการทำแผนที่ความสัมพันธ์กับเพื่อนและเครื่องมือสำรวจบุคลิกภาพให้เสร็จทั้งคู่!",
          "personalityPromptButton": "ไปทำเครื่องมือสำรวจบุคลิกภาพ",
          "backToDashboard": "🏠 กลับไปที่แดชบอร์ดนักเรียน",
          "comprehensiveRecommendationGenerating": "กำลังสร้างคำแนะนำเพื่อนแบบครอบคลุม...",
          "comprehensiveRecommendationReady": "คำแนะนำเพื่อนแบบครอบคลุมพร้อมแล้ว!",
          "participationStatus": "นักเรียนในชั้นของเรา {completed} คนจาก {total} คน ({percent}%) ได้ทำเครื่องมือสำรวจบุคลิกภาพเสร็จแล้ว!",
          "generatingRecommendations": "เราจะสร้างคำแนะนำเพื่อนโดยรวมผลลัพธ์จากแผนที่ความสัมพันธ์กับเพื่อนและเครื่องมือสำรวจบุคลิกภาพ!",
          "pleaseWait": "กรุณารอสักครู่...",
          "recommendationCriteria": "เกณฑ์การแนะนำ: รูปแบบมิตรภาพ (30%) + ความเข้ากันของบุคลิกภาพ (50%) + ศักยภาพการพัฒนาความสัมพันธ์ (20%) = การวิเคราะห์แบบครอบคลุม",
          "insufficientData": "เพื่อนๆ เข้าร่วมเพียงพอแล้ว แต่ปัจจุบันมีข้อมูลเพื่อนไม่เพียงพอสำหรับการแนะนำ",
          "tryAgainLater": "กรุณารอสักหน่อยแล้วลองตรวจสอบอีกครั้ง!",
          "reanalyzeButton": "วิเคราะห์ใหม่",
          "compatibilityLevels": {
            "perfect": "เข้ากันได้อย่างสมบูรณ์แบบ",
            "veryGood": "เข้ากันได้ดีมาก",
            "good": "เข้ากันได้ดี",
            "decent": "เข้ากันได้พอสมควร"
          },
          "approachTips": "วิธีเป็นเพื่อนกัน",
          "titleSuffix": " ผลการทดสอบแผนที่มิตรภาพ",
          "testDateLabel": "วันที่ทดสอบ"
        }
      },
      "kfd": {
        "title": "การผจญภัยวาดภาพครอบครัว",
        "description": "แบ่งปันความรู้สึกผ่านภาพวาดครอบครัว"
      }
    },
    "emotion": {
      "selectMood": "กรุณาเลือกความรู้สึกหลักของวันนี้",
      "selectIntensity": "เลือกความรุนแรงของอารมณ์ที่คุณเลือก",
      "weak": "อ่อน",
      "normal": "ปกติ",
      "strong": "แรง",
      "reason": "กรุณาเขียนเหตุผล",
      "save": "บันทึก",
      "dashboard": {
        "notRecorded": "ยังไม่ได้บันทึกอารมณ์วันนี้",
        "clickToRecord": "บันทึกอารมณ์วันนี้ด้วยเข็มทิศอารมณ์"
      },
      "notification": {
        "recorded": "บันทึกอารมณ์แล้ว!"
      },
      "counseling": {
        "requestInProgress": "กำลังส่งคำขอปรึกษา...",
        "requestSuccess": "คำขอปรึกษาของคุณได้ส่งไปยังครูประจำชั้นแล้ว กรุณารอครูติดต่อกลับ",
        "requestError": "เกิดข้อผิดพลาดระหว่างการส่งคำขอปรึกษา",
        "pleaseWait": "กรุณารอสักครู่",
        "confirm": "ตกลง"
      }
    },
    "common": {
      "save": "บันทึก",
      "cancel": "ยกเลิก",
      "confirm": "ยืนยัน",
      "delete": "ลบ",
      "close": "ปิด",
      "retry": "ลองใหม่อีกครั้ง",
      "retryMessage": "กรุณาลองใหม่อีกครั้ง",
      "loading": "กำลังโหลด...",
      "error": "ข้อผิดพลาด",
      "success": "สำเร็จ",
      "next": "ถัดไป",
      "today": "วันนี้",
      "yesterday": "เมื่อวาน",
      "week": "สัปดาห์",
      "month": "เดือน",
      "year": "ปี"
    },
    "dayOfWeek": {
      "일": "อาทิตย์",
      "월": "จันทร์",
      "화": "อังคาร",
      "수": "พุธ", 
      "목": "พฤหัสบดี",
      "금": "ศุกร์",
      "토": "เสาร์"
    },
    "monthNames": [
      "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
      "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
    ],
    "htp": {
      "title": "การเดินทางศิลปะจิตใจ",
      "description": "วาดรูปบ้าน-ต้นไม้-คน เพื่อสำรวจจิตใจของคุณ",
      "intro": {
        "title": "🎨 ยินดีต้อนรับสู่การเดินทางศิลปะจิตใจ!",
        "description1": "การเดินทางนี้คือการค้นพบจิตใจของคุณผ่านการวาดภาพบ้าน ต้นไม้ และคน!",
        "description2": "ทักษะการวาดไม่สำคัญ! วาดด้วยใจก็เพียงพอแล้ว!",
        "stepHouse": "การผจญภัยบ้าน",
        "stepTree": "การผจญภัยต้นไม้",
        "stepPerson": "การผจญภัยคน",
        "explorerMessage": "เป็นนักสำรวจและสร้างรูปวาดพิเศษสามชิ้น แล้วตอบคำถามเกี่ยวกับแต่ละชิ้น!",
        "startButton": "🚀 เริ่มการผจญภัย!"
      },
      "drawing": {
        "titles": {
          "house": "🏠 การผจญภัยครั้งแรก: วาดบ้าน",
          "tree": "🌳 การผจญภัยครั้งที่สอง: วาดต้นไม้",
          "person": "👤 การผจญภัยครั้งที่สาม: วาดคน"
        },
        "instructions": {
          "house": "{studentName} นักสำรวจจิตใจ! มาวาดบ้านกันเถอะ!",
          "tree": "ตอนนี้มาวาดต้นไม้กันเถอะ!",
          "person": "สุดท้าย มาวาดคนกันเถอะ!"
        },
        "subtexts": {
          "house": "บ้านแบบไหนก็ได้! วาดอย่างอิสระเลย!",
          "tree": "ต้นไม้แบบไหนก็ดี! วาดอย่างอิสระเลย!",
          "person": "คนแบบไหนก็ได้ วาดด้วยความตั้งใจนะ!"
        },
        "guides": {
          "house": "🎨 ทักษะการวาดไม่สำคัญ! วาดด้วยใจก็พอแล้ว!",
          "tree": "🌿 วาดต้นไม้ที่นึกออกในใจของเธอ!",
          "person": "✨ ลองวาดให้เหมือนคนจริงๆ อย่างละเอียดดู!"
        },
        "drawOption": "🎨 วาดด้วยตัวเอง",
        "uploadOption": "📤 อัปโหลดรูปภาพ",
        "penTool": "ปากกา",
        "eraserTool": "ยางลบ",
        "clearCanvas": "ลบทั้งหมด",
        "tools": {
          "thickness": "ความหนา:"
        },
        "upload": {
          "dragText": "🖼️ ลากไฟล์รูปภาพมาที่นี่หรือ",
          "selectFile": "📁 เลือกไฟล์",
          "success": "🎨 อัปโหลดรูปภาพสำเร็จแล้ว!",
          "errorInvalidFile": "🖼️ อัปโหลดได้เฉพาะไฟล์รูปภาพเท่านั้น! (jpg, png, gif เป็นต้น)",
          "errorFileSize": "🖼️ ไฟล์มีขนาดใหญ่เกินไป! กรุณาเลือกรูปภาพที่มีขนาดไม่เกิน 10MB",
          "errorSelectFile": "🖼️ กรุณาเลือกไฟล์!",
          "errorLoadImage": "ไม่สามารถโหลดรูปภาพได้ กรุณาลองใช้รูปภาพอื่น",
          "errorReadFile": "ไม่สามารถอ่านไฟล์ได้ กรุณาลองใหม่อีกครั้ง"
        },
        "navigation": {
          "previous": "⬅️ ก่อนหน้า",
          "complete": "✅ การผจญภัยเสร็จสิ้น! ขั้นตอนต่อไป",
          "backToDashboard": "กลับไปแดชบอร์ด"
        },
        "timeEstimate": "⏱️ เวลาโดยประมาณ: 5-10 นาที",
        "titles": {
          "house": "🏠 การผจญภัยครั้งแรก: วาดบ้าน",
          "tree": "🌳 การผจญภัยครั้งที่สอง: วาดต้นไม้",
          "person": "👤 การผจญภัยครั้งที่สาม: วาดคน"
        },
        "progress": {
          "label": "ความคืบหน้าการผจญภัย: ",
          "preparing": "กำลังเตรียม",
          "stages": {
            "1": "วาดบ้าน",
            "2": "คำถามเกี่ยวกับบ้าน", 
            "3": "วาดต้นไม้",
            "4": "คำถามเกี่ยวกับต้นไม้",
            "5": "วาดคน", 
            "6": "คำถามเกี่ยวกับคน"
          },
          "stageText": "ขั้น"
        },
        "ready": "กำลังเตรียม",
        "tools": {
          "thickness": "ความหนา:"
        }
      },
      "questions": {
        "titles": {
          "house": "🏠 แบบสอบถามการผจญภัยบ้าน",
          "tree": "🌳 แบบสอบถามการผจญภัยต้นไม้",
          "person": "👤 แบบสอบถามการผจญภัยคน"
        }
      },
      "instructions": {
        "house": {
          "title": "🏠 การผจญภัยครั้งแรก: วาดบ้าน",
          "instruction": "{studentName} นักสำรวจจิตใจ! มาวาดบ้านกันเถอะ!",
          "subtext": "บ้านแบบไหนก็ได้! วาดอย่างอิสระเลย!",
          "guide": "🎨 ทักษะการวาดไม่สำคัญ! วาดด้วยใจก็พอแล้ว!"
        },
        "tree": {
          "title": "🌳 การผจญภัยครั้งที่สอง: วาดต้นไม้",
          "instruction": "ตอนนี้มาวาดต้นไม้กันเถอะ!",
          "subtext": "ต้นไม้แบบไหนก็ดี! วาดอย่างอิสระเลย!",
          "guide": "🌿 วาดต้นไม้ที่นึกขึ้นมาในใจ!"
        },
        "person": {
          "title": "👤 การผจญภัยครั้งที่สาม: วาดคน",
          "instruction": "สุดท้าย มาวาดคนกันเถอะ!",
          "subtext": "คนแบบไหนก็ดี วาดด้วยความตั้งใจนะ!",
          "guide": "✨ ลองวาดให้เหมือนคนจริงๆ ดูสิ!"
        }
      },
      "buttons": {
        "nextStep": "ขั้นตอนต่อไป",
        "backToDashboard": "กลับไปแดชบอร์ด",
        "complete": "เสร็จสิ้น",
        "submit": "ส่งงาน",
        "retry": "วาดใหม่",
        "clearCanvas": "ล้างภาพ"
      },
      "questions": {
        "titles": {
          "house": "🏠 แบบสอบถามการผจญภัยบ้าน",
          "tree": "🌳 แบบสอบถามการผจญภัยต้นไม้",
          "person": "👤 แบบสอบถามการผจญภัยคน"
        },
        "title": "กรุณาตอบคำถาม",
        "description": "กรุณาตอบคำถามเกี่ยวกับภาพวาดของคุณ",
        "submit": "🚀 ตอบครบแล้ว! การผจญภัยต่อไป",
        "instructions": {
          "house": "ภาพวาดที่สวยงามเสร็จสิ้นแล้ว! ตอนนี้กรุณาตอบคำถามพิเศษเกี่ยวกับภาพวาดของคุณ ไม่มีคำตอบที่ถูกต้อง ดังนั้นคิดและตอบอย่างอิสระ!",
          "tree": "ภาพวาดที่สวยงามเสร็จสิ้นแล้ว! ตอนนี้กรุณาตอบคำถามพิเศษเกี่ยวกับภาพวาดของคุณ ไม่มีคำตอบที่ถูกต้อง ดังนั้นคิดและตอบอย่างอิสระ!",
          "person": "ภาพวาดที่สวยงามเสร็จสิ้นแล้ว! ตอนนี้กรุณาตอบคำถามพิเศษเกี่ยวกับภาพวาดของคุณ ไม่มีคำตอบที่ถูกต้อง ดังนั้นคิดและตอบอย่างอิสระ!"
        },
        "myDrawing": {
          "house": "🏠 ภาพวาดบ้านของฉัน",
          "tree": "🌳 ภาพวาดต้นไม้ของฉัน", 
          "person": "👤 ภาพวาดคนของฉัน"
        },
        "detailedInstruction": "💡 กรุณาเขียนความคิดและความรู้สึกอย่างละเอียดเพื่อการวิเคราะห์จิตใจที่แม่นยำยิ่งขึ้น!",
        "questionCount": "คำถาม",
        "questionsTitle": "🎯 คำถามการผจญภัย",
        "placeholder": "เขียนความคิดในใจและเหตุผลที่รู้สึกแบบนั้นด้วยกัน! 💭",
        "characterCount": " ตัวอักษร",
        "completionGuide": "💡 คุณสามารถไปการผจญภัยต่อไปได้เมื่อตอบคำถามทั้งหมด!",
        "allCompleted": "✅ ตอบคำถามทั้งหมดเรียบร้อยแล้ว! สามารถไปขั้นตอนต่อไปได้!",
        "progressStatus": " คำตอบเสร็จแล้ว",
        "remaining": " เหลืออยู่"
      },
      "validation": {
        "title": "กรุณาบอกเราเพิ่มเติมเกี่ยวกับภาพวาดของคุณ!",
        "mainMessage1": "🤔 คำตอบปัจจุบันไม่เพียงพอสำหรับการวิเคราะห์ที่แม่นยำ",
        "mainMessage2": "คุณสามารถให้คำตอบที่ละเอียดมากขึ้นเพื่อการวิเคราะห์จิตใจที่ดีขึ้นได้ไหม?",
        "suggestionsTitle": "✨ กรุณาคิดเกี่ยวกับแต่ละคำถามแบบนี้!",
        "retryButton": "🔄 เพิ่มรายละเอียด",
        "continueButton": "➡️ ดำเนินการต่อ"
      },
      "completion": {
        "title": "🏆 การผจญภัยสำเร็จ!",
        "mainMessage": "คุณได้ทำการผจญภัยวาดภาพครบทุกอย่างแล้ว!",
        "subMessage": "ภาพวาดบ้าน ต้นไม้ และคน รวมถึงคำตอบคำถามทั้งหมดได้รับการบันทึกแล้ว",
        "houseComplete": "การผจญภัยบ้านสำเร็จ",
        "treeComplete": "การผจญภัยต้นไม้สำเร็จ",
        "personComplete": "การผจญภัยคนสำเร็จ", 
        "finalMessage": "ตอนนี้คลิกเพื่อดูผลลัพธ์และตรวจสอบการค้นพบของการผจญภัยของคุณ!",
        "showResultButton": "🔍 ดูผลลัพธ์การผจญภัย"
      },
      "analysisError": {
        "aiTitle": "มาทำให้การเดินทางศิลปะจิตใจของคุณลึกซึ้งมากขึ้น",
        "ruleTitle": "การวิเคราะห์การเดินทางศิลปะจิตใจเป็นเรื่องยาก",
        "scoreLabel": "คะแนนการมีส่วนร่วม:",
        "needMoreDetail": "เราต้องการคำตอบที่ละเอียดมากขึ้นเล็กน้อยเพื่อการวิเคราะห์จิตใจที่ลึกซึ้งขึ้น",
        "notEnoughData": "ภาพวาดและคำตอบที่คุณส่งมาไม่เพียงพอสำหรับการวิเคราะห์",
        "needSincereAnswer": "จำเป็นต้องมีภาพวาดและคำตอบที่จริงใจมากขึ้นเพื่อการวิเคราะห์จิตใจที่แม่นยำ",
        "goodPartsTitle": "👏 ส่วนที่ดี:",
        "issuesTitle": "📝 ส่วนที่ต้องปรับปรุง:",
        "suggestionsTitle": "💡 ลองทำแบบนี้ในครั้งต่อไป:",
        "defaultSuggestion1": "🎨 กรุณาวาดภาพแต่ละภาพให้ละเอียดและระมัดระวังมากขึ้น",
        "defaultSuggestion2": "💭 กรุณาให้คำตอบที่จริงใจและเฉพาะเจาะจงต่อคำถาม",
        "defaultSuggestion3": "🌟 ใช้เวลาคิดและตอบเพราะเป็นการแสดงออกถึงใจของคุณ",
        "defaultSuggestion4": "❤️ ไม่มีคำตอบที่ถูกต้อง ดังนั้นรู้สึกอิสระที่จะแสดงออก",
        "retryMessage": "คุณต้องการทำการเดินทางศิลปะจิตใจอีกครั้งทีละขั้นตอนไหม?",
        "retryButton": "🔄 ทำการทดสอบอีกครั้ง",
        "exitButton": "🚪 ออก"
      },
      "navigation": {
        "house": "บ้าน",
        "tree": "ต้นไม้",
        "person": "คน",
        "toDrawing": "ไปวาด",
        "toQuestions": "ไปคำถาม",
        "back": "กลับ"
      },
      "analysis": {
        "loading": {
          "title": "AI กำลังวิเคราะห์ภาพวาดของคุณอย่างละเอียด...",
          "subtitle": "กรุณารอสักครู่",
          "comprehensive": "AI กำลังวิเคราะห์ภาพวาดและคำตอบอย่างครอบคลุม... (ใช้เวลา 30-60 วินาที)",
          "mindAnalysis": "AI กำลังวิเคราะห์ลักษณะจิตใจของคุณ... กรุณารอสักครู่นะ!",
          "saving": "กำลังบันทึกผลการวิเคราะห์...",
          "steps": {
            "collecting": "เก็บข้อมูลภาพวาด",
            "formal": "วิเคราะห์รูปแบบ", 
            "content": "วิเคราะห์เนื้อหา",
            "interpretation": "สร้างการตีความแบบครอบคลุม",
            "saving": "บันทึกผลการวิเคราะห์"
          },
          "waitingTime": "ใช้เวลาประมาณ 30-60 วินาทีเพื่อการวิเคราะห์ที่แม่นยำยิ่งขึ้น"
        }
      },
      "confirmExit": "🚪 ต้องการปิดการเดินทางศิลปะจิตใจและกลับไปแดชบอร์ดหรือไม่?\n\nการบันทึกการทดสอบจนถึงตอนนี้จะไม่ถูกบันทึก",
      "confirmExitDuringTest": "ต้องการหยุดการเดินทางศิลปะจิตใจและกลับไปแดชบอร์ดหรือไม่?\n\n⚠️ คำเตือน: ความคืบหน้าการทดสอบทั้งหมดจะถูกลบ\n\nต้องการดำเนินการต่อหรือไม่?",
      "loading": {
        "preparingQuestions": "🔍 กำลังวิเคราะห์ภาพวาดและเตรียมคำถามพิเศษ...",
        "checkingDrawing": "🤖 AI กำลังตรวจสอบภาพวาดของคุณ...",
        "checkingAnswers": "🤖 AI กำลังตรวจสอบคำตอบของคุณ...",
        "validatingAll": "🤖 กำลังตรวจสอบคำตอบทั้งหมดอย่างครอบคลุม...",
        "organizingResults": "📝 กำลังจัดระเบียบผลการวิเคราะห์ AI...",
        "reanalyzing": "🎨 AI กำลังวิเคราะห์ภาพวาดของคุณใหม่...",
        "savingReflection": "กำลังบันทึกบันทึกสะท้อนความคิด..."
      },
      "alerts": {
        "analysisError": "เกิดปัญหาในการวิเคราะห์ กรุณาลองใหม่อีกครั้ง",
        "reanalysisComplete": "✨ การวิเคราะห์ใหม่เสร็จสิ้น!",
        "reanalysisError": "❌ เกิดข้อผิดพลาดในการวิเคราะห์ใหม่ กรุณาลองใหม่อีกครั้ง"
      },
      "confirmReanalysis": "🔄 ต้องการวิเคราะห์ผลลัพธ์ใหม่หรือไม่?\n\nผลลัพธ์จะถูกอัปเดตด้วยการวิเคราะห์ใหม่",
      "confirmRedraw": "🎨 ต้องการวาดภาพใหม่หรือไม่? (ภาพวาดปัจจุบันจะถูกลบ)",
      "confirmExitInProgress": "🎨 มีเนื้อหาที่กำลังดำเนินการอยู่ ต้องการออกจริงหรือไม่?",
      "reflection": {
        "saveFailure": "การบันทึกบันทึกสะท้อนความคิดล้มเหลว\n\nยังต้องการกลับไปแดชบอร์ดหรือไม่?\n\n✅ ตกลง: ไปที่แดชบอร์ด\n❌ ยกเลิก: ดำเนินการต่อกับบันทึกสะท้อนความคิด",
        "saveException": "เกิดข้อยกเว้นขณะบันทึกบันทึกสะท้อนความคิด\n\nยังต้องการกลับไปแดชบอร์ดหรือไม่?",
        "saveError": "เกิดข้อผิดพลาดขณะบันทึกบันทึกสะท้อนความคิด\nยังต้องการกลับไปแดชบอร์ดหรือไม่?",
        "modified": "📝 คุณได้แก้ไขบันทึกสะท้อนความคิดแล้ว!\n\nต้องการบันทึกการเปลี่ยนแปลงและกลับไปแดชบอร์ดหรือไม่?\n\n✅ ตกลง: บันทึกและไปแดชบอร์ด\n❌ ยกเลิก: แก้ไขต่อ",
        "fieldNames": {
          "surprised": "ส่วนที่น่าประหลาดใจที่สุดจากผลการวิเคราะห์ภาพวาด",
          "discovery": "ด้านใหม่ของตัวเองที่ค้นพบ",
          "strengths": "ด้านที่ต้องการพัฒนาต่อไป"
        }
      },
      "result": {
        "title": "ผลการวิเคราะห์",
        "analyzing": "กำลังวิเคราะห์ภาพวาดของคุณ...",
        "complete": "การวิเคราะห์เสร็จสิ้นแล้ว!",
        "header": {
          "title": "ผลลัพธ์การเดินทางศิลปะจิตใจ",
          "testDate": "วันที่ทดสอบ: {date}",
          "studentName": "ผลลัพธ์การเดินทางศิลปะจิตใจของ {name}",
          "reanalyzeButton": "🔄 วิเคราะห์ใหม่"
        },
        "sections": {
          "gallery": {
            "title": "แกลลอรี่ภาพวาดของฉัน"
          },
          "mindFindings": {
            "title": "สิ่งที่ฉันค้นพบในภาพวาดของฉัน"
          },
          "positiveFindings": {
            "title": "ลักษณะจิตใจเชิงบวก",
            "icon": "💎"
          },
          "challengingFindings": {
            "title": "พื้นที่สำหรับการเติบโต",
            "icon": "🌱"
          },
          "recommendations": {
            "title": "การปฏิบัติเพื่อการเติบโตของจิตใจ",
            "icon": "🎯"
          },
          "comprehensiveAnalysis": {
            "title": "การวิเคราะห์แบบครอบคลุม",
            "icon": "📋"
          },
          "captainMessage": {
            "title": "ข้อความจากกัปตันผจญภัย",
            "icon": "💌",
            "to": "ถึง {name}",
            "from": "ด้วยการให้กำลังใจ",
            "signature": "เชียร์ {name} เสมอ 🌈"
          },
          "reflection": {
            "title": "บันทึกการไตร่ตรองการเดินทางศิลปะจิตใจ",
            "icon": "📝",
            "subtitle": "โปรดเขียนความคิดและการค้นพบใหม่ของคุณจากการวาดภาพและดูผลการวิเคราะห์อย่างอิสระ",
            "questions": {
              "surprised": {
                "label": "💭 ส่วนใดของผลการวิเคราะห์ภาพวาดที่น่าประหลาดใจที่สุด?",
                "placeholder": "ตัวอย่าง: เป็นสิ่งที่น่าอัศจรรย์ที่เห็นหัวใจอบอุ่นในบ้านที่ฉันวาด"
              },
              "discovery": {
                "label": "🎨 คุณค้นพบแง่มุมใหม่ของตัวเองอะไรบ้างจากการเดินทางศิลปะจิตใจ?",
                "placeholder": "ตัวอย่าง: ฉันไม่รู้มาก่อน แต่ฉันได้เรียนรู้ว่าฉันเป็นคนละเอียดและรอบคอบ"
              },
              "strengths": {
                "label": "🌟 คุณต้องการพัฒนาแง่มุมใดของตัวเองเพิ่มเติม?",
                "placeholder": "ตัวอย่าง: ฉันต้องการพัฒนาความสามารถในการคิดอย่างสร้างสรรค์"
              }
            },
            "saveButton": "💾 บันทึกบันทึกการไตร่ตรอง"
          },
          "disclaimer": {
            "header": "💡 ผลลัพธ์เหล่านี้เป็นวัสดุอ้างอิงที่ AI ช่วยเหลือ!",
            "content": [
              "ผลการทดสอบเหล่านี้เป็นวัสดุอ้างอิงเพื่อเข้าใจตัวเองให้ดีขึ้น",
              "หากคุณต้องการการให้คำปรึกษาที่แม่นยำ โปรดพูดคุยกับครูหรือนักปรึกษาเฉพาะทาง",
              "หากคุณมีคำถามใดๆ โปรดถามครูประจำชั้นของคุณได้ตลอดเวลา"
            ]
          }
        },
        "defaultAnalysis": {
          "overallMindState": "โดยรวมแล้วแสดงการพัฒนาทางอารมณ์ที่มั่นคง โดยมีลักษณะเด่นของการมีสมาธิและความรอบคอบ แสดงการพัฒนาบุคลิกภาพที่สมดุลด้วยแนวโน้มส่วนบุคคลที่แข็งแกร่งในขณะที่มีการพิจารณาผู้อื่น มีแนวโน้มการเป็นคนประณีตที่ต้องการการจัดการความเครียด",
          "positiveFindings": [
            "ความสามารถที่ยอดเยี่ยมในการคิดอย่างสงบและปฏิบัติอย่างรอบคอบ",
            "มีความอดทนและสมาธิในการทำสิ่งที่เริ่มให้เสร็จ",
            "รู้วิธีสังเกตและใส่ใจอารมณ์ของผู้อื่นอย่างระมัดระวัง",
            "ให้ความสำคัญกับเวลาส่วนตัวและชอบความสัมพันธ์ที่ลึกซึ้ง"
          ],
          "challengingFindings": [
            "บางครั้งรู้สึกยากที่จะพูดคุยกับคนใหม่ๆ",
            "บางครั้งลังเลที่จะลองสิ่งใหม่ๆ เพราะกังวลเรื่องความผิดพลาด",
            "รู้สึกยากที่จะแสดงความเห็นของตัวเอง",
            "บางครั้งรู้สึกเครียดเพราะความปรารถนาที่แรงกล้าที่จะสมบูรณ์แบบ"
          ],
          "recommendations": [
            "บอกครอบครัวเกี่ยวกับอารมณ์หนึ่งที่คุณรู้สึกในวันนั้นทุกวัน",
            "ลองงานอดิเรกหรือกิจกรรมใหม่ๆ สัปดาห์ละครั้ง",
            "ฝึกเริ่มสนทนากับเพื่อนก่อน"
          ],
          "encouragementLetter": "สวัสดี! ผ่านการเดินทางศิลปะจิตใจวันนี้ เราสามารถค้นพบหัวใจพิเศษของคุณได้ ลักษณะที่สงบและรอบคอบของคุณ และหัวใจอบอุ่นที่ใส่ใจผู้อื่นนั้นน่าประทับใจมาก ฉันหวังว่าคุณจะยังคงหวงแหนจุดแข็งพิเศษของตัวเองในขณะที่ค่อยๆ สร้างความกล้าหาญในการลองสิ่งใหม่ๆ!"
        },
        "messages": {
          "analysisProgress": [
            "🔍 กำลังวิเคราะห์ภาพวาดบ้าน...",
            "🌳 กำลังวิเคราะห์ภาพวาดต้นไม้...",
            "👤 กำลังวิเคราะห์ภาพวาดคน...",
            "📝 กำลังวิเคราะห์คำตอบคำถาม...",
            "🧠 กำลังทำความเข้าใจลักษณะจิตใจอย่างครอบคลุม..."
          ],
          "finalSteps": [
            "📄 กำลังเตรียมแผ่นผลลัพธ์... เกือบเสร็จแล้ว!"
          ]
        }
      }
    },
    "personality": {
      "intro": {
        "title": "ยินดีต้อนรับสู่เครื่องมือสำรวจบุคลิกภาพ!",
        "description1": "แบบทดสอบนี้ช่วยให้คุณรู้จักลักษณะบุคลิกภาพของตนเอง",
        "description2": "โปรดตอบอย่างตรงไปตรงมาใน 60 ข้อคำถาม ไม่มีถูกหรือผิด!",
        "exampleTitle": "วิธีทำแบบทดสอบ",
        "example1": "อ่านแต่ละข้อและเลือกว่าตรงกับตัวคุณมากน้อยแค่ไหน",
        "example2": "✅ เห็นด้วยอย่างยิ่ง ~ ❌ ไม่เห็นด้วยอย่างยิ่ง",
        "startButton": "เริ่มทำแบบทดสอบ"
      },
      "question": {
        "progressLabel": "ความคืบหน้า: ",
        "previous": "ก่อนหน้า",
        "next": "ถัดไป",
        "complete": "เสร็จสิ้น",
        "backToDashboard": "กลับไปแดชบอร์ด",
        "pleaseSelectAnswer": "กรุณาเลือกคำตอบ"
      },
      "complete": {
        "title": "ทำแบบทดสอบบุคลิกภาพเสร็จเรียบร้อย!",
        "description1": "เก่งมาก! ขอบคุณที่ตอบอย่างจริงใจ",
        "description2": "กดปุ่มวิเคราะห์เพื่อดูผลลัพธ์",
        "analyzeButton": "วิเคราะห์ผล"
      },
      "ui": {
        "backToDashboard": "กลับ"
      },
      "result": {
        "summaryTitle": "สรุปผลบุคลิกภาพ",
        "overallScore": "คะแนนรวม",
        "areStrengths": "จุดเด่น",
        "writeReflectionAlert": "📝 ต้องเขียนสมุดบันทึกสะท้อนความคิดให้ครบก่อนกลับไปแดชบอร์ด!",
        "incompleteFields": "รายการที่ต้องเขียนให้ครบ:",
        "minCharacters": "กรุณาเขียนอย่างน้อย 5 อักษรในแต่ละหัวข้อ",
        "saved": "บันทึกสะท้อนความคิดถูกบันทึกแล้ว",
        "saveError": "เกิดข้อผิดพลาดระหว่างบันทึกสมุดสะท้อนความคิด"
      },
      "dimensions": {
        "extraversion": "ความกล้าแสดงออก",
        "conscientiousness": "ความรอบคอบ",
        "agreeableness": "ความเป็นมิตร",
        "neuroticism": "ความมั่นคงทางอารมณ์",
        "openness": "ความเปิดกว้าง"
      },
      "insight": {
        "facetTitle": "มองบุคลิกภาพของคุณให้ละเอียดขึ้น",
        "strengthsTitle": "สิ่งที่โดดเด่นที่สุด",
        "level": { "high": "สูง", "mid": "ปานกลาง", "low": "ต่ำ" },
        "reliabilityTitle": "ผลนี้เชื่อถือได้แค่ไหน?",
        "reliabilityHigh": "ผลนี้เชื่อถือได้",
        "reliabilityHighDesc": "คุณอ่านคำถามอย่างตั้งใจและตอบอย่างสม่ำเสมอ สามารถใช้ผลนี้ได้อย่างมั่นใจ",
        "reliabilityMedium": "ควรใช้ผลนี้เป็นข้อมูลอ้างอิง",
        "reliabilityMediumDesc": "นิสัยการตอบอาจทำให้ผลต่างจากตัวตนจริงเล็กน้อย ลองดูเหตุผลด้านล่าง",
        "reliabilityLow": "แนะนำให้ทำแบบทดสอบอีกครั้ง",
        "reliabilityLowDesc": "รูปแบบการตอบชี้ว่าผลครั้งนี้อาจไม่ตรงกับบุคลิกจริง ลองทำใหม่ช้าๆ เมื่อรู้สึกสบายใจ",
        "reasons": {
          "straightline": "คุณเลือกคำตอบเดิมติดต่อกันหลายข้อมาก",
          "midrate": "คุณเลือก 'เฉยๆ' บ่อยมาก",
          "extreme": "คุณเลือกเฉพาะคำตอบสองขั้วเป็นส่วนใหญ่",
          "acquiescence": "คำตอบเอนเอียงไปข้างเดียวโดยไม่เกี่ยวกับเนื้อหาคำถาม",
          "inconsistent": "คุณตอบคำถามที่ตรงข้ามกันด้วยคำตอบคล้ายกัน",
          "missing": "มีคำถามที่ยังไม่ได้ตอบ"
        },
        "facets": {
          "sociability": { "name": "ความชอบเข้าสังคม", "high": "คุณได้พลังจากการอยู่กับเพื่อนๆ" },
          "assertiveness": { "name": "ความกล้าแสดงความคิด", "high": "คุณพูดความคิดของตัวเองได้ชัดเจน" },
          "energy": { "name": "พลังงาน", "high": "คุณมีพลังเต็มเปี่ยมและชอบทำกิจกรรม" },
          "compassion": { "name": "ความเห็นอกเห็นใจ", "high": "คุณรับรู้ความรู้สึกของเพื่อนและช่วยเหลือ" },
          "respectfulness": { "name": "ความสุภาพปรองดอง", "high": "คุณสุภาพและคลี่คลายความขัดแย้งได้ดี" },
          "trust": { "name": "ความไว้วางใจ", "high": "คุณมีใจอบอุ่นที่เชื่อใจผู้คน" },
          "organization": { "name": "ความเป็นระเบียบ", "high": "คุณจัดของและงานได้เรียบร้อย" },
          "productiveness": { "name": "การทำงานให้สำเร็จ", "high": "คุณทำงานเสร็จโดยไม่ผัดวันประกันพรุ่ง" },
          "responsibility": { "name": "ความรับผิดชอบ", "high": "คุณรักษาหน้าที่และคำสัญญา" },
          "anxiety": { "name": "ความกังวล", "high": "คุณมักมีเรื่องกังวลบ่อย" },
          "depression": { "name": "ความหม่นหมอง", "high": "บางวันคุณรู้สึกใจหม่นๆ" },
          "volatility": { "name": "อารมณ์ขึ้นลง", "high": "อารมณ์ของคุณเปลี่ยนแปลงมาก" },
          "curiosity": { "name": "ความใฝ่รู้", "high": "คุณค้นหาคำตอบของสิ่งที่สงสัยด้วยตัวเอง" },
          "aesthetics": { "name": "ความซาบซึ้งในความงาม", "high": "สิ่งสวยงามทำให้ใจคุณเคลื่อนไหว" },
          "imagination": { "name": "จินตนาการสร้างสรรค์", "high": "คุณจินตนาการและสร้างสิ่งใหม่ๆ" }
        }
      },
      "questions": [
        "ฉันทำความรู้จักกับเพื่อนใหม่ได้ง่าย",
        "เมื่อเพื่อนกำลังลำบาก ฉันอยากช่วยเหลือ",
        "ฉันจัดโต๊ะและของใช้ของฉันให้เรียบร้อย",
        "ฉันมีเรื่องกังวลอยู่บ่อยๆ",
        "การเรียนรู้สิ่งใหม่ๆ เป็นเรื่องสนุกสำหรับฉัน",
        "การอยู่กับเพื่อนๆ ทำให้ฉันมีพลัง",
        "ถ้าเพื่อนเศร้า ฉันจะเข้าไปปลอบใจ",
        "ฉันเตรียมของที่ต้องใช้ไปโรงเรียนไว้ล่วงหน้า",
        "ฉันตื่นเต้นมากก่อนสอบหรือก่อนการนำเสนอ",
        "เมื่อสงสัยอะไร ฉันจะค้นหาคำตอบด้วยตัวเอง",
        "ฉันทักทายก่อนแม้กับเพื่อนที่เพิ่งเจอกันครั้งแรก",
        "เมื่อเห็นเพื่อนหรือสัตว์ที่ป่วย ฉันรู้สึกเป็นห่วง",
        "ก่อนเริ่มทำงาน ฉันคิดก่อนว่าจะทำตามลำดับอย่างไร",
        "ฉันมักกังวลว่าจะมีเรื่องไม่ดีเกิดขึ้น",
        "ฉันมักสงสัยว่า \"ทำไมถึงเป็นแบบนั้น\" กับหลายๆ เรื่อง",
        "ฉันชอบอยู่เงียบๆ คนเดียวมากกว่าเล่นกับเพื่อนหลายคน",
        "ฉันไม่ค่อยสนใจเรื่องของเพื่อนคนอื่น",
        "ฉันมักลืมว่าวางของไว้ที่ไหนจนต้องตามหาบ่อยๆ",
        "แม้มีเรื่องกังวล ใจของฉันก็สงบลงได้เร็ว",
        "เมื่อเจอสิ่งที่ไม่รู้ ฉันก็ไม่ค่อยอยากรู้เพิ่ม",
        "ในงานกลุ่ม ฉันมักพูดความคิดของฉันก่อน",
        "ฉันฟังความคิดเห็นของเพื่อนจนจบแม้จะคิดต่างกัน",
        "ฉันเริ่มทำสิ่งที่ต้องทำทันทีโดยไม่ผัดวันประกันพรุ่ง",
        "บางครั้งฉันรู้สึกหดหู่หรือเศร้าโดยไม่มีเหตุผล",
        "ภาพวาดหรือดนตรีที่งดงามทำให้ใจฉันรู้สึกซาบซึ้ง",
        "ฉันพูดได้อย่างมั่นใจแม้ต้องนำเสนอหน้าคนจำนวนมาก",
        "เมื่อทะเลาะกับเพื่อน ฉันพยายามคืนดีก่อน",
        "เมื่อเริ่มทำสิ่งใดแล้ว ฉันจะทำจนเสร็จ",
        "เมื่ออะไรๆ ไม่เป็นไปด้วยดี ฉันรู้สึกว่าเป็นเพราะฉันไม่เก่ง",
        "บางครั้งฉันมองความงามของธรรมชาตินานๆ",
        "เวลาเล่นกับเพื่อน ฉันมักเป็นคนนำการเล่น",
        "ฉันพยายามพูดอย่างสุภาพกับผู้ใหญ่และเพื่อนๆ",
        "ฉันทำการบ้านและงานที่ต้องทำเสร็จภายในเวลาที่กำหนด",
        "บางวันฉันไม่มีแรงและไม่อยากทำอะไรเลย",
        "ฉันชอบกิจกรรมศิลปะ เช่น ร้องเพลง วาดภาพ เต้นรำ",
        "ถึงแม้มีสิ่งที่อยากพูด ฉันก็มักเงียบไว้มากกว่าจะพูดออกมา",
        "ฉันทะเลาะกับเพื่อนบ่อยๆ",
        "สิ่งที่ไม่อยากทำ ฉันมักทำแบบลวกๆ ให้ผ่านไป",
        "ใจของฉันสงบและสบายเกือบตลอดเวลา",
        "ฉันไม่ค่อยสนใจภาพวาดหรือดนตรี",
        "กิจกรรมที่ได้เคลื่อนไหวร่างกายทำให้ฉันตื่นเต้นสนุกสนาน",
        "ฉันเชื่อว่าเพื่อนๆ จะรักษาสัญญาที่ให้ไว้กับฉัน",
        "ฉันไม่ลืมและทำหน้าที่ที่ได้รับมอบหมายในโรงเรียน",
        "อารมณ์ของฉันเปลี่ยนขึ้นลงกะทันหันบ่อยๆ",
        "ฉันชอบแต่งเรื่องหรือสร้างภาพวาดของตัวเอง",
        "ฉันเล่นและทำกิจกรรมได้ทั้งวันโดยไม่เหนื่อย",
        "ฉันคิดว่าคนส่วนใหญ่มีจิตใจดี",
        "ฉันรักษาสัญญาที่ให้ไว้กับเพื่อน",
        "เมื่อโกรธแล้ว ฉันสงบใจเองได้ยาก",
        "ฉันสนุกกับการจินตนาการสิ่งใหม่ๆ ในหัว",
        "เมื่อมีเรื่องน่าตื่นเต้น ฉันแสดงความรู้สึกออกมาเสียงดัง",
        "ฉันสามารถให้เพื่อนยืมของของฉันได้",
        "ถ้างานของฉันมีข้อผิดพลาด ฉันจะแก้ไขด้วยตัวเอง",
        "เรื่องเล็กๆ น้อยๆ ก็ทำให้ฉันหงุดหงิดบ่อยๆ",
        "ฉันมักคิดวิธีใหม่ๆ ที่แตกต่างจากคนอื่นได้",
        "ฉันชอบกิจกรรมเงียบๆ มากกว่ากิจกรรมที่คึกคัก",
        "ฉันมักสงสัยว่าคนอื่นอาจหลอกฉัน",
        "ฉันมักลืมงานที่ได้รับมอบหมายบ่อยๆ",
        "แม้มีเรื่องเสียใจ ฉันก็กลับมารู้สึกดีได้เร็ว",
        "ฉันสบายใจกับวิธีเดิมมากกว่าลองวิธีใหม่"
      ],
      "confirmExit": "คุณต้องการหยุดการทดสอบบุคลิกภาพและกลับไปที่แดชบอร์ดหรือไม่?\n\n⚠️ คำเตือน: ความคืบหน้าทั้งหมดจะถูกลบ\n\nคุณต้องการดำเนินการต่อหรือไม่?",
      "responseOptions": {
        "1": "ไม่เห็นด้วยอย่างยิ่ง",
        "2": "ไม่เห็นด้วย",
        "3": "เฉยๆ",
        "4": "เห็นด้วย", 
        "5": "เห็นด้วยอย่างยิ่ง"
      },
      "progress": {
        "label": "ความคืบหน้า: ",
        "questionUnit": "ข้อ",
        "of": "/"
      },
      "analysis": {
        "preparing": "กำลังเตรียมผลการวิเคราะห์บุคลิกภาพ",
        "aiGenerating": "AI กำลังสร้างการวิเคราะห์เฉพาะบุคคล...",
        "completionMessage": "เราจะแสดงผลลัพธ์ที่สมบูรณ์เมื่อการวิเคราะห์ทั้งหมดเสร็จสิ้น!",
        "steps": {
          "basicAnalysis": "กำลังวิเคราะห์ลักษณะบุคลิกภาพพื้นฐาน...",
          "comprehensiveAnalysis": "กำลังสร้างการวิเคราะห์บุคลิกภาพแบบครบถ้วน...",
          "recommendations": "กำลังวิเคราะห์กิจกรรมที่แนะนำเฉพาะบุคคล...",
          "friendAdvice": "กำลังสร้างคำแนะนำเกี่ยวกับความสัมพันธ์กับเพื่อน...",
          "traitDescriptions": "กำลังเสร็จสิ้นคำอธิบายลักษณะบุคลิกภาพโดยละเอียด...",
          "complete": "การวิเคราะห์เสร็จสิ้น! กำลังเตรียมผลลัพธ์..."
        }
      },
      "results": {
        "comprehensiveAnalysis": "การวิเคราะห์บุคลิกภาพแบบครบถ้วน",
        "big5Analysis": "การวิเคราะห์บุคลิกภาพ 5 องค์ประกอบ",
        "traitDetails": "การวิเคราะห์ลักษณะบุคลิกภาพโดยละเอียด",
        "recommendations": "กิจกรรมแนะนำเฉพาะบุคคล",
        "friendAdvice": "คำแนะนำการปรับปรุงความสัมพันธ์กับเพื่อน",
        "reflection": "บันทึกการสะท้อนบุคลิกภาพของฉัน"
      },
      "traits": {
        "extraversion": "บุคลิกแบบร่าเริง",
        "agreeableness": "บุคลิกแบบใจดี", 
        "conscientiousness": "บุคลิกแบบมีระเบียบ",
        "neuroticism": "บุคลิกแบบอารมณ์หลากหลาย",
        "openness": "บุคลิกแบบชอบสิ่งใหม่",
        "emotionalStability": "บุคลิกแบบสงบ",
        "labels": {
          "introversion": "บุคลิกแบบเงียบ",
          "extraversion": "บุคลิกแบบร่าเริง",
          "uncooperative": "บุคลิกแบบอิสระ",
          "cooperative": "บุคลิกแบบใจดี", 
          "unplanned": "บุคลิกแบบยืดหยุ่น",
          "planned": "บุคลิกแบบมีระเบียบ",
          "unstable": "บุคลิกแบบอารมณ์หลากหลาย",
          "stable": "บุคลิกแบบสงบ",
          "conservative": "บุคลิกแบบชอบสิ่งคุ้นเคย",
          "open": "บุคลิกแบบชอบสิ่งใหม่"
        }
      },
      "traitExplanations": {
        "extraversion": "🎉 แสดงว่าคุณชอบเล่นกับเพื่อนๆ และมีพลังงานมากแค่ไหน!",
        "agreeableness": "🤝 แสดงว่าคุณชอบช่วยเหลือเพื่อนและอยู่ด้วยกันมากแค่ไหน!",
        "conscientiousness": "📚 แสดงว่าคุณทำแผนและรักษาคำสัญญาได้ดีแค่ไหน!",
        "neuroticism": "😌 แสดงว่าคุณใจเย็นและรับมือกับความกังวลได้ดีแค่ไหน!",
        "openness": "🚀 แสดงว่าคุณชอบเรียนรู้สิ่งใหม่และใช้จินตนาการมากแค่ไหน!"
      },
      "traitDescriptions": {
        "extraversion": "แสดงให้เห็นว่าคุณชอบอยู่กับผู้อื่นและมีความกระตือรือร้นมากแค่ไหน",
        "agreeableness": "แสดงให้เห็นว่าคุณร่วมมือและเอาใจใส่ผู้อื่นมากแค่ไหน",
        "conscientiousness": "แสดงให้เห็นว่าคุณวางแผนล่วงหน้าและทำตัวอย่างมีความรับผิดชอบมากแค่ไหน",
        "neuroticism": "แสดงให้เห็นว่าอารมณ์ของคุณมั่นคงและจัดการกับความเครียดได้ดีแค่ไหน",
        "openness": "แสดงให้เห็นว่าคุณชอบสิ่งใหม่ๆ และมีความคิดสร้างสรรค์มากแค่ไหน"
      },
        "reflection": {
          "title": "บันทึกการสะท้อนผลการสำรวจบุคลิกภาพ",
          "subtitle": "คุณคิดอย่างไรหลังจากดูผลการทดสอบ? กรุณาเขียนอย่างอิสระเกี่ยวกับสิ่งที่คุณเรียนรู้ใหม่หรือรู้สึกเกี่ยวกับบุคลิกภาพของคุณ",
          "question1": "ส่วนใดของผลการวิเคราะห์บุคลิกภาพที่น่าแปลกใจที่สุด?",
          "question2": "คุณอยากพัฒนาด้านใดของตัวเองมากขึ้น?",
          "placeholder1": "เช่น) ฉันคิดว่ามันเผยให้เห็นบุคลิกภาพของฉันได้ดีจริงๆ...",
          "placeholder2": "เช่น) ฉันอยากลดความเครียดจากการพยายามให้สมบูรณ์แบบและคิดอย่างอิสระมากขึ้น...",
          "saveSuccess": "บันทึกการสะท้อนถูกบันทึกแล้ว!",
          "saveButton": "← บันทึกและกลับไปที่แดชบอร์ดนักเรียน"
        },
        "disclaimer": {
          "title": "ผลลัพธ์นี้เป็นข้อมูลอ้างอิงที่ AI ช่วยเหลือ!",
          "items": [
            "ผลการทดสอบนี้เป็นข้อมูลอ้างอิงเพื่อช่วยให้คุณ<span style=\"color: #007bff; font-weight: 500;\">เข้าใจ</span>ตัวเองได้ดีขึ้น",
            "หากต้องการคำปรึกษาที่แม่นยำ กรุณาพูดคุยกับครูหรือ<span style=\"color: #007bff; font-weight: 500;\">นักจิตวิทยา</span>",
            "หากมีข้อสงสัย กรุณา<span style=\"color: #007bff; font-weight: 500;\">สอบถาม</span>ครูประจำชั้นได้ตลอดเวลา"
          ]
        },
        "reanalysis": {
          "confirmMessage": "🔄 คุณต้องการวิเคราะห์ผลลัพธ์ใหม่หรือไม่?\n\nผลลัพธ์จะถูกอัปเดตด้วยการวิเคราะห์ใหม่",
          "loadingMessage": "กำลังวิเคราะห์ผลลัพธ์ใหม่...",
          "successMessage": "📊 การวิเคราะห์ใหม่เสร็จสิ้น!\n\nอัปเดตด้วยผลการวิเคราะห์ใหม่แล้ว",
          "errorMessage": "เกิดข้อผิดพลาดระหว่างการวิเคราะห์ใหม่: {error}\n\nกรุณาลองทำแบบทดสอบใหม่อีกครั้ง"
        },
      "fallbacks": {
        "comprehensiveAnalysis": "การเข้าใจลักษณะของตนเองและเติบโตผ่านการวิเคราะห์บุคลิกภาพเฉพาะบุคคลเป็นสิ่งสำคัญ",
        "recommendations": "การแสดงศักยภาพของคุณผ่านกิจกรรมต่างๆ ที่เข้ากับบุคลิกภาพของคุณเป็นสิ่งที่มีประสิทธิภาพ",
        "friendAdvice": "ความเข้าใจซึ่งกันและกันและความร่วมมือเป็นสิ่งสำคัญสำหรับการสร้างความสัมพันธ์ที่กลมกลืนกับเพื่อน",
        "traitTip": "ค้นหาวิธีที่จะเข้าใจลักษณะของตนเองและเข้ากันได้อย่างกลมกลืนกับผู้อื่น"
      },
      "levels": {
        "very_high": "สูงมาก",
        "high": "สูง", 
        "somewhat_high": "ค่อนข้างสูง",
        "average": "ปานกลาง",
        "somewhat_low": "ค่อนข้างต่ำ",
        "low": "ต่ำ",
        "very_low": "ต่ำมาก"
      },
      "header": {
        "title": " ผลการสำรวจบุคลิกภาพ",
        "testDate": "วันที่ทดสอบ:",
        "retakeButton": "🔄 วิเคราะห์ใหม่"
      },
      "recommendations": {
        "categories": {
          "creative": "กิจกรรม\nศิลปะ",
          "physical": "กิจกรรม\nกาย", 
          "learning": "การเรียนรู้\nที่สนุก"
        },
        "defaultTitles": {
          "creative": "การสร้างสรรค์ของฉัน",
          "physical": "การเล่นที่สนุกสำหรับร่างกาย",
          "learning": "การเรียนรู้เฉพาะบุคคล"
        },
        "defaultDescriptions": {
          "creative": "พัฒนาจินตนาการผ่านกิจกรรมสร้างสรรค์ เช่น ระบายสี งานฝีมือ และการวาดรูป",
          "physical": "ลองกิจกรรมทางกายที่สนุก เช่น เต้นรำ เล่นเกม และออกกำลังกาย",
          "learning": "เรียนรู้สิ่งใหม่ๆ ด้วยวิธีที่สนุก ผ่านแบบทดสอบ การอ่าน และการทดลอง"
        }
      }
    },
    "sct": {
      "title": "สมุดสำรวจความคิด",
      "description": "สำรวจจิตใจด้วยการทำแบบทดสอบเติมประโยค",
      "intro": {
        "title": "ยินดีต้อนรับสู่สมุดสำรวจความคิด!",
        "description1": "กิจกรรมนี้เป็นการแสดงออกถึงความคิดของคุณอย่างอิสระผ่านการเติมประโยค",
        "description2": "ไม่มีคำตอบที่ถูกต้อง! เขียนตามที่นึกขึ้นมาอย่างซื่อสัตย์!",
        "exampleTitle": "ตัวอย่าง",
        "example1": "\"แม่ของเราคือ...\" → \"แม่ของเราคือ <strong>คนที่ทำอาหารเก่งมาก</strong>\"",
        "example2": "\"เวลาที่ดีที่สุดในโรงเรียนคือ...\" → \"เวลาที่ดีที่สุดในโรงเรียนคือ <strong>เวลาพักที่เล่นกับเพื่อนๆ</strong>\"",
        "startButton": "เริ่มต้น"
      },
      "instructions": {
        "title": "เติมประโยคให้สมบูรณ์",
        "description": "กรุณาเติมประโยคที่กำหนดให้อย่างอิสระ",
        "guide": "ไม่มีคำตอบที่ถูกต้อง! เขียนความคิดแรกที่นึกได้"
      },
      "question": {
        "progressLabel": "ความคืบหน้า: ",
        "placeholder": "ให้เติมประโยคโดยอธิบายความคิด ความรู้สึก และเหตุผลอย่างละเอียด ไม่จำเป็นต้องเป็นแค่ประโยคเดียว",
        "previous": "ก่อนหน้า",
        "next": "ถัดไป",
        "complete": "เสร็จสิ้น",
        "backToDashboard": "กลับไปแดชบอร์ด",
        "starting": "กำลังเริ่มต้น...",
        "questionsOf": "ข้อ/ทั้งหมด",
        "questionsTotal": "ข้อ)"
      },
      "buttons": {
        "next": "ถัดไป",
        "previous": "ก่อนหน้า",
        "submit": "ส่งคำตอบ",
        "complete": "เสร็จสิ้น",
        "backToDashboard": "กลับไปแดชบอร์ด"
      },
      "complete": {
        "title": "ทำข้อสอบทุกข้อเสร็จแล้ว!",
        "description1": "เก่งมาก! ขอบคุณที่ตอบอย่างซื่อสัตย์!",
        "description2": "ถ้าต้องการตรวจสอบผลลัพธ์ กรุณากดปุ่มวิเคราะห์ผลลัพธ์!",
        "analyzeButton": "วิเคราะห์ผลลัพธ์"
      },
      "validation": {
        "title": "กรุณาเขียนสมุดสำรวจความคิดให้ละเอียดมากขึ้น!",
        "mainMessage1": "🤔 คำตอบที่เขียนไว้ในปัจจุบันยากที่จะวิเคราะห์ได้อย่างแม่นยำ",
        "mainMessage2": "เพื่อการวิเคราะห์จิตใจที่แม่นยำมากขึ้น คุณสามารถเขียนคำตอบเพิ่มเติมได้ไหม?",
        "suggestionTitle": "✨ ลองคิดแต่ละประโยคแบบนี้ใหม่!",
        "suggestion1": "ลองเติมให้เป็นประโยคสั้นๆ แทนการใช้คำเดียว",
        "suggestion2": "ลองแสดงออกถึงความคิดและความรู้สึกที่ซื่อสัตย์",
        "suggestion3": "แทนที่จะเขียนแค่ \"ดี\" \"ไม่ดี\" ลองเขียน \"ทำไมถึงเป็นแบบนั้น\" เหตุผลด้วย",
        "suggestion4": "ลองนึกถึงสถานการณ์หรือประสบการณ์ที่เฉพาะเจาะจง",
        "retryButton": "🔄 เพิ่มคำตอบ"
      },
      "reflection": {
        "incompleteAlert": "📝 คุณต้องเขียนบันทึกสะท้อนความคิดให้ครบถ้วนเพื่อให้การทดสอบเสร็จสิ้น!",
        "requiredItems": "รายการที่ต้องเขียนให้ครบ:",
        "minCharacters": "กรุณาเขียนอย่างน้อย 5 ตัวอักษรสำหรับแต่ละรายการ",
        "incompleteSaveAlert": "📝 คุณต้องเขียนบันทึกสะท้อนความคิดให้ครบถ้วนเพื่อบันทึก!",
        "incompleteReturnAlert": "📝 คุณต้องเขียนบันทึกสะท้อนความคิดให้ครบถ้วนเพื่อกลับไป!",
        "notWrittenYet": "ยังไม่ได้เขียนบันทึกสะท้อนความคิด",
        "studentNotWritten": "นักเรียนยังไม่ได้เขียนบันทึกสะท้อนความคิด",
        "guidanceMessage": "กรุณาแนะนำนักเรียนให้เขียนบันทึกสะท้อนความคิด",
        "completeInstruction": "กรุณาเขียนบันทึกสะท้อนความคิดและทำการทดสอบให้เสร็จสิ้น",
        "saveFailure": "บันทึกสะท้อนความคิดล้มเหลว\n\nยังต้องการกลับไปแดชบอร์ดหรือไม่?\n\n✅ ตกลง: ไปแดชบอร์ด\n❌ ยกเลิก: ทำบันทึกสะท้อนความคิดต่อ",
        "saveException": "เกิดข้อผิดพลาดขณะบันทึกสะท้อนความคิด\n\nยังต้องการกลับไปแดชบอร์ดหรือไม่?",
        "saveError": "เกิดข้อผิดพลาดขณะบันทึกสะท้อนความคิด\nยังต้องการกลับไปหรือไม่?",
        "modified": "📝 คุณได้แก้ไขบันทึกสะท้อนความคิดแล้ว!\n\nต้องการบันทึกการเปลี่ยนแปลงและกลับไปแดชบอร์ดหรือไม่?\n\n✅ ตกลง: บันทึกและไปแดชบอร์ด\n❌ ยกเลิก: แก้ไขต่อ"
      },
      "confirmExit": "ต้องการหยุดการทำสมุดสำรวจความคิดและกลับไปแดชบอร์ดหรือไม่?\n\n⚠️ คำเตือน: ความคืบหน้าการทดสอบทั้งหมดจะถูกลบ\n\nต้องการดำเนินการต่อหรือไม่?",
      "loading": {
        "analyzing": "กำลังวิเคราะห์ผลลัพธ์ SCT...",
        "reanalyzing": "🧠 AI กำลังวิเคราะห์ใหม่...",
        "savingReflection": "กำลังบันทึกบันทึกสะท้อนความคิด..."
      },
      "alerts": {
        "reanalysisComplete": "✨ การวิเคราะห์ใหม่เสร็จสิ้น!",
        "reanalysisError": "❌ เกิดข้อผิดพลาดในการวิเคราะห์ใหม่ กรุณาลองใหม่อีกครั้ง",
        "analysisError": "เกิดข้อผิดพลาดในการวิเคราะห์ผลลัพธ์",
        "enterAnswer": "กรุณาใส่คำตอบของคุณ"
      },
      "confirmReanalysis": "🔄 ต้องการวิเคราะห์ผลลัพธ์ใหม่หรือไม่?\n\nผลลัพธ์จะถูกอัปเดตด้วยการวิเคราะห์ใหม่",
      "reflection": {
        "saveFailure": "การบันทึกบันทึกสะท้อนความคิดล้มเหลว\n\nยังต้องการกลับไปแดชบอร์ดหรือไม่?\n\n✅ ตกลง: ไปที่แดชบอร์ด\n❌ ยกเลิก: ดำเนินการต่อกับบันทึกสะท้อนความคิด",
        "saveException": "เกิดข้อยกเว้นขณะบันทึกบันทึกสะท้อนความคิด\n\nยังต้องการกลับไปแดชบอร์ดหรือไม่?",
        "saveError": "เกิดข้อผิดพลาดขณะบันทึกบันทึกสะท้อนความคิด\nยังต้องการกลับไปแดชบอร์ดหรือไม่?",
        "modified": "📝 คุณได้แก้ไขบันทึกสะท้อนความคิดแล้ว!\n\nต้องการบันทึกการเปลี่ยนแปลงและกลับไปแดชบอร์ดหรือไม่?\n\n✅ ตกลง: บันทึกและไปแดชบอร์ด\n❌ ยกเลิก: แก้ไขต่อ",
        "fieldNames": {
          "surprised": "ส่วนที่น่าประหลาดใจที่สุดจากผลการสำรวจ",
          "discovery": "ด้านใหม่ของตัวเองที่ค้นพบ",
          "strengths": "ด้านที่ต้องการพัฒนาต่อไป"
        }
      },
      "progress": {
        "questionNumber": "คำถามข้อ {current}",
        "of": "จาก {total} ข้อ",
        "completed": "เสร็จสิ้น!"
      },
      "result": {
        "title": "ผลการวิเคราะห์",
        "analyzing": "กำลังวิเคราะห์คำตอบของคุณ...",
        "complete": "การวิเคราะห์เสร็จสิ้นแล้ว!",
        "studentName": "สมุดสำรวจความคิดของ {name}",
        "explorationDate": "วันที่สำรวจ: {date}",
                 "mapGuideTitle": "วิธีใช้แผนที่ความคิด",
        "mapGuideText": "แผนที่นี้แสดงจิตใจและชีวิตของคุณแบ่งออกเป็น 4 พื้นที่ คลิกที่แต่ละพื้นที่รอบเข็มทิศตรงกลาง!",
                 "legend": {
           "treasure": "คุณทำได้ดีมาก!",
           "explore": "คุณทำได้ปกติ",
           "adventure": "ลองพยายามหน่อย",
           "unknown": "คุณต้องการความช่วยเหลือ"
         },
         "statusMessages": {
           "treasure": "คุณทำได้ดีมาก!",
           "explore": "คุณทำได้ปกติ",
           "adventure": "ลองพยายามหน่อย",
           "unknown": "คุณต้องการความช่วยเหลือ"
         },
        "explorationSummary": "ผ่านการสำรวจ คุณได้ค้นพบภูมิภาคต่างๆ ของความคิดและจิตใจ!",
        "thoughtMapTitle": "แผนที่ความคิดของ {name}",
                 "regions": {
           "family": "ครอบครัวของเรา",
           "social": "เพื่อนๆ",
           "school": "ชีวิตในโรงเรียน",
           "self": "หัวใจของฉัน"
         },
         "descriptions": {
           "family": "แสดงถึงความสัมพันธ์กับครอบครัวและชีวิตที่บ้าน",
           "social": "แสดงถึงความสัมพันธ์กับเพื่อนและชีวิตสังคม",
           "school": "แสดงถึงชีวิตในโรงเรียนและการเรียนรู้",
           "self": "เป็นที่รวบรวมความคิดและความรู้สึกเกี่ยวกับตัวเอง"
         },
        "journalTitle": "บันทึกการสำรวจ",
        "strengthsTitle": "ความสามารถของนักสำรวจ",
        "questsTitle": "ภารกิจสำรวจครั้งต่อไป",
        "reflectionTitle": "บันทึกสะท้อนการสำรวจความคิด",
        "reflectionSubtitle": "เขียนสิ่งที่รู้สึกหรือสิ่งใหม่ที่เรียนรู้หลังจากเสร็จสิ้นการสำรวจอย่างอิสระ",
        "reflectionQuestions": {
          "surprised": "ส่วนไหนของผลการสำรวจที่น่าประหลาดใจที่สุด?",
          "discovery": "คุณค้นพบแง่มุมใหม่ของตัวเองหรือไม่?",
          "strengths": "แง่มุมไหนของตัวเองที่คุณอยากพัฒนาให้มากขึ้น?"
        },
        "reflectionPlaceholders": {
          "surprised": "ตัวอย่าง: ฉันประหลาดใจที่ค้นพบว่าฉันมีบทบาทเป็นผู้นำเมื่อเล่นกับเพื่อน",
          "discovery": "ตัวอย่าง: ฉันเรียนรู้ว่าฉันชอบใช้เวลาคนเดียวด้วย",
          "strengths": "ตัวอย่าง: ฉันอยากพัฒนาใจที่ช่วยเหลือเพื่อนให้มากขึ้น"
        },
                 "saveReflection": "บันทึกไดอารี่สะท้อนความคิด",
         "explorerFooter": "ผลการสำรวจจะถูกส่งไปยังกัปตันการสำรวจ (ครู) โดยอัตโนมัติ!",
                  "notExploredYet": "พื้นที่นี้ยังไม่ได้สำรวจ"
       },
       "reflection": {
         "title": "บันทึกความรู้สึกการเดินทางศิลปะจิตใจ",
         "icon": "📝",
         "subtitle": "กรุณาเขียนความรู้สึกและสิ่งที่ค้นพบใหม่จากการวาดรูปและการดูผลการวิเคราะห์อย่างเสรี",
         "questions": {
           "surprised": {
             "label": "💭 ส่วนใดของผลการวิเคราะห์รูปวาดที่น่าประหลาดใจที่สุด?",
             "placeholder": "ตัวอย่าง: น่าทึ่งที่เห็นหัวใจอบอุ่นในบ้านที่ฉันวาด"
           },
           "discovery": {
             "label": "🎨 คุณค้นพบด้านใหม่ใดของตัวเองผ่านการเดินทางศิลปะจิตใจ?",
             "placeholder": "ตัวอย่าง: ฉันไม่รู้มาก่อน แต่ฉันเรียนรู้ว่าฉันเป็นคนละเอียดและรอบคอบ"
           },
           "strengths": {
             "label": "🌟 คุณต้องการพัฒนาด้านใดของตัวเองต่อไป?",
             "placeholder": "ตัวอย่าง: ฉันต้องการพัฒนาความสามารถในการคิดสร้างสรรค์"
           }
         },
                   "saveButton": "💾 บันทึกบันทึกสะท้อนความคิด",
          "fieldNames": {
            "surprised": "ส่วนที่น่าประหลาดใจที่สุดจากผลการวิเคราะห์รูปวาด",
            "discovery": "ด้านใหม่ของตัวเองที่ค้นพบ",
            "strengths": "ด้านที่ต้องการพัฒนาต่อไป"
          },
          "incompleteAlert": "📝 คุณต้องเขียนบันทึกสะท้อนความคิดให้ครบทุกส่วนเพื่อให้การทดสอบเสร็จสิ้น!",
         "requiredItems": "รายการที่ต้องเขียนให้เสร็จ:",
         "minCharacters": "กรุณาเขียนอย่างน้อย 5 ตัวอักษรสำหรับแต่ละรายการ",
         "incompleteSaveAlert": "📝 คุณต้องเขียนบันทึกสะท้อนความคิดให้ครบทุกส่วนเพื่อบันทึก!",
         "incompleteReturnAlert": "📝 คุณต้องเขียนบันทึกสะท้อนความคิดให้ครบทุกส่วนเพื่อกลับไป!",
         "notWrittenYet": "ยังไม่ได้เขียนบันทึกสะท้อนความคิด",
         "studentNotWritten": "นักเรียนยังไม่ได้เขียนบันทึกสะท้อนความคิด",
         "guidanceMessage": "กรุณาแนะนำนักเรียนให้เขียนบันทึกสะท้อนความคิด",
         "completeInstruction": "กรุณาเขียนบันทึกสะท้อนความคิดและทำการทดสอบให้เสร็จสิ้น"
       }
     },
     "buttons": {
       "saveAndBackToDashboard": "บันทึกและกลับไปแดชบอร์ดนักเรียน"
     },
    "emotion": {
      "title": "เข็มทิศอารมณ์",
      "description": "บันทึกความรู้สึกของวันนี้",
      "todayFeeling": "ความรู้สึกวันนี้",
      "selectEmotion": "กรุณาเลือกความรู้สึกของคุณวันนี้",
      "intensity": "ความรุนแรง",
      "intensityLabels": {
        "weak": "อ่อน",
        "strong": "แรง"
      },
      "reason": "กรุณาเขียนว่าทำไมคุณถึงรู้สึกแบบนี้",
      "reasonInstruction": "เลือกจากตัวเลือกต่อไปนี้หรือเขียนโดยละเอียดเอง",
      "reasonPlaceholder": "กรุณาเขียนเรื่องที่เกี่ยวข้องกับอารมณ์ของคุณอย่างละเอียด เขียนอย่างสบายใจเหมือนกำลังปลดปล่อยภาระทางใจ",
      "save": "บันทึก",
      "recordSuccess": "บันทึกอารมณ์สำเร็จแล้ว!",
      "confirmed": "เข้าใจแล้ว",
      "needHelp": "ต้องการความช่วยเหลืออื่น",
      "counseling": {
        "title": "คุณต้องการความช่วยเหลือแบบไหน?",
        "teacher": "ปรึกษากับครูประจำชั้น",
        "aiCounselor": "คุยกับ AI ผู้ดูแลจิตใจ",
        "selectTopic": "กรุณาเลือกหัวข้อการให้คำปรึกษา",
        "submit": "สมัครขอคำปรึกษา",
        "topics": {
          "감정문제": "ปัญหาทางอารมณ์",
          "친구관계": "ความสัมพันธ์กับเพื่อน",
          "학업어려움": "ปัญหาการเรียน",
          "가족문제": "ปัญหาครอบครัว",
          "진로상담": "คำปรึกษาเส้นทางอาชีพ",
          "기타": "อื่นๆ"
        },
        "worryBoard": "เขียนในกระดานความกังวล",
        "notification": {
          "scheduled": "กำหนดการปรึกษาแล้ว!",
          "noScheduled": "ไม่มีการปรึกษาที่กำหนดไว้"
        },
        "details": {
          "title": "รายละเอียดการปรึกษา"
        }
      },
      "aiChat": {
        "counselorName": "AI ผู้ดูแลจิตใจ",
        "counselorDesc": "ฉันพร้อมฟังเรื่องราวของคุณเสมอ",
        "inputPlaceholder": "บอกสิ่งที่คุณอยากจะพูดกับผู้ดูแลจิตใจได้อย่างอิสระ...",
        "send": "ส่ง",
        "close": "จบการสนทนา",
        "notice": "💡 AI ผู้ดูแลจิตใจทำหน้าที่เป็นที่ปรึกษาและมุ่งเน้นไปที่การสนทนาเกี่ยวกับอารมณ์มากกว่าเรื่องการเรียน",
        "welcome": {
          "default": "สวัสดี {name}! วันนี้เป็นอย่างไรบ้าง?",
          "withEmotion": "สวัสดี {name}! ฉันเห็นว่าคุณบันทึกความรู้สึก \"{emotion}\" ไว้",
          "withReason": "คุณอยากจะเล่าให้ฟังเพิ่มเติมเกี่ยวกับสิ่งที่เกิดขึ้นไหม?",
          "withoutReason": "เกิดอะไรขึ้นบ้าง?"
        },
        "errors": {
          "general": "ขออภัย ตอนนี้ฉันไม่สามารถตอบกลับได้ กรุณาลองใหม่อีกครั้งในอีกสักครู่",
          "apiLimit": "ตอนนี้มีนักเรียนหลายคนใช้บริการนี้ กรุณาลองใหม่อีกครั้งในอีกสักครู่",
          "network": "กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ตและลองใหม่อีกครั้ง"
        },
        "teacherRequest": {
          "success": "คำขอปรึกษาของคุณได้ถูกส่งไปยังครูประจำชั้นแล้ว กรุณารอครูติดต่อกลับ"
        }
      },
      "notifications": {
        "emotionRecord": "การแจ้งเตือนบันทึกอารมณ์",
        "counseling": "การแจ้งเตือนการปรึกษา"
      },
      "recommendation": {
        "title": "ข้อความอารมณ์วันนี้",
        "subtitle": "วันนี้คุณดูแลใจตัวเองได้ดีมาก! เจอกันใหม่พรุ่งนี้!",
        "team": "จากทีมสำรวจจิตใจ",
        "messages": {
          "morning": [
            "หวังว่าใจของคุณจะเต็มไปด้วยความสุขตลอดวันนี้!",
            "วันใหม่เริ่มต้นแล้ว! หวังว่าวันนี้จะเต็มไปด้วยสิ่งดีๆ!",
            "มาเริ่มต้นวันด้วยความรู้สึกสดชื่นของเช้ากันเถอะ!",
            "หวังว่าใจของคุณจะสงบและเปี่ยมสุขในวันนี้ด้วย!",
            "เยี่ยมมากที่เริ่มต้นวันด้วยการบันทึกอารมณ์! ขอให้มีความสุขวันนี้!",
            "บันทึกอารมณ์ตอนเช้าอีกแล้ว ทำได้ดีมาก! ขอให้มีวันที่สนุกสนาน!",
            "เริ่มต้นการบันทึกอารมณ์ตอนเช้าเป็นนิสัยที่ดีจริงๆ! สู้ๆ!",
            "เริ่มต้นวันด้วยการบันทึกอารมณ์เป็นทางเลือกที่ยอดเยี่ยม! ขอให้มีวันที่ดี!",
            "วันนี้จะเป็นวันที่สดใสเช่นกัน! ขอให้มีวันที่ยอดเยี่ยม!"
          ],
          "afternoon": [
            "หวังว่าเวลาที่เหลือของวันนี้จะผ่านไปด้วยดี! สู้ๆ!",
            "ครึ่งวันผ่านไปแล้ว! มาใช้เวลาที่เหลือให้ดีกันเถอะ!",
            "ดีใจที่คุณใช้เวลาสังเกตใจตัวเองในช่วงบ่ายด้วย!",
            "หวังว่าช่วงบ่ายนี้จะเป็นช่วงเวลาที่มีความสุขสำหรับคุณ!"
          ],
          "evening": [
            "เก่งมากวันนี้! พรุ่งนี้จะมีสิ่งดีๆ มากกว่านี้!",
            "คุณจบวันได้ดีมาก! หวังว่าพรุ่งนี้จะเป็นวันที่ดีเช่นกัน!",
            "คุณได้ใช้เวลาไตร่ตรองอารมณ์วันนี้! หวังว่าคุณจะมีคืนที่สงบ!",
            "วันนี้คุณดูแลใจตัวเองได้ดีมาก! เจอกันใหม่พรุ่งนี้!"
          ]
        }
      },
      "dashboard": {
        "notRecorded": "คุณยังไม่ได้บันทึกอารมณ์วันนี้!",
        "clickToRecord": "บันทึกอารมณ์วันนี้ด้วยเข็มทิศอารมณ์"
      },
      "ui": {
        "loading": "กำลังโหลดรายการอารมณ์...",
        "error": "เกิดข้อผิดพลาดขณะสร้างปุ่มอารมณ์",
        "backToDashboard": "กลับไปแดชบอร์ด",
        "cancel": "ยกเลิก"
      },
      "notification": {
        "recorded": "บันทึกอารมณ์วันนี้แล้ว!",
        "details": "บันทึกอารมณ์ '{emotion}' ด้วยความรุนแรง {intensity} แล้ว",
        "noReason": "ไม่ได้ระบุเหตุผล"
      },
      "emotions": {
        "행복해": "มีความสุข",
        "편안해": "สบายใจ",
        "기대돼": "ตื่นเต้น",
        "뿌듯해": "ภาคภูมิใจ",
        "지루해": "เบื่อ",
        "궁금해": "อยากรู้",
        "피곤해": "เหนื่อย",
        "고민돼": "กังวล",
        "슬퍼": "เศร้า",
        "화나": "โกรธ",
        "화가 나": "โกรธ",
        "걱정돼": "กังวล",
        "무서워": "กลัว",
        "짜증나": "หงุดหงิด"
      },
      "emotionDescriptions": {
        "행복해": "รู้สึกดีและร่าเริง",
        "편안해": "สงบและผ่อนคลาย",
        "기대돼": "ตื่นเต้นและเร้าใจ",
        "뿌듯해": "ภาคภูมิใจและพอใจ",
        "지루해": "เบื่อและไม่สนใจ",
        "궁금해": "อยากรู้และสงสัย",
        "피곤해": "เหนื่อยและหมดแรง",
        "고민돼": "กังวลและมีปัญหา",
        "슬퍼": "หัวใจเจ็บและเหงา",
        "화나": "เดือดดาลข้างใน",
        "화가 나": "รู้สึกโกรธและอารมณ์เสีย",
        "걱정돼": "วิตกกังวลและกังวล",
        "무서워": "รู้สึกกลัว",
        "짜증나": "วิตกกังวลและตื่นเต้น"
      },
      "intensity": "ความรุนแรง",
      "intensityLevels": {
        "1": "อ่อนมาก",
        "2": "อ่อน", 
        "3": "ปกติ",
        "4": "แรง",
        "5": "แรงมาก"
      },
      "commonReasons": {
        "친구와 재미있게 놀아서": "เพราะเล่นสนุกกับเพื่อน",
        "시험을 잘 봐서": "เพราะสอบได้ดี",
        "칭찬을 받아서": "เพราะได้รับคำชม",
        "좋아하는 음식을 먹어서": "เพราะได้กินอาหารที่ชอบ",
        "재미있는 활동을 해서": "เพราะทำกิจกรรมสนุกๆ",
        "숙제를 다 끝내서": "เพราะทำการบ้านเสร็จหมดแล้ว",
        "좋은 꿈을 꿔서": "เพราะฝันดี",
        "충분히 쉬어서": "เพราะได้พักผ่อนเพียงพอ",
        "좋아하는 음악을 들어서": "เพราะได้ฟังเพลงที่ชอบ",
        "깔끔하게 정리했어서": "เพราะจัดของเรียบร้อย",
        "특별한 행사가 있어서": "เพราะมีงานพิเศษ",
        "체험학습이 있어서": "เพราะมีทัศนศึกษา",
        "오늘 수업이 재밌을것 같아서": "เพราะคิดว่าชั้นเรียนวันนี้จะสนุก",
        "친구를 만날 약속이 있어서": "เพราะมีนัดพบเพื่อน",
        "선물을 받을 것 같아서": "เพราะอาจจะได้รับของขวัญ",
        "친구와 다퉜어서": "เพราะทะเลาะกับเพื่อน",
        "실수를 해서": "เพราะทำผิดพลาด",
        "무언가를 잃어버려서": "เพราะทำของหาย",
        "그리운 사람이 생각나서": "เพราะคิดถึงคนที่รัก",
        "안 좋은 소식을 들어서": "เพราะได้ยินข่าวร้าย",
        "불공평한 일이 있어서": "เพราะเกิดเรื่องไม่ยุติธรรม",
        "약속을 어겨서": "เพราะมีคนผิดสัญญา",
        "무시당해서": "เพราะถูกเพิกเฉย",
        "거짓말을 들어서": "เพราะได้ยินเรื่องโกหก",
        "내 물건을 망가뜨려서": "เพราะของฉันถูกทำลาย",
        "원하는 대로 되지 않아서": "เพราะไม่เป็นไปตามที่อยาก",
        "방해받아서": "เพราะถูกรบกวน",
        "할 일이 너무 많아서": "เพราะมีงานเยอะเกินไป",
        "피곤해서": "เพราะเหนื่อย",
        "계속 실패해서": "เพราะล้มเหลวต่อเนื่อง",
        "하는 일이 재미없어서": "เพราะงานที่ทำไม่สนุก",
        "같은 일을 반복해서": "เพราะทำงานซ้ำๆ",
        "기다리는 시간이 길어서": "เพราะต้องรอนาน",
        "흥미가 없는 내용이어서": "เพราะเนื้อหาไม่น่าสนใจ",
        "할 일이 없어서": "เพราะไม่มีอะไรทำ",
        "새로운 것을 발견해서": "เพราะค้นพบสิ่งใหม่",
        "이해가 안 되는 일이 있어서": "เพราะมีสิ่งที่ไม่เข้าใจ",
        "궁금한 질문이 생겨서": "เพราะมีคำถามที่อยากรู้",
        "처음 보는 것을 봐서": "เพราะเห็นสิ่งที่ไม่เคยเห็นมาก่อน",
        "문제를 풀고 싶어서": "เพราะอยากแก้ปัญหา",
        "오래 활동해서": "เพราะทำกิจกรรมนาน",
        "충분히 쉬지 못해서": "เพราะพักผ่อนไม่เพียงพอ",
        "잠을 적게 자서": "เพราะนอนน้อย",
        "몸이 아파서": "เพราะร่างกายเจ็บป่วย",
        "스트레스를 많이 받아서": "เพราะมีความเครียดมาก",
        "시험이 있어서": "เพราะมีการสอบ",
        "어려운 발표를 해야 해서": "เพราะต้องนำเสนองานยาก",
        "중요한 약속이 있어서": "เพราะมีนัดสำคัญ",
        "아픈 친구/가족이 있어서": "เพราะเพื่อน/ครอบครัวป่วย",
        "일이 잘 안될까봐": "เพราะกลัวงานจะไม่ลุล่วง"
      }
    },
    "counseling": {
      "notification": {
        "scheduled": "มีการนัดหมายปรึกษาแล้ว!",
        "noScheduled": "ไม่มีการนัดหมายปรึกษา",
        "withTeacher": "ปรึกษากับครู",
        "counselingRoom": "ห้องปรึกษา"
      }
    },
    "worry": {
      "title": "เล่าความกังวล",
      "description": "เล่าความกังวลในใจออกมา",
      "todayWorry": "ความกังวลวันนี้",
      "worryPlaceholder": "หากมีสิ่งที่กังวลใจช่วงนี้ กรุณาเขียนอย่างอิสระ",
      "intensity": "ระดับความกังวล",
      "solution": "วิธีแก้ไข",
      "solutionPlaceholder": "ทำอย่างไรจึงจะลดความกังวลนี้ได้?",
      "save": "บันทึก",
      "aiAdvice": "รับคำแนะนำจาก AI"
    }
  }
};

console.log('🌍 번역 데이터 로드 완료:', Object.keys(window.TranslationData)); 
