'use client';

import React, { useState, useEffect } from 'react';
import { AppBar, Toolbar, Typography, Box } from '@mui/material';
import { callApi } from '../lib/api';

interface StickyHeaderProps {
    stationId: string;
    progress: number;
    total: number;
}

const StickyHeader: React.FC<StickyHeaderProps> = ({ stationId, progress, total }) => {
    const [stationName, setStationName] = useState('');
    const [timer, setTimer] = useState(0);

    useEffect(() => {
        const fetchStationName = async () => {
            if (stationId) {
                try {
                    const station = await callApi(`/stations/${stationId}`);
                    setStationName(station.name);
                } catch (error) {
                    console.error('Failed to fetch station name', error);
                }
            }
        };
        fetchStationName();
    }, [stationId]);

    useEffect(() => {
        const interval = setInterval(() => {
            setTimer(prevTimer => prevTimer + 1);
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    const formatTime = (seconds: number) => {
        const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
        const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
        const s = (seconds % 60).toString().padStart(2, '0');
        return `${h}:${m}:${s}`;
    };

    return (
        <AppBar position="sticky" top={0} sx={{ zIndex: 1201 }}>
            <Toolbar>
                <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
                    {stationName || 'Loading station...'}
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Typography variant="h6" sx={{ mr: 2 }}>{`${progress} / ${total} completed`}</Typography>
                    <Typography variant="h6">{formatTime(timer)}</Typography>
                </Box>
            </Toolbar>
        </AppBar>
    );
};

export default StickyHeader;
