// Kartu unggah foto barang yang mendukung pemilihan berkas galeri dan pengambilan foto langsung dari kamera.
"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";

interface PhotoCaptureCardProps {
  title: string;
  icon: string;
  value: string | null;
  onChange: (dataUrl: string | null) => void;
  whiteBackground?: boolean;
}

export default function PhotoCaptureCard({
  title,
  icon,
  value,
  onChange,
  whiteBackground = false,
}: PhotoCaptureCardProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [cameraReady, setCameraReady] = useState(false);

  const stopStream = () => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setCameraReady(false);
  };

  useEffect(() => {
    if (!cameraOpen) {
      stopStream();
      return;
    }

    let cancelled = false;
    setCameraError("");
    setCameraReady(false);

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setCameraError(
        "Browser ini tidak mendukung akses kamera langsung. Gunakan tombol Pilih Foto."
      );
      return;
    }

    navigator.mediaDevices
      .getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      })
      .then((stream) => {
        if (cancelled) {
          for (const track of stream.getTracks()) track.stop();
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCameraError(
            "Izin kamera ditolak atau kamera tidak tersedia. Pastikan izin kamera aktif di browser Anda."
          );
        }
      });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCameraOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      cancelled = true;
      window.removeEventListener("keydown", onKeyDown);
      stopStream();
    };
  }, [cameraOpen]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onChange(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleCapture = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.videoWidth === 0) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    onChange(dataUrl);
    setCameraOpen(false);
  };

  return (
    <>
      <div className="border border-outline-variant rounded-xl p-md bg-surface-container-low flex flex-col gap-md">
        <div className="flex items-center justify-between gap-2">
          <span className="font-label text-label-lg text-on-surface">
            {title}
          </span>
          {value && (
            <button
              type="button"
              onClick={() => onChange(null)}
              aria-label={`Hapus ${title}`}
              className="text-xs font-medium text-[#C62828] hover:underline shrink-0"
            >
              Hapus
            </button>
          )}
        </div>

        <div
          className={`relative w-full h-36 rounded-lg border border-dashed border-outline overflow-hidden flex flex-col items-center justify-center gap-xs text-on-surface-variant ${
            whiteBackground
              ? "bg-surface-container-lowest"
              : "bg-surface-container"
          }`}
        >
          {value ? (
            <img
              src={value}
              alt={title}
              className="w-full h-full object-cover"
            />
          ) : (
            <>
              <span className="material-symbols-outlined text-headline-lg text-primary">
                {icon}
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                Belum ada foto diunggah
              </span>
            </>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="sr-only"
          aria-hidden="true"
          tabIndex={-1}
        />

        <div className="grid grid-cols-2 gap-sm">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 py-1.5 px-sm rounded-md border border-outline bg-surface-container-lowest text-on-surface hover:bg-surface-container font-label text-label-md transition-colors"
          >
            <span
              className="material-symbols-outlined text-[16px]"
              aria-hidden="true"
            >
              upload
            </span>
            <span>Pilih Foto</span>
          </button>
          <button
            type="button"
            onClick={() => setCameraOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 py-1.5 px-sm rounded-md border border-primary bg-surface-container-lowest text-primary hover:bg-primary-container font-label text-label-md transition-colors"
          >
            <span
              className="material-symbols-outlined text-[16px]"
              aria-hidden="true"
            >
              photo_camera
            </span>
            <span>Kamera</span>
          </button>
        </div>
      </div>

      {cameraOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Ambil ${title}`}
          onClick={() => setCameraOpen(false)}
          className="fixed inset-0 z-50 bg-on-surface/55 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="surface-card bg-surface-container-lowest border border-outline-variant rounded-2xl max-w-lg w-full p-5 sm:p-xl flex flex-col gap-md"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-headline text-headline-md text-on-surface">
                {title}
              </h3>
              <button
                type="button"
                onClick={() => setCameraOpen(false)}
                aria-label="Tutup kamera"
                className="w-9 h-9 rounded-md bg-surface-container text-on-surface hover:bg-surface-container-high flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-title-md">
                  close
                </span>
              </button>
            </div>

            <div className="relative w-full aspect-[4/3] rounded-lg overflow-hidden bg-[#1C1917] flex items-center justify-center">
              {cameraError ? (
                <div className="p-6 text-center flex flex-col items-center gap-sm">
                  <span className="material-symbols-outlined text-[36px] text-[#F9B826]">
                    videocam_off
                  </span>
                  <p className="text-sm text-white/90 max-w-xs">{cameraError}</p>
                </div>
              ) : (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    onLoadedMetadata={() => setCameraReady(true)}
                    className="w-full h-full object-cover"
                  />
                  {!cameraReady && (
                    <span className="absolute text-sm text-white/80">
                      Menyiapkan kamera...
                    </span>
                  )}
                </>
              )}
            </div>

            <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

            <div className="flex items-center justify-end gap-sm pt-xs">
              <button
                type="button"
                onClick={() => setCameraOpen(false)}
                className="px-lg py-2 rounded-md border border-outline bg-surface-container-lowest text-on-surface hover:bg-surface-container font-label text-label-md transition-colors"
              >
                Batal
              </button>
              {cameraError ? (
                <button
                  type="button"
                  onClick={() => {
                    setCameraOpen(false);
                    fileInputRef.current?.click();
                  }}
                  className="btn-primary-craft inline-flex items-center gap-1.5 px-lg py-2 rounded-md bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    upload
                  </span>
                  <span>Pilih dari Galeri</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!cameraReady}
                  onClick={handleCapture}
                  className="btn-primary-craft inline-flex items-center gap-1.5 px-lg py-2 rounded-md bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed font-label text-label-md"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    photo_camera
                  </span>
                  <span>Ambil Foto</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
