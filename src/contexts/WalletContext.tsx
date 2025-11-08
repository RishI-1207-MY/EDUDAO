"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { connectWallet, disconnectWallet, getActiveAddress, isWalletConnected } from '@/lib/algorand';

interface WalletContextType {
  address: string | null;
  isConnected: boolean;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  loading: boolean;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if wallet is already connected on mount
    const checkConnection = () => {
      const activeAddress = getActiveAddress();
      setAddress(activeAddress);
      setLoading(false);
    };

    checkConnection();

    // Listen for storage changes (wallet connection/disconnection)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'peraWallet.ConnectedAccounts') {
        checkConnection();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const connect = async () => {
    try {
      setLoading(true);
      const accounts = await connectWallet();
      setAddress(accounts[0] || null);
    } catch (error) {
      console.error('Failed to connect wallet:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const disconnect = async () => {
    try {
      setLoading(true);
      await disconnectWallet();
      setAddress(null);
    } catch (error) {
      console.error('Failed to disconnect wallet:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const value = {
    address,
    isConnected: isWalletConnected(),
    connect,
    disconnect,
    loading,
  };

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
}
