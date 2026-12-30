import { useState } from 'react';

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';

const validateAmount = (value) => {
  const normalized = String(value ?? '').trim();

  if (
    normalized === '' ||
    !Number.isFinite(Number(normalized)) ||
    Number(normalized) < 0 ||
    !/^\d+(\.\d{1,2})?$/.test(normalized)
  ) {
    return 'Enter a valid amount (maximum 2 decimal places).';
  }

  return '';
};

const getStatusColor = (status) => {
  if (status === 'CLEAR') return 'success';
  if (status === 'NOT_CLEAR') return 'error';
  return 'warning';
};

export default function AccountsDues({
  items = [],
  onUpdateDues,
  onStatusChange,
  loading = false,
  pendingCount = 0,
  totalCount = 0,
  page = 1,
  pageSize = 10,
  search = '',
  onSearchChange,
  onPageChange,
  onPageSizeChange,
}) {
  const [dues, setDues] = useState({});
  const [validationErrors, setValidationErrors] = useState({});
  const [updatingRows, setUpdatingRows] = useState({});
  const [selectedItem, setSelectedItem] = useState(null);
  const [detailsItem, setDetailsItem] = useState(null);
  const [statusRemark, setStatusRemark] = useState('');
  const [statusError, setStatusError] = useState('');
  const [savingStatusId, setSavingStatusId] = useState(null);
  const [actionError, setActionError] = useState('');

  const handleChange = (id, field, value) => {
    setDues((previous) => ({
      ...previous,
      [id]: {
        ...previous[id],
        [field]: value,
      },
    }));

    if (field === 'amountDue') {
      setValidationErrors((previous) => ({
        ...previous,
        [id]: '',
      }));
    }

    setActionError('');
  };

  const handleUpdate = async (item) => {
    if (!onUpdateDues) return;

    const id = item._id;
    const values = dues[id] || {};

    const amountDue = values.amountDue ?? item.amountDue ?? 0;
    const remark = values.remark ?? item.accountsRemark ?? item.remark ?? '';

    const normalizedAmount = String(amountDue).trim();
    const error = validateAmount(normalizedAmount);

    if (error) {
      setValidationErrors((previous) => ({
        ...previous,
        [id]: error,
      }));
      return;
    }

    setUpdatingRows((previous) => ({
      ...previous,
      [id]: true,
    }));

    setValidationErrors((previous) => ({
      ...previous,
      [id]: '',
    }));

    setActionError('');

    try {
      const trimmedRemark = String(remark ?? '').trim();
      const payload = { amountDue: Number(normalizedAmount), remark: trimmedRemark };
      await onUpdateDues(item, payload);
    } catch (err) {
      setActionError(err?.message || 'Unable to update Accounts details.');
    } finally {
      setUpdatingRows((previous) => ({
        ...previous,
        [id]: false,
      }));
    }
  };

  const handleStatusUpdate = async (item, status, remark = '') => {
    if (!onStatusChange) return;

    const normalizedRemark = String(remark ?? '').trim();

    if (status === 'NOT_CLEAR' && !normalizedRemark) {
      setStatusError('Remark is required.');
      return;
    }

    setSavingStatusId(item._id);
    setStatusError('');
    setActionError('');

    try {
      await onStatusChange(
        item,
        status,
        status === 'NOT_CLEAR' ? normalizedRemark : item.accountsRemark || item.remark || '',
      );

      setSelectedItem(null);
      setStatusRemark('');
    } catch (err) {
      const message = err?.message || 'Unable to update clearance status.';
      if (status === 'NOT_CLEAR') {
        setStatusError(message);
      } else {
        setActionError(message);
      }
    } finally {
      setSavingStatusId(null);
    }
  };

  const openNotClearDialog = (item) => {
    setSelectedItem(item);
    setStatusRemark('');
    setStatusError('');
    setActionError('');
  };

  const closeNotClearDialog = () => {
    if (savingStatusId) return;

    setSelectedItem(null);
    setStatusRemark('');
    setStatusError('');
  };

  return (
    <>
      <Paper
        variant="outlined"
        sx={{
          p: { xs: 2, sm: 2.5, md: 3 },
          borderRadius: 2,
          minWidth: 0,
        }}
      >
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          spacing={1.5}
          sx={{ mb: 3 }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h6" fontWeight={700}>
              Accounts Department Clearance Queue
            </Typography>

            <Typography variant="body2" color="text.secondary">
              Review and update Accounts Department clearance requests.
            </Typography>
          </Box>

          <Chip
            label={`Pending dues: ${pendingCount}`}
            color="warning"
            variant="outlined"
            sx={{ fontWeight: 700 }}
          />
        </Stack>

        {actionError && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setActionError('')}>
            {actionError}
          </Alert>
        )}

        <TextField
          fullWidth
          size="small"
          label="Search students"
          placeholder="Student name, scholar number or roll number"
          value={search}
          onChange={(event) => {
            onSearchChange?.(event.target.value);
            onPageChange?.(1);
          }}
          sx={{ mb: 2, maxWidth: { xs: '100%', sm: 420 } }}
        />

        <TableContainer sx={{ width: '100%', overflowX: 'auto' }}>
          <Table
            size="small"
            sx={{
              minWidth: 1120,
              '& .MuiTableCell-root': {
                px: 1.5,
                py: 1.5,
                verticalAlign: 'middle',
              },
              '& .MuiTableHead-root .MuiTableCell-root': {
                fontWeight: 700,
                whiteSpace: 'nowrap',
              },
            }}
          >
            <TableHead>
              <TableRow>
                <TableCell>Student</TableCell>
                <TableCell>Department</TableCell>
                <TableCell>Clearance Status</TableCell>
                <TableCell>Accounts Status</TableCell>
                <TableCell align="center">Amount Due (₹)</TableCell>
                <TableCell>Accounts Remark</TableCell>
                <TableCell align="center">Actions</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                    <CircularProgress size={28} />
                  </TableCell>
                </TableRow>
              ) : items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                    <Typography color="text.secondary">
                      No Accounts Department records found.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                items.map((item) => {
                  const id = item._id;
                  const isUpdating = Boolean(updatingRows[id]);
                  const isSavingStatus = savingStatusId === id;

                  const amountValue = dues[id]?.amountDue ?? String(item.amountDue ?? 0);

                  const remarkValue = dues[id]?.remark ?? item.accountsRemark ?? item.remark ?? '';

                  const clearanceStatus = item.status || 'PENDING';
                  const accountsStatus = item.accountsStatus || 'PENDING';

                  return (
                    <TableRow key={id} hover>
                      <TableCell sx={{ minWidth: 160 }}>
                        <Typography fontWeight={600}>
                          {item.student?.name || item.studentName || '—'}
                        </Typography>

                        {item.student?.scholarNo && (
                          <Typography component="div" variant="caption" color="text.secondary">
                            Scholar No.: {item.student.scholarNo}
                          </Typography>
                        )}

                        {item.student?.rollNo && (
                          <Typography component="div" variant="caption" color="text.secondary">
                            Roll No.: {item.student.rollNo}
                          </Typography>
                        )}
                      </TableCell>

                      <TableCell sx={{ minWidth: 130 }}>
                        {item.departmentName || item.department?.name || '—'}
                      </TableCell>

                      <TableCell>
                        <Chip
                          size="small"
                          label={clearanceStatus.replaceAll('_', ' ')}
                          color={getStatusColor(clearanceStatus)}
                          sx={{ fontWeight: 600 }}
                        />
                      </TableCell>

                      <TableCell>
                        <Chip
                          size="small"
                          label={accountsStatus.replaceAll('_', ' ')}
                          color={accountsStatus === 'VERIFIED' ? 'success' : 'warning'}
                        />
                      </TableCell>

                      <TableCell align="center" sx={{ minWidth: 245 }}>
                        <Stack
                          direction="row"
                          spacing={1}
                          alignItems="center"
                          justifyContent="center"
                          sx={{ minWidth: 230, minHeight: 56 }}
                        >
                          <TextField
                            size="small"
                            type="number"
                            label="Amount due"
                            value={amountValue}
                            onChange={(event) => handleChange(id, 'amountDue', event.target.value)}
                            disabled={isUpdating || loading}
                            error={Boolean(validationErrors[id])}
                            helperText={validationErrors[id] || undefined}
                            slotProps={{
                              htmlInput: {
                                min: 0,
                                step: '0.01',
                                'aria-label': 'Amount due in rupees',
                              },
                            }}
                            sx={{
                              width: 135,
                              '& .MuiFormHelperText-root': {
                                minHeight: 0,
                                mx: 0,
                              },
                            }}
                          />

                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() => handleUpdate(item)}
                            disabled={!onUpdateDues || loading || isUpdating}
                            sx={{
                              minWidth: 82,
                              height: 40,
                              flexShrink: 0,
                            }}
                          >
                            {isUpdating ? <CircularProgress size={17} /> : 'Update'}
                          </Button>
                        </Stack>
                      </TableCell>

                      <TableCell sx={{ minWidth: 190 }}>
                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            minHeight: 56,
                          }}
                        >
                          <TextField
                            fullWidth
                            size="small"
                            label="Accounts remark"
                            placeholder="Optional remark"
                            value={remarkValue}
                            onChange={(event) =>
                              handleChange(id, 'remark', event.target.value.slice(0, 500))
                            }
                            disabled={isUpdating || loading}
                            slotProps={{
                              htmlInput: {
                                maxLength: 500,
                              },
                            }}
                          />
                        </Box>
                      </TableCell>

                      <TableCell align="center" sx={{ minWidth: 260 }}>
                        <Stack
                          direction="row"
                          spacing={1}
                          alignItems="center"
                          justifyContent="center"
                          sx={{ minHeight: 56, whiteSpace: 'nowrap' }}
                        >
                          <Button
                            size="small"
                            variant="text"
                            onClick={() => setDetailsItem(item)}
                            sx={{ minWidth: 64, height: 36 }}
                          >
                            View
                          </Button>

                          {onStatusChange ? (
                            <>
                              <Button
                                size="small"
                                variant="outlined"
                                color="success"
                                disabled={clearanceStatus === 'CLEAR' || isSavingStatus || loading}
                                onClick={() => handleStatusUpdate(item, 'CLEAR')}
                                sx={{ minWidth: 70, height: 36 }}
                              >
                                {isSavingStatus ? <CircularProgress size={16} /> : 'Clear'}
                              </Button>

                              <Button
                                size="small"
                                variant="outlined"
                                color="error"
                                disabled={
                                  clearanceStatus === 'NOT_CLEAR' || isSavingStatus || loading
                                }
                                onClick={() => openNotClearDialog(item)}
                                sx={{ minWidth: 88, height: 36 }}
                              >
                                Not Clear
                              </Button>
                            </>
                          ) : (
                            <Typography variant="caption" color="text.secondary">
                              Read only
                            </Typography>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <TablePagination
          component="div"
          count={totalCount}
          page={Math.max(0, page - 1)}
          rowsPerPage={pageSize}
          onPageChange={(_, nextPage) => onPageChange?.(nextPage + 1)}
          onRowsPerPageChange={(event) => onPageSizeChange?.(Number(event.target.value))}
          rowsPerPageOptions={[5, 10, 25, 50]}
          labelRowsPerPage="Rows per page:"
        />
      </Paper>

      <Dialog
        open={Boolean(detailsItem)}
        onClose={() => setDetailsItem(null)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Accounts Clearance Details</DialogTitle>
        <DialogContent dividers>
          {detailsItem && (
            <Stack spacing={1.25}>
              <Typography variant="body2">
                <strong>Student:</strong> {detailsItem.student?.name || '—'}
              </Typography>
              <Typography variant="body2">
                <strong>Scholar No.:</strong> {detailsItem.student?.scholarNo || '—'}
              </Typography>
              <Typography variant="body2">
                <strong>Roll No.:</strong> {detailsItem.student?.rollNo || '—'}
              </Typography>
              <Typography variant="body2">
                <strong>Enrollment No.:</strong> {detailsItem.student?.enrollmentNo || '—'}
              </Typography>
              <Typography variant="body2">
                <strong>Leaving Year:</strong>{' '}
                {detailsItem.application?.leavingYear ||
                  detailsItem.application?.lastClassAttended ||
                  '—'}
              </Typography>
              <Typography variant="body2">
                <strong>Reason for Leaving:</strong> {detailsItem.application?.leavingReason || '—'}
              </Typography>
              <Typography variant="body2">
                <strong>Course Completion:</strong>{' '}
                {detailsItem.application?.courseCompletionStatus === 'COURSE_COMPLETED'
                  ? 'Course Completed'
                  : detailsItem.application?.courseCompletionStatus === 'COURSE_INCOMPLETED'
                    ? 'Course Incompleted'
                    : '—'}
              </Typography>
              <Typography variant="body2">
                <strong>Amount Due:</strong> ₹{Number(detailsItem.amountDue || 0).toFixed(2)}
              </Typography>
              <Typography variant="body2">
                <strong>Clearance Status:</strong>{' '}
                {String(detailsItem.status || 'PENDING').replaceAll('_', ' ')}
              </Typography>
              <Typography variant="body2">
                <strong>Accounts Status:</strong>{' '}
                {String(detailsItem.accountsStatus || 'PENDING').replaceAll('_', ' ')}
              </Typography>
              <Typography variant="body2">
                <strong>Accounts Remark:</strong> {detailsItem.accountsRemark || '—'}
              </Typography>
              <Typography variant="body2">
                <strong>Department Remark:</strong> {detailsItem.remark || '—'}
              </Typography>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailsItem(null)}>Close</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(selectedItem)} onClose={closeNotClearDialog} fullWidth maxWidth="sm">
        <DialogTitle>Mark Accounts Clearance as Not Clear</DialogTitle>

        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Enter the reason why this student&apos;s Accounts clearance is incomplete.
          </Typography>

          <TextField
            fullWidth
            required
            multiline
            minRows={3}
            label="Remark"
            placeholder="Enter reason..."
            value={statusRemark}
            onChange={(event) => {
              setStatusRemark(event.target.value.slice(0, 500));
              setStatusError('');
            }}
            helperText={statusError || `${statusRemark.length}/500 characters`}
            error={Boolean(statusError)}
            disabled={Boolean(savingStatusId)}
          />
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={closeNotClearDialog} disabled={Boolean(savingStatusId)}>
            Cancel
          </Button>

          <Button
            variant="contained"
            color="error"
            disabled={!statusRemark.trim() || Boolean(savingStatusId)}
            onClick={() =>
              selectedItem && handleStatusUpdate(selectedItem, 'NOT_CLEAR', statusRemark)
            }
          >
            {savingStatusId ? <CircularProgress size={20} color="inherit" /> : 'Confirm Not Clear'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
