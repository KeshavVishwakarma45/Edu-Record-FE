import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Paper,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';

import { useAuth } from '@/hooks/useAuth';
import { useNotify } from '@/hooks/useNotify';
import { tcsApi } from '../../api/tcs';
import { PERMISSIONS } from '../../constants/permissions';

const setupTabs = [
  'Institute',
  'Universities',
  'Courses',
  'Clearance departments',
  'TC number series',
  'Users',
];

const cardSx = {
  border: '1px solid #e7e9ef',
  borderRadius: 3,
  boxShadow: 'none',
  bgcolor: '#fff',
};

function EmptyTab({ title }) {
  return (
    <Paper sx={{ ...cardSx, p: 3 }}>
      <Typography fontWeight={800}>{title}</Typography>
      <Alert severity="info" sx={{ mt: 2 }}>
        This section is not implemented in the current Setup page. Its API and permission flow need
        to be integrated before it can be used.
      </Alert>
    </Paper>
  );
}

function SeriesDialog({ open, row, saving, onClose, onSave }) {
  const [kind, setKind] = useState(row?.kind || 'ref');

  const [courseShortCode, setCourseShortCode] = useState(row?.courseShortCode || '');

  const [nextNumber, setNextNumber] = useState(String(row?.nextNumber ?? ''));

  const validNumber =
    /^\d+$/.test(nextNumber.trim()) &&
    Number.isSafeInteger(Number(nextNumber)) &&
    Number(nextNumber) >= 1;

  const handleSubmit = () => {
    if (!validNumber) return;

    onSave({
      kind,
      ...(kind === 'ref' ? { courseShortCode: courseShortCode.trim() } : {}),
      year: null,
      nextNumber: Number(nextNumber),
    });
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="xs">
      <DialogTitle>{row ? 'Edit TC Number Series' : 'Add TC Number Series'}</DialogTitle>

      <DialogContent sx={{ display: 'grid', gap: 2, pt: '12px !important' }}>
        {!row && (
          <TextField
            select
            fullWidth
            label="Series type"
            value={kind}
            onChange={(event) => setKind(event.target.value)}
          >
            <MenuItem value="ref">Course Reference</MenuItem>
            <MenuItem value="serial">Book Serial</MenuItem>
          </TextField>
        )}

        {row && (
          <Typography variant="body2" color="text.secondary">
            {row.kind === 'serial' ? 'Book Serial' : `Reference – ${row.courseShortCode || ''}`}
          </Typography>
        )}

        {!row && kind === 'ref' && (
          <TextField
            fullWidth
            label="Course Short Code"
            value={courseShortCode}
            onChange={(event) => setCourseShortCode(event.target.value)}
            helperText="Enter the exact short code configured for this institute."
          />
        )}

        <TextField
          fullWidth
          label="Next unused number"
          type="number"
          value={nextNumber}
          onChange={(event) => setNextNumber(event.target.value)}
          slotProps={{ htmlInput: { min: 1, step: 1 } }}
          helperText="Enter the next number from the physical TC register."
        />

        <Alert severity="info">
          This series uses continuous numbering. Yearly restart is not configurable through the
          current backend API.
        </Alert>
      </DialogContent>

      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={saving || !validNumber || (!row && kind === 'ref' && !courseShortCode.trim())}
        >
          {saving ? 'Saving...' : row ? 'Save Changes' : 'Create Series'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function TCNumberSeriesTab() {
  const { selectedInstitute, can, allInstitutes, isSuperAdmin } = useAuth();

  const notify = useNotify();

  const instituteId = selectedInstitute?.id || selectedInstitute?._id;

  const canManage = can(PERMISSIONS.SETUP_MANAGE) && !isSuperAdmin;

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRow, setEditingRow] = useState(null);

  const loadSeries = useCallback(async () => {
    if (!instituteId || allInstitutes) {
      setRows([]);
      setError('');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const result = await tcsApi.listSeries(instituteId);
      setRows(Array.isArray(result) ? result : []);
    } catch (err) {
      setError(err?.message || 'Unable to load TC number series.');
    } finally {
      setLoading(false);
    }
  }, [instituteId, allInstitutes]);

  useEffect(() => {
    let active = true;

    Promise.resolve().then(() => {
      if (active) {
        void loadSeries();
      }
    });

    return () => {
      active = false;
    };
  }, [loadSeries]);

  const openCreate = () => {
    setEditingRow(null);
    setDialogOpen(true);
  };

  const openEdit = (row) => {
    setEditingRow(row);
    setDialogOpen(true);
  };

  const closeDialog = () => {
    if (saving) return;
    setDialogOpen(false);
    setEditingRow(null);
  };

  const handleSave = async (payload) => {
    if (!instituteId) {
      notify.error('Please select one institute first.');
      return;
    }

    setSaving(true);

    try {
      if (editingRow) {
        const seriesId = editingRow._id || editingRow.id;

        if (!seriesId) {
          throw new Error('Series ID is missing. Refresh and try again.');
        }

        await tcsApi.updateSeries(seriesId, { nextNumber: payload.nextNumber }, instituteId);

        notify.success('TC number series updated successfully.');
      } else {
        await tcsApi.createSeries(payload, instituteId);
        notify.success('TC number series created successfully.');
      }

      setDialogOpen(false);
      setEditingRow(null);
      await loadSeries();
    } catch (err) {
      notify.error(err);
    } finally {
      setSaving(false);
    }
  };

  if (allInstitutes || !instituteId) {
    return (
      <Alert severity="info">
        Select one institute from the institute switcher to view or manage its TC number series.
      </Alert>
    );
  }

  return (
    <Box>
      <Alert severity="info" sx={{ mb: 2 }}>
        The next number must match the next unused number in the physical TC register. Reference
        numbers and Book Serial numbers are separate. Yearly restart is not configurable through the
        current backend API.
      </Alert>

      {!canManage && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          You are viewing this page in read-only mode. To create or edit a TC number series, use an
          authorized Institute Admin account with SETUP_MANAGE permission. Super Admin series
          modification is restricted by the backend.
        </Alert>
      )}

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={loadSeries} disabled={loading}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      <Paper sx={{ ...cardSx, overflow: 'hidden' }}>
        <Box
          sx={{
            p: 2,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 2,
            flexWrap: 'wrap',
          }}
        >
          <Box>
            <Typography fontWeight={800}>TC Number Series</Typography>
            <Typography variant="caption" color="text.secondary">
              {selectedInstitute?.name || 'Selected Institute'}
            </Typography>
          </Box>

          <Box display="flex" gap={1}>
            <Button size="small" variant="outlined" onClick={loadSeries} disabled={loading}>
              Refresh
            </Button>

            {canManage && (
              <Button size="small" variant="contained" onClick={openCreate}>
                + Add Series
              </Button>
            )}
          </Box>
        </Box>

        {loading ? (
          <Box display="flex" justifyContent="center" py={5}>
            <CircularProgress size={28} />
          </Box>
        ) : rows.length === 0 ? (
          <Box sx={{ px: 3, py: 5, textAlign: 'center' }}>
            <Typography fontWeight={700}>No TC number series configured</Typography>
            <Typography color="text.secondary" variant="body2" sx={{ mt: 1 }}>
              Configure a Reference series and a Book Serial series before approving TCs for this
              institute.
            </Typography>
          </Box>
        ) : (
          <Box sx={{ overflowX: 'auto' }}>
            <Table size="small" sx={{ minWidth: 620 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Series Type</TableCell>
                  <TableCell>Course Short Code</TableCell>
                  <TableCell>Year</TableCell>
                  <TableCell>Next Number</TableCell>
                  {canManage && <TableCell align="right">Action</TableCell>}
                </TableRow>
              </TableHead>

              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row._id || row.id}>
                    <TableCell>
                      <Typography fontWeight={700} variant="body2">
                        {row.kind === 'serial' ? 'Book Serial' : 'Reference'}
                      </Typography>
                    </TableCell>

                    <TableCell>{row.courseShortCode || '—'}</TableCell>
                    <TableCell>{row.year ?? 'Continuous'}</TableCell>
                    <TableCell>
                      <Typography fontWeight={800}>{row.nextNumber}</Typography>
                    </TableCell>

                    {canManage && (
                      <TableCell align="right">
                        <Button size="small" variant="outlined" onClick={() => openEdit(row)}>
                          Edit
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        )}
      </Paper>

      <SeriesDialog
        key={`${dialogOpen}-${editingRow?._id || editingRow?.id || 'new'}`}
        open={dialogOpen}
        row={editingRow}
        saving={saving}
        onClose={closeDialog}
        onSave={handleSave}
      />
    </Box>
  );
}

export default function SetupPage() {
  const [activeTab, setActiveTab] = useState(4);

  return (
    <Box
      sx={{
        minHeight: '100%',
        bgcolor: '#fffaf5',
        px: { xs: 2, sm: 2.5, lg: 3.5 },
        pt: { xs: 2.5, md: 3.2 },
        pb: 4,
      }}
    >
      <Box sx={{ maxWidth: 1440, mx: 'auto' }}>
        <Typography
          sx={{
            fontSize: { xs: 24, md: 27 },
            lineHeight: 1.2,
            fontWeight: 850,
            letterSpacing: '-0.6px',
            color: '#111629',
          }}
        >
          Setup
        </Typography>

        <Typography
          sx={{
            mt: 0.55,
            mb: 2.1,
            fontSize: 13,
            color: '#687083',
            fontWeight: 500,
          }}
        >
          SSISM settings, managed by the SSISM Institute Admin. They do not affect SSEC.
        </Typography>

        <Box sx={{ borderBottom: '1px solid #e5e7ed', mb: 2.2 }}>
          <Tabs
            value={activeTab}
            onChange={(_, value) => setActiveTab(value)}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
            sx={{
              minHeight: 44,
              '& .MuiTab-root': {
                minHeight: 44,
                minWidth: 'auto',
                px: { xs: 1.5, md: 2 },
                textTransform: 'none',
                fontSize: 13,
                fontWeight: 700,
              },
              '& .Mui-selected': {
                color: '#3267df !important',
              },
              '& .MuiTabs-indicator': {
                height: 2,
                bgcolor: '#3267df',
              },
            }}
          >
            {setupTabs.map((label, index) => (
              <Tab key={label} label={label} value={index} />
            ))}
          </Tabs>
        </Box>

        {activeTab === 4 ? <TCNumberSeriesTab /> : <EmptyTab title={setupTabs[activeTab]} />}
      </Box>
    </Box>
  );
}
