import { useState } from "react";
import { Text, View } from "react-native";
import { db } from "@/lib/supabase";
import { Button, Field, Screen, ui } from "@/components/app-ui";
export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [signup, setSignup] = useState(false);
  async function submit() {
    if (!email.trim() || password.length < 6) {
      setMessage("Preencha o e-mail e uma senha com pelo menos 6 caracteres.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const result = signup
        ? await db().auth.signUp({ email: email.trim(), password })
        : await db().auth.signInWithPassword({ email: email.trim(), password });
      if (result.error)
        setMessage(
          signup
            ? "Não foi possível criar a conta. Verifique os dados e tente novamente."
            : "Não foi possível entrar. Confira e-mail, senha e conexão.",
        );
      else if (signup && !result.data.session)
        setMessage("Conta criada. Confirme seu e-mail antes de entrar.");
    } catch {
      setMessage("Não foi possível conectar. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen
      title="Plaquinhas Lu"
      subtitle="Seu ateliê organizado, do primeiro pedido à entrega."
    >
      <View style={ui.card}>
        <Text style={ui.section}>
          {signup ? "Criar conta" : "Bem-vinda ao seu ateliê"}
        </Text>
        <Field
          label="E-mail"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
        />
        <Field
          label="Senha"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete={signup ? "password-new" : "password"}
        />
        {!!message && <Text style={ui.text}>{message}</Text>}
        <Button
          title={busy ? "Aguarde…" : signup ? "Criar conta" : "Entrar"}
          onPress={() => void submit()}
          disabled={busy}
        />
        <Button
          secondary
          title={signup ? "Já tenho uma conta" : "Criar minha conta"}
          disabled={busy}
          onPress={() => {
            setSignup(!signup);
            setMessage("");
          }}
        />
      </View>
      <Text style={ui.small}>
        Seus clientes e pedidos ficam disponíveis apenas na sua conta.
      </Text>
    </Screen>
  );
}
