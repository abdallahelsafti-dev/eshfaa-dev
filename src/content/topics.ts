import type { Locale } from "@/i18n";

export type TopicSlug =
  | "heat-safety" | "hydration" | "medication-travel" | "diabetes" | "heart"
  | "respiratory" | "elderly-care" | "foot-care" | "infection-prevention" | "emergency-warning-signs";

type LocalizedShort = Record<Locale, string>;

export type TopicLong = {
  intro: string;
  keyPoints: string[];
  tips: string[];
  redFlags: string[];
  closing: string;
};

export type Topic = {
  slug: TopicSlug;
  number: string;
  icon: string;
  accent: "blue" | "teal" | "green" | "warm";
  title: LocalizedShort;
  summary: LocalizedShort;
  sources: string[];
  long: Partial<Record<Locale, TopicLong>>;
};

const t = (ar: string, en: string, ur: string, hi: string, id: string, tr: string, fr: string, bn: string): LocalizedShort =>
  ({ ar, en, ur, hi, id, tr, fr, bn });

export const TOPICS: Topic[] = [
  {
    slug: "heat-safety", number: "01", icon: "☀️", accent: "warm",
    title: t("الوقاية من الإجهاد الحراري","Heat & Heat Exhaustion","گرمی سے بچاؤ","गर्मी से बचाव","Pencegahan Sengatan Panas","Sıcak Çarpmasından Korunma","Prévention du Coup de Chaleur","তাপজনিত সুরক্ষা"),
    summary: t(
      "حجٌّ آمن بعيدًا عن ضربة الشمس بخطواتٍ بسيطة.",
      "A safe pilgrimage, far from heatstroke — with a few simple steps.",
      "چند آسان قدموں سے گرمی سے محفوظ حج۔",
      "कुछ सरल कदमों से गर्मी से सुरक्षित हज।",
      "Haji yang aman dari sengatan panas dengan langkah sederhana.",
      "Birkaç basit adımla sıcak çarpmasından uzak güvenli bir Hac.",
      "Un pèlerinage sûr loin du coup de chaleur — quelques étapes simples.",
      "কিছু সহজ পদক্ষেপে হিট স্ট্রোক থেকে নিরাপদ হজ।"
    ),
    sources: ["Saudi MoH", "WHO/EMRO", "CDC Yellow Book"],
    long: {
      ar: {
        intro: "حرارة الحجّ شديدة وقد تتجاوز 45°. بخطواتٍ بسيطة يمكنكم — بإذن الله — أداء المناسك بصحّة وراحة.",
        keyPoints: ["تجنّبوا الشمس المباشرة بين 10 صباحًا و4 عصرًا.","أكثروا من السوائل: كأس ماء كلّ ساعة على الأقلّ.","ملابس خفيفة فضفاضة فاتحة اللون مع مظلّة صغيرة.","راقبوا كبار السنّ وذوي الأمراض المزمنة باستمرار."],
        tips: ["أدّوا ما يمكن من المناسك ليلاً أو فجرًا.","استظلّوا تحت المظلّات والأشجار كلما أمكن.","رشّ ماءٍ بارد على الوجه واليدين عند الشعور بالحرّ.","قلّلوا القهوة والشاي الثقيل لتجنّب الجفاف."],
        redFlags: ["ارتفاعٌ شديد في حرارة الجسم.","توقّف التعرّق مع جفاف الجلد.","تشوّش الذهن أو فقدان التوازن.","تشنّجات أو فقدان الوعي."],
        closing: "حفظكم الله، وأتمّ عليكم نسكَكم بصحّةٍ وعافية.",
      },
      en: {
        intro: "Hajj heat is intense and may exceed 45°C. With a few simple steps you can perform the rites in comfort and safety, God willing.",
        keyPoints: ["Avoid direct sun between 10am–4pm.","Drink plenty of fluids — at least one cup of water every hour.","Wear light, loose, light-colored clothing with a small umbrella.","Watch over elderly relatives and those with chronic illness."],
        tips: ["Perform what you can of the rites at night or dawn.","Seek shade under umbrellas and trees whenever possible.","Splash cool water on face and hands when you feel hot.","Limit strong coffee and tea to avoid dehydration."],
        redFlags: ["Very high body temperature.","Sweating stops while skin is dry and hot.","Confusion or loss of balance.","Seizures or loss of consciousness."],
        closing: "May Allah preserve you and complete your pilgrimage in health and well-being.",
      },
    },
  },
  {
    slug: "hydration", number: "02", icon: "💧", accent: "teal",
    title: t("الترطيب وشرب الماء","Hydration","پانی پینا","जल संतुलन","Hidrasi","Sıvı Alımı","Hydratation","পানি পান"),
    summary: t("قطرة ماءٍ قد تحفظ صحّتكم.","A drop of water may save your health.","پانی کی ایک بوند آپ کی صحت بچا سکتی ہے۔","पानी की एक बूँद आपकी सेहत बचा सकती है।","Setetes air dapat menjaga kesehatan Anda.","Bir damla su sağlığınızı koruyabilir.","Une goutte d'eau peut préserver votre santé.","একটি পানির ফোঁটা আপনার স্বাস্থ্য বাঁচাতে পারে।"),
    sources: ["WHO", "MoH KSA", "CDC Yellow Book"],
    long: {
      ar: {
        intro: "أكثر مشاكل الحجّاج شيوعًا هي الجفاف. التزموا بشرب الماء حتى دون شعور بالعطش، فالعطش علامة متأخّرة.",
        keyPoints: ["كأسان عند الاستيقاظ.","كأس + قطعة فاكهة قبل الخروج.","كأس صغير على الأقلّ كلّ ساعة.","كأس ماء دافئ قبل النوم."],
        tips: ["الماء العادي هو الأفضل دومًا.","اللبن الرائب ومحلول الإلكتروليت مع التعرّق الشديد.","قطعة بطيخ أو خيار باردة تساعد على الترطيب.","ضعوا تنبيهًا في الهاتف كلّ ساعة."],
        redFlags: ["قلّة التبوّل أو لون البول الداكن.","جفاف الفم والشفتين.","دوّار عند الوقوف.","صداعٌ مستمرّ وضعفٌ عام."],
        closing: "سقاكم الله من حوض نبيّه شربةً لا تظمؤون بعدها أبدًا.",
      },
      en: {
        intro: "Dehydration is the most common pilgrim problem. Drink water on schedule even before you feel thirsty — thirst is a late sign.",
        keyPoints: ["Two cups on waking up.","One cup + a piece of fruit before going out.","At least one small cup every hour.","A warm cup before bed."],
        tips: ["Plain water is always best.","Yogurt drinks and electrolyte solution help with heavy sweating.","A slice of cool watermelon or cucumber adds hydration.","Set an hourly reminder on your phone."],
        redFlags: ["Reduced urination or dark urine.","Dry mouth and lips.","Dizziness when standing.","Persistent headache and general weakness."],
        closing: "May Allah quench your thirst from the Prophet's pool, a drink after which you never thirst again.",
      },
    },
  },
  {
    slug: "medication-travel", number: "03", icon: "💊", accent: "blue",
    title: t("الأدوية وحقيبة السفر","Medications & Travel Kit","دوائیں اور سفری بیگ","दवाइयाँ और यात्रा बैग","Obat & Tas Perjalanan","İlaçlar ve Seyahat Çantası","Médicaments & Kit de Voyage","ওষুধ ও ভ্রমণ কিট"),
    summary: t("حقيبة صغيرة تحفظ صحّتكم طوال الرحلة.","A small bag that protects your health for the whole journey.","ایک چھوٹا بیگ جو سفر بھر آپ کی صحت بچائے۔","एक छोटा बैग जो पूरी यात्रा में आपकी सेहत बचाए।","Tas kecil yang menjaga kesehatan sepanjang perjalanan.","Tüm yolculuk boyunca sağlığınızı koruyan küçük bir çanta.","Un petit sac qui protège votre santé tout au long du voyage.","একটি ছোট ব্যাগ যা সফর জুড়ে আপনার স্বাস্থ্য রক্ষা করে।"),
    sources: ["MoH KSA", "CDC", "ISMP Hajj Guidance"],
    long: {
      ar: {
        intro: "تنظيم الأدوية مفتاح الراحة في الحجّ. هذه إرشادات بسيطة لحقيبةٍ آمنة.",
        keyPoints: ["قائمة بكل أدويتكم بأسمائها العلميّة.","كميّة كافية لكامل الرحلة + 3 أيام احتياطية.","نسخة من الوصفات الطبّيّة مع جواز السفر.","علبة منظّم أدوية بأيام الأسبوع."],
        tips: ["احفظوا الأدوية بعيدًا عن الحرارة المباشرة.","صوّروا الوصفات في هاتفكم.","لا تخلطوا أدويتكم في علبة واحدة بدون تنظيم.","سؤال الصيدليّ قبل أيّ دواء جديد."],
        redFlags: ["فقدتم جرعة من دواءٍ مهم (قلب أو أنسولين).","أعراض غير معتادة بعد دواء.","تأثرت الأدوية بالحرارة أو فقدتم عبوة."],
        closing: "اللهم أعنّا على ذكرك وشكرك وحُسن عبادتك.",
      },
      en: {
        intro: "Organising your medications is the key to a peaceful Hajj. Simple guidance for a safe travel kit.",
        keyPoints: ["A list of all your medicines with generic names.","Enough supply for the trip + 3 extra days.","A copy of prescriptions with your passport.","A weekly pill organiser."],
        tips: ["Keep medicines away from direct heat.","Photograph prescriptions on your phone.","Do not mix all medicines in one unlabelled box.","Ask the pharmacist before starting anything new."],
        redFlags: ["You missed a dose of a critical medicine (heart, insulin).","Unusual symptoms after a medication.","Medicines damaged by heat or a pack lost."],
        closing: "O Allah, help us to remember You, thank You, and worship You well.",
      },
    },
  },
  {
    slug: "diabetes", number: "04", icon: "🩸", accent: "blue",
    title: t("الحاجّ المصاب بالسكري","Pilgrims with Diabetes","ذیابیطس کے ساتھ حج","मधुमेह के साथ हज","Jamaah Diabetes","Diyabetli Hacılar","Pèlerins Diabétiques","ডায়াবেটিস সহ হজযাত্রী"),
    summary: t("رحلة مطمئنة للحاجّ المصاب بالسكري.","A reassuring journey for pilgrims with diabetes.","ذیابیطس کے مریض حاجی کے لیے پُرسکون سفر۔","मधुमेह के हाजी के लिए शांत यात्रा।","Perjalanan tenang bagi jamaah diabetes.","Diyabetli hacılar için huzurlu bir yolculuk.","Un voyage rassurant pour les pèlerins diabétiques.","ডায়াবেটিস রোগীদের জন্য নিশ্চিন্ত হজ যাত্রা।"),
    sources: ["MoH KSA", "Saudi Diabetes Society", "ADA"],
    long: {
      ar: {
        intro: "السكري لا يمنع من الحجّ، لكنّه يحتاج تنظيمًا. هذه إرشادات بسيطة تساعدكم على ضبط السكّر خلال المناسك.",
        keyPoints: ["قياس السكّر صباحًا، قبل النوم، وعند أي عرض.","لا تتركوا الأنسولين في الشمس أو السيارة.","احملوا قطع سكّر أو عصيرًا للهبوط.","سوار طبّي يوضّح إصابتكم بالسكري."],
        tips: ["وجبات صغيرة منتظمة بدل وجبتين كبيرتين.","قلّلوا الحلويات والعصائر المركّزة.","امشوا بالتدريج وتجنّبوا الإجهاد المفاجئ.","نسّقوا مع طبيبكم قبل السفر لضبط الجرعات."],
        redFlags: ["دوارٌ مع تعرّق بارد وارتعاش.","تشوّش الذهن أو ضعف الكلام.","ارتفاع السكّر مع غثيان وتنفّس سريع.","قراءاتٍ أقلّ من 70 أو أعلى من 300 مع أعراض."],
        closing: "اللهم ارزقنا العافية وأتمّ علينا نُسُكنا.",
      },
      en: {
        intro: "Diabetes does not prevent Hajj, but it needs planning. Simple guidance to keep your sugar steady during the rites.",
        keyPoints: ["Check sugar morning, bedtime, and with any symptom.","Never leave insulin in the sun or in a car.","Carry sugar tablets or juice for hypoglycaemia.","Wear a medical bracelet stating you have diabetes."],
        tips: ["Small regular meals rather than two large ones.","Reduce sweets and concentrated juices.","Walk gradually and avoid sudden over-exertion.","Coordinate with your doctor before travel to adjust doses."],
        redFlags: ["Dizziness with cold sweat and tremor.","Confusion or slurred speech.","High sugar with nausea and fast breathing.","Readings under 70 or over 300 with symptoms."],
        closing: "O Allah, grant us well-being and complete our pilgrimage.",
      },
    },
  },
  {
    slug: "heart", number: "05", icon: "❤️", accent: "warm",
    title: t("الحاجّ صاحب القلب","Heart Patients","دل کے مریض","हृदय रोगी","Pasien Jantung","Kalp Hastaları","Maladies Cardiaques","হৃদরোগী হাজী"),
    summary: t("قلبٌ مطمئن في رحاب البيت العتيق.","A calm heart in the house of God.","بیت اللہ میں پُرسکون دل۔","अल्लाह के घर में शांत हृदय।","Hati yang tenang di rumah Allah.","Allah'ın evinde sakin bir kalp.","Un cœur serein dans la maison de Dieu.","আল্লাহর ঘরে প্রশান্ত হৃদয়।"),
    sources: ["AHA", "ESC", "Saudi Heart Association"],
    long: {
      ar: {
        intro: "للحجّاج أصحاب أمراض القلب والضغط: نصائح هادئة لرحلةٍ آمنة.",
        keyPoints: ["استشيروا طبيبكم قبل السفر بشهر على الأقلّ.","لا تنسوا أدوية الضغط وسيولة الدم.","قياس الضغط مرّتين يوميًا إن أمكن.","احملوا تقريرًا طبّيًا حديثًا بالإنجليزية."],
        tips: ["تجنّبوا الازدحام الشديد ووقت الذروة.","استريحوا كلّ 15 دقيقة من المشي.","قلّلوا الملح والمأكولات المالحة.","اشربوا الماء بانتظام دون إفراط."],
        redFlags: ["ألمٌ في الصدر يمتدّ لليد أو الفكّ.","ضيق تنفس شديد مع تعرّق بارد.","دوّار مفاجئ أو قُرب الإغماء.","خفقان قلب سريع لا يهدأ."],
        closing: "ربّنا تقبّل منّا، إنّك أنت السميع العليم.",
      },
      en: {
        intro: "For pilgrims with heart disease and hypertension — quiet guidance for a safe journey.",
        keyPoints: ["Consult your doctor at least one month before travel.","Never miss blood pressure or anticoagulant medications.","Measure blood pressure twice a day if possible.","Carry a recent medical report in English."],
        tips: ["Avoid heavy crowds and peak hours.","Rest every 15 minutes while walking.","Reduce salt and salty foods.","Drink water regularly without overdoing it."],
        redFlags: ["Chest pain spreading to the arm or jaw.","Severe shortness of breath with cold sweat.","Sudden dizziness or near-fainting.","Fast palpitations that will not settle."],
        closing: "Our Lord, accept it from us; truly You are the All-Hearing, the All-Knowing.",
      },
    },
  },
  {
    slug: "respiratory", number: "06", icon: "🫁", accent: "teal",
    title: t("الجهاز التنفّسي","Respiratory Health","تنفّسی صحت","श्वसन स्वास्थ्य","Kesehatan Pernapasan","Solunum Sağlığı","Santé Respiratoire","শ্বাস-প্রশ্বাসের স্বাস্থ্য"),
    summary: t("نَفَسٌ مرتاح طوال أيام الحجّ.","Easy breathing throughout the days of Hajj.","حج کے تمام دنوں میں آسان سانس۔","हज के सभी दिनों में आसान साँस।","Napas lega sepanjang hari Haji.","Hac günleri boyunca rahat nefes.","Respirez facilement tout au long du Hajj.","হজের দিনগুলোতে সহজে শ্বাস নিন।"),
    sources: ["WHO", "CDC", "Saudi MoH Hajj Health"],
    long: {
      ar: {
        intro: "العدوى التنفسية شائعة في التجمّعات. وقايتكم بسيطة وفعّالة.",
        keyPoints: ["الكمّامة في الأماكن المزدحمة المغلقة.","غسل اليدين بالماء والصابون باستمرار.","تجنّبوا لمس الوجه والعينين.","التطعيمات قبل السفر (إنفلونزا، كوفيد إن لزم)."],
        tips: ["مرضى الربو: احملوا البخّاخ دائمًا.","تهوية الغرفة جيّدًا في الفندق.","شرب السوائل الدافئة عند بداية الالتهاب.","الراحة عند الشعور بالإعياء."],
        redFlags: ["ضيق تنفّس مفاجئ أو شديد.","سعال مع بلغم ملوّن أو دم.","حرارة مرتفعة لا تنخفض.","ألم صدر مع التنفّس."],
        closing: "اللهم ارزقنا نَفَسًا في طاعتك ونَفَسًا في ذكرك.",
      },
      en: {
        intro: "Respiratory infections are common in mass gatherings. Prevention is simple and effective.",
        keyPoints: ["Wear a mask in crowded indoor spaces.","Wash hands with soap and water often.","Avoid touching face and eyes.","Get pre-travel vaccines (flu, COVID if indicated)."],
        tips: ["Asthma patients: always carry your inhaler.","Ventilate the hotel room well.","Warm fluids at the first sign of a sore throat.","Rest when feeling unwell."],
        redFlags: ["Sudden or severe shortness of breath.","Cough with colored sputum or blood.","High fever that will not come down.","Chest pain with breathing."],
        closing: "O Allah, grant us breath in Your obedience and breath in Your remembrance.",
      },
    },
  },
  {
    slug: "elderly-care", number: "07", icon: "🧓", accent: "green",
    title: t("سلامة كبار السنّ","Elderly Pilgrim Safety","بزرگ حاجیوں کی حفاظت","बुजुर्ग हाजियों की सुरक्षा","Keselamatan Lansia","Yaşlı Hacı Güvenliği","Sécurité des Pèlerins Âgés","বয়স্ক হাজী সুরক্ষা"),
    summary: t("رحلةٌ كريمة لأعزّ الحجّاج علينا.","A dignified journey for our dearest pilgrims.","ہمارے سب سے عزیز حاجیوں کے لیے باوقار سفر۔","हमारे सबसे प्यारे हाजियों के लिए सम्मानजनक यात्रा।","Perjalanan yang mulia untuk jamaah tercinta.","En değerli hacılarımız için onurlu bir yolculuk.","Un voyage digne pour nos pèlerins les plus chers.","আমাদের প্রিয় হাজীদের জন্য মর্যাদাপূর্ণ যাত্রা।"),
    sources: ["Mass Gathering Medicine", "Saudi Geriatrics", "BGS"],
    long: {
      ar: {
        intro: "كبار السنّ أمانة. مرافقتهم ومراقبتهم تجعل رحلتهم آمنة وممتعة.",
        keyPoints: ["لا يبقَوا وحدهم في الزحام أبدًا.","كرسي متحرّك جاهز عند الحاجة.","سوار يحمل اسمه ورقم المرافق.","قائمة أدويته في جيب المرافق."],
        tips: ["وجبات خفيفة متكرّرة وكثرة السوائل.","الطواف من الدور العلوي أهدأ وأقلّ ازدحامًا.","الراحة بين كلّ نسك ونسك.","حذاء مريح ومضادّ للانزلاق."],
        redFlags: ["السقوط حتى لو بدا بسيطًا.","توقّف الأكل والشرب لساعاتٍ طويلة.","ضعف عام شديد أو خمول غير معتاد.","تشوّش في الوعي أو الكلام."],
        closing: "اللهم متّعهم بالصحّة، وأسعدنا بأن نخدمهم خدمةً تُرضيك.",
      },
      en: {
        intro: "Elderly pilgrims are a trust. Companionship and watchful care make their journey safe and joyful.",
        keyPoints: ["Never leave them alone in crowds.","Have a wheelchair ready when needed.","A bracelet with name and companion's number.","Their medication list in the companion's pocket."],
        tips: ["Frequent small meals and plenty of fluids.","Tawaf from the upper floor is calmer and less crowded.","Rest between each rite.","Comfortable, non-slip shoes."],
        redFlags: ["Any fall, even if it seems minor.","Stopped eating or drinking for many hours.","Severe weakness or unusual lethargy.","Confusion or slurred speech."],
        closing: "O Allah, bless them with health, and let us serve them in a way that pleases You.",
      },
    },
  },
  {
    slug: "foot-care", number: "08", icon: "🦶", accent: "green",
    title: t("العناية بالقدمين","Foot Care & Walking","پاؤں کی دیکھ بھال","पैरों की देखभाल","Perawatan Kaki","Ayak Bakımı","Soins des Pieds","পায়ের যত্ন"),
    summary: t("قدماكم رفيقتاكم في كلّ خطوة.","Your feet are your companions at every step.","ہر قدم پر آپ کے پاؤں ساتھی ہیں۔","हर कदम पर आपके पैर साथी हैं।","Kaki Anda adalah pendamping di setiap langkah.","Her adımda ayaklarınız yol arkadaşınızdır.","Vos pieds sont vos compagnons à chaque pas.","হজের পথে আপনার পা আপনার সঙ্গী।"),
    sources: ["IDF Foot Care", "WHO", "Sports Medicine"],
    long: {
      ar: {
        intro: "العناية بالقدمين أثناء الطواف والسعي والمشي بين المشاعر تحفظكم من البثور والإصابات.",
        keyPoints: ["نعالٌ مريحة مجرَّبة قبل السفر.","جوارب قطنية قطعة احتياط في الحقيبة.","فحص القدمين كلّ مساء.","ترطيب القدمين بكريم بسيط."],
        tips: ["قصّ الأظافر باستقامة قبل السفر.","تجفيف القدمين جيّدًا بعد الوضوء.","لاصقات على نقاط الاحتكاك المعتادة.","مرضى السكري: لا تمشوا حُفاة أبدًا."],
        redFlags: ["جرحٌ مفتوح أو نزفٌ مستمر.","احمرار شديد مع ألم ودفء.","تورّم مفاجئ في إحدى الساقين.","ألمٌ يمنع المشي."],
        closing: "اللهم كما أكرمتنا بالطريق إليك، أكرمنا بالقبول عندك.",
      },
      en: {
        intro: "Looking after your feet during Tawaf, Sa'i, and walking between the holy sites prevents blisters and injuries.",
        keyPoints: ["Comfortable, broken-in sandals before travel.","Cotton socks and a spare pair in your bag.","Check your feet every evening.","Moisturise feet with a simple cream."],
        tips: ["Trim nails straight before travel.","Dry feet well after wudu.","Apply tape to usual friction points.","Diabetics: never walk barefoot."],
        redFlags: ["An open wound or ongoing bleeding.","Severe redness with pain and warmth.","Sudden swelling in one leg.","Pain that prevents walking."],
        closing: "O Allah, as You honoured us with the journey to You, honour us with acceptance.",
      },
    },
  },
  {
    slug: "infection-prevention", number: "09", icon: "🧼", accent: "teal",
    title: t("النظافة والوقاية من العدوى","Hygiene & Infection Prevention","صفائی اور انفیکشن سے بچاؤ","स्वच्छता और संक्रमण से बचाव","Kebersihan & Pencegahan Infeksi","Hijyen ve Enfeksiyon Önleme","Hygiène & Prévention des Infections","স্বাস্থ্যবিধি ও সংক্রমণ প্রতিরোধ"),
    summary: t("نظافة بسيطة، حماية كبيرة.","Simple hygiene, big protection.","سادہ صفائی، بڑی حفاظت۔","सरल स्वच्छता, बड़ी सुरक्षा।","Kebersihan sederhana, perlindungan besar.","Basit hijyen, büyük koruma.","Hygiène simple, grande protection.","সহজ স্বাস্থ্যবিধি, বড় সুরক্ষা।"),
    sources: ["WHO IPC", "CDC", "Saudi MoH Vaccination"],
    long: {
      ar: {
        intro: "في تجمّع الملايين، نظافتكم البسيطة تحميكم وتحمي من حولكم.",
        keyPoints: ["غسل اليدين قبل وبعد كلّ وجبة.","معقّم اليدين دائمًا في الجيب.","لا تشاركوا الأدوات الشخصية.","الكمّامة عند الزحام أو الإعياء."],
        tips: ["اشربوا الماء المعبّأ المختوم.","تجنّبوا الأطعمة المكشوفة.","غطّوا الأنف والفم عند العطس.","تخلّصوا من المناديل في سلال النفايات."],
        redFlags: ["حُمّى مع قشعريرة.","إسهالٌ شديد مع جفاف.","ألمٌ في الحلق مع صعوبة في البلع.","طفحٌ جلديٌّ مفاجئ."],
        closing: "اللهم طهّرنا بالماء والثلج والبَرَد.",
      },
      en: {
        intro: "In a gathering of millions, simple hygiene protects you and those around you.",
        keyPoints: ["Wash hands before and after every meal.","Keep hand sanitiser in your pocket at all times.","Do not share personal items.","Mask up in crowds or when feeling unwell."],
        tips: ["Drink sealed bottled water only.","Avoid uncovered foods.","Cover nose and mouth when sneezing.","Dispose of tissues in bins immediately."],
        redFlags: ["Fever with chills.","Severe diarrhoea with dehydration.","Sore throat with difficulty swallowing.","A sudden skin rash."],
        closing: "O Allah, purify us with water, snow, and hail.",
      },
    },
  },
  {
    slug: "emergency-warning-signs", number: "10", icon: "🚨", accent: "warm",
    title: t("علامات الخطر","Emergency Warning Signs","ایمرجنسی علامات","आपातकालीन चेतावनी","Tanda Bahaya","Acil Uyarı İşaretleri","Signes d'Alerte d'Urgence","জরুরি সতর্ক সংকেত"),
    summary: t("متى نطلب المساعدة الطبّيّة فورًا؟","When to seek urgent medical help.","فوری طبّی مدد کب لیں؟","कब तुरंत चिकित्सा सहायता लें?","Kapan harus mencari bantuan medis segera?","Ne zaman acil tıbbi yardım almalı?","Quand consulter d'urgence un médecin?","কখন জরুরি চিকিৎসা সহায়তা নেবেন?"),
    sources: ["Saudi 937", "SRCA", "WHO Mass Gathering Medicine"],
    long: {
      ar: {
        intro: "بعض الأعراض لا تحتمل الانتظار. عند ظهورها اطلبوا المساعدة فورًا — فريق إشفاء معكم على واتساب على مدار الساعة.",
        keyPoints: ["اتّصلوا بـ 937 لطوارئ الصحّة في السعودية.","997 للهلال الأحمر السعودي.","911 للطوارئ الموحّد.","ابقَوا مع المريض، وابعثوا أحدًا للمساعدة."],
        tips: ["احفظوا الأرقام في هاتفكم قبل السفر.","علّموا المرافقين موقعكم بدقّة.","تطبيق \"أسعفني\" يساعد في تحديد الموقع.","لا تنقلوا المريض الخطير بأنفسكم."],
        redFlags: ["ألم صدر شديد أو ضيق تنفّس مفاجئ.","فقدان الوعي أو تشنّجات.","ضعف نصفي مفاجئ أو صعوبة في الكلام.","نزفٌ شديد لا يتوقّف.","ارتفاع حرارة شديد مع تشوّش ذهني."],
        closing: "اللهم احفظهم في حلِّهم وترحالهم، وردَّهم سالمين غانمين.",
      },
      en: {
        intro: "Some symptoms cannot wait. When they appear, seek help immediately — the Eshfaa team is on WhatsApp 24/7.",
        keyPoints: ["Call 937 for Saudi Health Emergency.","997 for Saudi Red Crescent.","911 for unified emergency.","Stay with the patient and send someone for help."],
        tips: ["Save these numbers in your phone before travel.","Make sure companions know your exact location.","The \"As'efni\" app helps with location.","Do not move a critically ill patient yourself."],
        redFlags: ["Severe chest pain or sudden shortness of breath.","Loss of consciousness or seizures.","Sudden one-sided weakness or difficulty speaking.","Heavy bleeding that will not stop.","Very high fever with confusion."],
        closing: "O Allah, protect them in their travels and return them safely.",
      },
    },
  },
];

export const getTopic = (slug: string) => TOPICS.find((t) => t.slug === slug);
