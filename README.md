# HUMU AI — Vercel API Backend

এই ফোল্ডারটি সরাসরি **Vercel**-এ ডিপ্লয় করার জন্য প্রস্তুত করা হয়েছে।

## Vercel-এ ডিপ্লয় করার ধাপ (১ মিনিট):
1. এই ZIP ফাইলটি Extract/Unzip করুন অথবা ফোল্ডারটি একটি GitHub রিপোজিটরিতে আপলোড করুন।
2. [vercel.com](https://vercel.com)-এ গিয়ে **Add New Project** -> ফোল্ডার/রিপো সিলেক্ট করুন।
3. **Environment Variables** সেকশনে গিয়ে নিচের ভ্যারিয়েবলটি যোগ করুন:
   - **Name**: `GEMINI_API_KEY`
   - **Value**: আপনার Google AI Studio Gemini API Key (`https://aistudio.google.com/api-keys`)
4. **Deploy** বাটনে চাপ দিন।
5. ডিপ্লয় হয়ে গেলে পাওয়া URL (যেমন: `https://humu-ai-api.vercel.app`) কপি করে আপনার ফোনের HUMU AI অ্যাপের:
   **Settings > Hosted backup server (APK)** অপশনে বসিয়ে **Save & test server** চাপুন।

## কোন কোন ফিচার চলবে:
- Chat with AI, Camera Vision, AI Search, Translator, AI Forge, Smart Notes AI, Daily Briefing
- Natural Female Voice TTS (`/api/tts`) ও Voice Transcription (`/api/transcribe`)
- Jarvis Voice Command (`/api/jarvis`) এবং Live Weather (`/api/weather`)

*(নোট: Vercel Serverless-এ দীর্ঘসময়ের WebSocket সাপোর্ট না থাকায় রিয়েল-টাইম Live Call `/api/live` ছাড়া বাকি সব API ফিচার পূর্ণাঙ্গভাবে চলবে।)*
