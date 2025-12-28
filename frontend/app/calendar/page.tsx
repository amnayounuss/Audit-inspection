'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import MainLayout from '../../components/MainLayout';
import { Container, Typography, Box, CircularProgress, Alert, Paper, Dialog, DialogTitle, DialogContent, IconButton } from '@mui/material';
import { Calendar, dateFnsLocalizer, Views } from 'react-big-calendar';
import format from 'date-fns/format';
import parse from 'date-fns/parse';
import startOfWeek from 'date-fns/startOfWeek';
import getDay from 'date-fns/getDay';
import enUS from 'date-fns/locale/en-US';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { callApi } from '../../lib/api';
import { useRouter } from 'next/navigation';
import CloseIcon from '@mui/icons-material/Close';

const locales = {
  'en-US': enUS,
};

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

interface ScheduledAudit {
    id: string;
    audit_date: string;
    station_name: string;
    assigned_to_email: string;
    category_name: string;
    status: 'scheduled' | 'report_submitted' | 'closed';
}

interface CalendarEvent {
    title: string;
    start: Date;
    end: Date;
    allDay: boolean;
    resource: ScheduledAudit;
}

const CalendarPage = () => {
    const { user } = useAuth();
    const router = useRouter();
    const [events, setEvents] = useState<CalendarEvent[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    // State for calendar view and date
    const [date, setDate] = useState(new Date());
    const [view, setView] = useState(Views.MONTH);

    const fetchScheduledAudits = useCallback(async () => {
        setLoading(true);
        try {
            const data: ScheduledAudit[] = await callApi('/scheduled-audits');
            const formattedEvents: CalendarEvent[] = data.map(audit => ({
                title: `${audit.category_name} at ${audit.station_name}`,
                start: new Date(audit.audit_date),
                end: new Date(audit.audit_date),
                allDay: true,
                resource: audit,
            }));
            setEvents(formattedEvents);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch scheduled audits.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (user) {
            fetchScheduledAudits();
        }
    }, [user, fetchScheduledAudits]);

    const handleSelectEvent = (event: CalendarEvent) => {
        setSelectedEvent(event);
        setIsModalOpen(true);
    };

    const handleSelectSlot = () => {
        // Navigate to schedule audit page when an empty slot is clicked
        if (user?.role === 'admin') {
            router.push('/admin/schedule-audit');
        }
    };

    const eventStyleGetter = (event: CalendarEvent) => {
        const status = event.resource.status;
        let backgroundColor = '#888'; // Default
        if (status === 'scheduled') backgroundColor = '#f59e0b'; // amber-500
        if (status === 'report_submitted') backgroundColor = '#3b82f6'; // blue-500
        if (status === 'closed') backgroundColor = '#22c55e'; // green-500
        
        const style = {
            backgroundColor,
            borderRadius: '5px',
            opacity: 0.8,
            color: 'white',
            border: '0px',
            display: 'block'
        };
        return { style };
    };

    return (
        <MainLayout>
            <Container maxWidth={false} sx={{ mt: 4 }}>
                <Paper sx={{ p: 3, height: '85vh' }}>
                    <Typography variant="h4" gutterBottom>Audit Calendar</Typography>
                    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                    {loading ? <CircularProgress /> : (
                        <Calendar
                            localizer={localizer}
                            events={events}
                            startAccessor="start"
                            endAccessor="end"
                            style={{ height: '100%' }}
                            onSelectEvent={handleSelectEvent}
                            onSelectSlot={handleSelectSlot}
                            selectable
                            eventPropGetter={eventStyleGetter}
                            views={[Views.MONTH, Views.WEEK, Views.DAY]}
                            view={view}
                            date={date}
                            onNavigate={setDate}
                            onView={setView}
                        />
                    )}
                </Paper>

                <Dialog open={isModalOpen} onClose={() => setIsModalOpen(false)}>
                    <DialogTitle>
                        Audit Details
                        <IconButton aria-label="close" onClick={() => setIsModalOpen(false)} sx={{ position: 'absolute', right: 8, top: 8 }}><CloseIcon /></IconButton>
                    </DialogTitle>
                    <DialogContent dividers>
                        {selectedEvent && (
                            <Box>
                                <Typography variant="h6">{selectedEvent.title}</Typography>
                                <Typography><strong>Status:</strong> {selectedEvent.resource.status}</Typography>
                                <Typography><strong>Date:</strong> {selectedEvent.start.toLocaleDateString()}</Typography>
                                <Typography><strong>Assigned To:</strong> {selectedEvent.resource.assigned_to_email}</Typography>
                            </Box>
                        )}
                    </DialogContent>
                </Dialog>
            </Container>
        </MainLayout>
    );
};

export default CalendarPage;
