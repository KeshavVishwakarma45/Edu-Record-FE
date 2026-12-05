import { useState, useEffect, useCallback } from 'react';

import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Checkbox,
  FormControlLabel,
  Stack,
  Tabs,
  Tab,
  Alert,
  CircularProgress,
  Chip,
} from '@mui/material';

import Autocomplete from '@mui/material/Autocomplete';
import DepartmentQueue from './DepartmentQueue';
import AccountsDues from './AccountsDues';
import { clearanceApi } from '../../api/clearance';
import { useAuth } from '@/hooks/useAuth';
import { PERMISSIONS } from '../../constants/permissions';
import { studentsApi } from '../../api/students';
import { useList } from '@/hooks/useList';

const initialForm = {
  studentId: '',
  lastClassAttended: '',
  leavingReason: '',
  documentsEnclosed: {
    tenthMarksheet: false,
    twelfthMarksheet: false,
    yearMarksheets: false,
    semesterMarksheets: false,
  },
  declarations: {
    feesPaid: false,
    duesCleared: false,
    booksReturned: false,
  },
};

const documentOptions = [
  ['tenthMarksheet', '10th Marksheet'],
  ['twelfthMarksheet', '12th Marksheet'],
  ['yearMarksheets', 'Year-wise Marksheets'],
  ['semesterMarksheets', 'Semester-wise Marksheets'],
];

const declarationOptions = [
  ['feesPaid', 'All applicable fees have been paid.'],
  ['duesCleared', 'All outstanding dues have been cleared.'],
  ['booksReturned', 'All issued library books have been returned.'],
];

const getStatusChipSx = (status) => {
  const normalizedStatus = status?.toUpperCase();

  const statusStyles = {
    CLEAR: {
      backgroundColor: '#DDF2FC',
      color: '#176B91',
      borderColor: '#B8E2F4',
    },
    NOT_CLEAR: {
      backgroundColor: '#FCE9DF',
      color: '#A64B2A',
      borderColor: '#F1C7B3',
    },
    PENDING: {
      backgroundColor: '#FFFFFF',
      color: '#596273',
      borderColor: '#D9DDE4',
    },
  };

  return {
    fontWeight: 600,
    borderRadius: '999px',
    border: '1px solid',
    height: 26,
    flexShrink: 0,
    ...(statusStyles[normalizedStatus] || statusStyles.PENDING),
    '& .MuiChip-label': {
      px: 1.25,
    },
  };
};

// The institute-specific key resets local page state when the institute changes.
export default function ClearancePage() {
  const { selectedInstitute } = useAuth();

  return <ClearancePageContent key={selectedInstitute?.id ?? 'no-institute'} />;
}

function ClearancePageContent() {
  const [activeTab, setActiveTab] = useState(0);

  const [form, setForm] = useState(initialForm);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentSearch, setStudentSearch] = useState('');

  const {
    rows: studentOptions,
    loading: studentsLoading,
    error: studentsError,
    setParams: setStudentParams,
  } = useList(studentsApi.list, {
    page: 1,
    limit: 10,
    search: '',
  });

  useEffect(() => {
    setStudentParams({ search: studentSearch });
  }, [studentSearch, setStudentParams]);

  const [loading, setLoading] = useState(false);
  const [queueLoading, setQueueLoading] = useState(false);
  const [applicationsLoading, setApplicationsLoading] = useState(false);

  const [applications, setApplications] = useState([]);
  const [queueItems, setQueueItems] = useState([]);
  const [queueTotal, setQueueTotal] = useState(0);
  const [accountsItems, setAccountsItems] = useState([]);
  const [accountsLoading, setAccountsLoading] = useState(false);
  const [accountsPendingCount, setAccountsPendingCount] = useState(0);
  const [accountsTotal, setAccountsTotal] = useState(0);
  const [accountsParams, setAccountsParams] = useState({ page: 1, limit: 10, search: '' });
  const [departmentPendingCount, setDepartmentPendingCount] = useState(0);
  const [queueParams, setQueueParams] = useState({ page: 1, limit: 10, search: '', status: '' });
  const [message, setMessage] = useState(null);

  const { can, isSuperAdmin } = useAuth();

  const canApplyTC = can(PERMISSIONS.TC_APPLY);
  const canViewClearance = can(PERMISSIONS.CLEARANCE_VIEW);
  const canActClearance = can(PERMISSIONS.CLEARANCE_ACT);
  const canAccountsView = can(PERMISSIONS.CLEARANCE_ACCOUNTS_VIEW);
  const canAccountsAct = can(PERMISSIONS.CLEARANCE_ACCOUNTS_ACT);
  const canViewApplications =
    canViewClearance && (canApplyTC || can(PERMISSIONS.TC_READ) || isSuperAdmin);
  const canViewDepartmentQueue =
    isSuperAdmin || (canViewClearance && canActClearance && !canAccountsView);

  // Keep the selected tab valid when a role cannot access the active section.
  const visibleActiveTab =
    (activeTab === 0 && !canViewApplications && !canApplyTC) ||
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
        text: error?.message || 'Unable to load TC applications.',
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
            _id:
              department.clearanceItemId ||
              department.itemId ||
              department._id ||
              `${application._id}-${department.departmentId || index}`,
            studentId: application.student?._id || application.studentId,
            studentName: application.student?.name || 'Student',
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

      const [response, countResponse] = await Promise.all([
        clearanceApi.getQueue(queueParams),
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
        clearanceApi.getPendingDues({ ...accountsParams, includeZero: true }),
        clearanceApi.getAccountsPendingCount(),
      ]);
      setAccountsItems(Array.isArray(response?.rows) ? response.rows : []);
      setAccountsTotal(response?.total || 0);
      setAccountsPendingCount(countResponse?.pendingCount || 0);
    } catch (error) {
      setMessage({ type: 'error', text: error?.message || 'Unable to load Accounts dues.' });
    } finally {
      setAccountsLoading(false);
    }
  }, [canAccountsView, accountsParams]);

  useEffect(() => {
    let isActive = true;

    Promise.resolve().then(() => {
      if (!isActive) return;

      if (visibleActiveTab === 0 && canViewApplications) {
        fetchApplications();
      } else if (visibleActiveTab === 1 && canViewDepartmentQueue) {
        fetchDepartmentQueue();
      } else if (visibleActiveTab === 2 && canAccountsView) {
        fetchAccountsDues();
      }
    });

    return () => {
      isActive = false;
    };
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
      setMessage({
        type: 'error',
        text: 'Remark is required when marking clearance as Not Clear.',
      });
      return;
    }

    try {
      await clearanceApi.updateItem(item._id, {
        status,
        ...(status === 'NOT_CLEAR' ? { remark: normalizedRemark } : { remark: '' }),
      });

      setMessage({
        type: 'success',
        text: `Clearance marked as ${status}.`,
      });

      await fetchDepartmentQueue();
      await fetchApplications();
    } catch (error) {
      setMessage({
        type: 'error',
        text: error?.message || 'Unable to update clearance status.',
      });
    }
  };

  const handleDepartmentAmountDueChange = async (item, amountDue) => {
    try {
      await clearanceApi.updateItem(item._id, { amountDue });
      setMessage({ type: 'success', text: 'Department amount due updated successfully.' });
      await fetchDepartmentQueue();
    } catch (error) {
      setMessage({ type: 'error', text: error?.message || 'Unable to update amount due.' });
      throw error;
    }
  };

  const handleAccountsDuesUpdate = async (item, values) => {
    const rawAmount = values?.amountDue;
    const amountDue = Number(rawAmount);

    // Validate amount before sending the API request.
    if (
      rawAmount === '' ||
      rawAmount === null ||
      rawAmount === undefined ||
      !Number.isFinite(amountDue) ||
      amountDue < 0 ||
      !/^\d+(\.\d{1,2})?$/.test(String(rawAmount).trim())
    ) {
      setMessage({
        type: 'error',
        text: 'Enter a valid amount with up to 2 decimal places.',
      });
      return;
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

      // Clear the edited values for this row after a successful update.
      setAccountsItems((prev) =>
        prev.map((row) =>
          row._id === item._id
            ? {
                ...row,
                amountDue,
                accountsRemark: String(values?.remark ?? '').trim(),
                accountsStatus: 'VERIFIED',
              }
            : row,
        ),
      );

      // Refresh the list and pending count from the backend.
      await fetchAccountsDues();
    } catch (error) {
      setMessage({
        type: 'error',
        text:
          error?.response?.data?.error?.message ||
          error?.message ||
          'Unable to update student dues. Please try again.',
      });
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleCheckboxChange = (section, field) => (event) => {
    setForm((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: event.target.checked,
      },
    }));
  };

  const handleReset = () => {
    setForm({
      ...initialForm,
      documentsEnclosed: { ...initialForm.documentsEnclosed },
      declarations: { ...initialForm.declarations },
    });

    setSelectedStudent(null);
    setStudentSearch('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage(null);

    if (!selectedStudent?._id) {
      setMessage({
        type: 'error',
        text: 'Please select a student before submitting.',
      });
      return;
    }

    const payload = {
      studentId: form.studentId.trim(),
      lastClassAttended: form.lastClassAttended.trim(),
      leavingReason: form.leavingReason.trim(),
      documentsEnclosed: {
        tenthMarksheet: form.documentsEnclosed.tenthMarksheet,
        twelfthMarksheet: form.documentsEnclosed.twelfthMarksheet,
        yearSemesterMarksheets:
          form.documentsEnclosed.yearMarksheets || form.documentsEnclosed.semesterMarksheets,
      },
      declarations: {
        feesPaid: form.declarations.feesPaid,
        duesCleared: form.declarations.duesCleared,
        booksReturned: form.declarations.booksReturned,
      },
    };

    try {
      setLoading(true);

      const result = await clearanceApi.createApplication(payload);

      const createdItems = Array.isArray(result?.clearanceItems) ? result.clearanceItems : [];

      setMessage({
        type: 'success',
        text: `TC application submitted successfully. Initial status: ${
          result?.overallStatus || 'PENDING'
        }. Clearance requests created for ${createdItems.length} department(s).`,
      });

      handleReset();

      if (canViewClearance) {
        await fetchApplications();
      }
    } catch (error) {
      setMessage({
        type: 'error',
        text:
          error?.message ||
          error?.response?.data?.error?.message ||
          'Unable to submit the application. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  const sectionStyle = {
    p: { xs: 2, md: 3 },
    borderRadius: 2,
    border: '1px solid',
    borderColor: 'divider',
    boxShadow: 'none',
  };

  const sectionHeading = {
    fontWeight: 700,
    fontSize: '1rem',
    mb: 2.5,
  };

  return (
    <Box sx={{ width: '100%' }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" fontWeight={700}>
          Clearance & Transfer Certificate
        </Typography>

        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          Manage TC applications and department-wise clearance.
        </Typography>
      </Box>

      <Paper sx={{ borderRadius: 2, mb: 3 }}>
        <Tabs
          value={visibleActiveTab}
          onChange={(_, value) => setActiveTab(value)}
          variant="scrollable"
          scrollButtons="auto"
        >
          <Tab label="TC Applications" disabled={!canViewApplications && !canApplyTC} />
          <Tab label="Department Queue" disabled={!canViewDepartmentQueue} />
          <Tab label="Accounts Dues" disabled={!canAccountsView} />
        </Tabs>
      </Paper>

      {message && (
        <Alert severity={message.type} sx={{ mb: 3 }} onClose={() => setMessage(null)}>
          {message.text}
        </Alert>
      )}

      {visibleActiveTab === 0 && canApplyTC && !isSuperAdmin && (
        <Box
          component="form"
          onSubmit={handleSubmit}
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 3,
          }}
        >
          <Paper sx={sectionStyle}>
            <Typography sx={sectionHeading}>Student Information</Typography>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  md: '1fr 1fr',
                },
                gap: 2.5,
              }}
            >
              <Autocomplete
                fullWidth
                options={studentOptions}
                value={selectedStudent}
                loading={studentsLoading}
                inputValue={
                  selectedStudent
                    ? `${selectedStudent.name || ''} (${
                        selectedStudent.scholarNo ||
                        selectedStudent.enrollmentNo ||
                        'No Scholar No.'
                      })`
                    : studentSearch
                }
                filterOptions={(options) => options}
                getOptionLabel={(option) =>
                  `${option.name || ''} (${
                    option.scholarNo || option.enrollmentNo || 'No Scholar No.'
                  })`
                }
                isOptionEqualToValue={(option, value) => option._id === value._id}
                onInputChange={(event, value, reason) => {
                  if (reason === 'input') {
                    setStudentSearch(value);
                    setSelectedStudent(null);
                    setForm((prev) => ({ ...prev, studentId: '' }));
                  }

                  if (reason === 'clear') {
                    setStudentSearch('');
                    setSelectedStudent(null);
                    setForm((prev) => ({ ...prev, studentId: '' }));
                  }
                }}
                onChange={(event, student) => {
                  setSelectedStudent(student);
                  setForm((prev) => ({
                    ...prev,
                    studentId: student?._id || '',
                  }));
                }}
                noOptionsText={studentsError ? 'Unable to load students' : 'No students found'}
                renderOption={(props, student) => (
                  <Box component="li" {...props} key={student._id}>
                    <Box>
                      <Typography fontWeight={600}>{student.name}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        Father&apos;s Name: {student.fatherName || '—'} | Scholar No.:{' '}
                        {student.scholarNo || '—'}
                      </Typography>
                    </Box>
                  </Box>
                )}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Select Student"
                    required
                    placeholder="Search by name, scholar number or enrollment number"
                    helperText={
                      studentsError
                        ? 'Student list could not be loaded. Please refresh and try again.'
                        : 'Search and select the student applying for a TC.'
                    }
                  />
                )}
              />

              <TextField
                fullWidth
                required
                label="Last Class Attended"
                name="lastClassAttended"
                value={form.lastClassAttended}
                onChange={handleChange}
              />

              <Box sx={{ gridColumn: '1 / -1' }}>
                <TextField
                  fullWidth
                  required
                  multiline
                  minRows={3}
                  label="Reason for Leaving"
                  name="leavingReason"
                  value={form.leavingReason}
                  onChange={handleChange}
                />
              </Box>
            </Box>
          </Paper>

          <Paper sx={sectionStyle}>
            <Typography sx={sectionHeading}>Documents Enclosed</Typography>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  sm: '1fr 1fr',
                },
                columnGap: 3,
                rowGap: 1,
              }}
            >
              {documentOptions.map(([key, label]) => (
                <FormControlLabel
                  key={key}
                  sx={{ m: 0, minHeight: 40 }}
                  control={
                    <Checkbox
                      id={`document-${key}`}
                      name={`document-${key}`}
                      checked={form.documentsEnclosed[key]}
                      onChange={handleCheckboxChange('documentsEnclosed', key)}
                    />
                  }
                  label={label}
                />
              ))}
            </Box>
          </Paper>

          <Paper sx={sectionStyle}>
            <Typography sx={sectionHeading}>Student Declarations</Typography>

            <Stack spacing={1.5}>
              {declarationOptions.map(([key, label]) => (
                <FormControlLabel
                  key={key}
                  sx={{ m: 0 }}
                  control={
                    <Checkbox
                      id={`declaration-${key}`}
                      name={`declaration-${key}`}
                      checked={form.declarations[key]}
                      onChange={handleCheckboxChange('declarations', key)}
                    />
                  }
                  label={label}
                />
              ))}
            </Stack>
          </Paper>

          <Stack
            direction="row"
            spacing={2}
            sx={{
              pb: 2,
              justifyContent: 'flex-end',
            }}
          >
            <Button variant="outlined" onClick={handleReset} disabled={loading}>
              Reset
            </Button>

            <Button
              type="submit"
              variant="contained"
              disabled={
                loading ||
                !form.studentId.trim() ||
                !form.lastClassAttended.trim() ||
                !form.leavingReason.trim()
              }
            >
              {loading ? <CircularProgress size={22} color="inherit" /> : 'Submit Application'}
            </Button>
          </Stack>
        </Box>
      )}

      {visibleActiveTab === 0 && canViewApplications && (
        <Paper
          sx={{
            ...sectionStyle,
            mt: canApplyTC && !isSuperAdmin ? 3 : 0,
          }}
        >
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              width: '100%',
              mb: 2.5,
              gap: 2,
            }}
          >
            <Typography fontWeight={700} fontSize="1rem" sx={{ lineHeight: 1.5 }}>
              Submitted TC Applications
            </Typography>

            <Button
              size="small"
              variant="outlined"
              onClick={fetchApplications}
              disabled={applicationsLoading}
              sx={{
                flexShrink: 0,
                minWidth: 'auto',
                alignSelf: 'center',
              }}
            >
              Refresh
            </Button>
          </Box>

          {applicationsLoading ? (
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'center',
                py: 4,
              }}
            >
              <CircularProgress size={28} />
            </Box>
          ) : applications.length === 0 ? (
            <Typography
              color="text.secondary"
              sx={{
                py: 3,
                textAlign: 'center',
              }}
            >
              No TC applications found.
            </Typography>
          ) : (
            <Stack spacing={2}>
              {applications.map((application) => (
                <Paper
                  key={application._id}
                  variant="outlined"
                  sx={{
                    p: 2.5,
                    borderRadius: 2,
                  }}
                >
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    spacing={1.5}
                    sx={{
                      width: '100%',
                      flexWrap: 'wrap',
                    }}
                  >
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography fontWeight={700} fontSize="1rem">
                        {application.student?.name || 'Student'}
                      </Typography>

                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        Scholar No: {application.student?.scholarNo || '—'}
                        {'  |  '}
                        Roll No: {application.student?.rollNo || '—'}
                      </Typography>
                    </Box>

                    <Chip
                      label={application.overallStatus?.replace('_', ' ') || 'PENDING'}
                      size="small"
                      sx={{
                        ...getStatusChipSx(application.overallStatus),
                        ml: 'auto',
                      }}
                    />
                  </Stack>

                  {Array.isArray(application.departmentWiseStatus) &&
                    application.departmentWiseStatus.length > 0 && (
                      <Box sx={{ mt: 2.5 }}>
                        <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.5 }}>
                          Department Clearance Status
                        </Typography>

                        <Stack spacing={1}>
                          {application.departmentWiseStatus.map((department, index) => (
                            <Stack
                              key={department.departmentId || department._id || index}
                              direction="row"
                              justifyContent="space-between"
                              alignItems="center"
                              spacing={2}
                              sx={{
                                py: 1,
                                px: 1.5,
                                borderRadius: 1.5,
                                bgcolor: 'action.hover',
                                width: '100%',
                              }}
                            >
                              <Typography
                                sx={{
                                  flex: 1,
                                  minWidth: 0,
                                }}
                              >
                                {department.departmentName}
                              </Typography>

                              <Chip
                                label={department.status?.replace('_', ' ') || 'PENDING'}
                                size="small"
                                sx={getStatusChipSx(department.status)}
                              />
                            </Stack>
                          ))}
                        </Stack>
                      </Box>
                    )}
                </Paper>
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
          onPageChange={(page) => setQueueParams((previous) => ({ ...previous, page }))}
          onPageSizeChange={(limit) =>
            setQueueParams((previous) => ({ ...previous, limit, page: 1 }))
          }
          onSearchChange={(search) =>
            setQueueParams((previous) => ({ ...previous, search, page: 1 }))
          }
          onStatusFilterChange={(status) =>
            setQueueParams((previous) => ({ ...previous, status, page: 1 }))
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
          onSearchChange={(search) =>
            setAccountsParams((previous) => ({ ...previous, search, page: 1 }))
          }
          onPageChange={(page) => setAccountsParams((previous) => ({ ...previous, page }))}
          onPageSizeChange={(limit) =>
            setAccountsParams((previous) => ({ ...previous, limit, page: 1 }))
          }
          onUpdateDues={canAccountsAct ? handleAccountsDuesUpdate : undefined}
        />
      )}
    </Box>
  );
}
