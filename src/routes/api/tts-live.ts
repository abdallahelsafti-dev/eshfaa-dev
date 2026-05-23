import "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { drizzle } from "drizzle-orm/d1";
import { getCfEnv } from "@/lib/cf-env";
import { getAuth } from "@/lib/auth";
import {
  assertWithinBudget,
  recordUsage,
  getUserTier,
  estimateVoiceSeconds,
  isProfileComplete,
} from "@/lib/usage";

// ── ElevenLabs voice map (primary — most natural voices) ─────────────────────
const ELEVENLABS_VOICES: Record<string, { voiceId: string; langCode: string }> = {
  "ar-SA": { voiceId: "xvhpbk8otnNHtT3fjCpr", langCode: "ar" }, // Omar — MSA Arabic male
  "en-US": { voiceId: "ErXwobaYiN019PkySvjV", langCode: "en" }, // Antoni — English male
  "fr-FR": { voiceId: "VR6AewLTigWG4xSOukaG", langCode: "fr" }, // Arnold — French male
  "hi-IN": { voiceId: "onwK4e9ZLuTAKqWW03F9", langCode: "hi" }, // Daniel — multilingual
  "ur-PK": { voiceId: "xvhpbk8otnNHtT3fjCpr", langCode: "ur" }, // Omar — works for Urdu too
  "id-ID": { voiceId: "onwK4e9ZLuTAKqWW03F9", langCode: "id" }, // Daniel — multilingual
  "tr-TR": { voiceId: "onwK4e9ZLuTAKqWW03F9", langCode: "tr" }, // Daniel — multilingual
  "bn-IN": { voiceId: "onwK4e9ZLuTAKqWW03F9", langCode: "bn" }, // Daniel — multilingual
};

// ── Google TTS fallback voices ────────────────────────────────────────────────
const GOOGLE_VOICES: Record<string, { languageCode: string; name: string }> = {
  "ar-SA": { languageCode: "ar-XA", name: "ar-XA-Wavenet-B" },
  "en-US": { languageCode: "en-US", name: "en-US-Neural2-D" },
  "hi-IN": { languageCode: "hi-IN", name: "hi-IN-Neural2-B" },
  "ur-PK": { languageCode: "ur-IN", name: "ur-IN-Wavenet-B" },
  "id-ID": { languageCode: "id-ID", name: "id-ID-Neural2-B" },
  "tr-TR": { languageCode: "tr-TR", name: "tr-TR-Standard-B" },
  "fr-FR": { languageCode: "fr-FR", name: "fr-FR-Neural2-B" },
  "bn-IN": { languageCode: "bn-IN", name: "bn-IN-Wavenet-B" },
};

// ── Convert ArrayBuffer → base64 safely ──────────────────────────────────────
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

const handler = async ({ request }: { request: Request }) => {
  const elevenKey = process.env.ELEVENLABS_API_KEY;
  const googleKey = process.env.GOOGLE_TTS_KEY;

  let text: string, lang: string;
  try {
    ({ text, lang } = (await request.json()) as { text: string; lang: string });
  } catch {
    return new Response(JSON.stringify({ error: "Invalid body" }), { status: 400, headers: { "Content-Type": "application/json" } });
  }

  if (!text?.trim()) {
    return new Response(JSON.stringify({ error: "Empty text" }), { status: 400, headers: { "Content-Type": "application/json" } });
  }

  const clean = text.slice(0, 2500);
  const estimatedSeconds = estimateVoiceSeconds(clean);

  // ── Auth + voice budget gate ─────────────────────────────────────────────
  let userId: string | null = null;
  let db: ReturnType<typeof drizzle> | null = null;
  try {
    const env = getCfEnv();
    const auth = getAuth(env.DB);
    const authSession = await auth.api.getSession({ headers: request.headers });
    if (!authSession?.user?.id) {
      return new Response(
        JSON.stringify({
          error: "auth_required",
          message: "Voice chat requires sign-in.",
        }),
        { status: 401, headers: { "Content-Type": "application/json" } },
      );
    }
    userId = authSession.user.id;
    db = drizzle(env.DB);

    const profileOk = await isProfileComplete(db, userId);
    if (!profileOk) {
      return new Response(
        JSON.stringify({
          error: "profile_incomplete",
          message: "أكمل بياناتك (رقم الهوية، شركة التأمين، رقم البوليصة) للمتابعة",
        }),
        { status: 403, headers: { "Content-Type": "application/json" } },
      );
    }

    const tier = await getUserTier(db, userId);
    const budget = await assertWithinBudget(db, userId, tier, { voiceSeconds: estimatedSeconds });
    if (!budget.ok) {
      return new Response(
        JSON.stringify({
          error: "budget_exceeded",
          reason: budget.reason,
          message: budget.message,
          usage: budget.usage,
          tier,
        }),
        { status: 429, headers: { "Content-Type": "application/json" } },
      );
    }
  } catch (e) {
    console.error("[TTS-Live] Auth/budget check failed:", e);
    return new Response(
      JSON.stringify({ error: "auth_failed", message: "Could not verify session." }),
      { status: 401, headers: { "Content-Type": "application/json" } },
    );
  }

  // ── 1. Try ElevenLabs (primary) ───────────────────────────────────────────
  if (elevenKey) {
    const elVoice = ELEVENLABS_VOICES[lang] ?? ELEVENLABS_VOICES["ar-SA"];
    try {
      const elRes = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${elVoice.voiceId}`,
        {
          method: "POST",
          headers: {
            "xi-api-key": elevenKey,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg",
          },
          body: JSON.stringify({
            text: clean,
            model_id: "eleven_multilingual_v2",
            language_code: elVoice.langCode,
            voice_settings: {
              stability: 0.50,
              similarity_boost: 0.75,
              style: 0.10,
              speed: 1.05,
            },
            output_format: "mp3_44100_128",
          }),
        },
      );

      if (elRes.ok) {
        const buffer = await elRes.arrayBuffer();
        const audioContent = arrayBufferToBase64(buffer);
        if (db && userId) void recordUsage(db, userId, { voiceSeconds: estimatedSeconds });
        return new Response(JSON.stringify({ audioContent, provider: "elevenlabs" }), {
          headers: { "Content-Type": "application/json" },
        });
      }

      // Log ElevenLabs error but continue to fallback
      console.error("[TTS-Live] ElevenLabs failed:", elRes.status, await elRes.text().catch(() => ""));
    } catch (e) {
      console.error("[TTS-Live] ElevenLabs error:", e);
    }
  }

  // ── 2. Google TTS fallback ────────────────────────────────────────────────
  if (!googleKey) {
    return new Response(JSON.stringify({ error: "No TTS provider available" }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    });
  }

  const gVoice = GOOGLE_VOICES[lang] ?? GOOGLE_VOICES["ar-SA"];
  const gRes = await fetch(
    `https://texttospeech.googleapis.com/v1/text:synthesize?key=${googleKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        input: { text: clean },
        voice: gVoice,
        audioConfig: {
          audioEncoding: "MP3",
          speakingRate: 1.05,
          pitch: 0.0,
        },
      }),
    },
  );

  if (!gRes.ok) {
    const err = await gRes.text();
    return new Response(JSON.stringify({ error: err }), {
      status: gRes.status,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { audioContent } = (await gRes.json()) as { audioContent: string };
  if (db && userId) void recordUsage(db, userId, { voiceSeconds: estimatedSeconds });
  return new Response(JSON.stringify({ audioContent, provider: "google" }), {
    headers: { "Content-Type": "application/json" },
  });
};

export const Route = createFileRoute("/api/tts-live")({
  server: {
    handlers: { POST: handler },
  },
});
