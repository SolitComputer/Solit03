import { supabase } from "./supabase";

export async function logActivity({ action, target = null, type, user_name = "Sistem" }) {
  try {
    const { error } = await supabase
      .from("activity_logs")
      .insert({ action, target, type, user_name });
    if (error) console.error("Gagal mencatat aktivitas:", error.message);
  } catch (e) {
    console.error("Gagal mencatat aktivitas:", e);
  }
}