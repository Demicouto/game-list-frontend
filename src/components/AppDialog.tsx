import { Modal, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type AppDialogAction = {
  label: string;
  onPress: () => void;
  // "danger" para ações de risco (sair, desvincular); "primary" para as demais.
  tone?: "primary" | "danger";
};

type Props = {
  visible: boolean;
  title: string;
  message?: string;
  // Sem ações, mostra só um botão "Entendi" (avisos como "Em breve").
  actions?: AppDialogAction[];
  onClose: () => void;
  cancelLabel?: string;
};

// Janela de aviso/confirmação com as cores do app, no lugar do Alert nativo (que segue o tema claro do sistema).
export function AppDialog({ visible, title, message, actions = [], onClose, cancelLabel = "Cancelar" }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/60">
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Fechar"
          className="absolute bottom-0 left-0 right-0 top-0" />
        <View accessibilityViewIsModal className="gap-4 rounded-t-[28px] bg-[#171A22] p-5"
          style={{ paddingBottom: Math.max(insets.bottom, 16) + 8 }}>
          <View className="mb-1 h-1 w-10 self-center rounded-full bg-[#394153]" />
          <Text accessibilityRole="header" className="text-xl font-bold text-white">{title}</Text>
          {message ? <Text className="text-base leading-6 text-[#9CA3AF]">{message}</Text> : null}
          {actions.length === 0 ? (
            <Pressable onPress={onClose} accessibilityRole="button" className="items-center rounded-2xl bg-blue-600 p-4 active:opacity-85">
              <Text className="font-bold text-white">Entendi</Text>
            </Pressable>
          ) : (
            <>
              {actions.map(action => (
                <Pressable key={action.label} onPress={() => { onClose(); action.onPress(); }} accessibilityRole="button"
                  className={`items-center rounded-2xl p-4 active:opacity-85 ${action.tone === "danger" ? "bg-red-600" : "bg-blue-600"}`}>
                  <Text className="font-bold text-white">{action.label}</Text>
                </Pressable>
              ))}
              <Pressable onPress={onClose} accessibilityRole="button" className="items-center p-4 active:opacity-70">
                <Text className="font-bold text-white">{cancelLabel}</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}
