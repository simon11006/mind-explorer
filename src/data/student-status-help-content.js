// teacher/t-students-main.js의 showStatusHelpModal() 콘텐츠. 그대로 옮긴 것이다.
export const STUDENT_STATUS_HELP_HTML = `
        <div class="status-explanation">
            <div class="status-item active-explain">
                <div class="status-icon-large">✅</div>
                <div class="status-content">
                    <h4>양호 (정상)</h4>
                    <p><strong>기준:</strong> 최근 7일 이내에 감정을 기록했으며, 부정적 감정이 심하지 않은 상태</p>
                    <div class="teacher-action">
                        <strong>교사 대응:</strong> 현재 상태를 유지할 수 있도록 꾸준한 격려와 관심을 보여주세요.
                    </div>
                </div>
            </div>

            <div class="status-item attention-explain">
                <div class="status-icon-large">⚠️</div>
                <div class="status-content">
                    <h4>주의 (관심 필요)</h4>
                    <p><strong>기준:</strong> 최근 7일 이내에 감정을 기록했지만, 다음 중 하나에 해당하는 경우</p>
                    <ul>
                        <li>부정적 감정(슬퍼/화가 나/걱정돼)을 <strong>강도 5(최고)로 1일 이상</strong> 기록</li>
                        <li>부정적 감정을 <strong>강도 4 이상으로 2일 이상</strong> 기록</li>
                    </ul>
                    <div class="teacher-action urgent">
                        <strong>교사 대응:</strong> 개별 상담을 통해 학생의 상황을 파악하고, 필요시 전문 상담사와 연계하세요.
                    </div>
                </div>
            </div>

            <div class="status-item inactive-explain">
                <div class="status-icon-large">😴</div>
                <div class="status-content">
                    <h4>미참여 (비활성)</h4>
                    <p><strong>기준:</strong> 7일 이상 감정 기록이 없는 상태</p>
                    <div class="teacher-action">
                        <strong>교사 대응:</strong> 학생이 앱 사용에 어려움이 있는지 확인하고, 감정 기록의 중요성을 안내해 주세요.
                    </div>
                </div>
            </div>
        </div>

        <div class="status-help-footer">
            <div class="help-note">
                <i class='bx bx-info-circle'></i>
                <span>이 기준은 학생의 심리적 상태를 조기에 파악하여 적절한 지원을 제공하기 위한 것입니다.</span>
            </div>
        </div>
    `;
