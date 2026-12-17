import { ImagePlus, Trash2, X } from 'lucide-react';
import { COPY } from '../i18n';
import {
  FoliageStyle,
  GarlandStyle,
  LightsStyle,
  Locale,
  OrnamentsStyle,
  PolaroidFrameStyle,
  PolaroidPhoto,
  PotStyle,
  SnowStyle,
  TopperStyle,
  TreeConfig,
} from '../types';

export type PanelTab = 'tree' | 'decor' | 'photos';

interface CustomizePanelProps {
  locale: Locale;
  tab: PanelTab;
  onTabChange: (tab: PanelTab) => void;
  config: TreeConfig;
  onConfigChange: (patch: Partial<TreeConfig>) => void;
  polaroids: PolaroidPhoto[];
  selectedPolaroidId: string | null;
  onSelectPolaroid: (id: string | null) => void;
  onUpdatePolaroid: (id: string, patch: Partial<PolaroidPhoto>) => void;
  onDeletePolaroid: (id: string) => void;
  onTriggerUpload: () => void;
  onClose: () => void;
}

const FOLIAGE_SWATCHES: { id: FoliageStyle; color: string }[] = [
  { id: 'spruce', color: '#1d4032' },
  { id: 'alpine', color: '#25523e' },
  { id: 'frosted', color: '#456a62' },
  { id: 'cedar', color: '#162c22' },
];

const POT_SWATCHES: { id: PotStyle; color: string }[] = [
  { id: 'linen', color: '#ded9ce' },
  { id: 'terracotta', color: '#b46f53' },
  { id: 'brass', color: '#bd9652' },
];

const FRAME_SWATCHES: { id: PolaroidFrameStyle; color: string }[] = [
  { id: 'classic', color: '#fbfaf7' },
  { id: 'cream', color: '#f1eadc' },
  { id: 'linen', color: '#e3ded2' },
  { id: 'brass', color: '#c7a463' },
];

export function CustomizePanel({
  locale,
  tab,
  onTabChange,
  config,
  onConfigChange,
  polaroids,
  selectedPolaroidId,
  onSelectPolaroid,
  onUpdatePolaroid,
  onDeletePolaroid,
  onTriggerUpload,
  onClose,
}: CustomizePanelProps) {
  const t = COPY[locale];
  const selectedPhoto = polaroids.find((p) => p.id === selectedPolaroidId) ?? null;

  return (
    <aside className="panel" aria-label={t.customizeTitle}>
      <div className="panel__header">
        <h2 className="panel__title">{t.customizeTitle}</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label={t.done}>
          <X size={18} />
        </button>
      </div>

      <div className="panel__tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'tree'}
          className={`tab-btn ${tab === 'tree' ? 'is-active' : ''}`}
          onClick={() => onTabChange('tree')}
        >
          {t.tabTree}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'decor'}
          className={`tab-btn ${tab === 'decor' ? 'is-active' : ''}`}
          onClick={() => onTabChange('decor')}
        >
          {t.tabDecor}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'photos'}
          className={`tab-btn ${tab === 'photos' ? 'is-active' : ''}`}
          onClick={() => onTabChange('photos')}
        >
          {t.tabPhotos} ({polaroids.length})
        </button>
      </div>

      <div className="panel__body">
        {tab === 'tree' && (
          <>
            <div className="control-group">
              <span className="control-label">{t.foliageLabel}</span>
              <div className="option-grid option-grid--4">
                {FOLIAGE_SWATCHES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`opt-btn ${config.foliage === item.id ? 'is-selected' : ''}`}
                    onClick={() => onConfigChange({ foliage: item.id })}
                  >
                    <span className="swatch" style={{ background: item.color }} />
                    <span>{t.options.foliage[item.id]}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="control-group">
              <span className="control-label">{t.snowLabel}</span>
              <div className="option-grid option-grid--3">
                {(['none', 'dusting', 'flocked'] as SnowStyle[]).map((snow) => (
                  <button
                    key={snow}
                    type="button"
                    className={`opt-btn ${config.snow === snow ? 'is-selected' : ''}`}
                    onClick={() => onConfigChange({ snow })}
                  >
                    <span>{t.options.snow[snow]}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="control-group">
              <span className="control-label">{t.potLabel}</span>
              <div className="option-grid option-grid--3">
                {POT_SWATCHES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`opt-btn ${config.pot === item.id ? 'is-selected' : ''}`}
                    onClick={() => onConfigChange({ pot: item.id })}
                  >
                    <span className="swatch" style={{ background: item.color }} />
                    <span>{t.options.pot[item.id]}</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === 'decor' && (
          <>
            <div className="control-group">
              <span className="control-label">{t.topperLabel}</span>
              <div className="option-grid option-grid--3">
                {(['star', 'finial', 'bow', 'halo', 'none'] as TopperStyle[]).map((topper) => (
                  <button
                    key={topper}
                    type="button"
                    className={`opt-btn ${config.topper === topper ? 'is-selected' : ''}`}
                    onClick={() => onConfigChange({ topper })}
                  >
                    <span>{t.options.topper[topper]}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="control-group">
              <span className="control-label">{t.lightsLabel}</span>
              <div className="option-grid option-grid--4">
                {(['warm', 'candle', 'twinkle', 'off'] as LightsStyle[]).map((lights) => (
                  <button
                    key={lights}
                    type="button"
                    className={`opt-btn ${config.lights === lights ? 'is-selected' : ''}`}
                    onClick={() => onConfigChange({ lights })}
                  >
                    <span>{t.options.lights[lights]}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="control-group">
              <span className="control-label">{t.ornamentsLabel}</span>
              <div className="option-grid option-grid--3">
                {(['atelier', 'brass', 'crimson', 'ceramic', 'none'] as OrnamentsStyle[]).map((ornaments) => (
                  <button
                    key={ornaments}
                    type="button"
                    className={`opt-btn ${config.ornaments === ornaments ? 'is-selected' : ''}`}
                    onClick={() => onConfigChange({ ornaments })}
                  >
                    <span>{t.options.ornaments[ornaments]}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="control-group">
              <span className="control-label">{t.garlandLabel}</span>
              <div className="option-grid option-grid--3">
                {(['brass-beads', 'ribbon', 'none'] as GarlandStyle[]).map((garland) => (
                  <button
                    key={garland}
                    type="button"
                    className={`opt-btn ${config.garland === garland ? 'is-selected' : ''}`}
                    onClick={() => onConfigChange({ garland })}
                  >
                    <span>{t.options.garland[garland]}</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === 'photos' && (
          <>
            <button type="button" className="btn btn--spruce" onClick={onTriggerUpload}>
              <ImagePlus size={17} />
              <span>{t.uploadPhotoBtn}</span>
            </button>
            <p className="modal__sub" style={{ marginTop: -8 }}>
              {t.uploadPhotoTip}
            </p>

            {selectedPhoto && (
              <div
                style={{
                  padding: 14,
                  borderRadius: 14,
                  border: '1px solid var(--spruce)',
                  background: '#ffffff',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <strong style={{ fontSize: 13 }}>{t.editPolaroidTitle}</strong>
                  <button
                    type="button"
                    className="btn btn--danger-ghost btn--sm"
                    onClick={() => onDeletePolaroid(selectedPhoto.id)}
                  >
                    <Trash2 size={14} />
                    <span>{t.deletePhoto}</span>
                  </button>
                </div>

                <label className="field">
                  <span className="field__label">{t.captionLabel}</span>
                  <input
                    className="input"
                    value={selectedPhoto.caption}
                    maxLength={26}
                    placeholder={t.captionPlaceholder}
                    onChange={(e) => onUpdatePolaroid(selectedPhoto.id, { caption: e.target.value })}
                  />
                </label>

                <div className="control-group">
                  <span className="control-label">{t.frameLabel}</span>
                  <div className="option-grid option-grid--4">
                    {FRAME_SWATCHES.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={`opt-btn ${selectedPhoto.frameStyle === item.id ? 'is-selected' : ''}`}
                        onClick={() => onUpdatePolaroid(selectedPhoto.id, { frameStyle: item.id })}
                      >
                        <span className="swatch" style={{ background: item.color }} />
                        <span>{t.options.frame[item.id]}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <label className="field">
                  <span className="field__label">
                    <span>{t.heightLabel}</span>
                    <span>{Math.round(selectedPhoto.heightRatio * 100)}%</span>
                  </span>
                  <input
                    type="range"
                    className="range-input"
                    min={0.14}
                    max={0.84}
                    step={0.01}
                    value={selectedPhoto.heightRatio}
                    onChange={(e) =>
                      onUpdatePolaroid(selectedPhoto.id, { heightRatio: parseFloat(e.target.value) })
                    }
                  />
                </label>

                <label className="field">
                  <span className="field__label">
                    <span>{t.angleLabel}</span>
                    <span>{Math.round(((selectedPhoto.angle * 180) / Math.PI + 360) % 360)}°</span>
                  </span>
                  <input
                    type="range"
                    className="range-input"
                    min={-Math.PI}
                    max={Math.PI}
                    step={0.04}
                    value={selectedPhoto.angle}
                    onChange={(e) => onUpdatePolaroid(selectedPhoto.id, { angle: parseFloat(e.target.value) })}
                  />
                </label>

                <label className="field">
                  <span className="field__label">
                    <span>{t.scaleLabel}</span>
                    <span>{Math.round(selectedPhoto.scale * 100)}%</span>
                  </span>
                  <input
                    type="range"
                    className="range-input"
                    min={0.8}
                    max={1.35}
                    step={0.05}
                    value={selectedPhoto.scale}
                    onChange={(e) => onUpdatePolaroid(selectedPhoto.id, { scale: parseFloat(e.target.value) })}
                  />
                </label>
              </div>
            )}

            {polaroids.length === 0 ? (
              <p className="modal__sub">{t.noPhotosYet}</p>
            ) : (
              <div className="polaroid-thumb-list">
                {polaroids.map((photo, idx) => (
                  <button
                    key={photo.id}
                    type="button"
                    className={`polaroid-thumb-row ${photo.id === selectedPolaroidId ? 'is-selected' : ''}`}
                    onClick={() => onSelectPolaroid(photo.id === selectedPolaroidId ? null : photo.id)}
                  >
                    <div className="polaroid-thumb-img">
                      <img src={photo.dataUrl} alt={photo.caption || `Polaroid ${idx + 1}`} />
                    </div>
                    <div className="polaroid-thumb-meta">
                      <div className="polaroid-thumb-caption">{photo.caption || `Polaroid #${idx + 1}`}</div>
                      <div className="polaroid-thumb-sub">
                        {t.options.frame[photo.frameStyle]} · {Math.round(photo.heightRatio * 100)}%
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
