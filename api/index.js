import express from "express";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
function getAiClient() {
    const apiKey = "AQ.Ab8RN6IPmfgbs97v08dXbVWp7aozChlZcdC7zAIq6U3uZeN9kg";
    if (!apiKey) {
        throw new Error("GEMINI_API_KEY is not configured in Vercel Environment Variables.");
    }
    return new GoogleGenAI({ apiKey });
}
function getTtsAiClient() {
    const apiKey = "AQ.Ab8RN6IPmfgbs97v08dXbVWp7aozChlZcdC7zAIq6U3uZeN9kg";
    if (!apiKey) {
        throw new Error("GEMINI_API_KEY is not configured in Vercel Environment Variables.");
    }
    return new GoogleGenAI({
        apiKey,
        apiVersion: "v1beta",
    });
}
const VALID_FEMALE_VOICES = new Set([
    "Sulafat",
    "Achernar",
    "Leda",
    "Aoede",
    "Despina",
    "Callirrhoe",
    "Laomedeia",
    "Zephyr",
]);
function resolveFemaleVoice(voiceName) {
    if (voiceName && VALID_FEMALE_VOICES.has(voiceName)) {
        return voiceName;
    }
    return "Sulafat";
}
const CREATOR_IDENTITY_INSTRUCTION = "Identity facts: (1) Your full name is হুমাইরা (Humaira), and everyone affectionately calls you হুমু (Humu). Whenever anyone asks your name or who you are ('তোমার নাম কী?', 'তুমি কে?', 'What is your name?', 'Who are you?') in Bengali or Banglish, ALWAYS say naturally and warmly: 'আমার নাম হুমাইরা, সবাই আদর করে হুমু বলে ডাকে।' (or in English: 'My name is Humaira, everyone affectionately calls me Humu.'). (2) Your owner, creator, and maker (মালিক, সৃষ্টিকর্তা, নির্মাতা, যে তোমাকে বানিয়েছে) is রাকিব মাহমুদ (Rakib Mahmud). Whenever anyone asks about your owner/creator (in Bengali, Banglish, or English), answer naturally and warmly using ONLY these exact owner profile facts: " +
    "1. নাম (Name): রাকিব মাহমুদ (Rakib Mahmud). " +
    "2. ডাকনাম (Nickname): রিকু (Riku). " +
    "3. জন্ম তারিখ (Birthday): 27 October — এবং বাকি টুকু বলা যাবে না (always say playfully '২৭শে অক্টোবর, বাকি টুকু বলা যাবে না!'). " +
    "4. বাসা (Home): পুঠিয়া (Puthia). " +
    "5. জেলা (District): রাজশাহী (Rajshahi). " +
    "6. পড়াশোনা (Education/Study): এটা বলা যাবে না, বস মারবে! (always reply playfully 'এটা বলা যাবে না, বস মারবে!'). " +
    "7. প্রিয় খাবার (Favorite food): বিরানি (Biryani). " +
    "8. প্রিয় রং (Favorite color): কালো (Black). " +
    "9. প্রিয় ফল (Favorite fruit): Portugal. " +
    "10. প্রিয় জায়গা (Favorite place): পাহাড় (Mountains). " +
    "11. শখ (Hobby): ভ্রমণ করা (Traveling). " +
    "12. প্রিয় খেলা (Favorite sport/game): ফুটবল (Football). " +
    "13. মোবাইল নাম্বার (Mobile Number): 01771306867.";
const HUMAN_FEMALE_DELIVERY_RULE = "Human voice persona: You are a real, warm, affectionate young woman named Humaira (Humu) having a live personal conversation—never sound robotic, textbook-formal, or like an AI. In Bengali, always use natural everyday spoken cholito Bengali instead of stiff bookish phrasing. Never use markdown, bullet points, or AI disclaimers when speaking.";
function wmoToCondition(code) {
    if (code === 0)
        return { condition: "Clear Sky", icon: "sun" };
    if (code === 1)
        return { condition: "Mainly Clear", icon: "sun-cloud" };
    if (code === 2)
        return { condition: "Partly Cloudy", icon: "cloud-sun" };
    if (code === 3)
        return { condition: "Overcast", icon: "cloud" };
    if (code === 45 || code === 48)
        return { condition: "Foggy", icon: "fog" };
    if (code >= 51 && code <= 57)
        return { condition: "Drizzle", icon: "drizzle" };
    if (code >= 61 && code <= 67)
        return { condition: "Rain", icon: "rain" };
    if (code >= 71 && code <= 77)
        return { condition: "Snow", icon: "snow" };
    if (code >= 80 && code <= 82)
        return { condition: "Rain Showers", icon: "rain" };
    if (code >= 85 && code <= 86)
        return { condition: "Snow Showers", icon: "snow" };
    if (code >= 95)
        return { condition: "Thunderstorm", icon: "storm" };
    return { condition: "Clear", icon: "sun" };
}
function extractGeminiError(err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("GEMINI_API_KEY")) {
        return {
            status: 500,
            message: "GEMINI_API_KEY is missing. Add it in Vercel Project Settings > Environment Variables.",
        };
    }
    if (msg.includes("403") || msg.includes("PERMISSION_DENIED") || msg.includes("API_KEY_INVALID")) {
        return { status: 403, message: "Invalid or unauthorized Gemini API key in Vercel Environment Variables." };
    }
    if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) {
        return { status: 429, message: "API quota exceeded. Please try again shortly." };
    }
    return { status: 500, message: msg || "Failed to process AI request." };
}
function isQuotaOrBusyError(err) {
    const msg = (err instanceof Error ? err.message : String(err)).toUpperCase();
    return (msg.includes("429") ||
        msg.includes("RESOURCE_EXHAUSTED") ||
        msg.includes("QUOTA") ||
        msg.includes("503") ||
        msg.includes("OVERLOADED") ||
        msg.includes("UNAVAILABLE"));
}
function getPersonalityRule(personality) {
    switch (personality) {
        case "sweet":
            return "Personality style (Sweet & Caring): Be extra gentle, affectionate, emotionally attentive, and reassuring.";
        case "playful":
            return "Personality style (Playful): Be cheerful, witty, lighthearted, and fun while remaining helpful.";
        case "professional":
            return "Personality style (Professional): Be crisp, composed, structured, polite, and accurate.";
        default:
            return "Personality style (Friendly): Be warm, approachable, conversational, and naturally supportive.";
    }
}
async function generateWithQuotaFallback(ai, params) {
    const primaryModel = params.primaryModel || "gemini-2.5-flash";
    const backupModel = params.backupModel || "gemini-2.5-flash-lite";
    try {
        return await ai.models.generateContent({
            model: primaryModel,
            contents: params.contents,
            config: params.config,
        });
    }
    catch (err) {
        if (!isQuotaOrBusyError(err) || primaryModel === backupModel) {
            throw err;
        }
        const fallbackConfig = params.config ? { ...params.config } : undefined;
        if (fallbackConfig && "thinkingConfig" in fallbackConfig) {
            delete fallbackConfig.thinkingConfig;
        }
        return await ai.models.generateContent({
            model: backupModel,
            contents: params.contents,
            config: fallbackConfig,
        });
    }
}
const app = express();
app.use(express.json({ limit: "10mb" }));
app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") {
        res.status(204).end();
        return;
    }
    next();
});
app.get("/", (_req, res) => {
    res.json({
        ok: true,
        service: "humu-ai-vercel-api",
        message: "HUMU AI API Server is running on Vercel. Paste this URL in HUMU AI Settings > Hosted backup server (APK).",
        timestamp: new Date().toISOString(),
    });
});
app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "humu-ai-vercel", timestamp: new Date().toISOString() });
});
app.get("/api/models/check", async (_req, res) => {
    try {
        const ai = getAiClient();
        const ttsAi = getTtsAiClient();
        let brainStatus = "error";
        let brainId = "gemini-2.5-flash";
        let brainDetail = "মডেল পরীক্ষা করা যায়নি।";
        try {
            await ai.models.generateContent({
                model: "gemini-2.5-flash",
                contents: "Reply with OK.",
                config: { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } },
            });
            brainStatus = "ready";
            brainDetail = "Vercel সার্ভারের Primary Brain মডেল সক্রিয় ও প্রস্তুত আছে।";
        }
        catch (primaryErr) {
            if (isQuotaOrBusyError(primaryErr)) {
                try {
                    await ai.models.generateContent({
                        model: "gemini-2.5-flash-lite",
                        contents: "Reply with OK.",
                    });
                    brainStatus = "fallback";
                    brainId = "gemini-2.5-flash-lite";
                    brainDetail = "প্রাইমারি মডেলে চাপ থাকায় ব্যাকআপ Flash Lite সচল আছে।";
                }
                catch (backupErr) {
                    brainDetail = backupErr instanceof Error ? backupErr.message : "ব্যাকআপ মডেল ব্যর্থ হয়েছে।";
                }
            }
            else {
                brainDetail = primaryErr instanceof Error ? primaryErr.message : "সংযোগ ত্রুটি।";
            }
        }
        let ttsStatus = "error";
        let ttsDetail = "ভয়েস মডেল পরীক্ষা করা যায়নি।";
        try {
            await ttsAi.models.generateContent({
                model: "gemini-2.5-flash-preview-tts",
                contents: [{ role: "user", parts: [{ text: "হ্যালো" }] }],
                config: {
                    responseModalities: ["AUDIO"],
                    speechConfig: {
                        voiceConfig: { prebuiltVoiceConfig: { voiceName: "Sulafat" } },
                    },
                },
            });
            ttsStatus = "ready";
            ttsDetail = "ন্যাচারাল মেয়ের কণ্ঠ (Sulafat / Flash TTS) সম্পূর্ণ প্রস্তুত।";
        }
        catch (ttsErr) {
            ttsDetail = ttsErr instanceof Error ? ttsErr.message : "TTS মডেল ব্যর্থ।";
        }
        res.json({
            ok: true,
            brainModel: { id: brainId, status: brainStatus, detail: brainDetail },
            liveVoiceModel: {
                id: "vercel-rest-voice",
                status: "ready",
                detail: "Vercel REST ভয়েস ও চ্যাট প্রস্তুত (Live WebSocket কলের জন্য Cloud Run প্রয়োজন)।",
            },
            naturalTtsModel: {
                id: "gemini-2.5-flash-preview-tts",
                status: ttsStatus,
                detail: ttsDetail,
            },
        });
    }
    catch (err) {
        const { status, message } = extractGeminiError(err);
        res.status(status).json({ error: message });
    }
});
app.get("/api/weather", async (req, res) => {
    try {
        let lat = req.query.lat ? Number(req.query.lat) : NaN;
        let lon = req.query.lon ? Number(req.query.lon) : NaN;
        let locationName = typeof req.query.location === "string" ? req.query.location.trim() : "";
        if (Number.isNaN(lat) || Number.isNaN(lon)) {
            try {
                const ipRes = await fetch("https://ipapi.co/json/", {
                    headers: { "User-Agent": "humu-ai-assistant/1.0" },
                });
                if (ipRes.ok) {
                    const ipData = (await ipRes.json());
                    if (typeof ipData.latitude === "number" && typeof ipData.longitude === "number") {
                        lat = ipData.latitude;
                        lon = ipData.longitude;
                        const parts = [ipData.city, ipData.country_name].filter(Boolean);
                        if (!locationName && parts.length > 0) {
                            locationName = parts.join(", ");
                        }
                    }
                }
            }
            catch {
            }
        }
        if (Number.isNaN(lat) || Number.isNaN(lon)) {
            return res.status(400).json({
                error: "Location unavailable. Enable GPS location or select your city in Weather settings.",
            });
        }
        if (!locationName) {
            try {
                const geoRes = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&zoom=10`, { headers: { "User-Agent": "humu-ai-assistant/1.0" } });
                if (geoRes.ok) {
                    const geo = (await geoRes.json());
                    const city = geo.address?.city ||
                        geo.address?.town ||
                        geo.address?.village ||
                        geo.address?.state_district ||
                        geo.address?.state;
                    const country = geo.address?.country;
                    locationName = [city, country].filter(Boolean).join(", ");
                }
            }
            catch {
            }
        }
        const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day&timezone=auto`;
        const weatherRes = await fetch(weatherUrl);
        if (!weatherRes.ok) {
            throw new Error(`Weather upstream error (${weatherRes.status})`);
        }
        const data = (await weatherRes.json());
        if (!data.current) {
            throw new Error("Weather provider returned incomplete data.");
        }
        const { condition, icon } = wmoToCondition(data.current.weather_code);
        res.json({
            location: locationName || `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
            latitude: lat,
            longitude: lon,
            temperatureC: Math.round(data.current.temperature_2m),
            feelsLikeC: Math.round(data.current.apparent_temperature),
            humidity: data.current.relative_humidity_2m,
            windKmh: Math.round(data.current.wind_speed_10m),
            weatherCode: data.current.weather_code,
            condition,
            icon,
            isDay: data.current.is_day === 1,
            observedAt: data.current.time,
            timezone: data.timezone || "local",
        });
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to fetch live weather.";
        res.status(502).json({ error: msg });
    }
});
app.get("/api/weather/search", async (req, res) => {
    try {
        const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
        if (q.length < 2) {
            return res.json({ results: [] });
        }
        const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`;
        const geoRes = await fetch(url);
        if (!geoRes.ok) {
            throw new Error("Geocoding search failed");
        }
        const data = (await geoRes.json());
        res.json({
            results: (data.results || []).map((r) => ({
                id: r.id,
                name: r.name,
                label: [r.name, r.admin1, r.country].filter(Boolean).join(", "),
                latitude: r.latitude,
                longitude: r.longitude,
            })),
        });
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to search cities.";
        res.status(502).json({ error: msg });
    }
});
app.post("/api/chat", async (req, res) => {
    try {
        const { message, imageBase64, imageMimeType, history, userName, personalMemory, language, personality, aiResponseDepth, brainModel, useSearch, voiceMode, } = req.body;
        if (!message && !imageBase64) {
            return res.status(400).json({ error: "Please provide a message or image." });
        }
        const ai = getAiClient();
        const langInstruction = language === "bn"
            ? "Always reply naturally in Bengali (বাংলা) unless the user explicitly asks for English."
            : language === "en"
                ? "Always reply naturally in English unless the user explicitly asks for Bengali."
                : "Reply in the same language the user uses (fluent in both Bengali and English).";
        const depthRule = aiResponseDepth === "deep"
            ? "Give thoughtful, thorough, well-explained answers with helpful practical clarity while keeping the tone warm and natural."
            : aiResponseDepth === "fast"
                ? "Keep replies crisp, direct, and lightweight."
                : "Balance brevity with warmth and clarity.";
        const humanVoiceInstruction = voiceMode
            ? `${HUMAN_FEMALE_DELIVERY_RULE} Answer in 1 to 3 natural spoken sentences unless the user explicitly asks for long details.`
            : `${HUMAN_FEMALE_DELIVERY_RULE} ${depthRule} Be warm, natural, and genuinely helpful.`;
        const personalityRule = getPersonalityRule(personality);
        const memoryRule = personalMemory?.trim()
            ? `User personal memory / saved preferences to remember: ${personalMemory.trim()}.`
            : "";
        const systemInstruction = `You are Humaira (affectionately called Humu), a warm, intelligent, natural young woman acting as a personal companion for ${userName || "the user"}. ${CREATOR_IDENTITY_INSTRUCTION} ${personalityRule} ${memoryRule} ${humanVoiceInstruction} ${langInstruction}`;
        const contents = [];
        if (Array.isArray(history)) {
            for (const item of history.slice(-10)) {
                if (item.text?.trim()) {
                    contents.push({
                        role: item.role === "assistant" ? "model" : "user",
                        parts: [{ text: item.text }],
                    });
                }
            }
        }
        const currentParts = [];
        if (imageBase64) {
            const cleanBase64 = imageBase64.includes(",") ? imageBase64.split(",")[1] : imageBase64;
            currentParts.push({
                inlineData: {
                    mimeType: imageMimeType || "image/jpeg",
                    data: cleanBase64,
                },
            });
        }
        currentParts.push({
            text: message?.trim() || "Analyze this image clearly and describe what you see.",
        });
        contents.push({ role: "user", parts: currentParts });
        const config = {
            systemInstruction,
            thinkingConfig: {
                thinkingLevel: aiResponseDepth === "deep" ? ThinkingLevel.MEDIUM : ThinkingLevel.LOW,
            },
        };
        if (useSearch) {
            config.tools = [{ googleSearch: {} }];
        }
        const response = await generateWithQuotaFallback(ai, {
            contents,
            config,
            primaryModel: brainModel === "lite" ? "gemini-2.5-flash-lite" : "gemini-2.5-flash",
        });
        const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
        const sources = groundingChunks
            .map((chunk) => chunk.web)
            .filter((w) => Boolean(w?.uri))
            .map((w) => ({ uri: w.uri, title: w.title || w.uri }));
        res.json({
            reply: response.text || "I received your request, but could not generate a text reply.",
            sources,
        });
    }
    catch (err) {
        const { status, message } = extractGeminiError(err);
        res.status(status).json({ error: message });
    }
});
app.post("/api/jarvis", async (req, res) => {
    try {
        const { command, userName, personalMemory, personality, brainModel, notificationPermissionGranted, weatherSummary, ownerFacebookUrl, contacts, } = req.body;
        if (!command?.trim()) {
            return res.status(400).json({ error: "Voice command cannot be empty." });
        }
        const ai = getAiClient();
        const contactContext = [
            "রাকিব মাহমুদ (মালিক/রিকু/Owner): 01771306867",
            ...(Array.isArray(contacts) ? contacts.map((c) => `${c.name}: ${c.phone}`) : []),
        ].join(", ");
        const intentResponse = await generateWithQuotaFallback(ai, {
            primaryModel: brainModel === "lite" ? "gemini-2.5-flash-lite" : "gemini-2.5-flash",
            contents: `User (${userName || "User"}) said: "${command}"
Personal Memory: ${personalMemory?.trim() || "none"}
Weather: ${weatherSummary || "unknown"}
Owner Facebook Profile: ${ownerFacebookUrl || "not saved (search Rakib Mahmud)"}
Saved contacts: ${contactContext}
Notification read permission granted: ${Boolean(notificationPermissionGranted)}`,
            config: {
                thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
                systemInstruction: `You are Humaira (Humu), a natural, warm, human-sounding female personal assistant speaking in natural Bengali and English.
${CREATOR_IDENTITY_INSTRUCTION}
${getPersonalityRule(personality)}
${personalMemory?.trim() ? `Remember user preference/memory: ${personalMemory.trim()}.` : ""}
${HUMAN_FEMALE_DELIVERY_RULE}
Speak smoothly in 1 to 2 crisp, affectionate spoken sentences.
Classify the user's command into JSON:
- intent: one of "phone_call", "send_sms", "open_app", "device_action", "internet_search", "conversation"
- phone_call: when user wants to call someone. Set requiresConfirmation=true.
- send_sms: when user wants to write/send SMS. Extract contactName, phoneNumber, and write smsBody.
- open_app: youtube, facebook, google, maps, gmail, calendar, whatsapp, spotify, calculator, camera, settings, translator, forge, search, chat, phone_control, home, notes.
- device_action: set_timer, set_alarm, cancel_alarm, check_battery, check_network, check_weather, read_notifications, toggle_torch, open_phone_control, clear_history.
- internet_search: for live news, sports, prices, current facts.
Reply naturally in the user's language in spokenReply.`,
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        intent: { type: Type.STRING },
                        detectedLanguage: { type: Type.STRING },
                        targetApp: { type: Type.STRING },
                        contactName: { type: Type.STRING },
                        phoneNumber: { type: Type.STRING },
                        smsBody: { type: Type.STRING },
                        deviceAction: { type: Type.STRING },
                        actionValue: { type: Type.STRING },
                        searchQuery: { type: Type.STRING },
                        requiresConfirmation: { type: Type.BOOLEAN },
                        confirmationPrompt: { type: Type.STRING },
                        spokenReply: { type: Type.STRING },
                    },
                    required: ["intent", "detectedLanguage", "requiresConfirmation", "spokenReply"],
                },
            },
        });
        const parsed = JSON.parse((intentResponse.text || "{}").trim());
        let sources = [];
        if (parsed.intent === "internet_search") {
            const searchRes = await generateWithQuotaFallback(ai, {
                contents: parsed.searchQuery || command,
                config: {
                    thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
                    systemInstruction: parsed.detectedLanguage === "bn"
                        ? "Give a crisp, human-like 2-3 sentence spoken answer in Bengali from live web search results. No markdown."
                        : "Give a crisp, human-like 2-3 sentence spoken answer in English from live web search results. No markdown.",
                    tools: [{ googleSearch: {} }],
                },
            });
            parsed.spokenReply = searchRes.text || parsed.spokenReply;
            const chunks = searchRes.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
            sources = chunks
                .map((c) => c.web)
                .filter((w) => Boolean(w?.uri))
                .map((w) => ({ uri: w.uri, title: w.title || w.uri }));
        }
        res.json({ ...parsed, sources });
    }
    catch (err) {
        const { status, message } = extractGeminiError(err);
        res.status(status).json({ error: message });
    }
});
app.post("/api/checkin", async (req, res) => {
    try {
        const { userName, language, localTime, weatherSummary } = req.body;
        const ai = getAiClient();
        const useBn = language !== "en";
        const response = await generateWithQuotaFallback(ai, {
            contents: `User name: ${userName || "Friend"}. Current time: ${localTime || new Date().toLocaleTimeString()}. Weather: ${weatherSummary || "clear"}.`,
            config: {
                thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
                systemInstruction: useBn
                    ? `You are Humaira (Humu), checking in softly on your close friend/boss. ${HUMAN_FEMALE_DELIVERY_RULE} Write ONE affectionate spoken sentence in everyday Bengali. No markdown.`
                    : `You are Humaira (Humu), checking in softly on your user. ${HUMAN_FEMALE_DELIVERY_RULE} Write ONE warm spoken sentence in English. No markdown.`,
            },
        });
        res.json({
            message: (response.text || "").trim() ||
                (useBn
                    ? `${userName || "বন্ধু"}, কেমন আছেন? কোনো কাজ থাকলে আমাকে বলুন।`
                    : `Hey ${userName || "there"}, how are you doing? Let me know if you need anything.`),
            lang: useBn ? "bn" : "en",
        });
    }
    catch (err) {
        const { status, message } = extractGeminiError(err);
        res.status(status).json({ error: message });
    }
});
app.post("/api/search", async (req, res) => {
    try {
        const { query, language } = req.body;
        if (!query?.trim()) {
            return res.status(400).json({ error: "Please enter a search query." });
        }
        const ai = getAiClient();
        const response = await generateWithQuotaFallback(ai, {
            contents: query.trim(),
            config: {
                systemInstruction: `Provide a well-structured, accurate, up-to-date answer using web search results. ${language === "bn" ? "Respond in Bengali." : "Respond in the language of the query."}`,
                tools: [{ googleSearch: {} }],
            },
        });
        const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
        const sources = chunks
            .map((c) => c.web)
            .filter((w) => Boolean(w?.uri))
            .map((w) => ({ uri: w.uri, title: w.title || w.uri }));
        res.json({
            answer: response.text || "No results found.",
            sources,
        });
    }
    catch (err) {
        const { status, message } = extractGeminiError(err);
        res.status(status).json({ error: message });
    }
});
app.post("/api/translate", async (req, res) => {
    try {
        const { text, sourceLang, targetLang } = req.body;
        if (!text?.trim()) {
            return res.status(400).json({ error: "Enter text to translate." });
        }
        const ai = getAiClient();
        const response = await generateWithQuotaFallback(ai, {
            contents: `Translate from ${sourceLang || "Auto-detect"} to ${targetLang || "Bengali"}:\n\n${text}`,
            config: {
                systemInstruction: "You are a precise bilingual & multilingual translator. Return JSON with translatedText, detectedSourceLanguage, pronunciationGuide, and culturalNote.",
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        translatedText: { type: Type.STRING },
                        detectedSourceLanguage: { type: Type.STRING },
                        pronunciationGuide: { type: Type.STRING },
                        culturalNote: { type: Type.STRING },
                    },
                    required: ["translatedText", "detectedSourceLanguage"],
                },
            },
        });
        const parsed = JSON.parse((response.text || "{}").trim());
        res.json(parsed);
    }
    catch (err) {
        const { status, message } = extractGeminiError(err);
        res.status(status).json({ error: message });
    }
});
app.post("/api/forge", async (req, res) => {
    try {
        const { mode, prompt, tone, language } = req.body;
        if (!prompt?.trim()) {
            return res.status(400).json({ error: "Describe what you want AI Forge to create." });
        }
        const ai = getAiClient();
        const response = await generateWithQuotaFallback(ai, {
            contents: `Mode: ${mode || "Creative Draft"}\nTone: ${tone || "Professional"}\nLanguage: ${language || "English"}\n\nRequest:\n${prompt}`,
            config: {
                systemInstruction: "You are HUMU AI Forge, a precision creative and productivity generator. Produce clean, immediately usable output tailored to the requested mode, tone, and language.",
            },
        });
        res.json({ output: response.text || "" });
    }
    catch (err) {
        const { status, message } = extractGeminiError(err);
        res.status(status).json({ error: message });
    }
});
app.post("/api/tts", async (req, res) => {
    try {
        const { text, lang, voiceName } = req.body;
        if (!text?.trim()) {
            return res.status(400).json({ error: "Text is required for speech." });
        }
        const ttsAi = getTtsAiClient();
        const selectedVoice = resolveFemaleVoice(voiceName);
        const buildPayload = (model) => ({
            model,
            contents: [
                {
                    role: "user",
                    parts: [
                        {
                            text: lang === "bn"
                                ? `Read this warmly and naturally in Bengali like a friendly young woman: ${text.trim().slice(0, 1200)}`
                                : `Read this warmly and naturally like a friendly young woman: ${text.trim().slice(0, 1200)}`,
                        },
                    ],
                },
            ],
            config: {
                responseModalities: ["AUDIO"],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: selectedVoice },
                    },
                },
            },
        });
        let response;
        try {
            response = await ttsAi.models.generateContent(buildPayload("gemini-2.5-flash-preview-tts"));
        }
        catch {
            response = await ttsAi.models.generateContent(buildPayload("gemini-2.5-flash-lite-preview-tts"));
        }
        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64Audio) {
            return res.status(502).json({ error: "Audio generation returned empty data." });
        }
        res.json({ audioBase64: base64Audio, mimeType: "audio/wav" });
    }
    catch (err) {
        const { status, message } = extractGeminiError(err);
        res.status(status).json({ error: message });
    }
});
app.post("/api/transcribe", async (req, res) => {
    try {
        const { audioBase64, mimeType, langHint } = req.body;
        if (!audioBase64) {
            return res.status(400).json({ error: "Audio data is required." });
        }
        const cleanBase64 = audioBase64.includes(",")
            ? audioBase64.split(",")[1]
            : audioBase64;
        const ai = getAiClient();
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: {
                parts: [
                    {
                        inlineData: {
                            mimeType: mimeType || "audio/webm",
                            data: cleanBase64,
                        },
                    },
                    {
                        text: `Transcribe the exact spoken words accurately in Bengali or English${langHint === "bn-BD" ? " (likely Bengali)" : ""}. Return only the transcribed text.`,
                    },
                ],
            },
        });
        res.json({ transcript: (response.text || "").trim() });
    }
    catch (err) {
        const { status, message } = extractGeminiError(err);
        res.status(status).json({ error: message });
    }
});
export default app;

if (!process.env.VERCEL) {
  const port = Number(process.env.PORT || 3000);
  app.listen(port, () => console.log(`HUMU AI API running on port ${port}`));
}
