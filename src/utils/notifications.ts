import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const PREFS_KEY = '@cofre_grid:notif_prefs_v1';
const CHANNEL_ID = 'daily-reminder';

export interface NotificationPrefs {
  enabled: boolean;
  hour: number;
  minute: number;
}

const DEFAULT_PREFS: NotificationPrefs = {
  enabled: true,
  hour: 20,
  minute: 0,
};

const MESSAGES = [
  {
    title: 'Hora de alimentar o CofreGrid',
    body: 'Sobrou R$ 5 ou R$ 10 hoje? Mata uma bolinha antes do dia acabar.',
  },
  {
    title: 'Bora riscar uma bolinha hoje?',
    body: 'Pequenos depósitos todo dia constroem a meta sem pesar no bolso.',
  },
  {
    title: 'Lembrete do seu desafio',
    body: 'Abra o CofreGrid, sorteie um valor e chegue mais perto dos 100%.',
  },
  {
    title: 'Como foi o caixa hoje?',
    body: 'Use o Aporte Rápido para combinar as melhores bolinhas disponíveis.',
  },
  {
    title: 'Consistência vence valor alto',
    body: 'Mesmo a menor bolinha da grade mantém o seu ritmo ativo.',
  },
  {
    title: 'Seu cofre está te esperando',
    body: 'Leva 10 segundos para registrar o depósito de hoje.',
  },
  {
    title: 'Mais um passo na meta',
    body: 'Escolha uma bolinha pendente e veja o gráfico subir hoje.',
  },
];

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function getNotificationPrefs(): Promise<NotificationPrefs> {
  const raw = await AsyncStorage.getItem(PREFS_KEY);
  if (!raw) return DEFAULT_PREFS;
  try {
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFS;
  }
}

async function saveNotificationPrefs(prefs: NotificationPrefs): Promise<void> {
  await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
}

async function ensureChannelAndPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Lembretes Diários',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 200, 150, 200],
      lightColor: '#A3E635',
    });
  }

  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;

  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

export async function scheduleDailyBatch(prefs: NotificationPrefs): Promise<boolean> {
  await saveNotificationPrefs(prefs);

  if (Platform.OS === 'web') return false;

  await Notifications.cancelAllScheduledNotificationsAsync();

  if (!prefs.enabled) return true;

  const granted = await ensureChannelAndPermissions();
  if (!granted) return false;

  const now = new Date();

  for (let dayOffset = 0; dayOffset < 14; dayOffset++) {
    const triggerDate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + dayOffset,
      prefs.hour,
      prefs.minute,
      0,
      0
    );

    if (triggerDate <= now) continue;

    const msg = MESSAGES[dayOffset % MESSAGES.length];

    await Notifications.scheduleNotificationAsync({
      content: {
        title: msg.title,
        body: msg.body,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: triggerDate,
        channelId: CHANNEL_ID,
      },
    });
  }

  return true;
}

export async function syncNotificationsOnLaunch(): Promise<void> {
  if (Platform.OS === 'web') return;
  const prefs = await getNotificationPrefs();
  if (prefs.enabled) {
    await scheduleDailyBatch(prefs);
  }
}

export async function sendTestNotification(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const granted = await ensureChannelAndPermissions();
  if (!granted) return false;

  const msg = MESSAGES[Math.floor(Math.random() * MESSAGES.length)];

  await Notifications.scheduleNotificationAsync({
    content: {
      title: msg.title,
      body: msg.body,
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 3,
      channelId: CHANNEL_ID,
    },
  });

  return true;
}
