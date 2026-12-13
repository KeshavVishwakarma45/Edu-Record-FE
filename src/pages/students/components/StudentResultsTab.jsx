import { useList } from '@/hooks/useList';
import { resultsApi } from '@/api/results';

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  Stack,
  Typography,
} from '@mui/material';

import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';

const formatDate = (value) => {
  if (!value) return '—';

  const datePart = String(value).slice(0, 10);
  const [year, month, day] = datePart.split('-');

  if (!year || !month || !day) return '—';

  return `${day}/${month}/${year}`;
};

const getStatusColor = (status) => {
  switch (status) {
    case 'Pass':
      return 'success';
    case 'ATKT':
      return 'warning';
    case 'Fail':
      return 'error';
    case 'Absent':
      return 'default';
    case 'Withheld':
      return 'info';
    case 'Result awaited':
      return 'default';
    default:
      return 'default';
  }
};

const StudentResultsTab = ({ studentId }) => {
  const list = useList(resultsApi.list, {
    page: 1,
    limit: 100,
    sort: '-resultDate',
    studentId,
  });

  if (!studentId) {
    return <Alert severity="warning">Student information is not available.</Alert>;
  }

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        spacing={2}
        sx={{ mb: 2 }}
      >
        <Box>
          <Typography variant="h6" fontWeight={600}>
            Academic Results
          </Typography>
          <Typography variant="body2" color="text.secondary">
            View examination results and academic performance.
          </Typography>
        </Box>

        <Button
          variant="outlined"
          startIcon={<RefreshOutlinedIcon />}
          onClick={list.reload}
          disabled={list.loading}
        >
          Refresh
        </Button>
      </Stack>

      {list.loading ? (
        <Box display="flex" justifyContent="center" py={5}>
          <CircularProgress size={30} />
        </Box>
      ) : list.error ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={list.reload}>
              Retry
            </Button>
          }
        >
          {list.error.message || 'Unable to load student results.'}
        </Alert>
      ) : list.rows.length === 0 ? (
        <Alert severity="info">No academic result records are available for this student.</Alert>
      ) : (
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            Total result records: {list.total}
          </Typography>

          <Grid container spacing={2}>
            {list.rows.map((result) => (
              <Grid size={{ xs: 12, md: 6 }} key={result._id}>
                <Card variant="outlined">
                  <CardContent>
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="flex-start"
                      spacing={1}
                    >
                      <Box>
                        <Typography variant="subtitle1" fontWeight={600}>
                          {result.examTerm || 'Examination'}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Academic Session: {result.session || '—'}
                        </Typography>
                      </Box>

                      <Chip
                        size="small"
                        label={result.resultStatus || 'Unknown'}
                        color={getStatusColor(result.resultStatus)}
                        variant="outlined"
                      />
                    </Stack>

                    <Divider sx={{ my: 2 }} />

                    <Stack spacing={1}>
                      <Box>
                        <Typography variant="body2" color="text.secondary">
                          Result Date
                        </Typography>
                        <Typography variant="body2" fontWeight={500}>
                          {formatDate(result.resultDate)}
                        </Typography>
                      </Box>

                      {result.division && (
                        <Box>
                          <Typography variant="body2" color="text.secondary">
                            Division
                          </Typography>
                          <Typography variant="body2" fontWeight={500}>
                            {result.division}
                          </Typography>
                        </Box>
                      )}

                      {result.cgpa !== null && result.cgpa !== undefined && (
                        <Box>
                          <Typography variant="body2" color="text.secondary">
                            CGPA
                          </Typography>
                          <Typography variant="body2" fontWeight={500}>
                            {result.cgpa}
                          </Typography>
                        </Box>
                      )}

                      {result.resultStatus === 'ATKT' && (
                        <Box>
                          <Typography variant="body2" color="text.secondary">
                            ATKT Subjects
                          </Typography>

                          {result.atktSubjects?.length > 0 ? (
                            <Stack
                              direction="row"
                              spacing={1}
                              useFlexGap
                              flexWrap="wrap"
                              sx={{ mt: 0.5 }}
                            >
                              {result.atktSubjects.map((subject, index) => (
                                <Chip
                                  key={`${subject}-${index}`}
                                  label={subject}
                                  size="small"
                                  color="warning"
                                  variant="outlined"
                                />
                              ))}
                            </Stack>
                          ) : (
                            <Typography variant="body2">No subject details available.</Typography>
                          )}
                        </Box>
                      )}
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Stack>
      )}
    </Box>
  );
};

export default StudentResultsTab;
