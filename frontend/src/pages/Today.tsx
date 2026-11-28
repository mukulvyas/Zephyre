import React, { useState, useEffect, useCallback } from 'react';
import { UserProfile } from '../types';
import { useAdvice } from '../hooks/useAdvice';
import { AqiGauge } from '../components/AqiGauge';
import { SafeWindowTimeline } from '../components/SafeWindowTimeline';
import { FamilyCard } from '../components/FamilyCard';
import { ChecklistItem } from '../components/ChecklistItem';
import { SkeletonCard } from '../components/SkeletonCard';
import { ErrorState } from '../components/ErrorState';
import { MapPin, Share2, Sparkles, CheckCheck, RotateCw } from 'lucide-react';
import { reverseGeocodeLocation } from '../api/client';
import { cleanLocationName, saveUserProfile } from '../lib/storage';

interface TodayProps {
  profile: UserProfile;
  onUpdateLocation?: (loc: { name: string; state: string; latitude: number; longitude: number }) => void;
}

export const Today: React.FC<TodayProps> = ({ profile, onUpdateLocation }) => {
  const { advice, checkedTasks, toggleTask, loading, error, refreshAdvice } = useAdvice(profile);
  const [copied, setCopied] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [hasDetectedGps, setHasDetectedGps] = useState(false);

  // Live GPS Detector
  const requestGps = useCallback(
    async (silent = false) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        if (!silent) alert('Geolocation is not supported by your browser.');
        return;
      }

      setIsLocating(true);
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;
            const freshLoc = await reverseGeocodeLocation(lat, lon);
            const cleaned = cleanLocationName(freshLoc.name, freshLoc.state, lat, lon);
            const newLoc = {
              name: cleaned.locality,
              state: cleaned.state,
              latitude: typeof cleaned.latitude === 'number' ? cleaned.latitude : lat,
              longitude: typeof cleaned.longitude === 'number' ? cleaned.longitude : lon,
            };
            const updatedProfile = { ...profile, location: newLoc };
            saveUserProfile(updatedProfile);
            if (onUpdateLocation) {
              onUpdateLocation(newLoc);
            }
            setHasDetectedGps(true);
            await refreshAdvice(updatedProfile);
          } catch (err) {
            console.warn('GPS geocode failed:', err);
          } finally {
            setIsLocating(false);
          }
        },
        (err) => {
          console.warn('GPS position error:', err);
          setIsLocating(false);
          if (!silent && err.code === err.PERMISSION_DENIED) {
            alert('Location permission was denied. Please allow location access in your browser address bar.');
          }
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
      );
    },
    [profile, onUpdateLocation, refreshAdvice]
  );

  // Auto-detect on first mount if still on dummy default New Delhi
  useEffect(() => {
    const isDelhiDemo =
      profile.location.name?.includes('Greater Kailash') ||
      (Math.abs(profile.location.latitude - 28.5355) < 0.01 &&
        Math.abs(profile.location.longitude - 77.241) < 0.01);

    if (isDelhiDemo) {
      requestGps(true);
    }
  }, [profile.location.name, profile.location.latitude, profile.location.longitude, requestGps]);

  const handleManualRefresh = async () => {
    if (isRefreshing || loading) return;
    setIsRefreshing(true);
    try {
      // First try to detect device GPS directly
      if (typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            try {
              const lat = pos.coords.latitude;
              const lon = pos.coords.longitude;
              const freshLoc = await reverseGeocodeLocation(lat, lon);
              const cleaned = cleanLocationName(freshLoc.name, freshLoc.state, lat, lon);
              const newLoc = {
                name: cleaned.locality,
                state: cleaned.state,
                latitude: typeof cleaned.latitude === 'number' ? cleaned.latitude : lat,
                longitude: typeof cleaned.longitude === 'number' ? cleaned.longitude : lon,
              };
              const updatedProfile = { ...profile, location: newLoc };
              saveUserProfile(updatedProfile);
              if (onUpdateLocation) onUpdateLocation(newLoc);
              setHasDetectedGps(true);
              await refreshAdvice(updatedProfile);
            } catch {
              await refreshAdvice();
            } finally {
              setIsRefreshing(false);
            }
          },
          async () => {
            // Geolocation denied or timed out, refresh current location
            await refreshAdvice();
            setIsRefreshing(false);
          },
          { enableHighAccuracy: true, timeout: 6000 }
        );
      } else {
        await refreshAdvice();
        setIsRefreshing(false);
      }
    } catch {
      setIsRefreshing(false);
    }
  };

  const handleShare = () => {
    if (!advice) return;
    const text = `🌿 Zephyre Air Quality Plan for ${profile.location.name}:\n` +
      `Live AQI: ${advice.aqi_reading.aqi} (${advice.aqi_reading.category})\n` +
      `Safest Window: ${advice.safe_window.start_time} – ${advice.safe_window.end_time}\n` +
      `Top Advice: ${advice.one_line_instruction}\n` +
      `Household Sanctuary Clean Score: ${advice.household_clean_score}/100`;

    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  // Determine time-of-day greeting (morning, afternoon, evening, night)
  const currentHour = new Date().getHours();
  const timePeriod =
    currentHour >= 4 && currentHour < 12
      ? 'morning'
      : currentHour >= 12 && currentHour < 17
      ? 'afternoon'
      : currentHour >= 17 && currentHour < 21
      ? 'evening'
      : 'night';

  const userDisplayName = (profile.user_name || 'Guest').trim();
  const dynamicGreeting = `Good ${timePeriod}, ${userDisplayName}.`;

  const { locality: cleanLocality, state: cleanState } = cleanLocationName(
    profile.location.name,
    profile.location.state,
    profile.location.latitude,
    profile.location.longitude
  );

  if (loading && !advice) {
    return (
      <div className="flex flex-col gap-6 max-w-2xl mx-auto w-full pb-20 pt-4">
        <SkeletonCard height="h-24" />
        <SkeletonCard height="h-80" />
        <SkeletonCard height="h-44" />
      </div>
    );
  }

  if (error && !advice) {
    return (
      <div className="max-w-2xl mx-auto w-full pt-8">
        <ErrorState message={error} onRetry={refreshAdvice} />
      </div>
    );
  }

  if (!advice) return null;

  const totalTasks = advice.checklist.length;
  const completedCount = advice.checklist.filter((act) => checkedTasks[act.id]).length;

  return (
    <div className="w-full flex flex-col gap-6 text-left">
      {/* Greeting Header */}
      <div className="flex flex-col gap-1 px-1">
        {/* Top Status Bar: Clean category badge only (no duplicate refresh button) */}
        <div className="flex items-center justify-between">
          <div
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-error-container text-on-error-container shadow-xs"
            style={{
              backgroundColor: advice.aqi_reading.category === 'Very Poor' ? '#ffdad6' : undefined,
              color: advice.aqi_reading.category === 'Very Poor' ? '#93000a' : undefined,
            }}
          >
            <span
              className="w-2 h-2 rounded-full bg-error animate-pulse"
              style={{ backgroundColor: '#ba1a1a' }}
            />
            <span className="text-[11px] font-bold tracking-wider uppercase">
              {advice.aqi_reading.category.toUpperCase()} {timePeriod.toUpperCase()} AIR
            </span>
          </div>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight mt-1">
          {dynamicGreeting}
        </h1>

        {/* 3-Line Precise Location & Single Dedicated Refresh Card */}
        <div className="flex flex-col gap-2 mt-1.5 p-3.5 rounded-24 bg-surface-container-low/80 border border-outline-variant/20 shadow-xs">
          {/* Line 1: Precise Locality and City */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <MapPin className="w-4 h-4 text-primary flex-shrink-0" />
              <span className="font-extrabold text-sm sm:text-base text-on-surface truncate">
                {cleanLocality}
              </span>
            </div>
            <button
              type="button"
              onClick={() => requestGps(false)}
              disabled={isLocating}
              title="Click to detect current GPS location"
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 flex items-center gap-1 transition active:scale-95 cursor-pointer ${
                isLocating
                  ? 'bg-amber-100 text-amber-800 animate-pulse'
                  : hasDetectedGps || !profile.location.name.includes('Greater Kailash')
                  ? 'bg-primary-fixed/80 text-primary hover:bg-primary-fixed'
                  : 'bg-secondary text-on-secondary shadow-xs'
              }`}
            >
              {isLocating ? (
                <>
                  <RotateCw className="w-2.5 h-2.5 animate-spin" />
                  <span>Locating...</span>
                </>
              ) : hasDetectedGps || !profile.location.name.includes('Greater Kailash') ? (
                'Live GPS'
              ) : (
                '📍 Detect GPS'
              )}
            </button>
          </div>

          {/* Line 2: State & Country */}
          <div className="text-xs text-on-surface-variant font-medium pl-6 -mt-0.5">
            {cleanState ? `${cleanState}, India` : 'India'}
          </div>

          {/* Line 3: Live Satellite Feed Status + Single Dedicated Refresh Button */}
          <div className="pt-2 border-t border-outline-variant/15 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs text-on-surface-variant font-medium">
              <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
              <span>{advice.aqi_reading.data_freshness_text || 'Live satellite feed'}</span>
            </div>

            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={isRefreshing || loading}
              title="Refresh live air quality and forecast"
              className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-surface-container-lowest border border-outline-variant/30 text-xs font-bold text-primary shadow-xs hover:bg-surface-container transition active:scale-95 cursor-pointer flex-shrink-0"
            >
              <RotateCw className={`w-3.5 h-3.5 text-primary ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>{isRefreshing ? 'Updating...' : 'Refresh'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Hero AQI Radial Gauge Card */}
      <AqiGauge
        reading={advice.aqi_reading}
        directiveText={advice.one_line_instruction}
      />

      {/* Best Time to Go Out Forecast Card */}
      <SafeWindowTimeline
        safeWindow={advice.safe_window}
      />

      {/* Family Safety Overview Row */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-base font-bold text-on-surface">Family Care Guidance</h2>
          <span className="text-xs text-primary font-bold">
            {advice.family_guidance.length} active shields
          </span>
        </div>

        {/* Horizontally scrollable row on mobile */}
        <div className="flex gap-3 overflow-x-auto pb-1.5 -mx-4 px-4 scrollbar-none">
          {advice.family_guidance.map((guidance) => (
            <FamilyCard
              key={guidance.member_id}
              guidance={guidance}
              compact={true}
            />
          ))}
        </div>
      </section>

      {/* Do Today Checklist */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-on-surface">Do Today</h2>
            <span
              className={`text-xs px-2.5 py-0.5 rounded-full font-bold transition-colors ${
                completedCount === totalTasks
                  ? 'bg-secondary text-on-secondary'
                  : 'bg-secondary-container text-on-secondary-container'
              }`}
            >
              {completedCount === totalTasks
                ? 'All done! Pure calm 🌿'
                : `${completedCount} of ${totalTasks} done`}
            </span>
          </div>
          <span className="text-xs text-on-surface-variant">Tap to check</span>
        </div>

        <div className="flex flex-col gap-2.5">
          {advice.checklist.map((action) => (
            <ChecklistItem
              key={action.id}
              action={action}
              isCompleted={Boolean(checkedTasks[action.id])}
              onToggle={() => toggleTask(action.id)}
            />
          ))}
        </div>
      </section>

      {/* Reassuring Lifestyle Banner */}
      <div className="rounded-24 bg-surface-container-low p-4 sm:p-5 flex items-center gap-3.5 border border-outline-variant/20 shadow-xs">
        <div className="w-10 h-10 rounded-full bg-surface-container-lowest flex items-center justify-center text-primary shadow-xs flex-shrink-0">
          <Sparkles className="w-5 h-5 text-primary" />
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-bold text-on-surface">You've got this handled</span>
          <span className="text-xs text-on-surface-variant leading-snug">
            {advice.lifestyle_banner}
          </span>
        </div>
      </div>

      {/* Share Today's Plan Button */}
      <button
        type="button"
        onClick={handleShare}
        className="w-full py-3.5 px-4 rounded-24 bg-surface-container-lowest border border-outline-variant/30 text-on-surface hover:bg-surface-container text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition active:scale-98 shadow-xs"
      >
        {copied ? (
          <>
            <CheckCheck className="w-4 h-4 text-secondary" />
            <span className="text-secondary">Summary copied to clipboard (ready for WhatsApp)!</span>
          </>
        ) : (
          <>
            <Share2 className="w-4 h-4 text-primary" />
            <span>Share today's clean-air plan</span>
          </>
        )}
      </button>
    </div>
  );
};
