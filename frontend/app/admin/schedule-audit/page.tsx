'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../../context/AuthContext';
import MainLayout from '../../../components/MainLayout';
import {
    Container, Typography, Box, Button, CircularProgress, Alert, Paper, Grid,
    TextField, Select, MenuItem, InputLabel, FormControl, List, ListItem, ListItemText
} from '@mui/material';
import { callApi } from '../../../lib/api';
import { DatePicker } from '@mui/x-date-pickers';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';

// Interfaces
interface Station { id: string; name: string; }
interface Auditor { id: string; email: string; }
interface AuditCategory { id: string; name: string; }
interface ScheduledAudit {
    id: string;
    audit_date: string;
    station_name: string;
    assigned_to_email: string;
    category_name: string;
    status: string;
}

const ScheduleAuditPage = () => {
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    // Data from API
    const [stations, setStations] = useState<Station[]>([]);
    const [auditors, setAuditors] = useState<Auditor[]>([]);
    const [categories, setCategories] = useState<AuditCategory[]>([]);
    const [scheduledAudits, setScheduledAudits] = useState<ScheduledAudit[]>([]);

    // Form state
    const [auditDate, setAuditDate] = useState<Date | null>(new Date());
    const [stationId, setStationId] = useState('');
    const [assignedToId, setAssignedToId] = useState('');
    const [categoryId, setCategoryId] = useState('');

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [stationsData, usersData, categoriesData, scheduledAuditsData] = await Promise.all([
                callApi('/stations'),
                callApi('/users'),
                callApi('/audit-categories'),
                callApi('/scheduled-audits')
            ]);
            setStations(stationsData);
            setAuditors(usersData.filter((u: any) => u.role === 'auditor'));
            setCategories(categoriesData);
            setScheduledAudits(scheduledAuditsData);
        } catch (err: any) {
            setError('Failed to load necessary data.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (user?.role === 'admin') {
            fetchData();
        }
    }, [user, fetchData]);

    const handleSubmit = async () => {
        if (!auditDate || !stationId || !assignedToId || !categoryId) {
            setError('All fields are required.');
            return;
        }
        setLoading(true);
        setError(null);
        setSuccess(null);
        try {
            await callApi('/scheduled-audits', 'POST', {
                audit_date: auditDate.toISOString().split('T')[0], // Format as YYYY-MM-DD
                station_id: stationId,
                assigned_to_id: assignedToId,
                audit_category_id: categoryId,
            });
            setSuccess('Audit scheduled successfully!');
            // Reset form
            setAuditDate(new Date());
            setStationId('');
            setAssignedToId('');
            setCategoryId('');
            fetchData(); // Refresh list
        } catch (err: any) {
            setError(err.message || 'Failed to schedule audit.');
        } finally {
            setLoading(false);
        }
    };

    if (user?.role !== 'admin') {
        return <MainLayout><Container><Alert severity="error">Access Denied.</Alert></Container></MainLayout>;
    }

    return (
        <LocalizationProvider dateAdapter={AdapterDateFns}>
            <MainLayout>
                <Container maxWidth="lg" sx={{ mt: 4 }}>
                    {/* Form Paper */}
                    <Paper sx={{ p: 3, mb: 4 }}>
                        <Typography variant="h4" gutterBottom>Schedule a New Audit</Typography>
                        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                        {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}
                        <Grid container spacing={2}>
                            <Grid item xs={12} sm={6}>
                                <DatePicker
                                    label="Audit Date"
                                    value={auditDate}
                                    onChange={(newValue) => setAuditDate(newValue)}
                                    sx={{width: '100%'}}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <FormControl fullWidth>
                                    <InputLabel>Station</InputLabel>
                                    <Select value={stationId} label="Station" onChange={e => setStationId(e.target.value)}>
                                        {stations.map(s => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <FormControl fullWidth>
                                    <InputLabel>Assign to Auditor</InputLabel>
                                    <Select value={assignedToId} label="Assign to Auditor" onChange={e => setAssignedToId(e.target.value)}>
                                        {auditors.map(a => <MenuItem key={a.id} value={a.id}>{a.email}</MenuItem>)}
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <FormControl fullWidth>
                                    <InputLabel>Audit Category</InputLabel>
                                    <Select value={categoryId} label="Audit Category" onChange={e => setCategoryId(e.target.value)}>
                                        {categories.map(c => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item xs={12} sx={{ textAlign: 'right' }}>
                                <Button variant="contained" onClick={handleSubmit} disabled={loading}>
                                    {loading ? <CircularProgress size={24} /> : 'Schedule Audit'}
                                </Button>
                            </Grid>
                        </Grid>
                    </Paper>

                    {/* List Paper */}
                    <Paper sx={{ p: 3 }}>
                        <Typography variant="h4" gutterBottom>Scheduled Audits</Typography>
                        {/* A simple list for now, can be upgraded to a table */}
                        <List>
                            {scheduledAudits.map(audit => (
                                <ListItem key={audit.id} divider>
                                    <ListItemText
                                        primary={`${audit.category_name} at ${audit.station_name}`}
                                        secondary={`For: ${audit.assigned_to_email} on ${new Date(audit.audit_date).toLocaleDateString()} - Status: ${audit.status}`}
                                    />
                                </ListItem>
                            ))}
                        </List>
                    </Paper>
                </Container>
            </MainLayout>
        </LocalizationProvider>
    );
};

export default ScheduleAuditPage;
