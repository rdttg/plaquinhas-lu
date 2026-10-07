import { Tabs } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import type { ComponentProps } from "react";
import { palette } from "@/components/app-ui";
const tabs: [string, string, ComponentProps<typeof MaterialIcons>["name"]][] = [
  ["index", "Início", "home"],
  ["pedidos", "Pedidos", "receipt-long"],
  ["clientes", "Clientes", "people-outline"],
  ["calendario", "Calendário", "event"],
  ["configuracoes", "Config.", "settings"],
];
export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.rose,
        tabBarInactiveTintColor: palette.muted,
        tabBarStyle: { backgroundColor: "#fff", borderTopColor: palette.line },
        tabBarLabelStyle: { fontSize: 11 },
      }}
    >
      {tabs.map(([name, title, icon]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ color, size }) => (
              <MaterialIcons name={icon} color={color} size={size} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
