'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Camera, Keyboard, Loader2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface BarcodeScannerProps {
  open: boolean;
  onClose: () => void;
  onScan: (barcode: string) => void;
  isLoading?: boolean;
}

export function BarcodeScanner({ open, onClose, onScan, isLoading }: BarcodeScannerProps) {
  const [mode, setMode] = useState<'camera' | 'manual'>('camera');
  const [manualBarcode, setManualBarcode] = useState('');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const scannerRef = useRef<any>(null);
  const startPromiseRef = useRef<Promise<boolean> | null>(null);
  const onScanRef = useRef(onScan);

  // Keep onScan ref current without causing effect reruns
  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  const cleanupScanner = useCallback(async () => {
    // Wait for any in-progress start() to finish before stopping
    if (startPromiseRef.current) {
      const started = await startPromiseRef.current;
      startPromiseRef.current = null;
      if (started && scannerRef.current) {
        try {
          await scannerRef.current.stop();
        } catch {
          // Ignore stop errors
        }
      }
    }
    if (scannerRef.current) {
      try {
        scannerRef.current.clear();
      } catch {
        // Ignore clear errors
      }
      scannerRef.current = null;
    }
    setIsCameraReady(false);
  }, []);

  useEffect(() => {
    if (!open) {
      cleanupScanner();
      setManualBarcode('');
      setCameraError(null);
      setMode('camera');
      return;
    }

    if (mode !== 'camera') return;

    let cancelled = false;

    const init = async () => {
      // Dynamic import to avoid SSR window/document errors
      const { Html5Qrcode } = await import('html5-qrcode');
      if (cancelled) return;

      // Wait for Dialog Portal to mount the DOM element.
      // Use polling since MutationObserver can miss portal mounts.
      let attempts = 0;
      while (!document.getElementById('barcode-reader') && attempts < 30) {
        await new Promise(r => setTimeout(r, 100));
        attempts++;
        if (cancelled) return;
      }

      const container = document.getElementById('barcode-reader');
      if (!container || cancelled) {
        if (!cancelled) setCameraError('Scanner container failed to mount. Please try again.');
        return;
      }

      // Clean up any previous scanner instance attached to this element
      if (scannerRef.current) {
        try { await scannerRef.current.stop(); } catch {}
        try { scannerRef.current.clear(); } catch {}
        scannerRef.current = null;
      }

      const scanner = new Html5Qrcode('barcode-reader');
      scannerRef.current = scanner;

      const scanConfig = {
        fps: 10,
        qrbox: { width: 250, height: 150 },
      };

      const onSuccess = (decodedText: string) => {
        if (!cancelled) {
          onScanRef.current(decodedText);
        }
      };

      // No-op for per-frame "no code found" — this fires every frame
      const onFailure = () => {};

      // Try starting the camera: environment first, then user, then first available device
      startPromiseRef.current = (async (): Promise<boolean> => {
        // Attempt 1: Back camera (works on mobile)
        try {
          await scanner.start({ facingMode: 'environment' }, scanConfig, onSuccess, onFailure);
          return true;
        } catch {
          // facingMode: environment failed — probably desktop or no rear camera
        }

        if (cancelled) return false;

        // Attempt 2: Front camera / any user-facing camera
        try {
          await scanner.start({ facingMode: 'user' }, scanConfig, onSuccess, onFailure);
          return true;
        } catch {
          // facingMode: user also failed
        }

        if (cancelled) return false;

        // Attempt 3: Enumerate cameras and use the first one by device ID
        try {
          const cameras = await Html5Qrcode.getCameras();
          if (cameras && cameras.length > 0) {
            // Add a small delay to let the camera hardware release from getCameras()
            await new Promise(r => setTimeout(r, 500));
            if (cancelled) return false;
            await scanner.start(cameras[0].id, scanConfig, onSuccess, onFailure);
            return true;
          }
        } catch {
          // getCameras or start with device ID failed
        }

        return false;
      })();

      const started = await startPromiseRef.current;

      if (cancelled) return;

      if (started) {
        setIsCameraReady(true);
        setCameraError(null);
      } else {
        setCameraError(
          'Could not access camera. Make sure you have granted camera permissions and are on HTTPS or localhost.'
        );
      }
    };

    init();

    return () => {
      cancelled = true;
      cleanupScanner();
    };
  }, [open, mode, cleanupScanner]);

  const handleManualSubmit = () => {
    const trimmed = manualBarcode.trim();
    if (trimmed) {
      onScan(trimmed);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleManualSubmit();
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen) onClose(); }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {mode === 'camera' ? (
              <Camera className="h-5 w-5" />
            ) : (
              <Keyboard className="h-5 w-5" />
            )}
            {mode === 'camera' ? 'Scan Barcode' : 'Enter Barcode'}
          </DialogTitle>
          <DialogDescription>
            {mode === 'camera'
              ? 'Point your camera at a product barcode to scan it.'
              : 'Type or paste the barcode number from the product packaging.'}
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Looking up product...</p>
          </div>
        ) : (
          <>
            {mode === 'camera' && (
              <div className="space-y-3">
                {cameraError ? (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{cameraError}</AlertDescription>
                  </Alert>
                ) : (
                  <div className="relative w-full rounded-md overflow-hidden border bg-black" style={{ minHeight: 280 }}>
                    <div id="barcode-reader" style={{ width: '100%' }} />
                    {!isCameraReady && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-muted">
                        <Loader2 className="h-6 w-6 animate-spin mb-2 text-muted-foreground" />
                        <p className="text-sm text-muted-foreground">Starting camera...</p>
                      </div>
                    )}
                  </div>
                )}
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={async () => {
                    await cleanupScanner();
                    setCameraError(null);
                    setMode('manual');
                  }}
                >
                  <Keyboard className="mr-2 h-4 w-4" />
                  Enter Barcode Manually
                </Button>
              </div>
            )}

            {mode === 'manual' && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <Input
                    placeholder="e.g., 3017620422003"
                    value={manualBarcode}
                    onChange={(e) => setManualBarcode(e.target.value)}
                    onKeyDown={handleKeyDown}
                    autoFocus
                  />
                  <Button
                    onClick={handleManualSubmit}
                    disabled={!manualBarcode.trim()}
                  >
                    Look Up
                  </Button>
                </div>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    setCameraError(null);
                    setMode('camera');
                  }}
                >
                  <Camera className="mr-2 h-4 w-4" />
                  Use Camera Instead
                </Button>
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
