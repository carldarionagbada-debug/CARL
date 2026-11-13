'use client';

import React, {useState} from 'react';
import {Download, Share, Smartphone, X} from 'lucide-react';
import {useOnlineStatus, usePWAInstall} from '@/hooks/use-pwa-install';

interface PWAInstallButtonProps {
  compact?: boolean;
  onAction?: () => void;
}

export function PWAInstallButton({
  compact = false,
  onAction,
}: PWAInstallButtonProps) {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      onAction?.();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          compact
            ? 'inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-[#F4F4F5] dark:bg-[#18181B] text-[11px] font-semibold text-[#111111] dark:text-[#F4F4F5] hover:bg-[#E4E4E7] dark:hover:bg-[#27272A] transition-colors whitespace-nowrap shrink-0'
            : 'w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-[#F4F4F5] dark:bg-[#18181B] text-xs font-semibold text-[#111111] dark:text-[#F4F4F5] hover:bg-[#E4E4E7] dark:hover:bg-[#27272A] transition-colors whitespace-nowrap'
        }
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{compact ? 'Install' : 'Install App on Phone'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={() => setShowGuide(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
          />
          <div className="relative z-10 w-full max-w-sm max-h-[90dvh] overflow-y-auto rounded-xl bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#111111] dark:bg-white text-white dark:text-[#09090B] flex items-center justify-center">
                  <Smartphone className="w-4 h-4" />
                </div>
                <h3 className="text-base font-semibold text-[#111111] dark:text-[#F4F4F5]">
                  Install Nexus on Phone
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="p-1.5 rounded-lg text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-xs text-[#71717A] dark:text-[#A1A1AA] leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="font-mono font-semibold text-[#111111] dark:text-white">
                    1.
                  </span>
                  <span>
                    Open this page in <strong className="text-[#111111] dark:text-white">Safari</strong> on your iPhone or iPad.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono font-semibold text-[#111111] dark:text-white">
                    2.
                  </span>
                  <span className="inline-flex flex-wrap items-center gap-1">
                    Tap the <Share className="w-3.5 h-3.5 inline text-[#111111] dark:text-white" /> <strong className="text-[#111111] dark:text-white">Share</strong> button in Safari&apos;s toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono font-semibold text-[#111111] dark:text-white">
                    3.
                  </span>
                  <span>
                    Scroll down and tap <strong className="text-[#111111] dark:text-white">Add to Home Screen</strong>, then tap <strong className="text-[#111111] dark:text-white">Add</strong>.
                  </span>
                </li>
              </ol>
            ) : (
              <div className="space-y-3 text-xs text-[#71717A] dark:text-[#A1A1AA] leading-relaxed">
                <p>
                  To install on <strong className="text-[#111111] dark:text-white">Android (Chrome)</strong>:
                </p>
                <ol className="space-y-1.5 pl-4 list-decimal">
                  <li>Open the app link directly in Chrome (not inside an embedded preview frame).</li>
                  <li>Tap the browser menu (<strong className="text-[#111111] dark:text-white">⋮</strong>) in the top right.</li>
                  <li>Tap <strong className="text-[#111111] dark:text-white">Install app</strong> or <strong className="text-[#111111] dark:text-white">Add to Home screen</strong>.</li>
                </ol>
                <p className="pt-1 border-t border-[#E4E4E7] dark:border-[#27272A]">
                  On <strong className="text-[#111111] dark:text-white">iPhone (Safari)</strong>: tap <strong className="text-[#111111] dark:text-white">Share</strong> → <strong className="text-[#111111] dark:text-white">Add to Home Screen</strong>.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setShowGuide(false);
                onAction?.();
              }}
              className="w-full py-2.5 rounded-lg text-xs font-semibold bg-[#111111] text-white dark:bg-white dark:text-[#09090B] hover:opacity-90 transition-opacity"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-[#111111] text-white dark:bg-white dark:text-[#09090B] border border-[#27272A] px-3.5 py-1.5 text-xs font-medium shadow-lg whitespace-nowrap">
      <span className="h-2 w-2 rounded-full bg-current animate-pulse" />
      Offline Mode — Cached wallet data active
    </div>
  );
}
