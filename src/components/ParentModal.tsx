import React, { useState } from 'react';
import {
  BarChart3,
  Cloud,
  Download,
  FolderUp,
  Images,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import type { AppState } from '../types/edu';
import { FEATURED_PINGS, ROYAL_PINGS } from '../data/themes';
import {
  compressImageFileToDataUrl,
  exportCustomPackJson,
  inferCharacterNameFromFilename,
  parseCustomPackJson,
} from '../services/imagePack';
import { CharacterAvatar } from './CharacterAvatar';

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
  const [packNotice, setPackNotice] = useState<string | null>(null);

  const masteryList = Object.values(state.mastery).sort(
    (a, b) => b.lastPracticedAt - a.lastPracticedAt
  );
  const confusedItems = masteryList.filter((m) => m.wrong > 0);
  const masteredItems = masteryList.filter(
    (m) => m.correct >= 2 && m.wrong === 0
  );

  const handleImageUpload = async (charId: string, file: File) => {
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      const existing = state.customCharacters[charId];
      const inferredName = inferCharacterNameFromFilename(file.name);
      onUpdate({
        customCharacters: {
          ...state.customCharacters,
          [charId]: {
            name: existing?.name || inferredName,
            imageDataUrl: dataUrl,
          },
        },
      });
      setPackNotice('이미지가 적용되었어요!');
    } catch {
      setPackNotice('이미지 변환에 실패했어요.');
    }
  };

  const handleBulkUpload = async (files: FileList) => {
    const fileArr = Array.from(files).slice(0, FEATURED_PINGS.length);
    if (!fileArr.length) return;
    const nextOverrides = { ...state.customCharacters };

    for (let i = 0; i < fileArr.length; i++) {
      const f = fileArr[i];
      const targetSlot = FEATURED_PINGS[i];
      try {
        const dataUrl = await compressImageFileToDataUrl(f);
        const inferred = inferCharacterNameFromFilename(f.name);
        nextOverrides[targetSlot.id] = {
          name: inferred || nextOverrides[targetSlot.id]?.name || '',
          imageDataUrl: dataUrl,
        };
      } catch {
        // Ignore unreadable image file
      }
    }

    onUpdate({ customCharacters: nextOverrides });
    setPackNotice(
      `사진 ${fileArr.length}장을 우리 집 티니핑 팩으로 한 번에 적용했어요!`
    );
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

  const handleResetSlot = (charId: string) => {
    const next = { ...state.customCharacters };
    delete next[charId];
    onUpdate({ customCharacters: next });
    setPackNotice('기본 로열핑 이미지로 되돌렸어요.');
  };

  const handleExportPack = () => {
    const json = exportCustomPackJson(state.customCharacters);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'banjjak-ping-photo-pack.json';
    a.click();
    URL.revokeObjectURL(url);
    setPackNotice('사진팩 백업 파일(JSON)을 저장했어요!');
  };

  const handleImportPack = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = parseCustomPackJson(text);
      if (!parsed) {
        setPackNotice('올바른 사진팩 JSON 파일이 아닙니다.');
        return;
      }
      onUpdate({ customCharacters: parsed });
      setPackNotice('사진팩을 성공적으로 불러왔어요!');
    } catch {
      setPackNotice('파일을 읽지 못했어요.');
    }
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
                <UserCheck size={16} /> 우리 집 티니핑 사진팩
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
                      💖 170마리 티니핑 도감 관리
                    </label>
                    <p className="muted-note">
                      놀이를 통해 하나씩 모으거나, 원하실 때 도감에 있는 {ROYAL_PINGS.length}종 티니핑을 한 번에 열어둘 수 있어요.
                    </p>
                    <div className="pack-backup-row">
                      <button
                        type="button"
                        className="btn-pack-primary"
                        onClick={() => {
                          const existingWords = state.caughtIds.filter((id) =>
                            id.startsWith('word-')
                          );
                          onUpdate({
                            caughtIds: Array.from(
                              new Set([
                                ...ROYAL_PINGS.map((p) => p.id),
                                ...existingWords,
                              ])
                            ),
                          });
                          setPackNotice(
                            `${ROYAL_PINGS.length}마리 티니핑 친구들을 모두 열었어요!`
                          );
                        }}
                      >
                        <Sparkles size={14} /> 티니핑 {ROYAL_PINGS.length}마리 전부 열기
                      </button>
                      <button
                        type="button"
                        className="btn-pack-io"
                        onClick={() => {
                          const existingWords = state.caughtIds.filter((id) =>
                            id.startsWith('word-')
                          );
                          onUpdate({
                            activePartnerId: 'ping-heart',
                            caughtIds: Array.from(
                              new Set([
                                'ping-heart',
                                'ping-star',
                                'ping-berry',
                                'ping-mint',
                                ...existingWords,
                              ])
                            ),
                          });
                          setPackNotice('기본 4마리 로열 티니핑 상태로 되돌렸어요.');
                        }}
                      >
                        <RotateCcw size={14} /> 기본 4마리로 되돌리기
                      </button>
                    </div>
                  </div>

                  <div className="field-block">
                    <label className="field-label">
                      📸 우리 집 티니핑 사진팩 커스텀 (기기 로컬 저장)
                    </label>
                    <p className="muted-note">
                      원하는 사진을 올리면 대표 8종 티니핑 슬롯을 내 사진으로 바꿀 수 있어요!
                    </p>

                    <div className="pack-bulk-toolbar">
                      <label className="btn-bulk-upload">
                        <Images size={16} />
                        <span>티니핑 사진 여러 장 한꺼번에 올리기</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          hidden
                          onChange={(e) => {
                            if (e.target.files?.length) {
                              void handleBulkUpload(e.target.files);
                            }
                            e.target.value = '';
                          }}
                        />
                      </label>

                      <div className="pack-backup-row">
                        <button
                          type="button"
                          className="btn-pack-io"
                          onClick={handleExportPack}
                        >
                          <Download size={14} /> 백업 (JSON)
                        </button>
                        <label className="btn-pack-io">
                          <FolderUp size={14} /> 불러오기
                          <input
                            type="file"
                            accept="application/json,.json"
                            hidden
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) void handleImportPack(f);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    {packNotice && (
                      <div className="pack-notice-pill">{packNotice}</div>
                    )}

                    <div className="custom-char-list">
                      {FEATURED_PINGS.map((char) => {
                        const ov = state.customCharacters[char.id];
                        return (
                          <div key={char.id} className="custom-char-row">
                            <CharacterAvatar
                              character={char}
                              override={ov}
                              size={40}
                            />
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
                              <Upload size={14} /> 사진
                              <input
                                type="file"
                                accept="image/*"
                                hidden
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) void handleImageUpload(char.id, f);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                            {ov && (
                              <button
                                type="button"
                                className="btn-slot-reset"
                                onClick={() => handleResetSlot(char.id)}
                                title="기본으로 되돌리기"
                                aria-label="기본으로 되돌리기"
                              >
                                <RotateCcw size={14} />
                              </button>
                            )}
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
                      <Sparkles size={15} /> Gemini 4 Hydrogen API Key (선택 덮어쓰기)
                    </label>
                    <input
                      type="password"
                      className="text-input"
                      value={state.geminiApiKey}
                      onChange={(e) =>
                        onUpdate({ geminiApiKey: e.target.value })
                      }
                      placeholder="서버에 유료 키가 연결되어 있어요 (다른 키 사용 시만 입력)"
                    />
                    <p className="muted-note">
                      기본적으로 Vercel 서버에 안전하게 저장된 유료 키(Gemini 4 Hydrogen · 3.8 Flash TTS)가 자동 사용됩니다.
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
