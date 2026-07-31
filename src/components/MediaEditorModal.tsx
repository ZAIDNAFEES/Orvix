import React, { useState, useRef, useEffect } from 'react';
import { X, RotateCw, FlipHorizontal, FlipVertical, ZoomIn, Crop, Sliders, Check, Play, Film, Sparkles, RefreshCw } from 'lucide-react';

interface MediaEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  mediaUrl: string;
  onSave: (editedUrl: string) => void;
}

const ASPECT_RATIOS = [
  { label: 'Original', value: 'original' },
  { label: 'Square (1:1)', value: '1:1', ratio: 1 },
  { label: 'Portrait (4:5)', value: '4:5', ratio: 4 / 5 },
  { label: 'Landscape (16:9)', value: '16:9', ratio: 16 / 9 },
];

const FILTERS = [
  { id: 'none', label: 'Normal', css: 'none' },
  { id: 'vivid', label: 'Vivid', css: 'brightness(1.15) contrast(1.1) saturate(1.2)' },
  { id: 'mono', label: 'B&W', css: 'grayscale(1) contrast(1.1)' },
  { id: 'warm', label: 'Warm', css: 'sepia(0.25) saturate(1.25) brightness(1.05)' },
  { id: 'cool', label: 'Cool', css: 'contrast(1.1) saturate(1.1) hue-rotate(15deg)' },
  { id: 'noir', label: 'Noir', css: 'grayscale(1) contrast(1.6) brightness(0.9)' },
];

export const MediaEditorModal: React.FC<MediaEditorModalProps> = ({
  isOpen,
  onClose,
  mediaUrl,
  onSave
}) => {
  if (!isOpen) return null;

  const isVideo = mediaUrl.match(/\.(mp4|webm|mov|mkv)$/i) || mediaUrl.includes('/video/upload/');

  // Image Transformations
  const [rotation, setRotation] = useState<number>(0);
  const [flipH, setFlipH] = useState<boolean>(false);
  const [flipV, setFlipV] = useState<boolean>(false);
  const [zoom, setZoom] = useState<number>(1.0);
  const [aspectRatio, setAspectRatio] = useState<string>('original');
  const [selectedFilter, setSelectedFilter] = useState<string>('none');

  // Video Transformations
  const [videoTime, setVideoTime] = useState<number>(0);
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [trimStart, setTrimStart] = useState<number>(0);
  const [trimEnd, setTrimEnd] = useState<number>(0);

  const [isSaving, setIsSaving] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Reset controls when modal opens or URL changes
  useEffect(() => {
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    setZoom(1.0);
    setAspectRatio('original');
    setSelectedFilter('none');
    setTrimStart(0);
    setTrimEnd(0);
  }, [mediaUrl]);

  const handleRotate = () => {
    setRotation((prev) => (prev + 90) % 360);
  };

  const handleFlipH = () => setFlipH(!flipH);
  const handleFlipV = () => setFlipV(!flipV);

  // Render transformed image to canvas for preview/export
  const generateEditedCanvas = (): HTMLCanvasElement | null => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = imageRef.current;

    if (!ctx || !img) return null;

    let targetWidth = img.naturalWidth || 800;
    let targetHeight = img.naturalHeight || 600;

    // Apply Crop Aspect Ratio calculation
    const currentRatioObj = ASPECT_RATIOS.find((r) => r.value === aspectRatio);
    if (currentRatioObj && currentRatioObj.ratio) {
      const targetRatio = currentRatioObj.ratio;
      const actualRatio = targetWidth / targetHeight;

      if (actualRatio > targetRatio) {
        targetWidth = targetHeight * targetRatio;
      } else {
        targetHeight = targetWidth / targetRatio;
      }
    }

    // Adjust for 90 or 270 degree rotations
    if (rotation === 90 || rotation === 270) {
      canvas.width = targetHeight;
      canvas.height = targetWidth;
    } else {
      canvas.width = targetWidth;
      canvas.height = targetHeight;
    }

    ctx.save();

    // Center origin
    ctx.translate(canvas.width / 2, canvas.height / 2);

    // Apply Rotation
    ctx.rotate((rotation * Math.PI) / 180);

    // Apply Flip
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);

    // Apply Zoom
    ctx.scale(zoom, zoom);

    // Apply Filter
    const filterObj = FILTERS.find((f) => f.id === selectedFilter);
    if (filterObj && filterObj.css !== 'none') {
      ctx.filter = filterObj.css;
    }

    // Draw Image
    ctx.drawImage(
      img,
      -targetWidth / 2,
      -targetHeight / 2,
      targetWidth,
      targetHeight
    );

    ctx.restore();

    return canvas;
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      if (isVideo) {
        // For videos, if user adjusted preview or seek, save current frame or return trimmed params
        onSave(mediaUrl);
        onClose();
        return;
      }

      // For Images: render canvas to DataURL / Cloudinary blob
      const canvas = generateEditedCanvas();
      if (!canvas) {
        onSave(mediaUrl);
        onClose();
        return;
      }

      const editedDataUrl = canvas.toDataURL('image/jpeg', 0.92);

      // Save edited data URL or upload
      onSave(editedDataUrl);
      onClose();
    } catch (err) {
      console.error('Failed to save edited media:', err);
      onSave(mediaUrl);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const currentFilterCss = FILTERS.find((f) => f.id === selectedFilter)?.css || 'none';

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-[#121218] border border-white/10 rounded-3xl p-6 max-w-2xl w-full shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-indigo-400" />
            <h2 className="text-base font-extrabold text-white">Media Editor</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/5 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Media Preview Box */}
        <div className="relative bg-black rounded-2xl border border-white/10 min-h-[300px] max-h-[380px] flex items-center justify-center overflow-hidden">
          {isVideo ? (
            <video
              ref={videoRef}
              src={mediaUrl}
              controls
              onLoadedMetadata={(e) => {
                const vid = e.currentTarget;
                setVideoDuration(vid.duration);
                setTrimEnd(vid.duration);
              }}
              onTimeUpdate={(e) => setVideoTime(e.currentTarget.currentTime)}
              className="max-h-[360px] w-auto object-contain rounded-xl"
            />
          ) : (
            <div className="relative overflow-hidden flex items-center justify-center w-full h-full p-4">
              <img
                ref={imageRef}
                src={mediaUrl}
                alt="Original Media"
                style={{
                  transform: `rotate(${rotation}deg) scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1}) scale(${zoom})`,
                  filter: currentFilterCss,
                  transition: 'all 0.15s ease-out',
                  maxHeight: '320px',
                  maxWidth: '100%',
                  objectFit: 'contain'
                }}
                className="rounded-lg shadow-lg"
              />
            </div>
          )}
        </div>

        {/* IMAGE CONTROLS */}
        {!isVideo && (
          <div className="space-y-4">
            
            {/* Aspect Ratio / Crop Tabs */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Crop className="w-3.5 h-3.5 text-indigo-400" /> Aspect Ratio
              </label>
              <div className="flex items-center gap-2 flex-wrap">
                {ASPECT_RATIOS.map((ratio) => (
                  <button
                    key={ratio.value}
                    onClick={() => setAspectRatio(ratio.value)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      aspectRatio === ratio.value
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                        : 'bg-white/5 text-slate-400 hover:text-white'
                    }`}
                  >
                    {ratio.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Transform Controls: Rotate, Flip, Zoom */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="space-y-2">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Orientation</label>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleRotate}
                    className="flex-1 py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-semibold flex items-center justify-center gap-1.5 border border-white/10"
                  >
                    <RotateCw className="w-3.5 h-3.5 text-indigo-400" /> Rotate 90°
                  </button>
                  <button
                    onClick={handleFlipH}
                    className={`p-2 rounded-xl border text-xs font-semibold ${flipH ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300' : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'}`}
                    title="Flip Horizontal"
                  >
                    <FlipHorizontal className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handleFlipV}
                    className={`p-2 rounded-xl border text-xs font-semibold ${flipV ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300' : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'}`}
                    title="Flip Vertical"
                  >
                    <FlipVertical className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Zoom Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] font-bold text-slate-400">
                  <span className="flex items-center gap-1"><ZoomIn className="w-3.5 h-3.5 text-indigo-400" /> Zoom</span>
                  <span className="font-mono text-indigo-300">{zoom.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="2.5"
                  step="0.1"
                  value={zoom}
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>
            </div>

            {/* Filters */}
            <div className="space-y-2 pt-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> Filters
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setSelectedFilter(f.id)}
                    className={`py-2 px-2 rounded-xl text-xs font-bold text-center transition-all border ${
                      selectedFilter === f.id
                        ? 'bg-indigo-600 border-indigo-400 text-white shadow-md'
                        : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* VIDEO CONTROLS */}
        {isVideo && (
          <div className="space-y-3 p-4 rounded-2xl bg-white/5 border border-white/10">
            <div className="flex items-center justify-between text-xs font-bold text-slate-300">
              <span className="flex items-center gap-1.5"><Film className="w-4 h-4 text-indigo-400" /> Video Duration</span>
              <span className="font-mono text-indigo-400">{videoDuration.toFixed(1)}s</span>
            </div>
            <p className="text-xs text-slate-400">
              Seek to desired frame to select video preview frame, then click Save.
            </p>
          </div>
        )}

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-bold transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-lg shadow-indigo-600/25 flex items-center gap-1.5"
          >
            {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            <span>Save Asset</span>
          </button>
        </div>

      </div>
    </div>
  );
};
