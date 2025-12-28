'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { callApi } from '../lib/api';

// Define the shape of the user object and the context
interface User {
    id: string;
    email: string;
    role: 'admin' | 'supervisor' | 'auditor' | 'manager';
    station_id: string | null;
}

interface AuthContextType {
    isAuthenticated: boolean;
    user: User | null;
    login: (token: string) => void;
    logout: () => void;
}

// Create the context with a default value
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Create the AuthProvider component
export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    const logout = useCallback(async () => {
        const confirmed = window.confirm("Are you sure you want to log out?");
        if (confirmed) {
            await callApi('/logout', 'POST');
            setUser(null);
            router.push('/login'); // Redirect to login page after logout
        }
    }, [router]);

    const login = useCallback(async () => {
        const user = await callApi('/me', 'GET');
        setUser(user);
        router.push('/'); // Redirect to home page after login
    }, [router]);

    useEffect(() => {
        const fetchUser = async () => {
            try {
                const user = await callApi('/me', 'GET');
                setUser(user);
            } catch (error) {
                setUser(null);
                if (window.location.pathname !== '/login') {
                    router.push('/login');
                }
            } finally {
                setLoading(false);
            }
        };

        fetchUser();
    }, [router]);


    const authContextValue = useMemo(() => ({
        isAuthenticated: !!user,
        user,
        login,
        logout
    }), [user, login, logout]);

    // While loading, we can render nothing or a loading spinner
    if (loading) {
        return null; 
    }

    return (
        <AuthContext.Provider value={authContextValue}>
            {children}
        </AuthContext.Provider>
    );
};

// Custom hook to use the auth context
export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
