import { useEffect, useRef, useState } from 'react';
import * as WebBrowser from 'expo-web-browser';
import { Platform, Pressable, Text, View } from 'react-native';
import { useGames } from '../context/GamesContext';
import { useSteamStatus } from '../hooks/useSteamStatus';
import { steamApi, steamFailureMessage } from '../services/steam-api';
import { importedMessage, parseSteamReturn, steamErrorMessage } from '../utils/steam-messages';
import { AppDialog } from './AppDialog';
import { SteamIcon } from './SteamIcon';

type Op = 'link' | 'sync' | 'unlink';
type Notice = { text: string; error: boolean };

const BUSY_LABEL: Record<Op, string> = { link: 'Abrindo a Steam…', sync: 'Importando…', unlink: 'Desvinculando…' };
const FAILURE: Record<Op, string> = {
  link: 'Não foi possível vincular a Steam. Tente novamente.',
  sync: 'Não foi possível importar os jogos. Tente novamente.',
  unlink: 'Não foi possível desvincular a Steam. Tente novamente.',
};

const button = 'items-center justify-center rounded-2xl px-4 py-3 active:opacity-80';

export function SteamSection() {
  const isWeb = Platform.OS === 'web';
  const { status, loading, error: statusError, refresh } = useSteamStatus(!isWeb);
  const { reload } = useGames();
  const [op, setOp] = useState<Op | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [confirmingUnlink, setConfirmingUnlink] = useState(false);
  const pending = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  // Sem timeout próprio: a primeira chamada pode levar até 60 s (servidor hibernando).
  async function run(kind: Op, action: () => Promise<Notice | null>) {
    if (pending.current) return;
    pending.current = true; setOp(kind); setNotice(null);
    try {
      const result = await action();
      if (mounted.current) setNotice(result);
    } catch (error) {
      if (mounted.current) setNotice({ text: steamFailureMessage(error, FAILURE[kind]), error: true });
    } finally {
      // O vínculo pode ter sido concluído mesmo sem o retorno do navegador chegar.
      if (mounted.current) await refresh();
      pending.current = false;
      if (mounted.current) setOp(null);
    }
  }

  const link = () => run('link', async () => {
    const url = await steamApi.startLink();
    const result = await WebBrowser.openAuthSessionAsync(url, 'gamelist://steam');
    const back = result.type === 'success' ? parseSteamReturn(result.url) : null;
    if (back?.status === 'linked') return { text: 'Conta Steam vinculada.', error: false };
    if (back?.status === 'error') return { text: steamErrorMessage(back.reason), error: true };
    // O Android pode devolver 'dismiss' mesmo com o retorno entregue: o status do servidor decide.
    const next = await refresh();
    if (next?.linked) return { text: 'Conta Steam vinculada.', error: false };
    if (result.type === 'locked') return { text: 'Já há um navegador aberto. Feche-o e tente de novo.', error: true };
    return next ? { text: 'Vínculo não concluído.', error: false } : null;
  });

  const sync = () => run('sync', async () => {
    const result = await steamApi.syncLibrary();
    await reload();
    return { text: importedMessage(result.imported), error: false };
  });

  const unlink = () => run('unlink', async () => { await steamApi.unlink(); return null; });

  function confirmUnlink() {
    setConfirmingUnlink(true);
  }

  const busy = op !== null;
  const stateLine = isWeb ? 'Disponível no aplicativo'
    : status ? (status.linked && status.linkedAt
      ? `Vinculada em ${new Date(status.linkedAt).toLocaleDateString('pt-BR')}` : status.linked ? 'Vinculada' : 'Não vinculada')
      : loading ? 'Carregando…' : null;

  return (
    <View className="gap-3 rounded-2xl border border-white/5 bg-[#141A22] p-4">
      <View>
        <View className="flex-row items-center gap-2">
          <SteamIcon size={20} color="#2b4d77" />
          <Text accessibilityRole="header" className="text-[15px] font-bold text-white">Conta Steam</Text>
        </View>
        {stateLine ? <Text className="mt-1 text-sm text-[#A3A3A3]">{stateLine}</Text> : null}
      </View>

      {!isWeb && statusError ? (
        <View className="gap-3">
          <Text accessibilityRole="alert" className="text-sm text-red-400">{statusError}</Text>
          <Pressable onPress={() => void refresh()} disabled={loading} accessibilityRole="button"
            accessibilityLabel="Tentar de novo" accessibilityState={{ disabled: loading, busy: loading }}
            className={`${button} border border-white/10 bg-[#181F28]`}>
            <Text className="text-[15px] font-semibold text-white">Tentar de novo</Text>
          </Pressable>
        </View>
      ) : null}

      {!isWeb && status && !status.linked ? (
        <Pressable onPress={() => void link()} disabled={busy} accessibilityRole="button"
          accessibilityLabel={op === 'link' ? BUSY_LABEL.link : 'Vincular Steam'} accessibilityState={{ disabled: busy, busy: op === 'link' }}
          className={`${button} bg-[#2563EB] ${busy ? 'opacity-60' : ''}`}>
          <Text className="text-[15px] font-bold text-white">{op === 'link' ? BUSY_LABEL.link : 'Vincular Steam'}</Text>
        </Pressable>
      ) : null}

      {!isWeb && status?.linked ? (
        <View className="gap-3">
          <Pressable onPress={() => void sync()} disabled={busy} accessibilityRole="button"
            accessibilityLabel={op === 'sync' ? BUSY_LABEL.sync : 'Sincronizar jogos'} accessibilityState={{ disabled: busy, busy: op === 'sync' }}
            className={`${button} bg-[#2563EB] ${busy ? 'opacity-60' : ''}`}>
            <Text className="text-[15px] font-bold text-white">{op === 'sync' ? BUSY_LABEL.sync : 'Sincronizar jogos'}</Text>
          </Pressable>
          <Pressable onPress={confirmUnlink} disabled={busy} accessibilityRole="button"
            accessibilityLabel={op === 'unlink' ? BUSY_LABEL.unlink : 'Desvincular'} accessibilityState={{ disabled: busy, busy: op === 'unlink' }}
            className={`${button} border border-[#EF44441A] bg-[#23171C] ${busy ? 'opacity-60' : ''}`}>
            <Text className="text-[15px] font-bold text-[#EF4444]">{op === 'unlink' ? BUSY_LABEL.unlink : 'Desvincular'}</Text>
          </Pressable>
        </View>
      ) : null}

      {notice ? (
        <Text accessibilityRole={notice.error ? 'alert' : undefined} accessibilityLiveRegion={notice.error ? undefined : 'polite'}
          className={`text-sm ${notice.error ? 'text-red-400' : 'text-[#A3A3A3]'}`}>{notice.text}</Text>
      ) : null}

      <AppDialog visible={confirmingUnlink} title="Desvincular Steam"
        message="Seus jogos e conquistas já importados continuam no app."
        actions={[{ label: 'Desvincular', tone: 'danger', onPress: () => void unlink() }]}
        onClose={() => setConfirmingUnlink(false)} />
    </View>
  );
}
