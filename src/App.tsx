import { ChangeEvent, DragEvent, lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  Gift,
  HelpCircle,
  ImagePlus,
  KeyRound,
  Share2,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CustomizePanel, PanelTab } from './components/CustomizePanel';
import {
  CreateTreeModal,
  EnterCodeModal,
  HelpModal,
  InspectGiftModal,
  LeaveGiftModal,
  PolaroidLightbox,
  ShareModal,
} from './components/Modals';
import { COPY } from './i18n';
import type { HoveredSceneItem, TreeStageHandle } from './scene/TreeStage';
import { sound } from './sound';

const TreeStage = lazy(() => import('./scene/TreeStage'));
import {
  createDemoTree,
  generateTreeCode,
  getDaysUntilChristmas,
  loadTree,
  processImageFile,
  saveTree,
} from './storage';
import { GiftItem, Locale, PolaroidPhoto, TreeConfig, TreeRecord } from './types';

type ViewMode = 'home' | 'tree';

export function App() {
  const [locale, setLocale] = useState<Locale>('es');
  const [view, setView] = useState<ViewMode>('home');
  const [tree, setTree] = useState<TreeRecord>(() => {
    const params = new URLSearchParams(window.location.search);
    const demoGiftsParam = Number(params.get('demoGifts'));
    if (Number.isFinite(demoGiftsParam) && demoGiftsParam > 0) {
      return createDemoTree(Math.min(200, Math.round(demoGiftsParam)));
    }
    const code = params.get('code');
    if (code) {
      const existing = loadTree(code);
      if (existing) return existing;
    }
    return createDemoTree();
  });

  const [panelOpen, setPanelOpen] = useState(false);
  const [panelTab, setPanelTab] = useState<PanelTab>('tree');
  const [selectedPolaroidId, setSelectedPolaroidId] = useState<string | null>(null);
  const [zoomedPolaroidId, setZoomedPolaroidId] = useState<string | null>(null);
  const [selectedGift, setSelectedGift] = useState<GiftItem | null>(null);
  const [previewUnlocked, setPreviewUnlocked] = useState(false);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEnterModal, setShowEnterModal] = useState(false);
  const [enterError, setEnterError] = useState<string | null>(null);
  const [showGiftModal, setShowGiftModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);

  const [soundEnabled, setSoundEnabled] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [hoveredItem, setHoveredItem] = useState<HoveredSceneItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const stageRef = useRef<TreeStageHandle | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragDepthRef = useRef(0);

  const t = COPY[locale];
  const daysLeft = getDaysUntilChristmas();
  const giftsUnlocked = daysLeft <= 0 || previewUnlocked;

  // Open tree view automatically if loaded via ?code= or ?demoGifts=
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const demoGiftsParam = Number(params.get('demoGifts'));
    if (Number.isFinite(demoGiftsParam) && demoGiftsParam > 0) {
      setView('tree');
      return;
    }
    const code = params.get('code');
    if (code && loadTree(code)) {
      setView('tree');
    }
  }, []);

  // Persist user's tree whenever it changes in tree view
  useEffect(() => {
    if (view === 'tree') {
      saveTree(tree);
    }
  }, [tree, view]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const handleToggleSound = () => {
    const next = sound.toggle();
    setSoundEnabled(next);
  };

  const handleShakeSnow = async () => {
    // Request iOS 13+ DeviceMotion permission on user gesture when available
    const dm = DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> };
    if (typeof dm !== 'undefined' && typeof dm.requestPermission === 'function') {
      try {
        await dm.requestPermission();
      } catch {
        // Ignore denied/insecure-context errors and still trigger manual snow flurry
      }
    }
    stageRef.current?.shakeSnow((Math.random() - 0.5) * 2.2, 1.2, 1.45);
    sound.playChime(1046.5, 0.04);
  };

  const updateConfig = (patch: Partial<TreeConfig>) => {
    setTree((prev) => ({
      ...prev,
      config: { ...prev.config, ...patch },
    }));
    sound.playChime(740, 0.035);
  };

  const handleCreateTree = (name: string) => {
    const newRecord: TreeRecord = {
      ...tree,
      code: generateTreeCode(),
      name,
      gifts: tree.gifts,
    };
    saveTree(newRecord);
    setTree(newRecord);
    setShowCreateModal(false);
    setView('tree');
    setPanelOpen(true);
    setPanelTab('tree');
    window.history.replaceState({}, '', `?code=${encodeURIComponent(newRecord.code)}`);
    sound.playGiftPlace();
  };

  const handleEnterCode = (code: string) => {
    const found = loadTree(code);
    if (!found) {
      setEnterError(t.enterNotFound);
      return;
    }
    setEnterError(null);
    setTree(found);
    setShowEnterModal(false);
    setView('tree');
    window.history.replaceState({}, '', `?code=${encodeURIComponent(found.code)}`);
  };

  const addPolaroidFromFiles = async (files: FileList | File[], dropClientPos?: { x: number; y: number }) => {
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) return;

    const newPhotos: PolaroidPhoto[] = [];

    for (let i = 0; i < imageFiles.length; i++) {
      const file = imageFiles[i];
      try {
        const { dataUrl, fullDataUrl } = await processImageFile(file);
        const projected =
          i === 0 && dropClientPos && stageRef.current
            ? stageRef.current.projectDropPoint(dropClientPos.x, dropClientPos.y)
            : stageRef.current
              ? stageRef.current.projectDropPoint(-100, -100)
              : { heightRatio: 0.36 + Math.random() * 0.32, angle: Math.random() * Math.PI * 2 };

        const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 22);
        newPhotos.push({
          id: `pol-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          dataUrl,
          fullDataUrl,
          caption: cleanName || 'Navidad 2026',
          frameStyle: 'classic',
          heightRatio: projected.heightRatio,
          angle: projected.angle + i * 0.45,
          tilt: (Math.random() - 0.5) * 0.22,
          scale: 1.0,
        });
      } catch {
        // Skip unreadable image files
      }
    }

    if (newPhotos.length > 0) {
      setTree((prev) => ({
        ...prev,
        polaroids: [...prev.polaroids, ...newPhotos],
      }));
      setSelectedPolaroidId(newPhotos[newPhotos.length - 1].id);
      setView('tree');
      setPanelOpen(true);
      setPanelTab('photos');
      sound.playPhotoHang();
    }
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      void addPolaroidFromFiles(e.target.files);
      e.target.value = '';
    }
  };

  // Global drag-and-drop handlers for hanging 3D Polaroids right onto the tree
  const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    dragDepthRef.current += 1;
    setIsDraggingFile(true);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDraggingFile(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragDepthRef.current = 0;
    setIsDraggingFile(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void addPolaroidFromFiles(e.dataTransfer.files, { x: e.clientX, y: e.clientY });
    }
  };

  const handleUpdatePolaroid = (id: string, patch: Partial<PolaroidPhoto>) => {
    setTree((prev) => ({
      ...prev,
      polaroids: prev.polaroids.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const handleDeletePolaroid = (id: string) => {
    setTree((prev) => ({
      ...prev,
      polaroids: prev.polaroids.filter((p) => p.id !== id),
    }));
    setSelectedPolaroidId((prev) => (prev === id ? null : prev));
  };

  const handleAddGift = (payload: Omit<GiftItem, 'id' | 'createdAt' | 'angle' | 'radius'>) => {
    const idx = tree.gifts.length;
    const angle = idx * 1.48 + 0.35;
    const radius = 1.3 + (idx % 3) * 0.14;
    const newGift: GiftItem = {
      ...payload,
      id: `gift-${Date.now()}`,
      createdAt: Date.now(),
      angle,
      radius,
    };
    setTree((prev) => ({
      ...prev,
      gifts: [...prev.gifts, newGift],
    }));
    setShowGiftModal(false);
    sound.playGiftPlace();
  };

  const handleSelectPolaroidIn3D = (id: string) => {
    setSelectedPolaroidId(id);
    setZoomedPolaroidId(id);
    setHoveredItem(null);
    sound.playChime(880, 0.04);
  };

  const zoomedPolaroid = tree.polaroids.find((p) => p.id === zoomedPolaroidId) ?? null;

  return (
    <main
      style={{ position: 'relative', width: '100%', height: '100%' }}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Fullscreen Interactive 3D Stage (lazy-loaded so hero UI paints immediately) */}
      <Suspense fallback={<div className="stage-wrap" aria-hidden="true" />}>
        <TreeStage
          ref={stageRef}
          config={tree.config}
          polaroids={tree.polaroids}
          gifts={tree.gifts}
          selectedPolaroidId={selectedPolaroidId}
          autoRotate={!panelOpen && !selectedGift && !zoomedPolaroid && !showGiftModal && !showCreateModal}
          onSelectPolaroid={handleSelectPolaroidIn3D}
          onSelectGift={(gift) => {
            setSelectedGift(gift);
            setHoveredItem(null);
            sound.playChime(659.25, 0.045);
          }}
          onHoverItem={setHoveredItem}
        />
      </Suspense>

      {/* Floating Hover Cue Overlay for Gifts & 3D Polaroids */}
      {hoveredItem && !selectedGift && !zoomedPolaroid && !showGiftModal && !showCreateModal && (
        <div
          className="hover-tooltip"
          style={{ left: hoveredItem.x, top: hoveredItem.y }}
          role="status"
          aria-live="polite"
        >
          <span className="hover-tooltip__icon">
            {hoveredItem.kind === 'gift' ? <Gift size={14} /> : <ImagePlus size={14} />}
          </span>
          {hoveredItem.kind === 'gift' ? (
            <span className="hover-tooltip__stack">
              <span className="hover-tooltip__line">
                <span className="hover-tooltip__k">{t.giftFromPrefix}:</span>{' '}
                <strong>{hoveredItem.from || hoveredItem.label}</strong>
              </span>
              <span className="hover-tooltip__line">
                <span className="hover-tooltip__k">{t.giftToPrefix}:</span>{' '}
                <strong>{hoveredItem.to || tree.name}</strong>
              </span>
            </span>
          ) : (
            <span className="hover-tooltip__text">
              <strong>{hoveredItem.label}</strong>
              <span className="hover-tooltip__hint">
                {locale === 'en'
                  ? 'Click to zoom'
                  : locale === 'pt'
                    ? 'Clique para ampliar'
                    : 'Clic para ampliar'}
              </span>
            </span>
          )}
        </div>
      )}

      {/* Hidden File Input for Polaroid Upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        style={{ display: 'none' }}
        onChange={handleFileInputChange}
      />

      {/* Top Navigation Bar */}
      <header className="topbar">
        <button
          type="button"
          className="wordmark"
          onClick={() => {
            setView('home');
            setPanelOpen(false);
            setSelectedPolaroidId(null);
          }}
        >
          <span>{t.wordmark}</span>
        </button>

        <div className="topbar__end">
          <button
            type="button"
            className="icon-btn"
            aria-label={locale === 'en' ? 'Shake snow' : locale === 'pt' ? 'Agitar neve' : 'Agitar nieve'}
            title={locale === 'en' ? 'Shake snowglobe' : locale === 'pt' ? 'Agitar neve' : 'Agitar nieve'}
            onClick={() => void handleShakeSnow()}
          >
            <Snowflake size={18} />
          </button>

          <button
            type="button"
            className="icon-btn"
            aria-label={t.help}
            onClick={() => setShowHelpModal(true)}
          >
            <HelpCircle size={18} />
          </button>

          <label className="lang-toggle" aria-label="Language">
            <span>{locale.toUpperCase()}</span>
            <select value={locale} onChange={(e) => setLocale(e.target.value as Locale)}>
              <option value="es">Español</option>
              <option value="en">English</option>
              <option value="pt">Português</option>
            </select>
          </label>

          <button
            type="button"
            className="icon-btn"
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? t.soundOff : t.soundOn}
            onClick={handleToggleSound}
          >
            {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        </div>
      </header>

      {/* Home Overlay */}
      {view === 'home' && (
        <>
          <div className="home-top">
            <h1 className="display">{t.heroTitle}</h1>
            <p className="home-lede">{t.heroLede}</p>
          </div>

          <div className="home-bottom">
            <div className="drop-hint">
              <Sparkles size={14} />
              <span>{t.dropHint}</span>
            </div>
            <button
              type="button"
              className="btn btn--spruce btn--hero"
              onClick={() => setShowCreateModal(true)}
            >
              {t.createCta}
            </button>
            <button
              type="button"
              className="have-tree"
              onClick={() => {
                setEnterError(null);
                setShowEnterModal(true);
              }}
            >
              <KeyRound size={14} />
              <span>
                {t.haveTreePrefix} <strong>{t.haveTreeBold}</strong>
              </span>
            </button>
          </div>
        </>
      )}

      {/* Active Tree View Overlay */}
      {view === 'tree' && (
        <>
          <div className="tree-header">
            <h1 className="tree-title">
              {t.treeOf} {tree.name}
            </h1>
            <div className="tree-meta">
              <span className="meta-pill">{t.giftsCount(tree.gifts.length)}</span>
              <span className="meta-pill">{t.photosCount(tree.polaroids.length)}</span>
              <button
                type="button"
                className="meta-pill meta-pill--btn"
                onClick={() => setPreviewUnlocked((prev) => !prev)}
              >
                {giftsUnlocked ? t.lockAgain : t.unlockCountdown(daysLeft)}
              </button>
            </div>
          </div>

          <div className="dock">
            <div className="drop-hint">
              <ImagePlus size={14} />
              <span>{t.dropHint}</span>
            </div>
            <div className="dock__bar">
              <button
                type="button"
                className="btn btn--spruce btn--sm"
                onClick={() => {
                  setPanelOpen((prev) => !prev);
                  if (!panelOpen) setPanelTab('tree');
                }}
              >
                <SlidersHorizontal size={15} />
                <span>{t.customize}</span>
              </button>

              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <ImagePlus size={15} />
                <span>{t.addPhoto}</span>
              </button>

              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => setShowGiftModal(true)}
              >
                <Gift size={15} />
                <span>{t.leaveGift}</span>
              </button>

              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => setShowShareModal(true)}
              >
                <Share2 size={15} />
                <span>{t.share}</span>
              </button>
            </div>
          </div>
        </>
      )}

      {/* Tree Customizer & Polaroid Editor Panel */}
      {panelOpen && (
        <CustomizePanel
          locale={locale}
          tab={panelTab}
          onTabChange={setPanelTab}
          config={tree.config}
          onConfigChange={updateConfig}
          polaroids={tree.polaroids}
          selectedPolaroidId={selectedPolaroidId}
          onSelectPolaroid={setSelectedPolaroidId}
          onUpdatePolaroid={handleUpdatePolaroid}
          onDeletePolaroid={handleDeletePolaroid}
          onTriggerUpload={() => fileInputRef.current?.click()}
          onClose={() => setPanelOpen(false)}
        />
      )}

      {/* Drag & Drop Fullscreen Indicator */}
      {isDraggingFile && (
        <div className="drop-overlay">
          <div className="drop-overlay__card">
            <div className="drop-overlay__icon">
              <ImagePlus size={24} />
            </div>
            <h2 className="drop-overlay__title">{t.dropActiveTitle}</h2>
            <p className="drop-overlay__sub">{t.dropActiveSub}</p>
          </div>
        </div>
      )}

      {/* Modals */}
      {showCreateModal && (
        <CreateTreeModal
          locale={locale}
          onCreate={handleCreateTree}
          onClose={() => setShowCreateModal(false)}
        />
      )}

      {showEnterModal && (
        <EnterCodeModal
          locale={locale}
          error={enterError}
          onSubmitCode={handleEnterCode}
          onClose={() => setShowEnterModal(false)}
        />
      )}

      {showGiftModal && (
        <LeaveGiftModal
          locale={locale}
          defaultTo={tree.name}
          onAddGift={handleAddGift}
          onClose={() => setShowGiftModal(false)}
        />
      )}

      {selectedGift && (
        <InspectGiftModal
          locale={locale}
          gift={selectedGift}
          treeName={tree.name}
          unlocked={giftsUnlocked}
          onToggleUnlock={() => setPreviewUnlocked((prev) => !prev)}
          onClose={() => setSelectedGift(null)}
        />
      )}

      {zoomedPolaroid && (
        <PolaroidLightbox
          locale={locale}
          photo={zoomedPolaroid}
          onEdit={() => {
            setZoomedPolaroidId(null);
            setView('tree');
            setPanelOpen(true);
            setPanelTab('photos');
          }}
          onClose={() => setZoomedPolaroidId(null)}
        />
      )}

      {showShareModal && (
        <ShareModal
          locale={locale}
          code={tree.code}
          onClose={() => setShowShareModal(false)}
          onCopied={showToast}
        />
      )}

      {showHelpModal && <HelpModal locale={locale} onClose={() => setShowHelpModal(false)} />}

      {/* Toast */}
      {toast && <div className="toast">{toast}</div>}
    </main>
  );
}

export default App;
