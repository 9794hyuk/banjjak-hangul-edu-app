import React, { useState } from 'react';
import {
  BarChart3,
  Cloud,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import type { AppState } from '../types/edu';
import { ROYAL_PINGS } from '../data/themes';

interface Props {
  state: AppState;
  onUpdate: (patch: Partial<AppState>) => void;
  onClose: () => void;
  onResetProgress: () => void;
}

export const ParentModal: React.FC<Props> = ({
  state,
  onUpdate,
  onClose,
  onResetProgress,
}) => {
  const [unlocked, setUnlocked] = useState(false);
  const [gateAnswer, setGateAnswer] = useState('');
  const [tab, setTab] = useState<'report' | 'custom' | 'cloud'>('report');

  const masteryList = Object.values(state.mastery).sort(
    (a, b) => b.lastPracticedAt - a.lastPracticedAt
  );
  const confusedItems = masteryList.filter((m) => m.wrong > 0);
  const masteredItems = masteryList.filter(
    (m) => m.correct >= 2 && m.wrong === 0
  );

  const handleImageUpload = (charId: string, file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const existing = state.customCharacters[charId];
      onUpdate({
        customCharacters: {
          ...state.customCharacters,
          [charId]: {
            name: existing?.name || '',
            imageDataUrl: dataUrl,
          },
        },
      });
    };
    reader.readAsDataURL(file);
  };

  const handleCustomNameChange = (charId: string, name: string) => {
    const existing = state.customCharacters[charId];
    onUpdate({
      customCharacters: {
        ...state.customCharacters,
        [charId]: {
          name,
          imageDataUrl: existing?.imageDataUrl || '',
        },
      },
    });
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="부모님 설정"
    >
      <div className="parent-modal">
        <div className="modal-header">
          <h3>👑 부모님 대시보드 & 설정</h3>
          <button
            className="btn-icon-soft"
            onClick={onClose}
            aria-label="닫기"
          >
            <X size={20} />
          </button>
        </div>

        {!unlocked ? (
          <div className="gate-box">
            <p className="gate-prompt">
              부모님 확인: <strong>3 × 4 = ?</strong>
            </p>
            <div className="gate-input-row">
              <input
                type="number"
                value={gateAnswer}
                onChange={(e) => setGateAnswer(e.target.value)}
                placeholder="정답 입력 (12)"
                className="text-input"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && gateAnswer.trim() === '12') {
                    setUnlocked(true);
                  }
                }}
              />
              <button
                className="btn-primary-sm"
                onClick={() => {
                  if (gateAnswer.trim() === '12') setUnlocked(true);
                }}
              >
                열기
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="parent-tabs">
              <button
                className={`parent-tab ${tab === 'report' ? 'active' : ''}`}
                onClick={() => setTab('report')}
              >
                <BarChart3 size={16} /> 학습 리포트
              </button>
              <button
                className={`parent-tab ${tab === 'custom' ? 'active' : ''}`}
                onClick={() => setTab('custom')}
              >
                <UserCheck size={16} /> 아이·캐릭터 커스텀
              </button>
              <button
                className={`parent-tab ${tab === 'cloud' ? 'active' : ''}`}
                onClick={() => setTab('cloud')}
              >
                <Cloud size={16} /> AI · 클라우드
              </button>
            </div>

            <div className="modal-body">
              {tab === 'report' && (
                <div className="report-panel">
                  <div className="stat-row">
                    <div className="stat-box">
                      <span className="stat-num">{state.starsToday}</span>
                      <span className="stat-lbl">오늘 모은 별</span>
                    </div>
                    <div className="stat-box">
                      <span className="stat-num">{masteredItems.length}</span>
                      <span className="stat-lbl">숙달 글자/단어</span>
                    </div>
                    <div className="stat-box">
                      <span className="stat-num">{confusedItems.length}</span>
                      <span className="stat-lbl">복습 필요</span>
                    </div>
                  </div>

                  <div className="field-block">
                    <label className="field-label">
                      🔥 복습 추천 (최근 헷갈린 글자)
                    </label>
                    {confusedItems.length === 0 ? (
                      <p className="muted-note">
                        아직 헷갈린 기록이 없어요. 놀이를 시작해보세요!
                      </p>
                    ) : (
                      <div className="chip-list">
                        {confusedItems.map((item) => (
                          <span key={item.key} className="heatmap-chip warn">
                            {item.key} (오답 {item.wrong})
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="field-block">
                    <label className="field-label">
                      ✅ 최근 연습한 글자 히트맵
                    </label>
                    {masteryList.length === 0 ? (
                      <p className="muted-note">
                        글자 합체나 소리 찾기를 하면 여기에 실시간 기록됩니다.
                      </p>
                    ) : (
                      <div className="chip-list">
                        {masteryList.map((item) => (
                          <span
                            key={item.key}
                            className={`heatmap-chip ${
                              item.correct >= 2 ? 'good' : 'mid'
                            }`}
                          >
                            {item.key} ({item.correct}회 성공)
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {tab === 'custom' && (
                <div className="custom-panel">
                  <div className="field-block">
                    <label className="field-label">
                      아이 이름 (홈 인사말 & 동화책 주인공 반영)
                    </label>
                    <input
                      type="text"
                      className="text-input"
                      value={state.childName}
                      onChange={(e) => onUpdate({ childName: e.target.value })}
                      placeholder="예: 앤써니"
                    />
                  </div>

                  <div className="field-block">
                    <label className="field-label">
                      우리 집 전용 로열핑 커스텀 ✨
                    </label>
                    <p className="muted-note">
                      집에서 쓸 때는 아이가 좋아하는 캐릭터 사진과 이름을 올려 바꿀 수 있어요. 이미지는 기기에만 저장됩니다.
                    </p>
                    <div className="custom-char-list">
                      {ROYAL_PINGS.map((char) => {
                        const ov = state.customCharacters[char.id];
                        return (
                          <div key={char.id} className="custom-char-row">
                            <input
                              type="text"
                              className="text-input sm"
                              value={ov?.name ?? ''}
                              placeholder={char.name}
                              onChange={(e) =>
                                handleCustomNameChange(char.id, e.target.value)
                              }
                            />
                            <label className="btn-upload">
                              <Upload size={15} /> 이미지
                              <input
                                type="file"
                                accept="image/*"
                                hidden
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) handleImageUpload(char.id, f);
                                }}
                              />
                            </label>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'cloud' && (
                <div className="cloud-panel">
                  <div className="field-block">
                    <label className="field-label">
                      <Sparkles size={15} /> Gemini API Key (AI 동화 생성)
                    </label>
                    <input
                      type="password"
                      className="text-input"
                      value={state.geminiApiKey}
                      onChange={(e) =>
                        onUpdate({ geminiApiKey: e.target.value })
                      }
                      placeholder="AIza... (입력 시 Gemini 2.5 Flash로 맞춤 동화 생성)"
                    />
                    <p className="muted-note">
                      비워두면 내장 체험판 로열핑 동화 생성기가 동작합니다.
                    </p>
                  </div>

                  <div className="field-block">
                    <label className="field-label">
                      <Cloud size={15} /> Supabase 클라우드 동기화
                    </label>
                    <input
                      type="text"
                      className="text-input"
                      value={state.supabaseUrl}
                      onChange={(e) =>
                        onUpdate({ supabaseUrl: e.target.value })
                      }
                      placeholder="https://xxxx.supabase.co"
                    />
                    <input
                      type="password"
                      className="text-input"
                      style={{ marginTop: 8 }}
                      value={state.supabaseAnonKey}
                      onChange={(e) =>
                        onUpdate({ supabaseAnonKey: e.target.value })
                      }
                      placeholder="Supabase Anon Key"
                    />
                  </div>

                  <div className="danger-row">
                    <button
                      className="btn-danger-soft"
                      onClick={onResetProgress}
                    >
                      <Trash2 size={15} /> 학습 기록 초기화
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
