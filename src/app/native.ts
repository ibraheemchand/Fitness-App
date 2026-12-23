import { App as Shell } from '@capacitor/app';
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { closeSheet, sheetOpen } from '../ui/Sheet';

/** Android app only. In a browser every function here does nothing. */
export const isNative = Capacitor.isNativePlatform();

/** The system Back button closes an open sheet first, then steps back, then leaves the app. */
export const startNative = () => {
  if (!isNative) return;
  void Shell.addListener('backButton', ({ canGoBack }) => {
    if (sheetOpen()) closeSheet();
    else if (canGoBack) history.back();
    else void Shell.minimizeApp();
  });
};
export const paintSystemBars = (light: boolean) => { if (isNative) void SystemBars.setStyle({ style: light ? SystemBarsStyle.Light : SystemBarsStyle.Dark }); };

/** A web view can't download a file, so the export opens the share sheet and the person picks where it goes. */
export const shareFile = async (name: string, text: string) => {
  const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
  await Share.share({ title: name, files: [uri] });
};
