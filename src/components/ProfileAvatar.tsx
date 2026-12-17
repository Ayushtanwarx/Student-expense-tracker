import { Camera, HardDrive, Images, RefreshCw, Trash2, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { AVATAR_PRESETS } from '../constants/defaults';
import {
  captureVideoFrameToAvatarDataUrl,
  compressImageFileToAvatarDataUrl,
} from '../utils/imageUtils';

interface ProfileAvatarProps {
  name: string;
  avatarId: string;
  photoUrl?: string;
  className?: string;
  textClassName?: string;
}

export function getProfileInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'ST'
  );
}

/**
 * Reusable profile avatar showing the user's custom photo when set,
 * or falling back cleanly to their chosen gradient preset + initials.
 */
export const ProfileAvatar: React.FC<ProfileAvatarProps> = ({
  name,
  avatarId,
  photoUrl,
  className = 'w-10 h-10 rounded-full',
  textClassName = 'text-xs font-bold',
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [photoUrl]);

  const preset = AVATAR_PRESETS.find((a) => a.id === avatarId) ?? AVATAR_PRESETS[0];
  const initials = getProfileInitials(name);

  if (photoUrl && !imgError) {
    return (
      <div
        className={`relative overflow-hidden bg-white shrink-0 ${className}`}
      >
        <img
          src={photoUrl}
          alt={`${name || 'Student'} profile`}
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`bg-gradient-to-br ${preset.bg} text-white flex items-center justify-center shrink-0 select-none ${textClassName} ${className}`}
    >
      {initials}
    </div>
  );
};

interface ProfilePhotoModalProps {
  open: boolean;
  name: string;
  avatarId: string;
  photoUrl?: string;
  onSelectPhoto: (nextPhotoUrl: string | undefined) => void;
  onClose: () => void;
}

/**
 * iOS Liquid Glass Profile Photo Picker Modal:
 * Supports Gallery, Live Camera (with native phone camera fallback), Drive / Files, and Remove.
 */
export const ProfilePhotoModal: React.FC<ProfilePhotoModalProps> = ({
  open,
  name,
  avatarId,
  photoUrl,
  onSelectPhoto,
  onClose,
}) => {
  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const driveInputRef = useRef<HTMLInputElement>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement>(null);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    if (!open) {
      stopCameraStream();
      setCameraActive(false);
      setErrorMsg(null);
    }
    return () => {
      stopCameraStream();
    };
  }, [open]);

  useEffect(() => {
    if (!open || !cameraActive) {
      stopCameraStream();
      return;
    }

    let cancelled = false;

    const startStream = async () => {
      setErrorMsg(null);
      stopCameraStream();
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraActive(false);
        setErrorMsg('Live webcam preview is unavailable here. Tap "Phone Camera" below.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode,
            width: { ideal: 640 },
            height: { ideal: 640 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch {
        if (!cancelled) {
          setCameraActive(false);
          setErrorMsg(
            'Camera access was blocked or unavailable. Allow camera access or use "Phone Camera".'
          );
        }
      }
    };

    startStream();

    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [open, cameraActive, facingMode]);

  if (!open) return null;

  const handleFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setBusy(true);
    setErrorMsg(null);
    try {
      const dataUrl = await compressImageFileToAvatarDataUrl(file, 320);
      stopCameraStream();
      setCameraActive(false);
      onSelectPhoto(dataUrl);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not process image.');
    } finally {
      setBusy(false);
    }
  };

  const handleCapturePhoto = () => {
    if (!videoRef.current) return;
    setErrorMsg(null);
    try {
      const dataUrl = captureVideoFrameToAvatarDataUrl(
        videoRef.current,
        facingMode === 'user',
        320
      );
      stopCameraStream();
      setCameraActive(false);
      onSelectPhoto(dataUrl);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not capture photo.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/35 backdrop-blur-md p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-photo-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-md rounded-t-[32px] sm:rounded-[32px] liquid-glass-modal p-5 sm:p-6 pb-safe space-y-5 relative">
        <div className="flex items-center justify-between">
          <div>
            <h2 id="profile-photo-title" className="text-lg font-bold text-slate-900">
              {photoUrl ? 'Edit Profile Photo' : 'Add Profile Photo'}
            </h2>
            <p className="text-xs text-slate-600">
              Choose from gallery, take a photo, or pick from Drive
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo picker"
            className="min-h-[40px] min-w-[40px] rounded-full liquid-glass-pill flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-white/85"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Hidden File Inputs for Gallery, Native Camera, and Drive / Files */}
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFilePicked}
        />
        <input
          ref={nativeCameraInputRef}
          type="file"
          accept="image/*"
          capture="user"
          className="hidden"
          onChange={handleFilePicked}
        />
        {/* Omitting capture and keeping generic file acceptance exposes Google Drive / Files provider on mobile */}
        <input
          ref={driveInputRef}
          type="file"
          className="hidden"
          onChange={handleFilePicked}
        />

        {cameraActive ? (
          <div className="space-y-4">
            <div className="relative mx-auto w-56 h-56 rounded-full overflow-hidden border-4 border-white/90 shadow-xl bg-slate-900">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${
                  facingMode === 'user' ? '-scale-x-100' : ''
                }`}
              />
            </div>

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() =>
                  setFacingMode((m) => (m === 'user' ? 'environment' : 'user'))
                }
                aria-label="Switch camera"
                className="min-h-[46px] px-4 rounded-2xl liquid-glass-pill text-xs font-bold text-slate-700 hover:bg-white/85 inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-4 h-4" />
                Flip
              </button>
              <button
                type="button"
                onClick={handleCapturePhoto}
                className="min-h-[46px] px-6 rounded-2xl bg-gradient-to-r from-[#6D28D9] to-[#8B5CF6] text-white text-sm font-bold shadow-md inline-flex items-center gap-2 hover:brightness-105"
              >
                <Camera className="w-4 h-4" />
                Capture Photo
              </button>
              <button
                type="button"
                onClick={() => {
                  stopCameraStream();
                  setCameraActive(false);
                }}
                className="min-h-[46px] px-4 rounded-2xl liquid-glass-pill text-xs font-semibold text-slate-600 hover:bg-white/85"
              >
                Back
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Current Avatar Preview */}
            <div className="flex justify-center py-1">
              <ProfileAvatar
                name={name}
                avatarId={avatarId}
                photoUrl={photoUrl}
                className="w-24 h-24 rounded-full border-4 border-white/90 shadow-lg"
                textClassName="text-2xl font-bold"
              />
            </div>

            {errorMsg && (
              <p
                role="alert"
                className="text-xs font-semibold text-rose-600 text-center bg-rose-500/10 border border-rose-200/80 rounded-2xl px-3 py-2"
              >
                {errorMsg}
              </p>
            )}

            {/* Source Buttons: Gallery, Camera, Drive / Files */}
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => galleryInputRef.current?.click()}
                className="min-h-[82px] rounded-2xl liquid-glass-subtle hover:bg-white/85 p-3 flex flex-col items-center justify-center gap-2 text-slate-800 transition-all"
              >
                <div className="w-10 h-10 rounded-xl bg-violet-500/15 text-violet-700 flex items-center justify-center">
                  <Images className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold">Gallery</span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => setCameraActive(true)}
                className="min-h-[82px] rounded-2xl liquid-glass-subtle hover:bg-white/85 p-3 flex flex-col items-center justify-center gap-2 text-slate-800 transition-all"
              >
                <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-700 flex items-center justify-center">
                  <Camera className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold">Camera</span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => driveInputRef.current?.click()}
                className="min-h-[82px] rounded-2xl liquid-glass-subtle hover:bg-white/85 p-3 flex flex-col items-center justify-center gap-2 text-slate-800 transition-all"
              >
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-700 flex items-center justify-center">
                  <HardDrive className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold">Drive / Files</span>
              </button>
            </div>

            {/* Secondary Native Phone Camera Fallback + Remove Photo */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={() => nativeCameraInputRef.current?.click()}
                className="min-h-[40px] px-3.5 rounded-xl liquid-glass-pill text-xs font-semibold text-slate-700 hover:bg-white/85 inline-flex items-center gap-1.5"
              >
                <Camera className="w-3.5 h-3.5 text-slate-500" />
                Phone Camera App
              </button>

              {photoUrl && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    onSelectPhoto(undefined);
                    onClose();
                  }}
                  className="min-h-[40px] px-3.5 rounded-xl bg-rose-500/10 border border-rose-200/80 text-xs font-bold text-rose-600 hover:bg-rose-500/20 inline-flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove Photo
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
