import type { Fix } from '../../types';
import { LineParser } from './lineParser';

export async function openSerial(baudRate: number, on: { fix(f: Fix): void; state(p: LineParser): void; end(): void }): Promise<() => void> {
  const serial = navigator.serial as Navigator['serial'] | undefined;
  if (!serial) throw Error('Ce navigateur ne sait pas lire un récepteur USB ou Bluetooth. Utilisez Chrome ou Edge à jour, en https:// ou http://localhost.');
  const port = await serial.requestPort().catch(() => { throw Error('Aucun récepteur choisi.'); });
  await port.open({ baudRate }).catch(() => { throw Error('Impossible d’ouvrir le récepteur. Fermez les autres logiciels qui l’utilisent.'); });
  if (!port.readable) throw Error('Le récepteur ne transmet rien.');
  const reader = port.readable.getReader(), dec = new TextDecoder(), parser = new LineParser();
  let closed = false;
  const close = async () => {
    closed = true;
    await reader.cancel().catch(() => {});
    reader.releaseLock();
    await port.close().catch(() => {});
  };
  void (async () => {
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done || closed) break;
        parser.feed(dec.decode(value, { stream: true })).forEach(on.fix);
        on.state(parser);
      }
    } catch { /* débranchement : traité ci-dessous */ }
    if (!closed) { await close(); on.end(); }
  })();
  return () => void close();
}
