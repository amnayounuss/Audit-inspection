'use client';

import React from 'react';
import { List, ListItem, ListItemButton, ListItemText, Paper, Typography } from '@mui/material';

interface JumpToSectionSidebarProps {
    categories: { id: string; name: string }[];
    onSectionClick: (sectionId: string) => void;
}

const JumpToSectionSidebar: React.FC<JumpToSectionSidebarProps> = ({ categories, onSectionClick }) => {
    return (
        <Paper elevation={3} sx={{ position: 'fixed', top: '150px', left: '20px', width: '200px', p: 1 }}>
            <Typography variant="h6" sx={{ p: 1 }}>Sections</Typography>
            <List dense>
                {categories.map(category => (
                    <ListItem key={category.id} disablePadding>
                        <ListItemButton onClick={() => onSectionClick(category.id)}>
                            <ListItemText primary={category.name} />
                        </ListItemButton>
                    </ListItem>
                ))}
            </List>
        </Paper>
    );
};

export default JumpToSectionSidebar;
