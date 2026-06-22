import { useState, useEffect, useRef, useMemo, DragEvent } from 'react';
import { 
  Play, 
  Pause, 
  Download, 
  RefreshCw, 
  Sparkles, 
  Upload, 
  Image as ImageIcon, 
  Type, 
  Settings, 
  Grid, 
  Sliders, 
  Check, 
  RotateCcw, 
  ChevronLeft, 
  ChevronRight, 
  HelpCircle, 
  Info,
  Layers,
  Flame,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GIFEncoder, quantize, applyPalette } from 'gifenc';

import { 
  BackgroundType, 
  GeneratorMode, 
  FontPreset, 
  AspectRatio, 
  AnimationEffect, 
  GeneratorSettings, 
  ASPECT_RATIOS, 
  INSTANT_GRADIENTS, 
  FONT_PRESETS 
} from './types';
import { formatValue, generateSequence, drawFrame } from './utils';

const DEFAULT_SETTINGS: GeneratorSettings = {
  counter: {
    start: 0,
    end: 10,
    step: 1,
    frameCount: 11,
    mode: 'incremental',
    prefix: '',
    suffix: '',
    padZeros: true,
    padLength: 2,
  },
  bgType: 'gradient',
  bgColor: '#1e1b4b', // Deep indigo
  gradient: {
    type: 'linear',
    startColor: '#ec008c',
    endColor: '#fc6767',
    angle: 135,
  },
  image: {
    dataUrl: null,
    opacity: 0.8,
    blur: 0,
    fit: 'cover',
  },
  font: {
    family: 'Space Grotesk',
    size: 25, // relative to canvas width
    color: '#ffffff',
    weight: 'bold',
    italic: false,
    outlineColor: '#000000',
    outlineWidth: 0,
    glowColor: '#ec008c',
    glowBlur: 0,
    shadowColor: 'rgba(0,0,0,0.5)',
    shadowBlur: 10,
    shadowOffsetX: 4,
    shadowOffsetY: 4,
  },
  aspectRatio: '1:1',
  baseWidth: 500,
  delay: 200, // delay per frame in ms (5 fps)
  effect: 'none',
  effectIntensity: 0.5,
};

export default function App() {
  // --- STATE ---
  const [settings, setSettings] = useState<GeneratorSettings>(DEFAULT_SETTINGS);
  const [currentFrame, setCurrentFrame] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  
  // Image cache element
  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Export progress states
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportType, setExportType] = useState<'gif' | 'video' | null>(null);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [exportedUrl, setExportedUrl] = useState<string | null>(null);

  // Active side panel tab
  const [activeTab, setActiveTab] = useState<'values' | 'style' | 'bg' | 'motion'>('values');

  // Stable sequence storage to prevent flickering on style adjustments
  const sequence = useMemo(() => {
    return generateSequence(settings.counter);
  }, [
    settings.counter.start, 
    settings.counter.end, 
    settings.counter.mode, 
    settings.counter.frameCount
  ]);

  // Ensure currentFrame resets or stays in bounds if sequence length changes
  useEffect(() => {
    if (currentFrame >= sequence.length) {
      setCurrentFrame(0);
    }
  }, [sequence.length, currentFrame]);

  // --- REFS ---
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const playerTimerRef = useRef<number | null>(null);

  // --- PRE-LOAD BACKGROUND IMAGE ---
  useEffect(() => {
    if (!settings.image.dataUrl) {
      setBgImage(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      setBgImage(img);
    };
    img.src = settings.image.dataUrl;
  }, [settings.image.dataUrl]);

  // --- DRAW LIVE PREVIEW ---
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Calculate dimensions based on aspect ratio
    const width = settings.baseWidth;
    const ratioData = ASPECT_RATIOS[settings.aspectRatio];
    const height = Math.round(width / ratioData.ratio);

    // Apply dimensions to canvas
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    drawFrame(ctx, width, height, currentFrame, sequence.length, settings, sequence, bgImage);
  }, [settings, currentFrame, sequence, bgImage]);

  // --- LOOP PLAYBACK ANIMATION ---
  useEffect(() => {
    if (playerTimerRef.current) {
      clearInterval(playerTimerRef.current);
    }

    if (isPlaying && sequence.length > 1) {
      playerTimerRef.current = window.setInterval(() => {
        setCurrentFrame((prev) => (prev + 1) % sequence.length);
      }, settings.delay);
    }

    return () => {
      if (playerTimerRef.current) {
        clearInterval(playerTimerRef.current);
      }
    };
  }, [isPlaying, sequence.length, settings.delay]);

  // --- PRESET STYLES INSTANT APPLIER ---
  const applyPreset = (presetName: string) => {
    let preset: Partial<GeneratorSettings> = {};
    if (presetName === 'cyber') {
      preset = {
        bgType: 'gradient',
        bgColor: '#020617',
        gradient: {
          type: 'linear',
          startColor: '#2e0854',
          endColor: '#0c0214',
          angle: 180,
        },
        font: {
          family: 'VT323',
          size: 38,
          color: '#f97316',
          weight: 'normal',
          italic: false,
          outlineColor: '#000000',
          outlineWidth: 0.5,
          glowColor: '#ea580c',
          glowBlur: 15,
          shadowColor: '#000000',
          shadowBlur: 5,
          shadowOffsetX: 2,
          shadowOffsetY: 2,
        },
        effect: 'pulse',
        effectIntensity: 0.7,
      };
    } else if (presetName === 'neon') {
      preset = {
        bgType: 'solid',
        bgColor: '#000000',
        font: {
          family: 'Orbitron',
          size: 26,
          color: '#22c55e',
          weight: 'bold',
          italic: false,
          outlineColor: '#052e16',
          outlineWidth: 0.8,
          glowColor: '#16a34a',
          glowBlur: 20,
          shadowColor: 'transparent',
          shadowBlur: 0,
          shadowOffsetX: 0,
          shadowOffsetY: 0,
        },
        effect: 'blur-in',
        effectIntensity: 0.4,
      };
    } else if (presetName === 'classy') {
      preset = {
        bgType: 'gradient',
        gradient: {
          type: 'radial',
          startColor: '#172554',
          endColor: '#020617',
          angle: 0,
        },
        font: {
          family: 'Playfair Display',
          size: 23,
          color: '#fbbf24',
          weight: 'bolder',
          italic: true,
          outlineColor: '#000000',
          outlineWidth: 0,
          glowColor: '#fbbf24',
          glowBlur: 2,
          shadowColor: 'rgba(0,0,0,0.8)',
          shadowBlur: 15,
          shadowOffsetX: 3,
          shadowOffsetY: 3,
        },
        effect: 'rotate',
        effectIntensity: 0.5,
      };
    } else if (presetName === 'minimalist') {
      preset = {
        bgType: 'transparent',
        font: {
          family: 'Space Grotesk',
          size: 28,
          color: '#ffffff',
          weight: 'bold',
          italic: false,
          outlineColor: '#1e293b',
          outlineWidth: 0,
          glowColor: 'transparent',
          glowBlur: 0,
          shadowColor: 'rgba(0,0,0,0.35)',
          shadowBlur: 8,
          shadowOffsetX: 2,
          shadowOffsetY: 2,
        },
        effect: 'none',
        effectIntensity: 0,
      };
    }

    setSettings((prev) => ({
      ...prev,
      ...preset,
      font: {
        ...prev.font,
        ...preset.font,
      },
      gradient: preset.gradient ? { ...prev.gradient, ...preset.gradient } : prev.gradient,
    }));
  };

  // --- ACTIONS ---
  const handleRandomGradient = () => {
    const randomIndex = Math.floor(Math.random() * INSTANT_GRADIENTS.length);
    const [startColor, endColor] = INSTANT_GRADIENTS[randomIndex];
    const angle = Math.floor(Math.random() * 8) * 45; // Pick 0, 45, 90, 135, ...
    
    setSettings((prev) => ({
      ...prev,
      bgType: 'gradient',
      gradient: {
        ...prev.gradient,
        startColor,
        endColor,
        angle,
      },
      // Change font neon/glow color to startColor to coordinate styles
      font: {
        ...prev.font,
        glowColor: startColor
      }
    }));
  };

  // --- IMAGE UPLOADER HELPERS ---
  const processImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        setSettings((prev) => ({
          ...prev,
          bgType: 'image',
          image: {
            ...prev.image,
            dataUrl: e.target!.result as string,
          },
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  // Drag and drop event handlers
  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processImageFile(e.dataTransfer.files[0]);
    }
  };

  // --- GIF CUSTOM EXPORTER ENGINE (gifenc) ---
  const exportGif = async () => {
    try {
      setIsPlaying(false);
      setIsExporting(true);
      setExportType('gif');
      setExportProgress(10);
      setExportedUrl(null);

      // Create a dedicated offscreen canvas for rendering at exact pixel resolution
      const width = settings.baseWidth;
      const ratioData = ASPECT_RATIOS[settings.aspectRatio];
      const height = Math.round(width / ratioData.ratio);

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not create off-screen canvas rendering context.');

      // Initialize the Encoder
      const gif = GIFEncoder();
      const format = 'rgb565'; // robust format with compact sizing and 16-bit color quantization

      const totalFrames = sequence.length;

      for (let i = 0; i < totalFrames; i++) {
        // Redraw frame inside our off-screen high-res canvas
        drawFrame(ctx, width, height, i, totalFrames, settings, sequence, bgImage);

        // Fetch pixel buffer info
        const imgData = ctx.getImageData(0, 0, width, height);
        const rgba = imgData.data;

        // Support full transparent encoding if requested
        const oneBitAlpha = settings.bgType === 'transparent';
        const palette = quantize(rgba, 256, { format, oneBitAlpha });
        const index = applyPalette(rgba, palette, format);

        // Map and extract transparent color index if required
        let transparentIndex = -1;
        if (oneBitAlpha) {
          // Identify first fully transparent pixel in original buffer
          let transIndexInP = -1;
          for (let p = 0; p < rgba.length; p += 4) {
            if (rgba[p + 3] < 127) {
              transIndexInP = p / 4;
              break;
            }
          }
          if (transIndexInP !== -1) {
            transparentIndex = index[transIndexInP];
          }
        }

        const writeOptions: any = {
          palette,
          delay: settings.delay,
        };

        if (oneBitAlpha && transparentIndex !== -1) {
          writeOptions.transparent = true;
          writeOptions.transparentIndex = transparentIndex;
        }

        gif.writeFrame(index, width, height, writeOptions);

        // Update incremental progress beautifully
        const framePercentage = Math.round(10 + (i / totalFrames) * 80);
        setExportProgress(framePercentage);
        
        // Brief pause to allow the layout thread to draw progress state smoothly
        await new Promise((r) => setTimeout(r, 10));
      }

      gif.finish();
      const buffer = gif.bytes();
      const blob = new Blob([buffer], { type: 'image/gif' });
      const gifUrl = URL.createObjectURL(blob);

      setExportedUrl(gifUrl);
      setExportProgress(100);
    } catch (err) {
      console.error(err);
      alert("Erreur lors de l'exportation du GIF.");
      setIsExporting(false);
    }
  };

  // --- VIDEO EXPORTER ENGINE (MediaRecorder) ---
  const exportVideo = async () => {
    try {
      setIsPlaying(false);
      setIsExporting(true);
      setExportType('video');
      setExportProgress(0);
      setExportedUrl(null);

      const width = settings.baseWidth;
      const ratioData = ASPECT_RATIOS[settings.aspectRatio];
      const height = Math.round(width / ratioData.ratio);

      // Create a hidden canvas for recording stream
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Failed to get context');

      // Setup recorder
      const fps = 1000 / settings.delay;
      const stream = canvas.captureStream(fps);

      // Identify best browser compatibility media type
      const mimeTypes = [
        'video/webm;codecs=vp9',
        'video/webm;codecs=vp8',
        'video/webm',
        'video/mp4;codecs=h264',
        'video/mp4'
      ];
      let selectedMimeType = '';
      for (const mime of mimeTypes) {
        if (MediaRecorder.isTypeSupported(mime)) {
          selectedMimeType = mime;
          break;
        }
      }

      if (!selectedMimeType) {
        throw new Error('No compatible MediaRecorder mime types supported in this browser.');
      }

      const chunks: Blob[] = [];
      const mediaRecorder = new MediaRecorder(stream, { mimeType: selectedMimeType, videoBitsPerSecond: 2500000 });

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const fileExtension = selectedMimeType.includes('mp4') ? 'mp4' : 'webm';
        const blob = new Blob(chunks, { type: selectedMimeType });
        const videoUrl = URL.createObjectURL(blob);
        setExportedUrl(videoUrl);
        setExportProgress(100);
      };

      // Start recording
      mediaRecorder.start();

      const totalFrames = sequence.length;
      for (let i = 0; i < totalFrames; i++) {
        drawFrame(ctx, width, height, i, totalFrames, settings, sequence, bgImage);
        
        // Wait setting delay duration representing this frame
        await new Promise((resolve) => setTimeout(resolve, settings.delay));
        
        const percent = Math.round((i / totalFrames) * 95);
        setExportProgress(percent);
      }

      // Finish recording
      mediaRecorder.stop();
    } catch (err) {
      console.error(err);
      alert('La capture vidéo a échoué sur ce navigateur.');
      setIsExporting(false);
    }
  };

  // Force stop current export workflow
  const cancelExport = () => {
    setIsExporting(false);
    setExportType(null);
    setExportProgress(0);
    setExportedUrl(null);
  };

  // Convert settings config values securely
  const updateCounterSetting = (key: keyof typeof DEFAULT_SETTINGS.counter, value: any) => {
    setSettings((prev) => {
      const nextCounter = { ...prev.counter, [key]: value };
      
      // Calculate dynamic frame count if start/end changes inside incremental mode
      if (key === 'start' || key === 'end' || key === 'step') {
        const span = Math.abs(nextCounter.end - nextCounter.start);
        const stepVal = Math.max(1, nextCounter.step);
        // Limit frame range sensibly (max 100 frames to guarantee high speed and avoid memory limits)
        const computedCount = Math.min(100, Math.floor(span / stepVal) + 1);
        nextCounter.frameCount = computedCount;
      }

      return {
        ...prev,
        counter: nextCounter,
      };
    });
  };

  const updateFontSetting = (key: keyof typeof DEFAULT_SETTINGS.font, value: any) => {
    setSettings((prev) => ({
      ...prev,
      font: {
        ...prev.font,
        [key]: value,
      },
    }));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0A0C] text-[#E4E4E7] font-sans" id="app-root">
      {/* HEADER SECTION */}
      <header className="border-b border-[#27272A] bg-[#0E0E11] px-6 py-4 flex items-center justify-between" id="app-header">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 p-2.5 rounded-xl text-white shadow-lg shadow-indigo-500/10">
            <Flame className="w-5 h-5 shadow-[0_0_15px_rgba(99,102,241,0.5)]" />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight text-[#E4E4E7]">
              GIF Counter <span className="text-indigo-400">Studio</span>
            </h1>
            <p className="text-xs text-slate-400">
              Créez des animations de compteurs haut de gamme et exportez-les instantanément
            </p>
          </div>
        </div>

        {/* TOP LEVEL PRESETS & UTILS */}
        <div className="flex items-center gap-2">
          <button 
            onClick={handleRandomGradient} 
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-[#1C1C21] border border-[#27272A] rounded-lg hover:bg-[#2D2D35] transition duration-150 text-indigo-400"
            title="Génère un dégradé magnifique et actualise le thème fluorescent"
          >
            <Sparkles className="w-3.5 h-3.5 animate-pulse text-indigo-400" />
            <span>🎲 Dégradé Aléatoire</span>
          </button>
        </div>
      </header>

      {/* WORKSPACE AREA */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden" id="workspace-container">
        {/* LEFT COLUMN: NAVIGATION / CONFIGURATION RAIL */}
        <aside className="w-full lg:w-[460px] border-b lg:border-b-0 lg:border-r border-[#27272A] flex flex-col bg-[#0E0E11] overflow-y-auto" id="config-side-rail">
          {/* CATEGORY TABS CONTAINER */}
          <div className="grid grid-cols-4 border-b border-[#27272A] bg-[#0E0E11] sticky top-0 z-10" id="tabs-header">
            {[
              { id: 'values', label: '1. Valeurs', icon: Sliders },
              { id: 'style', label: '2. Style', icon: Type },
              { id: 'bg', label: '3. Fond', icon: ImageIcon },
              { id: 'motion', label: '4. Effets', icon: Settings },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                   key={tab.id}
                   onClick={() => setActiveTab(tab.id as any)}
                   className={`py-3.5 flex flex-col items-center justify-center gap-1 border-b-2 text-[11px] font-semibold transition ${
                     isActive 
                       ? 'border-indigo-500 text-[#E4E4E7] bg-[#1C1C21]' 
                       : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-[#1C1C21]/40'
                   }`}
                   id={`tab-btn-${tab.id}`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-400' : 'text-slate-400'}`} />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="p-6 space-y-6 flex-1" id="config-controls-container">
            {/* CONTENT TAB 1: VALUES AND SEQUENCING */}
            {activeTab === 'values' && (
              <div className="space-y-6" id="values-tab-content">
                <div className="border border-[#27272A] bg-[#1C1C21]/30 rounded-xl p-4">
                  <h3 className="text-sm font-medium mb-3 flex items-center gap-2 text-[#E4E4E7]">
                    <Grid className="w-4 h-4 text-indigo-400" />
                    Presets Rapides de Compteurs
                  </h3>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <button
                      onClick={() => {
                        updateCounterSetting('start', 0);
                        updateCounterSetting('end', 10);
                        updateCounterSetting('frameCount', 11);
                        setSettings(p => ({ ...p, delay: 200 }));
                      }}
                      className="p-2.5 border border-[#27272A] rounded-lg bg-[#1C1C21]/30 hover:bg-[#2D2D35]/50 hover:border-[#3F3F46] text-left transition"
                    >
                      <div className="font-medium text-[#E4E4E7]">0 à 10</div>
                      <div className="text-[10px] text-slate-500">Standard (+1)</div>
                    </button>
                    <button
                      onClick={() => {
                        updateCounterSetting('start', 10);
                        updateCounterSetting('end', 0);
                        updateCounterSetting('frameCount', 11);
                        setSettings(p => ({ ...p, delay: 200 }));
                      }}
                      className="p-2.5 border border-[#27272A] rounded-lg bg-[#1C1C21]/30 hover:bg-[#2D2D35]/50 hover:border-[#3F3F46] text-left transition"
                    >
                      <div className="font-medium text-[#E4E4E7]">10 à 0</div>
                      <div className="text-[10px] text-slate-500">Compte à rebours</div>
                    </button>
                    <button
                      onClick={() => {
                        updateCounterSetting('start', 0);
                        updateCounterSetting('end', 100);
                        updateCounterSetting('frameCount', 21);
                        setSettings(p => ({ ...p, delay: 100 }));
                        updateCounterSetting('suffix', '%');
                      }}
                      className="p-2.5 border border-[#27272A] rounded-lg bg-[#1C1C21]/30 hover:bg-[#2D2D35]/50 hover:border-[#3F3F46] text-left transition"
                    >
                      <div className="font-medium text-[#E4E4E7]">0% à 100%</div>
                      <div className="text-[10px] text-slate-500">Barre de chargement</div>
                    </button>
                    <button
                      onClick={() => {
                        updateCounterSetting('start', 2026);
                        updateCounterSetting('end', 1990);
                        updateCounterSetting('frameCount', 19);
                        setSettings(p => ({ ...p, delay: 150 }));
                        updateCounterSetting('suffix', '');
                      }}
                      className="p-2.5 border border-[#27272A] rounded-lg bg-[#1C1C21]/30 hover:bg-[#2D2D35]/50 hover:border-[#3F3F46] text-left transition"
                    >
                      <div className="font-medium text-[#E4E4E7]">2026 à 1990</div>
                      <div className="text-[10px] text-slate-500">Retour dans le temps</div>
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Bornes du Compteur</h3>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1.5">Début</label>
                      <input
                        type="number"
                        value={settings.counter.start}
                        onChange={(e) => updateCounterSetting('start', parseInt(e.target.value) || 0)}
                        className="w-full bg-[#1C1C21] border border-[#27272A] rounded-lg px-3 py-2 text-sm text-[#E4E4E7] focus:outline-none focus:border-indigo-500 text-center"
                        id="input-counter-start"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1.5">Fin</label>
                      <input
                        type="number"
                        value={settings.counter.end}
                        onChange={(e) => updateCounterSetting('end', parseInt(e.target.value) || 0)}
                        className="w-full bg-[#1C1C21] border border-[#27272A] rounded-lg px-3 py-2 text-sm text-[#E4E4E7] focus:outline-none focus:border-indigo-500 text-center"
                        id="input-counter-end"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="text-xs text-slate-400 font-medium">Mode de Séquence</label>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#1C1C21] border border-[#27272A] font-mono text-indigo-400">
                        {settings.counter.mode === 'incremental' ? 'Incrémental' : 'Aléatoire'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 bg-[#1C1C21] p-1 rounded-lg border border-[#27272A]">
                      <button
                        onClick={() => updateCounterSetting('mode', 'incremental')}
                        className={`py-1.5 text-xs font-semibold rounded transition ${
                          settings.counter.mode === 'incremental'
                            ? 'bg-indigo-600/10 border border-[#27272A] text-indigo-400 shadow-sm'
                            : 'text-slate-400 hover:text-white'
                        }`}
                        id="btn-mode-incremental"
                      >
                        Incrémental
                      </button>
                      <button
                        onClick={() => updateCounterSetting('mode', 'random')}
                        className={`py-1.5 text-xs font-semibold rounded transition ${
                          settings.counter.mode === 'random'
                            ? 'bg-indigo-600/10 border border-[#27272A] text-indigo-400 shadow-sm'
                            : 'text-slate-400 hover:text-white'
                        }`}
                        id="btn-mode-random"
                      >
                        Aléatoire (Jitter)
                      </button>
                    </div>
                  </div>

                  {settings.counter.mode === 'incremental' ? (
                    <div>
                      <div className="flex justify-between mb-1.5">
                        <label className="text-xs text-slate-400">Intervalle de Saut (Step)</label>
                        <span className="text-xs font-mono text-indigo-400">{settings.counter.step}</span>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max={Math.max(5, Math.abs(settings.counter.end - settings.counter.start))}
                        step="1"
                        value={settings.counter.step}
                        onChange={(e) => updateCounterSetting('step', parseInt(e.target.value) || 1)}
                        className="w-full accent-indigo-600 h-1.5 bg-[#1C1C21] rounded-lg appearance-none cursor-pointer"
                        id="slider-counter-step"
                      />
                    </div>
                  ) : null}

                  <div>
                    <div className="flex justify-between mb-1.5">
                      <label className="text-xs text-slate-400">Nombre total de Frames</label>
                      <span className="text-xs font-mono text-indigo-400 bg-indigo-950/20 px-2 py-0.5 rounded border border-indigo-900/30">
                        {settings.counter.frameCount} images
                      </span>
                    </div>
                    <input
                      type="range"
                      min="2"
                      max="100"
                      step="1"
                      value={settings.counter.frameCount}
                      onChange={(e) => updateCounterSetting('frameCount', parseInt(e.target.value) || 2)}
                      className="w-full accent-indigo-600 h-1.5 bg-[#1C1C21] rounded-lg appearance-none cursor-pointer"
                      id="slider-frame-count"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      Une quantité de frame supérieure adoucit l'animation mais alourdit la taille finale de l'export.
                    </p>
                  </div>
                </div>

                <hr className="border-[#27272A]" />

                <div className="space-y-4">
                  <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Habillage du Texte</h3>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1.5">Préfixe</label>
                      <input
                        type="text"
                        placeholder="Ex: $"
                        value={settings.counter.prefix}
                        onChange={(e) => updateCounterSetting('prefix', e.target.value)}
                        className="w-full bg-[#1C1C21] border border-[#27272A] rounded-lg px-3 py-2 text-sm text-[#E4E4E7] focus:outline-none focus:border-indigo-500"
                        id="input-prefix"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1.5">Suffixe</label>
                      <input
                        type="text"
                        placeholder="Ex: %"
                        value={settings.counter.suffix}
                        onChange={(e) => updateCounterSetting('suffix', e.target.value)}
                        className="w-full bg-[#1C1C21] border border-[#27272A] rounded-lg px-3 py-2 text-sm text-[#E4E4E7] focus:outline-none focus:border-indigo-500"
                        id="input-suffix"
                      />
                    </div>
                  </div>

                  <div className="bg-[#1C1C21]/30 border border-[#27272A] rounded-xl p-4 space-y-3">
                    <label className="flex items-center gap-3 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={settings.counter.padZeros}
                        onChange={(e) => updateCounterSetting('padZeros', e.target.checked)}
                        className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                        id="checkbox-pad-zeros"
                      />
                      <div className="text-xs">
                        <div className="font-medium text-slate-300">Remplir de Zéros initiaux (Padding)</div>
                        <div className="text-[11px] text-slate-500">Ajoute des zéros pour aligner la largeur du nombre.</div>
                      </div>
                    </label>

                    {settings.counter.padZeros && (
                      <div className="pl-7 pt-1 animate-fadeIn">
                        <div className="flex justify-between items-center mb-1.5">
                          <span className="text-[11px] text-slate-400">Longueur minimale fixe</span>
                          <span className="text-xs font-mono text-indigo-400">{settings.counter.padLength} chiffres</span>
                        </div>
                        <input
                          type="range"
                          min="1"
                          max="10"
                          step="1"
                          value={settings.counter.padLength}
                          onChange={(e) => updateCounterSetting('padLength', parseInt(e.target.value) || 2)}
                          className="w-full accent-indigo-600 h-1.5 bg-[#1C1C21] rounded-lg appearance-none cursor-pointer"
                          id="slider-pad-length"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* CONTENT TAB 2: POLICES ET EFFETS DE TEXTES */}
            {activeTab === 'style' && (
              <div className="space-y-6" id="style-tab-content">
                <div className="space-y-4">
                  <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Typographie & Dimension</h3>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Police de Caractère</label>
                    <div className="grid grid-cols-2 gap-2 max-h-[180px] overflow-y-auto pr-1" id="font-family-selectors">
                      {FONT_PRESETS.map((family) => (
                        <button
                          key={family}
                          onClick={() => updateFontSetting('family', family)}
                          className={`p-2 border rounded-lg text-left transition duration-150 flex items-center justify-between ${
                            settings.font.family === family
                              ? 'border-indigo-500 bg-indigo-950/20 text-[#E4E4E7]'
                              : 'border-[#27272A] bg-[#1C1C21]/40 hover:bg-[#2D2D35]/45 hover:border-[#3F3F46]'
                          }`}
                          style={{ fontFamily: family }}
                          id={`btn-font-${family.replace(/\s+/g, '-')}`}
                        >
                          <span className="text-xs">{family}</span>
                          {settings.font.family === family && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between mb-1.5">
                      <label className="text-xs font-semibold text-slate-400">Taille relative du Texte (% de la zone)</label>
                      <span className="text-xs font-mono text-indigo-400">{settings.font.size}%</span>
                    </div>
                    <input
                      type="range"
                      min="5"
                      max="65"
                      step="1"
                      value={settings.font.size}
                      onChange={(e) => updateFontSetting('size', parseInt(e.target.value) || 20)}
                      className="w-full accent-indigo-600 h-1.5 bg-[#1C1C21] rounded-lg appearance-none cursor-pointer"
                      id="slider-font-size"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3 bg-[#1C1C21]/30 p-2.5 rounded-lg border border-[#27272A]">
                    <div>
                      <span className="block text-[11px] text-slate-450 mb-1">Poids</span>
                      <select
                        value={settings.font.weight}
                        onChange={(e) => updateFontSetting('weight', e.target.value as any)}
                        className="w-full bg-[#1C1C21] border border-[#27272A] rounded px-2 py-1 text-xs text-[#E4E4E7] focus:outline-none focus:border-indigo-500"
                        id="select-font-weight"
                      >
                        <option value="normal" className="bg-[#0E0E11]">Normal</option>
                        <option value="bold" className="bg-[#0E0E11]">Gras (Bold)</option>
                        <option value="bolder" className="bg-[#0E0E11]">Très Gras (Black)</option>
                      </select>
                    </div>
                    <div className="flex flex-col justify-end">
                      <label className="flex items-center gap-2 cursor-pointer select-none py-1.5">
                        <input
                          type="checkbox"
                          checked={settings.font.italic}
                          onChange={(e) => updateFontSetting('italic', e.target.checked)}
                          className="accent-indigo-600 rounded cursor-pointer w-3.5 h-3.5"
                          id="checkbox-font-italic"
                        />
                        <span className="text-xs text-slate-300">Italique (Italic)</span>
                      </label>
                    </div>
                  </div>
                </div>

                <hr className="border-[#27272A]" />

                <div className="space-y-4">
                  <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Couleurs & Effets Visuels</h3>

                  {/* FONT COLOR SELECTOR */}
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">Couleur du Texte</label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={settings.font.color}
                        onChange={(e) => updateFontSetting('color', e.target.value)}
                        className="w-10 h-9 bg-transparent border-0 cursor-pointer rounded-lg overflow-hidden"
                        id="picker-font-color"
                      />
                      <input
                        type="text"
                        value={settings.font.color.toUpperCase()}
                        onChange={(e) => updateFontSetting('color', e.target.value)}
                        className="flex-1 bg-[#1C1C21] border border-[#27272A] rounded-lg px-3 py-1.5 text-xs font-mono text-[#E4E4E7] focus:outline-none focus:border-indigo-500"
                        placeholder="#FFFFFF"
                        id="input-font-color"
                      />
                    </div>
                  </div>

                  {/* STROKE OUTLINE SETTINGS */}
                  <div className="border border-[#27272A] p-4 rounded-xl space-y-3.5 bg-[#1C1C21]/20">
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-xs font-semibold text-indigo-400">Contour (Stroke/Outline)</label>
                      <input
                        type="color"
                        value={settings.font.outlineColor}
                        onChange={(e) => updateFontSetting('outlineColor', e.target.value)}
                        className="w-6 h-6 bg-transparent border-0 cursor-pointer overflow-hidden"
                        id="picker-stroke-color"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="col-span-2">
                        <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                          <span>Épaisseur du trait</span>
                          <span className="font-mono text-indigo-400">{settings.font.outlineWidth}%</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="4"
                          step="0.1"
                          value={settings.font.outlineWidth}
                          onChange={(e) => updateFontSetting('outlineWidth', parseFloat(e.target.value) || 0)}
                          className="w-full accent-indigo-600 h-1.5 bg-[#1C1C21] rounded-lg appearance-none cursor-pointer"
                          id="slider-stroke-width"
                        />
                      </div>
                    </div>
                  </div>

                  {/* NEON GLOW EFFECTS */}
                  <div className="border border-[#27272A] p-4 rounded-xl space-y-3.5 bg-[#1C1C21]/20">
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-xs font-semibold text-pink-400 flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5 text-pink-500" />
                        Effet Néon Lumineux (Glow)
                      </label>
                      <input
                        type="color"
                        value={settings.font.glowColor}
                        onChange={(e) => updateFontSetting('glowColor', e.target.value)}
                        className="w-6 h-6 bg-transparent border-0 cursor-pointer overflow-hidden"
                        id="picker-glow-color"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                        <span>Intensité du rayonnement</span>
                        <span className="font-mono text-pink-400">{settings.font.glowBlur}px</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="35"
                        step="1"
                        value={settings.font.glowBlur}
                        onChange={(e) => updateFontSetting('glowBlur', parseInt(e.target.value) || 0)}
                        className="w-full accent-pink-500 h-1.5 bg-[#1C1C21] rounded-lg appearance-none cursor-pointer"
                        id="slider-glow-intensity"
                      />
                    </div>
                  </div>

                  {/* DROP SHADOW */}
                  <div className="border border-[#27272A] p-4 rounded-xl space-y-3.5 bg-[#1C1C21]/20">
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-xs font-semibold text-slate-450">Ombre Portée (Shadow)</label>
                      <input
                        type="color"
                        value={settings.font.shadowColor.startsWith('rgba') ? '#000000' : settings.font.shadowColor}
                        onChange={(e) => updateFontSetting('shadowColor', e.target.value)}
                        className="w-6 h-6 bg-transparent border-0 cursor-pointer overflow-hidden"
                        id="picker-shadow-color"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                        <span>Flou de l'ombre</span>
                        <span className="font-mono text-slate-350">{settings.font.shadowBlur}px</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="25"
                        step="1"
                        value={settings.font.shadowBlur}
                        onChange={(e) => updateFontSetting('shadowBlur', parseInt(e.target.value) || 0)}
                        className="w-full accent-zinc-500 h-1.5 bg-[#1C1C21] rounded-lg appearance-none cursor-pointer"
                        id="slider-shadow-blur"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-450">
                      <div>
                        <span>Décalage X</span>
                        <input
                          type="range"
                          min="-15"
                          max="15"
                          step="1"
                          value={settings.font.shadowOffsetX}
                          onChange={(e) => updateFontSetting('shadowOffsetX', parseInt(e.target.value) || 0)}
                          className="w-full accent-zinc-500 h-1.5 bg-[#1C1C21] rounded-lg appearance-none cursor-pointer mt-1"
                          id="slider-shadow-offset-x"
                        />
                      </div>
                      <div>
                        <span>Décalage Y</span>
                        <input
                          type="range"
                          min="-15"
                          max="15"
                          step="1"
                          value={settings.font.shadowOffsetY}
                          onChange={(e) => updateFontSetting('shadowOffsetY', parseInt(e.target.value) || 0)}
                          className="w-full accent-zinc-500 h-1.5 bg-[#1C1C21] rounded-lg appearance-none cursor-pointer mt-1"
                          id="slider-shadow-offset-y"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* CONTENT TAB 3: BACKGROUND PROPERTIES & SPECIFICATIONS */}
            {activeTab === 'bg' && (
              <div className="space-y-6" id="bg-tab-content">
                <div className="space-y-4">
                  <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Type de Fond</h3>
                  
                  <div className="grid grid-cols-2 gap-2 bg-[#1C1C21] p-1 rounded-lg border border-[#27272A]" id="bg-type-selectors">
                    {[
                      { id: 'solid', label: 'Uni' },
                      { id: 'gradient', label: 'Dégradé' },
                      { id: 'image', label: 'Image' },
                      { id: 'transparent', label: 'Transparent' },
                    ].map((type) => (
                      <button
                        key={type.id}
                        onClick={() => setSettings((prev) => ({ ...prev, bgType: type.id as BackgroundType }))}
                        className={`py-1.5 text-xs font-semibold rounded transition ${
                          settings.bgType === type.id
                            ? 'bg-[#2D2D35] text-white border border-indigo-500/25 shadow-sm'
                            : 'text-slate-400 hover:text-white'
                        }`}
                        id={`btn-bg-type-${type.id}`}
                      >
                        {type.label}
                      </button>
                    ))}
                  </div>

                  {/* CONDITIONAL RENDER: SOLID COLOR */}
                  {settings.bgType === 'solid' && (
                    <div className="space-y-3 p-4 bg-[#1C1C21]/30 border border-[#27272A] rounded-xl animate-fadeIn">
                      <label className="block text-xs font-semibold text-slate-400">Sélecteur de Couleur</label>
                      <div className="flex gap-2">
                        <input
                          type="color"
                          value={settings.bgColor}
                          onChange={(e) => setSettings((prev) => ({ ...prev, bgColor: e.target.value }))}
                          className="w-10 h-9 bg-transparent border-0 cursor-pointer rounded-lg overflow-hidden"
                          id="picker-bg-solid"
                        />
                        <input
                          type="text"
                          value={settings.bgColor.toUpperCase()}
                          onChange={(e) => setSettings((prev) => ({ ...prev, bgColor: e.target.value }))}
                          className="flex-1 bg-[#1C1C21] border border-[#27272A] rounded-lg px-3 py-1.5 text-xs font-mono text-[#E4E4E7] focus:outline-none focus:border-indigo-500"
                          id="input-bg-solid"
                        />
                      </div>
                    </div>
                  )}

                  {/* CONDITIONAL RENDER: GRADIENT SPECIFICATIONS */}
                  {settings.bgType === 'gradient' && (
                    <div className="space-y-4 p-4 bg-[#1C1C21]/30 border border-[#27272A] rounded-xl animate-fadeIn" id="bg-gradient-controls">
                      <div className="flex justify-between items-center">
                        <label className="text-xs font-semibold text-slate-400">Direction / Type</label>
                        <div className="flex gap-1 bg-[#1C1C21]/80 p-0.5 rounded border border-[#27272A] text-[10px]">
                          <button
                            onClick={() => setSettings((prev) => ({ ...prev, gradient: { ...prev.gradient, type: 'linear' } }))}
                            className={`px-2 py-0.5 rounded transition ${
                              settings.gradient.type === 'linear' ? 'bg-[#2D2D35] text-indigo-400 font-semibold' : 'text-slate-400'
                            }`}
                          >
                            Linéaire
                          </button>
                          <button
                            onClick={() => setSettings((prev) => ({ ...prev, gradient: { ...prev.gradient, type: 'radial' } }))}
                            className={`px-2 py-0.5 rounded transition ${
                              settings.gradient.type === 'radial' ? 'bg-[#2D2D35] text-indigo-400 font-semibold' : 'text-slate-400'
                            }`}
                          >
                            Radial
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-1">Couleur Départ</label>
                          <div className="flex gap-1.5">
                            <input
                              type="color"
                              value={settings.gradient.startColor}
                              onChange={(e) => setSettings((prev) => ({
                                ...prev,
                                gradient: { ...prev.gradient, startColor: e.target.value }
                              }))}
                              className="w-7 h-7 bg-transparent border-0 cursor-pointer overflow-hidden"
                            />
                            <input
                              type="text"
                              value={settings.gradient.startColor.toUpperCase()}
                              onChange={(e) => setSettings((prev) => ({
                                ...prev,
                                gradient: { ...prev.gradient, startColor: e.target.value }
                              }))}
                              className="w-full bg-[#1C1C21] border border-[#27272A] rounded px-1.5 py-0.5 text-[10px] font-mono text-[#E4E4E7] text-center"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] text-slate-500 mb-1">Couleur Arrivée</label>
                          <div className="flex gap-1.5">
                            <input
                              type="color"
                              value={settings.gradient.endColor}
                              onChange={(e) => setSettings((prev) => ({
                                ...prev,
                                gradient: { ...prev.gradient, endColor: e.target.value }
                              }))}
                              className="w-7 h-7 bg-transparent border-0 cursor-pointer overflow-hidden"
                            />
                            <input
                              type="text"
                              value={settings.gradient.endColor.toUpperCase()}
                              onChange={(e) => setSettings((prev) => ({
                                ...prev,
                                gradient: { ...prev.gradient, endColor: e.target.value }
                              }))}
                              className="w-full bg-[#1C1C21] border border-[#27272A] rounded px-1.5 py-0.5 text-[10px] font-mono text-[#E4E4E7] text-center"
                            />
                          </div>
                        </div>
                      </div>

                      {settings.gradient.type === 'linear' && (
                        <div>
                          <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                            <span>Angle d'inclinaison</span>
                            <span className="font-mono text-indigo-400">{settings.gradient.angle}°</span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="360"
                            step="15"
                            value={settings.gradient.angle}
                            onChange={(e) => setSettings((prev) => ({
                              ...prev,
                              gradient: { ...prev.gradient, angle: parseInt(e.target.value) || 0 }
                            }))}
                            className="w-full accent-indigo-600 h-1.5 bg-[#1C1C21] rounded-lg appearance-none cursor-pointer"
                          />
                        </div>
                      )}

                      {/* POPULAR PRESET SWATCHES */}
                      <div>
                        <span className="block text-[10px] text-slate-500 mb-2">Nuancier de dégradés préconfigurés</span>
                        <div className="grid grid-cols-5 gap-1.5">
                          {INSTANT_GRADIENTS.slice(0, 15).map(([start, end], idx) => (
                            <button
                              key={idx}
                              onClick={() => setSettings((prev) => ({
                                ...prev,
                                bgType: 'gradient',
                                gradient: { ...prev.gradient, startColor: start, endColor: end },
                                font: { ...prev.font, glowColor: start }
                              }))}
                              className="h-6 rounded border border-[#27272A] hover:scale-105 transition active:scale-95 shadow"
                              style={{ background: `linear-gradient(135deg, ${start}, ${end})` }}
                              title={`Combiner ${start} et ${end}`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* CONDITIONAL RENDER: FILE IMAGE SETTINGS */}
                  {settings.bgType === 'image' && (
                    <div className="space-y-4 p-4 bg-[#1C1C21]/30 border border-[#27272A] rounded-xl animate-fadeIn" id="bg-image-controls">
                      <div 
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        className={`border-2 border-dashed rounded-xl p-6 text-center transition ${
                          isDragging 
                            ? 'border-indigo-550 bg-indigo-950/15' 
                            : settings.image.dataUrl 
                              ? 'border-emerald-500 bg-emerald-950/5' 
                              : 'border-[#27272A] bg-[#1C1C21]/15 hover:border-[#3F3F46]'
                        }`}
                        id="dropzone"
                      >
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              processImageFile(e.target.files[0]);
                            }
                          }}
                          className="hidden"
                          id="bg-file-input"
                        />
                        <label htmlFor="bg-file-input" className="cursor-pointer block space-y-2">
                          <div className="flex justify-center">
                            <Upload className={`w-8 h-8 ${settings.image.dataUrl ? 'text-emerald-400' : 'text-slate-500'}`} />
                          </div>
                          <div className="text-xs font-semibold text-slate-300">
                            {settings.image.dataUrl ? 'Changer d\'image de fond' : 'Glissez ou cliquez pour charger'}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            JPG, PNG ou SVG pris en charge
                          </div>
                        </label>
                      </div>

                      {settings.image.dataUrl && (
                        <div className="space-y-3 pt-1 animate-fadeIn">
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <span>Ajustement</span>
                              <select
                                value={settings.image.fit}
                                onChange={(e) => setSettings(p => ({
                                  ...p,
                                  image: { ...p.image, fit: e.target.value as any }
                                }))}
                                className="w-full bg-[#1C1C21] border border-[#27272A] rounded px-2 py-1 text-xs text-[#E4E4E7] mt-1"
                              >
                                <option value="cover" className="bg-[#0E0E11]">Remplir (Cover)</option>
                                <option value="contain" className="bg-[#0E0E11]">Ajuster (Contain)</option>
                                <option value="stretch" className="bg-[#0E0E11]">Étirer (Stretch)</option>
                              </select>
                            </div>
                            <div>
                              <span>Supprimer</span>
                              <button
                                onClick={() => setSettings(p => ({
                                  ...p,
                                  bgType: 'solid',
                                  image: { ...p.image, dataUrl: null }
                                }))}
                                className="w-full text-center text-xs text-rose-400 hover:text-rose-300 bg-rose-950/20 border border-rose-900/40 rounded py-1 mt-1 block"
                              >
                                Effacer
                              </button>
                            </div>
                          </div>

                          <div>
                            <div className="flex justify-between text-[11px] text-slate-400">
                              <span>Opacité de l'image</span>
                              <span className="font-mono text-indigo-400">{Math.round(settings.image.opacity * 100)}%</span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="1"
                              step="0.05"
                              value={settings.image.opacity}
                              onChange={(e) => setSettings(p => ({
                                ...p,
                                  image: { ...p.image, opacity: parseFloat(e.target.value) || 1 }
                              }))}
                              className="w-full accent-indigo-600 h-1.5 bg-[#1C1C21] rounded-lg appearance-none cursor-pointer mt-1"
                            />
                          </div>

                          <div>
                            <div className="flex justify-between text-[11px] text-slate-400">
                              <span>Force du Flou (Blur)</span>
                              <span className="font-mono text-indigo-400">{settings.image.blur}px</span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="15"
                              step="1"
                              value={settings.image.blur}
                              onChange={(e) => setSettings(p => ({
                                ...p,
                                image: { ...p.image, blur: parseInt(e.target.value) || 0 }
                              }))}
                              className="w-full accent-indigo-600 h-1.5 bg-[#1C1C21] rounded-lg appearance-none cursor-pointer mt-1"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* CONDITIONAL RENDER: TRANSPARENT INFORMATION */}
                  {settings.bgType === 'transparent' && (
                    <div className="p-4 bg-[#1C1C21]/20 border border-[#27272A] rounded-xl space-y-2 animate-fadeIn">
                      <div className="flex items-start gap-2.5">
                        <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                        <p className="text-xs text-slate-400 leading-relaxed">
                          La couleur de fond est désactivée. Le dégradé gris d'échecs affiché en preview indique la transparence. Le GIF sera exporté avec une couche alpha préservée pour s'intégrer sur vos sites web et designs tiers.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <hr className="border-[#27272A]" />

                <div className="space-y-4">
                  <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Format du Canevas & Résolution</h3>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Ratio d'Aspect Courant</label>
                    <div className="grid grid-cols-2 gap-2 max-h-[140px] overflow-y-auto pr-1" id="ratio-selectors">
                      {(Object.keys(ASPECT_RATIOS) as AspectRatio[]).map((ratio) => (
                        <button
                          key={ratio}
                          onClick={() => setSettings(p => ({ ...p, aspectRatio: ratio }))}
                          className={`p-2 border rounded-lg text-left text-xs transition flex justify-between items-center ${
                            settings.aspectRatio === ratio
                              ? 'border-indigo-500 bg-indigo-950/20 text-indigo-400 font-semibold'
                              : 'border-[#27272A] bg-[#1C1C21]/40 hover:bg-[#2D2D35]/45 hover:border-[#3F3F46]'
                          }`}
                        >
                          <span>{ASPECT_RATIOS[ratio].label}</span>
                          <span className="text-[10px] text-slate-500 font-mono italic">
                            ({ratio})
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                      <span>Largeur nominale de l'export</span>
                      <span className="font-mono text-indigo-400">{settings.baseWidth}px (hauteur auto)</span>
                    </div>
                    <input
                      type="range"
                      min="200"
                      max="1080"
                      step="50"
                      value={settings.baseWidth}
                      onChange={(e) => setSettings(p => ({ ...p, baseWidth: parseInt(e.target.value) || 500 }))}
                      className="w-full accent-indigo-600 h-1.5 bg-[#1C1C21] rounded-lg appearance-none cursor-pointer"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      La hauteur totale finale sera de {Math.round(settings.baseWidth / ASPECT_RATIOS[settings.aspectRatio].ratio)}px.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* CONTENT TAB 4: MOTION EFFECTS AND SPEED DURATIONS */}
            {activeTab === 'motion' && (
              <div className="space-y-6" id="motion-tab-content">
                <div className="space-y-4">
                  <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Vitesse & Fluidité</h3>
                  
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-400 mb-1.5">
                      <span>FPS (Images par seconde) / Intervalle</span>
                      <span className="font-mono text-indigo-400">
                        {Math.round(1000 / settings.delay)} FPS ({settings.delay}ms)
                      </span>
                    </div>
                    <input
                      type="range"
                      min="40"
                      max="1500"
                      step="40"
                      value={settings.delay}
                      onChange={(e) => setSettings(p => ({ ...p, delay: parseInt(e.target.value) || 200 }))}
                      className="w-full accent-indigo-600 h-1.5 bg-[#1C1C21] rounded-lg appearance-none cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                      <span>Super Rapide (40ms)</span>
                      <span>Lent & Stable (1.5s)</span>
                    </div>
                  </div>

                  <div>
                    <div className="bg-[#1C1C21]/30 border border-[#27272A] rounded-xl p-3.5 flex items-start gap-3">
                      <Sliders className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-xs font-bold text-[#E4E4E7]">Durée totale calculée</h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          L'animation dure environ <strong className="text-indigo-400 font-mono">{((settings.counter.frameCount * settings.delay) / 1000).toFixed(1)}s</strong> en boucle continue.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <hr className="border-[#27272A]" />

                <div className="space-y-4">
                  <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Effets de Mouvement</h3>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">Preset Moteur d'effet</label>
                    <select
                      value={settings.effect}
                      onChange={(e) => setSettings(p => ({ ...p, effect: e.target.value as AnimationEffect }))}
                      className="w-full bg-[#1C1C21] border border-[#27272A] rounded-lg px-3 py-2 text-sm text-[#E4E4E7] focus:outline-none focus:border-indigo-500"
                      id="select-animation-effect"
                    >
                      <option value="none" className="bg-[#0E0E11]">Aucun (Incrément brut)</option>
                      <option value="pulse" className="bg-[#0E0E11]">Beat Pulsant (Pulsating Loop)</option>
                      <option value="shake" className="bg-[#0E0E11]">Secousses Électriques (Glitch / Jitter)</option>
                      <option value="rotate" className="bg-[#0E0E11]">Balancement de Rotation</option>
                      <option value="slide-up" className="bg-[#0E0E11]">Parallaxe Vertical (Continuous Slide)</option>
                      <option value="blur-in" className="bg-[#0E0E11]">Flou Oscillatoire (Cinematic Blur)</option>
                    </select>
                  </div>

                  {settings.effect !== 'none' && (
                    <div className="animate-fadeIn">
                      <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                        <span>Intensité du mouvement</span>
                        <span className="font-mono text-indigo-400">{Math.round(settings.effectIntensity * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0.1"
                        max="1"
                        step="0.05"
                        value={settings.effectIntensity}
                        onChange={(e) => setSettings(p => ({ ...p, effectIntensity: parseFloat(e.target.value) || 0.5 }))}
                        className="w-full accent-indigo-600 h-1.5 bg-[#1C1C21] rounded-lg appearance-none cursor-pointer"
                        id="slider-effect-intensity"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* SIDE RAIL FOOTER PRESETS DIRECT INJECTOR */}
          <div className="p-4 border-t border-[#27272A] bg-[#0E0E11] sticky bottom-0" id="preset-footer">
            <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Thèmes Instantanés</span>
            <div className="grid grid-cols-4 gap-1.5">
              <button
                onClick={() => applyPreset('cyber')}
                className="py-1 px-1.5 text-[10px] bg-purple-950/15 hover:bg-purple-950/30 border border-purple-900/30 text-purple-300 rounded transition"
              >
                Cyberpunk
              </button>
              <button
                onClick={() => applyPreset('neon')}
                className="py-1 px-1.5 text-[10px] bg-green-950/15 hover:bg-green-950/30 border border-green-900/30 text-green-300 rounded transition"
              >
                Néon Vert
              </button>
              <button
                onClick={() => applyPreset('classy')}
                className="py-1 px-1.5 text-[10px] bg-amber-950/15 hover:bg-amber-950/30 border border-amber-900/30 text-amber-300 rounded transition"
              >
                Or Royal
              </button>
              <button
                onClick={() => applyPreset('minimalist')}
                className="py-1 px-1.5 text-[10px] bg-[#1C1C21]/35 hover:bg-[#2D2D35]/55 border border-[#27272A] text-slate-300 rounded transition"
              >
                Transparent
              </button>
            </div>
          </div>
        </aside>

        {/* RIGHT COLUMN: PREVIEWER CANVAS, STEPS GRID AND DOWNLOAD FLOWS */}
        <main className="flex-1 overflow-y-auto flex flex-col bg-gradient-to-tr from-[#09090B] via-[#0E0E11] to-[#121216]" id="main-preview-area">
          <div className="p-6 flex-1 flex flex-col justify-center items-center gap-6" id="preview-panel">
            {/* REAL TIME CANEVAS VIEWPORT */}
            <div className="w-full max-w-lg flex flex-col items-center">
              <span className="text-[10px] font-medium text-zinc-500 tracking-wider mb-2.5 uppercase text-center block">
                Canal Preview Live • Format d'aspect {settings.aspectRatio}
              </span>

              {/* FLOATING FRAME CONTAINER */}
              <div 
                className="relative border border-[#27272A]/80 rounded-3xl bg-[#09090B]/60 shadow-2xl p-4 w-full flex items-center justify-center min-h-[300px]"
                style={{
                  boxShadow: `0 25px 50px -12px ${settings.bgType === 'solid' ? settings.bgColor + '1A' : settings.gradient.startColor + '10'}`
                }}
              >
                <div 
                  className="relative overflow-hidden rounded-2xl flex items-center justify-center max-w-full max-h-[460px] aspect-none"
                  style={{
                    backgroundImage: settings.bgType === 'transparent' ? 'radial-gradient(#27272A 1.2px, transparent 1.2px), radial-gradient(#27272A 1.2px, transparent 1.2px)' : 'none',
                    backgroundSize: '16px 16px',
                    backgroundPosition: '0 0, 8px 8px',
                    backgroundColor: settings.bgType === 'transparent' ? '#0E0E12' : 'transparent',
                    aspectRatio: ASPECT_RATIOS[settings.aspectRatio].ratio,
                    width: '100%',
                  }}
                >
                  <canvas
                    ref={previewCanvasRef}
                    className="max-w-full max-h-full block shadow-inner object-contain"
                    style={{
                      aspectRatio: ASPECT_RATIOS[settings.aspectRatio].ratio,
                    }}
                    id="preview-rendered-canvas"
                  />

                  {/* MINI LOADER INDICATOR FOR EXPORT */}
                  {isExporting && (
                    <div className="absolute inset-0 bg-[#0E0E11]/95 backdrop-blur-md flex flex-col justify-center items-center p-6 animate-fadeIn">
                      <div className="w-full max-w-xs space-y-4">
                        <div className="flex justify-between text-xs font-semibold text-slate-200">
                          <span className="flex items-center gap-1.5 text-indigo-400 font-semibold uppercase tracking-wider">
                            <span className="w-2.5 h-2.5 bg-indigo-500 rounded-full animate-ping" />
                            Compilation {exportType}...
                          </span>
                          <span className="font-mono text-indigo-400">{exportProgress}%</span>
                        </div>
                        <div className="w-full bg-[#1C1C21] rounded-full h-2.5 overflow-hidden border border-[#27272A]">
                          <div 
                            className="bg-gradient-to-r from-indigo-500 to-violet-600 h-2.5 rounded-full transition-all duration-300"
                            style={{ width: `${exportProgress}%` }}
                          />
                        </div>
                        <p className="text-[10px] text-zinc-500 text-center leading-normal">
                          Génération des calques colorimétriques de niveau {settings.baseWidth}px. Veuillez laisser l'onglet ouvert.
                        </p>
                        <div className="flex justify-center pt-2">
                          <button
                            onClick={cancelExport}
                            className="px-4 py-1.5 text-xs bg-[#1C1C21] border border-[#27272A] rounded-lg hover:bg-[#2D2D35] text-slate-400 hover:text-white transition"
                          >
                            Annuler
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* MEDIA CONTROL TOOLBAR */}
              <div className="w-full max-w-md bg-[#1C1C21]/60 backdrop-blur-md border border-[#27272A] rounded-2xl px-4 py-3 mt-4 flex items-center justify-between shadow-lg" id="playback-controls">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setCurrentFrame((prev) => (prev > 0 ? prev - 1 : sequence.length - 1))}
                    className="p-1.5 text-slate-400 hover:text-white hover:bg-[#2D2D35] rounded-lg transition"
                    title="Image précédente"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="p-2.5 bg-indigo-600 text-white hover:bg-indigo-500 rounded-xl transition duration-150 transform hover:scale-105 active:scale-95 shadow-lg shadow-indigo-600/10"
                    title={isPlaying ? 'Pause' : 'Lecture'}
                    id="btn-play-pause"
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => setCurrentFrame((prev) => (prev + 1) % sequence.length)}
                    className="p-1.5 text-slate-400 hover:text-white hover:bg-[#2D2D35] rounded-lg transition"
                    title="Image suivante"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex-1 mx-4 space-y-1 text-center">
                  <input
                    type="range"
                    min="0"
                    max={sequence.length - 1}
                    value={currentFrame}
                    onChange={(e) => {
                      setIsPlaying(false);
                      setCurrentFrame(parseInt(e.target.value) || 0);
                    }}
                    className="w-full accent-indigo-500"
                    id="slider-playback-progress"
                  />
                  <div className="flex justify-between text-[10px] text-zinc-500 font-mono">
                    <span>Frame {currentFrame + 1} / {sequence.length}</span>
                    <span>Valeur: {formatValue(sequence[currentFrame] ?? 0, settings.counter.padZeros, settings.counter.padLength, settings.counter.prefix, settings.counter.suffix)}</span>
                  </div>
                </div>

                <div>
                  <button
                    onClick={() => {
                      setIsPlaying(false);
                      setCurrentFrame(0);
                    }}
                    className="p-1.5 text-slate-500 hover:text-white hover:bg-[#2D2D35] rounded-lg transition"
                    title="Reset au début"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* EXPORT WORKFLOW ACTION BUTTONS */}
            <div className="w-full max-w-sm grid grid-cols-2 gap-3" id="export-actions">
              <button
                onClick={exportGif}
                disabled={isExporting}
                className="flex items-center justify-center gap-2 px-5 py-3.5 bg-[#1C1C21] border border-[#27272A] hover:bg-[#27272A] hover:border-[#3F3F46] text-slate-200 font-semibold rounded-xl text-xs tracking-wider uppercase transition shadow-lg hover:scale-[1.01] active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
                id="btn-export-gif"
              >
                <Download className="w-4 h-4 text-indigo-400" />
                <span>Export en GIF</span>
              </button>

              <button
                onClick={exportVideo}
                disabled={isExporting}
                className="flex items-center justify-center gap-2 px-5 py-3.5 bg-[#2E2E39] border border-indigo-500/10 hover:bg-[#3B3B4A] hover:border-indigo-500/25 text-white font-semibold rounded-xl text-xs tracking-wider uppercase transition shadow-lg hover:scale-[1.01] active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
                id="btn-export-video"
              >
                <Download className="w-4 h-4 text-violet-400" />
                <span>Export en Vidéo</span>
              </button>
            </div>
          </div>

          {/* GRID GALLERY OF ALL STEPS IN CONVERTED SEQUENCE */}
          <section className="bg-[#0B0B0D] border-t border-[#27272A] p-6" id="gallery-frames">
            <div className="max-w-5xl mx-auto space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-medium text-slate-300 flex items-center gap-2">
                  <Grid className="w-4 h-4 text-indigo-400" />
                  Séquençage Chronologique ({sequence.length} images)
                </h3>
                <span className="text-[10px] text-zinc-550">Cliquez sur une image pour l'inspecter</span>
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-2" id="sequence-frames-grid">
                {sequence.map((val, idx) => {
                  const isCurrent = idx === currentFrame;
                  const textVal = formatValue(val, settings.counter.padZeros, settings.counter.padLength, settings.counter.prefix, settings.counter.suffix);
                  
                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        setIsPlaying(false);
                        setCurrentFrame(idx);
                      }}
                      className={`relative aspect-square rounded-lg flex items-center justify-center overflow-hidden border-2 text-[10px] font-mono font-semibold transition ${
                        isCurrent 
                          ? 'border-indigo-500 ring-4 ring-indigo-500/10 scale-102 bg-indigo-950/10 text-indigo-300' 
                          : 'border-[#27272A] bg-[#1C1C21]/20 text-zinc-550 hover:border-[#3F3F46] hover:text-slate-300'
                      }`}
                      title={`Image ${idx + 1} - Valeur: ${textVal}`}
                    >
                      <span className="truncate max-w-full px-1">{textVal}</span>
                      <span className="absolute bottom-0 right-0 px-1 py-0.2 bg-slate-950/60 text-[8px] text-slate-500 rounded-tl-md">
                        #{idx + 1}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </main>
      </div>

      {/* COMPILATION SUCCESS MODAL */}
      <AnimatePresence>
        {exportedUrl && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#09090B]/90 backdrop-blur-md flex justify-center items-center p-4 z-50"
            id="success-modal"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="bg-[#1C1C21] border border-[#27272A] w-full max-w-md rounded-2xl overflow-hidden shadow-2xl relative"
            >
              <div className="bg-gradient-to-r from-[#1c1c24] to-[#141419] border-b border-[#27272A] p-5 text-center text-white" id="modal-header">
                <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500 animate-bounce mb-2" />
                <h3 className="font-semibold text-lg">Animation Compilée !</h3>
                <p className="text-xs text-slate-500 mt-1">Votre fichier média est disponible pour téléchargement</p>
              </div>

              <div className="p-6 space-y-5 text-center" id="modal-body">
                <div className="relative text-xs text-slate-400 flex flex-col items-center">
                  {exportType === 'gif' ? (
                    <img
                      src={exportedUrl}
                      alt="Exported Counter Preview"
                      className="max-h-[180px] rounded-lg border border-[#27272A] shadow"
                    />
                  ) : (
                    <video
                      src={exportedUrl}
                      controls
                      autoPlay
                      loop
                      className="max-h-[180px] rounded-lg border border-[#27272A] shadow bg-black"
                    />
                  )}
                  <span className="block text-[10px] text-zinc-500 mt-2">
                    Format: {exportType?.toUpperCase()} • {settings.aspectRatio} • Max {settings.baseWidth}px
                  </span>
                </div>

                <div className="flex gap-2">
                  <a
                    href={exportedUrl}
                    download={`compteur-${settings.counter.start}-vers-${settings.counter.end}.${exportType === 'gif' ? 'gif' : 'webm'}`}
                    className="flex-1 flex items-center justify-center gap-1.5 px-4 py-3 bg-indigo-600 text-white font-semibold text-sm rounded-xl hover:bg-indigo-500 transition transform hover:scale-[1.02] active:scale-95 shadow"
                    id="btn-download-media"
                  >
                    <Download className="w-4 h-4" />
                    <span>Sauvegarder</span>
                  </a>
                  <button
                    onClick={() => {
                      setExportedUrl(null);
                      setIsPlaying(true);
                    }}
                    className="flex-1 px-4 py-3 bg-[#2D2D35] hover:bg-[#3F3F46] text-slate-300 font-medium text-sm rounded-xl transition"
                    id="btn-continue-edit"
                  >
                    Continuer à modifier
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
