'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { callApi } from '../../lib/api';
import MainLayout from '../../components/MainLayout';
import {
    Container, Typography, Box, Button, CircularProgress, Alert,
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
    TextField, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Checkbox, Grid, ButtonGroup, InputAdornment
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import SearchIcon from '@mui/icons-material/Search';

// Define interfaces for data
interface Inspection {
    id: string;
    type: string;
    inspection_date: string;
    station_name?: string; // Optional for admin view
    user_id?: string;
}

interface FullInspection extends Inspection {
    notes: string;
    timestamp: string;
    checks: { [key: string]: boolean | string };
}

interface ChecklistItem {
    id: string;
    area: string;
    detail: string;
    type: 'checkbox' | 'text';
}

// Checklists (replicated from old script.js for now)
const dailyChecklist: ChecklistItem[] = [
    { id: 'daily-1-1', area: 'Dispensing Pumps', detail: 'Visually check for no external or internal leaks from faucets and valves.', type: 'checkbox' },
    { id: 'daily-1-2', area: 'Refueling Area', detail: 'Confirm drip pans are put in all likely places where leakage can occur to avoid loss to ground.', type: 'checkbox' },
    { id: 'daily-1-3', area: 'Refueling Area', detail: 'Inspect the impervious surfaces at all places likely to receive spills; ensure they are well maintained.', type: 'checkbox' },
    { id: 'daily-1-4', area: 'Building/Offices', detail: 'Check if heating and cooling systems are turned off or reduced during the last hour of occupancy, allowing the building to "coast".', type: 'checkbox' },
    { id: 'daily-1-5', area: 'Safety System', detail: 'Observe the flame failure system and characteristics of the flame (if applicable, e.g., in a boiler/heating system).', type: 'checkbox' },
    { id: 'daily-1-6', area: 'Combustion Air', detail: 'Check that adequate openings exist for combustion air inlet and clean the inlet if fouled (if applicable to CNG compressor or heating equipment).', type: 'checkbox' },
    { id: 'daily-2-1', area: 'Restrooms/Public Areas', detail: 'Toilets, urinals, and basins are cleaned and disinfected. Dispensers are restocked. Floors are wet mopped.', type: 'checkbox' },
    { id: 'daily-2-2', area: 'Car Service Area', detail: 'Floors are swept and spills are collected immediately.', type: 'checkbox' },
    { id: 'daily-2-3', area: 'General Areas', detail: 'Wastebaskets are emptied; furniture and windowsills are dusted. Drinking fountains are cleaned.', type: 'checkbox' },
    { id: 'daily-2-4', area: 'Lighting', detail: 'Ensure lights are turned off when the area is not occupied.', type: 'checkbox' },
    { id: 'daily-3-1', area: 'Financial Records', detail: 'Daily inspection of the practice’s online checking, savings, and credit card accounts by the owner (to monitor financial loss/embezzlement risks).', type: 'checkbox' },
    { id: 'daily-3-2', area: 'Delivery Management', detail: 'Ensure proper pad is prepared for the bowzer parking during fuel unloading.', type: 'checkbox' },
    { id: 'daily-3-3', area: 'Waste Management', detail: 'Inspection of waste generation, collection, storage, sorting, and sale will be undertaken.', type: 'checkbox' },
];

const weeklyChecklist: ChecklistItem[] = [
    { id: 'weekly-1-1', area: 'Fuel Delivery Lines', detail: 'Ensure the pipe and couplings for the fuel transfer are secured tight.', type: 'checkbox' },
    { id: 'weekly-1-2', area: 'Pumps/Motors/HVAC', detail: 'Check belts for proper tension and damage. Check packing glands for leakage and proper compressions.', type: 'checkbox' },
    { id: 'weekly-1-3', area: 'Pumps/Motors', detail: 'Lubricate all machine joints (e.g., using lightweight motor oil).', type: 'checkbox' },
    { id: 'weekly-1-4', area: 'Compressors/Refrigeration', detail: 'Check box temperature, thermostat setting, and oil level of the compressor (where appropriate). Check operation and cleanliness of evaporator and condenser fans. Check for leaks and oil spots.', type: 'checkbox' },
    { id: 'weekly-1-5', area: 'Process Heating (Boilers)', detail: 'Clean burner pilot assemblies. Check condition of spark gap and electrode. Measure exhaust gas temperature and composition at selected firings and adjust to recommended values.', type: 'checkbox' },
    { id: 'weekly-1-6', area: 'Electrical Systems', detail: 'Check electric starter contactors and loose wire connections.', type: 'checkbox' },
    { id: 'weekly-1-7', area: 'Controls', detail: 'Routinely check time clocks and other control equipment for proper operation; correct time/day and programming.', type: 'checkbox' },
    { id: 'weekly-2-1', area: 'Lighting Fixtures', detail: 'Check the condition of luminaires (lighting fixtures). Check diffusers (covers) for dirt or damage.', type: 'checkbox' },
    { id: 'weekly-2-2', area: 'Service Area', detail: 'Polish furniture (in offices/commercial spaces) and undertake more aggressive cleaning, such as removing scuff marks from walls.', type: 'checkbox' },
    { id: 'weekly-2-3', area: 'Waste Handling', detail: 'Check site for accumulation of material or other foreign matter behind registers.', type: 'checkbox' },
    { id: 'weekly-3-1', area: 'Staff Supervision', detail: 'Lead auditor (or supervisor) conducts weekly meetings to discuss operation and environmental issues and their management; proceedings are recorded in a weekly environmental report.', type: 'checkbox' },
    { id: 'weekly-3-2', area: 'Inventory', detail: 'Take physical inventory counts of non-recycled items such as cleaning agents, stationery, and guest supplies.', type: 'checkbox' },
    { id: 'weekly-3-3', area: 'PM Schedule', detail: 'The maintenance supervisor or mechanic will check the schedule daily to determine that all work is being completed according to the plan.', type: 'checkbox' },
    { id: 'weekly-3-4', area: 'Vehicle Maintenance', detail: 'Review Daily Driver Checklist/vehicle logbook for contracted or internal trucks/tankers.', type: 'checkbox' },
];

const monthlyChecklist: ChecklistItem[] = [
    { id: 'monthly-1-1', area: 'Storage Tanks/Piping', detail: 'Review records for the effective monitoring program for tank integrity checking and leak detection.', type: 'checkbox' },
    { id: 'monthly-1-2', area: 'Wastewater Treatment', detail: 'Inspection and proper disposal of waste oil, oily rags, and oily sludge from separators. Check the oil water separator and treatment system.', type: 'checkbox' },
    { id: 'monthly-1-3', area: 'Fire Protection', detail: 'Check pressure gauges (for fire systems, water systems, etc.). Inspect emergency lights and fire extinguishers. Inspect the flame scanner and access openings for air leaks.', type: 'checkbox' },
    { id: 'monthly-1-4', area: 'Air Filters/Ducts', detail: 'Change HVAC unit filters (due to abundance of odors and moisture). Clean/replace manually-serviced air filters (or check manometer if installed to verify pressure differential across filter).', type: 'checkbox' },
    { id: 'monthly-1-5', area: 'Electric Motors', detail: 'Use a meter to check the starting load and running load against rated loads. Check bearings for wear, dust, and dirt.', type: 'checkbox' },
    { id: 'monthly-1-6', area: 'Water System', detail: 'Check for leakages, spillages, and wastages across the site to determine the effectiveness of conservation techniques.', type: 'checkbox' },
    { id: 'monthly-2-1', area: 'Energy Usage', detail: 'Analyze monthly consumption patterns, looking for unusual spikes or issues (e.g., high demand charges). Analyze utility usage, including water and sewer, using a baseline.', type: 'checkbox' },
    { id: 'monthly-2-2', area: 'Incident Review', detail: 'Conduct Safety Audits and record all accidents and incidents. Review monthly contractual adjustments and charges for reasonableness.', type: 'checkbox' },
    { id: 'monthly-2-3', area: 'Personnel', detail: 'Ensure all employees take their available vacation time, as this is an internal control measure against prolonged fraud schemes.', type: 'checkbox' },
    { id: 'monthly-2-4', area: 'Waste Management', detail: 'Track waste generation, collection, storage, and disposal. Sporadically check physical inventory counts of random stock items.', type: 'checkbox' },
    { id: 'monthly-3-1', area: 'Piping/Valves', detail: 'Check that fittings, valves, and traps are in good condition (no dripping leaks, steam plumes, or blow-by, if applicable).', type: 'checkbox' },
    { id: 'monthly-3-2', area: 'Building Envelope', detail: 'Inspect exterior walls, roofs, and piping for suitable insulating material that is not wet, crumbly, or cracked.', type: 'checkbox' },
    { id: 'monthly-3-3', area: 'CNG Equipment', detail: 'Monitor noise level (especially from the natural gas compressor, if applicable) against Provincial Environmental Quality Standards (PEQS, 2016).', type: 'checkbox' },
    { id: 'monthly-3-4', area: 'Contingency', detail: 'Ensure records show availability of appropriate arrangement, including shovels, plastic bags, and absorbent material, near fuel or oil storage area.', type: 'checkbox' },
];

const allChecklists = {
    daily: dailyChecklist,
    weekly: weeklyChecklist,
    monthly: monthlyChecklist,
};

const InspectionsPage = () => {
    const { isAuthenticated, user } = useAuth();
    const [inspections, setInspections] = useState<Inspection[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [openDialog, setOpenDialog] = useState(false); // For form dialog
    const [openDetailsDialog, setOpenDetailsDialog] = useState(false); // For details dialog
    const [selectedInspection, setSelectedInspection] = useState<FullInspection | null>(null);
    const [formType, setFormType] = useState<'daily' | 'weekly' | 'monthly' | null>(null);
    const [editInspectionData, setEditInspectionData] = useState<FullInspection | null>(null);

    // Form states
    const [inspectionDate, setInspectionDate] = useState<string>(new Date().toISOString().split('T')[0]);
    const [notes, setNotes] = useState('');
    const [checks, setChecks] = useState<{ [key: string]: boolean }>({});
    const [formLoading, setFormLoading] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);

    const fetchInspections = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await callApi('/inspections');
            setInspections(data);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch inspections');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (isAuthenticated) {
            fetchInspections();
        }
    }, [isAuthenticated, fetchInspections]);

    const handleOpenForm = (type: 'daily' | 'weekly' | 'monthly', data?: FullInspection) => {
        setFormType(type);
        setEditInspectionData(data || null);
        setInspectionDate(data?.inspection_date ? new Date(data.inspection_date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]);
        setNotes(data?.notes || '');
        setChecks(data?.checks || {});
        setFormError(null);
        setOpenDialog(true);
    };

    const handleCloseForm = () => {
        setOpenDialog(false);
        setFormType(null);
        setEditInspectionData(null);
        setInspectionDate(new Date().toISOString().split('T')[0]);
        setNotes('');
        setChecks({});
        setFormError(null);
    };

    const handleViewDetails = async (id: string) => {
        try {
            const data = await callApi(`/inspections/${id}`);
            setSelectedInspection(data);
            setOpenDetailsDialog(true);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch inspection details');
        }
    };

    const handleCloseDetails = () => {
        setOpenDetailsDialog(false);
        setSelectedInspection(null);
    };

    const handleDelete = async (id: string) => {
        if (window.confirm('Are you sure you want to delete this inspection?')) {
            try {
                await callApi(`/inspections/${id}`, 'DELETE');
                fetchInspections();
            } catch (err: any) {
                setError(err.message || 'Failed to delete inspection');
            }
        }
    };

    const handleFormSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setFormLoading(true);
        setFormError(null);

        const payload = {
            type: formType,
            inspectionDate: inspectionDate,
            notes: notes,
            checks: checks,
        };

        try {
            if (editInspectionData) {
                await callApi(`/inspections/${editInspectionData.id}`, 'PUT', payload);
            } else {
                await callApi('/inspections', 'POST', payload);
            }
            fetchInspections();
            handleCloseForm();
        } catch (err: any) {
            setFormError(err.message || 'Failed to save inspection.');
        } finally {
            setFormLoading(false);
        }
    };

    const currentChecklist = formType ? allChecklists[formType] : [];

    if (!isAuthenticated) {
        return <CircularProgress />;
    }

    return (
        <MainLayout>
            <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
                <Typography variant="h4" component="h1" gutterBottom>
                    Inspection Checklists
                </Typography>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                    <ButtonGroup variant="contained" aria-label="outlined primary button group">
                        <Button startIcon={<AddIcon />} onClick={() => handleOpenForm('daily')}>
                            New Daily
                        </Button>
                        <Button startIcon={<AddIcon />} onClick={() => handleOpenForm('weekly')}>
                            New Weekly
                        </Button>
                        <Button startIcon={<AddIcon />} onClick={() => handleOpenForm('monthly')}>
                            New Monthly
                        </Button>
                    </ButtonGroup>
                    <TextField
                        size="small"
                        placeholder="Search inspections..."
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <SearchIcon />
                                </InputAdornment>
                            ),
                        }}
                    />
                </Box>
                {loading && <Box sx={{ display: 'flex', justifyContent: 'center' }}><CircularProgress /></Box>}
                {error && <Alert severity="error">{error}</Alert>}
                {!loading && !error && (
                    <TableContainer component={Paper} elevation={3}>
                        <Table aria-label="inspections table">
                            <TableHead>
                                <TableRow>
                                    <TableCell>Date</TableCell>
                                    <TableCell>Type</TableCell>
                                    {user?.role === 'admin' && <TableCell>Station</TableCell>}
                                    <TableCell align="right">Actions</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {inspections.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={user?.role === 'admin' ? 4 : 3} align="center">No inspections found.</TableCell>
                                    </TableRow>
                                ) : (
                                    inspections.map((inspection) => (
                                        <TableRow key={inspection.id}>
                                            <TableCell>{new Date(inspection.inspection_date).toLocaleDateString()}</TableCell>
                                            <TableCell>{inspection.type.charAt(0).toUpperCase() + inspection.type.slice(1)}</TableCell>
                                            {user?.role === 'admin' && <TableCell>{inspection.station_name || 'N/A'}</TableCell>}
                                            <TableCell align="right">
                                                <Button size="small" startIcon={<VisibilityIcon />} onClick={() => handleViewDetails(inspection.id)}>View</Button>
                                                <Button size="small" startIcon={<EditIcon />} onClick={() => handleOpenForm(inspection.type as 'daily' | 'weekly' | 'monthly', inspection as FullInspection)} sx={{ ml: 1 }}>Edit</Button>
                                                {(user?.role === 'admin' || inspection.user_id === user?.id) && (
                                                    <Button size="small" color="error" startIcon={<DeleteIcon />} onClick={() => handleDelete(inspection.id)} sx={{ ml: 1 }}>Delete</Button>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>
                )}
            </Container>

            {/* Inspection Form Dialog */}
            <Dialog open={openDialog} onClose={handleCloseForm} maxWidth="md" fullWidth>
                <DialogTitle>{editInspectionData ? 'Edit' : 'New'} {formType?.charAt(0).toUpperCase() + formType?.slice(1)} Inspection</DialogTitle>
                <DialogContent>
                    {formError && <Alert severity="error" sx={{ mb: 2 }}>{formError}</Alert>}
                    <Box component="form" onSubmit={handleFormSubmit} sx={{ mt: 2 }}>
                        <TextField
                            fullWidth
                            margin="normal"
                            label="Inspection Date"
                            type="date"
                            name="inspectionDate"
                            value={inspectionDate}
                            onChange={(e) => setInspectionDate(e.target.value)}
                            InputLabelProps={{ shrink: true }}
                            required
                        />
                        <TextField
                            fullWidth
                            margin="normal"
                            label="Notes"
                            name="notes"
                            multiline
                            rows={4}
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                        />
                        <Typography variant="h6" sx={{ mt: 3, mb: 2 }}>Checklist Items:</Typography>
                        <Grid container spacing={2}>
                        {currentChecklist.map((item) => (
                            <Grid item xs={12} sm={6} md={4} key={item.id}>
                                <FormControlLabel
                                    control={
                                        <Checkbox
                                            checked={!!checks[item.id]}
                                            onChange={(e) => setChecks(prev => ({ ...prev, [item.id]: e.target.checked }))}
                                            name={item.id}
                                        />
                                    }
                                    label={item.detail}
                                />
                            </Grid>
                        ))}
                        </Grid>
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseForm} disabled={formLoading}>Cancel</Button>
                    <Button onClick={handleFormSubmit} disabled={formLoading} variant="contained" startIcon={<AddIcon />}>
                        {formLoading ? <CircularProgress size={24} /> : (editInspectionData ? 'Save Changes' : 'Create Inspection')}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Inspection Details Dialog */}
            <Dialog open={openDetailsDialog} onClose={handleCloseDetails} maxWidth="md" fullWidth>
                <DialogTitle>Inspection Details</DialogTitle>
                <DialogContent dividers>
                    {selectedInspection && (
                        <Paper elevation={0} sx={{ p: 0 }}>
                            <Typography variant="h6" gutterBottom>
                                {selectedInspection.type.charAt(0).toUpperCase() + selectedInspection.type.slice(1)} Inspection
                            </Typography>
                            <Typography variant="body1"><strong>Date:</strong> {new Date(selectedInspection.inspection_date).toLocaleDateString()}</Typography>
                            <Typography variant="body1"><strong>Submitted:</strong> {new Date(selectedInspection.timestamp).toLocaleString()}</Typography>
                            <Typography variant="body1"><strong>Notes:</strong> {selectedInspection.notes || 'N/A'}</Typography>
                            <Typography variant="h6" sx={{ mt: 3 }}>Checklist Items:</Typography>
                            <Grid container spacing={1} sx={{ mt: 1 }}>
                            {currentChecklist.map(item => (
                                <Grid item xs={12} key={item.id}>
                                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                        <Checkbox checked={!!selectedInspection.checks[item.id]} disabled />
                                        <Typography variant="body2">{item.detail}</Typography>
                                    </Box>
                                </Grid>
                            ))}
                            </Grid>
                            <Button variant="outlined" sx={{ mt: 3 }} onClick={() => window.print()}>
                                Print / Submit
                            </Button>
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

export default InspectionsPage;