import { FormEvent, useEffect, useState } from 'react';
import { Check, Copy, Gift, Lock, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { COPY } from '../i18n';
import { GiftItem, GiftRibbon, GiftShape, GiftWrap, Locale, PolaroidPhoto } from '../types';

const WRAP_OPTIONS: { id: GiftWrap; color: string }[] = [
  { id: 'linen', color: '#ece7dc' },
  { id: 'kraft', color: '#c8b294' },
  { id: 'spruce', color: '#1d3d30' },
  { id: 'crimson', color: '#9c3428' },
  { id: 'brass', color: '#c5a05d' },
];

const RIBBON_OPTIONS: { id: GiftRibbon; color: string }[] = [
  { id: 'crimson', color: '#9e3326' },
  { id: 'brass', color: '#c49d56' },
  { id: 'cream', color: '#f4efe6' },
  { id: 'spruce', color: '#193529' },
];

export function CreateTreeModal({
  locale,
  onCreate,
  onClose,
}: {
  locale: Locale;
  onCreate: (name: string) => void;
  onClose: () => void;
}) {
  const t = COPY[locale];
  const [name, setName] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onCreate(name.trim() || 'Mi árbol');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <div className="modal__head">
          <h2 className="modal__title">{t.createTitle}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t.done}>
            <X size={18} />
          </button>
        </div>
        <label className="field">
          <span className="field__label">{t.nameLabel}</span>
          <input
            className="input"
            autoFocus
            maxLength={32}
            placeholder={t.namePlaceholder}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <button type="submit" className="btn btn--spruce">
          <Sparkles size={16} />
          <span>{t.saveAndContinue}</span>
        </button>
      </form>
    </div>
  );
}

export function EnterCodeModal({
  locale,
  error,
  onSubmitCode,
  onClose,
}: {
  locale: Locale;
  error: string | null;
  onSubmitCode: (code: string) => void;
  onClose: () => void;
}) {
  const t = COPY[locale];
  const [code, setCode] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    onSubmitCode(code.trim().toUpperCase());
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <div className="modal__head">
          <h2 className="modal__title">{t.enterTitle}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t.done}>
            <X size={18} />
          </button>
        </div>
        <p className="modal__sub">{t.enterSub}</p>
        <label className="field">
          <input
            className="input"
            autoFocus
            placeholder={t.enterPlaceholder}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
          />
        </label>
        {error && <p className="error-text">{error}</p>}
        <button type="submit" className="btn btn--spruce">
          {t.enterButton}
        </button>
      </form>
    </div>
  );
}

export function LeaveGiftModal({
  locale,
  defaultTo,
  onAddGift,
  onClose,
}: {
  locale: Locale;
  defaultTo?: string;
  onAddGift: (gift: Omit<GiftItem, 'id' | 'createdAt' | 'angle' | 'radius'>) => void;
  onClose: () => void;
}) {
  const t = COPY[locale];
  const [from, setFrom] = useState('');
  const [to, setTo] = useState(defaultTo || '');
  const [message, setMessage] = useState('');
  const [wrap, setWrap] = useState<GiftWrap>('linen');
  const [ribbon, setRibbon] = useState<GiftRibbon>('crimson');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!from.trim() || !to.trim() || !message.trim()) return;
    const shapes: GiftShape[] = ['cube', 'tall', 'wide'];
    const shape = shapes[Math.floor(Math.random() * shapes.length)];
    onAddGift({ from: from.trim(), to: to.trim(), message: message.trim(), wrap, ribbon, shape });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <div className="modal__head">
          <h2 className="modal__title">{t.giftModalTitle}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t.done}>
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <label className="field">
            <span className="field__label">{t.giftFromLabel}</span>
            <input
              className="input"
              required
              maxLength={32}
              placeholder={t.giftFromPlaceholder}
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>

          <label className="field">
            <span className="field__label">{t.giftToLabel}</span>
            <input
              className="input"
              required
              maxLength={32}
              placeholder={t.giftToPlaceholder}
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </label>
        </div>

        <label className="field">
          <span className="field__label">{t.giftMessageLabel}</span>
          <textarea
            className="textarea"
            required
            maxLength={280}
            placeholder={t.giftMessagePlaceholder}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </label>

        <div className="control-group">
          <span className="control-label">{t.giftWrapLabel}</span>
          <div style={{ display: 'flex', gap: 10 }}>
            {WRAP_OPTIONS.map((w) => (
              <button
                key={w.id}
                type="button"
                aria-label={w.id}
                onClick={() => setWrap(w.id)}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 999,
                  border: wrap === w.id ? '2px solid var(--spruce)' : '1px solid var(--hairline-strong)',
                  background: w.color,
                  cursor: 'pointer',
                  boxShadow: wrap === w.id ? '0 0 0 2px var(--paper) inset' : 'none',
                }}
              />
            ))}
          </div>
        </div>

        <div className="control-group">
          <span className="control-label">{t.giftRibbonLabel}</span>
          <div style={{ display: 'flex', gap: 10 }}>
            {RIBBON_OPTIONS.map((r) => (
              <button
                key={r.id}
                type="button"
                aria-label={r.id}
                onClick={() => setRibbon(r.id)}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 999,
                  border: ribbon === r.id ? '2px solid var(--spruce)' : '1px solid var(--hairline-strong)',
                  background: r.color,
                  cursor: 'pointer',
                  boxShadow: ribbon === r.id ? '0 0 0 2px var(--paper) inset' : 'none',
                }}
              />
            ))}
          </div>
        </div>

        <button type="submit" className="btn btn--spruce">
          <Gift size={16} />
          <span>{t.giftSubmit}</span>
        </button>
      </form>
    </div>
  );
}

export function InspectGiftModal({
  locale,
  gift,
  treeName,
  unlocked,
  onToggleUnlock,
  onClose,
}: {
  locale: Locale;
  gift: GiftItem;
  treeName: string;
  unlocked: boolean;
  onToggleUnlock: () => void;
  onClose: () => void;
}) {
  const t = COPY[locale];
  const recipient = gift.to || treeName;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__head">
          <h2 className="modal__title">
            {unlocked ? `${t.giftToPrefix}: ${recipient}` : t.giftLockedTitle}
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t.done}>
            <X size={18} />
          </button>
        </div>

        {unlocked ? (
          <div className="gift-card">
            <div className="gift-card__seal">
              <Gift size={16} />
            </div>
            <div className="gift-card__tag">
              <div>
                <span>{t.giftFromPrefix}:</span> <strong>{gift.from}</strong>
              </div>
              <div>
                <span>{t.giftToPrefix}:</span> <strong>{recipient}</strong>
              </div>
            </div>
            <p className="gift-card__msg">“{gift.message}”</p>
          </div>
        ) : (
          <div className="gift-card">
            <div className="gift-card__seal">
              <Lock size={15} />
            </div>
            <div className="gift-card__tag">
              <div>
                <span>{t.giftFromPrefix}:</span> <strong>{gift.from}</strong>
              </div>
              <div>
                <span>{t.giftToPrefix}:</span> <strong>{recipient}</strong>
              </div>
            </div>
            <p className="modal__sub" style={{ margin: '10px 0 0' }}>
              {t.giftLockedBody}
            </p>
          </div>
        )}

        <button type="button" className="btn btn--ghost" onClick={onToggleUnlock}>
          {unlocked ? t.lockAgain : t.previewUnlock}
        </button>
      </div>
    </div>
  );
}

export function ShareModal({
  locale,
  code,
  onClose,
  onCopied,
}: {
  locale: Locale;
  code: string;
  onClose: () => void;
  onCopied: (msg: string) => void;
}) {
  const t = COPY[locale];
  const [copiedLink, setCopiedLink] = useState(false);

  const shareUrl = `${window.location.origin}${window.location.pathname}?code=${encodeURIComponent(code)}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      onCopied(t.copied);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      onCopied(shareUrl);
    }
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      onCopied(t.codeCopied);
    } catch {
      onCopied(code);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__head">
          <h2 className="modal__title">{t.shareTitle}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t.done}>
            <X size={18} />
          </button>
        </div>
        <p className="modal__sub">{t.shareDesc}</p>

        <div className="field">
          <span className="field__label">{t.yourCode}</span>
          <div className="code-box">
            <span className="code-box__val">{code}</span>
            <button type="button" className="btn btn--ghost btn--sm" onClick={copyCode}>
              <Copy size={14} />
            </button>
          </div>
        </div>

        <button type="button" className="btn btn--spruce" onClick={copyLink}>
          {copiedLink ? <Check size={16} /> : <Copy size={16} />}
          <span>{copiedLink ? t.copied : t.copyLink}</span>
        </button>
      </div>
    </div>
  );
}

export function PolaroidLightbox({
  locale,
  photo,
  onEdit,
  onClose,
}: {
  locale: Locale;
  photo: PolaroidPhoto;
  onEdit: () => void;
  onClose: () => void;
}) {
  const t = COPY[locale];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const frameClass = `polaroid-zoom__card polaroid-zoom__card--${photo.frameStyle}`;

  return (
    <div className="polaroid-zoom-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="polaroid-zoom__wrap" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="icon-btn polaroid-zoom__close"
          onClick={onClose}
          aria-label={t.done}
        >
          <X size={20} />
        </button>

        <figure className={frameClass}>
          <div className="polaroid-zoom__img-box">
            <img src={photo.fullDataUrl || photo.dataUrl} alt={photo.caption || 'Polaroid'} />
          </div>
          <figcaption className="polaroid-zoom__caption">{photo.caption || 'Navidad 2026'}</figcaption>
        </figure>

        <div className="polaroid-zoom__actions">
          <button type="button" className="btn btn--spruce btn--sm" onClick={onEdit}>
            <SlidersHorizontal size={15} />
            <span>
              {locale === 'en' ? 'Edit Polaroid' : locale === 'pt' ? 'Editar Polaroid' : 'Editar Polaroid'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function HelpModal({ locale, onClose }: { locale: Locale; onClose: () => void }) {
  const t = COPY[locale];
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__head">
          <h2 className="modal__title">{t.helpTitle}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t.done}>
            <X size={18} />
          </button>
        </div>
        <ol className="help-list">
          {t.helpSteps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
        <button type="button" className="btn btn--spruce" onClick={onClose}>
          {t.done}
        </button>
      </div>
    </div>
  );
}
