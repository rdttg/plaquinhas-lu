import { Platform } from "react-native";
import { File, Paths } from "expo-file-system";
import { randomUUID } from "expo-crypto";
import { decode } from "base64-arraybuffer";
import { db } from "@/lib/supabase";
export interface Photo {
  uri: string;
  base64?: string | null;
  mimeType?: string | null;
}
export async function uploadPhoto(
  photo: Photo,
  owner: string,
  orderId: string,
) {
  let body: ArrayBuffer;
  let mime = photo.mimeType || "image/jpeg";
  if (photo.base64) body = decode(photo.base64);
  else if (Platform.OS !== "web" && !/^https?:/.test(photo.uri)) {
    const file = new File(photo.uri);
    mime = file.type || mime;
    body = await file.arrayBuffer();
  } else {
    const response = await fetch(photo.uri);
    if (!response.ok)
      throw new Error("Não foi possível ler a foto. Selecione novamente.");
    const blob = await response.blob();
    mime = blob.type || mime;
    body = await blob.arrayBuffer();
  }
  if (!["image/jpeg", "image/png", "image/webp"].includes(mime))
    throw new Error("Use uma foto JPG, PNG ou WebP.");
  if (body.byteLength > 10 * 1024 * 1024)
    throw new Error("A foto deve ter até 10 MB.");
  const ext =
    mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
  const key = owner + "/" + orderId + "/" + randomUUID() + "." + ext;
  const { error } = await db()
    .storage.from("pedido-imagens")
    .upload(key, body, { contentType: mime });
  if (error)
    throw new Error(
      "Não foi possível enviar a foto. Verifique a conexão e o bucket de imagens.",
    );
  return key;
}
export async function removePhoto(key: string) {
  const { error } = await db().storage.from("pedido-imagens").remove([key]);
  if (error)
    throw new Error(
      "O pedido foi salvo, mas a foto antiga não pôde ser removida. Tente a limpeza novamente.",
    );
}
export async function photoUrl(key: string) {
  const { data, error } = await db()
    .storage.from("pedido-imagens")
    .createSignedUrl(key, 3600);
  if (error) throw new Error("Não foi possível carregar a foto.");
  return data.signedUrl;
}
export async function persistLocalPhoto(photo: Photo) {
  if (Platform.OS === "web") {
    if (photo.base64)
      return (
        "data:" + (photo.mimeType || "image/jpeg") + ";base64," + photo.base64
      );
    throw new Error("Selecione a foto novamente.");
  }
  const target = new File(Paths.document, randomUUID() + ".jpg");
  new File(photo.uri).copy(target);
  return target.uri;
}
