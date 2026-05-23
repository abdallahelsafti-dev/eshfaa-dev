/**
 * Ingest all 10 health topics from topics.ts into Qdrant.
 * Produces ~80 chunks (AR + EN × 4 sections × 10 topics).
 *
 * Run: node scripts/ingest-topics.mjs
 */

import { config } from "dotenv";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

config({ path: resolve(dirname(fileURLToPath(import.meta.url)), "../.dev.vars") });

const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY;
const QDRANT_URL     = process.env.QDRANT_CLIENT;
const QDRANT_API_KEY = process.env.QDRANT_API;
const COLLECTION     = "eshfaa-knowledge";
const EMBED_MODEL    = "models/gemini-embedding-001";
const VECTOR_SIZE    = 3072;

if (!GOOGLE_API_KEY || !QDRANT_URL || !QDRANT_API_KEY) {
  console.error("Missing env vars"); process.exit(1);
}

// ── All 10 topics — Arabic + English content ──────────────────────────────────

const TOPICS = [
  {
    slug: "heat-safety",
    title: { ar: "الوقاية من الإجهاد الحراري", en: "Heat & Heat Exhaustion" },
    ar: {
      intro: "حرارة الحجّ شديدة وقد تتجاوز 45°. بخطواتٍ بسيطة يمكنكم أداء المناسك بصحّة وراحة.",
      keyPoints: ["تجنّبوا الشمس المباشرة بين 10 صباحًا و4 عصرًا.", "أكثروا من السوائل: كأس ماء كلّ ساعة على الأقلّ.", "ملابس خفيفة فضفاضة فاتحة اللون مع مظلّة صغيرة.", "راقبوا كبار السنّ وذوي الأمراض المزمنة باستمرار."],
      tips: ["أدّوا ما يمكن من المناسك ليلاً أو فجرًا.", "استظلّوا تحت المظلّات والأشجار كلما أمكن.", "رشّ ماءٍ بارد على الوجه واليدين عند الشعور بالحرّ.", "قلّلوا القهوة والشاي الثقيل لتجنّب الجفاف."],
      redFlags: ["ارتفاعٌ شديد في حرارة الجسم.", "توقّف التعرّق مع جفاف الجلد.", "تشوّش الذهن أو فقدان التوازن.", "تشنّجات أو فقدان الوعي."],
    },
    en: {
      intro: "Hajj heat is intense and may exceed 45°C. With simple steps you can perform the rites in comfort and safety.",
      keyPoints: ["Avoid direct sun between 10am–4pm.", "Drink plenty of fluids — at least one cup of water every hour.", "Wear light, loose, light-colored clothing with a small umbrella.", "Watch over elderly relatives and those with chronic illness."],
      tips: ["Perform what you can of the rites at night or dawn.", "Seek shade under umbrellas and trees whenever possible.", "Splash cool water on face and hands when you feel hot.", "Limit strong coffee and tea to avoid dehydration."],
      redFlags: ["Very high body temperature.", "Sweating stops while skin is dry and hot.", "Confusion or loss of balance.", "Seizures or loss of consciousness."],
    },
  },
  {
    slug: "hydration",
    title: { ar: "الترطيب وشرب الماء", en: "Hydration" },
    ar: {
      intro: "أكثر مشاكل الحجّاج شيوعًا هي الجفاف. التزموا بشرب الماء حتى دون شعور بالعطش.",
      keyPoints: ["كأسان عند الاستيقاظ.", "كأس + قطعة فاكهة قبل الخروج.", "كأس صغير على الأقلّ كلّ ساعة.", "كأس ماء دافئ قبل النوم."],
      tips: ["الماء العادي هو الأفضل دومًا.", "اللبن الرائب ومحلول الإلكتروليت مع التعرّق الشديد.", "قطعة بطيخ أو خيار باردة تساعد على الترطيب.", "ضعوا تنبيهًا في الهاتف كلّ ساعة."],
      redFlags: ["قلّة التبوّل أو لون البول الداكن.", "جفاف الفم والشفتين.", "دوّار عند الوقوف.", "صداعٌ مستمرّ وضعفٌ عام."],
    },
    en: {
      intro: "Dehydration is the most common pilgrim problem. Drink water on schedule even before you feel thirsty — thirst is a late sign.",
      keyPoints: ["Two cups on waking up.", "One cup + a piece of fruit before going out.", "At least one small cup every hour.", "A warm cup before bed."],
      tips: ["Plain water is always best.", "Yogurt drinks and electrolyte solution help with heavy sweating.", "A slice of cool watermelon or cucumber adds hydration.", "Set an hourly reminder on your phone."],
      redFlags: ["Reduced urination or dark urine.", "Dry mouth and lips.", "Dizziness when standing.", "Persistent headache and general weakness."],
    },
  },
  {
    slug: "medication-travel",
    title: { ar: "الأدوية وحقيبة السفر", en: "Medications & Travel Kit" },
    ar: {
      intro: "تنظيم الأدوية مفتاح الراحة في الحجّ. هذه إرشادات بسيطة لحقيبةٍ آمنة.",
      keyPoints: ["قائمة بكل أدويتكم بأسمائها العلميّة.", "كميّة كافية لكامل الرحلة + 3 أيام احتياطية.", "نسخة من الوصفات الطبّيّة مع جواز السفر.", "علبة منظّم أدوية بأيام الأسبوع."],
      tips: ["احفظوا الأدوية بعيدًا عن الحرارة المباشرة.", "صوّروا الوصفات في هاتفكم.", "لا تخلطوا أدويتكم في علبة واحدة بدون تنظيم.", "سؤال الصيدليّ قبل أيّ دواء جديد."],
      redFlags: ["فقدتم جرعة من دواءٍ مهم (قلب أو أنسولين).", "أعراض غير معتادة بعد دواء.", "تأثرت الأدوية بالحرارة أو فقدتم عبوة."],
    },
    en: {
      intro: "Organising your medications is the key to a peaceful Hajj. Simple guidance for a safe travel kit.",
      keyPoints: ["A list of all your medicines with generic names.", "Enough supply for the trip + 3 extra days.", "A copy of prescriptions with your passport.", "A weekly pill organiser."],
      tips: ["Keep medicines away from direct heat.", "Photograph prescriptions on your phone.", "Do not mix all medicines in one unlabelled box.", "Ask the pharmacist before starting anything new."],
      redFlags: ["You missed a dose of a critical medicine (heart, insulin).", "Unusual symptoms after a medication.", "Medicines damaged by heat or a pack lost."],
    },
  },
  {
    slug: "diabetes",
    title: { ar: "الحاجّ المصاب بالسكري", en: "Pilgrims with Diabetes" },
    ar: {
      intro: "السكري لا يمنع من الحجّ، لكنّه يحتاج تنظيمًا. هذه إرشادات تساعدكم على ضبط السكّر خلال المناسك.",
      keyPoints: ["قياس السكّر صباحًا، قبل النوم، وعند أي عرض.", "لا تتركوا الأنسولين في الشمس أو السيارة.", "احملوا قطع سكّر أو عصيرًا للهبوط.", "سوار طبّي يوضّح إصابتكم بالسكري."],
      tips: ["وجبات صغيرة منتظمة بدل وجبتين كبيرتين.", "قلّلوا الحلويات والعصائر المركّزة.", "امشوا بالتدريج وتجنّبوا الإجهاد المفاجئ.", "نسّقوا مع طبيبكم قبل السفر لضبط الجرعات."],
      redFlags: ["دوارٌ مع تعرّق بارد وارتعاش.", "تشوّش الذهن أو ضعف الكلام.", "ارتفاع السكّر مع غثيان وتنفّس سريع.", "قراءاتٍ أقلّ من 70 أو أعلى من 300 مع أعراض."],
    },
    en: {
      intro: "Diabetes does not prevent Hajj, but it needs planning. Simple guidance to keep your sugar steady during the rites.",
      keyPoints: ["Check sugar morning, bedtime, and with any symptom.", "Never leave insulin in the sun or in a car.", "Carry sugar tablets or juice for hypoglycaemia.", "Wear a medical bracelet stating you have diabetes."],
      tips: ["Small regular meals rather than two large ones.", "Reduce sweets and concentrated juices.", "Walk gradually and avoid sudden over-exertion.", "Coordinate with your doctor before travel to adjust doses."],
      redFlags: ["Dizziness with cold sweat and tremor.", "Confusion or slurred speech.", "High sugar with nausea and fast breathing.", "Readings under 70 or over 300 with symptoms."],
    },
  },
  {
    slug: "heart",
    title: { ar: "الحاجّ صاحب القلب", en: "Heart Patients" },
    ar: {
      intro: "للحجّاج أصحاب أمراض القلب والضغط: نصائح هادئة لرحلةٍ آمنة.",
      keyPoints: ["استشيروا طبيبكم قبل السفر بشهر على الأقلّ.", "لا تنسوا أدوية الضغط وسيولة الدم.", "قياس الضغط مرّتين يوميًا إن أمكن.", "احملوا تقريرًا طبّيًا حديثًا بالإنجليزية."],
      tips: ["تجنّبوا الازدحام الشديد ووقت الذروة.", "استريحوا كلّ 15 دقيقة من المشي.", "قلّلوا الملح والمأكولات المالحة.", "اشربوا الماء بانتظام دون إفراط."],
      redFlags: ["ألمٌ في الصدر يمتدّ لليد أو الفكّ.", "ضيق تنفس شديد مع تعرّق بارد.", "دوّار مفاجئ أو قُرب الإغماء.", "خفقان قلب سريع لا يهدأ."],
    },
    en: {
      intro: "For pilgrims with heart disease and hypertension — quiet guidance for a safe journey.",
      keyPoints: ["Consult your doctor at least one month before travel.", "Never miss blood pressure or anticoagulant medications.", "Measure blood pressure twice a day if possible.", "Carry a recent medical report in English."],
      tips: ["Avoid heavy crowds and peak hours.", "Rest every 15 minutes while walking.", "Reduce salt and salty foods.", "Drink water regularly without overdoing it."],
      redFlags: ["Chest pain spreading to the arm or jaw.", "Severe shortness of breath with cold sweat.", "Sudden dizziness or near-fainting.", "Fast palpitations that will not settle."],
    },
  },
  {
    slug: "respiratory",
    title: { ar: "الجهاز التنفّسي", en: "Respiratory Health" },
    ar: {
      intro: "العدوى التنفسية شائعة في التجمّعات. وقايتكم بسيطة وفعّالة.",
      keyPoints: ["الكمّامة في الأماكن المزدحمة المغلقة.", "غسل اليدين بالماء والصابون باستمرار.", "تجنّبوا لمس الوجه والعينين.", "التطعيمات قبل السفر (إنفلونزا، كوفيد إن لزم)."],
      tips: ["مرضى الربو: احملوا البخّاخ دائمًا.", "تهوية الغرفة جيّدًا في الفندق.", "شرب السوائل الدافئة عند بداية الالتهاب.", "الراحة عند الشعور بالإعياء."],
      redFlags: ["ضيق تنفّس مفاجئ أو شديد.", "سعال مع بلغم ملوّن أو دم.", "حرارة مرتفعة لا تنخفض.", "ألم صدر مع التنفّس."],
    },
    en: {
      intro: "Respiratory infections are common in mass gatherings. Prevention is simple and effective.",
      keyPoints: ["Wear a mask in crowded indoor spaces.", "Wash hands with soap and water often.", "Avoid touching face and eyes.", "Get pre-travel vaccines (flu, COVID if indicated)."],
      tips: ["Asthma patients: always carry your inhaler.", "Ventilate the hotel room well.", "Warm fluids at the first sign of a sore throat.", "Rest when feeling unwell."],
      redFlags: ["Sudden or severe shortness of breath.", "Cough with colored sputum or blood.", "High fever that will not come down.", "Chest pain with breathing."],
    },
  },
  {
    slug: "elderly-care",
    title: { ar: "سلامة كبار السنّ", en: "Elderly Pilgrim Safety" },
    ar: {
      intro: "كبار السنّ أمانة. مرافقتهم ومراقبتهم تجعل رحلتهم آمنة وممتعة.",
      keyPoints: ["لا يبقَوا وحدهم في الزحام أبدًا.", "كرسي متحرّك جاهز عند الحاجة.", "سوار يحمل اسمه ورقم المرافق.", "قائمة أدويته في جيب المرافق."],
      tips: ["وجبات خفيفة متكرّرة وكثرة السوائل.", "الطواف من الدور العلوي أهدأ وأقلّ ازدحامًا.", "الراحة بين كلّ نسك ونسك.", "حذاء مريح ومضادّ للانزلاق."],
      redFlags: ["السقوط حتى لو بدا بسيطًا.", "توقّف الأكل والشرب لساعاتٍ طويلة.", "ضعف عام شديد أو خمول غير معتاد.", "تشوّش في الوعي أو الكلام."],
    },
    en: {
      intro: "Elderly pilgrims are a trust. Companionship and watchful care make their journey safe and joyful.",
      keyPoints: ["Never leave them alone in crowds.", "Have a wheelchair ready when needed.", "A bracelet with name and companion's number.", "Their medication list in the companion's pocket."],
      tips: ["Frequent small meals and plenty of fluids.", "Tawaf from the upper floor is calmer and less crowded.", "Rest between each rite.", "Comfortable, non-slip shoes."],
      redFlags: ["Any fall, even if it seems minor.", "Stopped eating or drinking for many hours.", "Severe weakness or unusual lethargy.", "Confusion or slurred speech."],
    },
  },
  {
    slug: "foot-care",
    title: { ar: "العناية بالقدمين", en: "Foot Care & Walking" },
    ar: {
      intro: "العناية بالقدمين أثناء الطواف والسعي والمشي بين المشاعر تحفظكم من البثور والإصابات.",
      keyPoints: ["نعالٌ مريحة مجرَّبة قبل السفر.", "جوارب قطنية قطعة احتياط في الحقيبة.", "فحص القدمين كلّ مساء.", "ترطيب القدمين بكريم بسيط."],
      tips: ["قصّ الأظافر باستقامة قبل السفر.", "تجفيف القدمين جيّدًا بعد الوضوء.", "لاصقات على نقاط الاحتكاك المعتادة.", "مرضى السكري: لا تمشوا حُفاة أبدًا."],
      redFlags: ["جرحٌ مفتوح أو نزفٌ مستمر.", "احمرار شديد مع ألم ودفء.", "تورّم مفاجئ في إحدى الساقين.", "ألمٌ يمنع المشي."],
    },
    en: {
      intro: "Looking after your feet during Tawaf, Sa'i, and walking between the holy sites prevents blisters and injuries.",
      keyPoints: ["Comfortable, broken-in sandals before travel.", "Cotton socks and a spare pair in your bag.", "Check your feet every evening.", "Moisturise feet with a simple cream."],
      tips: ["Trim nails straight before travel.", "Dry feet well after wudu.", "Apply tape to usual friction points.", "Diabetics: never walk barefoot."],
      redFlags: ["An open wound or ongoing bleeding.", "Severe redness with pain and warmth.", "Sudden swelling in one leg.", "Pain that prevents walking."],
    },
  },
  {
    slug: "infection-prevention",
    title: { ar: "النظافة والوقاية من العدوى", en: "Hygiene & Infection Prevention" },
    ar: {
      intro: "في تجمّع الملايين، نظافتكم البسيطة تحميكم وتحمي من حولكم.",
      keyPoints: ["غسل اليدين قبل وبعد كلّ وجبة.", "معقّم اليدين دائمًا في الجيب.", "لا تشاركوا الأدوات الشخصية.", "الكمّامة عند الزحام أو الإعياء."],
      tips: ["اشربوا الماء المعبّأ المختوم.", "تجنّبوا الأطعمة المكشوفة.", "غطّوا الأنف والفم عند العطس.", "تخلّصوا من المناديل في سلال النفايات."],
      redFlags: ["حُمّى مع قشعريرة.", "إسهالٌ شديد مع جفاف.", "ألمٌ في الحلق مع صعوبة في البلع.", "طفحٌ جلديٌّ مفاجئ."],
    },
    en: {
      intro: "In a gathering of millions, simple hygiene protects you and those around you.",
      keyPoints: ["Wash hands before and after every meal.", "Keep hand sanitiser in your pocket at all times.", "Do not share personal items.", "Mask up in crowds or when feeling unwell."],
      tips: ["Drink sealed bottled water only.", "Avoid uncovered foods.", "Cover nose and mouth when sneezing.", "Dispose of tissues in bins immediately."],
      redFlags: ["Fever with chills.", "Severe diarrhoea with dehydration.", "Sore throat with difficulty swallowing.", "A sudden skin rash."],
    },
  },
  {
    slug: "emergency-warning-signs",
    title: { ar: "علامات الخطر", en: "Emergency Warning Signs" },
    ar: {
      intro: "بعض الأعراض لا تحتمل الانتظار. عند ظهورها اطلبوا المساعدة فورًا.",
      keyPoints: ["اتّصلوا بـ 937 لطوارئ الصحّة في السعودية.", "997 للهلال الأحمر السعودي.", "911 للطوارئ الموحّد.", "ابقَوا مع المريض، وابعثوا أحدًا للمساعدة."],
      tips: ["احفظوا الأرقام في هاتفكم قبل السفر.", "علّموا المرافقين موقعكم بدقّة.", "تطبيق أسعفني يساعد في تحديد الموقع.", "لا تنقلوا المريض الخطير بأنفسكم."],
      redFlags: ["ألم صدر شديد أو ضيق تنفّس مفاجئ.", "فقدان الوعي أو تشنّجات.", "ضعف نصفي مفاجئ أو صعوبة في الكلام.", "نزفٌ شديد لا يتوقّف.", "ارتفاع حرارة شديد مع تشوّش ذهني."],
    },
    en: {
      intro: "Some symptoms cannot wait. When they appear, seek help immediately — the Eshfaa team is on WhatsApp 24/7.",
      keyPoints: ["Call 937 for Saudi Health Emergency.", "997 for Saudi Red Crescent.", "911 for unified emergency.", "Stay with the patient and send someone for help."],
      tips: ["Save these numbers in your phone before travel.", "Make sure companions know your exact location.", "The As'efni app helps with location.", "Do not move a critically ill patient yourself."],
      redFlags: ["Severe chest pain or sudden shortness of breath.", "Loss of consciousness or seizures.", "Sudden one-sided weakness or difficulty speaking.", "Heavy bleeding that will not stop.", "Very high fever with confusion."],
    },
  },
];

// ── Build chunks ──────────────────────────────────────────────────────────────

function buildChunks() {
  const chunks = [];
  for (const topic of TOPICS) {
    for (const [lang, data] of [["ar", topic.ar], ["en", topic.en]]) {
      const titleStr = lang === "ar" ? topic.title.ar : topic.title.en;
      const prefix = `[${titleStr}] `;

      // Intro chunk
      chunks.push({ text: prefix + data.intro, topic: topic.slug, lang, section: "intro" });

      // Key points chunk
      if (data.keyPoints?.length) {
        chunks.push({ text: prefix + "Key points: " + data.keyPoints.join(" | "), topic: topic.slug, lang, section: "keypoints" });
      }

      // Tips chunk
      if (data.tips?.length) {
        chunks.push({ text: prefix + "Practical tips: " + data.tips.join(" | "), topic: topic.slug, lang, section: "tips" });
      }

      // Red flags chunk (critical — keep separate)
      if (data.redFlags?.length) {
        chunks.push({ text: prefix + "WARNING RED FLAGS requiring immediate help: " + data.redFlags.join(" | "), topic: topic.slug, lang, section: "redflags" });
      }
    }
  }
  return chunks;
}

// ── Embed ─────────────────────────────────────────────────────────────────────

async function embed(text) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/${EMBED_MODEL}:embedContent?key=${GOOGLE_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: { parts: [{ text }] }, taskType: "RETRIEVAL_DOCUMENT" }),
    }
  );
  if (!res.ok) throw new Error(`Embed failed ${res.status}: ${await res.text()}`);
  return (await res.json()).embedding.values;
}

// ── Upsert ────────────────────────────────────────────────────────────────────

async function upsert(points) {
  const res = await fetch(`${QDRANT_URL}/collections/${COLLECTION}/points`, {
    method: "PUT",
    headers: { "api-key": QDRANT_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ points }),
  });
  if (!res.ok) throw new Error(`Upsert failed ${res.status}: ${await res.text()}`);
  return res.json();
}

// ── Main ──────────────────────────────────────────────────────────────────────

const chunks = buildChunks();
console.log(`Built ${chunks.length} chunks from 10 topics (AR + EN)`);

// Check collection exists and has right vector size
const colRes = await fetch(`${QDRANT_URL}/collections/${COLLECTION}`, { headers: { "api-key": QDRANT_API_KEY } });
const col = await colRes.json();
const vecSize = col?.result?.config?.params?.vectors?.size;
if (vecSize !== VECTOR_SIZE) {
  console.error(`Collection vector size is ${vecSize}, expected ${VECTOR_SIZE}. Run ingest.mjs first.`);
  process.exit(1);
}
console.log(`Collection OK — vector size: ${vecSize}, current points: ${col?.result?.points_count}`);

// Get max existing ID to avoid collisions
const maxId = col?.result?.points_count ?? 0;

const points = [];
for (let i = 0; i < chunks.length; i++) {
  const chunk = chunks[i];
  process.stdout.write(`  Embedding ${i + 1}/${chunks.length} [${chunk.lang}] ${chunk.topic}/${chunk.section} … `);
  const vector = await embed(chunk.text);
  points.push({
    id: maxId + i + 1,
    vector,
    payload: { text: chunk.text, topic: chunk.topic, lang: chunk.lang, section: chunk.section },
  });
  console.log("done");
  if ((i + 1) % 10 === 0) await new Promise(r => setTimeout(r, 500)); // rate limit pause
}

// Upsert in batches of 20
for (let i = 0; i < points.length; i += 20) {
  const batch = points.slice(i, i + 20);
  await upsert(batch);
  console.log(`Upserted batch ${Math.floor(i/20)+1} (${batch.length} points)`);
}

console.log(`\n✅ Done! Added ${chunks.length} topic chunks. Total in collection: ${maxId + chunks.length}`);
