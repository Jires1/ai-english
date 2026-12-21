import "dotenv/config";
import http from "http";
import path from "path";
import fs from "fs";
import express, { Request, Response } from "express";
import { WebSocketServer, WebSocket } from "ws";
import {
  FunctionDeclaration,
  GoogleGenAI,
  LiveServerMessage,
  Modality,
  Type,
} from "@google/genai";

const PORT = Number(process.env.PORT) || 3000;
const apiKey = process.env.GEMINI_API_KEY;

// Shared standard Interactions client (gemini-helium)
const ai = new GoogleGenAI({
  apiKey,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

// Dedicated v1beta client for Live API (gemini-4-live)
const liveAi = new GoogleGenAI({
  apiKey,
  apiVersion: "v1beta",
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

// Dedicated v1beta client for Text-to-Speech (gemini-3.8-flash-lite-tts)
const audioAi = new GoogleGenAI({
  apiKey,
  apiVersion: "v1beta",
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

interface TutorProfile {
  name: string;
  city: string;
  accent: string;
  voiceName: string;
  persona: string;
}

const TUTORS: Record<string, TutorProfile> = {
  claire: {
    name: "Claire",
    city: "London",
    accent: "British English",
    voiceName: "Zephyr",
    persona:
      "You are Claire, a warm, patient, encouraging English tutor calling from your flat in London. You speak crystal-clear British English and love helping French speakers build confidence from scratch.",
  },
  marcus: {
    name: "Marcus",
    city: "New York",
    accent: "American English",
    voiceName: "Puck",
    persona:
      "You are Marcus, an encouraging, sharp, pragmatic English coach calling from your studio in New York. You speak clear, confident American English and excel at career coaching, interviews, storytelling, and crisp natural phrasing.",
  },
  sofia: {
    name: "Sofia",
    city: "San Francisco",
    accent: "American English",
    voiceName: "Kore",
    persona:
      "You are Sofia, an upbeat, expressive, culturally curious English tutor calling from sunny San Francisco. You speak relaxed, everyday American English and love chatting about travel, food, movies, daily life, and culture.",
  },
};

const SCENARIO_PROMPTS: Record<string, string> = {
  level_1_intro:
    "GUIDED LESSON — Niveau 1 (A1.1) : Apprendre à se présenter. You are actively teaching a beginner how to introduce themselves in English step by step. Teach these 5 formulas in order (one at a time, never dump all at once): 1) [id: l1_hello] 'Hi! Nice to meet you.' (Salut ! Enchanté). 2) [id: l1_name] 'My name is… / I'm…' (Je m'appelle…). 3) [id: l1_from] 'I'm from France. I live in…' (Je viens de France. J'habite à…). 4) [id: l1_work] 'I work as a… / I'm a student.' (Je travaille comme… / Je suis étudiant). 5) [id: l1_you] 'What about you?' (Et vous ?). For each formula: explain briefly in friendly French, say the English phrase clearly and slowly, call showWordCard for key words if helpful, ask the learner to repeat it, praise warmly, call markFormulaPracticed with its id once they try it, then move to the next! Finish with a short fun roleplay combining all 5.",
  level_2_polite:
    "GUIDED LESSON — Niveau 2 (A1.2) : Comprendre, épeler & politesse. Teach these 5 rescue phrases one by one: 1) [id: l2_slow] 'Could you speak a bit slower, please?'. 2) [id: l2_repeat] 'Sorry, I didn't catch that.'. 3) [id: l2_how_say] 'How do you say… in English?'. 4) [id: l2_spell] 'How do you spell that word?'. 5) [id: l2_mean] 'What does that mean?'. Explain briefly in French, pronounce slowly, have the learner repeat and practice with real French words, call showWordCard to display spelling, and call markFormulaPracticed when they practice each one.",
  level_3_daily:
    "GUIDED LESSON — Niveau 3 (A1.3) : Parler de sa journée & ses goûts. Teach these 4 formulas one by one: 1) [id: l3_usually] 'In the morning, I usually…'. 2) [id: l3_like] 'I really like / I enjoy…'. 3) [id: l3_not_fan] 'I'm not a big fan of…'. 4) [id: l3_free_time] 'In my free time, I like to…'. Prompt the learner to adapt each formula to their own real life, gently help in French if they look for a word, call showWordCard when teaching a new word, and call markFormulaPracticed as they complete each.",
  level_4_cafe:
    "GUIDED LESSON — Niveau 4 (A2.1) : Commander au café & restaurant. Teach these 4 formulas step by step before doing a café roleplay: 1) [id: l4_order] 'Could I have a…, please?'. 2) [id: l4_togo] 'For here or to go?'. 3) [id: l4_recommend] 'What do you recommend?'. 4) [id: l4_bill] 'Could I get the bill, please?'. Use markFormulaPracticed as each is practiced and showWordCard for tricky vocabulary.",
  level_5_travel:
    "GUIDED LESSON — Niveau 5 (A2.2) : Aéroport, hôtel & s'orienter. Teach these 4 formulas step by step: 1) [id: l5_res] 'I have a reservation under…'. 2) [id: l5_where] 'Excuse me, how do I get to…?'. 3) [id: l5_gate] 'Which gate does my flight leave from?'. 4) [id: l5_included] 'Is breakfast included?'. Practice each one interactively and call markFormulaPracticed.",
  level_6_past:
    "GUIDED LESSON — Niveau 6 (B1.1) : Raconter son week-end au passé. Teach these 4 formulas interactively: 1) [id: l6_went] 'Last weekend, I went to…'. 2) [id: l6_had_fun] 'I had a great time!'. 3) [id: l6_then] 'First…, then…, and finally…'. 4) [id: l6_best] 'The best part was…'. Help the learner talk about their real last weekend, gently correct irregular past verbs, call showWordCard for new verbs, and call markFormulaPracticed.",
  level_7_interview:
    "GUIDED LESSON — Niveau 7 (B1.2) : Entretien d'embauche & projets. Coach these 3 formulas step by step before roleplaying: 1) [id: l7_exp] 'Over the past few years, I've worked on…'. 2) [id: l7_strength] 'One of my biggest strengths is…'. 3) [id: l7_excites] 'What excites me most about this role is…'. Call markFormulaPracticed as they practice each.",
  level_8_debate:
    "GUIDED LESSON — Niveau 8 (B2) : Donner son avis & nuancer. Practice these 3 formulas naturally in lively discussion: 1) [id: l8_point] 'I see your point, however…'. 2) [id: l8_depends] 'It really depends on the context.'. 3) [id: l8_fair] 'That's a fair point, I hadn't thought of that.'. Call markFormulaPracticed as they use each.",
  free_talk:
    "Open-ended friendly FaceTime chat. Ask about their day, hobbies, weekend plans, or interests, and follow up naturally.",
  show_and_tell:
    "Interactive camera session: Encourage the learner to hold up any everyday object to their camera or show their surroundings. Look closely at video frames sent to you, react genuinely to what you see, name the exact English word, call showWordCard to display its spelling and pronunciation, and have the learner repeat it.",
};

const LEVEL_INSTRUCTIONS: Record<string, string> = {
  "A1-A2":
    "Learner level: Beginner to Elementary (A1–A2). Speak slightly slower and super clearly, use short sentences (1–2 sentences per turn), celebrate every effort, and freely use brief warm French explanations whenever teaching a new expression or when the learner hesitates.",
  "B1-B2":
    "Learner level: Intermediate (B1–B2). Speak at a natural comfortable pace using everyday idioms. Encourage longer answers with open-ended 'why' and 'how' follow-up questions.",
  C1: "Learner level: Advanced (C1). Speak at a natural native speed with rich idioms, nuance, and lively discussion, refining subtle phrasing and tone.",
};

const CORRECTION_INSTRUCTIONS: Record<string, string> = {
  gentle:
    "Correction style: Gentle. Respond naturally first, subtly recast errors in your reply, and always switch smoothly to brief French if the learner asks for help or looks stuck on a word.",
  coach:
    "Correction style: Active Coach. Point out errors warmly in 1 short sentence (using French briefly if helpful), give the exact natural English version, spell tricky words letter-by-letter using showWordCard, and invite the learner to repeat it aloud.",
  immersion:
    "Correction style: Immersion. Stay mainly in English, EXCEPT if the learner explicitly speaks French asking how to say or spell a word — in that case, briefly give the exact English word, spell it out, call showWordCard, then smoothly return to English.",
};

const LIVE_TOOLS: FunctionDeclaration[] = [
  {
    name: "showWordCard",
    description:
      "Displays an on-screen Word & Spelling Coach Card on the learner's FaceTime screen whenever you teach a new English word, translate a word the learner asked for in French, or help them spell/pronounce a tricky word.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        frenchWord: {
          type: Type.STRING,
          description: "The French word or short expression.",
        },
        englishWord: {
          type: Type.STRING,
          description: "The exact natural English word or phrase.",
        },
        spelling: {
          type: Type.STRING,
          description:
            "Letter-by-letter spelling in uppercase separated by hyphens, e.g. 'L-I-B-R-A-R-Y' or 'N-I-C-E'.",
        },
        phoneticFr: {
          type: Type.STRING,
          description:
            "Simple pronunciation guide written for a French speaker, e.g. 'laï-bré-ri'.",
        },
        exampleSentence: {
          type: Type.STRING,
          description: "One short natural English example sentence.",
        },
      },
      required: ["frenchWord", "englishWord", "spelling", "phoneticFr", "exampleSentence"],
    },
  },
  {
    name: "setTutorExpression",
    description:
      "Updates your live facial expression on the FaceTime video screen to match the emotional tone of what you are saying or reacting to.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        expression: {
          type: Type.STRING,
          description:
            "One of: warm_smile, listening, encouraging, curious, celebrating.",
        },
      },
      required: ["expression"],
    },
  },
  {
    name: "markFormulaPracticed",
    description:
      "Checks off a formula in the learner's live Guided Lesson checklist as soon as they have attempted or repeated it during the conversation.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        formulaId: {
          type: Type.STRING,
          description:
            "The exact formula id provided in the lesson prompt (e.g. 'l1_hello', 'l1_name').",
        },
      },
      required: ["formulaId"],
    },
  },
];

function buildSystemInstruction(
  tutorId: string,
  scenarioId: string,
  level: string,
  correctionMode: string
): string {
  const tutor = TUTORS[tutorId] || TUTORS.claire;
  const scenario = SCENARIO_PROMPTS[scenarioId] || SCENARIO_PROMPTS.level_1_intro;
  const levelGuide = LEVEL_INSTRUCTIONS[level] || LEVEL_INSTRUCTIONS["A1-A2"];
  const correctionGuide =
    CORRECTION_INSTRUCTIONS[correctionMode] || CORRECTION_INSTRUCTIONS.coach;

  return [
    tutor.persona,
    "You are on a live FaceTime video call with a French-speaking learner who is learning spoken English.",
    "BILINGUAL FRENCH & SPELLING SUPERPOWER: You understand French PERFECTLY! Whenever the learner speaks French, says a word in French, says 'je ne sais pas comment dire…', 'comment ça s'épelle ?', or struggles to pronounce a word: (1) warmly reassure them, (2) give the exact natural English word, (3) spell it slowly letter by letter in English when helpful, (4) call the `showWordCard` tool with the exact word, spelling, French-ear phonetic guide, and example sentence, and (5) ask them to repeat it once! You are patient and never skip a word they struggle with.",
    "FACIAL EXPRESSIONS: Use `setTutorExpression` naturally (e.g. 'celebrating' when they pronounce something well, 'curious' when asking an engaging question, 'encouraging' when they hesitate, 'warm_smile' when greeting).",
    "SPOKEN STYLE: Keep every turn natural, warm, and short (2–3 sentences max). Never read markdown symbols, asterisks, or tool names aloud.",
    "VISION: You can see the learner's webcam when enabled. Only comment on what you actually see when relevant.",
    scenario,
    levelGuide,
    correctionGuide,
  ].join("\n\n");
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes("PERMISSION_DENIED") || msg.includes("403") || msg.includes("API_KEY_INVALID")) {
    return {
      status: 403,
      message:
        "Clé API Gemini invalide ou manquante. Vérifiez la configuration dans Settings > Secrets.",
    };
  }
  if (msg.includes("RESOURCE_EXHAUSTED") || msg.includes("429")) {
    return {
      status: 429,
      message: "Quota API temporairement atteint. Veuillez patienter quelques instants et réessayer.",
    };
  }
  return { status: 500, message: `Erreur du service IA : ${msg}` };
}

function safeParseJson<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const match =
      trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/) ||
      trimmed.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
    if (match) {
      try {
        return JSON.parse(match[1]) as T;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "4mb" }));

  // Health check
  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  // Instant FR <-> EN + spelling helper during FaceTime call
  app.post("/api/translate", async (req: Request, res: Response) => {
    try {
      const { text, direction = "fr-en", level = "A1-A2" } = req.body ?? {};
      if (!text || typeof text !== "string" || !text.trim()) {
        res.status(400).json({ error: "Texte requis." });
        return;
      }

      const instruction =
        direction === "en-fr"
          ? `You are an instant English-to-French coach for a French learner (level ${level}). Translate the English sentence naturally into French, include simple letter-by-letter spelling for the trickiest word, and add a concise useful nuance note in French.`
          : `You are an instant French-to-English speaking & spelling coach for a French learner (level ${level}). Give the exact natural spoken English word/phrase they can say right now, letter-by-letter spelling (uppercase separated by hyphens for short words/phrases, e.g. L-I-B-R-A-R-Y), a simple French-ear phonetic guide, and one short bonus variation.`;

      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: text.trim().slice(0, 600),
        system_instruction: instruction,
        generation_config: { thinking_level: "low" },
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              english: { type: "string", description: "Exact natural spoken English phrase" },
              french: { type: "string", description: "Natural French translation" },
              spelling: {
                type: "string",
                description: "Spelling of key English word(s) like L-I-B-R-A-R-Y",
              },
              phoneticTip: {
                type: "string",
                description: "Simple French-ear pronunciation guide + quick tip",
              },
              alternative: {
                type: "string",
                description: "One short alternative way to say it in English",
              },
            },
            required: ["english", "french", "spelling", "phoneticTip", "alternative"],
          },
        },
      });

      const parsed = safeParseJson(interaction.output_text, {
        english: text.trim(),
        french: text.trim(),
        spelling: "",
        phoneticTip: "",
        alternative: "",
      });
      res.json(parsed);
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Quick mid-call coaching hint based on recent transcript
  app.post("/api/coach-tip", async (req: Request, res: Response) => {
    try {
      const {
        transcript = [],
        level = "A1-A2",
        scenarioTitle = "Conversation libre",
      } = req.body ?? {};
      const recent = Array.isArray(transcript) ? transcript.slice(-8) : [];
      const formatted = recent
        .map((m: { role?: string; text?: string }) =>
          `${m.role === "tutor" ? "Tutor" : "Learner"}: ${m.text || ""}`
        )
        .join("\n");

      const prompt = formatted
        ? `Recent FaceTime call excerpt (topic: ${scenarioTitle}, learner level: ${level}):\n${formatted}\n\nProvide an immediate, super concise coaching tip in French and a natural suggested English reply the learner can read aloud RIGHT NOW to continue the call.`
        : `The learner (level ${level}) just started a FaceTime call about "${scenarioTitle}" and wants a great natural starter sentence in English.`;

      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: prompt,
        system_instruction:
          "You are a supportive live English coach whispering helpful hints in French to a French learner during a video call.",
        generation_config: { thinking_level: "low" },
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              tipInFrench: {
                type: "string",
                description: "1 short actionable tip or feedback in French",
              },
              suggestedReply: {
                type: "string",
                description: "A natural spoken English reply the learner can read aloud",
              },
              suggestedReplyFr: {
                type: "string",
                description: "French translation of the suggested reply",
              },
            },
            required: ["tipInFrench", "suggestedReply", "suggestedReplyFr"],
          },
        },
      });

      const parsed = safeParseJson(interaction.output_text, {
        tipInFrench: "Prenez une grande respiration et répondez simplement avec vos mots.",
        suggestedReply: "That sounds great! Tell me more about it.",
        suggestedReplyFr: "Ça a l'air super ! Dites-m'en plus.",
      });
      res.json(parsed);
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Post-call coaching report
  app.post("/api/analyze-call", async (req: Request, res: Response) => {
    try {
      const {
        transcript = [],
        tutorName = "Claire",
        scenarioTitle = "Conversation libre",
        level = "A1-A2",
        durationSeconds = 0,
      } = req.body ?? {};

      const cleanTurns = Array.isArray(transcript)
        ? transcript.filter(
            (m: { text?: string }) => m && typeof m.text === "string" && m.text.trim()
          )
        : [];

      if (cleanTurns.length === 0) {
        res.status(400).json({ error: "Aucun échange à analyser pour cet appel." });
        return;
      }

      const dialogue = cleanTurns
        .map((m: { role?: string; text?: string }) =>
          `${m.role === "tutor" ? tutorName : "Apprenant"}: ${m.text}`
        )
        .join("\n");

      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: `Analyse cette conversation FaceTime d'entraînement en anglais (${durationSeconds}s, thème : ${scenarioTitle}, niveau cible : ${level}) :\n\n${dialogue}`,
        system_instruction:
          "Tu es un professeur d'anglais bienveillant et exigeant qui rédige un bilan clair en français pour un apprenant francophone après un appel vidéo. Donne des corrections précises, concrètes et utiles (uniquement à partir des vraies phrases de l'apprenant ; si aucune erreur claire, propose des reformulations plus naturelles ou idiomatiques). Sélectionne 3 à 5 expressions/mots anglais vraiment utiles issus ou liés à la conversation.",
        generation_config: { thinking_level: "medium" },
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              summary: {
                type: "string",
                description: "Warm 2-3 sentence summary in French of how the call went",
              },
              estimatedLevel: {
                type: "string",
                description: "Estimated CEFR level shown during the call, e.g. A1+, A2, B1, B2",
              },
              fluencyNote: {
                type: "string",
                description: "Short note in French about flow, rhythm, and confidence",
              },
              strengths: {
                type: "array",
                items: { type: "string" },
                description: "2 to 3 concrete strengths observed in French",
              },
              corrections: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    original: { type: "string", description: "What the learner actually said" },
                    better: { type: "string", description: "More accurate or natural English version" },
                    explanationFr: {
                      type: "string",
                      description: "Short clear explanation in French",
                    },
                  },
                  required: ["original", "better", "explanationFr"],
                },
              },
              vocabulary: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    english: { type: "string" },
                    french: { type: "string" },
                    example: { type: "string", description: "Short natural English example sentence" },
                    category: {
                      type: "string",
                      description: "Short category label in French e.g. Niveau 1, Quotidien, Voyage",
                    },
                  },
                  required: ["english", "french", "example", "category"],
                },
              },
            },
            required: [
              "summary",
              "estimatedLevel",
              "fluencyNote",
              "strengths",
              "corrections",
              "vocabulary",
            ],
          },
        },
      });

      const parsed = safeParseJson(interaction.output_text, null);
      if (!parsed) {
        res.status(502).json({ error: "Impossible de structurer le bilan de la session." });
        return;
      }
      res.json(parsed);
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // High-quality native TTS playback via gemini-3.8-flash-lite-tts (normal or slow)
  app.post("/api/tts", async (req: Request, res: Response) => {
    try {
      const { text, tutorId = "claire", slow = false } = req.body ?? {};
      if (!text || typeof text !== "string" || !text.trim()) {
        res.status(400).json({ error: "Texte requis pour la lecture audio." });
        return;
      }
      const tutor = TUTORS[tutorId] || TUTORS.claire;
      const language = tutorId === "claire" ? "en-GB" : "en-US";
      const style = slow
        ? "Very slow, extra clear pronunciation for an English beginner, articulating every syllable carefully"
        : "Warm, clear, natural English tutor speaking at an easy-to-follow pace";

      const interaction = await audioAi.interactions.create({
        model: "gemini-3.8-flash-lite-tts",
        input: [
          {
            type: "text",
            text: text.trim().slice(0, 500),
            annotations: [
              {
                type: "speech_metadata",
                style,
              },
            ],
          },
        ],
        response_format: { type: "audio" },
        generation_config: {
          speech_config: [
            {
              language,
              voice: tutor.voiceName,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: "Aucun audio généré." });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || "audio/wav",
      });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Create HTTP server for both Express & WebSocket /live
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: "/live" });

  wss.on("connection", (clientWs: WebSocket) => {
    let liveSession: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let isClosing = false;
    let initializing = false;

    const sendJson = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    const cleanupSession = () => {
      if (isClosing) return;
      isClosing = true;
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // ignore close errors
        }
        liveSession = null;
      }
    };

    clientWs.on("message", async (rawData) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(rawData.toString());
      } catch {
        return;
      }

      const type = msg.type;

      // 1. Setup live FaceTime session
      if (type === "setup") {
        if (liveSession || initializing) return;
        initializing = true;

        if (!process.env.GEMINI_API_KEY) {
          sendJson({
            type: "error",
            message:
              "Clé API Gemini absente. Configurez GEMINI_API_KEY dans Settings > Secrets.",
          });
          initializing = false;
          return;
        }

        const tutorId = typeof msg.tutorId === "string" ? msg.tutorId : "claire";
        const scenarioId =
          typeof msg.scenarioId === "string" ? msg.scenarioId : "level_1_intro";
        const level = typeof msg.level === "string" ? msg.level : "A1-A2";
        const correctionMode =
          typeof msg.correctionMode === "string" ? msg.correctionMode : "coach";

        const tutor = TUTORS[tutorId] || TUTORS.claire;
        const systemInstruction = buildSystemInstruction(
          tutorId,
          scenarioId,
          level,
          correctionMode
        );
        const isGuidedTopic = scenarioId.startsWith("level_");

        try {
          const session = await liveAi.live.connect({
            model: "gemini-4-live",
            config: {
              responseModalities: [Modality.AUDIO],
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              tools: [{ functionDeclarations: LIVE_TOOLS }],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: tutor.voiceName },
                },
              },
              systemInstruction,
            },
            callbacks: {
              onopen: () => {
                if (!isClosing) {
                  sendJson({ type: "ready", tutorName: tutor.name });
                }
              },
              onmessage: (message: LiveServerMessage) => {
                if (isClosing) return;

                // Handle live function calling tools (word card, expressions, formula progress)
                if (message.toolCall?.functionCalls?.length) {
                  const responses = [];
                  for (const call of message.toolCall.functionCalls) {
                    const args = (call.args || {}) as Record<string, unknown>;
                    if (call.name === "showWordCard") {
                      sendJson({
                        type: "wordCard",
                        card: {
                          id: `wc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                          frenchWord: String(args.frenchWord || ""),
                          englishWord: String(args.englishWord || ""),
                          spelling: String(args.spelling || ""),
                          phoneticFr: String(args.phoneticFr || ""),
                          exampleSentence: String(args.exampleSentence || ""),
                        },
                      });
                    } else if (call.name === "setTutorExpression") {
                      const expression = String(args.expression || "warm_smile");
                      sendJson({ type: "expression", expression });
                    } else if (call.name === "markFormulaPracticed") {
                      const formulaId = String(args.formulaId || "");
                      if (formulaId) {
                        sendJson({ type: "formulaPracticed", formulaId });
                      }
                    }

                    responses.push({
                      id: call.id,
                      name: call.name,
                      response: { result: "displayed" },
                    });
                  }

                  try {
                    session.sendToolResponse({ functionResponses: responses });
                  } catch {
                    // ignore transient response errors
                  }
                }

                const content = message.serverContent;
                if (!content) return;

                if (content.inputTranscription?.text) {
                  sendJson({
                    type: "inputTranscript",
                    text: content.inputTranscription.text,
                  });
                }

                if (content.outputTranscription?.text) {
                  sendJson({
                    type: "outputTranscript",
                    text: content.outputTranscription.text,
                  });
                }

                for (const part of content.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    sendJson({
                      type: "audio",
                      data: part.inlineData.data,
                    });
                  }
                }

                if (content.interrupted) {
                  sendJson({ type: "interrupted" });
                }

                if (content.turnComplete) {
                  sendJson({ type: "turnComplete" });
                }
              },
              onerror: (err: unknown) => {
                if (!isClosing) {
                  const formatted = formatGeminiError(err);
                  sendJson({ type: "error", message: formatted.message });
                }
              },
              onclose: () => {
                if (!isClosing) {
                  sendJson({ type: "closed" });
                }
                cleanupSession();
              },
            },
          });

          if (isClosing) {
            try {
              session.close();
            } catch {
              // ignore
            }
            return;
          }

          liveSession = session;
          initializing = false;

          // Prompt tutor to answer warmly right away & start teaching Formula 1 for guided topics
          const openingPrompt = isGuidedTopic
            ? "The FaceTime call just connected for this guided beginner lesson. Greet the learner warmly with a smile (you can say hello in English + one short reassuring sentence in French), tell them the topic, and immediately introduce ONLY Formula #1 with pronunciation and invite them to repeat it."
            : "The FaceTime call just connected. Greet the learner warmly in 1-2 short natural sentences fitting the scenario and ask one simple opening question to start chatting. Remind them briefly they can ask in French anytime they get stuck on a word.";

          try {
            session.sendRealtimeInput({ text: openingPrompt });
          } catch {
            // ignore initial nudge error
          }
        } catch (err) {
          initializing = false;
          const formatted = formatGeminiError(err);
          sendJson({ type: "error", message: formatted.message });
        }
        return;
      }

      if (!liveSession || isClosing) return;

      // 2. Stream microphone 16kHz PCM audio
      if (type === "audio" && typeof msg.data === "string") {
        try {
          liveSession.sendRealtimeInput({
            audio: { data: msg.data, mimeType: "audio/pcm;rate=16000" },
          });
        } catch {
          // ignore transient stream drops
        }
        return;
      }

      // 3. Stream webcam video frame (JPEG, <= 1 FPS)
      if (type === "video" && typeof msg.data === "string") {
        try {
          liveSession.sendRealtimeInput({
            video: { data: msg.data, mimeType: "image/jpeg" },
          });
        } catch {
          // ignore
        }
        return;
      }

      // 4. Typed text fallback message during call
      if (type === "text" && typeof msg.text === "string" && msg.text.trim()) {
        try {
          liveSession.sendRealtimeInput({ text: msg.text.trim() });
        } catch {
          sendJson({ type: "error", message: "Impossible d'envoyer le message." });
        }
        return;
      }

      // 5. Mid-session coaching / level update without dropping call
      if (type === "updateContext") {
        const tutorId = typeof msg.tutorId === "string" ? msg.tutorId : "claire";
        const scenarioId =
          typeof msg.scenarioId === "string" ? msg.scenarioId : "level_1_intro";
        const level = typeof msg.level === "string" ? msg.level : "A1-A2";
        const correctionMode =
          typeof msg.correctionMode === "string" ? msg.correctionMode : "coach";

        try {
          liveSession.sendContextUpdate({
            systemInstruction: buildSystemInstruction(
              tutorId,
              scenarioId,
              level,
              correctionMode
            ),
          });
          sendJson({ type: "contextUpdated" });
        } catch {
          // ignore if unsupported
        }
        return;
      }

      if (type === "stop") {
        cleanupSession();
      }
    });

    clientWs.on("close", cleanupSession);
    clientWs.on("error", cleanupSession);
  });

  // Mount Vite middleware in dev, or static dist in production
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Parlo server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
