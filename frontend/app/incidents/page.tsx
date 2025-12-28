'use client';

import React, { useState, useEffect, useCallback, ChangeEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { callApi } from '../../lib/api';
import MainLayout from '../../components/MainLayout';
import {
    Container, Typography, Box, Button, CircularProgress, Alert,
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
    TextField, Dialog, DialogActions, DialogContent, DialogTitle, Select, MenuItem, InputLabel, FormControl, Grid, IconButton, Chip
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import CloseIcon from '@mui/icons-material/Close';
import GetAppIcon from '@mui/icons-material/GetApp';
// import Image from 'next/image'; // Removed unused import

interface Incident {
    id: string;
    title: string;
    description: string;
    status: 'open' | 'in_progress' | 'resolved' | 'closed';
    priority: 'low' | 'medium' | 'high' | 'critical';
    reported_at: string;
    resolved_at: string | null;
    station_id: string | null;
    station_name?: string;
    reporter_email?: string;
    attachments: string[];
}

interface Station {
    id: string;
    name: string;
}

const IncidentReportingPage = () => {
    const { isAuthenticated, user } = useAuth();
    const [incidents, setIncidents] = useState<Incident[]>([]);
    const [stations, setStations] = useState<Station[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [openFormDialog, setOpenFormDialog] = useState(false);
    const [openDetailsDialog, setOpenDetailsDialog] = useState(false);
    const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);

    // Form states
    const [formIncidentId, setFormIncidentId] = useState<string | null>(null);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [status, setStatus] = useState<Incident['status']>('open');
    const [priority, setPriority] = useState<Incident['priority']>('medium');
    const [stationId, setStationId] = useState<string | null>(null);
    const [newAttachments, setNewAttachments] = useState<File[]>([]);
    const [existingAttachments, setExistingAttachments] = useState<string[]>([]);
    const [formLoading, setFormLoading] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);


    const fetchIncidentsAndStations = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const incidentsData = await callApi('/incidents');
            // Admins need to see all stations, supervisors need to see their own if for form
            const stationsData = await callApi('/stations'); 
            setIncidents(incidentsData);
            setStations(stationsData);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch incidents or stations');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (isAuthenticated) {
            fetchIncidentsAndStations();
        }
    }, [isAuthenticated, fetchIncidentsAndStations]);

    // Moved these handlers up for clarity and to avoid potential hoisting issues
    const handleCloseDetails = useCallback(() => {
        setOpenDetailsDialog(false);
        setSelectedIncident(null);
    }, []);

    const handleClearForm = () => {
        setFormIncidentId(null);
        setTitle('');
        setDescription('');
        setStatus('open');
        setPriority('medium');
        setStationId(null);
        setNewAttachments([]);
        setExistingAttachments([]);
        setFormError(null);
    };

    const handleOpenFormDialog = (incident?: Incident) => {
        if (incident) {
            setFormIncidentId(incident.id);
            setTitle(incident.title);
            setDescription(incident.description);
            setStatus(incident.status);
            setPriority(incident.priority);
            setStationId(incident.station_id);
            setExistingAttachments(incident.attachments);
        } else {
            handleClearForm();
            if (user?.role === 'supervisor' && user.station_id) {
                setStationId(user.station_id);
            }
        }
        setNewAttachments([]);
        setFormError(null);
        setOpenFormDialog(true);
    };

    const handleCloseFormDialog = () => {
        setOpenFormDialog(false);
        handleClearForm();
    };
    
    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        if (event.target.files) {
            setNewAttachments(prev => [...prev, ...Array.from(event.target.files!)]);
        }
    };

    const handleRemoveNewAttachment = (index: number) => {
        setNewAttachments(prev => prev.filter((_, i) => i !== index));
    };

    const handleRemoveExistingAttachment = (url: string) => {
        setExistingAttachments(prev => prev.filter(att => att !== url));
    };

    const handleSaveIncident = async (event: React.FormEvent) => {
        event.preventDefault();
        setFormLoading(true);
        setFormError(null);

        const formData = new FormData();
        formData.append('title', title);
        formData.append('description', description);
        formData.append('status', status);
        formData.append('priority', priority);
        if (stationId) formData.append('station_id', stationId);
        if (existingAttachments.length > 0) {
            formData.append('existing_attachments', JSON.stringify(existingAttachments));
        }
        newAttachments.forEach(file => {
            formData.append('attachments', file);
        });

        try {
            if (formIncidentId) {
                await callApi(`/incidents/${formIncidentId}`, 'PUT', formData);
            } else {
                await callApi('/incidents', 'POST', formData);
            }
            fetchIncidentsAndStations();
            handleCloseFormDialog();
        } catch (err: any) {
            console.error(err);
            setFormError(err.message || 'Failed to save incident.');
        } finally {
            setFormLoading(false);
        }
    };

    const handleDeleteIncident = async (id: string) => {
        if (window.confirm('Are you sure you want to delete this incident?')) {
            try {
                await callApi(`/incidents/${id}`, 'DELETE');
                fetchIncidentsAndStations();
            } catch (err: any) {
                setError(err.message || 'Failed to delete incident');
            }
        }
    };

    const handleViewDetails = async (id: string) => {
        try {
            const data: Incident = await callApi(`/incidents/${id}`);
            setSelectedIncident(data);
            setOpenDetailsDialog(true);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch incident details');
        }
    };

    if (!isAuthenticated) {
        return <CircularProgress />;
    }

    return (
        <MainLayout>
            <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
                <Typography variant="h4" component="h1" gutterBottom>
                    Incident Reporting
                </Typography>

                {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

                <Box sx={{ mb: 3, display: 'flex', justifyContent: 'flex-end' }}>
                    <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpenFormDialog()}>
                        Report New Incident
                    </Button>
                </Box>

                <Paper elevation={3} sx={{ p: 3 }}>
                    <Typography variant="h5" gutterBottom>
                        All Incidents
                    </Typography>
                    {loading ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center' }}><CircularProgress /></Box>
                    ) : incidents.length === 0 ? (
                        <Typography>No incidents reported.</Typography>
                    ) : (
                        <TableContainer>
                            <Table aria-label="incidents table">
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Title</TableCell>
                                        <TableCell>Status</TableCell>
                                        <TableCell>Priority</TableCell>
                                        <TableCell>Reported At</TableCell>
                                        <TableCell>Reporter</TableCell>
                                        {user?.role === 'admin' && <TableCell>Station</TableCell>}
                                        <TableCell align="right">Actions</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {incidents.map((incident) => (
                                        <TableRow key={incident.id}>
                                            <TableCell>{incident.title}</TableCell>
                                            <TableCell>{incident.status}</TableCell>
                                            <TableCell>{incident.priority}</TableCell>
                                            <TableCell>{new Date(incident.reported_at).toLocaleString()}</TableCell>
                                            <TableCell>{incident.reporter_email || 'N/A'}</TableCell>
                                            {user?.role === 'admin' && <TableCell>{incident.station_name || 'N/A'}</TableCell>}
                                            <TableCell align="right">
                                                <Button size="small" startIcon={<VisibilityIcon />} onClick={() => handleViewDetails(incident.id)}>View</Button>
                                                <Button size="small" startIcon={<EditIcon />} onClick={() => handleOpenFormDialog(incident)} sx={{ ml: 1 }}>Edit</Button>
                                                {(user?.role === 'admin' || incident.reported_by_user_id === user?.id) && (
                                                    <Button size="small" color="error" startIcon={<DeleteIcon />} onClick={() => handleDeleteIncident(incident.id)} sx={{ ml: 1 }}>Delete</Button>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    )}
                </Paper>
            </Container>

            {/* Incident Form Dialog */}
            <Dialog open={openFormDialog} onClose={handleCloseFormDialog} maxWidth="md" fullWidth>
                <DialogTitle>{formIncidentId ? 'Edit Incident' : 'Report New Incident'}</DialogTitle>
                <DialogContent dividers>
                    {formError && <Alert severity="error" sx={{ mb: 2 }}>{formError}</Alert>}
                    <Box component="form" onSubmit={handleSaveIncident} sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
                        <TextField
                            label="Title"
                            required
                            fullWidth
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                        />
                        <TextField
                            label="Description"
                            fullWidth
                            multiline
                            rows={4}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                        />
                        <FormControl fullWidth required>
                            <InputLabel id="status-label">Status</InputLabel>
                            <Select
                                labelId="status-label"
                                value={status}
                                label="Status"
                                onChange={(e) => setStatus(e.target.value as Incident['status'])}
                                disabled={user?.role !== 'admin'} // Only admin can change status? Or specific roles
                            >
                                <MenuItem value="open">Open</MenuItem>
                                <MenuItem value="in_progress">In Progress</MenuItem>
                                <MenuItem value="resolved">Resolved</MenuItem>
                                <MenuItem value="closed">Closed</MenuItem>
                            </Select>
                        </FormControl>
                        <FormControl fullWidth required>
                            <InputLabel id="priority-label">Priority</InputLabel>
                            <Select
                                labelId="priority-label"
                                value={priority}
                                label="Priority"
                                onChange={(e) => setPriority(e.target.value as Incident['priority'])}
                            >
                                <MenuItem value="low">Low</MenuItem>
                                <MenuItem value="medium">Medium</MenuItem>
                                <MenuItem value="high">High</MenuItem>
                                <MenuItem value="critical">Critical</MenuItem>
                            </Select>
                        </FormControl>
                        <FormControl fullWidth>
                            <InputLabel id="station-label">Assigned Station</InputLabel>
                            <Select
                                labelId="station-label"
                                value={stationId || ''}
                                label="Assigned Station"
                                onChange={(e) => setStationId(e.target.value as string)}
                                disabled={user?.role === 'supervisor' && !!user.station_id} // Supervisor assigned to a station can't change
                            >
                                <MenuItem value=""><em>(Global Incident)</em></MenuItem>
                                {stations.map(s => (
                                    <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                        
                        <Typography variant="h6" sx={{ mt: 2, mb: 1 }}>Attachments:</Typography>
                        <Grid container spacing={1} sx={{ mb: 2 }}>
                            {existingAttachments.map((url, index) => (
                                <Grid item key={index}>
                                    <Chip
                                        icon={<AttachFileIcon />}
                                        label={url.split('/').pop()}
                                        onDelete={() => handleRemoveExistingAttachment(url)}
                                        onClick={() => window.open(`${process.env.NEXT_PUBLIC_API_BASE_URL}${url}`, '_blank')}
                                        color="primary"
                                        variant="outlined"
                                    />
                                </Grid>
                            ))}
                            {newAttachments.map((file, index) => (
                                <Grid item key={index}>
                                    <Chip
                                        icon={<AttachFileIcon />}
                                        label={file.name}
                                        onDelete={() => handleRemoveNewAttachment(index)}
                                        color="secondary"
                                        variant="outlined"
                                    />
                                </Grid>
                            ))}
                        </Grid>
                        <input
                            accept="image/*,video/*"
                            style={{ display: 'none' }}
                            id="attachment-upload-button"
                            multiple
                            type="file"
                            onChange={handleFileChange}
                        />
                        <label htmlFor="attachment-upload-button">
                            <Button variant="outlined" component="span" startIcon={<AttachFileIcon />}>
                                Add Files
                            </Button>
                        </label>
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseFormDialog} disabled={formLoading}>Cancel</Button>
                    <Button onClick={handleSaveIncident} disabled={formLoading} variant="contained" startIcon={<AddIcon />}>
                        {formLoading ? <CircularProgress size={24} /> : (formIncidentId ? 'Save Changes' : 'Report Incident')}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Incident Details Dialog */}
            <Dialog open={openDetailsDialog} onClose={handleCloseDetails} maxWidth="md" fullWidth>
                <DialogTitle>Incident Details</DialogTitle>
                <DialogContent dividers>
                    {selectedIncident && (
                        <Paper elevation={0} sx={{ p: 0 }}>
                            <Typography variant="h6" gutterBottom>
                                {selectedIncident.title}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Status: <strong>{selectedIncident.status}</strong> | Priority: <strong>{selectedIncident.priority}</strong>
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Reported By: <strong>{selectedIncident.reporter_email || 'N/A'}</strong> at {new Date(selectedIncident.reported_at).toLocaleString()}
                            </Typography>
                            {selectedIncident.station_name && (
                                <Typography variant="body2" color="text.secondary">
                                    Station: <strong>{selectedIncident.station_name}</strong>
                                </Typography>
                            )}
                            <Typography variant="body1" sx={{ mt: 2 }}>
                                {selectedIncident.description || 'No description provided.'}
                            </Typography>
                            
                            <Typography variant="h6" sx={{ mt: 3, mb: 1 }}>Attachments:</Typography>
                            <Grid container spacing={1}>
                                {selectedIncident.attachments.length === 0 ? (
                                    <Typography variant="body2" color="text.secondary" sx={{ ml: 2 }}>No attachments.</Typography>
                                ) : (
                                    selectedIncident.attachments.map((url, index) => (
                                        <Grid item key={index}>
                                            <Chip
                                                icon={<AttachFileIcon />}
                                                label={url.split('/').pop()}
                                                onClick={() => window.open(`${process.env.NEXT_PUBLIC_API_BASE_URL}${url}`, '_blank')}
                                                clickable
                                                color="primary"
                                                variant="outlined"
                                            />
                                        </Grid>
                                    ))
                                )}
                            </Grid>
                        </Paper>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseDetails}>Close</Button>
                </DialogActions>
            </Dialog>
        </MainLayout>
    );
};

export default IncidentReportingPage;