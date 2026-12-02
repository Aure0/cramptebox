import React, { useState } from 'react';
import { AeroWindow } from './AeroWindow';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { VISTA_AVATARS } from '../data/avatars';
import { Check, ArrowRight, Eye, EyeOff, AlertTriangle, UserPlus, LogIn } from 'lucide-react';

interface AuthModalProps {
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ onClose }) => {
  const { allUsers, login, register, user } = useAuth();
  const { lang } = useLanguage();
  const isFr = lang === 'fr';

  const [isRegistering, setIsRegistering] = useState(allUsers.length === 0);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [bio, setBio] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState(VISTA_AVATARS[0].url);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    if (isRegistering) {
      if (!username.trim()) {
        setErrorMessage(isFr ? 'Veuillez choisir un pseudo.' : 'Please enter a username.');
        return;
      }
      const res = register(username, email, password, selectedAvatar, bio);
      if (!res.success) {
        setErrorMessage(res.error || (isFr ? 'Impossible de créer le compte.' : 'Could not create account.'));
        return;
      }
    } else {
      if (!username.trim()) {
        setErrorMessage(isFr ? 'Veuillez entrer votre pseudo.' : 'Please enter your username.');
        return;
      }
      const res = login(username, password);
      if (!res.success) {
        setErrorMessage(res.error || (isFr ? 'Identifiants invalides.' : 'Invalid username or password.'));
        return;
      }
    }

    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md">
        <AeroWindow
          title={
            isRegistering
              ? isFr
                ? 'Créer un compte'
                : 'Create Account'
              : isFr
              ? 'Connexion'
              : 'Sign In'
          }
          icon={
            isRegistering ? (
              <UserPlus size={15} className="cb-accent-text" />
            ) : (
              <LogIn size={15} className="cb-accent-text" />
            )
          }
          onClose={onClose}
          maxWidth="max-w-md"
        >
          <div className="space-y-4 text-xs">
            {/* Mode Switcher */}
            <div className="grid grid-cols-2 cb-inset p-1 gap-1">
              <button
                type="button"
                onClick={() => {
                  setIsRegistering(false);
                  setErrorMessage(null);
                  setInfoMessage(null);
                }}
                className={`py-1.5 rounded text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  !isRegistering
                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <LogIn size={13} /> {isFr ? 'Connexion' : 'Sign in'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsRegistering(true);
                  setErrorMessage(null);
                  setInfoMessage(null);
                }}
                className={`py-1.5 rounded text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  isRegistering
                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <UserPlus size={13} /> {isFr ? 'Créer un compte' : 'Sign up'}
              </button>
            </div>

            {errorMessage && (
              <div className="p-2.5 rounded-md bg-rose-500/10 border border-rose-500/40 text-rose-200 flex items-center gap-2">
                <AlertTriangle size={14} className="text-rose-400 flex-shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {infoMessage && (
              <div className="p-2.5 rounded-md cb-accent-soft border text-xs">
                {infoMessage}
              </div>
            )}

            {/* Existing Accounts Quick Fill */}
            {!isRegistering && allUsers.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="font-semibold text-slate-300">
                    {isFr ? 'Comptes sur cet appareil' : 'Accounts on this device'}
                  </span>
                  <span className="font-mono tabular-nums">{allUsers.length}</span>
                </div>

                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {allUsers.map((u) => {
                    const isCurrent = user?.id === u.id;
                    return (
                      <button
                        type="button"
                        key={u.id}
                        onClick={() => {
                          setUsername(u.username);
                          setPassword('');
                          setErrorMessage(null);
                          setInfoMessage(
                            isFr
                              ? `Compte @${u.username} sélectionné. Entrez votre mot de passe ci-dessous.`
                              : `Selected @${u.username}. Enter your password below to sign in.`
                          );
                        }}
                        className={`w-full p-2 rounded-md border flex items-center justify-between gap-2 text-left transition-colors ${
                          isCurrent
                            ? 'cb-accent-soft border-[var(--accent-border)]'
                            : 'cb-inset hover:border-[var(--border-strong)] text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={u.avatar}
                            alt={u.username}
                            referrerPolicy="no-referrer"
                            className="w-8 h-8 rounded object-cover border border-[var(--border-subtle)] flex-shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-100 truncate">@{u.username}</div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {isFr ? `Membre depuis ${u.joinedDate}` : `Joined ${u.joinedDate}`}
                            </div>
                          </div>
                        </div>
                        <ArrowRight size={13} className="text-slate-400 flex-shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Simple Username + Password Form */}
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">
                  {isFr ? 'Pseudo' : 'Username'} <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="ex. aurelien"
                  className="input-term text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">
                  {isFr ? 'Mot de passe' : 'Password'} <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isFr ? 'Entrez un mot de passe' : 'Enter password'}
                    className="input-term pr-9 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>

              {isRegistering && (
                <>
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">
                      {isFr ? 'Bio (optionnel)' : 'Bio (optional)'}
                    </label>
                    <input
                      type="text"
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder={
                        isFr
                          ? 'Quelques mots sur vos films ou livres préférés...'
                          : 'Short bio about your favorite films or books...'
                      }
                      className="input-term text-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-300 mb-1.5">Avatar</label>
                    <div className="grid grid-cols-4 gap-2 cb-inset p-2">
                      {VISTA_AVATARS.map((av) => (
                        <button
                          key={av.id}
                          type="button"
                          onClick={() => setSelectedAvatar(av.url)}
                          className={`rounded overflow-hidden border transition-all ${
                            selectedAvatar === av.url
                              ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/40'
                              : 'border-[var(--border-subtle)] opacity-65 hover:opacity-100'
                          }`}
                          title={av.name}
                        >
                          <img
                            src={av.url}
                            alt={av.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-11 object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <p className="text-[11px] text-slate-500 leading-relaxed">
                {isFr
                  ? 'Les comptes sont stockés localement dans le navigateur (hébergement 100 % statique GitHub). Utilisez Importer / Exporter JSON pour synchroniser ou partager avec un ami.'
                  : 'Accounts are stored locally in your browser (100% static GitHub hosting). Use Import / Export JSON to back up or sync with a friend.'}
              </p>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
                <button type="button" onClick={onClose} className="btn-term text-xs">
                  {isFr ? 'Annuler' : 'Cancel'}
                </button>
                <button type="submit" className="btn-term btn-term-primary text-xs">
                  <Check size={14} />{' '}
                  {isRegistering
                    ? isFr
                      ? 'Créer le compte'
                      : 'Create account'
                    : isFr
                    ? 'Connexion'
                    : 'Sign in'}
                </button>
              </div>
            </form>
          </div>
        </AeroWindow>
      </div>
    </div>
  );
};
