import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';

import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import PendingActionsRoundedIcon from '@mui/icons-material/PendingActionsRounded';
import AccountBalanceOutlinedIcon from '@mui/icons-material/AccountBalanceOutlined';

import { clearanceApi } from '@/api/clearance';
import { useRequest } from '@/hooks/useRequest';

const COLORS = {
  primary: '#3662E3',
  navy: '#2741AE',
  text: '#0B0F1D',
  secondary: '#4D5562',
  border: '#E6E8EC',
  softBlue: '#EFF2FD',
  background: '#FEFAF6',
};

const getStatusDetails = (status) => {
  switch (status) {
    case 'CLEAR':
      return {
        label: 'Cleared',
        color: 'success',
      };

    case 'NOT_CLEAR':
      return {
        label: 'Not Clear',
        color: 'error',
      };

    default:
      return {
        label: 'Pending',
        color: 'warning',
      };
  }
};

const SummaryCard = ({ title, value, subtitle, icon, color, background }) => (
  <Paper
    variant="outlined"
    sx={{
      height: '100%',
      p: 2.5,
      borderRadius: 3,
      borderColor: COLORS.border,
      bgcolor: '#FFFFFF',
    }}
  >
    <Stack spacing={2}>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{ width: '100%' }}
      >
        <Typography variant="body2" fontWeight={600} color={COLORS.secondary}>
          {title}
        </Typography>

        <Box
          sx={{
            width: 40,
            height: 40,
            borderRadius: 2,
            display: 'grid',
            placeItems: 'center',
            color,
            bgcolor: background,
            ml: 'auto',
            flexShrink: 0,
          }}
        >
          {icon}
        </Box>
      </Stack>

      <Box>
        <Typography
          sx={{
            fontSize: 28,
            lineHeight: 1.2,
            fontWeight: 700,
            color: COLORS.text,
          }}
        >
          {value}
        </Typography>

        <Typography variant="caption" color={COLORS.secondary}>
          {subtitle}
        </Typography>
      </Box>
    </Stack>
  </Paper>
);

const StudentClearanceTab = ({ studentId, instituteId }) => {
  const navigate = useNavigate();
  const [clearance, setClearance] = useState(null);

  const { run: getClearance, loading, error } = useRequest(clearanceApi.getStudentClearance);

  const loadClearance = useCallback(async () => {
    if (!studentId) return;

    const data = await getClearance(studentId, instituteId);
    setClearance(data);
  }, [studentId, instituteId, getClearance]);

  useEffect(() => {
    let isActive = true;

    if (!studentId) {
      return () => {
        isActive = false;
      };
    }

    getClearance(studentId, instituteId)
      .then((data) => {
        if (isActive) {
          setClearance(data);
        }
      })
      .catch(() => {
        if (isActive) {
          setClearance(null);
        }
      });

    return () => {
      isActive = false;
    };
  }, [studentId, instituteId, getClearance]);

  const handleRetry = async () => {
    try {
      await loadClearance();
    } catch {
      // The request hook exposes the error state.
    }
  };

  if (loading && !clearance) {
    return (
      <Box
        sx={{
          minHeight: 240,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 1.5,
        }}
      >
        <CircularProgress size={30} />
        <Typography variant="body2" color={COLORS.secondary}>
          Loading clearance information...
        </Typography>
      </Box>
    );
  }

  if (error && !clearance) {
    return (
      <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3, borderColor: COLORS.border }}>
        <Alert
          severity="error"
          action={
            <Button
              color="inherit"
              size="small"
              startIcon={<RefreshOutlinedIcon />}
              onClick={handleRetry}
            >
              Retry
            </Button>
          }
        >
          {error.message || 'Unable to load student clearance details.'}
        </Alert>
      </Paper>
    );
  }

  if (!clearance) {
    return (
      <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3, borderColor: COLORS.border }}>
        <Alert severity="info">No clearance information available.</Alert>
      </Paper>
    );
  }

  const applications = Array.isArray(clearance.applications) ? clearance.applications : [];

  const latestApplication = applications[0];

  const departmentStatuses = Array.isArray(latestApplication?.departmentWiseStatus)
    ? latestApplication.departmentWiseStatus
    : [];

  const clearedCount = departmentStatuses.filter((item) => item.status === 'CLEAR').length;

  const totalCount = departmentStatuses.length;

  const pendingCount = departmentStatuses.filter((item) => item.status !== 'CLEAR').length;

  const overallStatus = latestApplication?.overallStatus || 'PENDING';
  const overallDetails = getStatusDetails(overallStatus);

  const clearanceProgress = totalCount > 0 ? (clearedCount / totalCount) * 100 : 0;

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'stretch', sm: 'center' }}
        spacing={2}
        sx={{
          width: '100%',
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr auto' },
          alignItems: 'center',
        }}
      >
        <Box>
          <Typography
            sx={{
              fontSize: 20,
              fontWeight: 700,
              color: COLORS.text,
            }}
          >
            Student Clearance
          </Typography>

          <Typography variant="body2" color={COLORS.secondary} sx={{ mt: 0.5 }}>
            Track department-wise clearance status and progress.
          </Typography>
        </Box>

        <Button
          variant="outlined"
          size="medium"
          startIcon={
            loading ? <CircularProgress size={16} color="inherit" /> : <RefreshOutlinedIcon />
          }
          onClick={handleRetry}
          disabled={loading}
          sx={{
            minWidth: 112,
            height: 40,
            borderRadius: 5,
            textTransform: 'none',
            fontWeight: 600,
            borderColor: COLORS.border,
            color: COLORS.navy,
            justifySelf: 'end',
          }}
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </Button>
      </Stack>

      {error && (
        <Alert severity="warning" sx={{ borderRadius: 2 }}>
          Unable to refresh the latest clearance information.
        </Alert>
      )}

      {!latestApplication ? (
        <Paper
          variant="outlined"
          sx={{
            p: { xs: 3, sm: 5 },
            textAlign: 'center',
            borderRadius: 3,
            borderColor: COLORS.border,
          }}
        >
          <Box
            sx={{
              width: 56,
              height: 56,
              mx: 'auto',
              mb: 2,
              borderRadius: 3,
              display: 'grid',
              placeItems: 'center',
              bgcolor: COLORS.softBlue,
              color: COLORS.primary,
            }}
          >
            <DescriptionOutlinedIcon sx={{ fontSize: 28 }} />
          </Box>

          <Typography variant="h6" fontWeight={700} color={COLORS.text}>
            No Clearance Application Found
          </Typography>

          <Typography
            variant="body2"
            color={COLORS.secondary}
            sx={{ mt: 1, maxWidth: 440, mx: 'auto', lineHeight: 1.7 }}
          >
            No transfer certificate clearance application has been submitted for this student yet.
          </Typography>
        </Paper>
      ) : (
        <>
          <Paper
            variant="outlined"
            sx={{
              p: { xs: 2, sm: 3 },
              borderRadius: 3,
              borderColor: COLORS.border,
            }}
          >
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              justifyContent="space-between"
              alignItems={{ xs: 'flex-start', sm: 'center' }}
              spacing={2}
              sx={{
                width: '100%',
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr auto' },
                alignItems: 'center',
              }}
            >
              <Box>
                <Typography variant="body2" fontWeight={600} color={COLORS.secondary}>
                  Overall Clearance Status
                </Typography>

                <Typography
                  sx={{
                    mt: 0.75,
                    fontSize: 24,
                    fontWeight: 700,
                    color: COLORS.text,
                  }}
                >
                  {overallDetails.label}
                </Typography>

                <Typography variant="body2" color={COLORS.secondary} sx={{ mt: 0.75 }}>
                  Leaving Year:{' '}
                  {latestApplication.leavingYear || latestApplication.lastClassAttended || '—'}
                  {' · '}Reason: {latestApplication.leavingReason || '—'}
                  {latestApplication.courseCompletionStatus
                    ? ` · ${
                        latestApplication.courseCompletionStatus === 'COURSE_COMPLETED'
                          ? 'Course Completed'
                          : 'Course Incompleted'
                      }`
                    : ''}
                </Typography>
              </Box>

              <Chip
                label={overallDetails.label}
                color={overallDetails.color}
                variant="outlined"
                sx={{
                  justifySelf: 'end',
                  height: 32,
                  fontWeight: 600,
                  borderRadius: 5,
                  px: 0.5,
                }}
              />
            </Stack>

            <Box sx={{ mt: 3 }}>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{ mb: 1 }}
              >
                <Typography variant="body2" fontWeight={600}>
                  Clearance Progress
                </Typography>

                <Typography variant="body2" fontWeight={700} color={COLORS.navy}>
                  {Math.round(clearanceProgress)}%
                </Typography>
              </Stack>

              <LinearProgress
                variant="determinate"
                value={clearanceProgress}
                sx={{
                  height: 8,
                  borderRadius: 5,
                  bgcolor: '#E9EDF7',
                  '& .MuiLinearProgress-bar': {
                    borderRadius: 5,
                    bgcolor: COLORS.primary,
                  },
                }}
              />
            </Box>
          </Paper>

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <SummaryCard
                title="Departments Cleared"
                value={`${clearedCount}/${totalCount}`}
                subtitle="Completed department clearances"
                icon={<CheckCircleOutlineRoundedIcon />}
                color="#24834A"
                background="#EAF6EE"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <SummaryCard
                title="Pending Departments"
                value={pendingCount}
                subtitle="Awaiting clearance updates"
                icon={<PendingActionsRoundedIcon />}
                color="#B7791F"
                background="#FFF5E5"
              />
            </Grid>
          </Grid>

          <Paper
            variant="outlined"
            sx={{
              borderRadius: 3,
              borderColor: COLORS.border,
              overflow: 'hidden',
            }}
          >
            <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
              <Stack direction="row" alignItems="center" spacing={1.5}>
                <Box
                  sx={{
                    width: 38,
                    height: 38,
                    borderRadius: 2,
                    display: 'grid',
                    placeItems: 'center',
                    bgcolor: COLORS.softBlue,
                    color: COLORS.primary,
                    flexShrink: 0,
                  }}
                >
                  <AccountBalanceOutlinedIcon />
                </Box>

                <Box>
                  <Typography variant="subtitle1" fontWeight={700}>
                    Department-wise Status
                  </Typography>

                  <Typography variant="body2" color={COLORS.secondary}>
                    Live clearance updates received from departments.
                  </Typography>
                </Box>
              </Stack>
            </Box>

            <Divider sx={{ borderColor: COLORS.border }} />

            {departmentStatuses.length === 0 ? (
              <Box sx={{ p: 3, textAlign: 'center' }}>
                <Typography variant="body2" color={COLORS.secondary}>
                  No department clearance records found.
                </Typography>
              </Box>
            ) : (
              <Stack divider={<Divider sx={{ borderColor: COLORS.border }} />}>
                {departmentStatuses.map((item, index) => {
                  const status = getStatusDetails(item.status);

                  return (
                    <Stack
                      key={item.itemId || item.departmentId || index}
                      direction={{ xs: 'column', sm: 'row' }}
                      justifyContent="space-between"
                      alignItems={{ xs: 'flex-start', sm: 'center' }}
                      spacing={1.5}
                      sx={{
                        px: { xs: 2, sm: 2.5 },
                        py: 2,
                        transition: 'background-color 0.2s ease',
                        '&:hover': {
                          bgcolor: '#FAFBFD',
                        },
                      }}
                    >
                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Typography
                          fontWeight={600}
                          color={COLORS.text}
                          sx={{ overflowWrap: 'anywhere' }}
                        >
                          {item.departmentName || 'Department'}
                        </Typography>

                        <Typography
                          variant="body2"
                          color={COLORS.secondary}
                          sx={{ mt: 0.5, overflowWrap: 'anywhere' }}
                        >
                          {item.remark || 'No remarks available'}
                        </Typography>
                      </Box>

                      <Chip
                        label={status.label}
                        color={status.color}
                        variant="outlined"
                        size="small"
                        sx={{
                          minWidth: 88,
                          height: 28,
                          fontWeight: 600,
                          borderRadius: 5,
                          flexShrink: 0,
                        }}
                      />
                    </Stack>
                  );
                })}
              </Stack>
            )}
          </Paper>

          <Paper
            variant="outlined"
            sx={{
              p: { xs: 2, sm: 2.5 },
              borderRadius: 3,
              borderColor: COLORS.border,
            }}
          >
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              justifyContent="space-between"
              alignItems={{ xs: 'flex-start', sm: 'center' }}
              spacing={2}
              sx={{
                width: '100%',
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr auto' },
                alignItems: 'center',
              }}
            >
              <Stack direction="row" alignItems="center" spacing={1.5}>
                <Box
                  sx={{
                    width: 42,
                    height: 42,
                    borderRadius: 2,
                    display: 'grid',
                    placeItems: 'center',
                    bgcolor: COLORS.softBlue,
                    color: COLORS.primary,
                    flexShrink: 0,
                  }}
                >
                  <DescriptionOutlinedIcon />
                </Box>

                <Box>
                  <Typography fontWeight={700} color={COLORS.text}>
                    Transfer Certificate
                  </Typography>

                  <Typography variant="body2" color={COLORS.secondary} sx={{ mt: 0.5 }}>
                    TC generation is handled through the Transfer Certificate module.
                  </Typography>
                </Box>
              </Stack>

              <Button
                variant="outlined"
                startIcon={<DescriptionOutlinedIcon />}
                onClick={() => navigate('/tc')}
                sx={{
                  minWidth: 132,
                  height: 40,
                  borderRadius: 5,
                  textTransform: 'none',
                  fontWeight: 600,
                  flexShrink: 0,
                }}
              >
                Open TC Module
              </Button>
            </Stack>
          </Paper>
        </>
      )}
    </Stack>
  );
};

export default StudentClearanceTab;
