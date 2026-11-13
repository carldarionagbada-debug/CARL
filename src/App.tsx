/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { WalletProvider } from '@/hooks/use-wallet-store';
import { WalletShell } from '@/src/components/wallet-shell';

export default function App() {
  return (
    <WalletProvider>
      <WalletShell />
    </WalletProvider>
  );
}
