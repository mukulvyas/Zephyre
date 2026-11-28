import React, { useState } from 'react';
import { Logo } from './Logo';
import { UserProfile, LocationProfile } from '../types';
import { detectLocationWithAqi } from '../api/client';
import { logoutUser, getActiveUsername, isGuestUser } from '../lib/auth';
import { cleanLocationName } from '../lib/storage';
import { MapPin, Navigation, Users, LogOut, Check, Loader2, LogIn } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface HeaderProps {
  profile: UserProfile;
  onLanguageChange: (lang: string) => void;
  onOpenSettings?: () => void;
  onUpdateLocation?: (loc: LocationProfile) => void;
  onLogout?: () => void;
  isOfflineMode?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  profile,
  onOpenSettings,
  onUpdateLocation,
  onLogout,
}) => {
  const navigate = useNavigate();
  const [showMenu, setShowMenu] = useState(false);
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const [gpsSuccess, setGpsSuccess] = useState(false);
  const activeUsername = getActiveUsername();

  const handleLogout = () => {
    logoutUser();
    setShowMenu(false);
    if (onLogout) {
      onLogout();
    } else {
      navigate('/login');
    }
  };

  const initial = (profile.user_name || activeUsername || 'U').charAt(0).toUpperCase();

  const handleLiveGps = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    setIsDetectingGps(true);
    setGpsSuccess(false);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const result = await detectLocationWithAqi(pos.coords.latitude, pos.coords.longitude);
          if (onUpdateLocation) {
            onUpdateLocation({
              name: result.location.name,
              state: result.location.state,
              latitude: result.location.latitude,
              longitude: result.location.longitude,
            });
          }
          setGpsSuccess(true);
          setTimeout(() => {
            setGpsSuccess(false);
            setShowMenu(false);
          }, 1500);
        } catch (e) {
          console.warn('GPS location update failed:', e);
        } finally {
          setIsDetectingGps(false);
        }
      },
      (err) => {
        setIsDetectingGps(false);
        alert(err.code === err.PERMISSION_DENIED ? 'Location permission was denied.' : 'Unable to retrieve GPS coordinates.');
      },
      { timeout: 8000 }
    );
  };

  return (
    <header className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-md z-40 pt-safe bg-surface-container-lowest/85 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] transition-all">
      <div className="h-16 px-4 flex items-center justify-between gap-2">
        {/* Left: Brand Vector Logo */}
        <Logo size="md" />

        {/* Right: Notifications & Profile Avatar */}
        <div className="flex items-center gap-1.5 flex-shrink-0 relative">
          {isGuestUser() && (
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary text-on-primary text-xs font-bold shadow-xs hover:bg-primary-container transition active:scale-95 cursor-pointer mr-0.5"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          )}

          <button
            type="button"
            aria-label="Notifications"
            onClick={() => alert(`Air Quality Shield Active for ${profile.location.name}. Notifications are delivered for morning & evening safest windows.`)}
            className="w-10 h-10 rounded-full flex items-center justify-center text-on-surface-variant hover:text-primary hover:bg-surface-container-low transition-colors relative"
          >
            <span className="material-symbols-outlined text-[22px]">notifications</span>
            <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-secondary ring-2 ring-surface-container-lowest" />
          </button>

          <button
            type="button"
            onClick={() => setShowMenu((prev) => !prev)}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-primary-container text-on-primary-container font-extrabold text-sm ring-2 ring-primary-fixed shadow-xs hover:opacity-90 transition cursor-pointer"
            aria-label="User profile settings"
          >
            <span>{isGuestUser() ? '👤' : initial}</span>
          </button>

          {/* Profile Popover Menu */}
          {showMenu && (
            <div className="absolute top-12 right-0 w-64 bg-surface-container-lowest rounded-24 shadow-xl border border-outline-variant/30 p-4 flex flex-col gap-3 text-left animate-fade-in z-50">
              <div className="flex items-center gap-3 pb-2 border-b border-outline-variant/15">
                <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container font-extrabold text-base flex items-center justify-center ring-2 ring-primary">
                  {isGuestUser() ? '👤' : initial}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-bold text-on-surface truncate">
                    {isGuestUser() ? 'Guest Mode' : profile.user_name}
                  </span>
                  {isGuestUser() ? (
                    <span className="text-[10px] text-amber-600 font-semibold">Data not saved to account</span>
                  ) : activeUsername ? (
                    <span className="text-[10px] text-on-surface-variant truncate">@{activeUsername}</span>
                  ) : null}
                  <span className="text-[11px] text-on-surface-variant truncate flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-primary flex-shrink-0" />
                    {cleanLocationName(profile.location.name, profile.location.state, profile.location.latitude, profile.location.longitude).locality}
                  </span>
                </div>
              </div>

              {/* Prominent Sign In Option for Guests */}
              {isGuestUser() && (
                <button
                  type="button"
                  onClick={() => {
                    setShowMenu(false);
                    navigate('/login');
                  }}
                  className="w-full flex items-center justify-between p-2.5 rounded-2xl bg-primary text-on-primary font-bold text-xs shadow-xs hover:bg-primary-container transition active:scale-98 cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign In / Create Account</span>
                  </div>
                  <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full">Save Data</span>
                </button>
              )}

              {/* Action: Live GPS Update */}
              <button
                type="button"
                disabled={isDetectingGps}
                onClick={handleLiveGps}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold bg-surface-container-low hover:bg-surface-container transition text-on-surface"
              >
                <div className="flex items-center gap-2">
                  <Navigation className="w-3.5 h-3.5 text-primary" />
                  <span>Update Location (GPS)</span>
                </div>
                {isDetectingGps ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                ) : gpsSuccess ? (
                  <Check className="w-3.5 h-3.5 text-secondary" />
                ) : null}
              </button>

              {/* Action: Family Profiles */}
              <button
                type="button"
                onClick={() => {
                  setShowMenu(false);
                  if (onOpenSettings) onOpenSettings();
                  else navigate('/family');
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold bg-surface-container-low hover:bg-surface-container transition text-on-surface"
              >
                <div className="flex items-center gap-2">
                  <Users className="w-3.5 h-3.5 text-secondary" />
                  <span>Family ({profile.members.length})</span>
                </div>
                <span className="text-[10px] text-on-surface-variant">Manage</span>
              </button>

              {/* Action: Sign Out / Exit Guest */}
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-error hover:bg-error-container/20 transition pt-1 border-t border-outline-variant/10 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 text-error" />
                <span>{isGuestUser() ? 'Exit Guest & Log In' : `Log Out (${profile.user_name})`}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
