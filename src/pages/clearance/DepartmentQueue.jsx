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

const statusOptions = [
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

  const [savingStatusId, setSavingStatusId] = useState(null);
  const [amountValues, setAmountValues] = useState({});
  const [amountErrors, setAmountErrors] = useState({});
  const [savingAmountId, setSavingAmountId] = useState(null);

  const filteredItems = useMemo(() => {
    if (serverPagination) return items;

    const normalizedSearch = search.trim().toLowerCase();

    return items.filter((item) => {
      const matchesSearch =
        !normalizedSearch ||
        [item.student?.name, item.studentName, item.departmentName, item.remark]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(normalizedSearch));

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

  const handleOpenRemarkDialog = (item) => {
    setSelectedItem(item);
    setRemark('');
    setStatusError('');
  };

  const handleCloseRemarkDialog = () => {
    if (savingStatusId) return;

    setSelectedItem(null);
    setRemark('');
    setStatusError('');
  };

  const handleSubmitNotClear = async () => {
    if (!selectedItem || !onStatusChange) return;

    if (!remark.trim()) {
      setStatusError('Remark is required.');
      return;
    }

    try {
      setSavingStatusId(selectedItem._id);
      setStatusError('');

      await onStatusChange(selectedItem, 'NOT_CLEAR', remark.trim());

      setSelectedItem(null);
      setRemark('');
    } catch (error) {
      setStatusError(error?.message || 'Unable to update clearance status.');
    } finally {
      setSavingStatusId(null);
    }
  };

  const handleMarkClear = async (item) => {
    if (!onStatusChange) return;

    try {
      setSavingStatusId(item._id);

      await onStatusChange(item, 'CLEAR', '');
    } catch (error) {
      // Parent displays the API error message.
      console.error('Unable to mark clearance as clear:', error);
    } finally {
      setSavingStatusId(null);
    }
  };

  const handleAmountChange = (itemId, value) => {
    setAmountValues((previous) => ({ ...previous, [itemId]: value }));
    setAmountErrors((previous) => ({ ...previous, [itemId]: '' }));
  };

  const handleUpdateAmount = async (item) => {
    if (!onAmountDueChange) return;

    const rawAmount = amountValues[item._id] ?? String(item.amountDue ?? 0);
    const amountDue = Number(rawAmount);

    if (
      String(rawAmount).trim() === '' ||
      !Number.isFinite(amountDue) ||
      amountDue < 0 ||
      !/^\d+(\.\d{1,2})?$/.test(String(rawAmount).trim())
    ) {
      setAmountErrors((previous) => ({
        ...previous,
        [item._id]: 'Enter a valid amount with up to 2 decimal places.',
      }));
      return;
    }

    try {
      setSavingAmountId(item._id);
      setAmountErrors((previous) => ({ ...previous, [item._id]: '' }));
      await onAmountDueChange(item, amountDue);
    } catch (error) {
      // Parent displays the API error message.
      console.error('Unable to update department amount due:', error);
    } finally {
      setSavingAmountId(null);
    }
  };

  return (
    <>
      <Paper
        sx={{
          p: { xs: 2, md: 3 },
          borderRadius: 2,
          boxShadow: 'none',
          border: '1px solid',
          borderColor: 'divider',
        }}
      >
        {/* Header */}
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          spacing={1.5}
          sx={{ mb: 3 }}
        >
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="h6" fontWeight={700}>
              Department Clearance Queue
            </Typography>

            <Typography variant="body2" color="text.secondary">
              Review requests assigned to your department.
            </Typography>
          </Box>

          <Chip
            color="warning"
            variant="outlined"
            label={`Pending: ${pendingCount}`}
            sx={{ fontWeight: 700, ml: 'auto', flexShrink: 0 }}
          />
        </Stack>

        {/* Search and filter */}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2.5 }}>
          <TextField
            fullWidth
            size="small"
            label="Search"
            placeholder="Student name, department or remark"
            value={search}
            onChange={(event) => onSearchChange?.(event.target.value)}
          />

          <TextField
            select
            size="small"
            label="Status"
            value={statusFilter}
            onChange={(event) => onStatusFilterChange?.(event.target.value)}
            sx={{ minWidth: { xs: '100%', sm: 180 } }}
          >
            {statusOptions.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>
        </Stack>

        {/* Table */}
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
          <Typography color="text.secondary" textAlign="center" sx={{ py: 5 }}>
            No clearance requests found.
          </Typography>
        ) : (
          <>
            <TableContainer sx={{ width: '100%', overflowX: 'auto' }}>
              <Table
                size="small"
                sx={{
                  minWidth: 850,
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
                    const isSaving = savingStatusId === item._id;

                    return (
                      <TableRow key={item._id} hover>
                        <TableCell>
                          <Typography fontWeight={600}>
                            {item.student?.name || item.studentName || 'Student'}
                          </Typography>

                          {item.student?.scholarNo && (
                            <Typography variant="caption" color="text.secondary">
                              Scholar No.: {item.student.scholarNo}
                            </Typography>
                          )}
                        </TableCell>

                        <TableCell>{item.departmentName || '—'}</TableCell>

                        <TableCell>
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

                        <TableCell align="right" sx={{ minWidth: 245 }}>
                          {onAmountDueChange ? (
                            <Stack
                              direction="row"
                              spacing={1}
                              alignItems="center"
                              justifyContent="center"
                              sx={{ width: '100%' }}
                            >
                              <TextField
                                size="small"
                                type="number"
                                value={amountValues[item._id] ?? String(item.amountDue ?? 0)}
                                onChange={(event) =>
                                  handleAmountChange(item._id, event.target.value)
                                }
                                disabled={savingAmountId === item._id}
                                error={Boolean(amountErrors[item._id])}
                                helperText={amountErrors[item._id] || undefined}
                                inputProps={{ min: 0, step: '0.01' }}
                                sx={{ width: 120, flexShrink: 0 }}
                              />
                              <Button
                                size="small"
                                variant="outlined"
                                sx={{
                                  width: 120,
                                  minWidth: 120,
                                  height: 40,
                                  px: 0.75,
                                  py: 0,
                                  whiteSpace: 'nowrap',
                                  flexShrink: 0,
                                }}
                                onClick={() => handleUpdateAmount(item)}
                                disabled={savingAmountId === item._id}
                              >
                                {savingAmountId === item._id ? (
                                  <CircularProgress size={17} />
                                ) : (
                                  'Update'
                                )}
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

                        <TableCell align="center">
                          {onStatusChange ? (
                            <Stack direction="row" spacing={1} justifyContent="center">
                              <Button
                                size="small"
                                variant="outlined"
                                color="success"
                                disabled={status === 'CLEAR' || isSaving}
                                onClick={() => handleMarkClear(item)}
                              >
                                {isSaving && status !== 'CLEAR' ? (
                                  <CircularProgress size={17} />
                                ) : (
                                  'Clear'
                                )}
                              </Button>

                              <Button
                                size="small"
                                variant="outlined"
                                color="error"
                                disabled={status === 'NOT_CLEAR' || isSaving}
                                onClick={() => handleOpenRemarkDialog(item)}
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

      {/* Not Clear Remark Dialog */}
      <Dialog
        open={Boolean(selectedItem)}
        onClose={handleCloseRemarkDialog}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Mark Clearance as Not Clear</DialogTitle>

        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Enter the reason why this student&apos;s department clearance is not complete.
          </Typography>

          <TextField
            fullWidth
            required
            multiline
            minRows={3}
            label="Remark"
            placeholder="Enter reason..."
            value={remark}
            onChange={(event) => setRemark(event.target.value.slice(0, 500))}
            helperText={`${remark.length}/500 characters`}
            error={Boolean(statusError)}
            disabled={Boolean(savingStatusId)}
          />

          {statusError && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {statusError}
            </Alert>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={handleCloseRemarkDialog} disabled={Boolean(savingStatusId)}>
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
