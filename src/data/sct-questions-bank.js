// SCT(문장완성검사) 문항 데이터베이스 - 공식 문항지 기반 48문항.
// sct-module.js가 갖고 있던 배열을 그대로 옮긴 것(한국어 기본값, 다국어는
// window.getSCTQuestions()가 우선 사용됨).
export const sctQuestions = [
    // 가족 영역 (12문항)
    { id: 1, text: "우리 엄마는", category: "family", interpretKey: ["양육태도", "모성관계", "애착"] },
    { id: 2, text: "우리 아빠는", category: "family", interpretKey: ["부성관계", "권위인식", "역할모델"] },
    { id: 3, text: "다른 가정과 비교해서 우리 집은", category: "family", interpretKey: ["가족자긍심", "비교의식", "가족만족도"] },
    { id: 4, text: "가족들과 함께 있을 때 나는", category: "family", interpretKey: ["가족소속감", "편안함", "가족역동"] },
    { id: 5, text: "우리 가족에서 가장 좋은 점은", category: "family", interpretKey: ["가족강점", "긍정인식", "가족가치"] },
    { id: 6, text: "집에서 가장 편안할 때는", category: "family", interpretKey: ["안전감", "휴식", "가정환경"] },
    { id: 7, text: "부모님이 화를 내실 때 나는", category: "family", interpretKey: ["갈등대처", "권위수용", "감정조절"] },
    { id: 8, text: "우리 집에서 가장 힘든 일은", category: "family", interpretKey: ["가족스트레스", "문제인식", "대처방식"] },
    { id: 9, text: "형제자매들과 나는", category: "family", interpretKey: ["형제관계", "경쟁협력", "소속감"] },
    { id: 10, text: "가족 여행을 갈 때 나는", category: "family", interpretKey: ["가족활동", "기대감", "참여도"] },
    { id: 11, text: "집안일을 도울 때", category: "family", interpretKey: ["책임감", "참여의식", "가족기여"] },
    { id: 12, text: "우리 가족의 규칙은", category: "family", interpretKey: ["규범인식", "가족구조", "규칙수용"] },

    // 사회 영역 (12문항)
    { id: 13, text: "내 친구들은", category: "social", interpretKey: ["또래관계", "사회성", "친구인식"] },
    { id: 14, text: "다른 사람들은 나를", category: "social", interpretKey: ["타인시선", "사회적자아", "인정욕구"] },
    { id: 15, text: "새로운 친구를 사귈 때 나는", category: "social", interpretKey: ["사회적접근", "관계형성", "적극성"] },
    { id: 16, text: "친구들과 싸웠을 때", category: "social", interpretKey: ["갈등해결", "관계회복", "사회적기술"] },
    { id: 17, text: "혼자 있을 때 나는", category: "social", interpretKey: ["고독감", "자기충족", "독립성"] },
    { id: 18, text: "다른 아이들이 나를 놀릴 때", category: "social", interpretKey: ["괴롭힘대처", "자아보호", "사회적압박"] },
    { id: 19, text: "친구들과 놀 때 가장 재미있는 것은", category: "social", interpretKey: ["사회적즐거움", "놀이선호", "관계만족"] },
    { id: 20, text: "어른들과 이야기할 때 나는", category: "social", interpretKey: ["세대간소통", "예의", "성인관계"] },
    { id: 21, text: "친구가 도움을 요청하면", category: "social", interpretKey: ["도움행동", "공감능력", "친사회성"] },
    { id: 22, text: "모르는 사람을 만나면", category: "social", interpretKey: ["낯선상황", "사회불안", "적응력"] },
    { id: 23, text: "친구들에게 인기가 많은 아이는", category: "social", interpretKey: ["인기요인", "사회적가치", "비교의식"] },
    { id: 24, text: "단체 활동을 할 때 나는", category: "social", interpretKey: ["집단참여", "협동성", "리더십"] },

    // 학교 영역 (12문항)
    { id: 25, text: "학교에서 나는", category: "school", interpretKey: ["학교적응", "학교생활", "자아상"] },
    { id: 26, text: "우리 선생님은", category: "school", interpretKey: ["교사관계", "권위인식", "지지체계"] },
    { id: 27, text: "수업 시간에 나는", category: "school", interpretKey: ["학습태도", "집중력", "참여도"] },
    { id: 28, text: "시험을 볼 때", category: "school", interpretKey: ["평가불안", "성취압박", "시험태도"] },
    { id: 29, text: "숙제를 할 때 나는", category: "school", interpretKey: ["학습습관", "책임감", "자기관리"] },
    { id: 30, text: "학교에서 가장 좋아하는 시간은", category: "school", interpretKey: ["학교선호", "즐거움", "만족도"] },
    { id: 31, text: "공부가 어려울 때", category: "school", interpretKey: ["학습어려움", "좌절대처", "학습동기"] },
    { id: 32, text: "발표를 해야 할 때 나는", category: "school", interpretKey: ["발표불안", "자신감", "표현력"] },
    { id: 33, text: "성적표를 받을 때", category: "school", interpretKey: ["성적인식", "성취감", "평가수용"] },
    { id: 34, text: "학교에서 가장 힘든 일은", category: "school", interpretKey: ["학교스트레스", "어려움", "도전과제"] },
    { id: 35, text: "우리 반 친구들은", category: "school", interpretKey: ["학급분위기", "소속감", "집단인식"] },
    { id: 36, text: "방학이 되면", category: "school", interpretKey: ["휴식기대", "자유시간", "계획성"] },

    // 자기 영역 (12문항)
    { id: 37, text: "내가 가장 행복할 때는", category: "self", interpretKey: ["행복조건", "긍정정서", "만족감"] },
    { id: 38, text: "내가 어려워하는 것은", category: "self", interpretKey: ["어려움인식", "도전영역", "취약점"] },
    { id: 39, text: "내가 가장 잘하는 것은", category: "self", interpretKey: ["자기효능감", "강점인식", "자신감"] },
    { id: 40, text: "나의 꿈은", category: "self", interpretKey: ["미래계획", "포부", "희망"] },
    { id: 41, text: "내가 가장 무서워하는 것은", category: "self", interpretKey: ["두려움", "불안요인", "취약성"] },
    { id: 42, text: "어른이 되면 나는", category: "self", interpretKey: ["미래자아", "성장기대", "발전계획"] },
    { id: 43, text: "내가 바꾸고 싶은 것은", category: "self", interpretKey: ["변화욕구", "자기개선", "성장의지"] },
    { id: 44, text: "나만의 특별한 점은", category: "self", interpretKey: ["독특성", "자아정체성", "자기가치"] },
    { id: 45, text: "힘들 때 나는", category: "self", interpretKey: ["스트레스대처", "회복력", "지지체계"] },
    { id: 46, text: "내가 가장 자랑스러울 때는", category: "self", interpretKey: ["자긍심", "성취감", "자아존중"] },
    { id: 47, text: "밤에 잠자리에 들면서 나는", category: "self", interpretKey: ["내적성찰", "하루정리", "정서상태"] },
    { id: 48, text: "나는 다른 사람들보다", category: "self", interpretKey: ["비교의식", "상대적평가", "자아비교"] }
];
