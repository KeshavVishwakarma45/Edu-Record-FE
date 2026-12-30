import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import { tcsApi } from '@/api/tcs';
import { PERMISSIONS } from '@/constants/permissions';
import { useAuth } from '@/hooks/useAuth';
import { useNotify } from '@/hooks/useNotify';
import { formatDate } from '@/utils/format';

const STATUS_COLORS = {
  draft: 'default',
  submitted: 'warning',
  pending_approval: 'warning',
  approved: 'success',
  rejected: 'error',
  issued: 'info',
  cancelled: 'default',
};

const StudentTCTab = ({ studentId, instituteId }) => {
  const { can } = useAuth();
  const notify = useNotify();

  const canReadTC = can(PERMISSIONS.TC_READ);
  const canIssueTC = can(PERMISSIONS.TC_ISSUE);

  const [tcs, setTcs] = useState([]);
  const [loading, setLoading] = useState(Boolean(studentId && canReadTC));
  const [error, setError] = useState('');
  const [pdfLoadingId, setPdfLoadingId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const loadTCs = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    if (!studentId || !canReadTC) return undefined;

    let active = true;

    tcsApi
      .list({
        studentId,
        page: 1,
        limit: 20,
        sort: '-createdAt',
      })
      .then((result) => {
        if (!active) return;
        setTcs(Array.isArray(result?.rows) ? result.rows : []);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Unable to load transfer certificates.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [studentId, canReadTC, reloadKey]);

  const handleViewPdf = async (tc) => {
    const tcId = tc._id || tc.id;
    if (!tcId) return;

    setPdfLoadingId(tcId);
    try {
      const blob = await tcsApi.getPdf(tcId, instituteId || tc.instituteId);
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      notify.error(err?.message || 'Unable to load TC PDF.');
    } finally {
      setPdfLoadingId(null);
    }
  };

  return (
    <Paper
      variant="outlined"
      sx={{
        p: { xs: 2, sm: 3 },
        borderRadius: 3,
        borderColor: '#E6E8EC',
        bgcolor: '#FFFFFF',
      }}
    >
      <Stack spacing={2.5}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1.5}>
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <Box
              sx={{
                width: 42,
                height: 42,
                borderRadius: 2,
                display: 'grid',
                placeItems: 'center',
                bgcolor: '#EFF2FD',
                color: '#3662E3',
                flexShrink: 0,
              }}
            >
              <DescriptionOutlinedIcon />
            </Box>

            <Box>
              <Typography variant="h6" sx={{ fontSize: 18, fontWeight: 700, color: '#0B0F1D' }}>
                Transfer Certificate
              </Typography>
              <Typography variant="body2" sx={{ color: '#4D5562', mt: 0.25 }}>
                View the student&apos;s transfer certificate records.
              </Typography>
            </Box>
          </Stack>

          {canReadTC && (
            <Button
              size="small"
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={loadTCs}
              disabled={loading}
            >
              Refresh
            </Button>
          )}
        </Stack>

        {!canReadTC ? (
          <Alert severity="info" icon={<InfoOutlinedIcon fontSize="inherit" />}>
            You do not have permission to view Transfer Certificate records.
          </Alert>
        ) : loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress size={28} />
          </Box>
        ) : error ? (
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={loadTCs}>
                Retry
              </Button>
            }
          >
            {error}
          </Alert>
        ) : tcs.length === 0 ? (
          <Alert
            severity="info"
            icon={<InfoOutlinedIcon fontSize="inherit" />}
            sx={{
              borderRadius: 2,
              border: '1px solid #D9E3FC',
              bgcolor: '#F5F7FE',
              color: '#2741AE',
              alignItems: 'center',
              '& .MuiAlert-icon': {
                color: '#3662E3',
              },
            }}
          >
            No Transfer Certificate record is available for this student yet.
          </Alert>
        ) : (
          <Stack spacing={1.5}>
            {tcs.map((tc) => {
              const tcId = tc._id || tc.id;
              const status = String(tc.status || '').toLowerCase();
              const canDownloadPdf = canIssueTC && (status === 'approved' || status === 'issued');

              return (
                <Paper
                  key={tcId}
                  variant="outlined"
                  sx={{ p: 2, borderRadius: 2, borderColor: '#E6E8EC' }}
                >
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                    spacing={1.5}
                  >
                    <Stack spacing={0.5}>
                      <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap">
                        <Typography fontWeight={700}>
                          {tc.refNo || 'Reference No. Pending'}
                        </Typography>
                        <Chip
                          size="small"
                          label={status.replaceAll('_', ' ') || 'unknown'}
                          color={STATUS_COLORS[status] || 'default'}
                        />
                      </Stack>

                      <Typography variant="body2" color="text.secondary">
                        Book Serial: {tc.bookSerial ?? '—'} · Created: {formatDate(tc.createdAt)}
                        {tc.issueDate || tc.issuedAt
                          ? ` · Issued On: ${formatDate(tc.issueDate || tc.issuedAt)}`
                          : ''}
                        {tc.reprintCount > 0 ? ` · Reprints: ${tc.reprintCount}` : ''}
                      </Typography>

                      {(tc.reasonForLeaving || tc.conduct) && (
                        <Typography variant="body2" color="text.secondary">
                          {tc.reasonForLeaving ? `Reason: ${tc.reasonForLeaving}` : ''}
                          {tc.reasonForLeaving && tc.conduct ? ' · ' : ''}
                          {tc.conduct ? `Conduct: ${tc.conduct}` : ''}
                        </Typography>
                      )}

                      {tc.rejectionReason && (
                        <Typography variant="body2" color="error.main">
                          Rejection Reason: {tc.rejectionReason}
                        </Typography>
                      )}

                      {tc.cancellationReason && (
                        <Typography variant="body2" color="error.main">
                          Cancellation Reason: {tc.cancellationReason}
                        </Typography>
                      )}
                    </Stack>

                    {canDownloadPdf && (
                      <Button
                        size="small"
                        variant="contained"
                        startIcon={<PictureAsPdfOutlinedIcon />}
                        onClick={() => handleViewPdf(tc)}
                        disabled={pdfLoadingId === tcId}
                      >
                        {pdfLoadingId === tcId ? 'Loading...' : 'View TC PDF'}
                      </Button>
                    )}
                  </Stack>
                </Paper>
              );
            })}
          </Stack>
        )}
      </Stack>
    </Paper>
  );
};

export default StudentTCTab;
