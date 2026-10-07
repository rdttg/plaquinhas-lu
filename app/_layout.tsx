import { Stack } from "expo-router";
import { ActivityIndicator, View, Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { DataProvider } from "@/contexts/DataContext";
import { online } from "@/lib/supabase";
import { Button, palette } from "@/components/app-ui";
function Routes() {
  const { session, loading, error, retry } = useAuth();
  if (loading)
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        <ActivityIndicator color={palette.rose} />
      </View>
    );
  if (error)
    return (
      <View style={{ flex: 1, padding: 24, justifyContent: "center", gap: 16 }}>
        <Text>{error}</Text>
        <Button title="Tentar novamente" onPress={retry} />
      </View>
    );
  return (
    <DataProvider>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: palette.bg },
          headerTintColor: palette.rose,
          contentStyle: { backgroundColor: palette.bg },
          headerBackTitle: "Voltar",
        }}
      >
        <Stack.Protected guard={online && !session}>
          <Stack.Screen name="login" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={!online || !!session}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="cadastro" options={{ title: "Pedido" }} />
          <Stack.Screen
            name="pedido"
            options={{ title: "Detalhes do pedido" }}
          />
          <Stack.Screen name="cliente" options={{ title: "Cliente" }} />
          <Stack.Screen name="explore" options={{ headerShown: false }} />
          <Stack.Screen name="modal" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
    </DataProvider>
  );
}
export default function Layout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <Routes />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
