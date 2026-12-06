"use client";

import { useState, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

type Medicine = {
  id: string;
  name: string;
  dosage: string;
  scheduled_time: string;
  taken_today: boolean;
  last_taken_at: string | null;
};

type FamilyMember = {
  id: string;
  name: string;
  relationship: string;
  phone: string;
  photo_url: string | null;
  is_caregiver: boolean;
};

type SpendingRequest = {
  id: string;
  item_name: string;
  amount: number;
  status: string;
};

export default function NestifyDashboard({ userId }: { userId: string }) {
  const supabase = createClient();

  // Live Clock & Auto Calm Mode (After 4:00 PM / 16:00)
  const [now, setNow] = useState<Date>(new Date());
  const [calmMode, setCalmMode] = useState<boolean>(false);
  const [manualCalmOverride, setManualCalmOverride] = useState<boolean | null>(null);
  const [soothingAudioPlaying, setSoothingAudioPlaying] = useState<boolean>(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // 30-Minute Hydration & Food Reminder
  const [secondsToHydrate, setSecondsToHydrate] = useState<number>(1800);
  const [hydrationBanner, setHydrationBanner] = useState<boolean>(false);

  // Medicines (Double-dose lock)
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [medName, setMedName] = useState("");
  const [medDosage, setMedDosage] = useState("");
  const [medTime, setMedTime] = useState("09:00 AM");
  const [medWarning, setMedWarning] = useState<string | null>(null);

  // Family Safe-List & Voice Caller ID Announcer
  const [family, setFamily] = useState<FamilyMember[]>([]);
  const [famName, setFamName] = useState("");
  const [famRelation, setFamRelation] = useState("");
  const [famPhone, setFamPhone] = useState("");
  const [famPhoto, setFamPhoto] = useState("");
  const [activeCaller, setActiveCaller] = useState<FamilyMember | null>(null);

  // Spending Shield
  const [spending, setSpending] = useState<SpendingRequest[]>([]);
  const [shopItem, setShopItem] = useState("");
  const [shopAmount, setShopAmount] = useState("");
  const [shieldNotice, setShieldNotice] = useState<string | null>(null);

  // GPS Safe-Zone
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [homeCoords, setHomeCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [outsideSafeZone, setOutsideSafeZone] = useState<boolean>(false);
  const [gpsStatus, setGpsStatus] = useState<string>("Checking GPS...");

  // Reassuring AI Companion Chat
  const [chatInput, setChatInput] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [messages, setMessages] = useState<{ sender: "ai" | "user"; text: string }[]>([
    {
      sender: "ai",
      text: "Hello! You are safe at home. Ask me anything—even if you ask the same question ten times, I am always happy to answer.",
    },
  ]);

  // Text-to-Speech Voice Narration Helper
  const speak = (text: string) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.92;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  // Load saved data from Supabase
  const loadAllData = async () => {
    const { data: meds } = await supabase
      .from("medicines")
      .select("*")
      .order("scheduled_time", { ascending: true });
    if (meds) setMedicines(meds);

    const { data: fam } = await supabase.from("family_safelist").select("*");
    if (fam) setFamily(fam);

    const { data: spend } = await supabase
      .from("spending_requests")
      .select("*")
      .order("created_at", { ascending: false });
    if (spend) setSpending(spend);
  };

  useEffect(() => {
    loadAllData();
  }, []);

  // Live Clock, 4:00 PM Auto-Calm Check & 30-Min Hydration Countdown
  useEffect(() => {
    const timer = setInterval(() => {
      const current = new Date();
      setNow(current);

      const isAfter4PM = current.getHours() >= 16;
      if (manualCalmOverride !== null) {
        setCalmMode(manualCalmOverride);
      } else {
        setCalmMode(isAfter4PM);
      }

      setSecondsToHydrate((prev) => {
        if (prev <= 1) {
          setHydrationBanner(true);
          speak("Gentle reminder: Please drink a glass of water and have a small snack.");
          return 1800;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [manualCalmOverride]);

  // Live GPS Tracking & Safe-Zone Check
  useEffect(() => {
    if (!("geolocation" in navigator)) {
      setGpsStatus("GPS not supported on this browser.");
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCoords({ lat, lng });

        let baseHome = homeCoords;
        if (!baseHome) {
          baseHome = { lat, lng };
          setHomeCoords(baseHome);
        }

        // Approximate distance check (~150 meters threshold)
        const distDeg = Math.hypot(lat - baseHome.lat, lng - baseHome.lng);
        const isOutside = distDeg > 0.0015;
        setOutsideSafeZone(isOutside);
        setGpsStatus(
          isOutside
            ? "ALERT: Outside Home Safe Zone! Caregiver notified."
            : "Inside Home Safe Zone"
        );

        await supabase.from("gps_logs").insert({
          user_id: userId,
          latitude: lat,
          longitude: lng,
          is_outside_safe_zone: isOutside,
        });
      },
      () => setGpsStatus("Enable browser location permission for GPS safety."),
      { enableHighAccuracy: true }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [homeCoords]);

  // Soothing Ambient Music Generator (Web Audio API — zero external MP3 needed)
  const toggleSoothingMusic = () => {
    if (soothingAudioPlaying) {
      audioCtxRef.current?.close();
      audioCtxRef.current = null;
      setSoothingAudioPlaying(false);
      return;
    }
    const ctx = new AudioContext();
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc1.type = "sine";
    osc2.type = "sine";
    osc1.frequency.value = 174.61; // F3 warm drone
    osc2.frequency.value = 261.63; // C4 gentle fifth
    gain.gain.value = 0.04;
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);
    osc1.start();
    osc2.start();
    audioCtxRef.current = ctx;
    setSoothingAudioPlaying(true);
  };

  // Add Medicine
  const handleAddMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!medName.trim()) return;
    await supabase.from("medicines").insert({
      user_id: userId,
      name: medName.trim(),
      dosage: medDosage.trim() || "1 Tablet",
      scheduled_time: medTime,
      taken_today: false,
    });
    setMedName("");
    setMedDosage("");
    loadAllData();
  };

  // Take Medicine with Double-Dose Lock ("Again again tablet stop")
  const handleTakeMedicine = async (med: Medicine) => {
    if (med.taken_today) {
      const msg = `STOP! You already took ${med.name} (${med.dosage}) today. Do not take it again.`;
      setMedWarning(msg);
      speak(msg);
      return;
    }
    await supabase
      .from("medicines")
      .update({ taken_today: true, last_taken_at: new Date().toISOString() })
      .eq("id", med.id);
    setMedWarning(null);
    speak(`Great job. ${med.name} marked as taken. Pillbox locked for today.`);
    loadAllData();
  };

  const handleResetMedicines = async () => {
    await supabase
      .from("medicines")
      .update({ taken_today: false, last_taken_at: null })
      .eq("user_id", userId);
    setMedWarning(null);
    loadAllData();
  };
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxSize = 240;
        const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        setFamPhoto(canvas.toDataURL("image/jpeg", 0.75));
      };
      if (typeof reader.result === "string") img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  // Add Family Member to Safe-List
  const handleAddFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!famName.trim() || !famRelation.trim()) return;

    const payload: Record<string, unknown> = {
      user_id: userId,
      name: famName.trim(),
      relationship: famRelation.trim(),
      phone: famPhone.trim() || "Saved Contact",
      is_caregiver: true,
    };
    if (famPhoto) payload.photo_url = famPhoto;

    const { error } = await supabase.from("family_safelist").insert(payload);

    if (error) {
      alert("Could not save family member: " + error.message);
      return;
    }

    setFamName("");
    setFamRelation("");
    setFamPhone("");
    setFamPhoto("");
    loadAllData();
  };

  // Simulate Incoming Call with Big Photo + Loud Voice Announcement
  const triggerIncomingCall = (member: FamilyMember) => {
    setActiveCaller(member);
    speak(
      `Incoming call from ${member.name}. ${member.name} is your ${member.relationship}. You know and trust ${member.name}.`
    );
  };

  // Spending Shield: Block purchase until caregiver approves
  const handleBlockedPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopItem.trim() || !shopAmount) return;
    await supabase.from("spending_requests").insert({
      user_id: userId,
      item_name: shopItem.trim(),
      amount: Number(shopAmount),
      status: "pending",
    });
    const alertMsg = `Spending Shield paused ${shopItem} (₹${shopAmount}). Waiting for caregiver approval.`;
    setShieldNotice(alertMsg);
    speak(alertMsg);
    setShopItem("");
    setShopAmount("");
    loadAllData();
  };

  const handleApproveSpending = async (id: string, status: "approved" | "blocked") => {
    await supabase.from("spending_requests").update({ status }).eq("id", id);
    loadAllData();
  };

  // Patient-Safe AI Companion (Handles repeated daily questions calmly)
  const startVoiceInput = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition;

    if (!SpeechRec) {
      alert("Voice input works best in Google Chrome or Microsoft Edge.");
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);

    recognition.onresult = (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => {
      const spokenText = event.results[0][0].transcript;
      setChatInput(spokenText);
    };

    recognition.start();
  };
  const handleAskCompanion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const q = chatInput.trim();
    setMessages((prev) => [...prev, { sender: "user", text: q }]);
    setChatInput("");

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: q,
          context: {
            orientation: `${formattedDate}, ${formattedTime}. Patient is safe at home.`,
            medicines:
              medicines.length > 0
                ? medicines
                    .map((m) => `${m.name} (${m.taken_today ? "taken today" : "not taken yet"})`)
                    .join(", ")
                : "No medicines listed",
            family:
              family.length > 0
                ? family.map((f) => `${f.name} (${f.relationship})`).join(", ")
                : "Family safe-list ready",
          },
        }),
      });
      const data = await res.json();
      const reply =
        data?.reply || "You are safe at home, and everything is okay. I am right here with you.";
      setMessages((prev) => [...prev, { sender: "ai", text: reply }]);
      speak(reply);
    } catch {
      const fallback = "You are safe at home, and everything is taken care of.";
      setMessages((prev) => [...prev, { sender: "ai", text: fallback }]);
      speak(fallback);
    }
  };

  const formattedDate = now.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const formattedTime = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const minsLeft = Math.floor(secondsToHydrate / 60);
  const secsLeft = String(secondsToHydrate % 60).padStart(2, "0");

  return (
    <div
      className={`w-full rounded-2xl p-6 transition-colors duration-700 ${
        calmMode
          ? "bg-amber-950 text-amber-50 border-2 border-amber-600"
          : "bg-zinc-950 text-white border-2 border-zinc-700"
      }`}
    >
      {/* FULL-SCREEN VOICE-ANNOUNCED CALLER ID MODAL */}
      {activeCaller && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-6">
          <div className="max-w-lg w-full rounded-3xl bg-yellow-400 text-black p-8 text-center shadow-2xl border-4 border-white">
            <p className="text-xl font-extrabold uppercase tracking-wider mb-3">
              Trusted Family Call
            </p>
            <img
              src={
                activeCaller.photo_url ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(
                  activeCaller.name
                )}&size=240&background=000000&color=FACC15`
              }
              alt={activeCaller.name}
              className="w-44 h-44 rounded-full mx-auto object-cover border-4 border-black mb-4"
            />
            <h2 className="text-4xl font-black mb-1">{activeCaller.name}</h2>
            <p className="text-2xl font-bold mb-6">Your {activeCaller.relationship}</p>
            <div className="flex flex-col gap-3">
              <button
                onClick={() =>
                  speak(
                    `This is ${activeCaller.name}, your ${activeCaller.relationship}.`
                  )
                }
                className="w-full py-4 rounded-2xl bg-black text-yellow-300 text-2xl font-bold"
              >
                🔊 Repeat Name Loudly
              </button>
              <button
                onClick={() => setActiveCaller(null)}
                className="w-full py-4 rounded-2xl bg-red-600 text-white text-2xl font-bold"
              >
                Close Call Screen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1. ORIENTATION & CALM MODE TOP BANNER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-6 border-b border-zinc-700">
        <div>
          <span className="inline-block px-3 py-1 rounded-full text-sm font-bold bg-yellow-400 text-black mb-2">
            NESTIFY ALZHEIMER&apos;S CARE
          </span>
          <h1 className="text-4xl md:text-5xl font-black tracking-tight">{formattedTime}</h1>
          <p className="text-xl md:text-2xl font-semibold mt-1 text-yellow-300">
            {formattedDate} • You are safe at Home
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() =>
              speak(
                `Today is ${formattedDate}. The time is ${formattedTime}. You are safe at home.`
              )
            }
            className="px-5 py-4 rounded-2xl bg-yellow-400 text-black text-xl font-extrabold hover:bg-yellow-300"
          >
            🔊 Read Screen Aloud
          </button>
          <button
            onClick={() => setManualCalmOverride((prev) => !(prev ?? calmMode))}
            className="px-5 py-4 rounded-2xl bg-amber-600 text-white text-xl font-extrabold hover:bg-amber-500"
          >
            {calmMode ? "🌙 Calm Mode ON (After 4 PM)" : "☀️ Day Mode (Switch to Calm)"}
          </button>
          <button
            onClick={toggleSoothingMusic}
            className="px-5 py-4 rounded-2xl bg-emerald-600 text-white text-xl font-extrabold hover:bg-emerald-500"
          >
            {soothingAudioPlaying ? "⏸ Stop Soothing Music" : "🎵 Play Soothing Music"}
          </button>
        </div>
      </div>

      {/* 30-MINUTE WATER & FOOD GENTLE REMINDER BAR */}
      <div className="mt-6 p-5 rounded-2xl bg-sky-950 border-2 border-sky-400 flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
          <p className="text-2xl font-bold text-sky-200">
            💧 Gentle Water &amp; Food Reminder (Next in {minsLeft}:{secsLeft})
          </p>
          {hydrationBanner && (
            <p className="text-xl text-yellow-300 font-bold mt-1">
              Time for a glass of water and a healthy snack!
            </p>
          )}
        </div>
        <button
          onClick={() => {
            setHydrationBanner(false);
            setSecondsToHydrate(1800);
            speak("Thank you for drinking water. Timer reset for 30 minutes.");
          }}
          className="px-6 py-3 rounded-xl bg-sky-400 text-black text-xl font-extrabold"
        >
          ✓ I Drank Water / Ate
        </button>
      </div>

      {/* MAIN 2-COLUMN HIGH-CONTRAST CARE GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        {/* 2. MEDICINE BOX & DOUBLE-DOSE GUARD */}
        <section className="p-6 rounded-2xl bg-zinc-900 border-2 border-zinc-700">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-3xl font-black text-yellow-300">💊 Medicine Box Guard</h2>
            <button
              onClick={handleResetMedicines}
              className="px-3 py-2 rounded-lg bg-zinc-700 text-sm font-bold"
            >
              Reset New Day
            </button>
          </div>

          {medWarning && (
            <div className="p-4 mb-4 rounded-xl bg-red-600 text-white text-xl font-extrabold">
              {medWarning}
            </div>
          )}

          <form onSubmit={handleAddMedicine} className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4">
            <input
              type="text"
              placeholder="Tablet name"
              value={medName}
              onChange={(e) => setMedName(e.target.value)}
              className="p-3 rounded-xl bg-black border border-zinc-600 text-lg"
            />
            <input
              type="text"
              placeholder="Dose (e.g. 1 pill)"
              value={medDosage}
              onChange={(e) => setMedDosage(e.target.value)}
              className="p-3 rounded-xl bg-black border border-zinc-600 text-lg"
            />
            <button
              type="submit"
              className="p-3 rounded-xl bg-yellow-400 text-black text-lg font-extrabold"
            >
              + Add Tablet
            </button>
          </form>

          <div className="space-y-3">
            {medicines.length === 0 && (
              <p className="text-lg text-zinc-400">No tablets added yet. Add one above.</p>
            )}
            {medicines.map((med) => (
              <div
                key={med.id}
                className={`p-4 rounded-xl border-2 flex justify-between items-center ${
                  med.taken_today
                    ? "bg-emerald-950 border-emerald-500"
                    : "bg-black border-zinc-600"
                }`}
              >
                <div>
                  <p className="text-2xl font-bold">{med.name}</p>
                  <p className="text-lg text-zinc-300">
                    {med.dosage} • {med.scheduled_time}
                  </p>
                </div>
                <button
                  onClick={() => handleTakeMedicine(med)}
                  className={`px-5 py-3 rounded-xl text-xl font-extrabold ${
                    med.taken_today
                      ? "bg-red-700 text-white"
                      : "bg-emerald-400 text-black"
                  }`}
                >
                  {med.taken_today ? "🔒 TAKEN (Locked)" : "Take Now"}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* 3. REASSURING AI COMPANION (ANSWERS REPEATED QUESTIONS CALMLY) */}
        <section className="p-6 rounded-2xl bg-zinc-900 border-2 border-zinc-700 flex flex-col">
          <h2 className="text-3xl font-black text-yellow-300 mb-3">
            💬 Patient AI Companion
          </h2>
          <div className="flex-1 max-h-64 overflow-y-auto space-y-3 p-3 rounded-xl bg-black border border-zinc-700 mb-4">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`p-3 rounded-xl text-xl ${
                  m.sender === "ai"
                    ? "bg-zinc-800 text-yellow-200 font-semibold"
                    : "bg-sky-900 text-white text-right"
                }`}
              >
                {m.text}
              </div>
            ))}
          </div>
          <form onSubmit={handleAskCompanion} className="flex gap-2">
            <input
              type="text"
              placeholder="Ask anything (e.g. What day is it? Did I take my pill?)"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              className="flex-1 p-4 rounded-xl bg-black border border-zinc-600 text-xl"
            />
            <button
              type="button"
              onClick={startVoiceInput}
              className={`px-5 py-4 rounded-xl text-xl font-extrabold ${
                isListening
                  ? "bg-red-600 text-white animate-pulse"
                  : "bg-zinc-800 text-yellow-300 border border-zinc-600"
              }`}
              title="Speak your question"
            >
              {isListening ? "Listening..." : "🎤"}
            </button>
            <button
              type="submit"
              className="px-6 py-4 rounded-xl bg-yellow-400 text-black text-xl font-extrabold"
            >
              Ask
            </button>
          </form>
        </section>

        {/* 4. VOICE-ANNOUNCED CALLER ID & FAMILY SAFE-LIST */}
        <section className="p-6 rounded-2xl bg-zinc-900 border-2 border-zinc-700">
          <h2 className="text-3xl font-black text-yellow-300 mb-3">
            📞 Family Safe-List &amp; Voice Caller ID
          </h2>
          <form onSubmit={handleAddFamily} className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
            <input
              type="text"
              placeholder="Name (e.g. Ananya)"
              value={famName}
              onChange={(e) => setFamName(e.target.value)}
              className="p-3 rounded-xl bg-black border border-zinc-600 text-lg"
            />
            <input
              type="text"
              placeholder="Relation (e.g. Daughter)"
              value={famRelation}
              onChange={(e) => setFamRelation(e.target.value)}
              className="p-3 rounded-xl bg-black border border-zinc-600 text-lg"
            />
            <label className="p-3 rounded-xl bg-zinc-800 border border-zinc-600 text-lg text-center cursor-pointer hover:border-yellow-400">
              {famPhoto ? "✓ Photo Selected" : "📷 Choose Family Photo"}
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>
            <button
              type="submit"
              className="p-3 rounded-xl bg-yellow-400 text-black text-lg font-extrabold"
            >
              + Add Family
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {family.length === 0 && (
              <p className="text-lg text-zinc-400">
                Add family members above to test the voice-announced Caller ID screen.
              </p>
            )}
            {family.map((member) => (
              <div
                key={member.id}
                className="p-4 rounded-xl bg-black border-2 border-zinc-600 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-2xl font-bold">{member.name}</p>
                  <p className="text-lg text-yellow-300">{member.relationship}</p>
                </div>
                <button
                  onClick={() => triggerIncomingCall(member)}
                  className="px-4 py-3 rounded-xl bg-emerald-400 text-black text-lg font-extrabold"
                >
                  📲 Test Call Voice
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* 5. SPENDING SHIELD & GPS SAFE-ZONE */}
        <section className="p-6 rounded-2xl bg-zinc-900 border-2 border-zinc-700 space-y-6">
          {/* GPS Safe-Zone Box */}
          <div>
            <h2 className="text-3xl font-black text-yellow-300 mb-2">
              📍 GPS Home Safe-Zone
            </h2>
            <div
              className={`p-4 rounded-xl border-2 ${
                outsideSafeZone
                  ? "bg-red-700 border-white text-white"
                  : "bg-emerald-950 border-emerald-400 text-emerald-200"
              }`}
            >
              <p className="text-xl font-bold">{gpsStatus}</p>
              {coords && (
                <p className="text-base mt-1">
                  Lat: {coords.lat.toFixed(5)} | Lng: {coords.lng.toFixed(5)}
                </p>
              )}
              {coords && (
                <button
                  onClick={() => {
                    setHomeCoords(coords);
                    setOutsideSafeZone(false);
                    speak("Current location saved as Home Safe Zone.");
                  }}
                  className="mt-3 px-4 py-2 rounded-lg bg-white text-black text-base font-bold"
                >
                  Set Current Spot as Home Base
                </button>
              )}
            </div>
          </div>

          {/* Spending Shield */}
          <div>
            <h2 className="text-3xl font-black text-yellow-300 mb-2">
              🛡️ Spending Shield (Caregiver Approval)
            </h2>
            {shieldNotice && (
              <div className="p-3 mb-3 rounded-xl bg-amber-500 text-black text-lg font-bold">
                {shieldNotice}
              </div>
            )}
            <form onSubmit={handleBlockedPurchase} className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-3">
              <input
                type="text"
                placeholder="Item / App name"
                value={shopItem}
                onChange={(e) => setShopItem(e.target.value)}
                className="p-3 rounded-xl bg-black border border-zinc-600 text-lg"
              />
              <input
                type="number"
                placeholder="Amount (₹)"
                value={shopAmount}
                onChange={(e) => setShopAmount(e.target.value)}
                className="p-3 rounded-xl bg-black border border-zinc-600 text-lg"
              />
              <button
                type="submit"
                className="p-3 rounded-xl bg-red-500 text-white text-lg font-extrabold"
              >
                Test Purchase
              </button>
            </form>

            <div className="space-y-2">
              {spending.map((req) => (
                <div
                  key={req.id}
                  className="p-3 rounded-xl bg-black border border-zinc-700 flex justify-between items-center"
                >
                  <div>
                    <p className="text-lg font-bold">
                      {req.item_name} — ₹{req.amount}
                    </p>
                    <p className="text-sm uppercase text-yellow-300">Status: {req.status}</p>
                  </div>
                  {req.status === "pending" && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleApproveSpending(req.id, "approved")}
                        className="px-3 py-2 rounded-lg bg-emerald-500 text-black font-bold"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleApproveSpending(req.id, "blocked")}
                        className="px-3 py-2 rounded-lg bg-red-600 text-white font-bold"
                      >
                        Block
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}