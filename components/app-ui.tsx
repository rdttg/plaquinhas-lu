import type { PropsWithChildren } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useData } from "@/contexts/DataContext";
export const palette = {
  bg: "#FAF6F4",
  ink: "#392E35",
  muted: "#756771",
  rose: "#96516B",
  soft: "#F1E3E8",
  line: "#E7DCE0",
  green: "#346C59",
  danger: "#A83247",
};
export const ui = StyleSheet.create({
  title: { fontSize: 30, fontWeight: "700", color: palette.ink },
  subtitle: { fontSize: 16, lineHeight: 24, color: palette.muted },
  section: {
    fontSize: 20,
    fontWeight: "600",
    color: palette.ink,
    marginTop: 8,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 18,
    gap: 10,
    borderWidth: 1,
    borderColor: palette.line,
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    alignItems: "center",
  },
  label: { fontSize: 14, fontWeight: "600", color: palette.ink },
  text: { fontSize: 16, lineHeight: 24, color: palette.ink },
  error: { color: palette.danger, fontSize: 15, lineHeight: 22 },
  input: {
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: palette.ink,
    backgroundColor: "#fff",
    minHeight: 48,
  },
  tag: {
    backgroundColor: palette.soft,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  small: { fontSize: 13, lineHeight: 20, color: palette.muted },
});
export function Screen({
  children,
  title,
  subtitle,
  refresh,
}: PropsWithChildren<{
  title: string;
  subtitle?: string;
  refresh?: () => Promise<void>;
}>) {
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: palette.bg }}
      edges={["top", "left", "right"]}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          refreshControl={
            refresh ? (
              <RefreshControl
                refreshing={false}
                onRefresh={() => void refresh()}
              />
            ) : undefined
          }
          contentContainerStyle={{
            padding: 20,
            paddingBottom: 40,
            width: "100%",
            maxWidth: 960,
            alignSelf: "center",
            gap: 16,
          }}
        >
          <Text style={ui.title}>{title}</Text>
          {subtitle && <Text style={ui.subtitle}>{subtitle}</Text>}
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
export function Button({
  title,
  onPress,
  disabled = false,
  secondary = false,
  danger = false,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
  danger?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 48,
        paddingHorizontal: 18,
        paddingVertical: 13,
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: secondary
          ? palette.soft
          : danger
            ? palette.danger
            : palette.rose,
        opacity: disabled ? 0.5 : pressed ? 0.75 : 1,
      })}
    >
      <Text
        style={{
          fontWeight: "600",
          fontSize: 15,
          color: secondary ? palette.rose : "#fff",
        }}
      >
        {title}
      </Text>
    </Pressable>
  );
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 7 }}>
      <Text style={ui.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={palette.muted}
        {...props}
        style={[
          ui.input,
          props.multiline && { minHeight: 100, textAlignVertical: "top" },
          props.style,
        ]}
      />
    </View>
  );
}
export function Empty({ text }: { text: string }) {
  return (
    <View style={ui.card}>
      <Text style={ui.subtitle}>{text}</Text>
    </View>
  );
}
export function DataState() {
  const { loading, error, refresh } = useData();
  return loading ? (
    <ActivityIndicator
      color={palette.rose}
      accessibilityLabel="Carregando dados"
    />
  ) : error ? (
    <View style={ui.card}>
      <Text style={ui.error}>{error}</Text>
      <Button title="Tentar novamente" onPress={() => void refresh()} />
    </View>
  ) : null;
}
export function confirmDelete(message: string, action: () => void) {
  if (Platform.OS === "web") {
    if (window.confirm(message)) action();
  } else
    Alert.alert("Confirmar exclusão", message, [
      { text: "Cancelar", style: "cancel" },
      { text: "Excluir", style: "destructive", onPress: action },
    ]);
}
