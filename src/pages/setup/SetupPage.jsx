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
  backgroundColor: '#fff',
};

function SeriesEditDialog({ row, onClose, onSave, saving }) {
  const [nextNumber, setNextNumber] = useState(String(row?.nextNumber ?? ''));

  const valid =
    /^\d+$/.test(nextNumber.trim()) &&
    Number.isSafeInteger(Number(nextNumber)) &&
    Number(nextNumber) >= 1;

  return (
    <Dialog open={Boolean(row)} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Edit TC Number Series</DialogTitle>

      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {row?.kind === 'serial' ? 'Book Serial' : `Reference: ${row?.courseShortCode}`}
        </Typography>

        <TextField
          fullWidth
          label="Next number"
          type="number"
          value={nextNumber}
          onChange={(event) => setNextNumber(event.target.value)}
          slotProps={{
            htmlInput: {
              min: 1,
              step: 1,
            },
          }}
        />
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>

        <Button
          variant="contained"
          disabled={!valid || saving}
          onClick={() =>
            onSave({
              ...row,
              nextNumber: Number(nextNumber),
            })
          }
        >
          {saving ? 'Saving…' : 'Save'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function TCNumberSeriesTab() {
  const { selectedInstitute, can, allInstitutes, isSuperAdmin } = useAuth();
  const notify = useNotify();

  const instituteId = selectedInstitute?.id || selectedInstitute?._id;

  const [rows, setRows] = useState([]);
  const [editingRow, setEditingRow] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newSeries, setNewSeries] = useState({
    kind: 'ref',
    courseShortCode: '',
    year: String(new Date().getFullYear()),
    nextNumber: '1',
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // TC operations are read-only for Super Admin; institute admins manage setup.
  const canManage = can(PERMISSIONS.SETUP_MANAGE) && !isSuperAdmin;

  const loadSeries = useCallback(async () => {
    if (!instituteId || allInstitutes) {
      setRows([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const data = await tcsApi.listSeries(instituteId);
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err?.message || 'Unable to load TC number series.');
    } finally {
      setLoading(false);
    }
  }, [allInstitutes, instituteId]);

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      loadSeries();
    }, 0);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [loadSeries]);

  const handleCreate = async () => {
    const nextNumber = Number(newSeries.nextNumber);
    const year = newSeries.year.trim() === '' ? null : Number(newSeries.year);

    if (!Number.isSafeInteger(nextNumber) || nextNumber < 1) {
      notify.error('Next number must be a positive whole number.');
      return;
    }

    if (year !== null && !Number.isInteger(year)) {
      notify.error('Year must be a whole number or left blank.');
      return;
    }

    if (newSeries.kind === 'ref' && !newSeries.courseShortCode.trim()) {
      notify.error('Course short code is required for a reference series.');
      return;
    }

    setSaving(true);
    try {
      await tcsApi.createSeries(
        {
          kind: newSeries.kind,
          ...(newSeries.kind === 'ref'
            ? { courseShortCode: newSeries.courseShortCode.trim() }
            : {}),
          year,
          nextNumber,
        },
        instituteId,
      );
      notify.success('TC number series created.');
      setCreateOpen(false);
      setNewSeries({
        kind: 'ref',
        courseShortCode: '',
        year: String(new Date().getFullYear()),
        nextNumber: '1',
      });
      await loadSeries();
    } catch (err) {
      notify.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (row) => {
    if (!row?._id) {
      notify.error('Series ID is missing. Reload the page and try again.');
      return;
    }

    setSaving(true);

    try {
      await tcsApi.updateSeries(row._id, { nextNumber: row.nextNumber }, instituteId);

      notify.success('TC number series updated.');
      setEditingRow(null);
      await loadSeries();
    } catch (err) {
      notify.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box>
      <Alert severity="info" sx={{ mb: 2 }}>
        Next number should match the next unused number in the physical TC register. Yearly restart
        is not configurable through the current backend API.
      </Alert>

      {allInstitutes && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Select one institute from the institute switcher to view or manage its TC number series.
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
          <Typography fontWeight={800}>TC Number Series</Typography>

          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button size="small" onClick={loadSeries} disabled={loading || allInstitutes}>
              Refresh
            </Button>
            {canManage && (
              <Button
                size="small"
                variant="contained"
                onClick={() => setCreateOpen(true)}
                disabled={allInstitutes || saving}
              >
                Add series
              </Button>
            )}
          </Box>
        </Box>

        {allInstitutes ? null : loading ? (
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'center',
              py: 5,
            }}
          >
            <CircularProgress size={28} />
          </Box>
        ) : rows.length === 0 ? (
          <Typography color="text.secondary" textAlign="center" sx={{ py: 5 }}>
            No TC number series configured for this institute.
          </Typography>
        ) : (
          <Box sx={{ overflowX: 'auto' }}>
            <Table size="small" sx={{ minWidth: 600 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Series</TableCell>
                  <TableCell>Course Code</TableCell>
                  <TableCell>Year</TableCell>
                  <TableCell>Next Number</TableCell>
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row._id}>
                    <TableCell>{row.kind === 'serial' ? 'Book Serial' : 'Reference'}</TableCell>

                    <TableCell>{row.courseShortCode || 'All courses'}</TableCell>

                    <TableCell>{row.year ?? 'No yearly setting'}</TableCell>

                    <TableCell>{row.nextNumber}</TableCell>

                    <TableCell align="right">
                      <Button
                        size="small"
                        variant="outlined"
                        disabled={!canManage || saving}
                        onClick={() => setEditingRow(row)}
                      >
                        Edit
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        )}
      </Paper>

      <Dialog
        open={createOpen}
        onClose={() => !saving && setCreateOpen(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Add TC Number Series</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, pt: '12px !important' }}>
          <TextField
            select
            label="Series type"
            value={newSeries.kind}
            onChange={(event) =>
              setNewSeries((current) => ({ ...current, kind: event.target.value }))
            }
            fullWidth
          >
            <MenuItem value="ref">Course reference</MenuItem>
            <MenuItem value="serial">Book serial</MenuItem>
          </TextField>
          {newSeries.kind === 'ref' && (
            <TextField
              label="Course short code"
              value={newSeries.courseShortCode}
              onChange={(event) =>
                setNewSeries((current) => ({ ...current, courseShortCode: event.target.value }))
              }
              helperText="Must exactly match an existing course short code in this institute."
              fullWidth
            />
          )}
          <TextField
            label="Year (optional)"
            type="number"
            value={newSeries.year}
            onChange={(event) =>
              setNewSeries((current) => ({ ...current, year: event.target.value }))
            }
            fullWidth
          />
          <TextField
            label="Next number"
            type="number"
            value={newSeries.nextNumber}
            onChange={(event) =>
              setNewSeries((current) => ({ ...current, nextNumber: event.target.value }))
            }
            slotProps={{ htmlInput: { min: 1, step: 1 } }}
            fullWidth
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)} disabled={saving}>
            Cancel
          </Button>
          <Button variant="contained" onClick={handleCreate} disabled={saving}>
            {saving ? 'Saving…' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      <SeriesEditDialog
        key={editingRow?._id || 'closed'}
        row={editingRow}
        saving={saving}
        onClose={() => setEditingRow(null)}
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
                color: '#5f6675',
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

        {activeTab === 4 ? (
          <TCNumberSeriesTab />
        ) : (
          <Paper
            sx={{
              ...cardSx,
              p: 3,
            }}
          >
            <Typography sx={{ fontWeight: 750, color: '#202538' }}>
              {setupTabs[activeTab]}
            </Typography>

            <Typography sx={{ mt: 0.7, color: '#687083', fontSize: 13 }}>
              This tab is not implemented in the current TC number series screen.
            </Typography>
          </Paper>
        )}
      </Box>
    </Box>
  );
}
