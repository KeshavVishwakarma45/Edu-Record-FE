import { useMemo, useState } from 'react';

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
  MenuItem,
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

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'CLEAR', label: 'Clear' },
  { value: 'NOT_CLEAR', label: 'Not Clear' },
];

const getStatusColor = (status) => {
  if (status === 'CLEAR') return 'success';
  if (status === 'NOT_CLEAR') return 'error';
  return 'warning';
};

const getStudentName = (item) => item.student?.name || item.studentName || 'Student';

export default function DepartmentQueue({
  items = [],
  onStatusChange,
  onAmountDueChange,
  loading = false,
  pendingCount = 0,
  serverPagination = true,
  currentPage = 1,
  pageSize = 10,
  totalCount = 0,
  search = '',
  statusFilter = '',
  onPageChange,
  onPageSizeChange,
  onSearchChange,
  onStatusFilterChange,
}) {
  const [selectedItem, setSelectedItem] = useState(null);
  const [remark, setRemark] = useState('');
  const [statusError, setStatusError] = useState('');
  const [actionError, setActionError] = useState('');
  const [savingStatusId, setSavingStatusId] = useState(null);
  const [amountValues, setAmountValues] = useState({});
  const [amountErrors, setAmountErrors] = useState({});
  const [savingAmountId, setSavingAmountId] = useState(null);

  const filteredItems = useMemo(() => {
    if (serverPagination) return items;

    const normalizedSearch = search.trim().toLowerCase();

    return items.filter((item) => {
      const searchableValues = [
        getStudentName(item),
        item.student?.scholarNo,
        item.departmentName,
        item.remark,
      ];

      const matchesSearch =
        !normalizedSearch ||
        searchableValues.some((value) =>
          String(value || '')
            .toLowerCase()
            .includes(normalizedSearch),
        );

      const matchesStatus = !statusFilter || item.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [items, search, statusFilter, serverPagination]);

  const visibleItems = useMemo(() => {
    if (serverPagination) return filteredItems;

    const start = (currentPage - 1) * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [filteredItems, currentPage, pageSize, serverPagination]);

  const displayedTotal = serverPagination ? totalCount : filteredItems.length;

  const openRemarkDialog = (item) => {
    setSelectedItem(item);
    setRemark('');
    setStatusError('');
    setActionError('');
  };

  const closeRemarkDialog = () => {
    if (savingStatusId) return;

    setSelectedItem(null);
    setRemark('');
    setStatusError('');
  };

  const handleStatusUpdate = async (item, status, reason = '') => {
    if (!onStatusChange) return;

    try {
      setSavingStatusId(item._id);
      setActionError('');
      setStatusError('');

      await onStatusChange(item, status, reason);

      if (status === 'NOT_CLEAR') {
        setSelectedItem(null);
        setRemark('');
      }
    } catch (error) {
      const errorMessage = error?.message || 'Unable to update clearance status.';

      if (status === 'NOT_CLEAR') {
        setStatusError(errorMessage);
      } else {
        setActionError(errorMessage);
      }
    } finally {
      setSavingStatusId(null);
    }
  };

  const handleSubmitNotClear = async () => {
    if (!selectedItem) return;

    const trimmedRemark = remark.trim();

    if (!trimmedRemark) {
      setStatusError('Remark is required.');
      return;
    }

    await handleStatusUpdate(selectedItem, 'NOT_CLEAR', trimmedRemark);
  };

  const handleAmountChange = (itemId, value) => {
    setAmountValues((previous) => ({
      ...previous,
      [itemId]: value,
    }));

    setAmountErrors((previous) => ({
      ...previous,
      [itemId]: '',
    }));

    setActionError('');
  };

  const handleAmountUpdate = async (item) => {
    if (!onAmountDueChange) return;

    const rawAmount = amountValues[item._id] ?? String(item.amountDue ?? 0);

    const trimmedAmount = String(rawAmount).trim();
    const amountDue = Number(trimmedAmount);

    const validAmount =
      trimmedAmount !== '' &&
      Number.isFinite(amountDue) &&
      amountDue >= 0 &&
      /^\d+(\.\d{1,2})?$/.test(trimmedAmount);

    if (!validAmount) {
      setAmountErrors((previous) => ({
        ...previous,
        [item._id]: 'Enter a valid amount with up to 2 decimal places.',
      }));
      return;
    }

    try {
      setSavingAmountId(item._id);
      setActionError('');

      await onAmountDueChange(item, amountDue);

      setAmountErrors((previous) => ({
        ...previous,
        [item._id]: '',
      }));
    } catch (error) {
      setAmountErrors((previous) => ({
        ...previous,
        [item._id]: error?.message || 'Unable to update amount due.',
      }));
    } finally {
      setSavingAmountId(null);
    }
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
              Department Clearance Queue
            </Typography>

            <Typography variant="body2" color="text.secondary">
              Review clearance requests assigned to your department.
            </Typography>
          </Box>

          <Chip
            color="warning"
            variant="outlined"
            label={`Pending: ${pendingCount}`}
            sx={{ fontWeight: 700 }}
          />
        </Stack>

        {actionError && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setActionError('')}>
            {actionError}
          </Alert>
        )}

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2.5 }}>
          <TextField
            fullWidth
            size="small"
            label="Search"
            placeholder="Student name, scholar number or remark"
            value={search}
            onChange={(event) => {
              onSearchChange?.(event.target.value);

              if (!serverPagination) {
                onPageChange?.(1);
              }
            }}
          />

          <TextField
            select
            size="small"
            label="Status"
            value={statusFilter}
            onChange={(event) => {
              onStatusFilterChange?.(event.target.value);

              if (!serverPagination) {
                onPageChange?.(1);
              }
            }}
            sx={{ minWidth: { xs: '100%', sm: 180 } }}
          >
            {STATUS_OPTIONS.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>
        </Stack>

        {loading ? (
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'center',
              py: 6,
            }}
          >
            <CircularProgress />
          </Box>
        ) : visibleItems.length === 0 ? (
          <Box sx={{ py: 5, textAlign: 'center' }}>
            <Typography color="text.secondary">No clearance requests found.</Typography>
          </Box>
        ) : (
          <>
            <TableContainer sx={{ width: '100%', overflowX: 'auto' }}>
              <Table
                size="small"
                sx={{
                  minWidth: 1000,
                  '& .MuiTableCell-root': {
                    px: 1.5,
                    py: 1.5,
                    verticalAlign: 'middle',
                  },
                  '& .MuiTableHead-root .MuiTableCell-root': {
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                  },
                }}
              >
                <TableHead>
                  <TableRow>
                    <TableCell>Student</TableCell>
                    <TableCell>Department</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Remark</TableCell>
                    <TableCell align="center">Amount Due</TableCell>
                    <TableCell align="center">Actions</TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {visibleItems.map((item) => {
                    const status = item.status || 'PENDING';
                    const isSavingStatus = savingStatusId === item._id;
                    const isSavingAmount = savingAmountId === item._id;

                    return (
                      <TableRow key={item._id} hover>
                        <TableCell sx={{ minWidth: 160 }}>
                          <Typography fontWeight={600}>{getStudentName(item)}</Typography>

                          {item.student?.scholarNo && (
                            <Typography component="div" variant="caption" color="text.secondary">
                              Scholar No.: {item.student.scholarNo}
                            </Typography>
                          )}
                        </TableCell>

                        <TableCell sx={{ minWidth: 130 }}>{item.departmentName || '—'}</TableCell>

                        <TableCell sx={{ minWidth: 120 }}>
                          <Chip
                            size="small"
                            color={getStatusColor(status)}
                            label={status.replaceAll('_', ' ')}
                            sx={{ fontWeight: 600 }}
                          />
                        </TableCell>

                        <TableCell
                          sx={{
                            minWidth: 150,
                            maxWidth: 240,
                            overflowWrap: 'anywhere',
                          }}
                        >
                          {item.remark || '—'}
                        </TableCell>

                        <TableCell align="center" sx={{ minWidth: 245 }}>
                          {onAmountDueChange ? (
                            <Stack
                              direction="row"
                              spacing={1}
                              alignItems="center"
                              justifyContent="center"
                              sx={{
                                minWidth: 225,
                                minHeight: 56,
                              }}
                            >
                              <TextField
                                size="small"
                                type="number"
                                label="Amount"
                                value={amountValues[item._id] ?? String(item.amountDue ?? 0)}
                                onChange={(event) =>
                                  handleAmountChange(item._id, event.target.value)
                                }
                                disabled={isSavingAmount}
                                error={Boolean(amountErrors[item._id])}
                                helperText={amountErrors[item._id] || undefined}
                                slotProps={{
                                  htmlInput: {
                                    min: 0,
                                    step: '0.01',
                                    'aria-label': 'Amount due',
                                  },
                                }}
                                sx={{
                                  width: 125,
                                  '& .MuiFormHelperText-root': {
                                    minHeight: 0,
                                    mx: 0,
                                  },
                                }}
                              />

                              <Button
                                size="small"
                                variant="outlined"
                                onClick={() => handleAmountUpdate(item)}
                                disabled={isSavingAmount}
                                sx={{
                                  minWidth: 88,
                                  height: 40,
                                  flexShrink: 0,
                                }}
                              >
                                {isSavingAmount ? <CircularProgress size={17} /> : 'Update'}
                              </Button>
                            </Stack>
                          ) : (
                            <Typography
                              fontWeight={Number(item.amountDue) > 0 ? 700 : 400}
                              color={Number(item.amountDue) > 0 ? 'error.main' : 'text.primary'}
                            >
                              ₹{Number(item.amountDue || 0).toFixed(2)}
                            </Typography>
                          )}
                        </TableCell>

                        <TableCell align="center" sx={{ minWidth: 190 }}>
                          {onStatusChange ? (
                            <Stack
                              direction="row"
                              spacing={1}
                              alignItems="center"
                              justifyContent="center"
                              sx={{
                                minHeight: 56,
                                whiteSpace: 'nowrap',
                              }}
                            >
                              <Button
                                size="small"
                                variant="outlined"
                                color="success"
                                disabled={status === 'CLEAR' || isSavingStatus}
                                onClick={() => handleStatusUpdate(item, 'CLEAR', '')}
                                sx={{
                                  minWidth: 72,
                                  height: 36,
                                }}
                              >
                                {isSavingStatus ? <CircularProgress size={17} /> : 'Clear'}
                              </Button>

                              <Button
                                size="small"
                                variant="outlined"
                                color="error"
                                disabled={status === 'NOT_CLEAR' || isSavingStatus}
                                onClick={() => openRemarkDialog(item)}
                                sx={{
                                  minWidth: 88,
                                  height: 36,
                                }}
                              >
                                Not Clear
                              </Button>
                            </Stack>
                          ) : (
                            <Typography variant="caption" color="text.secondary">
                              Read only
                            </Typography>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>

            <TablePagination
              component="div"
              count={displayedTotal}
              page={Math.max(0, currentPage - 1)}
              onPageChange={(_, page) => onPageChange?.(page + 1)}
              rowsPerPage={pageSize}
              onRowsPerPageChange={(event) => onPageSizeChange?.(Number(event.target.value))}
              rowsPerPageOptions={[5, 10, 25, 50]}
              labelRowsPerPage="Rows per page:"
            />
          </>
        )}
      </Paper>

      <Dialog open={Boolean(selectedItem)} onClose={closeRemarkDialog} fullWidth maxWidth="sm">
        <DialogTitle>Mark Clearance as Not Clear</DialogTitle>

        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Enter the reason why this student&apos;s department clearance is incomplete.
          </Typography>

          <TextField
            fullWidth
            required
            multiline
            minRows={3}
            label="Remark"
            placeholder="Enter reason..."
            value={remark}
            onChange={(event) => {
              setRemark(event.target.value.slice(0, 500));
              setStatusError('');
            }}
            helperText={statusError || `${remark.length}/500 characters`}
            error={Boolean(statusError)}
            disabled={Boolean(savingStatusId)}
          />
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={closeRemarkDialog} disabled={Boolean(savingStatusId)}>
            Cancel
          </Button>

          <Button
            variant="contained"
            color="error"
            disabled={!remark.trim() || Boolean(savingStatusId)}
            onClick={handleSubmitNotClear}
          >
            {savingStatusId ? <CircularProgress size={20} color="inherit" /> : 'Confirm Not Clear'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
