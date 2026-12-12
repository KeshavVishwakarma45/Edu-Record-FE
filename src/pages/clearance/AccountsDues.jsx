import { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  CircularProgress,
} from '@mui/material';

export default function AccountsDues({
  items = [],
  onUpdateDues,
  loading = false,
  pendingCount = 0,
  totalCount = 0,
  page = 1,
  pageSize = 10,
  onSearchChange,
  onPageChange,
  onPageSizeChange,
}) {
  const [dues, setDues] = useState({});
  const [validationErrors, setValidationErrors] = useState({});
  const [updatingRows, setUpdatingRows] = useState({});

  const handleChange = (id, field, value) => {
    setDues((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        [field]: value,
      },
    }));

    if (field === 'amountDue') {
      setValidationErrors((prev) => ({
        ...prev,
        [id]: '',
      }));
    }
  };

  const handleUpdate = async (item) => {
    const id = item._id;
    const values = dues[id] || {};
    const amountDue = values.amountDue ?? item.amountDue ?? 0;
    const remark = values.remark ?? item.accountsRemark ?? item.remark ?? '';
    const normalizedAmount = String(amountDue).trim();

    if (
      normalizedAmount === '' ||
      !Number.isFinite(Number(normalizedAmount)) ||
      Number(normalizedAmount) < 0 ||
      !/^\d+(\.\d{1,2})?$/.test(normalizedAmount)
    ) {
      setValidationErrors((prev) => ({
        ...prev,
        [id]: 'Enter a valid amount (maximum 2 decimal places).',
      }));
      return;
    }

    setValidationErrors((prev) => ({ ...prev, [id]: '' }));
    setUpdatingRows((prev) => ({ ...prev, [id]: true }));

    try {
      await onUpdateDues?.(item, {
        amountDue: Number(normalizedAmount),
        remark,
      });
    } catch {
      // Parent component displays the API error.
    } finally {
      setUpdatingRows((prev) => ({ ...prev, [id]: false }));
    }
  };

  return (
    <Paper sx={{ p: 3, borderRadius: 2 }}>
      <Box
        sx={{
          mb: 3,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h6" fontWeight={700}>
            Accounts — Pending Dues
          </Typography>

          <Typography variant="body2" color="text.secondary">
            Review and update outstanding student dues.
          </Typography>
        </Box>

        <Chip label={`Pending dues: ${pendingCount}`} color="warning" variant="outlined" />
      </Box>

      <TextField
        fullWidth
        size="small"
        placeholder="Search student or department..."
        onChange={(event) => onSearchChange?.(event.target.value)}
        sx={{ mb: 2, maxWidth: 400 }}
      />

      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>
                <strong>Student</strong>
              </TableCell>
              <TableCell>
                <strong>Department</strong>
              </TableCell>
              <TableCell>
                <strong>Status</strong>
              </TableCell>
              <TableCell>
                <strong>Amount Due (₹)</strong>
              </TableCell>
              <TableCell>
                <strong>Remark</strong>
              </TableCell>
              <TableCell>
                <strong>Action</strong>
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                  <CircularProgress size={28} />
                </TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                  <Typography color="text.secondary">No pending dues found.</Typography>
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => (
                <TableRow key={item._id}>
                  <TableCell>
                    {item.student?.name || item.studentName || '—'}
                    {item.student?.scholarNo ? (
                      <Typography component="div" variant="caption" color="text.secondary">
                        {item.student.scholarNo}
                      </Typography>
                    ) : null}
                  </TableCell>

                  <TableCell>{item.departmentName || 'Accounts'}</TableCell>

                  <TableCell>
                    <Chip
                      size="small"
                      label={item.accountsStatus || 'PENDING'}
                      color={item.accountsStatus === 'VERIFIED' ? 'success' : 'warning'}
                    />
                  </TableCell>

                  <TableCell>
                    <TextField
                      size="small"
                      type="number"
                      value={dues[item._id]?.amountDue ?? item.amountDue ?? 0}
                      onChange={(event) => handleChange(item._id, 'amountDue', event.target.value)}
                      inputProps={{ min: 0, step: '0.01' }}
                      error={Boolean(validationErrors[item._id])}
                      helperText={validationErrors[item._id] || ''}
                      disabled={Boolean(updatingRows[item._id])}
                      sx={{ width: 150 }}
                    />
                  </TableCell>

                  <TableCell>
                    <TextField
                      size="small"
                      value={dues[item._id]?.remark ?? item.accountsRemark ?? item.remark ?? ''}
                      onChange={(event) => handleChange(item._id, 'remark', event.target.value)}
                      placeholder="Enter remark"
                      disabled={Boolean(updatingRows[item._id])}
                    />
                  </TableCell>

                  <TableCell>
                    <Button
                      size="small"
                      variant="contained"
                      disabled={!onUpdateDues || loading || Boolean(updatingRows[item._id])}
                      onClick={() => handleUpdate(item)}
                    >
                      {updatingRows[item._id] ? (
                        <CircularProgress size={18} color="inherit" />
                      ) : (
                        'Update'
                      )}
                    </Button>
                  </TableCell>
                </TableRow>
              ))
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
      />
    </Paper>
  );
}
