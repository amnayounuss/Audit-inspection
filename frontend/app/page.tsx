'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import MainLayout from '../components/MainLayout';
import {
    Typography, CircularProgress, Box, Grid, Card, CardContent, Button,
    List, ListItem, ListItemText, Divider, Alert
} from '@mui/material';
import { callApi } from '../lib/api';
import AddIcon from '@mui/icons-material/Add';
import ListIcon from '@mui/icons-material/List';
import StoreIcon from '@mui/icons-material/Store';
import PeopleIcon from '@mui/icons-material/People';
import { useHeader } from '../context/HeaderContext'; // Import useHeader

export default function Home() {
  const { isAuthenticated, user } = useAuth();
  const { setHeaderState } = useHeader(); // Use useHeader hook
  const router = useRouter();
  const [dashboardData, setDashboardData] = useState({
    totalInspections: 0,
    totalStations: 0,
    totalUsers: 0,
    recentInspections: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  // Set header state for this page
  useEffect(() => {
    setHeaderState({
      stationName: 'Main Office',
      stationCode: 'MO-001',
      auditDate: '2025-12-06', // Example date
      auditorName: user?.email || 'Guest Auditor', // Use logged-in user email or a default
      syncStatus: 'Online', // Example status
    });
  }, [user?.email, setHeaderState]); // Depend on user.email and setHeaderState

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (isAuthenticated && user) {
        setLoading(true);
        setError(null);

        if (user.role === 'auditor') {
          // Auditors should not access /inspections or display inspection data on dashboard
          setDashboardData({
            totalInspections: 0,
            totalStations: 0,
            totalUsers: 0,
            recentInspections: []
          });
          setLoading(false);
          return;
        }

        try {
          // Fetch inspections (admin sees all, supervisor sees own station)
          const inspections = await callApi('/inspections');
          setDashboardData(prev => ({ ...prev, totalInspections: inspections.length }));

          // Fetch stations (only if admin)
          if (user.role === 'admin') {
            const stations = await callApi('/stations');
            setDashboardData(prev => ({ ...prev, totalStations: stations.length }));

            // Fetch users (only if admin)
            const users = await callApi('/users');
            setDashboardData(prev => ({ ...prev, totalUsers: users.length }));
          }

          // Simple recent inspections (taking first few from the fetched list)
          setDashboardData(prev => ({ ...prev, recentInspections: inspections.slice(0, 5) }));

        } catch (err: any) {
          console.error("Failed to fetch dashboard data:", err);
          setError(err.message || "Failed to load dashboard data.");
        } finally {
          setLoading(false);
        }
      }
    };

    fetchDashboardData();
  }, [isAuthenticated, user]);

  if (!isAuthenticated) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <MainLayout>
      <Typography variant="h4" gutterBottom component="h1">
        Dashboard
      </Typography>
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <CircularProgress />
        </Box>
      ) : error ? (
        <Alert severity="error">{error}</Alert>
      ) : user?.role === 'auditor' ? (
        <Alert severity="info" sx={{ mt: 4 }}>
            Welcome Auditor! Please use the 'Audit Checklist' in the navigation to perform your audits.
        </Alert>
      ) : (
        <Grid container spacing={3}>
          {/* Total Inspections Card */}
          <Grid item xs={12} sm={6} md={4}>
            <Card elevation={3}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <ListIcon color="primary" sx={{ fontSize: 40, mr: 2 }} />
                  <Typography variant="h5" component="div">
                    {dashboardData.totalInspections}
                  </Typography>
                </Box>
                <Typography variant="body1" color="text.secondary">
                  Total Inspections
                </Typography>
                <Button size="small" sx={{ mt: 2 }} onClick={() => router.push('/inspections')}>View All</Button>
              </CardContent>
            </Card>
          </Grid>

          {/* Total Stations Card (Admin Only) */}
          {user?.role === 'admin' && (
            <Grid item xs={12} sm={6} md={4}>
              <Card elevation={3}>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <StoreIcon color="secondary" sx={{ fontSize: 40, mr: 2 }} />
                    <Typography variant="h5" component="div">
                      {dashboardData.totalStations}
                    </Typography>
                  </Box>
                  <Typography variant="body1" color="text.secondary">
                    Total Stations
                  </Typography>
                  <Button size="small" sx={{ mt: 2 }} onClick={() => router.push('/stations')}>Manage Stations</Button>
                </CardContent>
              </Card>
            </Grid>
          )}

          {/* Total Users Card (Admin Only) */}
          {user?.role === 'admin' && (
            <Grid item xs={12} sm={6} md={4}>
              <Card elevation={3}>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <PeopleIcon color="action" sx={{ fontSize: 40, mr: 2 }} />
                    <Typography variant="h5" component="div">
                      {dashboardData.totalUsers}
                    </Typography>
                  </Box>
                  <Typography variant="body1" color="text.secondary">
                    Total Users
                  </Typography>
                  <Button size="small" sx={{ mt: 2 }} onClick={() => router.push('/users')}>Manage Users</Button>
                </CardContent>
              </Card>
            </Grid>
          )}

          {/* Recent Inspections */}
          <Grid item xs={12}>
            <Card elevation={3}>
              <CardContent>
                <Typography variant="h5" gutterBottom>
                  Recent Inspections
                </Typography>
                {dashboardData.recentInspections.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    No recent inspections to display.
                  </Typography>
                ) : (
                  <List sx={{ width: '100%', bgcolor: 'background.paper' }}>
                    {dashboardData.recentInspections.map((inspection, index) => (
                      <React.Fragment key={inspection.id}>
                        <ListItem alignItems="flex-start" secondaryAction={
                          <Button size="small" onClick={() => router.push(`/inspections?view=${inspection.id}`)}>View</Button>
                        }>
                          <ListItemText
                            primary={`${inspection.type.charAt(0).toUpperCase() + inspection.type.slice(1)} Inspection`}
                            secondary={
                              <React.Fragment>
                                <Typography
                                  sx={{ display: 'inline' }}
                                  component="span"
                                  variant="body2"
                                  color="text.primary"
                                >
                                  {new Date(inspection.inspection_date).toLocaleDateString()}
                                </Typography>
                                {" — " + (inspection.station_name || "N/A")}
                              </React.Fragment>
                            }
                          />
                        </ListItem>
                        {index < dashboardData.recentInspections.length - 1 && <Divider component="li" />}
                      </React.Fragment>
                    ))}
                  </List>
                )}
                <Button size="small" startIcon={<AddIcon />} sx={{ mt: 2 }} onClick={() => router.push('/inspections')}>Add New Inspection</Button>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}
    </MainLayout>
  );
}