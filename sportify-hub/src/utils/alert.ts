import { Alert as NativeAlert, AlertButton, Platform } from 'react-native';

// React Native's Alert does nothing in a browser, so use the browser's own dialogs there.
export const Alert = {
  alert(title: string, message = '', buttons: AlertButton[] = []) {
    if (Platform.OS !== 'web') {
      NativeAlert.alert(title, message, buttons.length ? buttons : undefined);
      return;
    }
    const text = [title, message].filter(Boolean).join('\n\n');
    const action = buttons.find(b => b.style !== 'cancel');
    if (buttons.some(b => b.style === 'cancel')) {
      if (window.confirm(text)) action?.onPress?.();
    } else {
      window.alert(text);
      action?.onPress?.();
    }
  },
};
