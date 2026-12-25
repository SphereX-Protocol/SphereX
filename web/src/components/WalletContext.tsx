"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { isAddress } from "viem";
import { TEIZA_DEVNET, type TeizaAccountSummary } from "@/lib/teiza";

export interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, handler: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, handler: (...args: unknown[]) => void) => void;
}

export interface DiscoveredWallet {
  uuid: string;
  name: string;
  icon: string;
  rdns: string;
  provider: Eip1193Provider;
}

interface VerifiedSession {
  address: string;
  verifiedAt: string;
}

interface WalletContextValue {
  wallets: DiscoveredWallet[];
  address: string | null;
  email: string | null;
  chainId: number | null;
  walletName: string | null;
  isWatchOnly: boolean;
  isVerified: boolean;
  account: TeizaAccountSummary | null;
  accountLoading: boolean;
  error: string | null;
  busy: string | null;
  modalOpen: boolean;
  openModal: () => void;
  closeModal: () => void;
  connectWallet: (wallet?: DiscoveredWallet) => Promise<boolean>;
  signInWithEmail: (address: string, email: string, verifiedAt: string) => void;
  watchAddress: (addr: string) => void;
  disconnect: () => void;
  switchToTeiza: () => Promise<void>;
  refreshAccount: (targetAddr?: string) => Promise<void>;
  verifySession: () => Promise<void>;
  getProvider: () => Eip1193Provider | null;
}

const SESSION_KEY = "spherex-session-v1";
const WATCH_KEY = "spherex-watch-v1";
const EMAIL_KEY = "spherex-email-v1";

const WalletContext = createContext<WalletContextValue | null>(null);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [wallets, setWallets] = useState<DiscoveredWallet[]>([]);
  const [address, setAddress] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [walletName, setWalletName] = useState<string | null>(null);
  const [isWatchOnly, setIsWatchOnly] = useState(false);
  const [session, setSession] = useState<VerifiedSession | null>(null);
  const [account, setAccount] = useState<TeizaAccountSummary | null>(null);
  const [accountLoading, setAccountLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const activeProviderRef = useRef<Eip1193Provider | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const found = new Map<string, DiscoveredWallet>();

    const onAnnounce = (event: Event) => {
      const detail = (
        event as CustomEvent<{
          info: { uuid: string; name: string; icon: string; rdns: string };
          provider: Eip1193Provider;
        }>
      ).detail;
      if (!detail?.info?.uuid || !detail?.provider) return;
      found.set(detail.info.uuid, {
        uuid: detail.info.uuid,
        name: detail.info.name,
        icon: detail.info.icon,
        rdns: detail.info.rdns,
        provider: detail.provider,
      });
      setWallets(Array.from(found.values()));
    };

    window.addEventListener("eip6963:announceProvider", onAnnounce);
    window.dispatchEvent(new Event("eip6963:requestProvider"));

    return () => {
      window.removeEventListener("eip6963:announceProvider", onAnnounce);
    };
  }, []);

  useEffect(() => {
    try {
      const savedSession = localStorage.getItem(SESSION_KEY);
      if (savedSession) setSession(JSON.parse(savedSession) as VerifiedSession);
      const savedEmail = localStorage.getItem(EMAIL_KEY);
      if (savedEmail) {
        const parsedEmail = JSON.parse(savedEmail) as { email?: string; address?: string };
        if (parsedEmail.email && parsedEmail.address && isAddress(parsedEmail.address)) {
          setEmail(parsedEmail.email);
          setAddress(parsedEmail.address);
          setChainId(TEIZA_DEVNET.chainId);
          setIsWatchOnly(false);
          setWalletName("Email Account");
          return;
        }
      }
      const savedWatch = localStorage.getItem(WATCH_KEY);
      if (savedWatch && isAddress(savedWatch)) {
        setAddress(savedWatch);
        setIsWatchOnly(true);
        setWalletName("Read-Only Watch");
      }
    } catch {
      // ignore storage issues
    }
  }, []);

  const refreshAccount = useCallback(
    async (targetAddr?: string) => {
      const addr = targetAddr ?? address;
      if (!addr || !isAddress(addr)) return;
      setAccountLoading(true);
      try {
        const res = await fetch(`/api/account?address=${encodeURIComponent(addr)}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error("Failed to load TEIZA Devnet account");
        const json = (await res.json()) as TeizaAccountSummary;
        setAccount(json);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Account sync failed");
      } finally {
        setAccountLoading(false);
      }
    },
    [address]
  );

  useEffect(() => {
    if (address) {
      refreshAccount(address);
    } else {
      setAccount(null);
    }
  }, [address, refreshAccount]);

  const attachProviderListeners = useCallback((provider: Eip1193Provider) => {
    activeProviderRef.current = provider;
    const onAccountsChanged = (accs: unknown) => {
      const list = Array.isArray(accs) ? (accs as string[]) : [];
      if (list[0] && isAddress(list[0])) {
        setAddress(list[0]);
        setIsWatchOnly(false);
      } else {
        setAddress(null);
        setChainId(null);
        setWalletName(null);
      }
    };
    const onChainChanged = (cid: unknown) => {
      if (typeof cid === "string") setChainId(parseInt(cid, 16));
    };
    provider.on?.("accountsChanged", onAccountsChanged);
    provider.on?.("chainChanged", onChainChanged);
  }, []);

  const switchToTeiza = useCallback(async () => {
    const provider = activeProviderRef.current;
    if (!provider) {
      setError("Connect a browser wallet to switch to TEIZA Devnet.");
      return;
    }
    setBusy("network");
    setError(null);
    try {
      try {
        await provider.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: TEIZA_DEVNET.chainIdHex }],
        });
      } catch {
        await provider.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: TEIZA_DEVNET.chainIdHex,
              chainName: TEIZA_DEVNET.name,
              rpcUrls: [TEIZA_DEVNET.rpcUrl],
              blockExplorerUrls: [TEIZA_DEVNET.explorerUrl],
              nativeCurrency: TEIZA_DEVNET.nativeCurrency,
            },
          ],
        });
      }
      setChainId(TEIZA_DEVNET.chainId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to switch to TEIZA Devnet");
    } finally {
      setBusy(null);
    }
  }, []);

  const connectWallet = useCallback(
    async (chosen?: DiscoveredWallet) => {
      setError(null);
      const injected =
        chosen?.provider ??
        ((typeof window !== "undefined"
          ? (window as unknown as { ethereum?: Eip1193Provider }).ethereum
          : undefined) as Eip1193Provider | undefined);

      if (!injected) {
        setError(
          "No browser wallet detected. Install MetaMask or Rabby, or preview any 0x / .teiza address below."
        );
        return false;
      }

      setBusy("connect");
      try {
        const accounts = (await injected.request({
          method: "eth_requestAccounts",
        })) as string[];
        const addr = accounts?.[0];
        if (!addr || !isAddress(addr)) throw new Error("No account returned by wallet");

        try {
          localStorage.removeItem(WATCH_KEY);
          localStorage.removeItem(EMAIL_KEY);
        } catch {
          // ignore
        }

        attachProviderListeners(injected);
        setAddress(addr);
        setEmail(null);
        setIsWatchOnly(false);
        setWalletName(chosen?.name ?? "Browser Wallet");

        const cidHex = (await injected.request({ method: "eth_chainId" })) as string;
        setChainId(parseInt(cidHex, 16));
        setModalOpen(false);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Connection cancelled");
        return false;
      } finally {
        setBusy(null);
      }
    },
    [attachProviderListeners]
  );

  const signInWithEmail = useCallback((addr: string, userEmail: string, verifiedAt: string) => {
    activeProviderRef.current = null;
    setError(null);
    setAddress(addr);
    setEmail(userEmail);
    setChainId(TEIZA_DEVNET.chainId);
    setIsWatchOnly(false);
    setWalletName("Email Account");
    const nextSession: VerifiedSession = { address: addr, verifiedAt };
    setSession(nextSession);
    try {
      localStorage.removeItem(WATCH_KEY);
      localStorage.setItem(EMAIL_KEY, JSON.stringify({ email: userEmail, address: addr }));
      localStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
    } catch {
      // ignore
    }
    setModalOpen(false);
  }, []);

  const watchAddress = useCallback((raw: string) => {
    setError(null);
    const trimmed = raw.trim();
    if (!isAddress(trimmed)) {
      setError("Enter a valid 0x EVM address.");
      return;
    }
    activeProviderRef.current = null;
    setAddress(trimmed);
    setEmail(null);
    setSession(null);
    setChainId(TEIZA_DEVNET.chainId);
    setIsWatchOnly(true);
    setWalletName("Preview / Watch");
    try {
      localStorage.removeItem(EMAIL_KEY);
      localStorage.removeItem(SESSION_KEY);
      localStorage.setItem(WATCH_KEY, trimmed);
    } catch {
      // ignore
    }
    setModalOpen(false);
  }, []);

  const verifySession = useCallback(async () => {
    const provider = activeProviderRef.current;
    if (!provider || !address) {
      setError("Connect a browser wallet to sign in.");
      return;
    }
    setBusy("siwe");
    setError(null);
    try {
      const nonceBytes = new Uint8Array(8);
      crypto.getRandomValues(nonceBytes);
      const nonce = Array.from(nonceBytes, (b) => b.toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase();
      const message = [
        "SphereX Sovereign Passport Sign-In",
        "",
        `Address: ${address}`,
        `Network: TEIZA Devnet (${TEIZA_DEVNET.chainId})`,
        `Nonce: ${nonce}`,
        `Issued At: ${new Date().toISOString()}`,
        "",
        "Signing verifies wallet ownership. No gas fee or funds move.",
      ].join("\n");

      const signature = (await provider.request({
        method: "personal_sign",
        params: [message, address],
      })) as string;

      const res = await fetch("/api/account/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ address, message, signature }),
      });
      const json = (await res.json()) as { verified?: boolean; verifiedAt?: string; error?: string };
      if (!res.ok || !json.verified) {
        throw new Error(json.error || "Signature verification rejected");
      }

      const nextSession: VerifiedSession = {
        address,
        verifiedAt: json.verifiedAt ?? new Date().toISOString(),
      };
      setSession(nextSession);
      try {
        localStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
      } catch {
        // ignore
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in cancelled");
    } finally {
      setBusy(null);
    }
  }, [address]);

  const disconnect = useCallback(() => {
    activeProviderRef.current = null;
    setAddress(null);
    setEmail(null);
    setChainId(null);
    setWalletName(null);
    setIsWatchOnly(false);
    setAccount(null);
    setError(null);
    try {
      localStorage.removeItem(WATCH_KEY);
      localStorage.removeItem(EMAIL_KEY);
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
    setSession(null);
    fetch("/api/account/verify", { method: "DELETE" }).catch(() => {});
  }, []);

  const isVerified = Boolean(
    address && !isWatchOnly && session?.address.toLowerCase() === address.toLowerCase()
  );

  return (
    <WalletContext.Provider
      value={{
        wallets,
        address,
        email,
        chainId,
        walletName,
        isWatchOnly,
        isVerified,
        account,
        accountLoading,
        error,
        busy,
        modalOpen,
        openModal: () => {
          setError(null);
          setModalOpen(true);
        },
        closeModal: () => setModalOpen(false),
        connectWallet,
        signInWithEmail,
        watchAddress,
        disconnect,
        switchToTeiza,
        refreshAccount,
        verifySession,
        getProvider: () => activeProviderRef.current,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used inside WalletProvider");
  return ctx;
}
