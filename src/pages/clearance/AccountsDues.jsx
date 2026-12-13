import { useState } from 'react';

import {
  Box,
  Button,
  Chip,
  CircularProgress,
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

export default function AccountsDues({
  items = [],
  onUpdateDues,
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
  };

  const handleUpdate = async (item) => {
    if (!onUpdateDues) return;

    const id = item._id;
    const values = dues[id] || {};

    const amountDue = values.amountDue ?? item.amountDue ?? 0;
    const remark = values.remark ?? item.accountsRemark ?? item.remark ?? '';

    const normalizedAmount = String(amountDue).trim();
    const validationError = validateAmount(normalizedAmount);

    if (validationError) {
      setValidationErrors((previous) => ({
        ...previous,
        [id]: validationError,
      }));
      return;
    }

    setValidationErrors((previous) => ({
      ...previous,
      [id]: '',
    }));

    setUpdatingRows((previous) => ({
      ...previous,
      [id]: true,
    }));

    try {
      await onUpdateDues(item, {
        amountDue: Number(normalizedAmount),
        remark: remark.trim(),
      });
    } catch {
      // Parent component handles and displays API errors.
    } finally {
      setUpdatingRows((previous) => ({
        ...previous,
        [id]: false,
      }));
    }
  };

  return (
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
        <Box>
          <Typography variant="h6" fontWeight={700}>
            Accounts — Pending Dues
          </Typography>

          <Typography variant="body2" color="text.secondary">
            Review and update outstanding student dues across departments.
          </Typography>
        </Box>

        <Chip
          label={`Pending dues: ${pendingCount}`}
          color="warning"
          variant="outlined"
          sx={{ fontWeight: 700 }}
        />
      </Stack>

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
            minWidth: 850,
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
              <TableCell>Accounts Status</TableCell>
              <TableCell>Amount Due (₹)</TableCell>
              <TableCell>Accounts Remark</TableCell>
              <TableCell align="center">Action</TableCell>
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
              items.map((item) => {
                const id = item._id;
                const isUpdating = Boolean(updatingRows[id]);

                const amountValue = dues[id]?.amountDue ?? String(item.amountDue ?? 0);

                const remarkValue = dues[id]?.remark ?? item.accountsRemark ?? item.remark ?? '';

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
                        label={accountsStatus.replaceAll('_', ' ')}
                        color={accountsStatus === 'VERIFIED' ? 'success' : 'warning'}
                      />
                    </TableCell>

                    <TableCell sx={{ minWidth: 190 }}>
                      <TextField
                        fullWidth
                        size="small"
                        type="number"
                        label="Amount due"
                        value={amountValue}
                        onChange={(event) => handleChange(id, 'amountDue', event.target.value)}
                        disabled={isUpdating || loading}
                        error={Boolean(validationErrors[id])}
                        helperText={validationErrors[id] || ' '}
                        slotProps={{
                          htmlInput: {
                            min: 0,
                            step: '0.01',
                            'aria-label': 'Amount due in rupees',
                          },
                        }}
                      />
                    </TableCell>

                    <TableCell sx={{ minWidth: 190 }}>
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
                    </TableCell>

                    <TableCell align="center">
                      <Button
                        size="small"
                        variant="contained"
                        disabled={!onUpdateDues || loading || isUpdating}
                        onClick={() => handleUpdate(item)}
                      >
                        {isUpdating ? <CircularProgress size={18} color="inherit" /> : 'Update'}
                      </Button>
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
  );
}
