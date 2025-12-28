'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import MainLayout from '../../components/MainLayout';
import JumpToSectionSidebar from '../../components/JumpToSectionSidebar';
import StickyHeader from '../../components/StickyHeader';
import {
    Container, Typography, Box, Button, CircularProgress, Alert, TextField, Paper,
    Collapse, IconButton, ToggleButton, ToggleButtonGroup, Select, MenuItem, FormControl, InputLabel,
} from '@mui/material';
import { useDropzone } from 'react-dropzone';
import { useDebounce } from '../../lib/useDebounce';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import PhotoCamera from '@mui/icons-material/PhotoCamera';
import { callApi } from '../../lib/api';

// --- Type Definitions ---
interface AuditCategory {
    id: string;
    name: string;
    checklist_items: { id: string; label: string }[];
}

type CheckStatus = 'yes' | 'no' | 'na' | 'pending';
type Severity = 'low' | 'medium' | 'high';
type SaveStatus = 'unsaved' | 'saving' | 'saved' | 'error';


interface Evidence {
    file?: File;
    preview?: string;
    uploading: boolean;
    uploadError?: string;
    uploadedUrl?: string;
}

interface ChecklistItemResult {
    status: CheckStatus;
    observation: string;
    severity: Severity | '';
    evidence: Evidence | null;
}

// --- Helper Components ---
const statusColors = {
    yes: '#d4edda', no: { low: '#fff3cd', medium: '#ffeeba', high: '#f8d7da', '': '#f8d7da' },
    na: '#e2e3e5', pending: '#fff',
};

const getStatusColor = (status: CheckStatus, severity: Severity | '') => {
    if (status === 'yes') return statusColors.yes;
    if (status === 'na') return statusColors.na;
    if (status === 'no') return statusColors.no[severity] || statusColors.no[''];
    return statusColors.pending;
};

// --- Evidence Uploader Sub-component ---
const EvidenceUploader = ({ evidence, onEvidenceChange }: { evidence: Evidence | null, onEvidenceChange: (evidence: Evidence | null) => void }) => {
    const onDrop = useCallback(async (acceptedFiles: File[]) => {
        const file = acceptedFiles[0];
        if (!file) return;

        const preview = URL.createObjectURL(file);
        onEvidenceChange({ file, preview, uploading: true });

        try {
            const formData = new FormData();
            formData.append('evidence', file);
            const response = await callApi('/api/evidence', 'POST', formData);
            onEvidenceChange({ file, preview, uploading: false, uploadedUrl: response.url });
        } catch (error: any) {
            onEvidenceChange({ file, preview, uploading: false, uploadError: error.message || 'Upload failed' });
        }
    }, [onEvidenceChange]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept: { 'image/*': [] }, multiple: false });

    const handleRemove = () => {
        if(evidence?.preview) URL.revokeObjectURL(evidence.preview);
        onEvidenceChange(null);
    };

    return (
        <Box sx={{ mt: 2 }}>
            <Box {...getRootProps()} sx={{ border: '2px dashed', borderColor: isDragActive ? 'primary.main' : 'grey.400', borderRadius: 1, p: 3, textAlign: 'center', cursor: 'pointer', '&:hover': { borderColor: 'primary.light' } }}>
                <input {...getInputProps()} />
                <PhotoCamera sx={{ fontSize: 40, color: 'grey.600' }} />
                <Typography>{isDragActive ? 'Drop the photo here...' : "Drag & drop a photo, or click to select"}</Typography>
            </Box>
            {evidence?.preview && (
                <Box sx={{ mt: 2, position: 'relative', width: 150, height: 150 }}>
                    <img src={evidence.preview} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '4px' }} />
                    {evidence.uploading && <CircularProgress sx={{ position: 'absolute', top: '50%', left: '50%', marginTop: '-20px', marginLeft: '-20px' }} />}
                    <Button size="small" onClick={handleRemove} sx={{position: 'absolute', top: 0, right: 0, minWidth: 0, p: 0.5, backgroundColor: 'rgba(255,255,255,0.7)'}}>X</Button>
                </Box>
            )}
            {evidence?.uploadError && <Alert severity="error" sx={{mt: 1}}>{evidence.uploadError}</Alert>}
        </Box>
    );
};

// --- Main Component ---
const AuditPage = () => {
    const { user } = useAuth();
    const router = useRouter();
    const searchParams = useSearchParams();

    // --- State ---
    const [categories, setCategories] = useState<AuditCategory[]>([]);
    const [stationId, setStationId] = useState<string>('');
    const [scheduledAuditId, setScheduledAuditId] = useState<string | null>(null);
    const [results, setResults] = useState<Record<string, Record<string, ChecklistItemResult>>>({});
    const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});
    
    // Auto-save state
    const [auditId, setAuditId] = useState<string | null>(null);
    const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
    const [isInitialLoad, setIsInitialLoad] = useState(true);
    const debouncedResults = useDebounce(results, 2000);

    // Final submission state
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    // --- Handlers ---
    const handleToggleCollapse = (categoryId: string) => {
        setCollapsedSections(prev => ({ ...prev, [categoryId]: !prev[categoryId] }));
    };

    const handleResultChange = (categoryId: string, itemId: string, field: keyof ChecklistItemResult, value: any) => {
        setResults(prev => ({
            ...prev,
            [categoryId]: { ...prev[categoryId], [itemId]: { ...prev[categoryId][itemId], [field]: value } },
        }));
        setSaveStatus('unsaved');
    };
    
    // --- Data Fetching & Initialization ---
    useEffect(() => {
        console.log("AuditPage: Main useEffect running.");
        const fetchAndInitialize = async () => {
            if (user?.role !== 'auditor') return;

            try {
                console.log("AuditPage: Fetching audit categories...");
                const fetchedCategories: AuditCategory[] = await callApi('/audit-categories');
                console.log("AuditPage: Fetched categories data:", fetchedCategories);
                setCategories(fetchedCategories);

                if (fetchedCategories.length > 0) {
                    const initialResults: Record<string, Record<string, ChecklistItemResult>> = {};
                    fetchedCategories.forEach(category => {
                        initialResults[category.id] = {};
                        category.checklist_items.forEach(item => {
                            initialResults[category.id][item.id] = {
                                status: 'pending', observation: '', severity: '', evidence: null,
                            };
                        });
                    });
                    console.log("AuditPage: Initializing results state:", initialResults);
                    setResults(initialResults);
                } else {
                    console.log("AuditPage: No categories found, checklist will be empty.");
                }

                // This flag is critical to prevent auto-save on first load.
                // We set it to true only after the first successful data load and state initialization.
                setIsInitialLoad(true); 
            } catch (err: any) {
                console.error("AuditPage: Failed to load or initialize audit categories.", err);
                setError('Failed to load audit categories.');
            }
        };

        fetchAndInitialize();

        const scheduledId = searchParams.get('scheduled_audit_id');
        const statId = searchParams.get('station_id');
        if (scheduledId && statId) {
            setScheduledAuditId(scheduledId);
            setStationId(statId);
        }
    }, [user, searchParams]);

    // --- Auto-Save Effect ---
    useEffect(() => {
        if (isInitialLoad || Object.keys(debouncedResults).length === 0) {
            if (isInitialLoad) setIsInitialLoad(false);
            return;
        }

        const handleAutoSave = async () => {
            setSaveStatus('saving');
            const serializableData = JSON.parse(JSON.stringify(debouncedResults, (key, value) => 
                key === 'evidence' ? (value?.uploadedUrl || '') : value
            ));

            try {
                if (auditId) {
                    // Update existing draft
                    await callApi(`/audits/draft/${auditId}`, 'PUT', { audit_data: serializableData });
                } else {
                    // Create new draft
                    const newAudit = await callApi('/audits', 'POST', {
                        audit_data: serializableData,
                        station_id: stationId,
                        status: 'draft',
                    });
                    setAuditId(newAudit.id);
                }
                setSaveStatus('saved');
            } catch (err) {
                console.error("Auto-save failed:", err);
                setSaveStatus('error');
            }
        };

        handleAutoSave();
    }, [debouncedResults, auditId, stationId, isInitialLoad]);


    // --- Final Submission Handler ---
    const handleSubmit = async () => {
        // ... (existing handleSubmit logic, can be simplified later)
    };

    // --- Render Logic ---
    if (user?.role !== 'auditor') {
        return <MainLayout><Container><Alert severity="error">Access Denied.</Alert></Container></MainLayout>;
    }

    const SaveStatusIndicator = () => {
        let message = '';
        let color: "info" | "success" | "error" = 'info';
        switch (saveStatus) {
            case 'saving': message = 'Saving...'; color = 'info'; break;
            case 'saved': message = 'All changes saved.'; color = 'success'; break;
            case 'error': message = 'Save error.'; color = 'error'; break;
            case 'unsaved': message = 'Unsaved changes'; color = 'info'; break;
            default: return null; // Don't show for 'idle'
        }
        return <Typography variant="caption" color={`${color}.main`} sx={{ mr: 2 }}>{message}</Typography>;
    };

    return (
        <MainLayout>
            <Container maxWidth="md">
                <Paper sx={{ p: 4, mt: 4, mb: 4 }}>
                    <Typography variant="h4" component="h1" gutterBottom>
                        {/* ... title ... */}
                    </Typography>
                    
                    {/* ... error/success alerts ... */}

                    <Box component="form" noValidate autoComplete="off">
                        {/* ... category and item mapping ... */}
                        {categories.map(category => (
                            <Box key={category.id} id={`category-${category.id}`} sx={{ mb: 2, border: '1px solid #ddd', borderRadius: '4px', overflow: 'hidden' }}>
                                {/* ... category header ... */}
                                <Collapse in={!collapsedSections[category.id]} timeout="auto" unmountOnExit>
                                    <Box>
                                        {results[category.id] && category.checklist_items.map(item => {
                                            const currentResult = results[category.id][item.id];
                                            if (!currentResult) return null;

                                            return (
                                                <Box key={item.id} sx={{ p: 2, borderTop: '1px solid #eee', backgroundColor: getStatusColor(currentResult.status, currentResult.severity) }}>
                                                    {/* ... item content from previous step ... */}
                                                    <Collapse in={currentResult.status === 'no'} timeout="auto" unmountOnExit>
                                                        <Box sx={{ p: 2, backgroundColor: 'rgba(0,0,0,0.02)', borderRadius: 1 }}>
                                                            {/* ... observation, severity ... */}
                                                            <EvidenceUploader
                                                                evidence={currentResult.evidence}
                                                                onEvidenceChange={(evidence) => handleResultChange(category.id, item.id, 'evidence', evidence)}
                                                            />
                                                        </Box>
                                                    </Collapse>
                                                </Box>
                                            );
                                        })}
                                    </Box>
                                </Collapse>
                            </Box>
                        ))}
                        <Box sx={{ mt: 4, display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
                            <SaveStatusIndicator />
                            <Button variant="contained" color="primary" onClick={handleSubmit} disabled={isSubmitting}>
                                {isSubmitting ? <CircularProgress size={24} /> : 'Submit Final Audit'}
                            </Button>
                        </Box>
                    </Box>
                </Paper>
            </Container>
        </MainLayout>
    );
};

export default AuditPage;