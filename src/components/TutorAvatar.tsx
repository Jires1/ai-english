import { useEffect, useRef, useState } from "react";
import { Tutor, TutorExpression } from "../types";

interface TutorAvatarProps {
  tutor: Tutor;
  className?: string;
  imageClassOverride?: string;
  /** Real-time smoothed speaking energy from 24kHz audio output (0..1) */
  speakingLevel?: number;
  /** Whether tutor is currently producing speech */
  isSpeaking?: boolean;
  /** Real-time learner mic energy (0..1) for attentive listening head nods */
  userLevel?: number;
  /** Facial expression signaled by the AI tutor */
  expression?: TutorExpression;
  /** Enable natural blinking and subtle living head motion */
  alive?: boolean;
}

export function TutorAvatar({
  tutor,
  className = "",
  imageClassOverride,
  speakingLevel = 0,
  isSpeaking = false,
  userLevel = 0,
  expression = "warm_smile",
  alive = false,
}: TutorAvatarProps) {
  const [failed, setFailed] = useState(false);
  const [isBlinking, setIsBlinking] = useState(false);
  const [mouthOpen, setMouthOpen] = useState(false);
  const [headPose, setHeadPose] = useState({ x: 0, y: 0, rotate: 0, scale: 1 });

  const frameRef = useRef<number | null>(null);
  const speakToggleRef = useRef(0);
  const nextBlinkAtRef = useRef(Date.now() + 2600 + Math.random() * 2000);
  const blinkEndAtRef = useRef(0);
  const doubleBlinkRef = useRef(false);

  // Refs so rAF reads fresh props without restarting loop
  const isSpeakingRef = useRef(isSpeaking);
  const speakingLevelRef = useRef(speakingLevel);
  const userLevelRef = useRef(userLevel);
  const expressionRef = useRef(expression);

  useEffect(() => {
    isSpeakingRef.current = isSpeaking;
  }, [isSpeaking]);

  useEffect(() => {
    speakingLevelRef.current = speakingLevel;
  }, [speakingLevel]);

  useEffect(() => {
    userLevelRef.current = userLevel;
  }, [userLevel]);

  useEffect(() => {
    expressionRef.current = expression;
  }, [expression]);

  // Preload all 3 consistent expression frames so switching is instant with zero flash
  useEffect(() => {
    setFailed(false);
    [tutor.imageUrl, tutor.speakingImageUrl, tutor.blinkImageUrl].forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, [tutor.imageUrl, tutor.speakingImageUrl, tutor.blinkImageUrl]);

  // Natural living FaceTime loop: blinking, lip-sync cadence, breathing, and emotional head poses
  useEffect(() => {
    if (!alive) {
      setIsBlinking(false);
      setMouthOpen(false);
      setHeadPose({ x: 0, y: 0, rotate: 0, scale: 1 });
      return;
    }

    const start = performance.now();

    const tick = (now: number) => {
      const elapsedSec = (now - start) / 1000;
      const clock = Date.now();
      const speaking = isSpeakingRef.current;
      const amp = speakingLevelRef.current;
      const uAmp = userLevelRef.current;
      const expr = expressionRef.current;

      // 1. Natural periodic eye blink (occasional double blink like a real person)
      if (blinkEndAtRef.current > 0) {
        if (clock >= blinkEndAtRef.current) {
          setIsBlinking(false);
          blinkEndAtRef.current = 0;
          if (doubleBlinkRef.current) {
            doubleBlinkRef.current = false;
            nextBlinkAtRef.current = clock + 160;
          } else {
            nextBlinkAtRef.current = clock + 2800 + Math.random() * 2800;
          }
        }
      } else if (clock >= nextBlinkAtRef.current && (!speaking || amp < 0.25)) {
        setIsBlinking(true);
        blinkEndAtRef.current = clock + 135;
        doubleBlinkRef.current = Math.random() < 0.22;
      }

      // 2. Audio-synced syllable mouth alternation (uses real output RMS envelope!)
      if (speaking) {
        if (amp > 0.14) {
          setMouthOpen(true);
        } else if (amp > 0.045) {
          // Subtle natural syllable chatter at medium energy
          if (now - speakToggleRef.current > 115) {
            speakToggleRef.current = now;
            setMouthOpen((prev) => !prev);
          }
        } else {
          setMouthOpen(false);
        }
      } else {
        setMouthOpen(false);
      }

      // 3. Organic webcam head motion, breathing, and emotional expression posture
      let targetX = Math.sin(elapsedSec * 0.48) * 2.4;
      let targetY = Math.sin(elapsedSec * 0.92) * 1.8;
      let targetRot = Math.sin(elapsedSec * 0.42) * 0.55;
      let targetScale = 1.01 + Math.sin(elapsedSec * 0.72) * 0.008;

      if (speaking) {
        // Lively expressive speaking sway & micro-nod synced to voice energy
        targetX += Math.sin(elapsedSec * 2.1) * 1.9 * Math.min(1, amp * 2 + 0.35);
        targetY += Math.sin(elapsedSec * 4.4) * (1.8 + amp * 3.8);
        targetRot += Math.sin(elapsedSec * 1.6) * (0.45 + amp * 0.95);
        targetScale += Math.min(0.028, amp * 0.04);
      } else if (uAmp > 0.08) {
        // Attentive listening nod when learner speaks!
        targetY += Math.sin(elapsedSec * 3.6) * 2.8;
        targetRot += Math.sin(elapsedSec * 1.1) * 0.9;
        targetScale += 0.012;
      }

      if (expr === "curious") {
        targetRot += 1.65;
        targetY -= 1.2;
      } else if (expr === "encouraging") {
        targetScale += 0.016;
        targetY -= 1.5;
      } else if (expr === "celebrating") {
        targetY += Math.sin(elapsedSec * 5.2) * 2.6;
        targetScale += 0.024;
      }

      setHeadPose({
        x: targetX,
        y: targetY,
        rotate: targetRot,
        scale: targetScale,
      });

      frameRef.current = requestAnimationFrame(tick);
    };

    frameRef.current = requestAnimationFrame(tick);
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [alive]);

  const initials = tutor.name.slice(0, 1).toUpperCase();
  const baseImgClass = `absolute inset-0 w-full h-full object-cover ${
    imageClassOverride || tutor.imageClassName
  }`;

  if (failed) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 flex items-center justify-center ${className}`}
      >
        <div className="text-center">
          <div className="font-display text-5xl font-semibold text-slate-200">
            {initials}
          </div>
          <div className="mt-2 text-sm text-slate-400">
            {tutor.name} · {tutor.city}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#131A23] ${className}`}>
      <div
        className="relative w-full h-full will-change-transform"
        style={
          alive
            ? {
                transform: `translate3d(${headPose.x.toFixed(2)}px, ${headPose.y.toFixed(2)}px, 0) rotate(${headPose.rotate.toFixed(2)}deg) scale(${headPose.scale.toFixed(4)})`,
              }
            : undefined
        }
      >
        {/* Base warm smile / idle frame */}
        <img
          src={tutor.imageUrl}
          alt={`${tutor.name}, tuteur d'anglais à ${tutor.city}`}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={baseImgClass}
        />

        {/* Speaking open-mouth & engaged eyebrows frame (driven by real audio RMS) */}
        {alive && (
          <img
            src={tutor.speakingImageUrl}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className={`${baseImgClass} transition-opacity duration-[65ms] ease-out ${
              mouthOpen && !isBlinking ? "opacity-100" : "opacity-0"
            }`}
          />
        )}

        {/* Natural mid-blink frame */}
        {alive && (
          <img
            src={tutor.blinkImageUrl}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className={`${baseImgClass} transition-opacity duration-[70ms] ease-out ${
              isBlinking ? "opacity-100" : "opacity-0"
            }`}
          />
        )}
      </div>

      {/* Subtle warm expression lighting bloom when encouraging or celebrating */}
      {alive && (expression === "celebrating" || expression === "encouraging") && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            background:
              expression === "celebrating"
                ? "radial-gradient(circle at 50% 35%, rgba(251,191,36,0.13), transparent 62%)"
                : "radial-gradient(circle at 50% 38%, rgba(56,189,248,0.10), transparent 60%)",
          }}
        />
      )}
    </div>
  );
}
