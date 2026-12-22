"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { muatSesi } from "@/lib/sesi-klien";

// Status pribadi (hati & selesai dibaca) dibaca di browser, bukan di server —
// supaya halaman edisi /saat-teduh/<slug> tidak lagi memanggil auth.getUser()
// di server dan bisa di-cache CDN seperti halaman publik lain.
export default function DevotionActions({
  devotionId,
  heartsCount: initialCount,
}: {
  devotionId: string;
  heartsCount: number;
}) {
  const router = useRouter();
  const [count, setCount] = useState(initialCount);
  const [hearted, setHearted] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let batal = false;
    (async () => {
      let masuk = false;
      try {
        masuk = (await muatSesi()).masuk;
      } catch {
        masuk = false;
      }
      if (batal || !masuk) return;
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || batal) return;
      const [fav, prog] = await Promise.all([
        supabase
          .from("favorites")
          .select("devotion_id")
          .eq("user_id", user.id)
          .eq("devotion_id", devotionId)
          .maybeSingle(),
        supabase
          .from("reading_progress")
          .select("devotion_id")
          .eq("user_id", user.id)
          .eq("devotion_id", devotionId)
          .maybeSingle(),
      ]);
      if (batal) return;
      setHearted(!!fav.data);
      setCompleted(!!prog.data);
    })();
    return () => {
      batal = true;
    };
  }, [devotionId]);

  function requireLogin() {
    router.push(`/masuk?next=${encodeURIComponent(window.location.pathname)}`);
  }

  async function toggleHeart() {
    if (busy) return;
    setBusy(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setBusy(false); return requireLogin(); }
    if (hearted) {
      const { error } = await supabase
        .from("favorites")
        .delete()
        .eq("user_id", user.id)
        .eq("devotion_id", devotionId);
      if (!error) { setHearted(false); setCount((c) => c - 1); }
    } else {
      const { error } = await supabase
        .from("favorites")
        .insert({ user_id: user.id, devotion_id: devotionId });
      if (!error) { setHearted(true); setCount((c) => c + 1); }
    }
    setBusy(false);
  }

  async function toggleCompleted() {
    if (busy) return;
    setBusy(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setBusy(false); return requireLogin(); }
    if (completed) {
      const { error } = await supabase
        .from("reading_progress")
        .delete()
        .eq("user_id", user.id)
        .eq("devotion_id", devotionId);
      if (!error) setCompleted(false);
    } else {
      const { error } = await supabase
        .from("reading_progress")
        .insert({ user_id: user.id, devotion_id: devotionId });
      if (!error) setCompleted(true);
    }
    setBusy(false);
  }

  return (
    <div className="aksi-lembar mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
      <button
        onClick={toggleHeart}
        disabled={busy}
        aria-pressed={hearted}
        className={`btn btn-sm ${
          hearted ? "btn-senja" : "btn-halus"
        }`}
      >
        <span aria-hidden>♥</span>
        <span>Suka 👍</span>
        <span className="text-[12px] opacity-70">({count})</span>
      </button>

      <button
        onClick={toggleCompleted}
        disabled={busy}
        aria-pressed={completed}
        className={`btn btn-sm ${
          completed ? "tuntas" : "btn-halus"
        }`}
      >
        {completed ? (
          <span aria-hidden className="tuntas-ikon tuntas-ikon-sudah">
            <svg
              viewBox="0 0 20 20"
              width="14"
              height="14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 10.6l3.9 3.9 8.1-8.6" />
            </svg>
          </span>
        ) : (
          <span aria-hidden className="tuntas-ikon tuntas-ikon-belum">
            <svg
              viewBox="0 0 20 20"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            >
              <circle cx="10" cy="10" r="7.6" />
            </svg>
          </span>
        )}
        <span>{completed ? "Selesai dibaca" : "Selesai membaca"}</span>
      </button>

    </div>
  );
}
