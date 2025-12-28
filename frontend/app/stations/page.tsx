'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { callApi } from '../../lib/api';
import MainLayout from '../../components/MainLayout';
import {
    Container, Typography, Box, Button, CircularProgress, Alert,
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
    TextField, Select, MenuItem, InputLabel, FormControl, Grid, Dialog, DialogTitle, DialogContent, DialogActions
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';

interface Station {
    id: string;
    name: string;
    province?: string;
    city?: string;
    road_name?: string;
    longitude?: number;
    latitude?: number;
    ownership_type?: string;
}

const StationManagementPage = () => {
    const { isAuthenticated, user } = useAuth();
    const [stations, setStations] = useState<Station[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [openFormDialog, setOpenFormDialog] = useState(false);

    // Form states
    const [formStationId, setFormStationId] = useState<string | null>(null);
    const [stationName, setStationName] = useState('');
    const [stationProvince, setStationProvince] = useState('');
    const [stationCity, setStationCity] = useState('');
    const [stationRoadName, setStationRoadName] = useState('');
    const [stationLongitude, setStationLongitude] = useState<number | ''>('');
    const [stationLatitude, setStationLatitude] = useState<number | ''>('');
    const [stationOwnershipType, setStationOwnershipType] = useState('COCO');

    const [formMessage, setFormMessage] = useState<string | null>(null);
    const [formMessageType, setFormMessageType] = useState<'success' | 'error'>('success');
    const [formLoading, setLoadingForm] = useState(false); // Renamed to avoid conflict with local loading

    const fetchStations = useCallback(async () => {
        if (user?.role !== 'admin') {
            setError('Access Denied: Only administrators can manage stations.');
            setLoading(false);
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const data = await callApi('/stations');
            setStations(data);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch stations');
        } finally {
            setLoading(false);
        }
    }, [user]);

    useEffect(() => {
        if (isAuthenticated && user?.role === 'admin') {
            fetchStations();
        }
    }, [isAuthenticated, user, fetchStations]);

    const handleOpenFormDialog = (station?: Station) => {
        if (station) {
            setFormStationId(station.id);
            setStationName(station.name);
            setStationProvince(station.province || '');
            setStationCity(station.city || '');
            setStationRoadName(station.road_name || '');
            setStationLongitude(station.longitude || '');
            setStationLatitude(station.latitude || '');
            setStationOwnershipType(station.ownership_type || 'COCO');
        } else {
            handleClearForm();
        }
        setFormMessage(null);
        setOpenFormDialog(true);
    };

    const handleCloseFormDialog = () => {
        setOpenFormDialog(false);
        handleClearForm();
    };

    const handleClearForm = () => {
        setFormStationId(null);
        setStationName('');
        setStationProvince('');
        setStationCity('');
        setStationRoadName('');
        setStationLongitude('');
        setStationLatitude('');
        setStationOwnershipType('COCO');
        setFormMessage(null);
    };

    const handleSaveStation = async (event: React.FormEvent) => {
        event.preventDefault();
        setFormMessage(null);
        setLoadingForm(true);

        const stationData = {
            name: stationName,
            province: stationProvince || null,
            city: stationCity || null,
            road_name: stationRoadName || null,
            longitude: stationLongitude === '' ? null : stationLongitude,
            latitude: stationLatitude === '' ? null : stationLatitude,
            ownership_type: stationOwnershipType || null,
        };

        try {
            if (formStationId) {
                // Update existing station
                await callApi(`/stations/${formStationId}`, 'PUT', stationData);
                setFormMessage('Station updated successfully!');
            } else {
                // Create new station
                await callApi('/stations', 'POST', stationData);
                setFormMessage('Station added successfully!');
            }
            setFormMessageType('success');
            handleCloseFormDialog();
            fetchStations(); // Refresh the list
        } catch (err: any) {
            setFormMessage(err.message || 'Failed to save station.');
            setFormMessageType('error');
        } finally {
            setLoadingForm(false);
        }
    };

    const handleDeleteStation = async (id: string) => {
        if (window.confirm('Are you sure you want to delete this station? This may affect assigned users.')) {
            try {
                await callApi(`/stations/${id}`, 'DELETE');
                setFormMessage('Station deleted successfully!');
                setFormMessageType('success');
                fetchStations(); // Refresh the list
            } catch (err: any) {
                setFormMessage(err.message || 'Failed to delete station.');
                setFormMessageType('error');
            }
        }
    };

    if (!isAuthenticated || user?.role !== 'admin') {
        return (
            <MainLayout>
                <Container maxWidth="md" sx={{ mt: 4 }}>
                    <Alert severity="error">Access Denied: You do not have permission to view this page.</Alert>
                </Container>
            </MainLayout>
        );
    }

    return (
        <MainLayout>
            <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
                <Typography variant="h4" component="h1" gutterBottom>
                    Station Management
                </Typography>

                {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

                <Box sx={{ mb: 3, display: 'flex', justifyContent: 'flex-end' }}>
                    <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpenFormDialog()}>
                        Add New Station
                    </Button>
                </Box>

                {/* Existing Stations List */}
                <Paper elevation={3} sx={{ p: 3 }}>
                    <Typography variant="h5" gutterBottom>
                        Existing Stations
                    </Typography>
                    {loading ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center' }}><CircularProgress /></Box>
                    ) : stations.length === 0 ? (
                        <Typography>No stations found.</Typography>
                    ) : (
                        <TableContainer>
                            <Table aria-label="stations table">
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Name</TableCell>
                                        <TableCell>Location</TableCell>
                                        <TableCell>Ownership</TableCell>
                                        <TableCell>Coordinates</TableCell>
                                        <TableCell align="right">Actions</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {stations.map((station) => (
                                        <TableRow key={station.id}>
                                            <TableCell>{station.name}</TableCell>
                                            <TableCell>{`${station.road_name || ''}, ${station.city || ''}, ${station.province || ''}`.replace(/^,\s*|,\s*,/g, '').trim()}</TableCell>
                                            <TableCell>{station.ownership_type}</TableCell>
                                            <TableCell>{station.latitude && station.longitude ? `${station.latitude}, ${station.longitude}` : 'N/A'}</TableCell>
                                            <TableCell align="right">
                                                <Button size="small" startIcon={<EditIcon />} onClick={() => handleOpenFormDialog(station)}>Edit</Button>
                                                <Button size="small" color="error" startIcon={<DeleteIcon />} onClick={() => handleDeleteStation(station.id)} sx={{ ml: 1 }}>Delete</Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    )}
                </Paper>
            </Container>

            {/* Add/Edit Station Dialog */}
            <Dialog open={openFormDialog} onClose={handleCloseFormDialog} maxWidth="sm" fullWidth>
                <DialogTitle>{formStationId ? 'Edit Station' : 'Add New Station'}</DialogTitle>
                <DialogContent dividers>
                    {formMessage && (
                        <Alert severity={formMessageType} sx={{ mb: 2 }}>
                            {formMessage}
                        </Alert>
                    )}
                    <Box component="form" onSubmit={handleSaveStation} sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
                        <TextField
                            label="Station Name"
                            required
                            fullWidth
                            value={stationName}
                            onChange={(e) => setStationName(e.target.value)}
                        />
                        <TextField
                            label="Province"
                            fullWidth
                            value={stationProvince}
                            onChange={(e) => setStationProvince(e.target.value)}
                        />
                        <TextField
                            label="City"
                            fullWidth
                            value={stationCity}
                            onChange={(e) => setStationCity(e.target.value)}
                        />
                        <TextField
                            label="Road Name"
                            fullWidth
                            value={stationRoadName}
                            onChange={(e) => setStationRoadName(e.target.value)}
                        />
                        <TextField
                            label="Longitude"
                            type="number"
                            inputProps={{ step: 'any' }}
                            fullWidth
                            value={stationLongitude}
                            onChange={(e) => setStationLongitude(parseFloat(e.target.value) || '')}
                        />
                        <TextField
                            label="Latitude"
                            type="number"
                            inputProps={{ step: 'any' }}
                            fullWidth
                            value={stationLatitude}
                            onChange={(e) => setStationLatitude(parseFloat(e.target.value) || '')}
                        />
                        <FormControl fullWidth>
                            <InputLabel id="ownership-type-label">Ownership Type</InputLabel>
                            <Select
                                labelId="ownership-type-label"
                                id="ownership-type"
                                value={stationOwnershipType}
                                label="Ownership Type"
                                onChange={(e) => setStationOwnershipType(e.target.value as string)}
                            >
                                <MenuItem value="COCO">COCO (Company Owned Company Operated)</MenuItem>
                                <MenuItem value="Others">Others</MenuItem>
                            </Select>
                        </FormControl>
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseFormDialog} disabled={formLoading}>Cancel</Button>
                    <Button onClick={handleSaveStation} disabled={formLoading} variant="contained" startIcon={<AddIcon />}>
                        {formLoading ? <CircularProgress size={24} /> : (formStationId ? 'Save Changes' : 'Add Station')}
                    </Button>
                </DialogActions>
            </Dialog>
        </MainLayout>
    );
};

export default StationManagementPage;
