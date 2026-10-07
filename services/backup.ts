import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { readLocal, LEGACY_KEY } from "./local";
export async function exportBackup() {
  const payload = JSON.stringify(
    {
      format: "plaquinhas-backup-v1",
      exported_at: new Date().toISOString(),
      legacy: await AsyncStorage.getItem(LEGACY_KEY),
      original: await AsyncStorage.getItem("@pedidos:backup:original"),
      local: await readLocal(),
      migration: await AsyncStorage.getItem("@plaquinhas:migration:snapshot"),
    },
    null,
    2,
  );
  const name = "plaquinhas-backup-" + Date.now() + ".json";
  if (Platform.OS === "web") {
    const url = URL.createObjectURL(
      new Blob([payload], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  const file = new File(Paths.cache, name);
  file.write(payload);
  if (!(await Sharing.isAvailableAsync()))
    throw new Error("Compartilhamento indisponível neste dispositivo.");
  await Sharing.shareAsync(file.uri, {
    mimeType: "application/json",
    dialogTitle: "Salvar backup de pedidos",
  });
}
