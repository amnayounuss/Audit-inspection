'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../../context/AuthContext';
import MainLayout from '../../../components/MainLayout';
import {
    Container, Typography, Box, Button, CircularProgress, Alert, Paper, List, ListItem, ListItemText,
    TextField, Dialog, DialogTitle, DialogContent, DialogActions, IconButton
} from '@mui/material';
import { callApi } from '../../../lib/api';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';

interface InspectionChecklistCategory {
    id: string;
    name: string;
    checklist_items: { id: string; label: string }[];
}

const InspectionChecklistCategoryManagementPage = () => {
    const { user } = useAuth();
    const [categories, setCategories] = useState<InspectionChecklistCategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Dialog and Form State
    const [dialogOpen, setDialogOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [currentCategory, setCurrentCategory] = useState<InspectionChecklistCategory | null>(null);
    const [categoryName, setCategoryName] = useState('');
    const [itemsText, setItemsText] = useState(''); // Simple text area for items

    const fetchCategories = useCallback(async () => {
        setLoading(true);
        try {
            const data = await callApi('/inspection-checklist-categories');
            setCategories(data);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch inspection checklist categories.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (user?.role === 'admin') {
            fetchCategories();
        }
    }, [user, fetchCategories]);

    const openDialog = (category?: InspectionChecklistCategory) => {
        if (category) {
            setIsEditing(true);
            setCurrentCategory(category);
            setCategoryName(category.name);
            setItemsText(category.checklist_items.map(item => item.label).join('\n'));
        } else {
            setIsEditing(false);
            setCurrentCategory(null);
            setCategoryName('');
            setItemsText('');
        }
        setDialogOpen(true);
    };

    const closeDialog = () => {
        setDialogOpen(false);
    };

    const handleSubmit = async () => {
        setError(null);
        const checklistItems = itemsText.split('\n').filter(label => label.trim() !== '').map((label, index) => ({
            id: `item-${index + 1}`,
            label: label.trim(),
        }));

        const payload = {
            name: categoryName,
            checklist_items: checklistItems,
        };

        try {
            if (isEditing && currentCategory) {
                await callApi(`/inspection-checklist-categories/${currentCategory.id}`, 'PUT', payload);
            } else {
                await callApi('/inspection-checklist-categories', 'POST', payload);
            }
            fetchCategories();
            closeDialog();
        } catch (err: any) {
            setError(err.message || 'Failed to save category.');
        }
    };

    const handleDelete = async (id: string) => {
        if (window.confirm('Are you sure you want to delete this category?')) {
            try {
                await callApi(`/inspection-checklist-categories/${id}`, 'DELETE');
                fetchCategories();
            } catch (err: any) {
                setError(err.message || 'Failed to delete category.');
            }
        }
    };

    if (user?.role !== 'admin') {
        return (
            <MainLayout>
                <Container><Alert severity="error">Access Denied.</Alert></Container>
            </MainLayout>
        );
    }

    return (
        <MainLayout>
            <Container maxWidth="md" sx={{ mt: 4 }}>
                <Paper sx={{ p: 3 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                        <Typography variant="h4">Manage Inspection Checklist Categories</Typography>
                        <Button variant="contained" startIcon={<AddIcon />} onClick={() => openDialog()}>
                            Add Category
                        </Button>
                    </Box>

                    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

                    {loading ? <CircularProgress /> : (
                        <List>
                            {categories.map(cat => (
                                <ListItem
                                    key={cat.id}
                                    secondaryAction={
                                        <>
                                            <IconButton edge="end" aria-label="edit" onClick={() => openDialog(cat)}>
                                                <EditIcon />
                                            </IconButton>
                                            <IconButton edge="end" aria-label="delete" onClick={() => handleDelete(cat.id)}>
                                                <DeleteIcon />
                                            </IconButton>
                                        </>
                                    }
                                >
                                    <ListItemText primary={cat.name} secondary={`${cat.checklist_items.length} items`} />
                                </ListItem>
                            ))}
                        </List>
                    )}
                </Paper>
            </Container>

            <Dialog open={dialogOpen} onClose={closeDialog} fullWidth>
                <DialogTitle>{isEditing ? 'Edit' : 'Add'} Inspection Checklist Category</DialogTitle>
                <DialogContent>
                    <TextField
                        autoFocus
                        margin="dense"
                        label="Category Name"
                        fullWidth
                        value={categoryName}
                        onChange={e => setCategoryName(e.target.value)}
                    />
                    <TextField
                        margin="dense"
                        label="Checklist Items (one per line)"
                        fullWidth
                        multiline
                        rows={6}
                        value={itemsText}
                        onChange={e => setItemsText(e.target.value)}
                        helperText="Enter one checklist item per line."
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={closeDialog}>Cancel</Button>
                    <Button onClick={handleSubmit} variant="contained">Save</Button>
                </DialogActions>
            </Dialog>
        </MainLayout>
    );
};

export default InspectionChecklistCategoryManagementPage;
