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
import DeleteIcon from '@mui/icons-material/Delete';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import EditIcon from '@mui/icons-material/Edit';

interface User {

    id: string;

    email: string;

    role: 'admin' | 'supervisor' | 'auditor' | 'manager';

    station_id: string | null;

}



interface Station {

    id: string;

    name: string;

}



const UserManagementPage = () => {

    const { isAuthenticated, user } = useAuth();

    const [users, setUsers] = useState<User[]>([]);

    const [stations, setStations] = useState<Station[]>([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState<string | null>(null);

    const [openFormDialog, setOpenFormDialog] = useState(false); // For add/edit user dialog



    // Form states

    const [formUserId, setFormUserId] = useState<string | null>(null); // For editing

    const [newEmail, setNewEmail] = useState('');

    const [newPassword, setNewPassword] = useState('');

    const [newRole, setNewRole] = useState<'admin' | 'supervisor' | 'auditor' | 'manager'>('supervisor');

    const [newStationId, setNewStationId] = useState<string | null>(null);

    const [formMessage, setFormMessage] = useState<string | null>(null);

    const [formMessageType, setFormMessageType] = useState<'success' | 'error'>('success');

    const [formLoading, setLoadingForm] = useState(false); // Renamed to avoid conflict



    const fetchUsersAndStations = useCallback(async () => {

        if (user?.role !== 'admin') {

            setError('Access Denied: Only administrators can manage users.');

            setLoading(false);

            return;

        }

        setLoading(true);

        setError(null);

        try {

            const usersData = await callApi('/users');

            const stationsData = await callApi('/stations');

            setUsers(usersData);

            setStations(stationsData);

        } catch (err: any) {

            setError(err.message || 'Failed to fetch users or stations');

        } finally {

            setLoading(false);

        }

    }, [user]);



    useEffect(() => {

        if (isAuthenticated && user?.role === 'admin') {

            fetchUsersAndStations();

        }

    }, [isAuthenticated, user, fetchUsersAndStations]);



    const handleOpenFormDialog = (userToEdit?: User) => {

        if (userToEdit) {

            setFormUserId(userToEdit.id);

            setNewEmail(userToEdit.email);

            setNewRole(userToEdit.role);

            setNewStationId(userToEdit.station_id);

            setNewPassword(''); // Password is not editable for existing users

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

        setFormUserId(null);

        setNewEmail('');

        setNewPassword('');

        setNewRole('supervisor');

        setNewStationId(null);

        setFormMessage(null);

    };



    const handleRegisterUser = async (event: React.FormEvent) => {

        event.preventDefault();

        setFormMessage(null);

        setLoadingForm(true);



        try {

            const payload = {

                email: newEmail,

                password: newPassword,

                role: newRole,

                station_id: newStationId || undefined,

            };



            // For now, this form is strictly for adding new users.

            // If editing was desired, we'd need a PUT /api/users/:id endpoint

            await callApi('/register', 'POST', payload);

            setFormMessage('User registered successfully!');

            setFormMessageType('success');

            handleCloseFormDialog();

            fetchUsersAndStations(); // Refresh the list

        } catch (err: any) {

            setFormMessage(err.message || 'Failed to register user.');

            setFormMessageType('error');

        } finally {

            setLoadingForm(false);

        }

    };



    const handleDeleteUser = async (id: string) => {

        if (window.confirm('Are you sure you want to delete this user?')) {

            try {

                await callApi(`/users/${id}`, 'DELETE');

                setFormMessage('User deleted successfully!');

                setFormMessageType('success');

                fetchUsersAndStations(); // Refresh the list

            } catch (err: any) {

                setFormMessage(err.message || 'Failed to delete user.');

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

                    User Management

                </Typography>



                {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}



                <Box sx={{ mb: 3, display: 'flex', justifyContent: 'flex-end' }}>

                    <Button variant="contained" startIcon={<PersonAddIcon />} onClick={() => handleOpenFormDialog()}>

                        Add New User

                    </Button>

                </Box>

                

                {/* Existing Users List */}

                <Paper elevation={3} sx={{ p: 3 }}>

                    <Typography variant="h5" gutterBottom>

                        Existing Users

                    </Typography>

                    {loading ? (

                        <Box sx={{ display: 'flex', justifyContent: 'center' }}><CircularProgress /></Box>

                    ) : users.length === 0 ? (

                        <Typography>No users found.</Typography>

                    ) : (

                        <TableContainer>

                            <Table aria-label="users table">

                                <TableHead>

                                    <TableRow>

                                        <TableCell>Email</TableCell>

                                        <TableCell>Role</TableCell>

                                        <TableCell>Assigned Station</TableCell>

                                        <TableCell align="right">Actions</TableCell>

                                    </TableRow>

                                </TableHead>

                                <TableBody>

                                    {users.map((userItem) => {

                                        const assignedStation = stations.find(s => s.id === userItem.station_id);

                                        return (

                                            <TableRow key={userItem.id}>

                                                <TableCell>{userItem.email}</TableCell>

                                                <TableCell>{userItem.role}</TableCell>

                                                <TableCell>{assignedStation ? assignedStation.name : 'N/A'}</TableCell>

                                                <TableCell align="right">

                                                    {userItem.id !== user?.id && ( // Prevent admin from deleting themselves

                                                        <Button

                                                            size="small"

                                                            color="error"

                                                            startIcon={<DeleteIcon />}

                                                            onClick={() => handleDeleteUser(userItem.id)}

                                                        >

                                                            Delete

                                                        </Button>

                                                    )}

                                                    {/* No Edit for users yet, as backend PUT /users/:id is not implemented */}

                                                </TableCell>

                                            </TableRow>

                                        );

                                    })}

                                </TableBody>

                            </Table>

                        </TableContainer>

                    )}

                </Paper>

            </Container>



            {/* Add/Edit User Dialog */}

            <Dialog open={openFormDialog} onClose={handleCloseFormDialog} maxWidth="sm" fullWidth>

                <DialogTitle>{formUserId ? 'Edit User' : 'Add New User'}</DialogTitle>

                <DialogContent dividers>

                    {formMessage && (

                        <Alert severity={formMessageType} sx={{ mb: 2 }}>

                            {formMessage}

                        </Alert>

                    )}

                    <Box component="form" onSubmit={handleRegisterUser} sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>

                        <TextField

                            label="Email"

                            type="email"

                            required

                            fullWidth

                            value={newEmail}

                            onChange={(e) => setNewEmail(e.target.value)}

                            disabled={!!formUserId} // Email not editable for existing users

                        />

                        <TextField

                            label="Password"

                            type="password"

                            required={!formUserId} // Required only for new users

                            fullWidth

                            value={newPassword}

                            onChange={(e) => setNewPassword(e.target.value)}

                        />

                        <FormControl fullWidth required>

                            <InputLabel id="new-role-label">Role</InputLabel>

                            <Select

                                labelId="new-role-label"

                                id="new-role"

                                value={newRole}

                                label="Role"

                                                                onChange={(e) => setNewRole(e.target.value as 'admin' | 'supervisor' | 'auditor' | 'manager')}

                                                            >

                                                                <MenuItem value="supervisor">Supervisor</MenuItem>

                                                                <MenuItem value="auditor">Auditor</MenuItem>

                                                                <MenuItem value="admin">Admin</MenuItem>

                                                                <MenuItem value="manager">Manager</MenuItem>

                                                            </Select>

                        </FormControl>

                        <FormControl fullWidth>

                            <InputLabel id="new-station-label">Assign to Station</InputLabel>

                            <Select

                                labelId="new-station-label"

                                id="new-station"

                                value={newStationId || ''}

                                label="Assign to Station"

                                onChange={(e) => setNewStationId(e.target.value as string)}

                                disabled={newRole === 'admin'}

                            >

                                <MenuItem value=""><em>(No Station - for Admin/Auditor)</em></MenuItem>

                                {stations.map(station => (

                                    <MenuItem key={station.id} value={station.id}>{station.name}</MenuItem>

                                ))}

                            </Select>

                        </FormControl>

                    </Box>

                </DialogContent>

                <DialogActions>

                    <Button onClick={handleCloseFormDialog} disabled={formLoading}>Cancel</Button>

                    <Button onClick={handleRegisterUser} disabled={formLoading} variant="contained" startIcon={<PersonAddIcon />}>

                        {formLoading ? <CircularProgress size={24} /> : (formUserId ? 'Save Changes' : 'Register User')}

                    </Button>

                </DialogActions>

            </Dialog>

        </MainLayout>

    );

};



export default UserManagementPage;
