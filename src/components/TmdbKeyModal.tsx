import React, { useState } from 'react';
import { AeroWindow } from './AeroWindow';
import { useLanguage } from '../context/LanguageContext';
import {
  getStoredTmdbApiKey,
  setTmdbApiKey,
  clearTmdbApiKey,
  validateTmdbApiKey,
} from '../services/tmdb';
import {
  KeyRound,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Eye,
  EyeOff,
  Trash2,
  ShieldCheck,
} from 'lucide-react';

interface TmdbKeyModalProps {
  isFirstLaunch?: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export const TmdbKeyModal: React.FC<TmdbKeyModalProps> = ({
  isFirstLaunch = false,
  onClose,
  onSaved,
}) => {
  const { lang } = useLanguage();
  const isFr = lang === 'fr';

  const existingKey = getStoredTmdbApiKey();
  const [apiKeyInput, setApiKeyInput] = useState(existingKey);
  const [showKey, setShowKey] = useState(false);
  const [validating, setValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleVerifyAndSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setValidating(true);

    const result = await validateTmdbApiKey(apiKeyInput);
    setValidating(false);

    if (!result.valid) {
      setError(
        isFr
          ? 'Clé TMDB refusée (401). Vérifiez que vous avez copié votre Clé API (v3) ou Jeton de lecture (v4) en entier sans espace.'
          : result.error || 'Invalid TMDB API key.'
      );
      return;
    }

    setTmdbApiKey(apiKeyInput);
    setSuccessMsg(
      isFr
        ? 'Clé vérifiée et enregistrée dans votre navigateur !'
        : 'API key verified and saved in your browser!'
    );
    onSaved();
    setTimeout(() => {
      onClose();
    }, 450);
  };

  const handleRemoveKey = () => {
    clearTmdbApiKey();
    setApiKeyInput('');
    setError(null);
    setSuccessMsg(
      isFr
        ? 'Clé supprimée de votre navigateur.'
        : 'Saved API key removed from this browser.'
    );
    onSaved();
  };

  const steps = isFr
    ? [
        {
          n: '1',
          title: 'Créez un compte gratuit sur TMDB',
          desc: 'Inscrivez-vous ou connectez-vous sur themoviedb.org (100 % gratuit, aucune carte bancaire).',
        },
        {
          n: '2',
          title: 'Ouvrez Paramètres → API',
          desc: 'Cliquez sur « Demander une clé API » puis choisissez « Développeur ».',
        },
        {
          n: '3',
          title: 'Choisissez un usage Personnel',
          desc: 'Acceptez les conditions et indiquez un usage personnel (URL : https://localhost). La clé est générée instantanément.',
        },
        {
          n: '4',
          title: 'Copiez la Clé d’API (v3 auth)',
          desc: 'Copiez la courte clé alphanumérique de 32 caractères (pas le long « Jeton d’accès en lecture ») et collez-la ci-dessous.',
        },
      ]
    : [
        {
          n: '1',
          title: 'Create a free TMDB account',
          desc: 'Sign up or sign in at themoviedb.org (100% free, no credit card required).',
        },
        {
          n: '2',
          title: 'Go to Settings → API',
          desc: 'Click "Create" (or "Request an API Key") and choose the "Developer" option.',
        },
        {
          n: '3',
          title: 'Choose Personal / Non-commercial use',
          desc: 'Accept the terms and enter any brief app name & URL (e.g. https://localhost). Approval is instant.',
        },
        {
          n: '4',
          title: 'Copy the API Key (v3 auth)',
          desc: 'Copy the 32-character API Key (v3 auth) — not the long Read Access Token — and paste it below.',
        },
      ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={isFirstLaunch ? undefined : onClose}
    >
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-xl">
        <AeroWindow
          title={
            isFirstLaunch
              ? isFr
                ? 'Bienvenue sur Cramptebox — Configuration TMDB'
                : 'Welcome to Cramptebox — TMDB Setup'
              : isFr
              ? 'Clé API TMDB'
              : 'TMDB API Key Settings'
          }
          icon={<KeyRound size={15} className="cb-accent-text" />}
          onClose={onClose}
          maxWidth="max-w-xl"
        >
          <div className="space-y-4 text-xs max-h-[82vh] overflow-y-auto pr-1">
            {/* Intro */}
            <div className="space-y-1.5">
              <p className="text-sm font-semibold text-slate-100">
                {isFr
                  ? 'Connectez votre clé API TMDB gratuite en 2 minutes'
                  : 'Connect your free TMDB API key in 2 minutes'}
              </p>
              <p className="text-xs text-slate-400 leading-relaxed">
                {isFr
                  ? 'Cramptebox est hébergé en statique sans serveur : votre clé est stockée uniquement dans votre navigateur (localStorage) pour charger les films, séries et séances françaises. Les livres (Open Library) fonctionnent déjà sans clé.'
                  : 'Cramptebox runs completely client-side with no backend server: your key is stored only in your browser (localStorage) to load movies, TV series, and French theater schedules. Books via Open Library work without any key.'}
              </p>
            </div>

            {/* Quick 4-step Tutorial */}
            <div className="cb-inset p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                  {isFr ? 'Tutoriel rapide' : 'Quick tutorial'}
                </span>
                <a
                  href="https://www.themoviedb.org/settings/api"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold cb-accent-text hover:underline"
                >
                  <span>{isFr ? 'Ouvrir TMDB API Settings' : 'Open TMDB API Settings'}</span>
                  <ExternalLink size={12} />
                </a>
              </div>

              <ol className="space-y-2.5">
                {steps.map((step) => (
                  <li key={step.n} className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full cb-accent-soft border border-[var(--accent-border)] font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {step.n}
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-100">{step.title}</div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">{step.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* Key Form */}
            <form onSubmit={handleVerifyAndSave} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-300 mb-1.5">
                  {isFr ? 'Clé API TMDB (v3 auth)' : 'TMDB API Key (v3 auth)'}
                </label>
                <div className="relative">
                  <input
                    type={showKey ? 'text' : 'password'}
                    value={apiKeyInput}
                    onChange={(e) => {
                      setApiKeyInput(e.target.value);
                      setError(null);
                    }}
                    placeholder={
                      isFr
                        ? 'Collez votre clé de 32 caractères ici...'
                        : 'Paste your 32-character TMDB v3 API key here...'
                    }
                    className="input-term pr-10 font-mono text-xs"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                    aria-label={showKey ? 'Hide key' : 'Show key'}
                  >
                    {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500 flex items-center gap-1.5">
                  <ShieldCheck size={12} className="cb-accent-text shrink-0" />
                  <span>
                    {isFr
                      ? 'Enregistrée localement dans votre navigateur — jamais envoyée à un serveur tiers.'
                      : 'Saved only in your local browser storage — never uploaded or committed.'}
                  </span>
                </p>
              </div>

              {error && (
                <div className="p-2.5 rounded-md bg-rose-500/10 border border-rose-500/40 text-rose-200 flex items-start gap-2">
                  <AlertTriangle size={14} className="text-rose-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {successMsg && (
                <div className="p-2.5 rounded-md cb-accent-soft border flex items-center gap-2">
                  <CheckCircle2 size={14} className="shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)] flex-wrap">
                <div>
                  {existingKey && (
                    <button
                      type="button"
                      onClick={handleRemoveKey}
                      className="btn-term text-xs text-rose-400 hover:border-rose-500/50"
                    >
                      <Trash2 size={13} />
                      <span>{isFr ? 'Effacer la clé' : 'Clear saved key'}</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 ml-auto">
                  <button type="button" onClick={onClose} className="btn-term text-xs">
                    {isFirstLaunch
                      ? isFr
                        ? 'Plus tard (Livres uniquement)'
                        : 'Skip for now (Books only)'
                      : isFr
                      ? 'Fermer'
                      : 'Close'}
                  </button>
                  <button
                    type="submit"
                    disabled={validating || !apiKeyInput.trim()}
                    className="btn-term btn-term-primary text-xs disabled:opacity-50"
                  >
                    {validating ? (
                      <>
                        <Loader2 size={13} className="animate-spin" />
                        <span>{isFr ? 'Vérification...' : 'Verifying...'}</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={13} />
                        <span>{isFr ? 'Vérifier et enregistrer' : 'Verify & save key'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </AeroWindow>
      </div>
    </div>
  );
};
