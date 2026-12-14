import { useState, useEffect, useCallback } from 'react';

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Paper,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';

import DepartmentQueue from './DepartmentQueue';
import AccountsDues from './AccountsDues';

import { clearanceApi } from '../../api/clearance';
import { useAuth } from '@/hooks/useAuth';
import { PERMISSIONS } from '../../constants/permissions';

const getStatusChipSx = (status) => {
  const styles = {
    CLEAR: {
      bgcolor: '#DDF2FC',
      color: '#176B91',
      borderColor: '#B8E2F4',
    },
    NOT_CLEAR: {
      bgcolor: '#FCE9DF',
      color: '#A64B2A',
      borderColor: '#F1C7B3',
    },
    PENDING: {
      bgcolor: '#FFF4D6',
      color: '#856404',
      borderColor: '#F0DFA8',
    },
  };

  return {
    fontWeight: 600,
    border: '1px solid',
    borderRadius: '999px',
    ...(styles[status?.toUpperCase()] || styles.PENDING),
  };
};

const formatStatus = (status) => (status || 'PENDING').replaceAll('_', ' ');

const formatBoolean = (value) => (value ? 'Yes' : 'No');

function StatusChip({ status, sx }) {
  return <Chip size="small" label={formatStatus(status)} sx={[getStatusChipSx(status), sx]} />;
}

function DetailItem({ label, value }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>

      <Typography variant="body2" fontWeight={500} sx={{ overflowWrap: 'anywhere' }}>
        {value || '—'}
      </Typography>
    </Box>
  );
}

function ApplicationDetails({ application }) {
  const documents = application.documentsEnclosed || {};
  const declarations = application.declarations || {};

  const documentRows = [
    ['10th Marksheet', documents.tenthMarksheet],
    ['12th Marksheet', documents.twelfthMarksheet],
    [
      'Year / Semester Marksheets',
      documents.yearSemesterMarkSheets ??
        documents.yearSemesterMarksheets ??
        documents.yearMarksheets ??
        documents.semesterMarksheets,
    ],
  ];

  const declarationRows = [
    ['Fees paid', declarations.feesPaid],
    ['Dues cleared', declarations.duesCleared],
    ['Books returned', declarations.booksReturned],
  ];

  return (
    <Box
      sx={{
        mt: 2,
        p: 2,
        bgcolor: 'action.hover',
        borderRadius: 2,
      }}
    >
      <Typography fontWeight={700} sx={{ mb: 1.5 }}>
        Application Details
      </Typography>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, minmax(0, 1fr))',
          },
          gap: 2,
        }}
      >
        <DetailItem label="Last Class Attended" value={application.lastClassAttended} />

        <DetailItem label="Reason for Leaving" value={application.leavingReason} />
      </Box>

      <Divider sx={{ my: 2 }} />

      <Typography variant="body2" fontWeight={700} sx={{ mb: 1 }}>
        Documents Enclosed
      </Typography>

      <Stack direction="row" flexWrap="wrap" gap={1.5} sx={{ mb: 2 }}>
        {documentRows.map(([label, value]) => (
          <Chip
            key={label}
            size="small"
            variant="outlined"
            label={`${label}: ${formatBoolean(value)}`}
          />
        ))}
      </Stack>

      <Typography variant="body2" fontWeight={700} sx={{ mb: 1 }}>
        Student Declarations
      </Typography>

      <Stack direction="row" flexWrap="wrap" gap={1.5}>
        {declarationRows.map(([label, value]) => (
          <Chip
            key={label}
            size="small"
            variant="outlined"
            color={value ? 'success' : 'default'}
            label={`${label}: ${formatBoolean(value)}`}
          />
        ))}
      </Stack>
    </Box>
  );
}

function ApplicationCard({ application }) {
  const student = application.student || {};
  const departments = application.departmentWiseStatus || [];

  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2.5,
        borderRadius: 2,
      }}
    >
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        spacing={1.5}
        sx={{ width: '100%' }}
      >
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography fontWeight={700} fontSize="1rem">
            {student.name || application.studentName || 'Student'}
          </Typography>

          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Scholar No.: {student.scholarNo || '—'}
            {'  |  '}
            Roll No.: {student.rollNo || '—'}
          </Typography>
        </Box>

        <StatusChip
          status={application.overallStatus}
          sx={{
            ml: 'auto',
            alignSelf: { xs: 'flex-end', sm: 'auto' },
          }}
        />
      </Stack>

      <ApplicationDetails application={application} />

      <Divider sx={{ my: 2 }} />

      <Typography fontWeight={700} sx={{ mb: 1.5 }}>
        Department Clearance Status
      </Typography>

      {departments.length === 0 ? (
        <Typography color="text.secondary" variant="body2">
          No department clearance records found.
        </Typography>
      ) : (
        <Stack spacing={1}>
          {departments.map((department, index) => (
            <Stack
              key={department.departmentId || department.itemId || department._id || index}
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              spacing={2}
              sx={{
                p: 1.25,
                borderRadius: 1.5,
                bgcolor: 'action.hover',
              }}
            >
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography fontWeight={600} variant="body2">
                  {department.departmentName || 'Department'}
                </Typography>

                {department.remark && (
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ display: 'block', mt: 0.4 }}
                  >
                    Remark: {department.remark}
                  </Typography>
                )}

                {Number(department.amountDue) > 0 && (
                  <Typography
                    variant="caption"
                    color="error.main"
                    sx={{ display: 'block', mt: 0.4 }}
                  >
                    Amount Due: ₹{Number(department.amountDue).toFixed(2)}
                  </Typography>
                )}
              </Box>

              <StatusChip status={department.status} />
            </Stack>
          ))}
        </Stack>
      )}
    </Paper>
  );
}

export default function ClearancePage() {
  const { selectedInstitute } = useAuth();

  return <ClearancePageContent key={selectedInstitute?.id ?? 'no-institute'} />;
}

function ClearancePageContent() {
  const { can, isSuperAdmin } = useAuth();

  const canViewClearance = can(PERMISSIONS.CLEARANCE_VIEW);
  const canActClearance = can(PERMISSIONS.CLEARANCE_ACT);

  const canAccountsView = can(PERMISSIONS.CLEARANCE_ACCOUNTS_VIEW);
  const canAccountsAct = can(PERMISSIONS.CLEARANCE_ACCOUNTS_ACT);

  const canViewApplications = isSuperAdmin || can(PERMISSIONS.TC_READ) || can(PERMISSIONS.TC_APPLY);

  const canViewDepartmentQueue =
    isSuperAdmin || (canViewClearance && canActClearance && !canAccountsView);

  const [activeTab, setActiveTab] = useState(0);
  const [message, setMessage] = useState(null);

  const [applications, setApplications] = useState([]);
  const [applicationsLoading, setApplicationsLoading] = useState(false);

  const [queueItems, setQueueItems] = useState([]);
  const [queueLoading, setQueueLoading] = useState(false);
  const [queueTotal, setQueueTotal] = useState(0);
  const [departmentPendingCount, setDepartmentPendingCount] = useState(0);

  const [queueParams, setQueueParams] = useState({
    page: 1,
    limit: 10,
    search: '',
    status: '',
  });

  const [accountsItems, setAccountsItems] = useState([]);
  const [accountsLoading, setAccountsLoading] = useState(false);
  const [accountsPendingCount, setAccountsPendingCount] = useState(0);
  const [accountsTotal, setAccountsTotal] = useState(0);

  const [accountsParams, setAccountsParams] = useState({
    page: 1,
    limit: 10,
    search: '',
  });

  const visibleActiveTab =
    (activeTab === 0 && !canViewApplications) ||
    (activeTab === 1 && !canViewDepartmentQueue) ||
    (activeTab === 2 && !canAccountsView)
      ? canAccountsView
        ? 2
        : canViewDepartmentQueue
          ? 1
          : 0
      : activeTab;

  const fetchApplications = useCallback(async () => {
    if (!canViewApplications) return;

    try {
      setApplicationsLoading(true);

      const response = await clearanceApi.listApplications();

      setApplications(Array.isArray(response?.rows) ? response.rows : []);
    } catch (error) {
      setMessage({
        type: 'error',
        text: error?.message || 'Unable to load submitted applications.',
      });
    } finally {
      setApplicationsLoading(false);
    }
  }, [canViewApplications]);

  const fetchDepartmentQueue = useCallback(async () => {
    if (!canViewDepartmentQueue) return;

    try {
      setQueueLoading(true);

      if (isSuperAdmin) {
        const response = await clearanceApi.listApplications();

        const applicationRows = Array.isArray(response?.rows) ? response.rows : [];

        const departmentRows = applicationRows.flatMap((application) =>
          (application.departmentWiseStatus || []).map((department, index) => ({
            ...department,
            _id:
              department.clearanceItemId ||
              department.itemId ||
              department._id ||
              `${application._id}-${department.departmentId || index}`,
            applicationId: application._id,
            student: application.student,
            studentName: application.student?.name || application.studentName || 'Student',
            departmentName: department.departmentName || 'Department',
            status: department.status || 'PENDING',
            remark: department.remark || '',
            amountDue: department.amountDue || 0,
          })),
        );

        setQueueItems(departmentRows);
        setQueueTotal(departmentRows.length);

        return;
      }

      const filteredQueueParams = Object.fromEntries(
        Object.entries(queueParams).filter(
          ([, value]) => value !== '' && value !== null && value !== undefined,
        ),
      );

      const [response, countResponse] = await Promise.all([
        clearanceApi.getQueue(filteredQueueParams),
        clearanceApi.getPendingCount(),
      ]);

      setQueueItems(Array.isArray(response?.rows) ? response.rows : []);
      setQueueTotal(response?.total || 0);
      setDepartmentPendingCount(countResponse?.pendingCount || 0);
    } catch (error) {
      setMessage({
        type: 'error',
        text: error?.message || 'Unable to load department queue.',
      });
    } finally {
      setQueueLoading(false);
    }
  }, [canViewDepartmentQueue, isSuperAdmin, queueParams]);

  const fetchAccountsDues = useCallback(async () => {
    if (!canAccountsView) return;

    try {
      setAccountsLoading(true);

      const [response, countResponse] = await Promise.all([
        clearanceApi.getPendingDues({
          ...accountsParams,
          includeZero: true,
        }),
        clearanceApi.getAccountsPendingCount(),
      ]);

      setAccountsItems(Array.isArray(response?.rows) ? response.rows : []);
      setAccountsTotal(response?.total || 0);
      setAccountsPendingCount(countResponse?.pendingCount || 0);
    } catch (error) {
      setMessage({
        type: 'error',
        text: error?.message || 'Unable to load Accounts dues.',
      });
    } finally {
      setAccountsLoading(false);
    }
  }, [canAccountsView, accountsParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (visibleActiveTab === 0 && canViewApplications) {
        fetchApplications();
      } else if (visibleActiveTab === 1 && canViewDepartmentQueue) {
        fetchDepartmentQueue();
      } else if (visibleActiveTab === 2 && canAccountsView) {
        fetchAccountsDues();
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [
    visibleActiveTab,
    canViewApplications,
    canViewDepartmentQueue,
    canAccountsView,
    fetchApplications,
    fetchDepartmentQueue,
    fetchAccountsDues,
  ]);

  const handleDepartmentStatusChange = async (item, status, remark = '') => {
    const normalizedRemark = remark.trim();

    if (status === 'NOT_CLEAR' && !normalizedRemark) {
      const error = new Error('Remark is required when marking clearance as Not Clear.');

      setMessage({ type: 'error', text: error.message });
      throw error;
    }

    try {
      await clearanceApi.updateItem(item._id, {
        status,
        remark: status === 'NOT_CLEAR' ? normalizedRemark : '',
      });

      setMessage({
        type: 'success',
        text: `Clearance marked as ${formatStatus(status)}.`,
      });

      await fetchDepartmentQueue();

      if (canViewApplications) {
        await fetchApplications();
      }
    } catch (error) {
      setMessage({
        type: 'error',
        text: error?.message || 'Unable to update clearance status.',
      });

      throw error;
    }
  };

  const handleDepartmentAmountDueChange = async (item, amountDue) => {
    try {
      await clearanceApi.updateItem(item._id, { amountDue });

      setMessage({
        type: 'success',
        text: 'Department amount due updated successfully.',
      });

      await fetchDepartmentQueue();

      if (canViewApplications) {
        await fetchApplications();
      }
    } catch (error) {
      setMessage({
        type: 'error',
        text:
          error?.response?.data?.error?.message ||
          error?.message ||
          'Unable to update department amount due.',
      });

      throw error;
    }
  };

  const handleAccountsDuesUpdate = async (item, values) => {
    const rawAmount = values?.amountDue;
    const amountDue = Number(rawAmount);

    if (
      rawAmount === '' ||
      rawAmount === null ||
      rawAmount === undefined ||
      !Number.isFinite(amountDue) ||
      amountDue < 0 ||
      !/^\d+(\.\d{1,2})?$/.test(String(rawAmount).trim())
    ) {
      const error = new Error('Enter a valid amount with up to 2 decimal places.');

      setMessage({ type: 'error', text: error.message });
      throw error;
    }

    try {
      await clearanceApi.updateDues(item._id, {
        amountDue,
        remark: String(values?.remark ?? '').trim(),
      });

      setMessage({
        type: 'success',
        text: 'Student dues updated successfully.',
      });

      await fetchAccountsDues();
    } catch (error) {
      setMessage({
        type: 'error',
        text:
          error?.response?.data?.error?.message ||
          error?.message ||
          'Unable to update student dues.',
      });

      throw error;
    }
  };

  // Accounts user can change only the clearance status from Accounts Dues.
  const handleAccountsStatusChange = async (item, status, remark = '') => {
    if (isSuperAdmin || !canAccountsAct) {
      throw new Error('You do not have permission to update Accounts clearance.');
    }

    const normalizedRemark = remark.trim();

    if (status === 'NOT_CLEAR' && !normalizedRemark) {
      const error = new Error('Remark is required when marking clearance as Not Clear.');

      setMessage({ type: 'error', text: error.message });
      throw error;
    }

    try {
      await clearanceApi.updateItem(item._id, {
        status,
        remark: status === 'NOT_CLEAR' ? normalizedRemark : '',
      });

      setMessage({
        type: 'success',
        text: `Accounts clearance marked as ${formatStatus(status)}.`,
      });

      await fetchAccountsDues();

      if (canViewApplications) {
        await fetchApplications();
      }
    } catch (error) {
      setMessage({
        type: 'error',
        text:
          error?.response?.data?.error?.message ||
          error?.message ||
          'Unable to update Accounts clearance status.',
      });

      throw error;
    }
  };

  return (
    <Box sx={{ width: '100%' }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" fontWeight={700}>
          Clearance
        </Typography>

        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          Review submitted TC applications and manage department-wise clearance.
        </Typography>
      </Box>

      <Paper sx={{ borderRadius: 2, mb: 3 }}>
        <Tabs
          value={visibleActiveTab}
          onChange={(_, value) => {
            setActiveTab(value);
            setMessage(null);
          }}
          variant="scrollable"
          scrollButtons="auto"
        >
          <Tab label="TC Applications" disabled={!canViewApplications} />

          <Tab label="Department Queue" disabled={!canViewDepartmentQueue} />

          <Tab label="Accounts Dues" disabled={!canAccountsView} />
        </Tabs>
      </Paper>

      {message && (
        <Alert severity={message.type} sx={{ mb: 3 }} onClose={() => setMessage(null)}>
          {message.text}
        </Alert>
      )}

      {visibleActiveTab === 0 && canViewApplications && (
        <Paper
          sx={{
            p: { xs: 2, md: 3 },
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'divider',
            boxShadow: 'none',
          }}
        >
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            spacing={2}
            sx={{ mb: 2.5, width: '100%' }}
          >
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography fontWeight={700} fontSize="1rem">
                Submitted TC Applications
              </Typography>

              <Typography variant="body2" color="text.secondary">
                Applications submitted from the Applications page.
              </Typography>
            </Box>

            <Button
              size="small"
              variant="outlined"
              onClick={fetchApplications}
              disabled={applicationsLoading}
              sx={{ ml: 'auto', flexShrink: 0 }}
            >
              Refresh
            </Button>
          </Stack>

          {applicationsLoading ? (
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'center',
                py: 5,
              }}
            >
              <CircularProgress />
            </Box>
          ) : applications.length === 0 ? (
            <Typography color="text.secondary" textAlign="center" sx={{ py: 5 }}>
              No submitted TC applications found.
            </Typography>
          ) : (
            <Stack spacing={2}>
              {applications.map((application) => (
                <ApplicationCard key={application._id} application={application} />
              ))}
            </Stack>
          )}
        </Paper>
      )}

      {visibleActiveTab === 1 && canViewDepartmentQueue && (
        <DepartmentQueue
          items={queueItems}
          loading={queueLoading}
          pendingCount={
            isSuperAdmin
              ? queueItems.filter((item) => item.status === 'PENDING').length
              : departmentPendingCount
          }
          serverPagination={!isSuperAdmin}
          currentPage={queueParams.page}
          pageSize={queueParams.limit}
          totalCount={queueTotal}
          search={queueParams.search}
          statusFilter={queueParams.status}
          onPageChange={(page) =>
            setQueueParams((previous) => ({
              ...previous,
              page,
            }))
          }
          onPageSizeChange={(limit) =>
            setQueueParams((previous) => ({
              ...previous,
              limit,
              page: 1,
            }))
          }
          onSearchChange={(search) =>
            setQueueParams((previous) => ({
              ...previous,
              search,
              page: 1,
            }))
          }
          onStatusFilterChange={(status) =>
            setQueueParams((previous) => ({
              ...previous,
              status,
              page: 1,
            }))
          }
          onStatusChange={
            !isSuperAdmin && canActClearance ? handleDepartmentStatusChange : undefined
          }
          onAmountDueChange={
            !isSuperAdmin && canActClearance ? handleDepartmentAmountDueChange : undefined
          }
        />
      )}

      {visibleActiveTab === 2 && canAccountsView && (
        <AccountsDues
          items={accountsItems}
          loading={accountsLoading}
          pendingCount={accountsPendingCount}
          totalCount={accountsTotal}
          page={accountsParams.page}
          pageSize={accountsParams.limit}
          search={accountsParams.search}
          onSearchChange={(search) =>
            setAccountsParams((previous) => ({
              ...previous,
              search,
              page: 1,
            }))
          }
          onPageChange={(page) =>
            setAccountsParams((previous) => ({
              ...previous,
              page,
            }))
          }
          onPageSizeChange={(limit) =>
            setAccountsParams((previous) => ({
              ...previous,
              limit,
              page: 1,
            }))
          }
          onUpdateDues={!isSuperAdmin && canAccountsAct ? handleAccountsDuesUpdate : undefined}
          onStatusChange={!isSuperAdmin && canAccountsAct ? handleAccountsStatusChange : undefined}
        />
      )}
    </Box>
  );
}
