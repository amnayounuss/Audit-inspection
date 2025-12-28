'use client';

import React from 'react';
import { useAuth } from '../../../context/AuthContext';
import MainLayout from '../../../components/MainLayout';
import { Container, Typography, Box, Button, Paper, Grid } from '@mui/material';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const ManageCategoriesPage = () => {
    const { user } = useAuth();
    const router = useRouter();

    if (user?.role !== 'admin') {
        return (
            <MainLayout>
                <Container>
                    <Typography>Access Denied</Typography>
                </Container>
            </MainLayout>
        );
    }

    return (
        <MainLayout>
            <Container maxWidth="md" sx={{ mt: 4 }}>
                <Paper sx={{ p: 3 }}>
                    <Typography variant="h4" sx={{ mb: 2 }}>Manage Categories</Typography>
                    <Grid container spacing={2}>
                        <Grid item xs={12} sm={6}>
                            <Link href="/admin/audit-categories" passHref>
                                <Button variant="contained" fullWidth>
                                    Manage Audit Categories
                                </Button>
                            </Link>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <Link href="/admin/inspection-checklist-categories" passHref>
                                <Button variant="contained" fullWidth>
                                    Manage Inspection Checklist Categories
                                </Button>
                            </Link>
                        </Grid>
                    </Grid>
                </Paper>
            </Container>
        </MainLayout>
    );
};

export default ManageCategoriesPage;
