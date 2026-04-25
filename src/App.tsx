/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Camera, 
  Cpu, 
  Zap, 
  Search, 
  Activity, 
  AlertTriangle, 
  CheckCircle2, 
  Box, 
  Wind, 
  Radio, 
  Volume2,
  Mic,
  Database,
  Power,
  RotateCcw,
  Hand,
  Ruler
} from 'lucide-react';
import { HARDWARE_DATABASE } from './constants';
import { HardwareSpec, DetectionResult } from './types';
import { GoogleGenAI } from "@google/genai";

import * as ort from 'onnxruntime-web';
import { Hands, Results } from '@mediapipe/hands';
import { drawConnectors, drawLandmarks } from '@mediapipe/drawing_utils';
import { HAND_CONNECTIONS } from '@mediapipe/hands';

// --- AI Service ---
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// --- ONNX Placeholder ---
// In a real scenario, you would host the .onnx file and load it here
const loadModel = async () => {
  try {
    // const session = await ort.InferenceSession.create('/models/yolov26-tiny.onnx');
    // console.log("ONNX Model Loaded", session);
  } catch (e) {
    console.error("ONNX Load Error", e);
  }
};

async function getAiAdvice(component: string, problem: string) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are Hardware Jarvis, a Cyberpunk-themed hardware expert. A user has a ${component} with this problem: ${problem}. Provide a concise, expert solution in a technical, slightly futuristic tone. Keep it under 60 words.`,
    });
    return response.text;
  } catch (error) {
    console.error("AI Advice failed:", error);
    return "AI Uplink offline. Stick to local database protocols.";
  }
}

// --- Components ---

const GlassTooltip = ({ 
  spec, 
  onClose, 
  onSpeak 
}: { 
  spec: HardwareSpec; 
  onClose: () => void;
  onSpeak: (text: string) => void;
}) => {
  const [aiSolution, setAiSolution] = useState<string | null>(null);
  const [isConsulting, setIsConsulting] = useState(false);

  const handleConsultAi = async () => {
    setIsConsulting(true);
    const advice = await getAiAdvice(spec.name, spec.commonProblems[0].problem);
    setAiSolution(advice || null);
    setIsConsulting(false);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.9, x: -20 }}
      animate={{ opacity: 1, scale: 1, x: 0 }}
      exit={{ opacity: 0, scale: 0.9, x: -20 }}
      className="absolute top-10 left-10 w-80 cyber-card p-6 z-50 rounded-lg"
    >
      <div className="flex justify-between items-start mb-4">
        <div>
          <span className="text-[10px] mono text-cyan-500 uppercase tracking-widest bg-cyan-900/20 px-2 py-0.5 rounded border border-cyan-500/30 mb-1 inline-block">Hardware Module</span>
          <h3 className="text-xl font-bold mono neon-text">{spec.name}</h3>
        </div>
        <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors cursor-pointer">×</button>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2 text-xs uppercase mono opacity-80">
          {Object.entries(spec.specs).map(([key, value]) => (
            <React.Fragment key={key}>
              <div className="text-gray-400">{key}:</div>
              <div className="text-white">{value}</div>
            </React.Fragment>
          ))}
        </div>

        <div className="pt-4 border-t border-gray-800">
          <p className="text-xs font-bold text-red-400 uppercase mono mb-2 flex items-center gap-2">
            <AlertTriangle size={14} /> Diagnostic Alert
          </p>
          <p className="text-sm text-gray-300 italic mb-2">"{spec.commonProblems[0].problem}"</p>
          
          {aiSolution ? (
            <div className="p-3 bg-blue-900/20 rounded border border-blue-500/30">
              <p className="text-xs text-blue-300 mono leading-relaxed">{aiSolution}</p>
            </div>
          ) : (
            <button 
              onClick={handleConsultAi}
              disabled={isConsulting}
              className="w-full py-2 bg-blue-600/20 hover:bg-blue-600/40 text-blue-400 border border-blue-500/50 rounded flex items-center justify-center gap-2 text-xs uppercase mono transition-all cursor-pointer"
            >
              <Cpu size={14} className={isConsulting ? "animate-spin" : ""} />
              {isConsulting ? "Querying AI Logic..." : "Analyze Component"}
            </button>
          )}
        </div>

        <button 
          onClick={() => onSpeak(`${spec.name}. ${spec.category}. V RAM ${spec.specs.VRAM || 'Not specified'}.`)}
          className="w-full flex items-center justify-center gap-2 py-3 bg-cyan-600/20 hover:bg-cyan-600/40 border border-cyan-500/50 text-cyan-400 rounded-lg cursor-pointer transition-all uppercase mono text-xs font-bold"
        >
          <Volume2 size={16} /> Verbal Data Stream
        </button>
      </div>
    </motion.div>
  );
};

export default function App() {
  const [isScanning, setIsScanning] = useState(false);
  const [cameraActive, setCameraActive] = useState(true);
  const [detectedParts, setDetectedParts] = useState<HardwareSpec[]>([]);
  const [activeDetection, setActiveDetection] = useState<HardwareSpec | null>(null);
  const [isJarvisThinking, setIsJarvisThinking] = useState(false);
  const [drawingPoints, setDrawingPoints] = useState<{x: number, y: number}[]>([]);
  const [isAirSketchingEnabled, setIsAirSketchingEnabled] = useState(true);
  const airSketchingRef = useRef(true);
  const [isMeasurementEnabled, setIsMeasurementEnabled] = useState(false);
  const measurementRef = useRef(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handsRef = useRef<Hands | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const requestRef = useRef<number | null>(null);
  const pointsRef = useRef<{x: number, y: number}[]>([]);

  useEffect(() => {
    if (cameraActive) {
      startCamera();
    } else {
      stopCamera();
    }
    loadModel();
    initHands();

    return () => {
      stopCamera();
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [cameraActive]);

  const initHands = () => {
    const hands = new Hands({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
    });

    hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 1,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });

    hands.onResults((results: Results) => {
      if (canvasRef.current && videoRef.current) {
        const canvasCtx = canvasRef.current.getContext('2d');
        if (!canvasCtx) return;

        canvasCtx.save();
        canvasCtx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        
        // --- Air Drawing & Hand Tracking Logic ---
        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
          const landmarks = results.multiHandLandmarks[0];
          
          // --- Stable Proximity Detection ---
          // Use multiple pairs to stabilize hand size estimation
          const calcDist = (p1: any, p2: any) => Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
          const size1 = calcDist(landmarks[0], landmarks[5]); // Wrist to Index MCP
          const size2 = calcDist(landmarks[0], landmarks[17]); // Wrist to Pinky MCP
          const handSize = (size1 + size2) / 2;
          
          const isTooClose = handSize > 0.28; // Adjusted threshold
          
          const indexFinger = landmarks[8];
          const x = indexFinger.x * canvasRef.current.width;
          const y = indexFinger.y * canvasRef.current.height;
          
          if (!isTooClose && airSketchingRef.current) {
            pointsRef.current.push({ x, y });
            if (pointsRef.current.length > 120) pointsRef.current.shift();
            setDrawingPoints([...pointsRef.current]);
          }

          // Draw the full hand skeleton with depth indicator
          drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, {
            color: isTooClose ? '#ff3e3e' : '#00f2ff',
            lineWidth: isTooClose ? 1 : 2,
          });
          
          drawLandmarks(canvasCtx, landmarks, {
            color: isTooClose ? '#ff3e3e' : '#ffffff',
            lineWidth: 1,
            radius: (lm) => lm.index === 8 ? 6 : 2,
          });

          // Proximity Warning Overlay
          if (isTooClose) {
            canvasCtx.fillStyle = '#ff3e3e';
            canvasCtx.font = 'bold 14px "JetBrains Mono"';
            canvasCtx.shadowBlur = 4;
            canvasCtx.shadowColor = 'black';
            canvasCtx.fillText(">> RANGE ERROR: SUBJECT TOO CLOSE", x + 15, y - 5);
            canvasCtx.fillText(">> DRAWING SUSPENDED", x + 15, y + 15);
          } else {
            canvasCtx.fillStyle = '#00f2ff';
            canvasCtx.font = 'bold 10px "JetBrains Mono"';
            canvasCtx.fillText(`HAND LOCATED @ [${Math.round(x)}, ${Math.round(y)}]`, x + 15, y - 5);
            canvasCtx.fillText(airSketchingRef.current ? "TRACKING STABLE // DRAWING ACTIVE" : "TRACKING STABLE // SKETCH DISABLED", x + 15, y + 10);
          }

          // AR Measurement Tool
          if (measurementRef.current) {
            const thumb = landmarks[4];
            const tx = thumb.x * canvasRef.current.width;
            const ty = thumb.y * canvasRef.current.height;
            
            canvasCtx.beginPath();
            canvasCtx.moveTo(tx, ty);
            canvasCtx.lineTo(x, y);
            canvasCtx.strokeStyle = '#f59e0b'; // amber
            canvasCtx.lineWidth = 2;
            canvasCtx.setLineDash([5, 5]);
            canvasCtx.stroke();
            canvasCtx.setLineDash([]);
            
            canvasCtx.beginPath();
            canvasCtx.arc(tx, ty, 4, 0, 2 * Math.PI);
            canvasCtx.arc(x, y, 4, 0, 2 * Math.PI);
            canvasCtx.fillStyle = '#f59e0b';
            canvasCtx.fill();
            
            const pxDistance = Math.sqrt(Math.pow(tx - x, 2) + Math.pow(ty - y, 2));
            const handSizePx = handSize * canvasRef.current.width;
            const estimatedMm = (pxDistance / handSizePx) * 100; // rough mapping
            
            const midX = (tx + x) / 2;
            const midY = (ty + y) / 2;
            
            canvasCtx.fillStyle = '#f59e0b';
            canvasCtx.font = 'bold 12px "JetBrains Mono"';
            canvasCtx.shadowBlur = 4;
            canvasCtx.shadowColor = 'black';
            canvasCtx.fillText(`[ ${estimatedMm.toFixed(1)} mm ]`, midX + 15, midY);
          }
        } else {
          // Fade out points slowly when no hand detected
          if (pointsRef.current.length > 0 && Math.random() > 0.8) {
            pointsRef.current.shift();
            setDrawingPoints([...pointsRef.current]);
          }
        }

        // Render Persistent Trail
        if (pointsRef.current.length > 1) {
          canvasCtx.beginPath();
          canvasCtx.strokeStyle = '#ffffff';
          canvasCtx.lineWidth = 4;
          canvasCtx.lineJoin = 'round';
          canvasCtx.lineCap = 'round';
          canvasCtx.shadowBlur = 5;
          canvasCtx.shadowColor = 'rgba(255, 255, 255, 0.5)';
          
          canvasCtx.moveTo(pointsRef.current[0].x, pointsRef.current[0].y);
          for (let i = 1; i < pointsRef.current.length; i++) {
            canvasCtx.lineTo(pointsRef.current[i].x, pointsRef.current[i].y);
          }
          canvasCtx.stroke();
        }

        canvasCtx.restore();
      }
    });

    handsRef.current = hands;
  };

  const processVideo = useCallback(async () => {
    if (videoRef.current && cameraActive) {
      if (videoRef.current.readyState === 4) {
        if (handsRef.current) await handsRef.current.send({ image: videoRef.current });
      }
    }
    requestRef.current = requestAnimationFrame(processVideo);
  }, [cameraActive]);

  useEffect(() => {
    if (cameraActive) {
      requestRef.current = requestAnimationFrame(processVideo);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [processVideo, cameraActive]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 }
        } 
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          if (videoRef.current && canvasRef.current) {
            canvasRef.current.width = videoRef.current.videoWidth;
            canvasRef.current.height = videoRef.current.videoHeight;
          }
          videoRef.current?.play().catch(console.error);
        };
      }
    } catch (err) {
      console.error("Camera access denied:", err);
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const toggleCamera = () => {
    setCameraActive(!cameraActive);
  };

  const [scanStatus, setScanStatus] = useState<'idle' | 'scanning' | 'success' | 'fail'>('idle');
  const [phoneBox, setPhoneBox] = useState<{ x: number, y: number, w: number, h: number, label: string } | null>(null);

  const captureFrame = () => {
    if (!videoRef.current) return null;
    const canvas = document.createElement('canvas');
    // Scale down image to avoid payload limits and proxy XHR errors
    const targetWidth = 640;
    const scale = targetWidth / videoRef.current.videoWidth;
    canvas.width = targetWidth;
    canvas.height = videoRef.current.videoHeight * scale;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    // Reduce JPEG quality slightly to compress base64 size
    return canvas.toDataURL('image/jpeg', 0.6).split(',')[1];
  };

  const analyzeScene = async (base64Image: string) => {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            parts: [
              { text: `Analyze this image for Hardware Jarvis HUD. 
              1. Identify the most prominent hardware component or mobile phone.
              2. If it's a mobile phone, provide its Brand and Model.
              3. Provide normalized bounding box coordinates for the object in the format: [ymin, xmin, ymax, xmax].
              4. Return JSON format: { "id": string, "name": string, "category": "Phone" | "GPU" | "CPU" | etc, "bbox": [number, number, number, number] }. 
              If nothing found, return { "error": "Nothing found" }.` },
              { inlineData: { mimeType: "image/jpeg", data: base64Image } }
            ]
          }
        ],
        config: { responseMimeType: "application/json" }
      });
      
      const result = JSON.parse(response.text);
      if (result.error) return null;

      // Map to database if possible
      const foundInDb = HARDWARE_DATABASE.find(h => 
        h.name.toLowerCase().includes(result.name.toLowerCase()) || 
        result.name.toLowerCase().includes(h.name.toLowerCase())
      );

      return {
        ...result,
        dbMatch: foundInDb
      };
    } catch (error) {
      console.error("Scene analysis failed:", error);
      return null;
    }
  };

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (cameraActive) {
      interval = setInterval(async () => {
        setIsScanning(true);
        setScanStatus('scanning');
        setPhoneBox(null);
        
        const frame = captureFrame();
        if (!frame) {
           setIsScanning(false);
           setScanStatus('idle');
           return;
        }

        const result = await analyzeScene(frame);
        if (result) {
          const hardware = result.dbMatch || {
            id: result.id || "detected-item",
            name: result.name,
            category: result.category || "Other",
            specs: { "AI Confidence": "High", "Type": result.category },
            commonProblems: [{ problem: "Generic wear and tear", solution: "Perform full diagnostic" }],
            compatibilityTags: ["generic"]
          };

          setDetectedParts(prev => {
            if (prev.find(p => p.id === hardware.id)) return prev;
            return [...prev, hardware];
          });
          setActiveDetection(hardware);
          setScanStatus('success');

          if (result.bbox) {
            // BBox from Gemini is [ymin, xmin, ymax, xmax]
            const [ymin, xmin, ymax, xmax] = result.bbox;
            setPhoneBox({
              y: ymin / 10,
              x: xmin / 10,
              w: (xmax - xmin) / 10,
              h: (ymax - ymin) / 10,
              label: hardware.name
            });
          }

          speak(`Hardware identified: ${hardware.name}`);
        } else {
          // Fallback or Fail
          setScanStatus('fail');
          setActiveDetection(null);
        }
        setIsScanning(false);
      }, 10000); // Trigger auto scan every 10 seconds
    }
    return () => {
      if (interval) clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraActive]);

  const speak = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.pitch = 0.8; // Deep robotic voice
      utterance.rate = 1.0;
      utterance.onstart = () => setIsJarvisThinking(true);
      utterance.onend = () => setIsJarvisThinking(false);
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white flex flex-col md:flex-row overflow-hidden selection:bg-cyan-500/30">
      {/* --- Main Workspace --- */}
      <main className="flex-1 relative flex flex-col">
        {/* HUD Header */}
        <header className="p-4 border-b border-gray-800/50 flex justify-between items-center z-40 bg-[#050505]/80 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded bg-cyan-600/20 border border-cyan-500/50 flex items-center justify-center">
              <Box className="text-cyan-400" size={20} />
            </div>
            <div>
              <h1 className="text-lg font-bold mono neon-text tracking-widest">HARDWARE JARVIS <span className="text-xs font-normal opacity-50 px-2 border border-gray-700 rounded ml-2">v26.04-ALPHA</span></h1>
              <p className="text-[10px] mono text-gray-500 uppercase flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse" /> Sensor Matrix: Active
              </p>
            </div>
          </div>
          <div className="flex items-center gap-6 text-[10px] mono uppercase text-gray-400">
            <div className="flex flex-col items-end">
              <span>CPU COMPUTE</span>
              <span className="text-cyan-400">14% LOAD</span>
            </div>
            <div className="flex flex-col items-end">
              <span>THERMALS</span>
              <span className="text-emerald-400">32°C OPTIMAL</span>
            </div>
          </div>
        </header>

        {/* Video Stage */}
        <div className="flex-1 bg-black relative overflow-hidden group">
          {cameraActive ? (
            <>
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                muted
                className="w-full h-full object-cover opacity-80"
              />
              <canvas 
                ref={canvasRef}
                className="absolute inset-0 w-full h-full object-cover z-20 pointer-events-none"
                width={1280}
                height={720}
              />
            </>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-[#050505] text-gray-700">
              <Power size={64} className="mb-4 opacity-20" />
              <p className="mono text-sm uppercase tracking-[0.3em] font-bold">Optical Link Terminated</p>
              <p className="mono text-[10px] mt-2 opacity-50">STBY_V_FEED_OFFLINE</p>
            </div>
          )}
          
          {/* Scanline Overlay */}
          <div className="absolute inset-0 pointer-events-none opacity-30 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] bg-repeat" />
          <div className="absolute inset-0 pointer-events-none border-[20px] border-black/20" />
          
          {isScanning && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
               <div className="scanline animate-scan" />
               <div className="absolute top-1/2 left-0 w-full h-[1px] bg-cyan-500/50 shadow-[0_0_15px_cyan] animate-pulse" />
               <div className="absolute top-0 left-1/2 w-[1px] h-full bg-cyan-500/20" />
            </div>
          )}

          <AnimatePresence>
            {scanStatus === 'fail' && (
              <motion.div 
                initial={{ opacity: 0, scale: 1.1 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex items-center justify-center pointer-events-none z-30"
              >
                 <div className="p-8 border-2 border-red-500/50 bg-red-900/10 backdrop-blur-md rounded-lg flex flex-col items-center">
                    <AlertTriangle size={48} className="text-red-500 mb-4 animate-bounce" />
                    <h2 className="text-2xl font-black mono text-red-500 tracking-[0.5em] mb-2">NOTHING FOUND</h2>
                    <p className="text-xs mono text-red-400 opacity-70 uppercase">Re-adjust sensor angle and retry scan</p>
                 </div>
              </motion.div>
            )}

            {activeDetection && (
              <>
                {/* Bounding Box Wrapper */}
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 pointer-events-none"
                >
                  <div 
                    className="absolute border-2 border-cyan-500 shadow-[0_0_30px_rgba(0,242,255,0.4)] rounded-lg transition-all duration-700"
                    style={phoneBox ? {
                      top: `${phoneBox.y}%`,
                      left: `${phoneBox.x}%`,
                      width: `${phoneBox.w}%`,
                      height: `${phoneBox.h}%`,
                    } : {
                      top: '50%',
                      left: '50%',
                      transform: 'translate(-50%, -50%)',
                      width: '12rem',
                      height: '12rem',
                    }}
                  >
                    <div className="absolute -top-7 left-0 flex flex-col gap-1">
                       <div className="text-[10px] mono bg-cyan-500 text-black px-2 py-0.5 rounded font-bold uppercase w-fit">
                         {phoneBox ? phoneBox.label : `${activeDetection.category} Identified`}
                       </div>
                    </div>
                    {/* Corners */}
                    <div className="absolute -top-1 -left-1 w-4 h-4 border-t-4 border-l-4 border-cyan-300" />
                    <div className="absolute -top-1 -right-1 w-4 h-4 border-t-4 border-r-4 border-cyan-300" />
                    <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-4 border-l-4 border-cyan-300" />
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-4 border-r-4 border-cyan-300" />
                  </div>
                </motion.div>

                <div 
                  className="absolute z-50 pointer-events-auto"
                  style={phoneBox ? {
                    top: `min(calc(${phoneBox.y}% + 2rem), 70%)`,
                    left: `min(calc(${phoneBox.x}% + 2rem), 60%)`,
                  } : {
                    top: '2.5rem',
                    left: '2.5rem'
                  }}
                >
                  <GlassTooltip 
                    spec={activeDetection} 
                    onClose={() => {
                       setActiveDetection(null);
                       setPhoneBox(null);
                    }}
                    onSpeak={speak}
                  />
                </div>
              </>
            )}
          </AnimatePresence>

          {/* Boot sequence / Messages */}
          <div className="absolute bottom-6 left-6 p-4 bio-card border border-gray-800/80 bg-black/40 backdrop-blur-sm rounded mono text-xs">
             <div className="flex items-center gap-2 mb-2">
                <Radio size={14} className="text-cyan-400 animate-pulse" />
                <span className="text-gray-400 tracking-widest uppercase">System Logs</span>
             </div>
             <div className={`mono font-bold tracking-widest ${
                scanStatus === 'scanning' ? 'text-cyan-500 animate-pulse' :
                scanStatus === 'fail' ? 'text-red-500' :
                scanStatus === 'success' ? 'text-emerald-500' : 'text-gray-500'
             }`}>
                {scanStatus === 'scanning' && "> ANALYZING NEURAL DATA..."}
                {scanStatus === 'fail' && "> ERROR: NOTHING FOUND"}
                {scanStatus === 'success' && "> MATCH CONFIRMED"}
                {scanStatus === 'idle' && "> STANDBY MODE"}
             </div>
             {detectedParts.length > 0 && (
                <div className="text-gray-500 mt-1">
                   {detectedParts.length} MODULES CACHED IN LOCAL BUFFER
                </div>
             )}
          </div>
        </div>

        {/* Action Bar */}
        <div className="p-6 border-t border-gray-800 bg-[#070707] flex justify-center gap-6 z-40">
          <button 
            onClick={toggleCamera}
            className={`flex items-center justify-center w-14 h-14 rounded-full border transition-all cursor-pointer ${
              cameraActive 
              ? 'bg-emerald-600/10 border-emerald-500/50 text-emerald-400' 
              : 'bg-red-600/10 border-red-500/50 text-red-400'
            }`}
            title={cameraActive ? "Kill Camera Feed" : "Initialize Camera Feed"}
          >
            <Power size={24} />
          </button>

          <button 
            className="flex items-center justify-center w-14 h-14 rounded-full border border-gray-800 bg-gray-900/50 text-gray-500 hover:text-cyan-400 hover:border-cyan-500/50 transition-all cursor-pointer"
            onClick={() => {
              setDetectedParts([]);
              setActiveDetection(null);
            }}
            title="Wipe Inventory"
          >
            <RotateCcw size={24} />
          </button>

          <button 
            className="flex items-center justify-center w-14 h-14 rounded-full border border-gray-800 bg-gray-900/50 text-gray-500 hover:text-white hover:border-white transition-all cursor-pointer"
            onClick={() => {
              pointsRef.current = [];
              setDrawingPoints([]);
            }}
            title="Clear Air Sketch"
          >
            <Hand size={24} />
          </button>

          <button 
            className={`flex items-center justify-center w-14 h-14 rounded-full border transition-all cursor-pointer ${
              isAirSketchingEnabled 
              ? 'bg-cyan-600/10 border-cyan-500/50 text-cyan-400' 
              : 'bg-gray-800/50 border-gray-700 text-gray-500'
            }`}
            onClick={() => {
              const newVal = !isAirSketchingEnabled;
              setIsAirSketchingEnabled(newVal);
              airSketchingRef.current = newVal;
            }}
            title={isAirSketchingEnabled ? "Disable Air Sketch" : "Enable Air Sketch"}
          >
            <Activity size={24} />
          </button>

          <button 
            className={`flex items-center justify-center w-14 h-14 rounded-full border transition-all cursor-pointer ${
              isMeasurementEnabled 
              ? 'bg-amber-600/10 border-amber-500/50 text-amber-500' 
              : 'bg-gray-800/50 border-gray-700 text-gray-500'
            }`}
            onClick={() => {
              const newVal = !isMeasurementEnabled;
              setIsMeasurementEnabled(newVal);
              measurementRef.current = newVal;
            }}
            title={isMeasurementEnabled ? "Disable AR Measurement" : "Enable AR Measurement"}
          >
            <Ruler size={24} />
          </button>
        </div>
      </main>

      {/* --- Sidebar: Compatibility Hub --- */}
      <aside className="w-full md:w-96 border-l border-gray-800 bg-[#080808] flex flex-col">
        <div className="flex-1 overflow-y-auto p-6 space-y-4 border-t border-gray-800">
          <h3 className="text-[10px] mono text-gray-500 uppercase tracking-tighter">Detected Inventory</h3>
          
          <AnimatePresence mode="popLayout">
            {detectedParts.length === 0 ? (
              <div className="h-32 border border-dashed border-gray-800 rounded-lg flex items-center justify-center text-xs mono text-gray-600 uppercase">
                Zero modules found
              </div>
            ) : (
              detectedParts.map((part) => (
                <motion.div 
                   key={part.id}
                   layout
                   initial={{ x: 20, opacity: 0 }}
                   animate={{ x: 0, opacity: 1 }}
                   className="p-4 cyber-card rounded border-l-4 border-l-cyan-500 group relative cursor-pointer"
                   onClick={() => setActiveDetection(part)}
                >
                  <div className="flex justify-between items-start">
                     <div>
                        <span className="text-[10px] mono text-cyan-500/60 uppercase">{part.category}</span>
                        <h4 className="text-sm font-bold mono group-hover:text-cyan-400 transition-colors uppercase">{part.name}</h4>
                     </div>
                     <CheckCircle2 size={16} className="text-emerald-500" />
                  </div>
                  
                  <div className="mt-3 flex flex-wrap gap-1">
                     {part.compatibilityTags.map(tag => (
                        <span key={tag} className="px-1.5 py-0.5 bg-gray-900 text-[8px] mono text-gray-500 rounded border border-gray-800 uppercase">
                           {tag}
                        </span>
                     ))}
                  </div>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>

        {/* Jarvis Status */}
        <div className="p-6 border-t border-gray-800 bg-[#0a0a0a]">
           <div className={`p-4 rounded-lg flex items-center gap-4 border transition-all ${isJarvisThinking ? 'border-cyan-500 bg-cyan-900/10' : 'border-gray-800 bg-black/40'}`}>
              <div className="relative">
                 {isJarvisThinking ? (
                    <div className="absolute inset-0 scale-150 blur-md bg-cyan-500/50 rounded-full animate-pulse" />
                 ) : null}
                 <div className={`w-10 h-10 rounded-full flex items-center justify-center border ${isJarvisThinking ? 'border-cyan-500 bg-cyan-500' : 'border-gray-700 bg-gray-800'}`}>
                    <Mic size={18} className={isJarvisThinking ? 'text-black' : 'text-gray-500'} />
                 </div>
              </div>
              <div>
                 <div className="text-[10px] mono text-gray-500 uppercase">Audio Processor</div>
                 <div className="text-xs mono font-bold uppercase">
                    {isJarvisThinking ? "Streaming Voice Protocol..." : "Voice Link Standby"}
                 </div>
              </div>
           </div>
        </div>
      </aside>
    </div>
  );
}
