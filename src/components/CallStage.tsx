import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  Captions,
  MessageSquare,
  Send,
  Volume2,
  BookmarkPlus,
  Check,
  Loader2,
  Languages,
  Keyboard,
  X,
  Compass,
  HelpCircle,
  CheckCircle2,
  Circle,
} from "lucide-react";
import {
  CallConfig,
  CefrLevel,
  CorrectionMode,
  TranscriptEntry,
  TutorExpression,
  WordCoachCard,
} from "../types";
import {
  CORRECTION_MODES,
  LEVELS,
  getScenarioById,
  getTutorById,
} from "../data/tutors";
import {
  computeRms,
  downsampleTo16k,
  float32ToPcm16Base64,
  pcm16Base64ToFloat32,
  playTutorTts,
} from "../utils/audio";
import { formatDuration } from "../utils/storage";
import { TutorAvatar } from "./TutorAvatar";

interface CallStageProps {
  config: CallConfig;
  practicedFormulaIds: string[];
  onMarkFormulaPracticed: (formulaId: string) => void;
  onUpdateConfig: (patch: Partial<CallConfig>) => void;
  onHangUp: (transcript: TranscriptEntry[], durationSeconds: number) => void;
  onQuickSavePhrase: (english: string, french: string, example?: string, category?: string) => void;
}

type ConnectionState = "connecting" | "live" | "error" | "closed";

interface TranslateResult {
  english: string;
  french: string;
  spelling?: string;
  phoneticTip: string;
  alternative: string;
}

interface CoachTipResult {
  tipInFrench: string;
  suggestedReply: string;
  suggestedReplyFr: string;
}

const VALID_EXPRESSIONS: TutorExpression[] = [
  "warm_smile",
  "listening",
  "encouraging",
  "curious",
  "celebrating",
];

export function CallStage({
  config,
  practicedFormulaIds,
  onMarkFormulaPracticed,
  onUpdateConfig,
  onHangUp,
  onQuickSavePhrase,
}: CallStageProps) {
  const tutor = getTutorById(config.tutorId);
  const scenario = getScenarioById(config.scenarioId);
  const hasLessonFormulas = scenario.formulas.length > 0;

  const [connState, setConnState] = useState<ConnectionState>("connecting");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [micWarning, setMicWarning] = useState<string | null>(null);

  const [micMuted, setMicMuted] = useState(false);
  const [cameraOn, setCameraOn] = useState(config.startWithCamera);
  const [subtitlesOn, setSubtitlesOn] = useState(true);
  const [panelOpen, setPanelOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );
  const [panelTab, setPanelTab] = useState<"lesson" | "transcript" | "helper">(
    hasLessonFormulas ? "lesson" : "transcript"
  );
  const [composerOpen, setComposerOpen] = useState(false);
  const [draftText, setDraftText] = useState("");

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [tutorLevel, setTutorLevel] = useState(0);
  const [userLevel, setUserLevel] = useState(0);
  const [isTutorSpeaking, setIsTutorSpeaking] = useState(false);
  const [tutorExpression, setTutorExpression] = useState<TutorExpression>("warm_smile");
  const [activeWordCard, setActiveWordCard] = useState<WordCoachCard | null>(null);
  const [wordCardSaved, setWordCardSaved] = useState(false);

  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [liveCaption, setLiveCaption] = useState<{ role: "tutor" | "user"; text: string } | null>(
    null
  );
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [playingId, setPlayingId] = useState<string | null>(null);

  // FR -> EN spelling helper state
  const [helperQuery, setHelperQuery] = useState("");
  const [helperLoading, setHelperLoading] = useState(false);
  const [helperResult, setHelperResult] = useState<TranslateResult | null>(null);
  const [helperError, setHelperError] = useState<string | null>(null);

  // Coach tip state
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachTip, setCoachTip] = useState<CoachTipResult | null>(null);

  // Refs to avoid stale closures inside audio/video callbacks
  const wsRef = useRef<WebSocket | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAnalyserRef = useRef<AnalyserNode | null>(null);
  const analyserRafRef = useRef<number | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const camStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const videoTimerRef = useRef<number | null>(null);
  const nextStartTimeRef = useRef(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const micMutedRef = useRef(micMuted);
  const transcriptRef = useRef<TranscriptEntry[]>([]);
  const elapsedRef = useRef(0);
  const tutorSpeakTimeoutRef = useRef<number | null>(null);
  const expressionResetRef = useRef<number | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const endingRef = useRef(false);
  const connStateRef = useRef<ConnectionState>(connState);

  useEffect(() => {
    connStateRef.current = connState;
  }, [connState]);

  useEffect(() => {
    micMutedRef.current = micMuted;
  }, [micMuted]);

  useEffect(() => {
    transcriptRef.current = transcript;
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript]);

  useEffect(() => {
    elapsedRef.current = elapsedSeconds;
  }, [elapsedSeconds]);

  // Call timer when live
  useEffect(() => {
    if (connState !== "live") return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [connState]);

  const setTemporaryExpression = useCallback((expr: TutorExpression, durationMs = 4500) => {
    setTutorExpression(expr);
    if (expressionResetRef.current) {
      window.clearTimeout(expressionResetRef.current);
    }
    if (expr !== "warm_smile") {
      expressionResetRef.current = window.setTimeout(() => {
        setTutorExpression("warm_smile");
      }, durationMs);
    }
  }, []);

  // Real-time acoustic envelope polling from the 24kHz AnalyserNode for true lip-sync!
  useEffect(() => {
    const data = new Float32Array(256);
    let smoothed = 0;

    const poll = () => {
      const analyser = outputAnalyserRef.current;
      if (analyser && activeSourcesRef.current.size > 0) {
        analyser.getFloatTimeDomainData(data);
        const rms = computeRms(data);
        const scaled = Math.min(1, rms * 5.2);
        smoothed = smoothed * 0.48 + scaled * 0.52;
        setTutorLevel(smoothed);
      } else {
        smoothed *= 0.72;
        if (smoothed < 0.01) smoothed = 0;
        setTutorLevel(smoothed);
      }
      analyserRafRef.current = requestAnimationFrame(poll);
    };

    analyserRafRef.current = requestAnimationFrame(poll);
    return () => {
      if (analyserRafRef.current) cancelAnimationFrame(analyserRafRef.current);
    };
  }, []);

  const stopQueuedOutputAudio = useCallback(() => {
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {
        // already stopped
      }
    });
    activeSourcesRef.current.clear();
    if (outputAudioCtxRef.current) {
      nextStartTimeRef.current = outputAudioCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
    setIsTutorSpeaking(false);
    setTutorLevel(0);
  }, []);

  const schedulePcmPlayback = useCallback((base64Audio: string) => {
    const ctx = outputAudioCtxRef.current;
    const analyser = outputAnalyserRef.current;
    if (!ctx || !analyser) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const float32 = pcm16Base64ToFloat32(base64Audio);
    if (float32.length === 0) return;

    setIsTutorSpeaking(true);
    if (tutorSpeakTimeoutRef.current) {
      window.clearTimeout(tutorSpeakTimeoutRef.current);
    }

    const buffer = ctx.createBuffer(1, float32.length, 24000);
    buffer.copyToChannel(new Float32Array(float32), 0);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(analyser);

    const now = ctx.currentTime;
    const startAt = Math.max(now + 0.02, nextStartTimeRef.current);
    source.start(startAt);
    nextStartTimeRef.current = startAt + buffer.duration;

    activeSourcesRef.current.add(source);
    source.onended = () => {
      activeSourcesRef.current.delete(source);
      if (activeSourcesRef.current.size === 0) {
        tutorSpeakTimeoutRef.current = window.setTimeout(() => {
          if (activeSourcesRef.current.size === 0) {
            setIsTutorSpeaking(false);
          }
        }, 160);
      }
    };
  }, []);

  const appendTranscriptChunk = useCallback(
    (role: "tutor" | "user", chunk: string) => {
      if (!chunk) return;
      if (role === "tutor") {
        // Subtle organic expression reaction from spoken cues
        const lower = chunk.toLowerCase();
        if (lower.includes("bravo") || lower.includes("perfect") || lower.includes("excellent") || lower.includes("great job")) {
          setTemporaryExpression("celebrating", 3600);
        } else if (lower.includes("?")) {
          setTemporaryExpression("curious", 4000);
        }
      }
      setTranscript((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.role === role && Date.now() - last.timestamp < 12000) {
          const mergedText = `${last.text}${chunk}`;
          setLiveCaption({ role, text: mergedText });
          return [
            ...prev.slice(0, -1),
            { ...last, text: mergedText, timestamp: Date.now() },
          ];
        }
        const next: TranscriptEntry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          role,
          text: chunk.trimStart(),
          timestamp: Date.now(),
        };
        setLiveCaption({ role, text: next.text });
        return [...prev, next];
      });
    },
    [setTemporaryExpression]
  );

  // Camera stream management (independent from mic)
  useEffect(() => {
    let cancelled = false;

    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        camStreamRef.current = stream;
        if (videoElRef.current) {
          videoElRef.current.srcObject = stream;
          await videoElRef.current.play().catch(() => {});
        }

        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        videoTimerRef.current = window.setInterval(() => {
          const video = videoElRef.current;
          const ws = wsRef.current;
          if (!video || !ctx || !ws || ws.readyState !== WebSocket.OPEN) return;
          if (video.readyState < 2 || video.videoWidth === 0) return;
          const targetW = 480;
          const targetH = Math.round((video.videoHeight / video.videoWidth) * targetW);
          canvas.width = targetW;
          canvas.height = targetH;
          ctx.drawImage(video, 0, 0, targetW, targetH);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.65);
          const base64 = dataUrl.split(",")[1];
          if (base64) {
            ws.send(JSON.stringify({ type: "video", data: base64 }));
          }
        }, 1200);
      } catch {
        if (!cancelled) {
          setCameraOn(false);
          setMicWarning((prev) => prev || "Caméra indisponible — appel en audio seul.");
        }
      }
    };

    if (cameraOn) {
      startCamera();
    }

    return () => {
      cancelled = true;
      if (videoTimerRef.current) {
        window.clearInterval(videoTimerRef.current);
        videoTimerRef.current = null;
      }
      if (camStreamRef.current) {
        camStreamRef.current.getTracks().forEach((t) => t.stop());
        camStreamRef.current = null;
      }
      if (videoElRef.current) {
        videoElRef.current.srcObject = null;
      }
    };
  }, [cameraOn]);

  // Main WebSocket + Audio connection lifecycle
  const connectCall = useCallback(async () => {
    setConnState("connecting");
    setErrorMessage(null);
    setMicWarning(null);
    endingRef.current = false;

    // 1. Setup 24kHz playback context + AnalyserNode for lip-sync envelope
    const outCtx = new AudioContext({ sampleRate: 24000 });
    const analyser = outCtx.createAnalyser();
    analyser.fftSize = 256;
    analyser.connect(outCtx.destination);
    outputAudioCtxRef.current = outCtx;
    outputAnalyserRef.current = analyser;
    nextStartTimeRef.current = outCtx.currentTime;
    await outCtx.resume().catch(() => {});

    // 2. Capture microphone (graceful fallback to keyboard mode if denied)
    try {
      const micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      micStreamRef.current = micStream;

      const inCtx = new AudioContext({ sampleRate: 16000 });
      inputAudioCtxRef.current = inCtx;
      await inCtx.resume().catch(() => {});

      const source = inCtx.createMediaStreamSource(micStream);
      const processor = inCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (event) => {
        const ws = wsRef.current;
        if (!ws || ws.readyState !== WebSocket.OPEN) return;
        if (micMutedRef.current) {
          setUserLevel(0);
          return;
        }
        const raw = event.inputBuffer.getChannelData(0);
        const rms = computeRms(raw);
        setUserLevel(Math.min(1, rms * 6));
        const resampled = downsampleTo16k(raw, inCtx.sampleRate);
        const base64 = float32ToPcm16Base64(resampled);
        ws.send(JSON.stringify({ type: "audio", data: base64 }));
      };

      source.connect(processor);
      processor.connect(inCtx.destination);
    } catch {
      setMicMuted(true);
      setComposerOpen(true);
      setMicWarning(
        "Microphone non détecté ou refusé. Utilisez le bouton clavier pour écrire pendant l'appel."
      );
    }

    // 3. Connect WebSocket to server /live bridge
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(`${protocol}//${window.location.host}/live`);
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          type: "setup",
          tutorId: config.tutorId,
          scenarioId: config.scenarioId,
          level: config.level,
          correctionMode: config.correctionMode,
        })
      );
    };

    ws.onmessage = (event) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }

      if (msg.type === "ready") {
        setConnState("live");
      } else if (msg.type === "audio" && typeof msg.data === "string") {
        schedulePcmPlayback(msg.data);
      } else if (msg.type === "inputTranscript" && typeof msg.text === "string") {
        appendTranscriptChunk("user", msg.text);
      } else if (msg.type === "outputTranscript" && typeof msg.text === "string") {
        appendTranscriptChunk("tutor", msg.text);
      } else if (msg.type === "wordCard" && msg.card && typeof msg.card === "object") {
        setActiveWordCard(msg.card as WordCoachCard);
        setWordCardSaved(false);
        setTemporaryExpression("encouraging", 5000);
      } else if (msg.type === "expression" && typeof msg.expression === "string") {
        const expr = msg.expression as TutorExpression;
        if (VALID_EXPRESSIONS.includes(expr)) {
          setTemporaryExpression(expr, 5000);
        }
      } else if (msg.type === "formulaPracticed" && typeof msg.formulaId === "string") {
        onMarkFormulaPracticed(msg.formulaId);
        setTemporaryExpression("celebrating", 3000);
      } else if (msg.type === "interrupted") {
        stopQueuedOutputAudio();
      } else if (msg.type === "error") {
        setErrorMessage(
          typeof msg.message === "string"
            ? msg.message
            : "Connexion interrompue avec le tuteur IA."
        );
        setConnState("error");
      } else if (msg.type === "closed" && !endingRef.current) {
        setConnState("closed");
      }
    };

    ws.onerror = () => {
      if (!endingRef.current) {
        setErrorMessage("Impossible de joindre le serveur d'appel en direct.");
        setConnState("error");
      }
    };

    ws.onclose = () => {
      if (!endingRef.current && connStateRef.current !== "error") {
        setConnState((prev) => (prev === "error" ? prev : "closed"));
      }
    };
  }, [
    appendTranscriptChunk,
    config.correctionMode,
    config.level,
    config.scenarioId,
    config.tutorId,
    onMarkFormulaPracticed,
    schedulePcmPlayback,
    setTemporaryExpression,
    stopQueuedOutputAudio,
  ]);

  const teardownResources = useCallback(() => {
    endingRef.current = true;
    stopQueuedOutputAudio();
    if (tutorSpeakTimeoutRef.current) {
      window.clearTimeout(tutorSpeakTimeoutRef.current);
      tutorSpeakTimeoutRef.current = null;
    }
    if (expressionResetRef.current) {
      window.clearTimeout(expressionResetRef.current);
      expressionResetRef.current = null;
    }
    if (videoTimerRef.current) {
      window.clearInterval(videoTimerRef.current);
      videoTimerRef.current = null;
    }
    if (wsRef.current) {
      try {
        if (wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: "stop" }));
        }
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (camStreamRef.current) {
      camStreamRef.current.getTracks().forEach((t) => t.stop());
      camStreamRef.current = null;
    }
    if (inputAudioCtxRef.current) {
      inputAudioCtxRef.current.close().catch(() => {});
      inputAudioCtxRef.current = null;
    }
    if (outputAudioCtxRef.current) {
      outputAudioCtxRef.current.close().catch(() => {});
      outputAudioCtxRef.current = null;
      outputAnalyserRef.current = null;
    }
  }, [stopQueuedOutputAudio]);

  useEffect(() => {
    connectCall();
    return () => {
      teardownResources();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleHangUp = () => {
    const finalTranscript = [...transcriptRef.current];
    const duration = elapsedRef.current;
    teardownResources();
    onHangUp(finalTranscript, duration);
  };

  const handleSendTextMessage = (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleaned = draftText.trim();
    if (!cleaned || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ type: "text", text: cleaned }));
    setTranscript((prev) => [
      ...prev,
      {
        id: `user-${Date.now()}`,
        role: "user",
        text: cleaned,
        timestamp: Date.now(),
      },
    ]);
    setLiveCaption({ role: "user", text: cleaned });
    setDraftText("");
  };

  const handleAskForSpellingHelp = () => {
    setTemporaryExpression("encouraging", 4500);
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: "text",
          text: "Je bloque un peu. Peux-tu m'expliquer simplement en français, me donner le mot exact en anglais, l'épeler lettre par lettre et afficher la carte du mot ?",
        })
      );
    }
    setPanelOpen(true);
    setPanelTab("helper");
  };

  const handlePracticeFormula = (formulaId: string, en: string) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: "text",
          text: `Je veux pratiquer cette formule : "${en}". Prononce-la lentement et fais-moi répéter.`,
        })
      );
    }
    onMarkFormulaPracticed(formulaId);
  };

  const handleLiveConfigChange = (patch: { level?: CefrLevel; correctionMode?: CorrectionMode }) => {
    onUpdateConfig(patch);
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: "updateContext",
          tutorId: config.tutorId,
          scenarioId: config.scenarioId,
          level: patch.level || config.level,
          correctionMode: patch.correctionMode || config.correctionMode,
        })
      );
    }
  };

  const handleTranslateLine = async (entry: TranscriptEntry) => {
    if (entry.translationFr) return;
    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: entry.text,
          direction: "en-fr",
          level: config.level,
        }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as TranslateResult;
      setTranscript((prev) =>
        prev.map((item) =>
          item.id === entry.id ? { ...item, translationFr: data.french } : item
        )
      );
    } catch {
      // ignore transient error
    }
  };

  const handlePlayLine = async (entryId: string, text: string, slow = false) => {
    setPlayingId(`${entryId}-${slow}`);
    try {
      await playTutorTts(text, tutor.id, slow);
    } catch {
      // ignore
    } finally {
      setPlayingId(null);
    }
  };

  const handleSaveLine = async (entry: TranscriptEntry) => {
    if (savedIds.has(entry.id)) return;
    let fr = entry.translationFr || "";
    if (!fr) {
      try {
        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: entry.text, direction: "en-fr", level: config.level }),
        });
        if (res.ok) {
          const data = (await res.json()) as TranslateResult;
          fr = data.french;
        }
      } catch {
        // leave blank
      }
    }
    onQuickSavePhrase(entry.text.trim(), fr || "Expression de l'appel", entry.text.trim(), scenario.shortLabel);
    setSavedIds((prev) => new Set(prev).add(entry.id));
  };

  const handleHelperSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!helperQuery.trim()) return;
    setHelperLoading(true);
    setHelperError(null);
    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: helperQuery.trim(),
          direction: "fr-en",
          level: config.level,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur de traduction.");
      setHelperResult(data as TranslateResult);
    } catch (err) {
      setHelperError(err instanceof Error ? err.message : "Erreur de traduction.");
    } finally {
      setHelperLoading(false);
    }
  };

  const handleAskCoachTip = async () => {
    setCoachLoading(true);
    setHelperError(null);
    try {
      const res = await fetch("/api/coach-tip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript: transcriptRef.current.slice(-8),
          level: config.level,
          scenarioTitle: scenario.title,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur du coach.");
      setCoachTip(data as CoachTipResult);
    } catch (err) {
      setHelperError(err instanceof Error ? err.message : "Impossible d'obtenir un indice.");
    } finally {
      setCoachLoading(false);
    }
  };

  const handleSaySuggested = (englishText: string) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ type: "text", text: englishText }));
    setTranscript((prev) => [
      ...prev,
      {
        id: `user-${Date.now()}`,
        role: "user",
        text: englishText,
        timestamp: Date.now(),
      },
    ]);
    setLiveCaption({ role: "user", text: englishText });
  };

  const statusText =
    connState === "connecting"
      ? "Connexion en cours…"
      : connState === "error"
      ? "Erreur de connexion"
      : connState === "closed"
      ? "Appel terminé"
      : isTutorSpeaking
      ? `${tutor.name} parle`
      : micMuted
      ? "Micro coupé"
      : "À vous · FR ou EN";

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#070A0E] text-slate-100 overflow-hidden">
      {/* Slim FaceTime top header */}
      <div className="h-14 shrink-0 px-5 flex items-center justify-between border-b border-white/[0.06] bg-[#090D13]/90 backdrop-blur-md">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display text-base font-semibold text-white whitespace-nowrap">
            {tutor.name}
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="text-xs text-slate-400 truncate">
            {scenario.levelNumber
              ? `Niveau ${scenario.levelNumber} · ${scenario.title}`
              : scenario.title}
          </span>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <span
            className={`text-xs font-medium whitespace-nowrap ${
              connState === "error"
                ? "text-rose-400"
                : connState === "live"
                ? isTutorSpeaking
                  ? "text-sky-300"
                  : "text-emerald-400"
                : "text-slate-400"
            }`}
          >
            {statusText}
          </span>
          <span className="font-mono text-sm tabular-nums text-slate-200 min-w-[48px] text-right">
            {formatDuration(elapsedSeconds)}
          </span>
        </div>
      </div>

      {/* Main split area: Animated video stage + collapsible right drawer */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Video stage */}
        <div className="relative flex-1 min-w-0 flex items-center justify-center p-3 sm:p-5 bg-[#070A0E]">
          <div
            className="relative w-full h-full max-w-[1160px] rounded-2xl overflow-hidden bg-[#10161E] transition-shadow duration-150"
            style={{
              boxShadow: isTutorSpeaking
                ? `0 0 0 2px ${tutor.accentColor}90, 0 0 44px ${tutor.accentColor}26`
                : "0 0 0 1px rgba(255,255,255,0.08)",
            }}
          >
            {/* Photorealistic living tutor with real-time lip-sync, blinks, head motion & expressions */}
            <TutorAvatar
              tutor={tutor}
              alive={connState === "live" || connState === "connecting"}
              isSpeaking={isTutorSpeaking}
              speakingLevel={tutorLevel}
              userLevel={micMuted ? 0 : userLevel}
              expression={tutorExpression}
              className="absolute inset-0 w-full h-full"
            />

            {/* Measured bottom contrast scrim */}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/88 via-black/45 to-transparent pointer-events-none"
            />

            {/* Self-view Picture-in-Picture webcam */}
            <div className="absolute top-4 right-4 w-28 sm:w-40 aspect-[4/3] rounded-xl overflow-hidden border border-white/[0.18] bg-[#0B0F14]/90 shadow-2xl">
              {cameraOn ? (
                <video
                  ref={videoElRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover -scale-x-100"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 gap-1">
                  <VideoOff className="h-5 w-5" />
                  <span className="text-[11px]">Caméra off</span>
                </div>
              )}
              {!micMuted && (
                <div className="absolute inset-x-2 bottom-2 h-1 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-[width] duration-75"
                    style={{ width: `${Math.min(100, Math.round(userLevel * 100))}%` }}
                  />
                </div>
              )}
            </div>

            {/* Subtle real-time voice bar next to tutor name */}
            <div className="absolute top-4 left-4 flex items-center gap-2 rounded-lg bg-black/55 backdrop-blur-md px-3 py-1.5 text-xs text-white border border-white/[0.1]">
              <span className="font-medium">{tutor.name}</span>
              <span className="text-slate-300">· {tutor.city}</span>
              {isTutorSpeaking && (
                <span className="flex items-end gap-[2px] h-3 ml-1" aria-hidden="true">
                  {[0.55, 1, 0.78, 0.45].map((mult, idx) => (
                    <span
                      key={idx}
                      className="w-[2.5px] rounded-full bg-sky-400 transition-[height] duration-75"
                      style={{
                        height: `${Math.max(3, Math.round(Math.min(1, tutorLevel * 1.45) * 12 * mult))}px`,
                      }}
                    />
                  ))}
                </span>
              )}
            </div>

            {/* Live floating Word & Spelling Coach Card triggered by the AI tutor */}
            {activeWordCard && connState === "live" && (
              <div className="absolute left-4 top-16 sm:top-auto sm:bottom-28 max-w-[330px] rounded-2xl bg-[#090E15]/92 backdrop-blur-xl border border-sky-400/40 p-4 shadow-2xl space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-medium text-sky-400">
                      {activeWordCard.frenchWord}
                    </p>
                    <p className="font-display text-2xl font-semibold text-white leading-tight">
                      {activeWordCard.englishWord}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveWordCard(null)}
                    aria-label="Fermer la carte"
                    className="p-1 rounded-md text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {activeWordCard.spelling && (
                  <div className="rounded-lg bg-white/[0.06] px-3 py-2 font-mono text-sm tracking-[0.18em] text-sky-200 font-medium text-center">
                    {activeWordCard.spelling.replace(/-/g, " · ")}
                  </div>
                )}

                {activeWordCard.phoneticFr && (
                  <p className="text-xs text-slate-300">
                    Prononciation : <span className="italic text-white">« {activeWordCard.phoneticFr} »</span>
                  </p>
                )}

                {activeWordCard.exampleSentence && (
                  <p className="text-xs text-slate-400 italic">
                    « {activeWordCard.exampleSentence} »
                  </p>
                )}

                <div className="flex items-center gap-3 pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => handlePlayLine("wc", activeWordCard.englishWord, false)}
                    className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200 font-medium cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Écouter
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePlayLine("wc", activeWordCard.englishWord, true)}
                    className="text-slate-300 hover:text-white cursor-pointer"
                  >
                    Lent
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onQuickSavePhrase(
                        activeWordCard.englishWord,
                        activeWordCard.frenchWord,
                        activeWordCard.exampleSentence,
                        scenario.shortLabel
                      );
                      setWordCardSaved(true);
                    }}
                    className="ml-auto inline-flex items-center gap-1 text-emerald-300 hover:text-emerald-200 font-medium cursor-pointer"
                  >
                    {wordCardSaved ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Sauvé
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="h-3.5 w-3.5" />
                        Carnet
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Connection / Warning / Error states */}
            {connState === "connecting" && (
              <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3 text-center px-6">
                <Loader2 className="h-8 w-8 animate-spin text-sky-400" />
                <p className="font-display text-xl font-semibold text-white">
                  Appel de {tutor.name}…
                </p>
                <p className="text-sm text-slate-300 max-w-sm">
                  Préparation de la ligne audio et vidéo en direct.
                </p>
              </div>
            )}

            {connState === "error" && (
              <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex flex-col items-center justify-center gap-4 text-center px-6">
                <p className="font-display text-xl font-semibold text-rose-300">
                  L'appel n'a pas pu se connecter
                </p>
                <p className="text-sm text-slate-200 max-w-md">
                  {errorMessage || "Vérifiez votre connexion et réessayez."}
                </p>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      teardownResources();
                      connectCall();
                    }}
                    className="px-5 py-2.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-[#06121C] text-sm font-semibold cursor-pointer"
                  >
                    Réessayer
                  </button>
                  <button
                    type="button"
                    onClick={handleHangUp}
                    className="px-5 py-2.5 rounded-lg border border-white/20 text-white text-sm font-medium cursor-pointer hover:bg-white/10"
                  >
                    Retour au salon
                  </button>
                </div>
              </div>
            )}

            {micWarning && connState === "live" && (
              <div className="absolute top-16 left-4 max-w-xs rounded-lg bg-amber-950/90 border border-amber-500/40 px-3 py-2 text-xs text-amber-100">
                {micWarning}
              </div>
            )}

            {/* Live subtitles overlay */}
            {subtitlesOn && liveCaption && connState === "live" && (
              <div className="absolute inset-x-4 bottom-5 sm:inset-x-10 flex justify-center pointer-events-none">
                <div className="max-w-2xl rounded-xl bg-black/68 backdrop-blur-md border border-white/[0.1] px-4 py-2.5 text-center shadow-xl">
                  <p className="text-[11px] font-medium text-sky-300 mb-0.5">
                    {liveCaption.role === "tutor" ? tutor.name : "Vous"}
                  </p>
                  <p className="text-sm sm:text-base leading-snug text-white">
                    {liveCaption.text.slice(-220)}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Collapsible side drawer: Lesson Checklist / Transcript / Spelling & FR->EN Helper */}
        {panelOpen && (
          <aside className="fixed inset-x-0 bottom-[76px] top-14 z-30 flex flex-col bg-[#0B0F15] lg:static lg:inset-auto lg:z-auto lg:w-[376px] lg:shrink-0 border-l border-white/[0.07]">
            {/* Tabs */}
            <div className="h-12 px-4 flex items-center justify-between border-b border-white/[0.07]">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#121821]">
                {hasLessonFormulas && (
                  <button
                    type="button"
                    onClick={() => setPanelTab("lesson")}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                      panelTab === "lesson"
                        ? "bg-white text-[#0B0F14]"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    Leçon
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPanelTab("transcript")}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                    panelTab === "transcript"
                      ? "bg-white text-[#0B0F14]"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Texte
                </button>
                <button
                  type="button"
                  onClick={() => setPanelTab("helper")}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                    panelTab === "helper"
                      ? "bg-white text-[#0B0F14]"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Épeler / FR→EN
                </button>
              </div>
              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                aria-label="Fermer le panneau"
                className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {panelTab === "lesson" && hasLessonFormulas && (
              <div className="flex-1 min-h-0 overflow-y-auto subtle-scroll p-4 space-y-4">
                <div className="space-y-1">
                  <p className="text-xs font-mono text-sky-400">
                    Niveau {scenario.levelNumber} · {scenario.cefrTag}
                  </p>
                  <h2 className="font-display text-lg font-semibold text-white">
                    {scenario.title}
                  </h2>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {scenario.objective}
                  </p>
                </div>

                <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#101720] overflow-hidden">
                  {scenario.formulas.map((f, idx) => {
                    const done = practicedFormulaIds.includes(f.id);
                    return (
                      <div key={f.id} className="p-3.5 space-y-2">
                        <div className="flex items-start gap-2.5">
                          <button
                            type="button"
                            onClick={() => onMarkFormulaPracticed(f.id)}
                            aria-label="Marquer cette formule comme pratiquée"
                            className="shrink-0 mt-0.5 cursor-pointer"
                          >
                            {done ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                            ) : (
                              <Circle className="h-4 w-4 text-slate-600 hover:text-sky-400" />
                            )}
                          </button>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <p className="text-xs text-slate-500">
                              Formule {idx + 1}
                            </p>
                            <p
                              className={`text-sm font-medium leading-snug ${
                                done ? "text-emerald-200" : "text-white"
                              }`}
                            >
                              {f.en}
                            </p>
                            <p className="text-xs text-slate-400">{f.fr}</p>
                            <p className="text-[11px] text-slate-500 italic">
                              « {f.phoneticFr} »
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 pl-6 text-[11px]">
                          <button
                            type="button"
                            onClick={() => handlePlayLine(f.id, f.en, false)}
                            className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200 cursor-pointer"
                          >
                            <Volume2 className="h-3 w-3" />
                            Écouter
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePlayLine(f.id, f.en, true)}
                            className="text-slate-400 hover:text-white cursor-pointer"
                          >
                            Lent
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePracticeFormula(f.id, f.en)}
                            className="ml-auto text-slate-300 hover:text-sky-300 font-medium cursor-pointer"
                          >
                            Pratiquer →
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {panelTab === "transcript" && (
              <div className="flex-1 min-h-0 flex flex-col">
                <div className="flex-1 overflow-y-auto subtle-scroll p-4 space-y-4">
                  {transcript.length === 0 ? (
                    <div className="py-12 text-center space-y-2">
                      <MessageSquare className="h-6 w-6 text-slate-600 mx-auto" />
                      <p className="text-sm text-slate-400">
                        Les paroles de l'appel s'affichent ici en direct.
                      </p>
                      <p className="text-xs text-slate-500">
                        Parlez en français dès que vous cherchez un mot.
                      </p>
                    </div>
                  ) : (
                    transcript.map((entry) => {
                      const isTutor = entry.role === "tutor";
                      const isSaved = savedIds.has(entry.id);
                      return (
                        <div
                          key={entry.id}
                          className={`space-y-1.5 ${isTutor ? "" : "pl-6"}`}
                        >
                          <div className="flex items-center justify-between text-[11px] text-slate-500">
                            <span
                              className={
                                isTutor ? "text-sky-400 font-medium" : "text-slate-300 font-medium"
                              }
                            >
                              {isTutor ? tutor.name : "Vous"}
                            </span>
                            {isTutor && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handlePlayLine(entry.id, entry.text, false)}
                                  aria-label="Réécouter"
                                  className="p-1 rounded hover:bg-white/[0.08] text-slate-400 hover:text-sky-300 cursor-pointer"
                                >
                                  {playingId === `${entry.id}-false` ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <Volume2 className="h-3.5 w-3.5" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleTranslateLine(entry)}
                                  aria-label="Traduire en français"
                                  className="p-1 rounded hover:bg-white/[0.08] text-slate-400 hover:text-sky-300 cursor-pointer"
                                >
                                  <Languages className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSaveLine(entry)}
                                  aria-label="Ajouter au carnet"
                                  className="p-1 rounded hover:bg-white/[0.08] text-slate-400 hover:text-emerald-300 cursor-pointer"
                                >
                                  {isSaved ? (
                                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                                  ) : (
                                    <BookmarkPlus className="h-3.5 w-3.5" />
                                  )}
                                </button>
                              </div>
                            )}
                          </div>
                          <div
                            className={`rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                              isTutor
                                ? "bg-[#121923] text-slate-100 border border-white/[0.06]"
                                : "bg-sky-500/15 text-sky-50 border border-sky-400/20"
                            }`}
                          >
                            {entry.text}
                            {entry.translationFr && (
                              <p className="mt-2 pt-2 border-t border-white/[0.08] text-xs text-slate-400">
                                {entry.translationFr}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={transcriptEndRef} />
                </div>

                {/* Live level & correction adjuster */}
                <div className="border-t border-white/[0.07] p-4 space-y-3 bg-[#0D1219]">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-400">Rythme</span>
                    <div className="flex gap-1">
                      {LEVELS.map((l) => (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => handleLiveConfigChange({ level: l.id })}
                          className={`px-2 py-1 rounded text-[11px] font-mono cursor-pointer ${
                            config.level === l.id
                              ? "bg-white text-[#0B0F14] font-medium"
                              : "text-slate-400 hover:text-white bg-white/[0.04]"
                          }`}
                        >
                          {l.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-400">Correction</span>
                    <div className="flex gap-1">
                      {CORRECTION_MODES.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => handleLiveConfigChange({ correctionMode: m.id })}
                          className={`px-2 py-1 rounded text-[11px] cursor-pointer ${
                            config.correctionMode === m.id
                              ? "bg-white text-[#0B0F14] font-medium"
                              : "text-slate-400 hover:text-white bg-white/[0.04]"
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {panelTab === "helper" && (
              <div className="flex-1 min-h-0 overflow-y-auto subtle-scroll p-4 space-y-5">
                <form onSubmit={handleHelperSubmit} className="space-y-2.5">
                  <label
                    htmlFor="fr-helper-input"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Tapez un mot ou une phrase en français…
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="fr-helper-input"
                      type="text"
                      value={helperQuery}
                      onChange={(e) => setHelperQuery(e.target.value)}
                      placeholder="Ex : bibliothèque, boulangerie…"
                      className="flex-1 min-w-0 rounded-lg bg-[#121923] border border-white/[0.1] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                    />
                    <button
                      type="submit"
                      disabled={helperLoading || !helperQuery.trim()}
                      className="px-3 py-2 rounded-lg bg-sky-400 hover:bg-sky-300 text-[#06121C] text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {helperLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        "Épeler"
                      )}
                    </button>
                  </div>
                </form>

                {helperError && <p className="text-xs text-rose-300">{helperError}</p>}

                {helperResult && (
                  <div className="rounded-xl bg-[#121923] border border-white/[0.08] p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-lg font-display font-semibold text-white">
                        {helperResult.english}
                      </p>
                      <button
                        type="button"
                        onClick={() => handlePlayLine("helper", helperResult.english, false)}
                        aria-label="Écouter"
                        className="shrink-0 p-1.5 rounded-md hover:bg-white/[0.08] text-sky-400 cursor-pointer"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                    {helperResult.spelling && (
                      <div className="rounded-lg bg-white/[0.05] px-3 py-1.5 font-mono text-xs tracking-[0.16em] text-sky-200">
                        {helperResult.spelling.replace(/-/g, " · ")}
                      </div>
                    )}
                    {helperResult.phoneticTip && (
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {helperResult.phoneticTip}
                      </p>
                    )}
                    {helperResult.alternative && (
                      <p className="text-xs text-slate-500">
                        Variante : <span className="text-slate-300">{helperResult.alternative}</span>
                      </p>
                    )}
                    <div className="flex items-center gap-2 pt-1 text-xs">
                      <button
                        type="button"
                        onClick={() => handlePlayLine("helper", helperResult.english, true)}
                        className="text-slate-300 hover:text-white cursor-pointer"
                      >
                        Écouter lentement
                      </button>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <button
                        type="button"
                        onClick={() => handleSaySuggested(helperResult.english)}
                        className="font-medium text-sky-300 hover:text-sky-200 cursor-pointer"
                      >
                        Envoyer à {tutor.name}
                      </button>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <button
                        type="button"
                        onClick={() =>
                          onQuickSavePhrase(
                            helperResult.english,
                            helperResult.french || helperQuery.trim(),
                            helperResult.english,
                            "Épellation"
                          )
                        }
                        className="font-medium text-emerald-300 hover:text-emerald-200 cursor-pointer"
                      >
                        Sauver
                      </button>
                    </div>
                  </div>
                )}

                {/* Instant Coach Tip */}
                <div className="border-t border-white/[0.07] pt-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-300">
                      Coup de pouce du coach
                    </span>
                    <button
                      type="button"
                      onClick={handleAskCoachTip}
                      disabled={coachLoading}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-400 hover:text-sky-300 cursor-pointer disabled:opacity-60"
                    >
                      {coachLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Compass className="h-3.5 w-3.5" />
                      )}
                      Que répondre ?
                    </button>
                  </div>

                  {coachTip && (
                    <div className="rounded-xl bg-[#121923] border border-white/[0.08] p-4 space-y-2.5">
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {coachTip.tipInFrench}
                      </p>
                      <div className="pt-2 border-t border-white/[0.06] space-y-1">
                        <p className="text-sm font-medium text-white">
                          « {coachTip.suggestedReply} »
                        </p>
                        <p className="text-xs text-slate-400">
                          {coachTip.suggestedReplyFr}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => handlePlayLine("coach", coachTip.suggestedReply, false)}
                          className="inline-flex items-center gap-1 text-xs text-sky-300 hover:text-sky-200 cursor-pointer"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          Écouter
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaySuggested(coachTip.suggestedReply)}
                          className="text-xs text-slate-300 hover:text-white cursor-pointer"
                        >
                          Utiliser cette réponse
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Optional inline text input bar */}
      {composerOpen && (
        <form
          onSubmit={handleSendTextMessage}
          className="shrink-0 px-4 py-2.5 border-t border-white/[0.07] bg-[#0B0F15] flex items-center justify-center gap-2"
        >
          <input
            type="text"
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            placeholder={`Écrivez en français ou en anglais à ${tutor.name}…`}
            className="w-full max-w-2xl rounded-xl bg-[#131B25] border border-white/[0.12] px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
          />
          <button
            type="submit"
            disabled={!draftText.trim() || connState !== "live"}
            className="p-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-[#06121C] cursor-pointer disabled:opacity-40"
            aria-label="Envoyer"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      )}

      {/* Bottom FaceTime control dock */}
      <div className="shrink-0 px-3 py-3.5 bg-[#090D13] border-t border-white/[0.06] flex items-center justify-center">
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setMicMuted((m) => !m)}
            aria-label={micMuted ? "Activer le micro" : "Couper le micro"}
            className={`h-12 w-12 rounded-full flex items-center justify-center cursor-pointer transition-colors duration-150 ${
              micMuted
                ? "bg-white text-[#0B0F14]"
                : "bg-[#19222E] hover:bg-[#233040] text-white"
            }`}
          >
            {micMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={() => setCameraOn((c) => !c)}
            aria-label={cameraOn ? "Couper la caméra" : "Activer la caméra"}
            className={`h-12 w-12 rounded-full flex items-center justify-center cursor-pointer transition-colors duration-150 ${
              !cameraOn
                ? "bg-white text-[#0B0F14]"
                : "bg-[#19222E] hover:bg-[#233040] text-white"
            }`}
          >
            {cameraOn ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={handleAskForSpellingHelp}
            title="Je bloque sur un mot — m'expliquer en français et épeler"
            className="h-12 px-4 rounded-full bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
          >
            <HelpCircle className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Je bloque (FR)</span>
          </button>

          <button
            type="button"
            onClick={() => setSubtitlesOn((s) => !s)}
            aria-label={subtitlesOn ? "Masquer les sous-titres" : "Afficher les sous-titres"}
            className={`h-12 w-12 rounded-full flex items-center justify-center cursor-pointer transition-colors duration-150 ${
              subtitlesOn
                ? "bg-sky-400/20 text-sky-300 border border-sky-400/40"
                : "bg-[#19222E] hover:bg-[#233040] text-slate-300"
            }`}
          >
            <Captions className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => setComposerOpen((o) => !o)}
            aria-label="Écrire au clavier"
            className={`h-12 w-12 rounded-full flex items-center justify-center cursor-pointer transition-colors duration-150 ${
              composerOpen
                ? "bg-sky-400/20 text-sky-300 border border-sky-400/40"
                : "bg-[#19222E] hover:bg-[#233040] text-slate-300"
            }`}
          >
            <Keyboard className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => setPanelOpen((o) => !o)}
            aria-label="Afficher ou masquer la leçon et la transcription"
            className={`h-12 w-12 rounded-full flex items-center justify-center cursor-pointer transition-colors duration-150 ${
              panelOpen
                ? "bg-sky-400/20 text-sky-300 border border-sky-400/40"
                : "bg-[#19222E] hover:bg-[#233040] text-slate-300"
            }`}
          >
            <MessageSquare className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={handleHangUp}
            aria-label="Raccrocher et voir le bilan"
            className="h-12 px-5 rounded-full bg-rose-600 hover:bg-rose-500 text-white font-semibold text-sm inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors duration-150 ml-1"
          >
            <PhoneOff className="h-5 w-5" />
            <span className="hidden sm:inline">Raccrocher</span>
          </button>
        </div>
      </div>
    </div>
  );
}
