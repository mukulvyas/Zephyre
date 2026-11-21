import React, { useState } from 'react';
import { Logo } from './Logo';
import { UserProfile, LocationProfile } from '../types';
import { reverseGeocodeLocation } from '../api/client';
import { MapPin, Navigation, Users, LogOut, Check, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface HeaderProps {
  profile: UserProfile;
  onLanguageChange: (lang: string) => void;
  onOpenSettings?: () => void;
  onUpdateLocation?: (loc: LocationProfile) => void;
  isOfflineMode?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  profile,
  onOpenSettings,
  onUpdateLocation,
}) => {
  const navigate = useNavigate();
  const [showMenu, setShowMenu] = useState(false);
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const [gpsSuccess, setGpsSuccess] = useState(false);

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
          const res = await reverseGeocodeLocation(pos.coords.latitude, pos.coords.longitude);
          if (onUpdateLocation) {
            onUpdateLocation({
              name: res.display_name,
              state: res.state,
              latitude: res.latitude,
              longitude: res.longitude,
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
            className="w-10 h-10 flex items-center justify-center rounded-full hover:opacity-90 transition-opacity ring-2 ring-primary-fixed"
            aria-label="User profile settings"
          >
            <img
              alt={profile.user_name}
              className="w-8 h-8 rounded-full object-cover"
              src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80"
            />
          </button>

          {/* Profile Popover Menu */}
          {showMenu && (
            <div className="absolute top-12 right-0 w-64 bg-surface-container-lowest rounded-24 shadow-xl border border-outline-variant/30 p-4 flex flex-col gap-3 text-left animate-fade-in z-50">
              <div className="flex items-center gap-3 pb-2 border-b border-outline-variant/15">
                <img
                  alt={profile.user_name}
                  className="w-10 h-10 rounded-full object-cover ring-2 ring-primary"
                  src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80"
                />
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-bold text-on-surface truncate">{profile.user_name}</span>
                  <span className="text-[11px] text-on-surface-variant truncate flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-primary flex-shrink-0" />
                    {profile.location.name.split(',')[0]}
                  </span>
                </div>
              </div>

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

              {/* Action: Switch User / Login Screen */}
              <button
                type="button"
                onClick={() => {
                  setShowMenu(false);
                  navigate('/onboarding');
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-primary hover:bg-primary-fixed/20 transition pt-1"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Switch Profile / Login</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
