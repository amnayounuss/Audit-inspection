'use client';

import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
    AppBar, Toolbar, Typography, Button, Box, IconButton, Drawer, List, ListItem, ListItemButton, ListItemIcon, ListItemText, Divider
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ChecklistIcon from '@mui/icons-material/Checklist';
import PeopleIcon from '@mui/icons-material/People';
import StoreIcon from '@mui/icons-material/Store';
import LogoutIcon from '@mui/icons-material/Logout';
import AddAlertIcon from '@mui/icons-material/AddAlert';
import { useRouter } from 'next/navigation';
import { useHeader } from '../context/HeaderContext'; // Import useHeader
import { useOnlineStatus } from '../lib/useOnlineStatus';

import PlaylistAddCheckIcon from '@mui/icons-material/PlaylistAddCheck';
import CategoryIcon from '@mui/icons-material/Category';
import EventIcon from '@mui/icons-material/Event';
import AssignmentIcon from '@mui/icons-material/Assignment';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import { Container } from '@mui/system';

interface MainLayoutProps {
  children: React.ReactNode;
}

const drawerWidth = 240;

const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const { headerState } = useHeader(); // Consume HeaderContext
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isOnline = useOnlineStatus();

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const navigateTo = (path: string) => {
    router.push(path);
    if (mobileOpen) handleDrawerToggle(); // Close mobile drawer on navigation
  };

  const allNavItems = [
    { label: 'Dashboard', path: '/', icon: <DashboardIcon /> },
    { label: 'Calendar', path: '/calendar', icon: <CalendarMonthIcon /> },
    { label: 'My Roster', path: '/roster', icon: <AssignmentIcon />, roles: ['auditor', 'supervisor'] },
    { label: 'Inspections', path: '/inspections', icon: <ChecklistIcon />, roles: ['admin', 'supervisor', 'manager'] },
    { label: 'Audit Checklist', path: '/audit', icon: <PlaylistAddCheckIcon />, roles: ['auditor'] },
    { label: 'Incidents', path: '/incidents', icon: <AddAlertIcon /> },
    { label: 'Users', path: '/users', icon: <PeopleIcon />, roles: ['admin', 'manager'] },
    { label: 'Stations', path: '/stations', icon: <StoreIcon />, roles: ['admin', 'manager'] },
    { label: 'Manage Audit/Inspection Categories', path: '/admin/manage-categories', icon: <CategoryIcon />, roles: ['admin', 'manager'] },
    { label: 'Schedule Audits', path: '/admin/schedule-audit', icon: <EventIcon />, roles: ['admin', 'manager'] },
  ];

  const drawer = (
    <Box sx={{ textAlign: 'center' }}>
      <Typography variant="h6" sx={{ my: 2 }}>
        Inspection App
      </Typography>
      <Divider />
      <List>
        {allNavItems.filter(item => !item.roles || (user && item.roles.includes(user.role))).map((item) => (
            <ListItem key={item.label} disablePadding>
              <ListItemButton onClick={() => navigateTo(item.path)}>
                <ListItemIcon>{item.icon}</ListItemIcon>
                <ListItemText primary={item.label} />
              </ListItemButton>
            </ListItem>
        ))}
        <ListItem disablePadding>
          <ListItemButton onClick={logout}>
            <ListItemIcon><LogoutIcon /></ListItemIcon>
            <ListItemText primary="Logout" />
          </ListItemButton>
        </ListItem>
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar position="fixed" sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}>
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { sm: 'none' } }} // Show on mobile
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
            Inspection Management
          </Typography>

          {/* New Header Elements */}
          <Box sx={{ display: 'flex', alignItems: 'center', ml: 2, mr: 2 }}>
            <Box sx={{ mr: 2 }}>
              <Typography variant="subtitle2">Station: {headerState.stationName}</Typography>
              <Typography variant="subtitle2">Code: {headerState.stationCode}</Typography>
            </Box>
            <Box sx={{ mr: 2 }}>
              <Typography variant="subtitle2">Audit Date: {headerState.auditDate}</Typography>
              <Typography variant="subtitle2">Auditor: {headerState.auditorName}</Typography>
            </Box>
            <Box>
              <Typography variant="subtitle2" color={headerState.syncStatus === 'Online' ? 'success.main' : 'error.main'}>
                Sync Status: {headerState.syncStatus}
              </Typography>
            </Box>
          </Box>

          {user && (
            <Typography variant="subtitle1" sx={{ ml: 2, display: { xs: 'none', sm: 'block' } }}>
              Logged in as: {user.email} ({user.role})
            </Typography>
          )}
        </Toolbar>
      </AppBar>

      <Box
        component="nav"
        sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}
        aria-label="mailbox folders"
      >
        {/* Mobile Drawer */}
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true, // Better open performance on mobile.
          }}
          sx={{
            display: { xs: 'block', sm: 'none' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
          }}
        >
          {drawer}
        </Drawer>
        {/* Desktop Drawer (Persistent) */}
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', sm: 'block' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: { sm: `calc(100% - ${drawerWidth}px)` }, // Adjust main content width
          mt: ['48px', '56px', '64px'], // AppBar height offset for content
        }}
      >
        {!isOnline && (
            <Box sx={{ p: 1, backgroundColor: 'error.main', color: 'white', textAlign: 'center' }}>
                <Typography variant="body2">You are currently offline. Changes will be saved locally and synced when you reconnect.</Typography>
            </Box>
        )}
        {children}
      </Box>
    </Box>
  );
};

export default MainLayout;