import "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { getCfEnv } from "@/lib/cf-env";
import { getAuth } from "@/lib/auth";

// Male Neural2/WaveNet voices per BCP-47 locale
const MALE_VOICES: Record<string, { languageCode: string; name: string }> = {
  "ar-SA": { languageCode: "ar-XA", name: "ar-XA-Wavenet-B" },
  "en-US": { languageCode: "en-US", name: "en-US-Neural2-D" },
  "hi-IN": { languageCode: "hi-IN", name: "hi-IN-Neural2-B" },
  "ur-PK": { languageCode: "ur-IN", name: "ur-IN-Wavenet-B" },
  "id-ID": { languageCode: "id-ID", name: "id-ID-Neural2-B" },
  "tr-TR": { languageCode: "tr-TR", name: "tr-TR-Standard-B" },
  "fr-FR": { languageCode: "fr-FR", name: "fr-FR-Neural2-B" },
  "bn-IN": { languageCode: "bn-IN", name: "bn-IN-Wavenet-B" },
};

const ttsHandler = async ({ request }: { request: Request }) => {
  // Require auth — TTS playback is a registered-user feature.
  // Anonymous abuse would otherwise let bots drain Google TTS quota.
  try {
    const env = getCfEnv();
    const auth = getAuth(env.DB);
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user?.id) {
      return new Response(JSON.stringify({ error: "auth_required" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }
  } catch {
    return new Response(JSON.stringify({ error: "auth_failed" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const apiKey = process.env.GOOGLE_TTS_KEY;
  if (!apiKey) {
    return new Response(JSON.stringify({ error: "GOOGLE_TTS_KEY not configured" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  let text: string, lang: string;
  try {
    ({ text, lang } = (await request.json()) as { text: string; lang: string });
  } catch {
    return new Response(JSON.stringify({ error: "Invalid body" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!text?.trim()) {
    return new Response(JSON.stringify({ error: "Empty text" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const voice = MALE_VOICES[lang] ?? MALE_VOICES["en-US"];

  const res = await fetch(
    `https://texttospeech.googleapis.com/v1/text:synthesize?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        input: { text: text.slice(0, 4500) }, // Google TTS limit
        voice,
        audioConfig: {
          audioEncoding: "MP3",
          speakingRate: 1.1,
          pitch: 0.0,
        },
      }),
    },
  );

  if (!res.ok) {
    const err = await res.text();
    return new Response(JSON.stringify({ error: err }), {
      status: res.status,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { audioContent } = (await res.json()) as { audioContent: string };
  return new Response(JSON.stringify({ audioContent }), {
    headers: { "Content-Type": "application/json" },
  });
};

export const Route = createFileRoute("/api/tts")({
  server: {
    handlers: { POST: ttsHandler },
  },
});
