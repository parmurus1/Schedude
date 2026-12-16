"use client";

import { createClient } from "@/lib/supabase/client";

/** Reduz a foto (máx. 1280 px, JPEG) antes de enviar: economiza dados móveis e espaço. */
async function compress(file: File, max = 1280, quality = 0.8): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", quality));
    return blob ?? file;
  } catch {
    return file;
  }
}

/**
 * Envia uma foto direto do navegador para o Storage (bucket privado, pasta = id do usuário).
 * Retorna o caminho salvo, que depois vai para o registro no banco.
 */
export async function uploadPhoto(bucket: "meal-photos" | "progress-photos", file: File, prefix: string): Promise<string> {
  const supabase = createClient();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub;
  if (!uid) throw new Error("Sessão expirada. Entre de novo.");
  const blob = await compress(file);
  const path = `${uid}/${prefix}-${crypto.randomUUID().slice(0, 8)}.jpg`;
  const { error } = await supabase.storage.from(bucket).upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (error) throw new Error("Não deu para enviar a foto.");
  return path;
}
