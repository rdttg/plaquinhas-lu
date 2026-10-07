import { useEffect, useState } from "react";
import { Image, Text, View, Pressable } from "react-native";
import type { Pedido } from "@/types/models";
import { photoUrl } from "@/services/images";
import { palette } from "./app-ui";
export function OrderImage({
  pedido,
  small = false,
}: {
  pedido: Pedido;
  small?: boolean;
}) {
  const [url, setUrl] = useState<string | null>(pedido.imagem_local || null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setFailed(false);
    setUrl(pedido.imagem_local || null);
    async function load() {
      if (!pedido.imagem_path) return;
      try {
        const value = await photoUrl(pedido.imagem_path);
        if (active) setUrl(value);
      } catch {
        if (active) setFailed(true);
      }
    }
    void load();
    const timer = setInterval(() => void load(), 50 * 60 * 1000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [pedido.imagem_path, pedido.imagem_local, attempt]);
  const style = {
    width: small ? 60 : ("100%" as const),
    height: small ? 60 : 240,
    borderRadius: 12,
    backgroundColor: palette.soft,
  };
  return url && !failed ? (
    <Image
      accessibilityLabel="Foto da plaquinha"
      source={{ uri: url }}
      style={style}
      resizeMode="cover"
      onError={() => setFailed(true)}
    />
  ) : (
    <View style={[style, { alignItems: "center", justifyContent: "center" }]}>
      {failed ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => setAttempt((a) => a + 1)}
        >
          <Text style={{ color: palette.rose, fontSize: small ? 10 : 14 }}>
            Recarregar foto
          </Text>
        </Pressable>
      ) : (
        <Text style={{ color: palette.muted, fontSize: small ? 10 : 14 }}>
          Sem foto
        </Text>
      )}
    </View>
  );
}
