'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import MainLayout from '../../components/MainLayout';
import {
    Container, Typography, Box, CircularProgress, Alert, Paper, List, ListItem, ListItemText, Chip, ListItemButton
} from '@mui/material';
import { useRouter } from 'next/navigation';
import { callApi } from '../../lib/api';

interface ScheduledAudit {
    id: string;
    audit_date: string;
    station_id: string;
    audit_category_id: string;
    station_name: string;
    assigned_to_email: string;
    category_name: string;
    status: 'scheduled' | 'report_submitted' | 'closed';
}

const RosterPage = () => {
    const { user } = useAuth();
    const router = useRouter();
    const [roster, setRoster] = useState<ScheduledAudit[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchRoster = useCallback(async () => {
        setLoading(true);
        try {
            const data = await callApi('/my-roster');
            setRoster(data);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch roster.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (user) {
            fetchRoster();
        }
    }, [user, fetchRoster]);

    const handleItemClick = (audit: ScheduledAudit) => {
        if (user?.role === 'auditor' && audit.status === 'scheduled') {
            // Pass scheduled audit details to the audit page via query params
            router.push(`/audit?scheduled_audit_id=${audit.id}&category_id=${audit.audit_category_id}&station_id=${audit.station_id}`);
        }
        // Supervisors or auditors clicking non-scheduled audits could view a summary in the future
    };
    
    const getStatusChipColor = (status: ScheduledAudit['status']) => {
        switch (status) {
            case 'scheduled': return 'warning';
            case 'report_submitted': return 'info';
            case 'closed': return 'success';
            default: return 'default';
        }
    };

    return (
        <MainLayout>
            <Container maxWidth="lg" sx={{ mt: 4 }}>
                <Paper sx={{ p: 3 }}>
                    <Typography variant="h4" gutterBottom>My Audit Roster</Typography>
                    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                    {loading ? <CircularProgress /> : (
                        <List>
                            {roster.length === 0 ? (
                                <Typography>No audits found in your roster.</Typography>
                            ) : (
                                roster.map(audit => {
                                    const isClickable = user?.role === 'auditor' && audit.status === 'scheduled';
                                    
                                    if (isClickable) {
                                        return (
                                            <ListItemButton key={audit.id} divider onClick={() => handleItemClick(audit)}>
                                                <ListItemText
                                                    primary={`${audit.category_name} at ${audit.station_name}`}
                                                    secondary={`Assigned to: ${audit.assigned_to_email} on ${new Date(audit.audit_date).toLocaleDateString()}`}
                                                />
                                                <Chip label={audit.status} color={getStatusChipColor(audit.status)} />
                                            </ListItemButton>
                                        );
                                    }

                                    return (
                                        <ListItem key={audit.id} divider>
                                            <ListItemText
                                                primary={`${audit.category_name} at ${audit.station_name}`}
                                                secondary={`Assigned to: ${audit.assigned_to_email} on ${new Date(audit.audit_date).toLocaleDateString()}`}
                                            />
                                            <Chip label={audit.status} color={getStatusChipColor(audit.status)} />
                                        </ListItem>
                                    );
                                })
                            )}
                        </List>
                    )}
                </Paper>
            </Container>
        </MainLayout>
    );
};

export default RosterPage;
