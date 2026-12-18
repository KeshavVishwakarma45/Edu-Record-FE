import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  FormControl,
  Grid,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';

import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import PageHeader from '@/components/PageHeader';

import { coursesApi } from '@/api/courses';
import { studentsApi } from '@/api/students';
import { resultsApi } from '@/api/results';

import { useAuth } from '@/hooks/useAuth';
import { useNotify } from '@/hooks/useNotify';

import { PERMISSIONS } from '@/constants/permissions';
import { ALL_INSTITUTES } from '@/api/client';

const RESULT_STATUSES = [
  { value: 'Pass', label: 'Pass' },
  { value: 'ATKT', label: 'ATKT' },
  { value: 'Fail', label: 'Fail' },
  { value: 'Absent', label: 'Absent' },
  { value: 'Withheld', label: 'Withheld' },
  { value: 'Result awaited', label: 'Result awaited' },
];

const SUMMARY_ITEMS = [
  { key: 'total', label: 'Total Students', color: 'text.primary' },
  { key: 'pass', label: 'Passed', color: 'success.main' },
  { key: 'atkt', label: 'ATKT', color: 'warning.dark' },
  { key: 'fail', label: 'Failed', color: 'error.main' },
];

const EMPTY_SUMMARY = {
  total: 0,
  pass: 0,
  atkt: 0,
  fail: 0,
};

const getToday = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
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
      return 'secondary';
    default:
      return 'default';
  }
};

const getEntityId = (value) => {
  if (value && typeof value === 'object') {
    return value._id || value.id || '';
  }

  return value || '';
};

async function loadAllPages(apiFunction, filters = {}) {
  const limit = 100;
  let page = 1;
  let total = 0;
  const allRows = [];

  do {
    const response = await apiFunction({
      ...filters,
      page,
      limit,
    });

    const rows = response?.rows;

    if (!Array.isArray(rows)) {
      throw new Error('Invalid list response received from the server.');
    }

    allRows.push(...rows);
    total = Number(response.total ?? allRows.length);

    if (!Number.isFinite(total) || total < 0) {
      throw new Error('Invalid pagination information received from the server.');
    }

    if (rows.length === 0) break;

    page += 1;
  } while (allRows.length < total);

  return allRows;
}

const sectionCardSx = {
  borderRadius: 3,
  borderColor: 'divider',
  boxShadow: 'none',
};

const fieldLabelSx = {
  mb: 0.8,
  fontSize: 13,
  fontWeight: 600,
  color: 'text.primary',
};

export default function ResultsPage() {
  const notify = useNotify();
  const { selectedInstitute, can } = useAuth();

  const instituteId = selectedInstitute?.id;
  const allInstitutes = instituteId === ALL_INSTITUTES;

  const canReadResults = can(PERMISSIONS.STUDENT_READ) && can(PERMISSIONS.INWARD_READ);
  const canWriteResults = can(PERMISSIONS.STUDENT_WRITE) && can(PERMISSIONS.INWARD_MANAGE);

  const [courses, setCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [coursesError, setCoursesError] = useState('');

  const [filters, setFilters] = useState({
    courseId: '',
    examTerm: '',
    session: 'Jun 2026',
    resultDate: getToday(),
  });

  const [students, setStudents] = useState([]);
  const [summary, setSummary] = useState(EMPTY_SUMMARY);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [bulkStatus, setBulkStatus] = useState('Pass');

  const loadRequestId = useRef(0);

  const selectedCourse = useMemo(
    () => courses.find((course) => course._id === filters.courseId),
    [courses, filters.courseId],
  );

  const availableTerms = selectedCourse?.examTerms ?? [];

  useEffect(() => {
    let active = true;

    async function loadCourses() {
      if (!instituteId || allInstitutes || !canReadResults) {
        setCourses([]);
        setCoursesLoading(false);
        return;
      }

      setCoursesLoading(true);
      setCoursesError('');

      try {
        const response = await coursesApi.list({
          page: 1,
          limit: 100,
          sort: 'name',
        });

        if (!active) return;

        const rows = response?.rows;

        if (!Array.isArray(rows)) {
          throw new Error('Invalid courses response received from the server.');
        }

        setCourses(rows);

        setFilters((previous) => {
          const nextCourse = rows.find((course) => course._id === previous.courseId) || rows[0];

          return {
            ...previous,
            courseId: nextCourse?._id ?? '',
            examTerm: nextCourse?.examTerms?.includes(previous.examTerm)
              ? previous.examTerm
              : (nextCourse?.examTerms?.[0] ?? ''),
          };
        });
      } catch (requestError) {
        if (!active) return;
        setCoursesError(requestError.message || 'Unable to load courses.');
      } finally {
        if (active) setCoursesLoading(false);
      }
    }

    void loadCourses();

    return () => {
      active = false;
    };
  }, [instituteId, allInstitutes, canReadResults]);

  const loadRegister = useCallback(async () => {
    const requestId = ++loadRequestId.current;

    if (
      !instituteId ||
      allInstitutes ||
      !canReadResults ||
      !filters.courseId ||
      !filters.examTerm ||
      !filters.session.trim()
    ) {
      setStudents([]);
      setSummary(EMPTY_SUMMARY);
      setLoading(false);
      setError('');
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    try {
      const query = {
        courseId: filters.courseId,
        examTerm: filters.examTerm,
        session: filters.session.trim(),
      };

      const [studentRows, resultRows, summaryRows] = await Promise.all([
        loadAllPages(studentsApi.list, {
          courseId: filters.courseId,
          sort: 'name',
        }),
        loadAllPages(resultsApi.list, {
          ...query,
          sort: '-resultDate',
        }),
        resultsApi.summary(query),
      ]);

      if (requestId !== loadRequestId.current) return;

      const resultsByStudent = new Map(
        resultRows.map((result) => [String(getEntityId(result.studentId)), result]),
      );

      const mappedStudents = studentRows.map((student) => {
        const existingResult = resultsByStudent.get(String(student._id));

        return {
          id: student._id,
          resultId: existingResult?._id ?? null,
          rollNumber: student.rollNo || student.scholarNo || '—',
          name: student.name,
          resultStatus: existingResult?.resultStatus ?? '',
          atktSubjects: Array.isArray(existingResult?.atktSubjects)
            ? existingResult.atktSubjects
            : [],
        };
      });

      setStudents(mappedStudents);

      const matchingSummary = Array.isArray(summaryRows)
        ? summaryRows.find(
            (item) =>
              String(getEntityId(item.courseId)) === String(filters.courseId) &&
              item.examTerm === filters.examTerm &&
              item.session === filters.session.trim(),
          )
        : null;

      setSummary(
        matchingSummary
          ? {
              total: matchingSummary.total ?? 0,
              pass: matchingSummary.pass ?? 0,
              atkt: matchingSummary.atkt ?? 0,
              fail: matchingSummary.fail ?? 0,
            }
          : EMPTY_SUMMARY,
      );
    } catch (requestError) {
      if (requestId !== loadRequestId.current) return;

      setStudents([]);
      setSummary(EMPTY_SUMMARY);
      setError(requestError.message || 'Unable to load result register.');
    } finally {
      if (requestId === loadRequestId.current) {
        setLoading(false);
      }
    }
  }, [
    instituteId,
    allInstitutes,
    canReadResults,
    filters.courseId,
    filters.examTerm,
    filters.session,
  ]);

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      void loadRegister();
    }, 0);

    return () => {
      window.clearTimeout(timerId);
      loadRequestId.current += 1;
    };
  }, [loadRegister]);

  const handleCourseChange = (event) => {
    const courseId = event.target.value;
    const course = courses.find((item) => item._id === courseId);

    setFilters((previous) => ({
      ...previous,
      courseId,
      examTerm: course?.examTerms?.[0] ?? '',
    }));

    setMessage('');
    setError('');
  };

  const handleFilterChange = (field, value) => {
    setFilters((previous) => ({
      ...previous,
      [field]: value,
    }));

    setMessage('');
    setError('');
  };

  const handleStudentChange = (studentId, field, value) => {
    setStudents((previous) =>
      previous.map((student) => {
        if (student.id !== studentId) return student;

        const updatedStudent = {
          ...student,
          [field]: value,
        };

        if (field === 'resultStatus' && value !== 'ATKT') {
          updatedStudent.atktSubjects = [];
        }

        return updatedStudent;
      }),
    );

    setMessage('');
  };

  const handleBulkApply = () => {
    if (!bulkStatus) return;

    setStudents((previous) =>
      previous.map((student) => {
        if (student.resultStatus) return student;

        return {
          ...student,
          resultStatus: bulkStatus,
          atktSubjects: [],
        };
      }),
    );

    setMessage('Status applied to all empty result rows.');
    setError('');
  };

  const handleSave = async () => {
    if (!canWriteResults) {
      setError('You do not have permission to create or update results.');
      return;
    }

    if (!filters.courseId || !filters.examTerm || !filters.session.trim()) {
      setError('Please select Course, Exam Term and Exam Session.');
      return;
    }

    if (!filters.resultDate) {
      setError('Please select the result date.');
      return;
    }

    if (students.length === 0) {
      setError('No students are available for this course.');
      return;
    }

    const rowsToSave = students.filter((student) => Boolean(student.resultStatus));

    if (rowsToSave.length === 0) {
      setError('Please enter a result for at least one student.');
      return;
    }

    const invalidAtktRows = rowsToSave.filter(
      (student) => student.resultStatus === 'ATKT' && student.atktSubjects.length === 0,
    );

    if (invalidAtktRows.length > 0) {
      setError('Please enter ATKT subjects for every ATKT student being saved.');
      return;
    }

    setSaving(true);
    setError('');
    setMessage('');

    try {
      for (const student of rowsToSave) {
        const payload = {
          resultStatus: student.resultStatus,
          atktSubjects: student.resultStatus === 'ATKT' ? student.atktSubjects : [],
          resultDate: filters.resultDate,
        };

        if (student.resultId) {
          await resultsApi.update(student.resultId, payload);
        } else {
          await resultsApi.create({
            studentId: student.id,
            courseId: filters.courseId,
            examTerm: filters.examTerm,
            session: filters.session.trim(),
            ...payload,
          });
        }
      }

      setMessage(`Results saved successfully for ${rowsToSave.length} student(s).`);

      await loadRegister();
      notify.success('Results saved successfully.');
    } catch (requestError) {
      const errorMessage = requestError.message || 'Unable to save results. Please try again.';
      setError(errorMessage);
      notify.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  if (!canReadResults) {
    return (
      <Box>
        <PageHeader title="Results" />
        <Alert severity="warning">
          Results viewing requires both Student Read and Inward Read permissions. Please contact
          your administrator.
        </Alert>
      </Box>
    );
  }

  if (allInstitutes) {
    return (
      <Box>
        <PageHeader title="Results" />
        <Alert severity="info">
          Please select one actual institute from the institute switcher before opening Results.
          Result creation and updates require a single institute.
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ width: '100%' }}>
      <PageHeader
        title="Results"
        subtitle="Manage examination results, review student performance and update result statuses."
      />

      <Stack spacing={2.5}>
        {/* Exam filters */}
        <Card variant="outlined" sx={sectionCardSx}>
          <CardContent sx={{ p: { xs: 2, sm: 2.5 }, '&:last-child': { pb: 2.5 } }}>
            <Stack spacing={2}>
              <Box>
                <Typography variant="subtitle1" fontWeight={700}>
                  Examination details
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Select the course and examination session to load its result register.
                </Typography>
              </Box>

              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <Typography sx={fieldLabelSx}>Course</Typography>
                  <FormControl fullWidth size="small">
                    <Select
                      value={filters.courseId}
                      onChange={handleCourseChange}
                      displayEmpty
                      disabled={coursesLoading || courses.length === 0}
                    >
                      <MenuItem value="">Select course</MenuItem>
                      {courses.map((course) => (
                        <MenuItem key={course._id} value={course._id}>
                          {course.name}
                          {course.branch ? ` - ${course.branch}` : ''}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <Typography sx={fieldLabelSx}>Exam term</Typography>
                  <FormControl fullWidth size="small">
                    <Select
                      value={filters.examTerm}
                      onChange={(event) => handleFilterChange('examTerm', event.target.value)}
                      displayEmpty
                      disabled={!availableTerms.length}
                    >
                      <MenuItem value="">Select exam term</MenuItem>
                      {availableTerms.map((term) => (
                        <MenuItem key={term} value={term}>
                          {term}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <Typography sx={fieldLabelSx}>Exam session</Typography>
                  <TextField
                    fullWidth
                    size="small"
                    value={filters.session}
                    placeholder="Example: Jun 2026"
                    onChange={(event) => handleFilterChange('session', event.target.value)}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <Typography sx={fieldLabelSx}>Result date</Typography>
                  <TextField
                    fullWidth
                    size="small"
                    type="date"
                    value={filters.resultDate}
                    onChange={(event) => handleFilterChange('resultDate', event.target.value)}
                    slotProps={{
                      htmlInput: {
                        max: getToday(),
                      },
                    }}
                  />
                </Grid>
              </Grid>
            </Stack>
          </CardContent>
        </Card>

        {coursesLoading && <Alert severity="info">Loading courses...</Alert>}

        {coursesError && (
          <Alert
            severity="error"
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() => {
                  setCoursesError('');
                  setCourses([]);
                  setFilters((previous) => ({
                    ...previous,
                    courseId: '',
                    examTerm: '',
                  }));
                }}
              >
                Reset
              </Button>
            }
          >
            {coursesError}
          </Alert>
        )}

        {courses.length === 0 && !coursesLoading && !coursesError && (
          <Alert severity="info">No courses found for this institute.</Alert>
        )}

        {/* Summary cards */}
        <Grid container spacing={2}>
          {SUMMARY_ITEMS.map((item) => (
            <Grid key={item.key} size={{ xs: 6, sm: 3 }}>
              <Card
                variant="outlined"
                sx={{
                  ...sectionCardSx,
                  height: '100%',
                }}
              >
                <CardContent
                  sx={{
                    minHeight: 112,
                    p: 2.25,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    '&:last-child': { pb: 2.25 },
                  }}
                >
                  <Typography variant="body2" color="text.secondary" fontWeight={600}>
                    {item.label}
                  </Typography>
                  <Typography
                    variant="h4"
                    fontWeight={700}
                    sx={{ color: item.color, lineHeight: 1.2 }}
                  >
                    {summary[item.key]}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* Result register */}
        <Card variant="outlined" sx={sectionCardSx}>
          <CardContent sx={{ p: 0 }}>
            {/* Register heading */}
            <Box
              sx={{
                px: { xs: 2, sm: 2.5 },
                py: 2,
                borderBottom: 1,
                borderColor: 'divider',
              }}
            >
              <Typography variant="subtitle1" fontWeight={700}>
                Result register
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Enter the result status for each student. Existing results can be updated.
              </Typography>
            </Box>

            {/* Bulk actions */}
            <Box
              sx={{
                px: { xs: 2, sm: 2.5 },
                py: 1.75,
                bgcolor: 'action.hover',
                borderBottom: 1,
                borderColor: 'divider',
                display: 'flex',
                justifyContent: 'flex-end',
              }}
            >
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                alignItems={{ xs: 'stretch', sm: 'center' }}
                spacing={1.5}
                sx={{ width: { xs: '100%', sm: 'auto' } }}
              >
                <Typography
                  variant="body2"
                  fontWeight={600}
                  sx={{
                    whiteSpace: 'nowrap',
                    display: 'flex',
                    alignItems: 'center',
                    minHeight: 40,
                    lineHeight: 1,
                  }}
                >
                  Set all empty rows to
                </Typography>

                <FormControl
                  size="small"
                  sx={{
                    width: { xs: '100%', sm: 180 },
                    '& .MuiOutlinedInput-root': {
                      height: 40,
                      borderRadius: 2,
                      bgcolor: 'background.paper',
                    },
                  }}
                >
                  <Select
                    value={bulkStatus}
                    onChange={(event) => setBulkStatus(event.target.value)}
                  >
                    {RESULT_STATUSES.map((status) => (
                      <MenuItem key={status.value} value={status.value}>
                        {status.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <Button
                  variant="outlined"
                  onClick={handleBulkApply}
                  disabled={loading || saving || students.length === 0}
                  sx={{
                    minWidth: 100,
                    height: 40,
                    flexShrink: 0,
                  }}
                >
                  Apply
                </Button>

                {loading && <CircularProgress size={22} />}
              </Stack>
            </Box>

            {error && (
              <Alert severity="error" onClose={() => setError('')} sx={{ m: 2 }}>
                {error}
              </Alert>
            )}

            {message && (
              <Alert severity="success" onClose={() => setMessage('')} sx={{ m: 2 }}>
                {message}
              </Alert>
            )}

            {/* Table */}
            <TableContainer sx={{ overflowX: 'auto' }}>
              <Table
                sx={{
                  minWidth: 900,
                  '& .MuiTableCell-root': {
                    px: 2,
                    py: 1.75,
                    verticalAlign: 'middle',
                    borderColor: 'divider',
                  },
                }}
              >
                <TableHead>
                  <TableRow
                    sx={{
                      bgcolor: 'action.hover',
                      '& .MuiTableCell-root': {
                        py: 1.5,
                        fontSize: 11,
                        fontWeight: 700,
                        color: 'text.secondary',
                        letterSpacing: 0.5,
                        whiteSpace: 'nowrap',
                      },
                    }}
                  >
                    <TableCell sx={{ width: 130 }}>ROLL NUMBER</TableCell>
                    <TableCell sx={{ minWidth: 210 }}>STUDENT</TableCell>
                    <TableCell sx={{ width: 210 }}>RESULT STATUS</TableCell>
                    <TableCell sx={{ minWidth: 300 }}>ATKT SUBJECTS</TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={4} align="center" sx={{ py: 6 }}>
                        <Stack alignItems="center" spacing={1}>
                          <CircularProgress size={28} />
                          <Typography variant="body2" color="text.secondary">
                            Loading students and results...
                          </Typography>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ) : error && students.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} align="center" sx={{ py: 5 }}>
                        <Typography variant="body2" color="text.secondary">
                          Unable to load the result register.
                        </Typography>
                        <Button onClick={loadRegister} sx={{ mt: 1 }}>
                          Retry
                        </Button>
                      </TableCell>
                    </TableRow>
                  ) : students.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} align="center" sx={{ py: 6 }}>
                        <Typography variant="body2" fontWeight={600}>
                          No students found
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          No students are available for the selected course.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    students.map((student) => {
                      return (
                        <TableRow
                          key={student.id}
                          hover
                          sx={{
                            '&:last-child td': { borderBottom: 0 },
                          }}
                        >
                          <TableCell>
                            <Typography variant="body2" fontWeight={600}>
                              {student.rollNumber}
                            </Typography>
                          </TableCell>

                          <TableCell>
                            <Stack spacing={0.75} alignItems="flex-start">
                              <Typography variant="body2" fontWeight={600}>
                                {student.name}
                              </Typography>

                              {student.resultId && (
                                <Chip
                                  size="small"
                                  label="Existing result"
                                  variant="outlined"
                                  color="info"
                                  sx={{
                                    height: 18,
                                    width: 'fit-content',
                                    fontSize: 10,
                                    fontWeight: 600,
                                    '& .MuiChip-label': {
                                      px: 0.75,
                                      lineHeight: 1,
                                    },
                                  }}
                                />
                              )}
                            </Stack>
                          </TableCell>

                          <TableCell>
                            <FormControl
                              fullWidth
                              size="small"
                              sx={{
                                '& .MuiSelect-select': {
                                  minHeight: '40px !important',
                                  boxSizing: 'border-box',
                                  display: 'flex',
                                  alignItems: 'center',
                                  py: '4px !important',
                                },
                              }}
                            >
                              <Select
                                displayEmpty
                                value={student.resultStatus}
                                disabled={saving}
                                onChange={(event) =>
                                  handleStudentChange(
                                    student.id,
                                    'resultStatus',
                                    event.target.value,
                                  )
                                }
                                renderValue={(value) => {
                                  const selectedStatus = RESULT_STATUSES.find(
                                    (item) => item.value === value,
                                  );

                                  if (!selectedStatus) {
                                    return (
                                      <Typography variant="body2" color="text.secondary">
                                        Select result
                                      </Typography>
                                    );
                                  }

                                  return (
                                    <Chip
                                      size="small"
                                      color={getStatusColor(value)}
                                      label={selectedStatus.label}
                                      variant="outlined"
                                      sx={{
                                        height: 26,
                                        minWidth: 76,
                                        fontWeight: 600,
                                        '& .MuiChip-label': {
                                          px: 1.25,
                                        },
                                      }}
                                    />
                                  );
                                }}
                              >
                                <MenuItem value="">Select result</MenuItem>
                                {RESULT_STATUSES.map((item) => (
                                  <MenuItem key={item.value} value={item.value}>
                                    {item.label}
                                  </MenuItem>
                                ))}
                              </Select>
                            </FormControl>
                          </TableCell>

                          <TableCell>
                            <TextField
                              fullWidth
                              size="small"
                              disabled={student.resultStatus !== 'ATKT' || saving}
                              value={student.atktSubjects.join(', ')}
                              placeholder="Enter subjects separated by commas"
                              onChange={(event) =>
                                handleStudentChange(
                                  student.id,
                                  'atktSubjects',
                                  event.target.value
                                    .split(',')
                                    .map((subject) => subject.trim())
                                    .filter(Boolean),
                                )
                              }
                              helperText={
                                student.resultStatus === 'ATKT'
                                  ? 'Example: Mathematics, Programming in C'
                                  : 'Only required for ATKT'
                              }
                              sx={{
                                '& .MuiInputBase-root': {
                                  minHeight: 40,
                                },
                                '& .MuiFormHelperText-root': {
                                  mx: 0,
                                  mt: 0.5,
                                  fontSize: 11,
                                },
                              }}
                            />
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            {/* Register footer */}
            <Box
              sx={{
                px: { xs: 2, sm: 2.5 },
                py: 2,
                borderTop: 1,
                borderColor: 'divider',
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr auto' },
                alignItems: 'center',
                gap: 1.5,
              }}
            >
              <Typography variant="body2" color="text.secondary">
                {students.length} students in this register
              </Typography>

              <Button
                variant="contained"
                startIcon={
                  saving ? <CircularProgress size={17} color="inherit" /> : <SaveOutlinedIcon />
                }
                onClick={handleSave}
                disabled={loading || saving || !canWriteResults || students.length === 0}
                sx={{
                  minWidth: 160,
                  height: 40,
                  justifySelf: { xs: 'stretch', sm: 'end' },
                  borderRadius: 5,
                  px: 3,
                }}
              >
                {saving ? 'Saving...' : 'Save results'}
              </Button>
            </Box>
          </CardContent>
        </Card>

        {!canWriteResults && (
          <Alert severity="info">
            You can view results, but your role does not have both Student Write and Inward Manage
            permissions. Saving is disabled.
          </Alert>
        )}
      </Stack>
    </Box>
  );
}
